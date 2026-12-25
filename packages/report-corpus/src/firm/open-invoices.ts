import type { ReportData, ReportDefinition } from '@formancy/report-runtime'
import { firmReport } from './firm-page.js'
import { GERMAN_HOUSE, SWISS_HOUSE } from './house.js'
import type { House } from './house.js'

/**
 * What the customers of one of the live demo's building services firms still owe
 * (formancy.ai-data 0215, 0222): its open invoices in two tables of the same rows,
 * those past their day first, each with what it comes to (0062). An order
 * somebody sets to invoiced in the demo stands in it when the page prints
 * again.
 */
const detail = (field: string) => ({ dataset: 'detail', field }) as const
const text = (value: string) => ({ kind: 'text', text: value }) as const
const money = ({ currency }: House) => ({ kind: 'currency', currency: { kind: 'code', code: currency }, scale: 2 }) as const
const MEDIUM = { kind: 'date', style: 'medium' } as const
const open = (house: House, over: 'report' | 'table') => ({ kind: 'aggregate', aggregate: 'open', over, format: money(house) }) as const

type Component = ReportDefinition['regions']['body'][number]

/** A heading, and the open invoices `when` selects, the longest waiting first, with their total. */
const owed = (house: House, id: string, heading: string, when: string, emptyText: string): Component[] => [
  { id: `${id}-heading`, kind: 'text', style: 'heading', content: [text(heading)], keepWithNext: true },
  {
    id,
    kind: 'table',
    dataset: 'detail',
    rowsWhen: { cel: when },
    columns: [
      { id: 'invoice', header: 'Rechnung', width: 78, align: 'left', value: { kind: 'field', field: detail('invoice_no') } },
      { id: 'customer', header: 'Rechnung an', width: 'fill', align: 'left', value: { kind: 'field', field: detail('customer') } },
      { id: 'due', header: 'Zahlbar bis', width: 62, align: 'left', value: { kind: 'field', field: detail('due_on'), format: MEDIUM } },
      { id: 'amount', header: 'Betrag', width: 84, align: 'right', value: { kind: 'field', field: detail('amount'), format: money(house) } },
      { id: 'open', header: 'Offen', width: 84, align: 'right', value: { kind: 'field', field: detail('open_amount'), format: money(house) } },
    ],
    sort: [
      { field: detail('due_on'), direction: 'asc' },
      { field: detail('invoice_no'), direction: 'asc' },
    ],
    totals: [
      {
        cells: [
          { column: 'customer', value: text(`${house.total} ${heading.toLowerCase()}`) },
          { column: 'open', value: open(house, 'table') },
        ],
        style: 'strong',
      },
    ],
    emptyText,
    repeatHeader: true,
  },
  { id: `${id}-gap`, kind: 'spacer', height: 16 },
]

const openInvoicesOf = (house: House): ReportDefinition =>
  firmReport(house, {
    id: 'open-invoices',
    title: 'Offene Rechnungen',
    detail: {
      id: 'firm-invoice',
      fields: [
        { id: 'invoice_no', type: 'string', label: 'Rechnung', nullable: false },
        { id: 'customer', type: 'string', label: 'Rechnung an', nullable: false },
        { id: 'due_on', type: 'date', label: 'Zahlbar bis', nullable: false },
        { id: 'amount', type: 'decimal', label: 'Betrag', nullable: false, scale: 2 },
        { id: 'open_amount', type: 'decimal', label: 'Offen', nullable: false, scale: 2 },
      ],
    },
    parameters: [{ id: 'as_of', type: 'date', label: 'Stand', required: true }],
    aggregates: [
      { id: 'open', fn: 'sum', of: { kind: 'field', field: detail('open_amount') } },
      { id: 'invoices', fn: 'count' },
    ],
    head: [
      { id: 'as-of', kind: 'text', content: [text('Stand '), { kind: 'parameter', parameter: 'as_of', format: { kind: 'date', style: 'long' } }] },
      {
        id: 'key-figure',
        kind: 'text',
        style: 'strong',
        content: [{ kind: 'aggregate', aggregate: 'invoices', over: 'report' }, text(' offen, zusammen '), open(house, 'report')],
      },
    ],
    body: [
      ...owed(house, 'overdue', 'Überfällig', 'row.due_on < params.as_of', 'Nichts ist überfällig.'),
      ...owed(house, 'to-come', 'Noch nicht fällig', 'row.due_on >= params.as_of', 'Nichts steht noch aus.'),
    ],
  })

export const [OPEN_INVOICES, OPEN_INVOICES_DE] = [openInvoicesOf(SWISS_HOUSE), openInvoicesOf(GERMAN_HOUSE)]

export const OPEN_INVOICES_PARAMETERS = { as_of: '2026-09-30' } as const

export interface OpenInvoice {
  readonly invoice_no: string
  readonly customer: string
  readonly due_on: string
  readonly amount: string
  readonly open_amount: string
}

const CUSTOMERS = [
  'Hotel Alpenblick AG, Spiez',
  'Schreinerei Wyss GmbH, Köniz',
  'Stockwerkeigentümer Lindenweg 4, Bern',
  'Familie Zbinden, Schwarzenburg',
] as const

/** As many open invoices as the demo's firm has, one in nine paid in part, their days on both sides of the report's. */
export const openInvoices = (count = 150): OpenInvoice[] =>
  Array.from({ length: count }, (_, at) => {
    const centimes = 18_000 + ((at * 7_919) % 640_000)
    const amount = Math.floor(centimes / 5) * 5
    const money = (value: number) => `${String(Math.floor(value / 100))}.${String(value % 100).padStart(2, '0')}`
    const day = new Date(Date.UTC(2026, 6, 1 + ((at * 37) % 140))).toISOString().slice(0, 10)
    return {
      invoice_no: `R-2026-${String(6001 + at).padStart(5, '0')}`,
      customer: CUSTOMERS[at % CUSTOMERS.length] ?? CUSTOMERS[0],
      due_on: day,
      amount: money(amount),
      open_amount: money(at % 9 === 4 ? amount - 100_00 : amount),
    }
  })

export const openInvoicesData = (detailRows: readonly OpenInvoice[] = openInvoices()): ReportData => ({
  detail: detailRows.map((row) => ({ ...row })),
  completeness: { complete: true, captured: detailRows.length },
  consistency: 'best-effort',
})
