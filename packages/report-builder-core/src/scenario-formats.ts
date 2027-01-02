/**
 * The builder scenarios about how a value prints (0157): on an invoice,
 * the date set to a long date and the quantity to no decimal places, each
 * undone in one step; and an e-invoice amount printed at one place, refused
 * on Decimal places.
 */
import type { ReportDefinition, TableComponent, TextComponent } from '@formancy/report-spec'
import { PROPERTY_ROLES } from './model-properties.js'
import { invoicedScenarioReport } from './scenario-e-invoice.js'
import type { BuilderScenario, ScenarioQuery } from './scenario-steps.js'
import { editorText } from './text.js'
import type { EditorLocale } from './text.js'

const header = (field: string) => ({ dataset: 'header' as const, field })
const detail = (field: string) => ({ dataset: 'detail' as const, field })

/** An invoice's date in a sentence, and its quantity in a column: what the done criterion sets. */
export function formattedInvoice(): ReportDefinition {
  return {
    reportSpecVersion: '0',
    id: 'invoice',
    title: 'Invoice',
    locale: 'en',
    page: { size: 'A4', orientation: 'portrait', margins: { top: 56.69, right: 56.69, bottom: 56.69, left: 56.69 } },
    styles: [],
    datasets: {
      header: { id: 'invoice', fields: [{ id: 'issuedOn', type: 'date', label: 'Date', nullable: false }] },
      detail: { id: 'lines', fields: [{ id: 'quantity', type: 'decimal', label: 'Quantity', nullable: false, scale: 2 }] },
    },
    parameters: [],
    assets: [],
    aggregates: [],
    regions: {
      reportHeader: [
        {
          id: 'issued-on',
          kind: 'text',
          content: [
            { kind: 'text', text: 'Date: ' },
            { kind: 'field', field: header('issuedOn'), format: { kind: 'date', style: 'medium' } },
          ],
        },
      ],
      pageHeader: [],
      body: [
        {
          id: 'positions',
          kind: 'table',
          dataset: 'detail',
          columns: [
            {
              id: 'quantity',
              header: 'Quantity',
              width: 'fill',
              align: 'right',
              value: { kind: 'field', field: detail('quantity'), format: { kind: 'number', scale: 2, grouping: true } },
            },
          ],
          emptyText: 'No lines.',
          repeatHeader: true,
        },
      ],
      pageFooter: [],
      summary: [],
    },
  }
}

const dateOf = (report: ReportDefinition): TextComponent['content'][number] | undefined => {
  const found = report.regions.reportHeader.find((component) => component.id === 'issued-on')
  return found?.kind === 'text' ? found.content[1] : undefined
}

const quantityOf = (report: ReportDefinition): TableComponent['columns'][number]['value'] | undefined => {
  const table = report.regions.body.find((component) => component.id === 'positions')
  return table?.kind === 'table' ? table.columns[0]?.value : undefined
}

/** The scenarios, their names in `locale`. */
export function formatScenarios(locale: EditorLocale): readonly BuilderScenario[] {
  const t = editorText(locale)
  const tree = (name: string, selected?: boolean): ScenarioQuery => ({ role: 'treeitem', name, ...(selected === undefined ? {} : { selected }) })
  const printed = (name: string): ScenarioQuery => ({ role: PROPERTY_ROLES.select, name: t('field.printedAs', { name }) })
  const places: ScenarioQuery = { role: PROPERTY_ROLES.number, name: t('field.decimalPlaces') }
  const undo: ScenarioQuery = { role: 'button', name: t('action.undo') }
  const table = t('kind.table')
  return [
    {
      name: 'set the invoice date to a long date and the quantity to no decimal places, and undo each',
      locale,
      report: formattedInvoice,
      steps: [
        { do: 'click', ...tree('Date: [Date]') },
        { do: 'choose', ...printed('Date'), option: t('option.dateLong') },
        {
          expect: 'document',
          says: 'the date prints as a long date',
          check: (report) => {
            const run = dateOf(report)
            return run?.kind === 'field' && run.format?.kind === 'date' && run.format.style === 'long'
          },
        },
        { do: 'click', ...undo },
        {
          expect: 'document',
          says: 'one undo gives the medium date back',
          check: (report) => {
            const run = dateOf(report)
            return run?.kind === 'field' && run.format?.kind === 'date' && run.format.style === 'medium'
          },
        },
        { do: 'click', ...tree(table) },
        { do: 'click', ...tree('Quantity') },
        { do: 'fill', ...places, text: '0' },
        {
          expect: 'document',
          says: 'the quantity prints at no decimal places',
          check: (report) => {
            const run = quantityOf(report)
            return run?.kind === 'field' && run.format?.kind === 'number' && run.format.scale === 0
          },
        },
        { do: 'click', ...undo },
        {
          expect: 'document',
          says: 'one undo gives the two places back',
          check: (report) => {
            const run = quantityOf(report)
            return run?.kind === 'field' && run.format?.kind === 'number' && run.format.scale === 2
          },
        },
      ],
    },
    {
      name: 'refuse an e-invoice amount printed at one place, on Decimal places',
      locale,
      report: invoicedScenarioReport,
      steps: [
        { do: 'click', ...tree(table) },
        { do: 'click', ...tree('Amount') },
        { do: 'fill', ...places, text: '1' },
        { expect: 'invalid', ...places },
        {
          expect: 'document',
          says: 'the amount prints at one place, and the field says so',
          check: (report) => {
            const table = report.regions.body.find((component) => component.id === 'lines')
            const amount = table?.kind === 'table' ? table.columns.find((column) => column.id === 'amount')?.value : undefined
            return amount !== undefined && 'format' in amount && amount.format?.kind === 'currency' && amount.format.scale === 1
          },
        },
      ],
    },
  ]
}
