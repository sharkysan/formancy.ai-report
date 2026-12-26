import type { ReportDefinition } from '@formancy/report-runtime'
import { data, E_INVOICE_REPORT, INVOICE, lines } from './e-invoice.js'
import { dated } from './euro-invoice.js'
import type { Starter } from './starter.js'

/**
 * The two e-invoices that follow another (0130), each the e-invoice
 * sample's report changed only in what it is there for, and judged by the
 * e-invoice gate with the other samples:
 *
 * - **the correction** (384) takes back an hour and fifty kilograms the
 *   sample's own invoice, RE-2026-0820, billed too many. It names that
 *   invoice (BG-3), says why in its note (BT-22), and bills the difference
 *   alone, in lines of negative quantities at the prices of the invoice it
 *   corrects, so its totals are below nought: what the firm pays back. It
 *   holds no payment code and no payment instructions, since each asks the
 *   buyer to pay. A correction that states the whole invoice anew is the
 *   same type and the same reference over the lines as they should have
 *   been, and no other path through the rules;
 * - **the final invoice** (380) bills a heat pump whole, takes off the two
 *   payments on account as one sum (BT-113), and gives in its note what
 *   each was, without VAT, and the VAT on it.
 *
 * The note is one text the host writes, printed on the page by the same
 * run the XML holds it by: how many payments there were, only its data
 * knows.
 */

type Component = ReportDefinition['regions']['body'][number]
type Inline = Extract<Component, { kind: 'text' }>['content'][number]
type Regions = ReportDefinition['regions']

const REPORT = E_INVOICE_REPORT
const text = (value: string): Inline[] => [{ kind: 'text', text: value }]
const field = (name: string): Inline => ({ kind: 'field', field: { dataset: 'header', field: name } })

/** `components` with each one `edits` names by its id in place of what it was: another component, or several, or none. An id nothing has is a mistake of this file's, and throws. */
function edited(components: readonly Component[], edits: Readonly<Record<string, readonly Component[]>>): Component[] {
  const met = new Set<string>()
  const walk = (list: readonly Component[]): Component[] =>
    list.flatMap((component) => {
      const edit = edits[component.id]
      if (edit !== undefined) {
        met.add(component.id)
        return edit
      }
      return component.kind === 'columns'
        ? [{ ...component, columns: component.columns.map((column) => ({ ...column, components: walk(column.components) })) }]
        : [component]
    })
  const next = walk(components)
  const unmet = Object.keys(edits).filter((id) => !met.has(id))
  if (unmet.length > 0) throw new Error(`the e-invoice sample has no ${unmet.join(', ')} to change`)
  return next
}

type Edits = Readonly<Record<string, readonly Component[]>>

/** The sample's report under an id of its own, with `fields` in its header, its regions edited, and `invoice` for its e-invoice. */
function following(
  id: string,
  title: string,
  fields: NonNullable<ReportDefinition['datasets']['header']>['fields'],
  regions: { readonly reportHeader: Edits; readonly summary: Edits },
  invoice: ReportDefinition['eInvoice'],
): ReportDefinition {
  const header = REPORT.datasets.header
  if (header === undefined) throw new Error('the e-invoice sample reads no header')
  const next: Regions = {
    ...REPORT.regions,
    reportHeader: edited(REPORT.regions.reportHeader, regions.reportHeader),
    summary: edited(REPORT.regions.summary, regions.summary),
  }
  return {
    ...REPORT,
    id,
    title,
    datasets: { ...REPORT.datasets, header: { ...header, fields: [...header.fields, ...fields] } },
    regions: next,
    ...(invoice === undefined ? {} : { eInvoice: invoice }),
  }
}

/** The note (BT-22), as the page prints it and as the XML holds it. */
const NOTE: readonly Inline[] = [field('details')]
const DETAILS = { id: 'details', type: 'string', label: 'Einzelheiten', nullable: true } as const

/** The payment terms of a correction that pays back: who pays, by when, and under which reference. */
const REFUND: readonly Inline[] = [
  { kind: 'text', text: 'Wir überweisen Ihnen den Betrag bis zum ' },
  { kind: 'field', field: { dataset: 'header', field: 'dueOn' }, format: { kind: 'date', style: 'long' } },
  { kind: 'text', text: ' (Referenz ' },
  field('reference'),
  { kind: 'text', text: ').' },
]

const { payment: _payment, due: _due, ...UNPAID } = INVOICE

const CORRECTION_REPORT = following(
  'e-invoice-correction',
  'Rechnungskorrektur (ZUGFeRD)',
  [
    { id: 'corrected', type: 'string', label: 'Berichtigte Rechnung', nullable: false },
    { id: 'correctedOn', type: 'date', label: 'Datum der berichtigten Rechnung', nullable: false },
    DETAILS,
  ],
  {
    reportHeader: {
      title: [{ id: 'title', kind: 'text', style: 'title', content: text('Rechnungskorrektur') }],
      number: [
        { id: 'number', kind: 'text', content: [{ kind: 'text', text: 'Nummer der Korrektur: ' }, field('number')] },
        { id: 'corrected', kind: 'text', content: [{ kind: 'text', text: 'Berichtigt: ' }, field('corrected'), ...dated(' vom ', 'correctedOn')] },
      ],
      'issued-on': [{ id: 'issued-on', kind: 'text', content: dated('Datum: ', 'issuedOn') }],
      'due-on': [],
    },
    summary: {
      'totals-gap': [
        { id: 'details-gap', kind: 'spacer', height: 12 },
        { id: 'details-heading', kind: 'text', style: 'heading', content: text('Grund der Berichtigung') },
        { id: 'details', kind: 'text', content: NOTE },
        { id: 'totals-gap', kind: 'spacer', height: 12 },
      ],
      terms: [{ id: 'terms', kind: 'text', content: REFUND }],
      'payment-gap': [],
      payment: [],
    },
  },
  { ...UNPAID, type: '384', corrects: { number: [field('corrected')], issued: { cel: 'header.correctedOn' } }, note: NOTE, terms: REFUND },
)

const FINAL_REPORT = following(
  'e-invoice-final',
  'Schlussrechnung (ZUGFeRD)',
  [DETAILS],
  {
    reportHeader: { title: [{ id: 'title', kind: 'text', style: 'title', content: text('Schlussrechnung') }] },
    summary: {
      'summary-gap': [
        { id: 'details-gap', kind: 'spacer', height: 12 },
        { id: 'details', kind: 'text', visibleWhen: { cel: 'header.details != null' }, content: NOTE },
        { id: 'summary-gap', kind: 'spacer', height: 12 },
      ],
    },
  },
  { ...INVOICE, note: NOTE },
)

export const E_INVOICE_CORRECTION: Starter = {
  id: CORRECTION_REPORT.id,
  title: CORRECTION_REPORT.title,
  proves:
    'a corrected invoice (384) that names the invoice it corrects and says why, in lines of negative quantities, so its totals are what is paid back, with nothing on it that asks the buyer to pay',
  report: CORRECTION_REPORT,
  data: data(
    {
      number: 'RE-2026-0824',
      issuedOn: '2026-10-23',
      servedOn: '2026-10-12',
      dueOn: '2026-11-06',
      customer: 'Gasthaus Zur Linde GmbH',
      street: 'Venloer Straße',
      buildingNumber: '210',
      postcode: '50823',
      city: 'Köln',
      reference: 'RF23 2026 0824',
      corrected: 'RE-2026-0820',
      correctedOn: '2026-10-16',
      details: 'Berechnet waren 3,50 Stunden und 250 kg Kaminholz; es waren 2,50 Stunden und 200 kg.',
    },
    lines(3501, [
      ['Arbeitszeit Techniker, zu viel berechnet', 'h', '-1.00', '76.00', 'standard'],
      ['Kaminholz Buche, ofenfertig, zu viel berechnet', 'kg', '-50.00', '0.38', 'reduced'],
    ]),
  ),
  parameters: {},
}

export const E_INVOICE_FINAL: Starter = {
  id: FINAL_REPORT.id,
  title: FINAL_REPORT.title,
  proves:
    'a final invoice after two payments on account: their sum taken off the total, and what each was, without VAT, and the VAT on it, in a note of several lines the page and the XML both hold',
  report: FINAL_REPORT,
  data: data(
    {
      number: 'RE-2026-0825',
      issuedOn: '2026-10-26',
      servedOn: '2026-10-22',
      dueOn: '2026-11-09',
      customer: 'Kletterhalle Rheinufer GmbH',
      street: 'Agrippinawerft',
      buildingNumber: '30',
      postcode: '50678',
      city: 'Köln',
      reference: 'RF93 2026 0825',
      paid: '16660.00',
      details: [
        'Abgesetzt sind diese Abschlagszahlungen:',
        'RE-2026-0790 vom 01.09.2026: 8.000,00 € netto, 1.520,00 € Umsatzsteuer (19 %)',
        'RE-2026-0806 vom 21.09.2026: 6.000,00 € netto, 1.140,00 € Umsatzsteuer (19 %)',
        'Zusammen: 14.000,00 € netto, 2.660,00 € Umsatzsteuer',
      ].join('\n'),
    },
    lines(3601, [
      ['Luft-Wasser-Wärmepumpe 16 kW', 'Stk', '1.00', '14800.00', 'standard'],
      ['Pufferspeicher 500 l', 'Stk', '1.00', '1950.00', 'standard'],
      ['Montage und Anschluss', 'h', '46.50', '68.00', 'standard'],
      ['Inbetriebnahme und Einweisung', 'Pausch.', '1.00', '390.00', 'standard'],
    ]),
  ),
  parameters: {},
}
