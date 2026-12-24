/**
 * What the tests build reports from. Only test files import this; the
 * published entry never reaches it.
 *
 * `sampleReport` is one valid report that holds every component kind, every
 * expression site, every declaration kind, every table feature and a
 * payment part -- but a table's condition on its rows, under which its
 * totals of every row would be warned of (0062; `diagnostics/tables.test.ts`
 * and `commands/readers.test.ts` add one) -- and uses each thing it
 * declares, so that diagnosing it
 * finds nothing; that it holds every kind, `reportParts`' test holds. A
 * test breaks one thing in it and shows that exactly that is reported, and
 * a command test edits it and shows what changed and what did not.
 * `eInvoiceSample` is that report as an e-invoice, for the same use.
 */
import { validateReport } from '@formancy/report-spec'
import type { ChartComponent, Component, DatasetContract, FacturXInvoice, FieldRef, Inline, ReportDefinition, XRechnungInvoice } from '@formancy/report-spec'
import type { CommandOutcome, Refusal } from './outcome.js'
import type { Diagnostic } from './diagnostics/codes.js'

const header = (field: string): FieldRef => ({ dataset: 'header', field })
const detail = (field: string): FieldRef => ({ dataset: 'detail', field })

const REPORT: ReportDefinition = {
  reportSpecVersion: '0',
  id: 'orders',
  title: 'Orders by site',
  locale: 'de-CH',
  page: { size: 'A4', orientation: 'portrait', margins: { top: 56.69, right: 42.52, bottom: 56.69, left: 42.52 } },
  styles: [
    { id: 'title', font: 'serif', size: 18, bold: true, color: '#1a1a2e' },
    { id: 'body', font: 'sans', size: 10.5 },
    { id: 'small', size: 8, italic: true, align: 'right' },
    { id: 'strong', bold: true },
    { id: 'negative', color: '#b00020' },
  ],
  datasets: {
    header: {
      id: 'order-header',
      fields: [
        { id: 'customer', type: 'string', label: 'Customer', nullable: false },
        { id: 'orderedOn', type: 'date', label: 'Ordered on', nullable: false },
        { id: 'currency', type: 'string', label: 'Currency', nullable: false },
        { id: 'signature', type: 'image', label: 'Signature', nullable: true },
      ],
    },
    detail: {
      id: 'order-lines',
      fields: [
        { id: 'site', type: 'string', label: 'Site', nullable: false },
        { id: 'sku', type: 'string', label: 'SKU', nullable: false },
        { id: 'quantity', type: 'integer', label: 'Quantity', nullable: false },
        { id: 'unit_price', type: 'decimal', label: 'Unit price', nullable: false, scale: 4 },
        { id: 'amount', type: 'decimal', label: 'Amount', nullable: false, scale: 2 },
        { id: 'shippedAt', type: 'datetime', label: 'Shipped at', nullable: true },
        { id: 'recordedAt', type: 'instant', label: 'Recorded', nullable: false },
        { id: 'shipped', type: 'boolean', label: 'Shipped', nullable: true },
      ],
    },
  },
  parameters: [
    { id: 'from', type: 'date', label: 'From', required: true },
    { id: 'draft', type: 'boolean', label: 'Draft', required: false, default: false },
    { id: 'threshold', type: 'decimal', label: 'Threshold', required: false },
    { id: 'currency', type: 'string', label: 'Currency', required: false, default: 'CHF' },
    { id: 'copies', type: 'integer', label: 'Copies', required: false, default: '1' },
  ],
  assets: [
    { id: 'logo', mediaType: 'image/png', digest: `sha256:${'ab'.repeat(32)}` },
    { id: 'seal', mediaType: 'image/jpeg', digest: `sha256:${'0f'.repeat(32)}` },
  ],
  aggregates: [
    { id: 'subtotal', fn: 'sum', of: { kind: 'field', field: detail('amount') }, rounding: { scale: 2, mode: 'half-even' } },
    { id: 'lines', fn: 'count' },
    { id: 'gross', fn: 'sum', of: { kind: 'expression', expression: { cel: 'row.amount * dec("1.081")' } } },
    { id: 'average', fn: 'avg', of: { kind: 'field', field: detail('quantity') }, rounding: { scale: 1, mode: 'half-even' } },
    { id: 'latest', fn: 'max', of: { kind: 'field', field: detail('recordedAt') } },
  ],
  regions: {
    reportHeader: [
      {
        id: 'heading',
        kind: 'columns',
        columns: [
          { width: 120, components: [{ id: 'logo-image', kind: 'image', source: { kind: 'asset', asset: 'logo' }, width: 100, height: 40, fit: 'contain' }] },
          {
            width: 'fill',
            components: [
              {
                id: 'title',
                kind: 'text',
                style: 'title',
                keepWithNext: true,
                content: [
                  { kind: 'text', text: 'Orders for ' },
                  { kind: 'field', field: header('customer'), format: { kind: 'text', transform: 'upper' } },
                ],
              },
            ],
          },
        ],
      },
      { id: 'rule', kind: 'line', thickness: 0.5, color: '#999999' },
    ],
    pageHeader: [
      { id: 'running-title', kind: 'text', style: 'small', content: [{ kind: 'parameter', parameter: 'from', format: { kind: 'date', style: 'medium' } }] },
    ],
    body: [
      {
        id: 'intro',
        kind: 'text',
        style: 'body',
        visibleWhen: { cel: 'params.draft == false' },
        styleWhen: [{ when: { cel: 'totals.lines > 100' }, style: 'small' }],
        content: [
          { kind: 'text', text: 'Ordered on ' },
          { kind: 'field', field: header('orderedOn'), format: { kind: 'date', style: 'long' } },
          { kind: 'expression', expression: { cel: 'header.customer + " x" + string(params.copies)' } },
        ],
      },
      { id: 'gap', kind: 'spacer', height: 12 },
      {
        id: 'lines',
        kind: 'table',
        dataset: 'detail',
        headerStyle: 'strong',
        columns: [
          { id: 'sku', header: 'SKU', width: 80, align: 'left', value: { kind: 'field', field: detail('sku') } },
          {
            id: 'qty',
            header: 'Qty',
            width: 50,
            align: 'right',
            value: { kind: 'field', field: detail('quantity'), format: { kind: 'number', scale: 0, grouping: true } },
          },
          {
            id: 'price',
            header: 'Price',
            width: 'fill',
            align: 'right',
            value: {
              kind: 'field',
              field: detail('unit_price'),
              format: { kind: 'currency', currency: { kind: 'field', field: header('currency') }, scale: 2 },
            },
          },
          {
            id: 'amount',
            header: 'Amount',
            width: 80,
            align: 'right',
            value: { kind: 'expression', expression: { cel: 'round(dec(row.quantity) * row.unit_price, 2)' } },
            styleWhen: [{ when: { cel: 'row.amount < dec("0")' }, style: 'negative' }],
          },
          {
            id: 'shipped-at',
            header: 'Shipped',
            width: 70,
            align: 'center',
            value: { kind: 'field', field: detail('shippedAt'), format: { kind: 'date', style: 'short' } },
            visibleWhen: { cel: 'params.draft == false' },
            style: 'small',
            styleWhen: [{ when: { cel: 'row.shipped == true' }, style: 'strong' }],
          },
        ],
        sort: [{ field: detail('sku'), direction: 'desc' }],
        group: {
          by: detail('site'),
          direction: 'asc',
          header: [
            { kind: 'text', text: 'Site ' },
            { kind: 'field', field: detail('site') },
            { kind: 'expression', expression: { cel: '" (" + string(group.lines) + ")"' } },
          ],
          headerStyle: 'strong',
          keepWithRows: 3,
          footer: [
            {
              cells: [
                { column: 'sku', value: { kind: 'text', text: 'Subtotal' } },
                { column: 'qty', value: { kind: 'expression', expression: { cel: 'group.lines' } } },
                {
                  column: 'amount',
                  value: {
                    kind: 'aggregate',
                    aggregate: 'subtotal',
                    over: 'group',
                    format: { kind: 'currency', currency: { kind: 'code', code: 'CHF' }, scale: 2 },
                  },
                },
              ],
            },
          ],
        },
        totals: [
          {
            cells: [
              { column: 'sku', value: { kind: 'text', text: 'Total' } },
              { column: 'qty', value: { kind: 'aggregate', aggregate: 'lines', over: 'report' } },
              { column: 'amount', value: { kind: 'aggregate', aggregate: 'subtotal', over: 'report' } },
            ],
          },
          {
            cells: [
              { column: 'sku', value: { kind: 'text', text: 'Total incl. VAT' } },
              { column: 'amount', value: { kind: 'expression', expression: { cel: 'totals.gross' } } },
            ],
            style: 'strong',
          },
        ],
        emptyText: 'No order lines.',
        repeatHeader: true,
      },
      {
        id: 'keep',
        kind: 'keepTogether',
        components: [
          { id: 'box', kind: 'rectangle', width: 200, height: 40, fill: '#f0f0f0', stroke: '#333333' },
          { id: 'note', kind: 'text', content: [{ kind: 'text', text: 'Thank you.' }] },
        ],
      },
      { id: 'break', kind: 'pageBreak' },
    ],
    pageFooter: [
      {
        id: 'page-of',
        kind: 'text',
        style: 'small',
        content: [{ kind: 'text', text: 'Page ' }, { kind: 'pageNumber' }, { kind: 'text', text: ' of ' }, { kind: 'pageCount' }],
      },
    ],
    summary: [
      {
        id: 'closing',
        kind: 'section',
        visibleWhen: { cel: 'totals.lines > 0' },
        border: { thickness: 0.5, color: '#333333' },
        padding: 6,
        components: [
          {
            id: 'threshold',
            kind: 'text',
            content: [
              { kind: 'parameter', parameter: 'threshold', format: { kind: 'currency', currency: { kind: 'parameter', parameter: 'currency' }, scale: 2 } },
            ],
          },
          {
            id: 'statistics',
            kind: 'text',
            content: [
              { kind: 'aggregate', aggregate: 'average', over: 'report', format: { kind: 'number', scale: 1, grouping: false } },
              { kind: 'text', text: ' per line, last recorded ' },
              { kind: 'aggregate', aggregate: 'latest', over: 'report' },
              { kind: 'expression', expression: { cel: 'params.from' } },
            ],
          },
          { id: 'signature-image', kind: 'image', source: { kind: 'field', field: header('signature') }, width: 150, height: 50, fit: 'contain' },
          // The amount and the number of lines of each site.
          {
            id: 'site-chart',
            kind: 'chart',
            chart: 'bar',
            dataset: 'detail',
            width: 300,
            height: 160,
            category: { field: detail('site'), order: 'data' },
            series: [
              { id: 'total', label: 'Total', fn: 'sum', of: detail('amount') },
              { id: 'lines', label: 'Lines', fn: 'count' },
            ],
            valueFormat: { kind: 'number', scale: 2, grouping: true },
            emptyText: 'No lines.',
          },
          // Where the customer signs (0071), its caption naming them.
          {
            id: 'customer-signs',
            kind: 'signingPlace',
            signer: 'customer',
            mark: 'signature',
            width: 200,
            height: 36,
            caption: [
              { kind: 'text', text: 'Signed for ' },
              { kind: 'field', field: header('customer') },
            ],
          },
        ],
      },
      { id: 'seal-image', kind: 'image', source: { kind: 'asset', asset: 'seal' }, width: 200, height: 150, fit: 'cover' },
      {
        id: 'order-code',
        kind: 'qrCode',
        content: [
          { kind: 'text', text: 'Orders for ' },
          { kind: 'field', field: header('customer') },
          { kind: 'expression', expression: { cel: '" from " + params.from' } },
        ],
        size: 85.04,
        errorCorrection: 'Q',
      },
      // The EPC's first sample (EPC069-12 2.3), its amount a total and its
      // information computed from the data.
      {
        id: 'payment-code',
        kind: 'epcQrCode',
        size: 85.04,
        beneficiary: [{ kind: 'text', text: 'Franz Mustermänn' }],
        iban: [{ kind: 'text', text: 'DE71 1102 2033 0123 4567 89' }],
        bic: [{ kind: 'text', text: 'BHBLDEHHXXX' }],
        amount: { cel: 'totals.subtotal' },
        purpose: 'GDDS',
        reference: [{ kind: 'text', text: 'RF18 5390 0754 7034' }],
        information: [
          { kind: 'text', text: 'Orders' },
          { kind: 'expression', expression: { cel: '" for " + header.customer' } },
        ],
      },
    ],
  },
  // SIX's second example (IG 2.4, Annex A), its debtor and its message read
  // from the data and its amount from a total. Its account is no example
  // of SIX's, which the diagnostics warn of (0039): a QR-IBAN of the
  // QR-IID range's first institution and an account of zeros, so that the
  // sample reports nothing.
  paymentPart: {
    kind: 'swissQrBill',
    language: 'de',
    account: [{ kind: 'text', text: 'CH58 3000 0000 0000 0000 0' }],
    creditor: {
      name: [{ kind: 'text', text: 'Max Muster & Söhne' }],
      street: [{ kind: 'text', text: 'Musterstrasse' }],
      buildingNumber: [{ kind: 'text', text: '123' }],
      postalCode: [{ kind: 'text', text: '8000' }],
      town: [{ kind: 'text', text: 'Seldwyla' }],
      country: [{ kind: 'text', text: 'CH' }],
    },
    currency: 'CHF',
    amount: { cel: 'totals.subtotal' },
    debtor: {
      name: [{ kind: 'field', field: header('customer') }],
      postalCode: [{ kind: 'text', text: '8000' }],
      town: [{ kind: 'text', text: 'Seldwyla' }],
      country: [{ kind: 'text', text: 'CH' }],
    },
    reference: [{ kind: 'text', text: '21 00000 00003 13947 14300 09017' }],
    message: [
      { kind: 'text', text: 'Order' },
      { kind: 'expression', expression: { cel: '" for " + header.customer' } },
    ],
    billingInformation: [{ kind: 'text', text: '//S1/10/1234/11/201021' }],
  },
  provenance: { kind: 'dataset', dataset: 'order-lines' },
}

/** A fresh, mutable copy of `report`, checked valid. */
function checked(report: ReportDefinition): ReportDefinition {
  const copy = JSON.parse(JSON.stringify(report)) as ReportDefinition
  const outcome = validateReport(copy)
  if (!outcome.valid) throw new Error(`the sample report is not valid: ${outcome.errors.map((error) => `${error.code} ${error.path}`).join(', ')}`)
  return copy
}

/** `report` with its chart, which stands in the closing section of its summary, changed by `change`. */
export function withChart(report: ReportDefinition, change: (chart: ChartComponent) => ChartComponent): ReportDefinition {
  const closing = report.regions.summary.map((component) =>
    component.kind === 'section'
      ? { ...component, components: component.components.map((inner) => (inner.kind === 'chart' ? change(inner) : inner)) }
      : component,
  )
  return { ...report, regions: { ...report.regions, summary: closing } }
}

/** A fresh, mutable copy of the sample report, checked valid. */
export function sampleReport(): ReportDefinition {
  return checked(REPORT)
}

/** Runs of one literal text. */
const said = (text: string): readonly Inline[] => [{ kind: 'text', text }]

/** A run that prints what `cel` gives. */
const computed = (cel: string): Inline => ({ kind: 'expression', expression: { cel } })

/**
 * The sample's table as an e-invoice's lines, in two standard-rated
 * categories, with an expression at every place the e-invoice holds one:
 * its number, its dates, its paid amount, and the unit and the category
 * of each line.
 */
const INVOICE: FacturXInvoice = {
  kind: 'facturX',
  profile: 'en16931',
  type: '380',
  currency: 'EUR',
  number: [{ kind: 'text', text: 'RE-' }, computed('header.customer')],
  issued: { cel: 'header.orderedOn' },
  seller: {
    name: said('Muster & Söhne GmbH'),
    vatId: said('DE 123 456 789'),
    address: { line1: said('Industriestraße 7'), postalCode: said('50735'), city: said('Köln'), country: said('DE') },
  },
  buyer: {
    name: [{ kind: 'field', field: header('customer') }],
    address: { line1: said('Ring 1'), postalCode: said('1010'), city: said('Wien'), country: said('AT') },
  },
  delivered: { cel: 'params.from' },
  period: { start: { cel: 'params.from' }, end: { cel: 'header.orderedOn' } },
  vat: [
    { id: 'standard', code: 'S', rate: '19' },
    { id: 'reduced', code: 'S', rate: '7' },
  ],
  lines: {
    table: 'lines',
    name: 'sku',
    quantity: 'qty',
    netPrice: 'price',
    netAmount: 'amount',
    id: { kind: 'field', field: detail('sku') },
    unit: { kind: 'expression', expression: { cel: '"H87"' } },
    vat: { kind: 'expression', expression: { cel: 'row.quantity > 10 ? "reduced" : "standard"' } },
  },
  payment: { means: '58', iban: said('DE71 1102 2033 0123 4567 89'), remittance: [{ kind: 'text', text: 'Rechnung ' }, computed('header.customer')] },
  due: { cel: 'header.orderedOn' },
  paid: { cel: 'params.threshold' },
}

/**
 * What prints every total the e-invoice's XML holds, the reduced rate's
 * only where a line is in it: a component of the summary each.
 */
const PRINTED_TOTALS: readonly Component[] = [
  {
    id: 'invoice-totals',
    kind: 'text',
    content: [
      { kind: 'text', text: 'Netto ' },
      computed('invoice.taxBasisTotal'),
      { kind: 'text', text: ', 19 % auf ' },
      computed('vatBasis.standard'),
      { kind: 'text', text: ': ' },
      computed('vatAmount.standard'),
      { kind: 'text', text: ', MwSt. ' },
      computed('invoice.taxTotal'),
      { kind: 'text', text: ', brutto ' },
      computed('invoice.grandTotal'),
      { kind: 'text', text: ', bezahlt ' },
      computed('invoice.paid'),
      { kind: 'text', text: ', fällig ' },
      computed('invoice.duePayable'),
    ],
  },
  {
    id: 'reduced-rate',
    kind: 'text',
    visibleWhen: { cel: 'vatAmount.reduced != null' },
    content: [{ kind: 'text', text: '7 % auf ' }, computed('vatBasis.reduced'), { kind: 'text', text: ': ' }, computed('vatAmount.reduced')],
  },
]

/**
 * The sample as an e-invoice, checked valid: its table prints the lines,
 * its EPC QR code asks for the amount due, and its summary ends with the
 * totals. Without its QR-bill, which asks for francs to a QR-IBAN, and an
 * e-invoice in euro to an IBAN refuses both; without its signing place,
 * which no invoice holds (0071), the last of its section; and its prices
 * in euro, as the e-invoice is, where the sample reads their currency from
 * the header, whose field it then drops. Every pointer into the rest is
 * the sample's.
 */
export function eInvoiceSample(): ReportDefinition {
  const { paymentPart: _bill, ...report } = REPORT
  const summary = report.regions.summary.map((component) => {
    if (component.kind === 'section') return { ...component, components: component.components.filter(({ kind }) => kind !== 'signingPlace') }
    return component.kind === 'epcQrCode' ? { ...component, amount: { cel: 'invoice.duePayable' } } : component
  })
  const euro = { kind: 'currency', currency: { kind: 'code', code: 'EUR' }, scale: 2 } as const
  const body = report.regions.body.map((component) =>
    component.kind === 'table'
      ? { ...component, columns: component.columns.map((column) => (column.id === 'price' ? { ...column, value: { ...column.value, format: euro } } : column)) }
      : component,
  ) as Component[]
  const header = report.datasets.header as DatasetContract
  const datasets = { ...report.datasets, header: { ...header, fields: header.fields.filter(({ id }) => id !== 'currency') } }
  return checked({ ...report, datasets, regions: { ...report.regions, body, summary: [...summary, ...PRINTED_TOTALS] }, eInvoice: INVOICE })
}

/**
 * The e-invoice sample as an XRechnung (0038), checked valid: the same
 * report, its e-invoice of the kind `xrechnung` with what XRechnung needs
 * past EN 16931, the buyer's reference read from the header as an
 * expression, so that the walk meets one where only an XRechnung needs a
 * text.
 */
export function xrechnungSample(): ReportDefinition {
  const { profile: _profile, kind: _kind, ...terms } = INVOICE
  const invoice: XRechnungInvoice = {
    ...terms,
    kind: 'xrechnung',
    version: '3.0',
    businessProcess: said('urn:fdc:peppol.eu:2017:poacc:billing:01:1.0'),
    buyerReference: [{ kind: 'text', text: 'PO-' }, computed('header.customer')],
    seller: {
      ...terms.seller,
      electronicAddress: { id: said('rechnung@muster-soehne.example'), scheme: 'EM' },
      contact: { name: said('Erika Mustermann'), telephone: said('+49 221 4710 123'), email: said('erika.mustermann@muster-soehne.example') },
    },
    buyer: { ...terms.buyer, electronicAddress: { id: said('991-33333TEST-33'), scheme: '0204' } },
    payment: INVOICE.payment as NonNullable<FacturXInvoice['payment']>,
  }
  return checked({ ...eInvoiceSample(), eInvoice: invoice })
}

/** `value`, every object and array in it frozen: a command that writes to its input throws on it. */
export function frozen<T>(value: T): T {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) frozen(child)
    Object.freeze(value)
  }
  return value
}

/** The sample report, deeply frozen. */
export function frozenSample(): ReportDefinition {
  return frozen(sampleReport())
}

/** The report an accepted outcome carries; fails the test with the refusal otherwise. */
export function accepted(outcome: CommandOutcome): ReportDefinition {
  if (!outcome.ok) throw new Error(`refused: ${outcome.code} ${outcome.path ?? ''} ${outcome.message}`)
  return outcome.report
}

/** The refusal an outcome carries; fails the test when it was accepted. */
export function refused(outcome: CommandOutcome): Refusal {
  if (outcome.ok) throw new Error('accepted, and a refusal was expected')
  return outcome
}

/** Every component id in a report, in document order: a component is the one shape with both an `id` and a `kind`. */
export function idsIn(value: unknown, into: string[] = []): string[] {
  if (typeof value !== 'object' || value === null) return into
  const record = value as Record<string, unknown>
  if (typeof record.id === 'string' && typeof record.kind === 'string') into.push(record.id)
  for (const child of Object.values(record)) idsIn(child, into)
  return into
}

/**
 * A seeded linear congruential generator (Numerical Recipes' constants), so a
 * "random" sequence is the same on every run and every machine, and a failure
 * names a sequence that can be replayed.
 */
export function seeded(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 2 ** 32
  }
}

/** The segments of a JSON Pointer, unescaped (RFC 6901). */
function segments(pointer: string): string[] {
  return pointer === ''
    ? []
    : pointer
        .slice(1)
        .split('/')
        .map((segment) => segment.replaceAll('~1', '/').replaceAll('~0', '~'))
}

/** Sets the value at a JSON Pointer in a document a test owns. A pointer through a value that is not an object throws, as a mistake in a test should. */
export function setAt(document: unknown, pointer: string, value: unknown): void {
  const parts = segments(pointer)
  const parent = parts.slice(0, -1).reduce<unknown>((current, segment) => (current as Record<string, unknown>)[segment], document) as Record<string, unknown>
  parent[parts.at(-1) as string] = value
}

/** `diagnostics` as a person reads them: without the sentence as data, which `message` is the English of (`sentences.test.ts`). */
export const worded = (diagnostics: readonly Diagnostic[]): Omit<Diagnostic, 'sentence'>[] => diagnostics.map(({ sentence: _sentence, ...said }) => said)
