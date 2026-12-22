/**
 * The builder scenarios about the data a report reads (0106): a field read
 * once per report placed on the page by the keyboard, a text that prints its
 * value; one read once per row placed between two of a table's columns, a
 * column of its own; one that no place takes, which says why and starts
 * nothing; and the pane hidden and shown again. A pointer's drag ends at the
 * same places, which each builder's own suite and the Studio's browser gate
 * drive. Their own report, an order with a customer, its lines and a photo
 * of each, since the scenario report reads no data.
 */
import type { ReportDefinition, TableComponent } from '@formancy/report-spec'
import { walkComponents } from '@formancy/report-spec'
import type { BuilderScenario, ScenarioQuery, ScenarioStep } from './scenario-steps.js'
import { editorText } from './text.js'
import type { EditorLocale } from './text.js'

const detail = (field: string) => ({ kind: 'field', field: { dataset: 'detail', field } }) as const

const LINES: TableComponent = {
  id: 'lines',
  kind: 'table',
  dataset: 'detail',
  columns: [
    { id: 'item', header: 'Item', width: 'fill', align: 'left', value: detail('item') },
    { id: 'quantity', header: 'Quantity', width: 80, align: 'right', value: detail('quantity') },
  ],
  emptyText: 'No lines.',
  repeatHeader: true,
}

const ORDER: ReportDefinition = {
  reportSpecVersion: '0',
  id: 'order-data',
  title: 'Order',
  locale: 'en',
  page: { size: 'A4', orientation: 'portrait', margins: { top: 56.69, right: 56.69, bottom: 56.69, left: 56.69 } },
  styles: [],
  datasets: {
    header: { id: 'order-head', fields: [{ id: 'customer', type: 'string', label: 'Customer', nullable: false }] },
    detail: {
      id: 'order-lines',
      fields: [
        { id: 'item', type: 'string', label: 'Item', nullable: false },
        { id: 'quantity', type: 'integer', label: 'Quantity', nullable: false },
        { id: 'price', type: 'decimal', label: 'Price', nullable: false, scale: 2 },
        { id: 'photo', type: 'image', label: 'Photo', nullable: true },
      ],
    },
  },
  parameters: [],
  assets: [],
  aggregates: [],
  regions: { reportHeader: [], pageHeader: [], body: [LINES], pageFooter: [], summary: [] },
}

/** A fresh copy. Every runner opens a session over it, which refuses a report the validator does. */
const order = (): ReportDefinition => JSON.parse(JSON.stringify(ORDER)) as ReportDefinition

/** The headers of the order's table, in order. */
const headersOf = (report: ReportDefinition): readonly string[] =>
  walkComponents(report).flatMap(({ component }) => (component.kind === 'table' ? component.columns.map((column) => column.header) : []))

/** Whether a text of the report prints the customer's value, and not its label typed. */
const printsCustomer = (report: ReportDefinition): boolean =>
  walkComponents(report).some(
    ({ component }) =>
      component.kind === 'text' && component.content.some((run) => run.kind === 'field' && run.field.dataset === 'header' && run.field.field === 'customer'),
  )

/** The scenarios about the report's data, in the editor's words for `locale`. */
export function dataScenarios(locale: EditorLocale): readonly BuilderScenario[] {
  const t = editorText(locale)
  const button = (name: string, pressed?: boolean): ScenarioQuery => ({ role: 'button', name, ...(pressed === undefined ? {} : { pressed }) })
  /** A field of the data as its button is named: its label, and what it holds. */
  const field = (label: string, type: 'string' | 'decimal' | 'image'): ScenarioQuery => button(`${label} ${t(`data.type.${type}`)}`)
  const said: ScenarioQuery = { role: 'status', name: '' }
  const table = t('kind.table')
  const undo: ScenarioStep = { do: 'click', ...button(t('action.undo')) }
  const scenario = (name: string, steps: readonly ScenarioStep[]): BuilderScenario => ({ name, locale, report: order, steps })

  return [
    scenario('place a field of the data on the page by the keyboard, and undo it', [
      { do: 'click', ...field('Customer', 'string') },
      { do: 'click', ...button(t('target.before', { where: t('region.body'), name: table })) },
      { expect: 'document', says: 'a text prints the customer, whoever it is', check: printsCustomer },
      { expect: 'present', role: 'treeitem', name: '[Customer]', selected: true },
      undo,
      { expect: 'document', says: 'the text is gone again', check: (report) => !printsCustomer(report) },
    ]),
    scenario('place a field of a row between two columns of a table, and undo it', [
      { do: 'click', ...field('Price', 'decimal') },
      { do: 'click', ...button(t('target.after', { where: table, name: 'Item' })) },
      { expect: 'document', says: 'the price has a column between the two', check: (report) => headersOf(report).join() === 'Item,Price,Quantity' },
      { expect: 'present', role: 'treeitem', name: 'Price', selected: true },
      { expect: 'text', ...said, text: t('status.inserted', { name: 'Price' }) },
      undo,
      { expect: 'document', says: 'the table has its two columns again', check: (report) => headersOf(report).join() === 'Item,Quantity' },
    ]),
    scenario('press a field no place takes, and be told why', [
      { do: 'click', ...field('Photo', 'image') },
      { expect: 'text', ...said, text: t('data.rowImage', { name: 'Photo' }) },
      { expect: 'absent', ...button(t('places.cancel')) },
    ]),
    scenario('hide the data, and show it again from the toolbar', [
      { do: 'click', ...button(t('action.hidePane', { pane: t('pane.data') })) },
      { expect: 'absent', ...field('Customer', 'string') },
      { expect: 'present', ...button(t('pane.data')), pressed: false },
      { expect: 'present', role: 'tree', name: t('pane.outline') },
      { do: 'click', ...button(t('pane.data')) },
      { expect: 'present', ...field('Customer', 'string') },
      { expect: 'present', ...button(t('pane.data')), pressed: true },
    ]),
  ]
}
