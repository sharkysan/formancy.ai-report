/**
 * "What should it show?" (0139): a chart asked for as whoever puts one on a
 * page thinks of it -- one number of the rows added up, or how many there
 * are, by what that is split, and in which form -- and not as a series, a
 * function, a category and a format. It calls and prints each as the
 * page's table does.
 *
 * What it shows is asked of a chart of one series alone: one of several was
 * made where the template is built, and is changed there.
 */
import { updateComponent } from '@formancy/report-core'
import {
  CHART_CATEGORY_TYPES,
  CHART_KINDS,
  CHART_PALETTE,
  CHART_SERIES_TYPES,
  componentAt,
  mmToPt,
  PIE_FUNCTIONS,
  printableArea,
  ptToMm,
  walkComponents,
} from '@formancy/report-spec'
import type { ChartCategory, ChartComponent, ChartKind, ChartSeries, FieldContract, Inline, ReportDefinition, TableColumn } from '@formancy/report-spec'
import { stepped } from './image-size.js'
import type { EditorOutcome } from './model-actions.js'
import { DONE } from './model-actions.js'
import type { PartLent } from './part-actions.js'
import { contentLocale, editorText } from './text.js'
import type { EditorText, MessageId } from './text.js'

/** What stands for the rows themselves, counted, where a field's id would: no field is called so. */
const ROWS = '#'

/** One answer to a question about a chart, called as the page's table calls it. */
export interface ChartChoice {
  readonly value: string
  readonly label: string
}

export interface ChartQuestion {
  readonly choices: readonly ChartChoice[]
  readonly value: string
}

/** What a chart is asked: what it shows, which is null for one of several series or of what no choice here says; by what it is split; and its form. */
export interface ChartQuestions {
  readonly shows: ChartQuestion | null
  readonly by: ChartQuestion
  readonly form: ChartQuestion
}

const detailFields = (report: ReportDefinition): readonly FieldContract[] => report.datasets.detail?.fields ?? []
const numbersOf = (report: ReportDefinition): readonly FieldContract[] => detailFields(report).filter(({ type }) => CHART_SERIES_TYPES.includes(type))
const columnsOf = (report: ReportDefinition): readonly TableColumn[] =>
  walkComponents(report).flatMap(({ component }) => (component.kind === 'table' ? component.columns : []))

/** The detail field `value` prints, where it prints one alone. */
const printed = (value: Inline): string | undefined => (value.kind === 'field' && value.field.dataset === 'detail' ? value.field.field : undefined)

/** How the page's table prints the numbers of the field `id`, or plainly, at its own places; plainly too where each row names its own currency, for a chart has one. */
function formatOf(report: ReportDefinition, id: string | undefined): ChartComponent['valueFormat'] {
  for (const { value } of columnsOf(report)) {
    if (value.kind !== 'field' || id === undefined || printed(value) !== id) continue
    if (value.format?.kind === 'number' || (value.format?.kind === 'currency' && value.format.currency.kind === 'code')) return value.format
  }
  return { kind: 'number', scale: detailFields(report).find((field) => field.id === id)?.scale ?? 0, grouping: true }
}

/** What the field is called on the page: as the heading of the column that prints it, or by its own label. */
function calledOf(report: ReportDefinition, field: FieldContract): string {
  const heading = columnsOf(report)
    .find(({ value }) => printed(value) === field.id)
    ?.header.trim()
  return heading === undefined || heading === '' ? field.label.trim() : heading
}

/** `chart` showing the rows' numbers in the field `field`, added up, or with none, how many rows there are. */
function showing(report: ReportDefinition, id: string, field: FieldContract | undefined): Pick<ChartComponent, 'series' | 'valueFormat'> {
  const words = editorText(contentLocale(report.locale))
  const series: ChartSeries =
    field === undefined
      ? { id, label: words('default.chartCount'), fn: 'count' }
      : { id, label: calledOf(report, field) || words('default.chartSum'), fn: 'sum', of: { dataset: 'detail', field: field.id } }
  return { series: [series], valueFormat: formatOf(report, field?.id) }
}

/** `category` of the field `field`: a date as a person writes one, and in the order of its words, as a table is that is sorted by them. */
const splitBy = ({ nullLabel }: ChartCategory, { id, type }: FieldContract): ChartCategory => ({
  field: { dataset: 'detail', field: id },
  order: 'asc',
  ...(nullLabel === undefined ? {} : { nullLabel }),
  ...(type === 'date' ? { format: { kind: 'date', style: 'medium' } as const } : {}),
})

/** What a chart is called that nobody called anything: "Amount by Description", in the report's own language. */
function titleOf(report: ReportDefinition, { series, category }: Pick<ChartComponent, 'series' | 'category'>): string {
  const by = detailFields(report).find(({ id }) => id === category.field.field)
  return editorText(contentLocale(report.locale))('default.chartTitle', { what: series[0]?.label ?? '', by: by === undefined ? '' : calledOf(report, by) })
}

/** The rows a chart is drawn of, as a host holds them for one of its customers: each a value by its field's id. */
export type ChartRows = readonly Readonly<Record<string, unknown>>[]

/** How a chart splits what it shows, and in which form. */
export interface ChartSplit {
  readonly by: string
  readonly form: ChartComponent['chart']
}

/** About how wide a character of a chart's words is, and what stands between two of them, in points; and what its axis takes of its width. */
const [LETTER, APART, AXIS] = [4.6, 6, 56]
/** Over how many lines a name is broken under its bar: `MAX_NAME_LINES` of report-render-pdf. */
const NAME_LINES = 3

/** A value of a row as a chart has it, a text or a number; nothing for any other, which names no group. */
const said = (value: unknown): string => (typeof value === 'string' ? value : typeof value === 'number' || typeof value === 'bigint' ? String(value) : '')

/** What the report itself adds up of its rows, or else what its table prints last as money: quantities of hours, pieces and kilograms make no sum. */
function number(report: ReportDefinition): FieldContract | undefined {
  const summed = report.aggregates.flatMap(({ fn, of }) => (fn === 'sum' && of?.kind === 'field' && of.field.dataset === 'detail' ? [of.field.field] : []))
  const money = columnsOf(report).findLast(({ value }) => value.kind === 'field' && value.format?.kind === 'currency')
  const numbers = numbersOf(report)
  return numbers.find(({ id }) => summed.includes(id)) ?? (money === undefined ? undefined : numbers.find(({ id }) => id === printed(money.value)))
}

/** The detail fields a table of the page prints as they are, in a column or over a group: a code the report puts into words is not among them. */
function read(report: ReportDefinition): ReadonlySet<string> {
  const fields = (value: unknown): readonly string[] => {
    if (typeof value !== 'object' || value === null) return []
    const own = printed(value as Inline)
    return own === undefined ? Object.values(value).flatMap(fields) : [own]
  }
  return new Set(walkComponents(report).flatMap(({ component }) => (component.kind === 'table' ? fields([component.columns, component.group]) : [])))
}

/**
 * What a chart may be split by: words and dates, of those the page's table
 * prints where it prints any. By a number each row has a slice of its own;
 * and "goods" and "service" are the data's own words, which stood on a
 * German page for a report that writes "Material" and "Arbeit" for them.
 */
function splitsOf(report: ReportDefinition): readonly FieldContract[] {
  const words = detailFields(report).filter(({ type }) => CHART_CATEGORY_TYPES.includes(type) && !CHART_SERIES_TYPES.includes(type))
  const seen = read(report)
  const known = words.filter(({ id }) => seen.has(id))
  return known.length === 0 ? words : known
}

/** The field the page's table gives the most room to: what each row is, in words. */
function wide(report: ReportDefinition): FieldContract | undefined {
  const column = columnsOf(report).find(({ width, value }) => width === 'fill' && printed(value) !== undefined)
  return column === undefined ? undefined : detailFields(report).find(({ id, type }) => id === printed(column.value) && CHART_CATEGORY_TYPES.includes(type))
}

/** The different words the field `field` has in the rows of each customer. */
const wordsIn = (customers: readonly ChartRows[], field: string): readonly ReadonlySet<string>[] =>
  customers.map((rows) => new Set(rows.map((row) => said(row[field])).filter((word) => word !== '')))

/** Whether each customer has some words, `most` at the most, and one of them more than one. */
const some = (sets: readonly ReadonlySet<string>[], most: number): boolean =>
  sets.length > 0 && sets.every(({ size }) => size > 0 && size <= most) && sets.some(({ size }) => size > 1)

/** Whether a number of `field` is under nothing, a refund, in any of the rows. */
const refunds = (customers: readonly ChartRows[], field: string | undefined): boolean =>
  field !== undefined && customers.some((rows) => rows.some((row) => said(row[field]).startsWith('-')))

/** Whether `name` stands in `letters` letters across, broken at its spaces over as many lines as the renderer breaks one (0140). */
function breaks(name: string, letters: number): boolean {
  let [lines, at] = [1, 0]
  for (const { length } of name.split(' ').filter((word) => word !== '')) {
    if (length > letters) return false
    if (at === 0) at = length
    else if (at + 1 + length <= letters) at += 1 + length
    else [lines, at] = [lines + 1, length]
  }
  return lines <= NAME_LINES
}

/** Whether the names in each of `sets` stand beside each other under the bars of a chart `width` points wide. */
const stand = (sets: readonly ReadonlySet<string>[], width: number): boolean =>
  sets.every((set) => [...set].every((name) => breaks(name, ((width - AXIS) / set.size - APART) / LETTER)))

/**
 * How a chart may split the rows of `customers` and print for each of them,
 * the most telling first: as a pie by what each row is, where that is a
 * handful; and as bars by that as well, or by the first words whose names
 * stand beside each other across the page. A chart nobody can print is what
 * a person got who put one on an invoice.
 */
export function chartFits(report: ReportDefinition, customers: readonly ChartRows[]): readonly ChartSplit[] {
  const shown = number(report) ?? numbersOf(report)[0]
  const what = wide(report)
  const pie = what !== undefined && !refunds(customers, shown?.id) && some(wordsIn(customers, what.id), CHART_PALETTE.length)
  const { width } = printableArea(report.page)
  const splits = splitsOf(report)
  const beside = [...splits.filter((field) => field === what), ...splits].find(
    ({ id }) => some(wordsIn(customers, id), width) && stand(wordsIn(customers, id), width),
  )
  return [...(pie ? [{ by: what.id, form: 'pie' } as const] : []), ...(beside === undefined ? [] : [{ by: beside.id, form: 'bar' } as const])]
}

/** Which way the chart `id` may be stepped and print the rows of `customers` still, as far as can be reckoned: bars whose names would stand beside each other no more are not made narrower, and `names` says that it is them. */
export function chartSteps(
  report: ReportDefinition,
  id: string,
  customers: readonly ChartRows[],
): { readonly larger: boolean; readonly smaller: boolean; readonly names: boolean } {
  const chart = componentAt(report, id)?.component
  const [larger, smaller] = [stepped(report, id, true), stepped(report, id, false)]
  const names =
    chart?.kind === 'chart' && chart.chart !== 'pie' && smaller !== undefined && !stand(wordsIn(customers, chart.category.field.field), smaller.width)
  return { larger: larger !== undefined, smaller: smaller !== undefined && !names, names }
}

/** Why the chart `id` does not print the rows of `customers`: a pie of a refund, more entries than a pie has colours, a chart made too small, or names with no room beside each other on any page. */
export function chartFault(report: ReportDefinition, id: string, customers: readonly ChartRows[]): 'refund' | 'many' | 'small' | 'names' | null {
  const chart = componentAt(report, id)?.component
  if (chart?.kind !== 'chart') return null
  const { category, series } = chart
  const sets = wordsIn(customers, category.field.field)
  if (chart.chart === 'pie' && refunds(customers, series[0]?.of?.field)) return 'refund'
  if (chart.chart === 'pie' && !some(sets, CHART_PALETTE.length)) return 'many'
  const { width } = printableArea(report.page)
  return chart.width < width - 3 && (chart.chart === 'pie' || stand(sets, width)) ? 'small' : 'names'
}

/**
 * `chart`, new on a page, as wide as that, showing what the report itself
 * adds up, split as `split` says or, unsaid, by what its table gives the
 * most room to; with a title that says both, and a pie's numbers beside
 * its colours, or whoever reads it learns nothing from it.
 */
export function tellingChart(report: ReportDefinition, chart: ChartComponent, split?: ChartSplit): ChartComponent {
  const shown = number(report)
  const by = split === undefined ? wide(report) : detailFields(report).find(({ id, type }) => id === split.by && CHART_CATEGORY_TYPES.includes(type))
  const made = {
    ...chart,
    // In whole millimetres: a hair wider than the page is refused.
    width: mmToPt(Math.floor(ptToMm(printableArea(report.page).width))),
    ...(split === undefined ? {} : { chart: split.form }),
    // A pie has no axis to read its numbers by; over twelve bars they have no room, and stand at the side.
    ...((split?.form ?? chart.chart) === 'pie' ? { valueLabels: true } : {}),
    ...(shown === undefined ? {} : showing(report, chart.series[0]?.id ?? 'series-1', shown)),
    ...(by === undefined || by.id === shown?.id ? {} : { category: splitBy(chart.category, by) }),
  }
  return { ...made, title: titleOf(report, made) }
}

const FORM_WORDS: { readonly [K in ChartKind]: MessageId } = { bar: 'chartForm.bar', line: 'chartForm.line', pie: 'chartForm.pie' }

/** What the chart `id` is asked, and its answers; null for what is no chart. */
export function chartChoices(report: ReportDefinition, id: string, t: EditorText): ChartQuestions | null {
  const chart = componentAt(report, id)?.component
  if (chart?.kind !== 'chart') return null
  const { series, category, categoryTitle, valueTitle } = chart
  const [only, ...more] = series
  const shown = more.length > 0 ? undefined : only?.fn === 'count' && only.of === undefined ? ROWS : only?.fn === 'sum' ? only.of?.field : undefined
  const choice = (field: FieldContract): ChartChoice => ({ value: field.id, label: calledOf(report, field) })
  // One somebody chose where the template is built is offered as well.
  const own = category.field.field
  const splits = detailFields(report).filter((field) => field.id === own || splitsOf(report).includes(field))
  // What a pie has no place for is not taken away to make one: several series, an average, and the names of its axes.
  const round =
    chart.chart === 'pie' || (more.length === 0 && PIE_FUNCTIONS.includes(only?.fn ?? 'sum') && categoryTitle === undefined && valueTitle === undefined)
  return {
    shows: shown === undefined ? null : { choices: [...numbersOf(report).map(choice), { value: ROWS, label: t('chart.rows') }], value: shown },
    by: { choices: splits.map(choice), value: own },
    form: { choices: CHART_KINDS.filter((kind) => round || kind !== 'pie').map((kind) => ({ value: kind, label: t(FORM_WORDS[kind]) })), value: chart.chart },
  }
}

/** The answers somebody gives of a chart: those that change. */
export interface ChartAnswers {
  readonly shows?: string
  readonly by?: string
  readonly form?: ChartKind
}

/** Has the chart `id` be as `answers` say, one undo step; a title nobody wrote says the same still. */
export function showChart(lent: PartLent, t: EditorText, { id, ...answers }: ChartAnswers & { readonly id: string }): EditorOutcome {
  const { report, labels } = lent.current()
  const chart = componentAt(report, id)?.component
  const asked = chartChoices(report, id, t)
  const given = (['shows', 'by', 'form'] as const).filter((key) => answers[key] !== undefined && answers[key] !== asked?.[key]?.value)
  if (chart?.kind !== 'chart' || asked === null || given.some((key) => asked[key]?.choices.every(({ value }) => value !== answers[key]) !== false))
    return lent.refuse('not-found', t('status.notFound', { name: labels.get(id) ?? id }))
  if (given.length === 0) return DONE
  const field = (of: string | undefined): FieldContract | undefined => detailFields(report).find((each) => each.id === of)
  const by = given.includes('by') ? field(answers.by) : undefined
  const next = {
    chart: answers.form ?? chart.chart,
    ...(given.includes('shows') ? showing(report, chart.series[0]?.id ?? 'series-1', field(answers.shows)) : { series: chart.series }),
    category: by === undefined ? chart.category : splitBy(chart.category, by),
  }
  const title = titleOf(report, next)
  const turned = (next.chart === 'pie') !== (chart.chart === 'pie') ? { valueLabels: next.chart === 'pie' } : {}
  return lent.applyEdit(
    {
      command: (now) => updateComponent(now, id, 'chart', { ...next, ...turned, ...(chart.title === titleOf(report, chart) ? { title } : {}) }),
      step: { do: 'said', id: 'history.chartShows' },
      announce: 'status.chartShows',
      then: () => lent.local().selection,
    },
    () => title,
  )
}
