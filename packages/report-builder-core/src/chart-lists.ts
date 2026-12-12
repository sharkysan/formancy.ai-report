/**
 * A chart's two lists, as the properties edit them (0093): its series, a
 * group each with its label, its function, its field and its rounding, and
 * its colours, a group each, which the chart may leave to the standard
 * palette. Each list is 0044's: Add puts an item at its end, and Move up,
 * Move down and Remove edit it in place, through `part-actions.ts`'s
 * `addItem`, `moveItem` and `removeItem`, each one `updateComponent` of the
 * whole list.
 */
import { updateComponent } from '@formancy/report-core'
import { AGGREGATE_FUNCTIONS, CHART_PALETTE, CHART_SERIES_TYPES, MAX_CHART_SERIES, ROUNDING_MODES } from '@formancy/report-spec'
import type { ChartComponent, ChartSeries, FieldContract, ReportDefinition, Rounding } from '@formancy/report-spec'
import { choiceField, colorField, numberField, textField, value } from './field-specs.js'
import type { FieldSpec, FieldWords } from './field-specs.js'
import type { FieldContext, GroupButton, GroupSpec } from './property-fields.js'
import { refToken } from './run-fields.js'
import { contentLocale, editorText } from './text.js'
import type { MessageId } from './text.js'
import { wordOrTextField } from './word-fields.js'

/** The detail rows' fields. */
function detailFields(report: ReportDefinition): readonly FieldContract[] {
  return report.datasets.detail?.fields ?? []
}

/** Whether a sum, an average, a least and a greatest total `field`: a number. */
function totalled(field: FieldContract): boolean {
  return CHART_SERIES_TYPES.includes(field.type)
}

/**
 * The series Add series puts at the end of `chart`'s, and the one the
 * palette's chart starts with, `chart` then absent: the first number of the
 * detail rows that is not the category and that no series totals yet,
 * summed, named as the field is or, where that is blank, after its
 * function; with none left, the rows counted. Its words are the report's
 * language's, since they print; its id the least `series-n` the chart does
 * not hold.
 */
export function freshSeries(report: ReportDefinition, category: string, chart?: ChartComponent): ChartSeries {
  const held = chart?.series ?? []
  const taken = new Set(held.map((series) => series.id))
  let number = 1
  while (taken.has(`series-${String(number)}`)) number += 1
  const id = `series-${String(number)}`
  const words = editorText(contentLocale(report.locale))
  const summed = new Set(held.flatMap((series) => (series.of === undefined ? [] : [series.of.field])))
  const field = detailFields(report).find((candidate) => candidate.id !== category && totalled(candidate) && !summed.has(candidate.id))
  if (field === undefined) return { id, label: words('default.chartCount'), fn: 'count' }
  return { id, label: field.label.trim() === '' ? words('default.chartSum') : field.label, fn: 'sum', of: { dataset: 'detail', field: field.id } }
}

/** What each function is called in a series' choice, in the order the format lists them. */
const FUNCTION_WORDS: { readonly [F in ChartSeries['fn']]: MessageId } = {
  sum: 'option.fnSum',
  count: 'option.fnCount',
  avg: 'option.fnAvg',
  min: 'option.fnMin',
  max: 'option.fnMax',
}

/** What each rounding rule is called. */
const MODE_WORDS: { readonly [M in Rounding['mode']]: MessageId } = {
  'half-away-from-zero': 'option.roundHalfAway',
  'half-even': 'option.roundHalfEven',
}

/**
 * The places an average brings its rounding at, where it declares none:
 * its field's own, a decimal's scale and an integer's none, as the field
 * is written; a series of no field, whose average the validator refuses,
 * the value format's (0093).
 */
function ownPlaces(series: ChartSeries, chart: ChartComponent, report: ReportDefinition): number {
  const field = detailFields(report).find((candidate) => candidate.id === series.of?.field)
  if (field === undefined) return chart.valueFormat.scale
  return field.type === 'decimal' ? (field.scale ?? 0) : 0
}

/**
 * A series' function. Choosing Average for a series that declares no
 * rounding writes the series with one, in the same step, at its field's
 * places, half away from zero, and the live region says so: an average is
 * rounded, and the rounding a person would type is the field's own. Any
 * other choice writes the function alone; what the chart then refuses is
 * refused on this field.
 */
function functionField(chart: ChartComponent, index: number, words: FieldWords, context: FieldContext): FieldSpec {
  const series = chart.series[index] as ChartSeries
  const key = `/series/${String(index)}`
  const options = AGGREGATE_FUNCTIONS.map((fn) => ({ value: fn, label: context.t(FUNCTION_WORDS[fn]), stored: fn }))
  const field = choiceField(`${key}/fn`, words, 'select', options, series.fn)
  return {
    ...field,
    change: (written) => {
      const fn = written as ChartSeries['fn']
      const brings = fn === 'avg' && series.rounding === undefined
      const scale = ownPlaces(series, chart, context.report)
      const next = { ...series, fn, ...(brings ? { rounding: { scale, mode: 'half-away-from-zero' as const } } : {}) }
      const list = chart.series.map((each, at) => (at === index ? next : each))
      return {
        command: (r) => updateComponent(r, chart.id, 'chart', { series: list }),
        ...(brings ? { said: 'status.roundingBrought' as const, values: { places: String(scale) } } : {}),
      }
    },
  }
}

/** What a series totals: the rows themselves, for a count alone, and the detail fields its function totals, by label. */
function ofField(series: ChartSeries, key: string, words: FieldWords, context: FieldContext): FieldSpec {
  const counted = series.fn === 'count'
  const fields = detailFields(context.report).filter((field) => counted || totalled(field))
  const options = [
    ...(counted ? [{ value: '', label: context.t('option.countRows'), stored: null }] : []),
    ...fields.map((field) => ({
      value: refToken({ dataset: 'detail', field: field.id }),
      label: field.label,
      stored: { dataset: 'detail', field: field.id },
    })),
  ]
  return choiceField(`${key}/of`, words, 'select', options, series.of === undefined ? '' : refToken(series.of))
}

/**
 * A series' rounding: its places, emptied to declare none and typed to
 * declare one half away from zero; while one is declared, its rule and the
 * multiple it rounds to. report-core's `rounding-not-decimal` stands on the
 * places (`diagnosed`), where a total with no places to round says it.
 */
function roundingFields(series: ChartSeries, key: string, item: number, path: string | undefined, { t }: FieldContext): FieldSpec[] {
  const { rounding } = series
  const places = numberField(`${key}/rounding/scale`, { id: 'field.seriesPlaces', item }, rounding?.scale, false, (scale) =>
    value(scale === null ? null : { ...(rounding ?? { mode: 'half-away-from-zero' }), scale }, `${key}/rounding`),
  )
  const shown = { ...places, ...(path === undefined ? {} : { diagnosed: `${path}${key}/rounding` }) }
  if (rounding === undefined) return [shown]
  return [
    shown,
    choiceField(
      `${key}/rounding/mode`,
      { id: 'field.seriesMode', item },
      'select',
      ROUNDING_MODES.map((mode) => ({ value: mode, label: t(MODE_WORDS[mode]), stored: mode })),
      rounding.mode,
    ),
    textField(`${key}/rounding/increment`, { id: 'field.seriesIncrement', item }, 'text', () => rounding.increment ?? '', 'optional'),
  ]
}

/** Move up, Move down and Remove, for item `index` of `count` of the list at `list`, the keyboard following the item, as 0044's lists do. */
function itemButtons(
  list: string,
  index: number,
  count: number,
  words: { readonly up: MessageId; readonly down: MessageId; readonly remove: MessageId },
): GroupButton[] {
  const item = index + 1
  const key = `${list}/${String(index)}`
  const up = index > 0
  const down = index < count - 1
  return [
    {
      words: words.up,
      item,
      action: { type: 'moveItem', key, to: index - 1 },
      available: up,
      ...(up ? { then: { group: `${list}/${String(index - 1)}`, button: 0 } } : {}),
    },
    {
      words: words.down,
      item,
      action: { type: 'moveItem', key, to: index + 1 },
      available: down,
      ...(down ? { then: { group: `${list}/${String(index + 1)}`, button: 1 } } : {}),
    },
    { words: words.remove, item, action: { type: 'removeItem', key }, available: true, then: { group: list, button: 0 } },
  ]
}

/** Each series, a group of its own, then the list's own group, with Add series, unavailable at `MAX_CHART_SERIES`. */
export function seriesGroups(chart: ChartComponent, context: FieldContext, path: string | undefined): GroupSpec[] {
  const count = chart.series.length
  const groups = chart.series.map((series, index): GroupSpec => {
    const item = index + 1
    const key = `/series/${String(index)}`
    return {
      key,
      words: 'group.series',
      item,
      fields: [
        wordOrTextField(`${key}/label`, { id: 'field.seriesLabel', item }, series.label, context),
        functionField(chart, index, { id: 'field.seriesFunction', item }, context),
        ofField(series, key, { id: 'field.seriesField', item }, context),
        ...roundingFields(series, key, item, path, context),
      ],
      buttons: itemButtons('/series', index, count, { up: 'action.moveSeriesUp', down: 'action.moveSeriesDown', remove: 'action.removeSeries' }),
    }
  })
  const room = count < MAX_CHART_SERIES
  const list: GroupSpec = {
    key: '/series',
    words: 'group.seriesList',
    fields: [],
    buttons: [
      {
        words: 'action.addSeries',
        action: { type: 'addItem', key: '/series' },
        available: room,
        ...(room ? { then: { group: `/series/${String(count)}` } } : {}),
      },
    ],
    list: {
      key: '/series',
      items: chart.series,
      value: freshSeries(context.report, chart.category.field.field, chart),
      item: 'group.series',
      added: 'history.addSeries',
      removed: 'history.removeSeries',
      moved: 'history.moveSeries',
      ...(room ? {} : { full: 'status.seriesFull' }),
    },
  }
  return [...groups, list]
}

/**
 * The chart's colours. Without a palette of its own, one group whose
 * Choose colours puts the standard eight; with one, a group each, its one
 * colour field, then the list's own group, with Add colour -- the first
 * standard colour the palette does not hold, unavailable once it holds as
 * many as the standard -- and Use the standard colours, which takes the
 * palette away.
 */
export function colourGroups(chart: ChartComponent): GroupSpec[] {
  const { palette } = chart
  const optional = {
    value: [...CHART_PALETTE],
    added: 'history.chooseColours',
    removed: 'history.standardColours',
    announced: { added: 'status.coloursChosen', removed: 'status.standardColours' },
  } as const
  if (palette === undefined)
    return [
      {
        key: '/palette',
        words: 'group.colours',
        fields: [],
        buttons: [{ words: 'action.chooseColours', action: { type: 'addGroup', key: '/palette' }, available: true, then: { group: '/palette/0' } }],
        optional: { present: false, ...optional },
      },
    ]
  const count = palette.length
  const groups = palette.map((colour, index): GroupSpec => {
    const item = index + 1
    const key = `/palette/${String(index)}`
    return {
      key,
      words: 'group.colour',
      item,
      fields: [colorField(key, { id: 'field.colour', item }, colour)],
      buttons: itemButtons('/palette', index, count, { up: 'action.moveColourUp', down: 'action.moveColourDown', remove: 'action.removeColour' }),
    }
  })
  const next = CHART_PALETTE.find((colour) => !palette.includes(colour))
  const room = count < CHART_PALETTE.length && next !== undefined
  const list: GroupSpec = {
    key: '/palette',
    words: 'group.colours',
    fields: [],
    buttons: [
      {
        words: 'action.addColour',
        action: { type: 'addItem', key: '/palette' },
        available: room,
        ...(room ? { then: { group: `/palette/${String(count)}` } } : {}),
      },
      { words: 'action.standardColours', action: { type: 'removeGroup', key: '/palette' }, available: true, then: { group: '/palette', button: 0 } },
    ],
    optional: { present: true, ...optional },
    list: {
      key: '/palette',
      items: palette,
      value: next ?? CHART_PALETTE[0],
      item: 'group.colour',
      added: 'history.addColour',
      removed: 'history.removeColour',
      moved: 'history.moveColour',
      ...(room ? {} : { full: 'status.coloursFull' }),
    },
  }
  return [...groups, list]
}
