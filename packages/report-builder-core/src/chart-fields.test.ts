import { updateComponent } from '@formancy/report-core'
import type { ComponentPatch, Diagnostic } from '@formancy/report-core'
import { CHART_PALETTE, componentAt, MAX_CHART_SERIES, QR_BILL_EXAMPLE } from '@formancy/report-spec'
import type { ChartComponent, ChartSeries, Component, ComponentKind, CurrencySource, ReportDefinition, TableComponent } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import type { EditorState } from './model.js'
import type { EditorOutcome } from './model-actions.js'
import type { PropertyField, PropertyGroup } from './model-properties.js'
import { propertyPanel, propertyTarget, specsOf } from './properties.js'
import { editorText } from './text.js'
import { editorOver, richBill, richReport } from './test-support.js'

/**
 * A chart's own properties in the editor (0093): a field each, its series
 * and its colours lists of groups, every edit one `updateComponent`, what
 * the validator refuses refused on the field typed in, report-core's
 * diagnostics on the field that fixes them, and its words written in a
 * language the report declares.
 */

function ok(outcome: EditorOutcome): void {
  if (!outcome.ok) throw new Error(`refused: ${outcome.code} ${outcome.message}`)
}

/** The rich report's chart, as a report holds it. */
function chartIn(report: ReportDefinition): ChartComponent {
  return componentAt(report, 'sales')?.component as ChartComponent
}

/** `report` with its component `id`, of `kind`, patched as `patch` says, through the command a builder's edit is. */
function patched<K extends ComponentKind>(report: ReportDefinition, id: string, kind: K, patch: ComponentPatch<K>): ReportDefinition {
  const outcome = updateComponent(report, id, kind, patch)
  if (!outcome.ok) throw new Error(`refused: ${outcome.message}`)
  return outcome.report
}

/** `report` with its chart patched as `patch` says. */
const withChart = (report: ReportDefinition, patch: ComponentPatch<'chart'>): ReportDefinition => patched(report, 'sales', 'chart', patch)

/**
 * `report` with a text, `id`, at the top of its summary, printing the
 * parameter `rate` as an amount in `currency`, and the parameters it reads:
 * an amount the report already prints, which a chart's Amount is offered.
 */
function printing(report: ReportDefinition, id: string, currency: CurrencySource): ReportDefinition {
  const text: Component = { id, kind: 'text', content: [{ kind: 'parameter', parameter: 'rate', format: { kind: 'currency', currency, scale: 2 } }] }
  const read: ReportDefinition['parameters'] = [
    { id: 'rate', type: 'decimal', label: 'Rate', required: true },
    ...(currency.kind === 'parameter' ? [{ id: currency.parameter, type: 'string', label: 'Currency', required: true } as const] : []),
  ]
  const parameters = [...report.parameters, ...read.filter((parameter) => !report.parameters.some((held) => held.id === parameter.id))]
  return { ...report, parameters, regions: { ...report.regions, summary: [text, ...report.regions.summary] } }
}

/** The colour each series of `chart` is drawn in, by its id: the one at its place in the chart's palette, else in the standard one (0052). */
const coloursOf = (chart: ChartComponent): Record<string, string | undefined> =>
  Object.fromEntries(chart.series.map((series, index) => [series.id, (chart.palette ?? CHART_PALETTE)[index]]))

/** An editor over `report` with its chart selected. */
function selectedChart(report: ReportDefinition = richReport(), locale: 'en' | 'de-CH' | 'fr-CH' = 'en') {
  const opened = editorOver(report, { locale })
  ok(opened.editor.dispatch({ type: 'select', id: 'sales' }))
  return { ...opened, chart: () => chartIn(opened.session.document()) }
}

/** The field named `label`; fails the test without one. */
function field(state: EditorState, label: string): PropertyField {
  const found = state.properties.fields.find((candidate) => candidate.label === label)
  if (found === undefined) throw new Error(`no field ${label}: ${state.properties.fields.map((candidate) => candidate.label).join(', ')}`)
  return found
}

/** The group named `label`; fails the test without one. */
function group(state: EditorState, label: string): PropertyGroup {
  const found = state.properties.rows.flatMap((row) => ('group' in row ? [row.group] : [])).find((candidate) => candidate.label === label)
  if (found === undefined) throw new Error(`no group ${label}`)
  return found
}

/** The action of the button named `label` in the group named `name`, as a person presses it; fails the test where it is unavailable. */
function button(state: EditorState, name: string, label: string): PropertyGroup['actions'][number]['action'] {
  const found = group(state, name).actions.find((action) => action.label === label)
  if (found === undefined || !found.available) throw new Error(`no available ${label} in ${name}`)
  return found.action
}

/** Who says what of the last edit: the history's next undo and the live region. */
const said = (state: EditorState) => [state.history.undoLabel, state.status.text]

describe('a chart’s properties', () => {
  // A property with no field is one a person can change only in JSON, and
  // a field drawn with the wrong control is one a screen reader names
  // wrongly: each is named, and drawn, as the format holds it.
  test('show a field for every property a person edits, by its name, with the control its value needs', () => {
    const { editor } = selectedChart()
    const shown = editor.state().properties.fields.map((candidate) => [candidate.label, candidate.kind, candidate.value])
    expect(shown.slice(0, -2)).toEqual([
      ['Kind of chart', 'select', 'bar'],
      ['Title', 'text', ''],
      ['Width (mm)', 'length', expect.any(String)],
      ['Height (mm)', 'length', expect.any(String)],
      ['Category', 'select', 'field:detail:site'],
      ['Order of categories', 'select', 'data'],
      ['Categories printed as', 'select', ''],
      ['Rows without a category', 'text', ''],
      ['Category axis title', 'text', ''],
      ['Value axis title', 'text', ''],
      ['Series 1: label', 'text', 'Amount'],
      ['Series 1: function', 'select', 'sum'],
      ['Series 1: field', 'select', 'field:detail:amount'],
      ['Series 1: places of rounding', 'number', ''],
      ['Values printed as', 'select', 'number'],
      ['Decimal places', 'number', '2'],
      ['Group digits', 'boolean', true],
      ['Text when there is nothing to draw', 'text', 'No data.'],
      ['Print each value at its mark', 'boolean', false],
    ])
    expect(field(editor.state(), 'Kind of chart').options?.map((option) => option.label)).toEqual(['Bar chart', 'Line chart', 'Pie chart'])
    // A sum totals numbers: the text fields are not offered to it.
    expect(field(editor.state(), 'Series 1: field').options?.map((option) => option.label)).toEqual(['Amount'])
    expect(group(editor.state(), 'Series').actions.map((action) => [action.label, action.available])).toEqual([['Add series', true]])
    expect(group(editor.state(), 'Colours').actions.map((action) => action.label)).toEqual(['Choose colours'])
  })

  // A pie has no axis: a field for its axis titles would be one the
  // validator refuses whatever is typed in it.
  test('show no axis titles for a pie', () => {
    const { editor } = selectedChart(withChart(richReport(), { chart: 'pie' }))
    const labels = editor.state().properties.fields.map((candidate) => candidate.label)
    expect(labels).not.toContain('Category axis title')
    expect(labels).not.toContain('Value axis title')
  })

  // Each edit is one command and one undo step, of the one property the
  // field names: an edit that also changed another property would take a
  // person's work with it, and one that took two steps would be undone
  // half.
  test.each([
    ['/chart', 'line', { chart: 'line' }],
    ['/title', 'Sales by site', { title: 'Sales by site' }],
    ['/category/order', 'desc', { category: { field: { dataset: 'detail', field: 'site' }, order: 'desc' } }],
    [
      '/category/format',
      'text:upper',
      { category: { field: { dataset: 'detail', field: 'site' }, order: 'data', format: { kind: 'text', transform: 'upper' } } },
    ],
    ['/category/nullLabel', 'None', { category: { field: { dataset: 'detail', field: 'site' }, order: 'data', nullLabel: 'None' } }],
    ['/valueTitle', 'CHF', { valueTitle: 'CHF' }],
    ['/series/0/label', 'Sales', { series: [{ id: 'series-1', label: 'Sales', fn: 'sum', of: { dataset: 'detail', field: 'amount' } }] }],
    ['/valueFormat/scale', '0', { valueFormat: { kind: 'number', scale: 0, grouping: true } }],
    ['/valueFormat/grouping', false, { valueFormat: { kind: 'number', scale: 2, grouping: false } }],
    ['/emptyText', 'Nothing sold.', { emptyText: 'Nothing sold.' }],
    ['/valueLabels', true, { valueLabels: true }],
  ] as const)('write %s as one step of that property alone', (key, value, written) => {
    const { editor, session, chart } = selectedChart()
    const before = chart()
    ok(editor.dispatch({ type: 'setProperty', key, value }))
    expect(session.revision()).toBe(1)
    expect(chart()).toEqual({ ...before, ...written })
    ok(editor.dispatch({ type: 'undo' }))
    expect(chart()).toEqual(before)
  })

  // A category's format stays where it still prints the new field, and
  // goes with the field it printed where it cannot: kept, the validator
  // would refuse the choice, and a person could change the category only
  // by first undoing its format.
  test('keep the category’s order, and its format where it prints the new field', () => {
    const { editor, chart } = selectedChart(withChart(richReport(), { category: { field: { dataset: 'detail', field: 'amount' }, order: 'desc' } }))
    ok(editor.dispatch({ type: 'setProperty', key: '/category/format', value: 'number' }))
    expect(chart().category.format).toEqual({ kind: 'number', scale: 2, grouping: true })
    ok(editor.dispatch({ type: 'setProperty', key: '/category/field', value: 'field:detail:site' }))
    expect(chart().category).toEqual({ field: { dataset: 'detail', field: 'site' }, order: 'desc' })
    ok(editor.dispatch({ type: 'setProperty', key: '/category/format', value: 'text:lower' }))
    ok(editor.dispatch({ type: 'setProperty', key: '/category/field', value: 'field:detail:sku' }))
    expect(chart().category).toEqual({ field: { dataset: 'detail', field: 'sku' }, order: 'desc', format: { kind: 'text', transform: 'lower' } })
  })

  // A format written by hand that the choice does not offer would show as
  // no choice, and be lost to a person who saved without touching it.
  test('offer a category format the report holds that the choice has no option for, as it stands', () => {
    const held = withChart(richReport(), {
      category: { field: { dataset: 'detail', field: 'amount' }, order: 'data', format: { kind: 'number', scale: 1, grouping: false } },
    })
    const { editor } = selectedChart(held)
    const format = field(editor.state(), 'Categories printed as')
    expect([format.value, format.options?.map((option) => option.label)]).toEqual([
      'held',
      ['As the data gives it', 'Capitals', 'Small letters', 'Digits grouped', 'As the report holds it'],
    ])
  })

  // Nothing a person wrote is taken away to make a kind fit: a pie
  // chosen for two series is refused on Kind, in the validator's words,
  // and the chart is as it was.
  test('refuse a pie for a chart of two series on its Kind, with the validator’s sentence, the chart unchanged', () => {
    const { editor, chart } = selectedChart()
    ok(editor.dispatch({ type: 'addItem', key: '/series' }))
    const before = chart()
    expect(editor.dispatch({ type: 'setProperty', key: '/chart', value: 'pie' })).toMatchObject({ ok: false, code: 'refused' })
    expect(chart()).toBe(before)
    expect(field(editor.state(), 'Kind of chart')).toMatchObject({ value: 'pie', error: 'a pie is the shares of one series, and this chart has 2' })
    ok(editor.dispatch({ type: 'removeItem', key: '/series/1' }))
    ok(editor.dispatch({ type: 'setProperty', key: '/chart', value: 'pie' }))
    expect(chart().chart).toBe('pie')
  })

  // An average is rounded (0052): refused until a rounding was typed, the
  // choice would fail every time it is first made. It brings one at its
  // field's places, in the same step, and the live region says so; undone,
  // both go.
  test('bring a rounding with an average, at its field’s places, in the same step, and say so', () => {
    const { editor, session, chart } = selectedChart()
    const before = chart()
    ok(editor.dispatch({ type: 'setProperty', key: '/series/0/fn', value: 'avg' }))
    expect(chart().series[0]).toEqual({ ...before.series[0], fn: 'avg', rounding: { scale: 2, mode: 'half-away-from-zero' } })
    expect(session.revision()).toBe(1)
    expect(said(editor.state())).toEqual([
      'Change Series 1: function',
      'Changed Series 1: function. An average is rounded, so it is rounded to 2 places, as its field is.',
    ])
    expect(field(editor.state(), 'Series 1: places of rounding').value).toBe('2')
    expect(field(editor.state(), 'Series 1: rounding rule').value).toBe('half-away-from-zero')
    // Another function keeps what the average brought: nothing a person can see is taken away.
    ok(editor.dispatch({ type: 'setProperty', key: '/series/0/fn', value: 'max' }))
    expect(chart().series[0]?.rounding).toEqual({ scale: 2, mode: 'half-away-from-zero' })
    ok(editor.dispatch({ type: 'undo' }))
    ok(editor.dispatch({ type: 'undo' }))
    expect(chart()).toEqual(before)
  })

  // A series' places emptied declares no rounding, and typed declares one;
  // the rule and the multiple are shown only while there is one to edit.
  test('declare a series’ rounding by its places, and take it away by emptying them', () => {
    const { editor, chart } = selectedChart()
    ok(editor.dispatch({ type: 'setProperty', key: '/series/0/rounding/scale', value: '2' }))
    expect(chart().series[0]?.rounding).toEqual({ scale: 2, mode: 'half-away-from-zero' })
    ok(editor.dispatch({ type: 'setProperty', key: '/series/0/rounding/mode', value: 'half-even' }))
    ok(editor.dispatch({ type: 'setProperty', key: '/series/0/rounding/increment', value: '0.05' }))
    expect(chart().series[0]?.rounding).toEqual({ scale: 2, mode: 'half-even', increment: '0.05' })
    ok(editor.dispatch({ type: 'setProperty', key: '/series/0/rounding/scale', value: '' }))
    expect(chart().series[0]).not.toHaveProperty('rounding')
    expect(editor.state().properties.fields.map((candidate) => candidate.label)).not.toContain('Series 1: rounding rule')
  })

  // report-core's diagnostics stand where a person fixes them: the value
  // format's places, for a rounding printed at fewer; a series' places,
  // for a rounding of what has none. On no field, the problem would be
  // in the problems pane alone, beside a pane that shows nothing wrong.
  test('show a rounding printed again on Decimal places, and a rounding of a whole number on the series’ places', () => {
    const { editor } = selectedChart()
    ok(editor.dispatch({ type: 'setProperty', key: '/series/0/rounding/scale', value: '3' }))
    expect(field(editor.state(), 'Decimal places').error).toContain('is rounded to 3 places as it declares, and printed at 2')
    expect(field(editor.state(), 'Series 1: places of rounding').error).toBeUndefined()
    ok(editor.dispatch({ type: 'setProperty', key: '/valueFormat/scale', value: '3' }))
    expect(field(editor.state(), 'Decimal places').error).toBeUndefined()
    ok(editor.dispatch({ type: 'setProperty', key: '/series/0/fn', value: 'count' }))
    expect(field(editor.state(), 'Series 1: places of rounding').error).toContain('has no places to round')
  })

  // An amount without a currency is no amount: Amount takes the currency
  // the report already prints, or CHF where it prints none, and the field
  // shows which, so a person sees it and can change it.
  test('print the values as an amount in the currency the report prints, else in CHF, shown on its field', () => {
    const plain = selectedChart()
    ok(plain.editor.dispatch({ type: 'setProperty', key: '/valueFormat/kind', value: 'currency' }))
    expect(plain.chart().valueFormat).toEqual({ kind: 'currency', currency: { kind: 'code', code: 'CHF' }, scale: 2 })
    expect([field(plain.editor.state(), 'Currency').value, field(plain.editor.state(), 'Currency code').value]).toEqual(['code', 'CHF'])
    expect(plain.session.revision()).toBe(1)

    const { editor, chart } = selectedChart(printing(richReport(), 'in-currency', { kind: 'parameter', parameter: 'currency' }))
    ok(editor.dispatch({ type: 'setProperty', key: '/valueFormat/kind', value: 'currency' }))
    expect(chart().valueFormat).toEqual({ kind: 'currency', currency: { kind: 'parameter', parameter: 'currency' }, scale: 2 })
    expect(field(editor.state(), 'Currency').value).toBe('parameter:currency')
    // Number again keeps its places.
    ok(editor.dispatch({ type: 'setProperty', key: '/valueFormat/kind', value: 'number' }))
    expect(chart().valueFormat).toEqual({ kind: 'number', scale: 2, grouping: true })
  })

  // A chart has no current row (0093): offered a currency the report
  // reads from a detail row, the chart would print in a currency it cannot
  // read. That one is passed by for the next the report prints, and where
  // there is none, for CHF.
  test('pass a currency the report reads from a detail row by, for the next it prints, else CHF', () => {
    const report = richReport()
    const lines = componentAt(report, 'lines')?.component as TableComponent
    const byRow: CurrencySource = { kind: 'field', field: { dataset: 'detail', field: 'sku' } }
    const columns = lines.columns.map((column) =>
      column.id === 'amount'
        ? { ...column, value: { kind: 'field', field: { dataset: 'detail', field: 'amount' }, format: { kind: 'currency', currency: byRow, scale: 2 } } }
        : column,
    ) as TableComponent['columns']
    const inRows = patched(report, 'lines', 'table', { columns })
    const alone = selectedChart(inRows)
    ok(alone.editor.dispatch({ type: 'setProperty', key: '/valueFormat/kind', value: 'currency' }))
    expect(alone.chart().valueFormat).toEqual({ kind: 'currency', currency: { kind: 'code', code: 'CHF' }, scale: 2 })

    const later = selectedChart(printing(inRows, 'in-euros', { kind: 'code', code: 'EUR' }))
    ok(later.editor.dispatch({ type: 'setProperty', key: '/valueFormat/kind', value: 'currency' }))
    expect(later.chart().valueFormat).toEqual({ kind: 'currency', currency: { kind: 'code', code: 'EUR' }, scale: 2 })
  })

  // A report paid by a QR-bill in euros prints its amounts in euros: one
  // that prints no amount yet is offered its bill's currency, not francs,
  // which would put two currencies on one invoice.
  test('offer the QR-bill’s currency where the report prints no amount', () => {
    const rich = richReport()
    // An invoice is paid by its bill or by an EPC code, as the billed report is.
    const summary = rich.regions.summary.filter((component) => component.kind !== 'epcQrCode')
    // A bill in euros is paid to an IBAN with no QR reference (IG 2.4, 2.10): SIX's third example's account.
    const { reference: _qrReference, ...bill } = richBill()
    const euros = { ...bill, account: [{ kind: 'text', text: QR_BILL_EXAMPLE.account }], currency: 'EUR' } as const
    const billed: ReportDefinition = { ...rich, regions: { ...rich.regions, summary }, paymentPart: euros }
    const { editor, chart } = selectedChart(billed)
    ok(editor.dispatch({ type: 'setProperty', key: '/valueFormat/kind', value: 'currency' }))
    expect(chart().valueFormat).toEqual({ kind: 'currency', currency: { kind: 'code', code: 'EUR' }, scale: 2 })
    expect(field(editor.state(), 'Currency code').value).toBe('EUR')
  })

  // A Currency set back to A code, after a parameter, is written in the
  // code the report is offered, not in francs: in a report that prints
  // euros, a person choosing a code would otherwise get CHF unasked.
  test('write A code, chosen after another currency, in the code the report prints', () => {
    const report = printing(printing(richReport(), 'in-currency', { kind: 'parameter', parameter: 'currency' }), 'in-euros', { kind: 'code', code: 'EUR' })
    const { editor, chart } = selectedChart(report)
    ok(editor.dispatch({ type: 'setProperty', key: '/valueFormat/kind', value: 'currency' }))
    ok(editor.dispatch({ type: 'setProperty', key: '/valueFormat/currency', value: 'parameter:currency' }))
    expect(chart().valueFormat).toEqual({ kind: 'currency', currency: { kind: 'parameter', parameter: 'currency' }, scale: 2 })
    ok(editor.dispatch({ type: 'setProperty', key: '/valueFormat/currency', value: 'code' }))
    expect(chart().valueFormat).toEqual({ kind: 'currency', currency: { kind: 'code', code: 'EUR' }, scale: 2 })
  })

  // A problem with an amount's currency stands on Currency, the field
  // that fixes it, and not also on Decimal places, which is diagnosed at
  // the whole format for a rounding printed again: on both, a person who
  // changed the places would see the problem stay. report-core says
  // nothing of a chart's currency yet, so the pane is handed one where it
  // would stand.
  test('show a problem with the currency on Currency, and not on Decimal places', () => {
    const report = withChart(richReport(), { valueFormat: { kind: 'currency', currency: { kind: 'code', code: 'EUR' }, scale: 2 } })
    const target = propertyTarget(report, { id: 'sales' })
    if (target === undefined) throw new Error('the chart is not selectable')
    const t = editorText('en')
    const errorsWith = (path: string): Record<string, string | undefined> => {
      const about: Diagnostic = {
        severity: 'error',
        code: 'format-rounds-again',
        message: `about ${path}`,
        sentence: { id: 'compiler', values: { message: `about ${path}` } },
        path: `${target.path}${path}`,
        componentId: 'sales',
      }
      const { fields } = propertyPanel(target, specsOf(target, report, t, 'en'), '', new Map(), [about], t, 'en')
      return Object.fromEntries(
        ['Decimal places', 'Currency', 'Currency code'].map((label) => [label, fields.find((candidate) => candidate.label === label)?.error]),
      )
    }
    expect(errorsWith('/valueFormat/currency')).toEqual({ 'Decimal places': undefined, Currency: 'about /valueFormat/currency', 'Currency code': undefined })
    expect(errorsWith('/valueFormat')).toEqual({ 'Decimal places': 'about /valueFormat', Currency: undefined, 'Currency code': undefined })
  })
})

describe('a chart’s series', () => {
  // A series added, moved and removed is one step each, each named, the
  // new one the next number of the detail rows not yet totalled, else the
  // rows counted, its words the report's.
  test('add, move and remove one, one step each', () => {
    const { editor, chart } = selectedChart()
    ok(editor.dispatch({ type: 'addItem', key: '/series' }))
    expect(chart().series[1]).toEqual({ id: 'series-2', label: editorText('de-CH')('default.chartCount'), fn: 'count' })
    expect(said(editor.state())).toEqual(['Add series', 'Added Series 2.'])
    ok(editor.dispatch({ type: 'moveItem', key: '/series/1', to: 0 }))
    expect(chart().series.map((series) => series.id)).toEqual(['series-2', 'series-1'])
    expect(said(editor.state())).toEqual(['Move series', 'Moved Series 2 to place 1.'])
    ok(editor.dispatch({ type: 'removeItem', key: '/series/0' }))
    expect(chart().series.map((series) => series.id)).toEqual(['series-1'])
    expect(said(editor.state())).toEqual(['Remove series', 'Removed Series 1.'])
    ok(editor.dispatch({ type: 'undo' }))
    expect(chart().series.map((series) => series.id)).toEqual(['series-2', 'series-1'])
    expect(editor.state().selection).toEqual({ id: 'sales' })
  })

  // A chart totals one series at least: the last one's Remove is refused
  // with the validator's reason, whole, and the chart keeps it. Held by
  // its prefix, any reason -- another rule's, or none -- would pass.
  test('refuse the last series’ removal with the validator’s reason', () => {
    const { editor, chart } = selectedChart()
    const before = chart()
    expect(editor.dispatch({ type: 'removeItem', key: '/series/0' })).toMatchObject({ ok: false, code: 'refused' })
    expect(chart()).toBe(before)
    expect(editor.state().status.text).toBe('Did not remove Series 1: holds 0 entries; at least 1 are needed')
  })

  // Move down is its own button's action, Move up's mirror: one that
  // moved another item, or the other way, would scramble a person's
  // series. The last one's is unavailable.
  test('move a series down with its Move down button, one step', () => {
    const { editor, chart } = selectedChart(withChart(richReport(), { series: [...chartIn(richReport()).series, { id: 'rows', label: 'Rows', fn: 'count' }] }))
    ok(editor.dispatch(button(editor.state(), 'Series 1', 'Move series 1 down')))
    expect(chart().series.map((series) => series.id)).toEqual(['rows', 'series-1'])
    expect(said(editor.state())).toEqual(['Move series', 'Moved Series 1 to place 2.'])
    expect(group(editor.state(), 'Series 2').actions.find((action) => action.label === 'Move series 2 down')?.available).toBe(false)
    ok(editor.dispatch({ type: 'undo' }))
    expect(chart().series.map((series) => series.id)).toEqual(['series-1', 'rows'])
  })

  // A series and a colour, and the series' list, are added and removed by
  // the list's buttons: an add or a removal of their group says so. Said in
  // a text's run's words, it would send a person to a field that is not
  // there.
  test('say a series, a colour and the series’ list belong to a list when their group is added or removed', () => {
    const { editor, session } = selectedChart(withChart(richReport(), { palette: ['#111111'] }))
    const belongs = (name: string) => ({ ok: false, code: 'unavailable', message: `${name} belongs to a list: its own buttons add and remove its items.` })
    expect(editor.dispatch({ type: 'removeGroup', key: '/series/0' })).toMatchObject(belongs('Series 1'))
    expect(editor.dispatch({ type: 'removeGroup', key: '/series' })).toMatchObject(belongs('Series'))
    expect(editor.dispatch({ type: 'addGroup', key: '/palette/0' })).toMatchObject(belongs('Colour 1'))
    expect(session.revision()).toBe(0)
  })

  // Past the palette's colours a series would be drawn in a colour nobody
  // chose: Add series is unavailable, and sent anyway, refused saying why.
  test('mark Add series unavailable at as many series as the palette has colours', () => {
    const counted = (field: string | undefined): ChartSeries => ({
      id: `count-${field ?? 'rows'}`,
      label: 'Count',
      fn: 'count',
      ...(field === undefined ? {} : { of: { dataset: 'detail', field } }),
    })
    const amount = { dataset: 'detail', field: 'amount' } as const
    const series: ChartSeries[] = [
      counted(undefined),
      counted('site'),
      counted('sku'),
      counted('amount'),
      { id: 'sum', label: 'Sum', fn: 'sum', of: amount },
      { id: 'avg', label: 'Average', fn: 'avg', of: amount, rounding: { scale: 2, mode: 'half-away-from-zero' } },
      { id: 'min', label: 'Least', fn: 'min', of: amount },
      { id: 'max', label: 'Greatest', fn: 'max', of: amount },
    ]
    expect(series).toHaveLength(MAX_CHART_SERIES)
    const { editor, chart } = selectedChart(withChart(richReport(), { series }))
    expect(group(editor.state(), 'Series').actions[0]?.available).toBe(false)
    expect(editor.dispatch({ type: 'addItem', key: '/series' })).toMatchObject({
      ok: false,
      code: 'unavailable',
      message: 'The chart has as many series as the palette has colours: remove one first.',
    })
    expect(chart().series).toHaveLength(MAX_CHART_SERIES)
  })
})

describe('a chart’s colours', () => {
  // Chosen, the chart's colours are the standard ones to start from, each
  // a field; Add colour puts the first standard one it lacks, and is
  // unavailable at as many as the standard has; given back, the palette
  // goes: each one step, said.
  test('choose colours, change one, remove and add one, and give the standard ones back, one step each', () => {
    const { editor, chart } = selectedChart()
    ok(editor.dispatch({ type: 'addGroup', key: '/palette' }))
    expect(chart().palette).toEqual(CHART_PALETTE)
    expect(said(editor.state())).toEqual(['Choose colours', 'The chart prints in colours of its own.'])
    ok(editor.dispatch({ type: 'setProperty', key: '/palette/1', value: '#123456' }))
    expect(chart().palette?.[1]).toBe('#123456')
    expect(group(editor.state(), 'Colours').actions.map((action) => [action.label, action.available])).toEqual([
      ['Add colour', false],
      ['Use the standard colours', true],
    ])
    ok(editor.dispatch({ type: 'removeItem', key: '/palette/0' }))
    expect(chart().palette).toHaveLength(CHART_PALETTE.length - 1)
    expect(said(editor.state())).toEqual(['Remove colour', 'Removed Colour 1.'])
    ok(editor.dispatch({ type: 'addItem', key: '/palette' }))
    expect(chart().palette?.at(-1)).toBe(CHART_PALETTE[0])
    ok(editor.dispatch({ type: 'removeGroup', key: '/palette' }))
    expect(chart()).not.toHaveProperty('palette')
    expect(said(editor.state())).toEqual(['Use the standard colours', 'The chart prints in the standard colours again.'])
  })

  // A bar of two series draws each in a colour of its own: a colour
  // removed below the series' count is refused with the validator's
  // reason, the palette kept.
  test('refuse a colour removed below the series’ count, with the validator’s reason', () => {
    const report = withChart(richReport(), {
      series: [...chartIn(richReport()).series, { id: 'rows', label: 'Rows', fn: 'count' }],
      palette: ['#1f77b4', '#d95f02'],
    })
    const { editor, chart } = selectedChart(report)
    const before = chart()
    expect(editor.dispatch({ type: 'removeItem', key: '/palette/1' })).toMatchObject({ ok: false, code: 'refused' })
    expect(chart()).toBe(before)
    expect(editor.state().status.text).toBe(
      'Did not remove Colour 2: this chart has 2 series, and its palette colours 1 of them; each series is drawn in a colour of its own',
    )
  })
})

describe('a chart’s colours, which go by place', () => {
  // Each series is drawn in the colour at its place (0052), and the
  // palette is a list of its own: a series moved or removed, or a colour
  // removed, moves the colour of every series after it, and the builder
  // says nothing of it, which the release report lists as a limitation.
  // Colours kept with their series would make that limitation untrue.
  test('draw each series in the colour at its place, whatever was moved or removed, and say nothing of it', () => {
    const three = withChart(richReport(), {
      series: [
        ...chartIn(richReport()).series,
        { id: 'rows', label: 'Rows', fn: 'count' },
        { id: 'sites', label: 'Sites', fn: 'count', of: { dataset: 'detail', field: 'site' } },
      ],
      palette: ['#111111', '#222222', '#333333'],
    })
    const { editor, chart } = selectedChart(three)
    expect(coloursOf(chart())).toEqual({ 'series-1': '#111111', rows: '#222222', sites: '#333333' })
    ok(editor.dispatch({ type: 'moveItem', key: '/series/2', to: 1 }))
    expect(chart().palette).toEqual(['#111111', '#222222', '#333333'])
    expect(coloursOf(chart())).toEqual({ 'series-1': '#111111', sites: '#222222', rows: '#333333' })
    expect(editor.state().status.text).toBe('Moved Series 3 to place 2.')
    ok(editor.dispatch({ type: 'removeItem', key: '/series/0' }))
    expect(coloursOf(chart())).toEqual({ sites: '#111111', rows: '#222222' })
    expect(editor.state().status.text).toBe('Removed Series 1.')
    ok(editor.dispatch({ type: 'removeItem', key: '/palette/0' }))
    expect(coloursOf(chart())).toEqual({ sites: '#222222', rows: '#333333' })
    expect(editor.state().status.text).toBe('Removed Colour 1.')
  })

  // The standard colours go by place too: a chart with no palette of its
  // own draws its moved series in the other's standard colour.
  test('draw a moved series in the standard colour at its new place', () => {
    const { editor, chart } = selectedChart(withChart(richReport(), { series: [...chartIn(richReport()).series, { id: 'rows', label: 'Rows', fn: 'count' }] }))
    ok(editor.dispatch({ type: 'moveItem', key: '/series/1', to: 0 }))
    expect(coloursOf(chart())).toEqual({ rows: CHART_PALETTE[0], 'series-1': CHART_PALETTE[1] })
  })

  // Move down is its own button's action: one that moved another colour,
  // or the other way, would recolour a person's series unasked.
  test('move a colour down with its Move down button, one step', () => {
    const { editor, chart } = selectedChart(withChart(richReport(), { palette: ['#111111', '#222222'] }))
    ok(editor.dispatch(button(editor.state(), 'Colour 1', 'Move colour 1 down')))
    expect(chart().palette).toEqual(['#222222', '#111111'])
    expect(said(editor.state())).toEqual(['Move colour', 'Moved Colour 1 to place 2.'])
    expect(group(editor.state(), 'Colour 2').actions.find((action) => action.label === 'Move colour 2 down')?.available).toBe(false)
    ok(editor.dispatch({ type: 'undo' }))
    expect(chart().palette).toEqual(['#111111', '#222222'])
  })
})

describe('a chart’s words in a language the report declares', () => {
  const declared = (): ReportDefinition => ({ ...richReport(), translations: [{ locale: 'fr-CH', words: [], expressions: [] }] })

  // Each word the chart holds is the language's field, empty until
  // written, the report's word its placeholder; a word it does not hold
  // has no field there, being the report's own to add. Written, the word
  // is the translation's, and the chart is the report's as it was.
  test('show each word’s translation, no field for a word the chart does not hold, and write the translation alone', () => {
    const { editor, session, chart } = selectedChart(declared())
    ok(editor.dispatch({ type: 'setLanguage', locale: 'fr-CH' }))
    ok(editor.dispatch({ type: 'select', id: 'sales' }))
    const labels = editor.state().properties.fields.map((candidate) => candidate.label)
    for (const absent of ['Title', 'Rows without a category', 'Category axis title', 'Value axis title']) expect(labels).not.toContain(absent)
    expect(field(editor.state(), 'Text when there is nothing to draw')).toMatchObject({ value: '', placeholder: 'No data.', missing: true })
    expect(field(editor.state(), 'Series 1: label')).toMatchObject({ value: '', placeholder: 'Amount', missing: true })
    const before = chart()
    ok(editor.dispatch({ type: 'setProperty', key: '/emptyText', value: 'Aucune donnée.' }))
    expect(session.document().translations?.[0]?.words).toEqual([{ word: 'No data.', text: 'Aucune donnée.' }])
    expect(chart()).toEqual(before)
  })
})
