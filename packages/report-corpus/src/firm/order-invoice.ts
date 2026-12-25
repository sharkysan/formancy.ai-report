import type { ReportData, ReportDefinition } from '@formancy/report-runtime'
import { GERMAN } from '../starters/invoice-words.js'
import { sender } from '../starters/invoice.js'
import { LETTERHEAD, LOGO_ASSET } from '../starters/logo.js'
import { inFourLanguages } from './firm-words.js'

/**
 * The invoice of one order of the live demo's building services firm
 * (formancy.ai-data 0215): the page beside that demo reads the order and its
 * lines from Formancy Data and prints this. Its datasets' fields are the
 * demo's own columns, unrenamed, as the data provider reads them.
 *
 * What it asks for is what the demo's database books when the order is set
 * to invoiced: each line's amount as the database keeps it, the tax on their
 * sum to the centime, and the whole to five centimes. The total here rounds
 * once, from the exact product, to five centimes; the database rounds to the
 * centime first. The two agree for every sum, since what is a tie or more at
 * two and a half centimes is one after the first rounding too, and
 * `order-invoice.test.ts` holds it over every sum that could part them.
 *
 * The account is SIX's own example QR-IBAN (IG 2.4, Annex A), which no bank
 * books; the references are the demo's, under it.
 */

const header = (field: string) => ({ kind: 'field', field: { dataset: 'header', field } }) as const
const detail = (field: string) => ({ dataset: 'detail', field }) as const
const text = (value: string) => ({ kind: 'text', text: value }) as const
const CHF = { kind: 'currency', currency: { kind: 'code', code: 'CHF' }, scale: 2 } as const
const FIGURE = { kind: 'number', scale: 2, grouping: true } as const
const TAX = 'round(totals.subtotal * dec("0.081"), 2)'
const { creditor } = GERMAN

/** A total row under the lines: what it says, and its amount. */
const total = (
  says: string,
  value: { kind: 'aggregate'; aggregate: string; over: 'report' } | { kind: 'expression'; expression: { cel: string } },
  style?: string,
  format: typeof CHF | typeof FIGURE = CHF,
) => ({
  cells: [
    { column: 'description', value: text(says) },
    { column: 'amount', value: { ...value, format } },
  ],
  ...(style === undefined ? {} : { style }),
})

/** One date beside its word, in the invoice's head. */
const dated = (id: string, says: string, field: string) => ({
  id,
  kind: 'text' as const,
  content: [text(says), { ...header(field), format: { kind: 'date', style: 'medium' } as const }],
})

export const ORDER_INVOICE: ReportDefinition = inFourLanguages({
  reportSpecVersion: '0',
  id: 'order-invoice',
  title: 'Rechnung zu einem Auftrag',
  locale: 'de-CH',
  page: { size: 'A4', orientation: 'portrait', margins: { top: 56.69, right: 56.69, bottom: 56.69, left: 56.69 } },
  styles: [
    { id: 'title', size: 16, bold: true },
    { id: 'address', size: 10 },
    { id: 'grand', size: 10.5, bold: true },
    { id: 'sender', size: 8, color: '#555555' },
    { id: 'draft', size: 10, bold: true, color: '#b00020' },
  ],
  datasets: {
    header: {
      id: 'firm-order',
      fields: [
        { id: 'id', type: 'integer', label: 'Auftrag', nullable: false },
        { id: 'ordered_on', type: 'date', label: 'Bestellt am', nullable: false },
        { id: 'status', type: 'string', label: 'Stand', nullable: false },
        { id: 'billing_name', type: 'string', label: 'Rechnung an', nullable: false },
        { id: 'billing_contact', type: 'string', label: 'Kontakt', nullable: true },
        { id: 'billing_street', type: 'string', label: 'Strasse', nullable: false },
        { id: 'billing_postcode', type: 'string', label: 'PLZ', nullable: false },
        { id: 'billing_city', type: 'string', label: 'Ort', nullable: false },
        // Given as the order is invoiced: a draft has none.
        { id: 'invoice_no', type: 'string', label: 'Rechnungsnummer', nullable: true },
        { id: 'invoiced_on', type: 'date', label: 'Rechnungsdatum', nullable: false },
        { id: 'due_on', type: 'date', label: 'Zahlbar bis', nullable: false },
        { id: 'reference', type: 'string', label: 'QR-Referenz', nullable: false },
      ],
    },
    detail: {
      id: 'firm-order-line',
      fields: [
        { id: 'line_no', type: 'integer', label: 'Position', nullable: false },
        { id: 'description', type: 'string', label: 'Beschreibung', nullable: false },
        { id: 'quantity', type: 'decimal', label: 'Menge', nullable: false, scale: 2 },
        { id: 'unit', type: 'string', label: 'Einheit', nullable: false },
        { id: 'unit_price', type: 'decimal', label: 'Einzelpreis', nullable: false, scale: 2 },
        { id: 'amount', type: 'decimal', label: 'Betrag', nullable: false, scale: 2 },
      ],
    },
  },
  parameters: [],
  assets: [LOGO_ASSET],
  aggregates: [
    { id: 'subtotal', fn: 'sum', of: { kind: 'field', field: detail('amount') } },
    {
      id: 'total',
      fn: 'sum',
      of: { kind: 'expression', expression: { cel: 'row.amount * dec("1.081")' } },
      rounding: { scale: 2, mode: 'half-away-from-zero', increment: '0.05' },
    },
  ],
  regions: {
    pageHeader: [],
    reportHeader: [
      ...LETTERHEAD,
      { id: 'sender', kind: 'text', style: 'sender', content: [text(sender(creditor, GERMAN.vatNumber))] },
      { id: 'sender-gap', kind: 'spacer', height: 12 },
      {
        id: 'addresses',
        kind: 'columns',
        columns: [
          {
            width: 'fill',
            components: [
              { id: 'name', kind: 'text', style: 'address', content: [header('billing_name')] },
              {
                id: 'contact',
                kind: 'text',
                style: 'address',
                content: [header('billing_contact')],
                visibleWhen: { cel: 'header.billing_contact != null' },
              },
              { id: 'street', kind: 'text', style: 'address', content: [header('billing_street')] },
              { id: 'city', kind: 'text', style: 'address', content: [header('billing_postcode'), text(' '), header('billing_city')] },
            ],
          },
          {
            width: 190,
            components: [
              { id: 'title', kind: 'text', style: 'title', content: [text('Rechnung')] },
              {
                id: 'draft',
                kind: 'text',
                style: 'draft',
                content: [text('Entwurf: noch nicht gestellt')],
                visibleWhen: { cel: 'header.status != "invoiced"' },
              },
              { id: 'number', kind: 'text', content: [text('Nummer: '), header('invoice_no')], visibleWhen: { cel: 'header.invoice_no != null' } },
              dated('issued-on', 'Datum: ', 'invoiced_on'),
              dated('due-on', 'Zahlbar bis: ', 'due_on'),
              {
                id: 'order',
                kind: 'text',
                content: [text('Auftrag '), header('id'), text(' vom '), { ...header('ordered_on'), format: { kind: 'date', style: 'medium' } }],
              },
            ],
          },
        ],
      },
      { id: 'head-gap', kind: 'spacer', height: 18 },
    ],
    body: [
      {
        id: 'positions',
        kind: 'table',
        dataset: 'detail',
        columns: [
          { id: 'line', header: 'Pos.', width: 30, align: 'left', value: { kind: 'field', field: detail('line_no') } },
          { id: 'description', header: 'Beschreibung', width: 'fill', align: 'left', value: { kind: 'field', field: detail('description') } },
          {
            id: 'quantity',
            header: 'Menge',
            width: 50,
            align: 'right',
            value: { kind: 'field', field: detail('quantity'), format: { kind: 'number', scale: 2, grouping: true } },
          },
          { id: 'unit', header: 'Einheit', width: 58, align: 'left', value: { kind: 'field', field: detail('unit') } },
          { id: 'unit-price', header: 'Preis', width: 82, align: 'right', value: { kind: 'field', field: detail('unit_price'), format: CHF } },
          { id: 'amount', header: 'Betrag', width: 92, align: 'right', value: { kind: 'field', field: detail('amount'), format: CHF } },
        ],
        sort: [{ field: detail('line_no'), direction: 'asc' }],
        totals: [
          total('Zwischensumme', { kind: 'aggregate', aggregate: 'subtotal', over: 'report' }),
          total('MWST 8.1 %', { kind: 'expression', expression: { cel: TAX } }),
          // A figure alone: the locale writes a currency and a minus into one, "CHF-0.02".
          total('Rundung', { kind: 'expression', expression: { cel: `totals.total - (totals.subtotal + ${TAX})` } }, undefined, FIGURE),
          total('Total', { kind: 'aggregate', aggregate: 'total', over: 'report' }, 'grand'),
        ],
        emptyText: 'Keine Positionen.',
        repeatHeader: true,
      },
    ],
    summary: [
      { id: 'summary-gap', kind: 'spacer', height: 12 },
      {
        id: 'terms',
        kind: 'text',
        content: [text('Bitte bezahlen Sie bis '), { ...header('due_on'), format: { kind: 'date', style: 'long' } }, text(' mit dem QR-Zahlteil unten.')],
      },
    ],
    pageFooter: [],
  },
  paymentPart: {
    kind: 'swissQrBill',
    language: 'de',
    account: [text('CH44 3199 9123 0008 8901 2')],
    creditor: {
      name: [text(creditor.name)],
      street: [text(creditor.street)],
      buildingNumber: [text(creditor.buildingNumber)],
      postalCode: [text(creditor.postalCode)],
      town: [text(creditor.town)],
      country: [text('CH')],
    },
    currency: 'CHF',
    amount: { cel: 'totals.total' },
    // The demo keeps street and number in one column, which SIX's rules let an address name together.
    debtor: {
      name: [header('billing_name')],
      street: [header('billing_street')],
      postalCode: [header('billing_postcode')],
      town: [header('billing_city')],
      country: [text('CH')],
    },
    reference: [header('reference')],
    message: [text('Rechnung '), header('invoice_no')],
  },
  provenance: { kind: 'blank' },
})

/**
 * The same sheet before the order is invoiced: without the payment part and
 * the sentence that asks for payment, since whoever holds a slip can pay it.
 * What it comes to is the invoice's total, by the one rule.
 */
const { paymentPart: _slip, ...unpayable } = ORDER_INVOICE
export const ORDER_DRAFT: ReportDefinition = inFourLanguages({
  ...unpayable,
  id: 'order-draft',
  title: 'Entwurf einer Rechnung',
  regions: {
    ...ORDER_INVOICE.regions,
    summary: [
      { id: 'summary-gap', kind: 'spacer', height: 12 },
      { id: 'slip-to-come', kind: 'text', content: [text('Der QR-Zahlteil kommt dazu, sobald die Rechnung gestellt ist.')] },
    ],
  },
})

/** One line as the demo answers it: its amount is the database's, the quantity times the price to the centime. */
export interface OrderLine {
  readonly line_no: string
  readonly description: string
  readonly quantity: string
  readonly unit: string
  readonly unit_price: string
  readonly amount: string
}

const LINES: readonly OrderLine[] = [
  { line_no: '1', description: 'Jahreswartung Wärmepumpe', quantity: '1.00', unit: 'Pausch.', unit_price: '290.00', amount: '290.00' },
  { line_no: '2', description: 'Arbeitszeit Servicetechniker', quantity: '3.25', unit: 'h', unit_price: '128.00', amount: '416.00' },
  { line_no: '3', description: 'Umwälzpumpe Heizkreis 25-60', quantity: '1.00', unit: 'Stk', unit_price: '486.50', amount: '486.50' },
  { line_no: '4', description: 'Kupferrohr 22 mm', quantity: '4.75', unit: 'm', unit_price: '18.35', amount: '87.16' },
  { line_no: '5', description: 'Entsorgung Altgerät', quantity: '1.00', unit: 'Pausch.', unit_price: '45.00', amount: '45.00' },
]

/** An order of the demo's as the provider hands it over, with other lines where a test asks for them. */
export const orderInvoiceData = (
  detail: readonly OrderLine[] = LINES,
  { contact = 'Frau A. Gerber', status = 'invoiced' }: { readonly contact?: string | null; readonly status?: 'done' | 'invoiced' } = {},
): ReportData => ({
  header: {
    id: '6990',
    ordered_on: '2026-08-31',
    status,
    billing_name: 'Hotel Alpenblick AG',
    billing_contact: contact,
    billing_street: 'Seestrasse 41',
    billing_postcode: '3700',
    billing_city: 'Spiez',
    invoice_no: status === 'invoiced' ? 'R-2026-06905' : null,
    invoiced_on: '2026-09-30',
    due_on: '2026-10-30',
    reference: '210000000003139471430009017',
  },
  detail: detail.map((line) => ({ ...line })),
  completeness: { complete: true, captured: detail.length },
  consistency: 'best-effort',
})
