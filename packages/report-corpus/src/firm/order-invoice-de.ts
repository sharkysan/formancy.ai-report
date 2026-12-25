import type { ReportData, ReportDefinition } from '@formancy/report-runtime'
import { sellerAddress, totalRow } from '../starters/e-invoice.js'
import { EURO_COUNTRIES } from '../starters/euro-invoice-countries.js'
import { EURO_WORDS } from '../starters/euro-invoice-words.js'
import { EUR, EURO_PAGE, EURO_STYLES, payment } from '../starters/euro-invoice.js'
import { LETTERHEAD, LOGO_ASSET } from '../starters/logo.js'
import type { Starter } from '../starters/starter.js'
import { GERMAN_HOUSE } from './house.js'
import type { OrderLine } from './order-invoice.js'

/**
 * The invoice of one order of the live demo's German building services firm
 * (formancy.ai-data 0222), three ways, of the same head, lines and totals:
 * - **to a business**, `ORDER_E_INVOICE_DE`: an EN 16931 invoice, drawn as a
 *   PDF/A-3b that embeds its XML (0027, 0031), as a German business sends
 *   another from 2027 or 2028 on;
 * - **to a person at home**, `ORDER_INVOICE_DE`: an ordinary one, since § 14
 *   Abs. 2 UStG asks for an e-invoice between businesses alone, with the note
 *   on keeping it that work on a home asks for (§ 14b Abs. 1 Satz 5);
 * - **not yet issued**, `ORDER_DRAFT_DE`: neither, which nobody can pay.
 *
 * Its datasets' fields are the demo's own columns, unrenamed, as the data
 * provider reads them. What it asks for is what the demo's database books:
 * each line's amount as the database keeps it, 19 % of their sum to the cent,
 * and the two together. The firm, its account and its tax number are the euro
 * starters', invented as `euro-invoice-countries.ts` says.
 */
type Component = ReportDefinition['regions']['body'][number]
type Inline = Extract<Component, { kind: 'text' }>['content'][number]
type EInvoice = Extract<NonNullable<ReportDefinition['eInvoice']>, { kind: 'facturX' }>

const [GERMANY, WORDS] = [EURO_COUNTRIES.DE, EURO_WORDS.DE]

const header = (field: string) => ({ kind: 'field', field: { dataset: 'header', field } }) as const
const detail = (field: string) => ({ dataset: 'detail', field }) as const
const text = (value: string) => ({ kind: 'text', text: value }) as const
/** A date of the header beside its word. */
const dated = (says: string, field: string, style: 'medium' | 'long' = 'medium') => [text(says), { ...header(field), format: { kind: 'date', style } }] as const
const euro = (cel: string): Inline => ({ kind: 'expression', expression: { cel }, format: EUR })

const TAX = 'round(totals.subtotal * dec("0.19"), 2)'

/** The payment terms (BT-20), printed under the totals and, where there is one, written into the XML alike. */
const TERMS: readonly Inline[] = [...dated('Zahlbar ohne Abzug bis zum ', 'due_on', 'long'), text(' unter Angabe der Referenz.')]

/** What a GmbH's letters say of it, an invoice among them (§ 35a GmbHG): its seat, its register and who directs it, a number no register gives and a name nobody bears. */
const LETTER = `${GERMANY.firm.name} · Sitz Köln · Amtsgericht Köln, HRB 000000 · Geschäftsführung: Vera Beispiel`

/** What every sheet of an order has, whether it is an invoice or not. */
const order = ({ id, title, draft = false }: { readonly id: string; readonly title: string; readonly draft?: boolean }, summary: readonly Component[]) =>
  ({
    reportSpecVersion: '0',
    id,
    title,
    locale: 'de-DE',
    page: EURO_PAGE,
    styles: [
      ...EURO_STYLES,
      { id: 'figure', align: 'right' },
      { id: 'grand-figure', size: 10.5, bold: true, align: 'right' },
      { id: 'draft', size: 10, bold: true, color: '#b00020' },
      { id: 'letter', size: 8, color: '#555555', align: 'center' },
    ],
    datasets: {
      header: {
        id: 'firm-de-order',
        fields: [
          { id: 'id', type: 'integer', label: 'Auftrag', nullable: false },
          { id: 'ordered_on', type: 'date', label: 'Bestellt am', nullable: false },
          { id: 'billing_name', type: 'string', label: 'Rechnung an', nullable: false },
          { id: 'billing_contact', type: 'string', label: 'Kontakt', nullable: true },
          { id: 'billing_street', type: 'string', label: 'Straße', nullable: false },
          { id: 'billing_postcode', type: 'string', label: 'PLZ', nullable: false },
          { id: 'billing_city', type: 'string', label: 'Ort', nullable: false },
          // The last day of the work, which every order that is done has.
          { id: 'performed_on', type: 'date', label: 'Leistungsdatum', nullable: true },
          // Given as the order is invoiced: a draft has none.
          { id: 'invoice_no', type: 'string', label: 'Rechnungsnummer', nullable: true },
          { id: 'invoiced_on', type: 'date', label: 'Rechnungsdatum', nullable: false },
          { id: 'due_on', type: 'date', label: 'Zahlbar bis', nullable: false },
          { id: 'reference', type: 'string', label: 'Referenz', nullable: false },
        ],
      },
      detail: {
        id: 'firm-de-order-line',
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
    regions: {
      pageHeader: [],
      reportHeader: [
        ...LETTERHEAD,
        { id: 'sender', kind: 'text', style: 'sender', content: [text(GERMAN_HOUSE.sender)] },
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
                draft
                  ? { id: 'draft', kind: 'text', style: 'draft', content: [text('Entwurf: noch nicht gestellt')] }
                  : { id: 'number', kind: 'text', content: [text('Rechnungsnummer: '), header('invoice_no')] },
                { id: 'issued-on', kind: 'text', content: dated('Rechnungsdatum: ', 'invoiced_on') },
                { id: 'performed-on', kind: 'text', content: dated('Leistungsdatum: ', 'performed_on') },
                { id: 'due-on', kind: 'text', content: dated('Zahlbar bis: ', 'due_on') },
                { id: 'order', kind: 'text', content: [text('Auftrag '), header('id'), ...dated(' vom ', 'ordered_on')] },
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
            { id: 'unit', header: 'Einheit', width: 52, align: 'left', value: { kind: 'field', field: detail('unit') } },
            { id: 'unit-price', header: 'Einzelpreis', width: 76, align: 'right', value: { kind: 'field', field: detail('unit_price'), format: EUR } },
            { id: 'amount', header: 'Betrag', width: 84, align: 'right', value: { kind: 'field', field: detail('amount'), format: EUR } },
          ],
          sort: [{ field: detail('line_no'), direction: 'asc' }],
          emptyText: 'Keine Positionen.',
          repeatHeader: true,
        },
      ],
      summary: [{ id: 'totals-gap', kind: 'spacer', height: 6 }, ...summary],
      pageFooter: [{ id: 'letter', kind: 'text', style: 'letter', content: [text(LETTER)] }],
    },
    provenance: { kind: 'blank' },
  }) as const satisfies Omit<ReportDefinition, 'aggregates'>

/** The three rows under the lines, each by what gives it: the net amount, its tax, and the two together with the tax they hold. */
const totals = (by: {
  readonly net: string
  readonly basis: string
  readonly tax: string
  readonly taxes: string
  readonly total: string
}): readonly Component[] => [
  totalRow('net', [text('Nettobetrag')], by.net),
  totalRow('vat', [text('Umsatzsteuer 19 % auf '), euro(by.basis)], by.tax),
  totalRow('grand', [text('Rechnungsbetrag, darin '), euro(by.taxes), text(' Umsatzsteuer')], by.total, { grand: true }),
]

/** The two sums of a sheet that is no e-invoice, whose totals the runtime does not make: the total rounded once, which is the net and its printed tax, the net being whole cents. */
const SUMS = [
  { id: 'subtotal', fn: 'sum', of: { kind: 'field', field: detail('amount') } },
  {
    id: 'total',
    fn: 'sum',
    of: { kind: 'expression', expression: { cel: 'row.amount * dec("1.19")' } },
    rounding: { scale: 2, mode: 'half-away-from-zero' },
  },
] as const satisfies ReportDefinition['aggregates']
const SUMMED = totals({ net: 'totals.subtotal', basis: 'totals.subtotal', tax: TAX, taxes: TAX, total: 'totals.total' })

/** Under the totals of an invoice: when to pay, what else the law asks to be said, and how, beside the code that pays it. */
const paid = (amount: string, notice?: Component): readonly Component[] => [
  { id: 'summary-gap', kind: 'spacer', height: 12 },
  { id: 'terms', kind: 'text', content: TERMS },
  ...(notice === undefined ? [] : ([{ id: 'notice-gap', kind: 'spacer', height: 6 }, notice] as const)),
  { id: 'payment-gap', kind: 'spacer', height: 18 },
  payment(GERMANY, WORDS, { cel: amount }, euro(amount), 'invoice_no'),
]

/** A unit as the firm's database has it, as UN/ECE Recommendation 20 codes it (BT-130): hours, metres, pieces and lump sums. */
const UNIT = 'row.unit == "h" ? "HUR" : row.unit == "m" ? "MTR" : row.unit == "Stk" ? "H87" : "LS"'

const E_INVOICE: EInvoice = {
  kind: 'facturX',
  profile: 'en16931',
  type: '380',
  currency: 'EUR',
  number: [header('invoice_no')],
  issued: { cel: 'header.invoiced_on' },
  seller: { name: [text(GERMANY.firm.name)], vatId: [text(GERMANY.firm.vatNumber)], address: sellerAddress(GERMANY.firm.address) },
  buyer: {
    name: [header('billing_name')],
    address: { line1: [header('billing_street')], postalCode: [header('billing_postcode')], city: [header('billing_city')], country: [text('DE')] },
  },
  delivered: { cel: 'header.performed_on' },
  vat: [{ id: 'standard', code: 'S', rate: '19' }],
  lines: {
    table: 'positions',
    name: 'description',
    quantity: 'quantity',
    netPrice: 'unit-price',
    netAmount: 'amount',
    id: { kind: 'field', field: detail('line_no') },
    unit: { kind: 'expression', expression: { cel: UNIT } },
    vat: { kind: 'expression', expression: { cel: '"standard"' } },
  },
  payment: {
    means: '58',
    iban: [text(GERMANY.iban)],
    bic: [text(GERMANY.bic)],
    accountName: [text(GERMANY.firm.name)],
    remittance: [header('reference')],
  },
  due: { cel: 'header.due_on' },
  terms: TERMS,
}

/** To a business: every total the XML holds printed by its name there, as the runtime asks before it writes one. */
export const ORDER_E_INVOICE_DE: ReportDefinition = {
  ...order({ id: 'order-e-invoice-de', title: 'Rechnung' }, [
    ...totals({
      net: 'invoice.taxBasisTotal',
      basis: 'vatBasis.standard',
      tax: 'vatAmount.standard',
      taxes: 'invoice.taxTotal',
      total: 'invoice.grandTotal',
    }),
    ...paid('invoice.duePayable'),
  ]),
  aggregates: [],
  eInvoice: E_INVOICE,
}

/** To a person at home. */
export const ORDER_INVOICE_DE: ReportDefinition = {
  ...order({ id: 'order-invoice-de', title: 'Rechnung' }, [
    ...SUMMED,
    ...paid('totals.total', { id: 'retention', kind: 'text', content: [text(WORDS.notice?.text ?? '')] }),
  ]),
  aggregates: SUMS,
}

/** Before it is issued: no number, no account and no code. What it comes to is the invoice's total, by the one rule. */
export const ORDER_DRAFT_DE: ReportDefinition = {
  ...order({ id: 'order-draft-de', title: 'Entwurf einer Rechnung', draft: true }, [
    ...SUMMED,
    { id: 'summary-gap', kind: 'spacer', height: 12 },
    { id: 'payment-to-come', kind: 'text', content: [text('Bankverbindung und GiroCode kommen dazu, sobald die Rechnung gestellt ist.')] },
  ]),
  aggregates: SUMS,
}

const LINES: readonly OrderLine[] = [
  { line_no: '1', description: 'Arbeitszeit Kundendienst', quantity: '3.25', unit: 'h', unit_price: '74.00', amount: '240.50' },
  { line_no: '2', description: 'Wartung Heizung, Grundpauschale', quantity: '1.00', unit: 'Pausch.', unit_price: '169.00', amount: '169.00' },
  { line_no: '3', description: 'Umwälzpumpe DN 25', quantity: '1.00', unit: 'Stk', unit_price: '316.25', amount: '316.25' },
  { line_no: '4', description: 'Kupferrohr 22 mm', quantity: '4.75', unit: 'm', unit_price: '11.20', amount: '53.20' },
  { line_no: '5', description: 'Entsorgung', quantity: '1.00', unit: 'Pausch.', unit_price: '29.00', amount: '29.00' },
]

/** An order of the German firm's as the provider hands it over, with other lines where a test asks for them. */
export const orderInvoiceDataDe = (
  detail: readonly OrderLine[] = LINES,
  { status = 'invoiced', to = 'business' }: { readonly status?: 'done' | 'invoiced'; readonly to?: 'business' | 'person' } = {},
): ReportData => ({
  header: {
    id: '6990',
    ordered_on: '2026-08-31',
    billing_name: to === 'business' ? 'Hotel Rheinblick GmbH' : GERMANY.customer.name,
    billing_contact: to === 'business' ? 'Nele Lorenz' : null,
    billing_street: to === 'business' ? 'Uferstraße 41' : `${GERMANY.customer.street} ${GERMANY.customer.buildingNumber}`,
    billing_postcode: to === 'business' ? '50996' : GERMANY.customer.postalCode,
    billing_city: 'Köln',
    performed_on: '2026-09-21',
    invoice_no: status === 'invoiced' ? 'R-2026-06905' : null,
    invoiced_on: '2026-09-30',
    due_on: '2026-10-14',
    reference: 'RF921163006785',
  },
  detail: detail.map((line) => ({ ...line })),
  completeness: { complete: true, captured: detail.length },
  consistency: 'best-effort',
})

/** The e-invoice the demo prints of an order, for the judges that run on every change (0027): what a visitor downloads is this report over another order. No starter, and no sample of the site's. */
export const E_INVOICE_ORDER: Starter = {
  id: 'e-invoice-order',
  title: 'Rechnung (ZUGFeRD)',
  proves: 'the live demo’s e-invoice of an order: hours, lump sums, pieces and metres at one rate, the units coded by an expression over the firm’s own',
  report: ORDER_E_INVOICE_DE,
  data: orderInvoiceDataDe(),
  parameters: {},
}
