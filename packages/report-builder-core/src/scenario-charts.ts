/**
 * The builder scenarios about a chart (0093): one inserted from the
 * palette by keyboard through the place chooser and undone; its category
 * and their order chosen; a series added, moved and removed; its kind
 * changed, a pie refused on its field while it has two series; an average
 * chosen, which brings its rounding, and its values printed as an amount;
 * a rounding printed again said on the value format's places; its own
 * colours chosen and given back; its edits undone and redone; a bar and a
 * pie beside it selected from their rows and their boxes; its words
 * written in a language the report declares; and what a report needs
 * before it can hold one.
 *
 * Their own report, a month's sales lines, since the scenario report has
 * no detail rows: one table over them, and, for most, a bar chart beside a
 * pie in a columns block, as the sales report sets them.
 */
import { diagnose, translateWord } from '@formancy/report-core'
import { CHART_PALETTE, componentAt, emptyReport } from '@formancy/report-spec'
import type { ChartComponent, Component, ReportDefinition, TableComponent } from '@formancy/report-spec'
import { languageName, missingIn } from './languages.js'
import { PROPERTY_ROLES } from './model-properties.js'
import type { BuilderScenario, ScenarioQuery, ScenarioStep } from './scenario-steps.js'
import { editorText } from './text.js'
import type { EditorLocale } from './text.js'

const detail = (field: string) => ({ dataset: 'detail', field }) as const
const FRENCH = 'fr-CH'

/** The month's lines, every one, its amount printed as an amount in the currency the header names. */
const LINES: TableComponent = {
  id: 'lines',
  kind: 'table',
  dataset: 'detail',
  columns: [
    { id: 'region', header: 'Region', width: 'fill', align: 'left', value: { kind: 'field', field: detail('region') } },
    {
      id: 'amount',
      header: 'Betrag',
      width: 90,
      align: 'right',
      value: {
        kind: 'field',
        field: detail('amount'),
        format: { kind: 'currency', currency: { kind: 'field', field: { dataset: 'header', field: 'currency' } }, scale: 2 },
      },
    },
  ],
  emptyText: 'Keine Verkäufe.',
  repeatHeader: true,
}

/** A chart of the month's lines by region, totalling their amounts. */
const chartOf = (id: string, chart: 'bar' | 'pie', width: number, title: string): ChartComponent => ({
  id,
  kind: 'chart',
  chart,
  dataset: 'detail',
  width,
  height: 160,
  category: { field: detail('region'), order: 'data' },
  series: [{ id: 'sales', label: 'Umsatz', fn: 'sum', of: detail('amount') }],
  valueFormat: { kind: 'number', scale: 2, grouping: true },
  emptyText: 'Keine Umsätze.',
  title,
})

/** The month's sales, in Swiss German, its lines the body's one table and its summary empty: a fresh copy. */
function salesReport(summary: readonly Component[] = []): ReportDefinition {
  const report: ReportDefinition = {
    ...emptyReport('sales', 'Verkäufe', 'de-CH'),
    datasets: {
      header: { id: 'month', fields: [{ id: 'currency', type: 'string', label: 'Währung', nullable: false }] },
      detail: {
        id: 'sales-lines',
        fields: [
          { id: 'region', type: 'string', label: 'Region', nullable: false },
          { id: 'soldOn', type: 'date', label: 'Verkauft am', nullable: false },
          { id: 'amount', type: 'decimal', label: 'Betrag', nullable: false, scale: 2 },
          { id: 'quantity', type: 'integer', label: 'Menge', nullable: false },
        ],
      },
    },
  }
  return JSON.parse(JSON.stringify({ ...report, regions: { ...report.regions, body: [LINES], summary } })) as ReportDefinition
}

/** The month's sales with a bar chart beside a pie in its summary. */
function chartedReport(): ReportDefinition {
  return salesReport([
    {
      id: 'charts',
      kind: 'columns',
      columns: [
        { width: 'fill', components: [chartOf('by-region', 'bar', 280, 'Umsatz nach Region')] },
        { width: 180, components: [chartOf('share', 'pie', 180, 'Anteil nach Region')] },
      ],
    },
  ])
}

/** The charted month, written in French as well, with no word yet. */
function frenchReport(): ReportDefinition {
  return { ...chartedReport(), translations: [{ locale: FRENCH, words: [], expressions: [] }] }
}

/** The month with no detail rows: nothing a chart could group by. */
function rowlessReport(): ReportDefinition {
  return emptyReport('rowless', 'Ohne Zeilen', 'de-CH')
}

/** The chart `id` holds, wherever it stands; undefined where it holds none. */
const chartIn = (report: ReportDefinition, id: string): ChartComponent | undefined => {
  const found = componentAt(report, id)?.component
  return found?.kind === 'chart' ? found : undefined
}

/** `report` with `word` written `text` in French, as the scenario's fields write it. */
function inFrench(report: ReportDefinition, word: string, text: string): ReportDefinition {
  const outcome = translateWord(report, FRENCH, word, text)
  if (!outcome.ok) throw new Error(outcome.message)
  return outcome.report
}

/** The scenarios about a chart, their names in `locale`. */
export function chartScenarios(locale: EditorLocale): readonly BuilderScenario[] {
  const t = editorText(locale)
  const kind = t('kind.chart')
  const tree = (name: string, selected?: boolean): ScenarioQuery => ({ role: 'treeitem', name, ...(selected === undefined ? {} : { selected }) })
  const box = (name: string): ScenarioQuery => ({ role: 'img', name })
  const button = (name: string): ScenarioQuery => ({ role: 'button', name })
  const select = (name: string): ScenarioQuery => ({ role: PROPERTY_ROLES.select, name })
  const textbox = (name: string): ScenarioQuery => ({ role: PROPERTY_ROLES.text, name })
  const number = (name: string): ScenarioQuery => ({ role: PROPERTY_ROLES.number, name })
  /** A chart's row and box: its kind of chart and its title, or its category's label. */
  const named = (chart: 'bar' | 'line' | 'pie', detail: string): string => t('label.kindDetail', { kind: t(`chart.${chart}`), detail })
  const bar = named('bar', 'Umsatz nach Region')
  const pie = named('pie', 'Anteil nach Region')
  const chartKind = select(t('field.chartKind'))
  const said: ScenarioQuery = { role: 'status', name: '' }
  const problems: ScenarioQuery = { role: 'status', name: t('pane.problems') }
  const undo = button(t('action.undo'))
  const redo = button(t('action.redo'))
  const scenario = (name: string, report: () => ReportDefinition, steps: readonly ScenarioStep[]): BuilderScenario => ({ name, locale, report, steps })
  const holds = (says: string, id: string, check: (chart: ChartComponent) => boolean): ScenarioStep => ({
    expect: 'document',
    says,
    check: (report) => {
      const chart = chartIn(report, id)
      return chart !== undefined && check(chart)
    },
  })

  const french = languageName(FRENCH, locale)
  const switcher: ScenarioQuery = { role: 'combobox', name: t('language.label') }
  const frenchTitled = inFrench(frenchReport(), 'Umsatz nach Region', 'Ventes par région')
  const roundedAgain = button(t('problem.item', { severity: t('severity.error'), where: bar }))

  return [
    // A chart comes in as any component does, from the palette through the
    // place chooser: the default, a bar of the first field it can group by,
    // its box and its row named by its kind of chart and that field; undo
    // takes it away.
    scenario('insert a chart from the palette by keyboard into the summary, and undo it', () => salesReport(), [
      { do: 'click', ...button(t('pane.palette')) },
      { do: 'focus', role: 'menuitem', name: kind },
      { do: 'press', key: 'Enter' },
      { expect: 'present', role: 'dialog', name: t('places.insert', { kind }) },
      { do: 'focus', ...button(t('target.inside', { where: t('region.summary') })) },
      { do: 'press', key: 'Enter' },
      { expect: 'focused', ...tree(named('bar', 'Region'), true) },
      { expect: 'present', ...box(named('bar', 'Region')) },
      holds(
        'the summary holds a bar chart of the amounts by region',
        'chart',
        (chart) => chart.chart === 'bar' && chart.category.field.field === 'region' && chart.series[0]?.of?.field === 'amount',
      ),
      { expect: 'value', ...chartKind, value: 'bar' },
      { do: 'click', ...undo },
      { expect: 'document', says: 'the summary is empty again', check: (report) => report.regions.summary.length === 0 },
      { expect: 'absent', ...tree(named('bar', 'Region')) },
    ]),
    // The category is a choice of the fields a chart can group by, and the
    // order a choice of three; each is one step, and the box is named by
    // its title still.
    scenario('choose a chart’s category and the order of its categories', chartedReport, [
      { do: 'click', ...tree(bar) },
      { do: 'choose', ...select(t('field.category')), option: 'Verkauft am' },
      holds(
        'the bar groups the lines by the day they were sold',
        'by-region',
        (chart) => chart.category.field.field === 'soldOn' && chart.category.order === 'data',
      ),
      { do: 'choose', ...select(t('field.categoryOrder')), option: t('option.orderAsc') },
      holds('its days are in ascending order', 'by-region', (chart) => chart.category.field.field === 'soldOn' && chart.category.order === 'asc'),
      { expect: 'present', ...box(bar) },
    ]),
    // The series are a list: Add puts the next number not yet totalled at
    // its end, the keyboard on its label; a series moved takes the keyboard
    // with it; Remove takes one away, the keyboard on Add.
    scenario('add a series, move it up and remove it', chartedReport, [
      { do: 'click', ...tree(bar) },
      { do: 'click', ...button(t('action.addSeries')) },
      { expect: 'focused', ...textbox(t('field.seriesLabel', { item: 2 })) },
      holds('a second series sums the quantities', 'by-region', (chart) => chart.series.map((series) => series.of?.field).join() === 'amount,quantity'),
      { do: 'fill', ...textbox(t('field.seriesLabel', { item: 2 })), text: 'Stück' },
      { do: 'click', ...button(t('action.moveSeriesUp', { item: 2 })) },
      { expect: 'focused', ...button(t('action.moveSeriesUp', { item: 1 })) },
      holds('the pieces come first', 'by-region', (chart) => chart.series.map((series) => series.label).join() === 'Stück,Umsatz'),
      { do: 'click', ...button(t('action.removeSeries', { item: 1 })) },
      { expect: 'focused', ...button(t('action.addSeries')) },
      holds('the amounts are the one series again', 'by-region', (chart) => chart.series.map((series) => series.label).join() === 'Umsatz'),
    ]),
    // A kind the chart cannot take is refused on its field, in the
    // validator's words, and nothing is taken away to make it fit: the
    // person removes the second series and chooses again.
    scenario('change a chart’s kind to a line, and to a pie, refused on its field while it has two series', chartedReport, [
      { do: 'click', ...tree(bar) },
      { do: 'choose', ...chartKind, option: t('chart.line') },
      holds('the bar is a line', 'by-region', (chart) => chart.chart === 'line'),
      { expect: 'present', ...tree(named('line', 'Umsatz nach Region'), true) },
      { do: 'click', ...button(t('action.addSeries')) },
      { do: 'choose', ...chartKind, option: t('chart.pie') },
      { expect: 'invalid', ...chartKind },
      holds('the line is still a line of two series', 'by-region', (chart) => chart.chart === 'line' && chart.series.length === 2),
      { do: 'click', ...button(t('action.removeSeries', { item: 2 })) },
      { do: 'choose', ...chartKind, option: t('chart.pie') },
      holds('the chart is a pie of the amounts', 'by-region', (chart) => chart.chart === 'pie' && chart.series.length === 1),
      { expect: 'absent', ...textbox(t('field.valueTitle')) },
    ]),
    // An average brings its rounding, the field's own places, in the same
    // step, said; Amount prints the values in the currency the report
    // already prints its amounts in, the header's, shown on its field.
    scenario('choose an average, which brings its rounding, and print the values as an amount', chartedReport, [
      { do: 'click', ...tree(bar) },
      { do: 'choose', ...select(t('field.seriesFunction', { item: 1 })), option: t('option.fnAvg') },
      { expect: 'text', ...said, text: t('status.roundingBrought', { field: t('field.seriesFunction', { item: 1 }), places: 2 }) },
      holds('the amounts are averaged, rounded half away from zero to the centime', 'by-region', (chart) => {
        const [series] = chart.series
        return series?.fn === 'avg' && series.rounding?.scale === 2 && series.rounding.mode === 'half-away-from-zero'
      }),
      { expect: 'value', ...number(t('field.seriesPlaces', { item: 1 })), value: '2' },
      { do: 'choose', ...select(t('field.valueFormat')), option: t('option.formatAmount') },
      holds('the values print as amounts in the header’s currency', 'by-region', (chart) => {
        const format = chart.valueFormat
        return format.kind === 'currency' && format.currency.kind === 'field' && format.currency.field.field === 'currency' && format.scale === 2
      }),
      { expect: 'value', ...select(t('field.currencySource')), value: 'field:header:currency' },
    ]),
    // A rounding kept to more places than the values print is rounded
    // again by a rule nobody declared: report-core says so on the value
    // format's places, the field that fixes it, until they are as many.
    scenario('say a series rounded more finely than its values print, on Decimal places', chartedReport, [
      { do: 'click', ...tree(bar) },
      { do: 'fill', ...number(t('field.seriesPlaces', { item: 1 })), text: '3' },
      holds('the amounts are rounded to three places', 'by-region', (chart) => chart.series[0]?.rounding?.scale === 3),
      { expect: 'invalid', ...number(t('field.decimalPlaces')) },
      { expect: 'present', ...roundedAgain },
      { do: 'fill', ...number(t('field.decimalPlaces')), text: '3' },
      { expect: 'absent', ...roundedAgain },
      { expect: 'value', ...number(t('field.decimalPlaces')), value: '3' },
    ]),
    // The colours start as the standard eight, each a field, the keyboard
    // on the first; given back, the palette goes and the keyboard is on
    // Choose colours again.
    scenario('choose a chart’s own colours, change one, and give the standard ones back', chartedReport, [
      { do: 'click', ...tree(bar) },
      { do: 'click', ...button(t('action.chooseColours')) },
      { expect: 'focused', role: PROPERTY_ROLES.color, name: t('field.colour', { item: 1 }) },
      holds('the bar has the standard colours as its own', 'by-region', (chart) => chart.palette?.join() === CHART_PALETTE.join()),
      { do: 'fill', role: PROPERTY_ROLES.color, name: t('field.colour', { item: 2 }), text: '#123456' },
      holds('its second colour is the one typed', 'by-region', (chart) => chart.palette?.[1] === '#123456'),
      { do: 'click', ...button(t('action.standardColours')) },
      { expect: 'focused', ...button(t('action.chooseColours')) },
      holds('it prints in the standard colours', 'by-region', (chart) => chart.palette === undefined),
    ]),
    // Each edit is one step, named in the history: three undone, each
    // said, and redone.
    scenario('undo and redo a chart’s kind, its series and its colours', chartedReport, [
      { do: 'click', ...tree(bar) },
      { do: 'choose', ...chartKind, option: t('chart.line') },
      { do: 'click', ...button(t('action.addSeries')) },
      { do: 'click', ...button(t('action.chooseColours')) },
      holds(
        'a line of two series in colours of its own',
        'by-region',
        (chart) => chart.chart === 'line' && chart.series.length === 2 && chart.palette !== undefined,
      ),
      { do: 'click', ...undo },
      { expect: 'text', ...said, text: t('status.undone', { label: t('history.chooseColours') }) },
      { do: 'click', ...undo },
      { expect: 'text', ...said, text: t('status.undone', { label: t('history.addSeries') }) },
      { do: 'click', ...undo },
      { expect: 'text', ...said, text: t('status.undone', { label: t('history.change', { field: t('field.chartKind') }) }) },
      holds('the bar as it was', 'by-region', (chart) => chart.chart === 'bar' && chart.series.length === 1 && chart.palette === undefined),
      { do: 'click', ...redo },
      { do: 'click', ...redo },
      { do: 'click', ...redo },
      { expect: 'text', ...said, text: t('status.redone', { label: t('history.chooseColours') }) },
      holds(
        'the line of two series in its own colours again',
        'by-region',
        (chart) => chart.chart === 'line' && chart.series.length === 2 && chart.palette !== undefined,
      ),
    ]),
    // A bar and a pie side by side are two rows and two boxes, each named,
    // each selecting its own properties: a pie's without the axes it does
    // not have.
    scenario('select a bar chart and a pie beside it from their rows and their boxes', chartedReport, [
      { do: 'click', ...tree(bar) },
      { expect: 'value', ...chartKind, value: 'bar' },
      { expect: 'value', ...textbox(t('field.title')), value: 'Umsatz nach Region' },
      { expect: 'present', ...textbox(t('field.valueTitle')) },
      { do: 'click', ...box(pie) },
      { expect: 'present', ...tree(pie, true) },
      { expect: 'value', ...chartKind, value: 'pie' },
      { expect: 'value', ...textbox(t('field.title')), value: 'Anteil nach Region' },
      { expect: 'absent', ...textbox(t('field.valueTitle')) },
      { expect: 'document', says: 'selecting changes nothing', unchanged: true, check: (report) => chartIn(report, 'share')?.chart === 'pie' },
    ]),
    // In French, a chart's words are French fields, empty with the
    // report's word as placeholder, each saying where it stands; a word the
    // chart does not hold has no field there. Written, the problems lack
    // it, and the row is named by the French title.
    scenario('write a chart’s words in a language the report declares', frenchReport, [
      { do: 'choose', ...switcher, option: t('language.missing', { name: french, count: missingIn(diagnose(frenchReport()), FRENCH) }) },
      { do: 'click', ...tree(bar) },
      { expect: 'value', ...textbox(t('field.title')), value: '' },
      { expect: 'described', ...textbox(t('field.title')), text: t('field.wordMissing', { language: french, count: 1 }) },
      { expect: 'described', ...textbox(t('field.chartEmpty')), text: t('field.wordMissing', { language: french, count: 2 }) },
      { expect: 'absent', ...textbox(t('field.categoryTitle')) },
      { do: 'fill', ...textbox(t('field.title')), text: 'Ventes par région' },
      {
        expect: 'document',
        says: 'the title is written in French',
        check: (report) => report.translations?.[0]?.words.some((entry) => entry.word === 'Umsatz nach Region' && entry.text === 'Ventes par région') === true,
      },
      { expect: 'text', ...problems, text: `${t('pane.problems')} ${String(diagnose(frenchTitled).length)}` },
      { expect: 'present', ...tree(named('bar', 'Ventes par région'), true) },
      { do: 'fill', ...textbox(t('field.chartEmpty')), text: 'Aucune vente.' },
      {
        expect: 'text',
        ...problems,
        text: `${t('pane.problems')} ${String(diagnose(inFrench(frenchTitled, 'Keine Umsätze.', 'Aucune vente.')).length)}`,
      },
    ]),
    // A report with nothing a chart could group by draws Chart and says,
    // when it is pressed, what to declare first.
    scenario('say what a report needs before it can hold a chart', rowlessReport, [
      { do: 'click', ...button(t('pane.palette')) },
      { do: 'click', role: 'menuitem', name: kind },
      { expect: 'text', ...said, text: t('palette.needsChartData') },
      {
        expect: 'document',
        says: 'the report holds no chart',
        unchanged: true,
        check: (report) => report.regions.summary.length === 0 && report.regions.body.length === 0,
      },
    ]),
  ]
}
