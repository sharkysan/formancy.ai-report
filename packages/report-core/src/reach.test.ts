import { componentAt, validateReport } from '@formancy/report-spec'
import type { Component, Inline, ReportDefinition, SigningPlaceComponent } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { duplicateComponent, insertComponent, moveComponent, removeComponent, updateComponent } from './commands/components.js'
import type { ComponentPatch } from './commands/components.js'
import { putAggregate } from './commands/declarations.js'
import { updatePaymentPart } from './commands/payment-part.js'
import { describedCommand, PART_COMMANDS } from './commands/registry.js'
import type { CommandDescriptor, CommandName } from './commands/registry.js'
import { setSort, updateColumn } from './commands/table.js'
import { validLocations } from './locations.js'
import { EPC_MEMBERS, reachChanges } from './reach.js'
import type { EpcTerm, Reach } from './reach.js'
import type { CommandOutcome } from './outcome.js'
import { accepted, eInvoiceSample, sampleReport, xrechnungSample } from './test-support.js'

/**
 * Whom a change reaches (0095): what `reachChanges` names between the
 * report an edit found and the report it left, run through the commands
 * a model's proposal holds, so that what is compared is the validator's
 * copy an edit hands back. `report-corpus`'s `reach.test.ts` holds it over
 * every report the corpus holds.
 */

/**
 * The validator's copy of the report an outcome carries, as a session
 * commits an edit: `reachChanges` compares two reports the validator
 * accepted. Fails the test where the command or the validator refuses.
 */
function valid(outcome: CommandOutcome): ReportDefinition {
  const verdict = validateReport(accepted(outcome))
  if (!verdict.valid) throw new Error(`not valid: ${verdict.errors.map(({ code, path }) => `${code} ${path}`).join(', ')}`)
  return verdict.report
}

/** One literal run. */
const said = (text: string): readonly Inline[] => [{ kind: 'text', text }]

/**
 * The sample: a QR-bill and the EPC QR code `payment-code`, each asking for
 * the subtotal, the QR code `order-code`, whose content reads the data,
 * and the signing place `customer-signs`, where the customer signs.
 */
const SAMPLE = sampleReport()
const CODE = 'payment-code'
const QR = 'order-code'
const PLACE = 'customer-signs'

/** The component `id` of `kind` in `report`, as it stands. */
function component<K extends 'epcQrCode' | 'qrCode' | 'signingPlace'>(report: ReportDefinition, id: string, kind: K): Extract<Component, { kind: K }> {
  const found = componentAt(report, id)?.component
  if (found?.kind !== kind) throw new Error(`the report holds no ${kind} ${id}`)
  return found as Extract<Component, { kind: K }>
}

/**
 * The e-invoice sample with a QR-bill, as `commands/registry.test.ts`
 * builds it: its account Swiss, which a bill can pay, its EPC QR code
 * paying it too with a Swiss bank's BIC, and the bill in euro, so that
 * every command of either part is an edit the validator accepts.
 */
function billedEInvoice(): ReportDefinition {
  const report = eInvoiceSample()
  const invoice = report.eInvoice as NonNullable<ReportDefinition['eInvoice']>
  const bill = SAMPLE.paymentPart as NonNullable<ReportDefinition['paymentPart']>
  const account = said('CH93 0076 2011 6238 5295 7')
  const summary = report.regions.summary.map((found) => (found.kind === 'epcQrCode' ? { ...found, iban: account, bic: said('POFICHBEXXX') } : found))
  return {
    ...report,
    regions: { ...report.regions, summary },
    eInvoice: { ...invoice, payment: { ...(invoice.payment as NonNullable<typeof invoice.payment>), iban: account } },
    paymentPart: { kind: 'swissQrBill', language: 'de', account, creditor: bill.creditor, currency: 'EUR' },
  }
}

const BILLED = billedEInvoice()
const INVOICE = BILLED.eInvoice as NonNullable<ReportDefinition['eInvoice']>
const BILL = BILLED.paymentPart as NonNullable<ReportDefinition['paymentPart']>

/** The e-invoice sample: its EPC QR code asks for the amount due, and its table's four columns print its lines. */
const INVOICED = eInvoiceSample()

/** The report `descriptor` leaves of `report`; fails the test where it is refused. */
function edited(report: ReportDefinition, descriptor: CommandDescriptor): ReportDefinition {
  return valid(describedCommand(descriptor)(report))
}

type Example<N extends CommandName> = Extract<CommandDescriptor, { command: N }>

/** A change each command the registry lists for the payment part makes on the billed e-invoice, typed over the list: a command added to it without one does not compile. */
const BILL_CHANGES: { readonly [N in (typeof PART_COMMANDS.paymentPart)[number]]: Example<N> } = {
  putPaymentPart: { command: 'putPaymentPart', args: [{ ...BILL, language: 'fr' }] },
  updatePaymentPart: { command: 'updatePaymentPart', args: [{ creditor: { ...BILL.creditor, name: said('Erika Mustermann') } }] },
  removePaymentPart: { command: 'removePaymentPart', args: [] },
  setPaymentAccount: { command: 'setPaymentAccount', args: ['CH58 0079 1123 0008 8901 2'] },
  replaceDocument: { command: 'replaceDocument', args: [{ ...BILLED, paymentPart: { ...BILL, language: 'it' } }] },
  batch: {
    command: 'batch',
    args: [
      [
        { command: 'setTitle', args: ['Batched'] },
        { command: 'updatePaymentPart', args: [{ language: 'fr' }] },
      ],
    ],
  },
}

/** A change each command the registry lists for the e-invoice makes on the billed e-invoice, typed over the list as the bill's are. */
const INVOICE_CHANGES: { readonly [N in (typeof PART_COMMANDS.eInvoice)[number]]: Example<N> } = {
  putEInvoice: { command: 'putEInvoice', args: [{ ...INVOICE, number: said('RE-2027') }] },
  updateEInvoice: { command: 'updateEInvoice', args: [{ terms: said('Zahlbar binnen 14 Tagen'), paid: null }] },
  removeEInvoice: { command: 'removeEInvoice', args: [] },
  setPaymentAccount: { command: 'setPaymentAccount', args: ['CH58 0079 1123 0008 8901 2'] },
  replaceDocument: { command: 'replaceDocument', args: [{ ...BILLED, eInvoice: { ...INVOICE, number: said('RE-2026') } }] },
  batch: {
    command: 'batch',
    args: [
      [
        { command: 'setTitle', args: ['Batched'] },
        { command: 'updateEInvoice', args: [{ terms: said('Zahlbar binnen 30 Tagen') }] },
      ],
    ],
  },
}

/**
 * A change of each payment term of the sample's EPC QR code, alone, on
 * the code as `from` leaves it: its text stands only where it has no
 * reference, so the text is changed on a code that has one. Typed over
 * the terms `EPC_MEMBERS` names, so a member named a term has a case.
 */
const TERM_CHANGES: { readonly [T in EpcTerm]: { readonly from?: ComponentPatch<'epcQrCode'>; readonly patch: ComponentPatch<'epcQrCode'> } } = {
  beneficiary: { patch: { beneficiary: said('Erika Mustermann') } },
  iban: { patch: { iban: said('DE89 3704 0044 0532 0130 00') } },
  bic: { patch: { bic: said('COBADEFFXXX') } },
  amount: { patch: { amount: null } },
  purpose: { patch: { purpose: 'CHAR' } },
  reference: { patch: { reference: null } },
  text: { from: { reference: null, text: said('Order 4711') }, patch: { text: said('Order 4712') } },
  information: { patch: { information: said('Orders this year') } },
}

/** A change of each member that places the code and that an edit may change -- not its id or its kind -- typed over them. */
const PLACEMENT_CHANGES: { readonly [P in Exclude<keyof typeof EPC_MEMBERS, EpcTerm | 'id' | 'kind'>]: ComponentPatch<'epcQrCode'> } = {
  visibleWhen: { visibleWhen: { cel: 'params.draft == false' } },
  style: { style: 'small' },
  styleWhen: { styleWhen: [{ when: { cel: 'totals.lines > 100' }, style: 'small' }] },
  size: { size: 100 },
  caption: { caption: 'zahlenMitCode' },
}

/** A change of each member of a signing place but its id, its kind and its role, typed over them. */
const PLACE_CHANGES: { readonly [P in Exclude<keyof SigningPlaceComponent, 'id' | 'kind' | 'signer'>]-?: ComponentPatch<'signingPlace'> } = {
  visibleWhen: { visibleWhen: { cel: 'params.draft == false' } },
  style: { style: 'small' },
  styleWhen: { styleWhen: [{ when: { cel: 'totals.lines > 100' }, style: 'small' }] },
  mark: { mark: 'date' },
  width: { width: 180 },
  height: { height: 40 },
  caption: { caption: said('Signed') },
}

/** `report` with its aggregate `id` declared anew, rounded otherwise, so that the total it gives is another. */
function redeclared(report: ReportDefinition, id: string): ReportDefinition {
  const found = report.aggregates.find((aggregate) => aggregate.id === id)
  if (found === undefined) throw new Error(`the report declares no aggregate ${id}`)
  const { id: _id, ...declared } = found
  const mode = declared.rounding?.mode === 'half-even' ? 'half-away-from-zero' : 'half-even'
  return valid(putAggregate(report, id, { ...declared, rounding: { scale: 4, mode } }))
}

/** Every object in `value` with its members in the reverse order. */
function reversed(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(reversed)
  if (typeof value !== 'object' || value === null) return value
  return Object.fromEntries(
    Object.entries(value)
      .reverse()
      .map(([key, member]) => [key, reversed(member)]),
  )
}

describe('what reaches nothing', () => {
  // An edit hands back the validator's copy, never the object it found:
  // compared by identity, every edit would reach every part, and a
  // proposal would refuse each step it holds.
  test.each([
    ['the sample', SAMPLE],
    ['the billed e-invoice', BILLED],
    ['the XRechnung', xrechnungSample()],
  ])("names nothing between %s and the validator's copy of it, or one with every member in another order", (_name, report) => {
    const outcome = validateReport(report)
    if (!outcome.valid) throw new Error('the report is not valid')
    expect(reachChanges(report, outcome.report)).toEqual([])
    expect(reachChanges(report, reversed(report) as ReportDefinition)).toEqual([])
  })

  // JSON leaves out a member that holds undefined: a report built in code
  // whose bill writes one so, beside the same report as JSON writes it,
  // would be a payment reached by nothing.
  test('names nothing for a member written as undefined where the other report leaves it out', () => {
    const bill = SAMPLE.paymentPart as NonNullable<ReportDefinition['paymentPart']>
    const debtor = bill.debtor as NonNullable<typeof bill.debtor>
    expect(Object.hasOwn(debtor, 'street')).toBe(false)
    const written = { ...bill, debtor: { ...debtor, street: undefined } } as unknown as typeof bill
    expect(reachChanges(SAMPLE, { ...SAMPLE, paymentPart: written })).toEqual([])
  })
})

describe('the payment part and the e-invoice', () => {
  // The registry lists the commands that may change either part (0039,
  // 0044); a change one of them makes that was not named would be a
  // payment redirected under a step a person reads as a layout edit.
  test.each(Object.values(BILL_CHANGES))('$command, listed as one that may change the payment part, is named as reaching it', (descriptor) => {
    expect(reachChanges(BILLED, edited(BILLED, descriptor))).toContainEqual({ reaches: 'paymentPart' })
  })

  test.each(Object.values(INVOICE_CHANGES))('$command, listed as one that may change the e-invoice, is named as reaching it', (descriptor) => {
    expect(reachChanges(BILLED, edited(BILLED, descriptor))).toContainEqual({ reaches: 'eInvoice' })
  })

  // The account a QR-bill, an e-invoice and every EPC QR code share is one
  // edit (0044): each it changes is named, in the order a person is told.
  test('names the bill, the e-invoice and the EPC QR code for the account they share', () => {
    const after = edited(BILLED, BILL_CHANGES.setPaymentAccount)
    expect(reachChanges(BILLED, after)).toEqual<Reach[]>([
      { reaches: 'paymentPart' },
      { reaches: 'eInvoice' },
      { reaches: 'epcQrCode', id: CODE, change: 'terms' },
    ])
  })
})

describe('an EPC QR code', () => {
  // A code put in pays whomever its terms name, and one duplicated pays
  // again: either is a payment the report did not ask for.
  test('names a code put in, and a code duplicated, by its new id', () => {
    const code = component(SAMPLE, CODE, 'epcQrCode')
    const inserted = valid(insertComponent(SAMPLE, { region: 'summary', index: SAMPLE.regions.summary.length }, { ...code, id: 'second-code' }))
    expect(reachChanges(SAMPLE, inserted)).toEqual<Reach[]>([{ reaches: 'epcQrCode', id: 'second-code', change: 'inserted' }])
    const duplicated = duplicateComponent(SAMPLE, CODE)
    if (!duplicated.ok) throw new Error('the code was not duplicated')
    expect(reachChanges(SAMPLE, valid(duplicated))).toEqual<Reach[]>([{ reaches: 'epcQrCode', id: duplicated.id, change: 'inserted' }])
  })

  // A code taken away is named, so that one taken away and put back with
  // other terms by a later step is never a code nobody compared.
  test('names a code taken away', () => {
    expect(reachChanges(SAMPLE, valid(removeComponent(SAMPLE, CODE)))).toEqual<Reach[]>([{ reaches: 'epcQrCode', id: CODE, change: 'removed' }])
  })

  // Each term says whom the code pays, into which account, how much or
  // against what: one left out of the comparison is a payment redirected
  // by an edit to that member alone.
  test.each(Object.entries(TERM_CHANGES))('names its %s changed', (_term, { from, patch }) => {
    const before = from === undefined ? SAMPLE : valid(updateComponent(SAMPLE, CODE, 'epcQrCode', from))
    expect(reachChanges(before, valid(updateComponent(before, CODE, 'epcQrCode', patch)))).toEqual<Reach[]>([
      { reaches: 'epcQrCode', id: CODE, change: 'terms' },
    ])
  })

  // Within one edit, a code is known by its id: taken away and put back
  // with another account, it is a code whose terms changed.
  test('names a code taken away and put back under its id with another account as its terms changed', () => {
    const code = component(SAMPLE, CODE, 'epcQrCode')
    const after = edited(SAMPLE, {
      command: 'batch',
      args: [
        [
          { command: 'removeComponent', args: [CODE] },
          {
            command: 'insertComponent',
            args: [
              { region: 'summary', index: 0 },
              { ...code, iban: said('DE89 3704 0044 0532 0130 00') },
            ],
          },
        ],
      ],
    })
    expect(reachChanges(SAMPLE, after)).toEqual<Reach[]>([{ reaches: 'epcQrCode', id: CODE, change: 'terms' }])
  })

  // Where a code stands, how large, framed or styled, and on what
  // condition it prints say nothing of whom it pays: named, none of them
  // could be a change a person asks a model for (0095).
  test.each(Object.entries(PLACEMENT_CHANGES))('names nothing for its %s changed', (_member, patch) => {
    expect(reachChanges(SAMPLE, valid(updateComponent(SAMPLE, CODE, 'epcQrCode', patch)))).toEqual([])
  })

  // Nor where it stands: a code moved to a page's lower edge, as
  // Austria's PSA asks, is the change a person most often wants of it.
  test('names nothing for the code moved to any place it may go', () => {
    const places = validLocations(SAMPLE, CODE)
    expect(places.length).toBeGreaterThan(1)
    for (const place of places) expect(reachChanges(SAMPLE, valid(moveComponent(SAMPLE, CODE, place))), JSON.stringify(place)).toEqual([])
  })
})

describe('what a payment reads', () => {
  // An amount that reads a total pays what the total sums: the total
  // declared anew is an amount changed with every term as it was, which
  // a comparison of the terms alone would never name.
  test('names an EPC QR code whose amount reads an aggregate declared anew', () => {
    const reads = valid(updateComponent(SAMPLE, CODE, 'epcQrCode', { amount: { cel: 'totals.gross' } }))
    expect(reachChanges(reads, redeclared(reads, 'gross'))).toEqual<Reach[]>([{ reaches: 'epcQrCode', id: CODE, change: 'terms' }])
  })

  // So does a QR-bill's, which the bill compared whole would never name.
  test("names the payment part whose bill's amount reads an aggregate declared anew", () => {
    const reads = valid(updatePaymentPart(SAMPLE, { amount: { cel: 'totals.gross' } }))
    expect(reachChanges(reads, redeclared(reads, 'gross'))).toEqual<Reach[]>([{ reaches: 'paymentPart' }])
  })

  // The sample's bill and code both ask for the subtotal.
  test('names every payment that reads the aggregate, the bill and the code', () => {
    expect(reachChanges(SAMPLE, redeclared(SAMPLE, 'subtotal'))).toEqual<Reach[]>([
      { reaches: 'paymentPart' },
      { reaches: 'epcQrCode', id: CODE, change: 'terms' },
    ])
  })

  // A total only the page prints is the page's: named, no change could
  // touch a report's totals, which is most of what a person asks of one.
  test.each(['gross', 'lines', 'average', 'latest'])('names nothing for %s, which no payment reads, declared anew', (id) => {
    expect(reachChanges(SAMPLE, redeclared(SAMPLE, id))).toEqual([])
  })

  // An aggregate may read another's total (a share of the whole): the
  // amount reads both, and the one it reads through is as much its amount.
  test('names a code whose amount reads an aggregate that reads the one declared anew', () => {
    const share = valid(
      putAggregate(SAMPLE, 'share', { fn: 'sum', of: { kind: 'expression', expression: { cel: 'divide(row.amount * dec("100"), totals.gross, 2)' } } }),
    )
    const reads = valid(updateComponent(share, CODE, 'epcQrCode', { amount: { cel: 'totals.share' } }))
    expect(reachChanges(reads, redeclared(reads, 'gross'))).toEqual<Reach[]>([{ reaches: 'epcQrCode', id: CODE, change: 'terms' }])
  })

  // A term's text may print a total by a run of its own, which names the
  // aggregate outside any expression.
  test('names a code whose text prints an aggregate declared anew by a run', () => {
    const reads = valid(updateComponent(SAMPLE, CODE, 'epcQrCode', { information: [{ kind: 'aggregate', aggregate: 'lines', over: 'report' }] }))
    expect(reachChanges(reads, redeclared(reads, 'lines'))).toEqual<Reach[]>([{ reaches: 'epcQrCode', id: CODE, change: 'terms' }])
  })

  // An expression that reads `totals` whole reads every aggregate, one
  // declared after it among them.
  test('names a code whose term reads every total where an aggregate is declared', () => {
    const reads = valid(updateComponent(SAMPLE, CODE, 'epcQrCode', { information: [{ kind: 'expression', expression: { cel: 'string(size(totals))' } }] }))
    expect(reachChanges(reads, valid(putAggregate(reads, 'extra', { fn: 'count' })))).toEqual<Reach[]>([{ reaches: 'epcQrCode', id: CODE, change: 'terms' }])
  })

  // The e-invoice's lines are read from the columns it names, and its
  // totals from its lines (0027): a column that prints them by another
  // value changes the invoice, and the amount due the code asks for.
  test('names the e-invoice, and the code that asks for its amount due, where a column its lines are read from reads another value', () => {
    const after = valid(updateColumn(INVOICED, 'lines', 'sku', { value: { kind: 'expression', expression: { cel: '"Art. " + row.sku' } } }))
    expect(reachChanges(INVOICED, after)).toEqual<Reach[]>([{ reaches: 'eInvoice' }, { reaches: 'epcQrCode', id: CODE, change: 'terms' }])
  })

  test('names the e-invoice, and the code, where an aggregate a column its lines are read from reads is declared anew', () => {
    const reads = valid(
      updateColumn(INVOICED, 'lines', 'sku', { value: { kind: 'expression', expression: { cel: 'row.sku + " / " + string(totals.lines)' } } }),
    )
    expect(reachChanges(reads, redeclared(reads, 'lines'))).toEqual<Reach[]>([{ reaches: 'eInvoice' }, { reaches: 'epcQrCode', id: CODE, change: 'terms' }])
  })

  // How a column looks and the order its rows print in change no line
  // and no total: named, no change could touch the e-invoice's table.
  test('names nothing for a column its lines are read from headed otherwise, or for the lines in another order', () => {
    expect(reachChanges(INVOICED, valid(updateColumn(INVOICED, 'lines', 'sku', { header: 'Artikel', width: 90 })))).toEqual([])
    expect(reachChanges(INVOICED, valid(setSort(INVOICED, 'lines', [{ field: { dataset: 'detail', field: 'sku' }, direction: 'desc' }])))).toEqual([])
  })
})

describe('a QR code', () => {
  /** `report` with the QR code `order-code` printing `text`, literally and alone. */
  const printing = (report: ReportDefinition, text: string): ReportDefinition => valid(updateComponent(report, QR, 'qrCode', { content: said(text) }))

  /** The sample with its QR code printing a link, which no scanner reads as a payment. */
  const LINKED = printing(SAMPLE, 'https://example.com/orders')

  /** That `expected` names `paying`'s code duplicated, taken away, changed to from `from`'s and changed back, each by what became of it. */
  function expectEveryWay(
    paying: ReportDefinition,
    from: ReportDefinition,
    expected: (change: 'inserted' | 'removed' | 'content', id: string) => readonly Reach[],
  ): void {
    const copy = duplicateComponent(paying, QR)
    if (!copy.ok) throw new Error('the code was not duplicated')
    expect(reachChanges(paying, valid(copy)), 'duplicated').toEqual(expected('inserted', copy.id))
    expect(reachChanges(paying, valid(removeComponent(paying, QR))), 'taken away').toEqual(expected('removed', QR))
    expect(reachChanges(from, paying), 'changed to it').toEqual(expected('content', QR))
    expect(reachChanges(paying, from), 'changed from it').toEqual(expected('content', QR))
  }

  const named = (change: 'inserted' | 'removed' | 'content', id: string): readonly Reach[] => [{ reaches: 'qrCode', id, change }]

  // A run that reads the data prints what the data gives it, an EPC or a
  // Swiss payload among it, which no edit can know: the code may pay.
  test('names a code whose content reads the data put in, taken away, or changed', () => {
    expectEveryWay(SAMPLE, LINKED, named)
    const longer = valid(updateComponent(SAMPLE, QR, 'qrCode', { content: [...component(SAMPLE, QR, 'qrCode').content, ...said('!')] }))
    expect(reachChanges(SAMPLE, longer)).toEqual(named('content', QR))
  })

  // A scanner reads a payment from a payload whose first line is its
  // service tag, whatever component printed it: report-spec does not
  // refuse one in a QR code, so a code that prints one is a payment.
  test.each([
    ['an EPC payload', 'BCD\n002\n1\nSCT\n\nErika Mustermann\nDE89370400440532013000\nEUR12.30'],
    ['a Swiss payload', 'SPC\r\n0200\r\n1\r\nCH5800791123000889012'],
    ['the tag alone', 'SPC'],
    ['a tag in lower case after blank lines and spaces', ' \n\t bcd \nSCT'],
    ['a tag after a byte order mark', '\uFEFFBCD\n002'],
  ])('names a code whose literal content is %s put in, taken away, or changed', (_name, payload) => {
    expectEveryWay(printing(SAMPLE, payload), LINKED, named)
  })

  // Literal runs print as one text: a tag split between two is the
  // payload's first line all the same.
  test('reads its literal runs as one text', () => {
    const split = valid(updateComponent(SAMPLE, QR, 'qrCode', { content: [...said('B'), ...said('CD\n002')] }))
    expect(reachChanges(LINKED, split)).toEqual(named('content', QR))
  })

  // A link, a label or a ticket is no payment: named, no change could
  // touch a code that prints one.
  test.each([
    ['another link', 'https://example.com/invoices'],
    ['a first line that holds more than a tag', 'BCD 002\nSCT'],
    ['a tag inside a word', 'BCDE\n002'],
    ['a tag on a later line', 'Orders\nBCD'],
  ])('names nothing for a code whose literal content is %s put in, taken away, or changed from a link', (_name, text) => {
    expectEveryWay(printing(SAMPLE, text), LINKED, () => [])
  })

  // How large a code prints, how it corrects errors, how it looks, on
  // what condition it prints and where it stands say nothing of what it
  // encodes, though it may pay.
  test('names nothing for a code that may pay resized, restyled or moved', () => {
    const patches: readonly ComponentPatch<'qrCode'>[] = [
      { size: 100 },
      { errorCorrection: 'H' },
      { style: 'small' },
      { visibleWhen: { cel: 'params.draft == false' } },
    ]
    for (const patch of patches) expect(reachChanges(SAMPLE, valid(updateComponent(SAMPLE, QR, 'qrCode', patch))), JSON.stringify(patch)).toEqual([])
    const places = validLocations(SAMPLE, QR)
    expect(places.length).toBeGreaterThan(1)
    for (const place of places) expect(reachChanges(SAMPLE, valid(moveComponent(SAMPLE, QR, place))), JSON.stringify(place)).toEqual([])
  })

  // A code that prints a total prints what the total sums.
  test('names a code whose content reads an aggregate declared anew', () => {
    const reads = valid(updateComponent(SAMPLE, QR, 'qrCode', { content: [{ kind: 'aggregate', aggregate: 'gross', over: 'report' }] }))
    expect(reachChanges(reads, redeclared(reads, 'gross'))).toEqual(named('content', QR))
  })
})

describe('a signing place', () => {
  /** A place for the customer like the sample's, as `id`, asking `signer`, where the first place it may go is. */
  function placed(report: ReportDefinition, id: string, signer: string): ReportDefinition {
    const place = { ...component(SAMPLE, PLACE, 'signingPlace'), id, signer }
    const [first] = validLocations(report, place)
    if (first === undefined) throw new Error(`${id} may go nowhere`)
    return valid(insertComponent(report, first, place))
  }

  /** The sample with the customer asked at a second place, `customer-again`, and the owner at a third, `owner-signs`. */
  const THREE = placed(placed(SAMPLE, 'customer-again', 'customer'), 'owner-signs', 'owner')

  // A place names the role a host maps to a person (0071): another role is
  // a signature asked of someone else, at the place the first was asked,
  // though both are asked somewhere still.
  test('names a place that asks another role, both roles asked before and after', () => {
    expect(reachChanges(THREE, valid(updateComponent(THREE, PLACE, 'signingPlace', { signer: 'owner' })))).toEqual<Reach[]>([
      { reaches: 'signingPlace', id: PLACE },
    ])
  })

  // Where the place was its role's last and the role it asks is new, the
  // customer is no longer asked to sign at all and the owner is: each is a
  // person a change reaches, said apart from the place.
  test('names the role a place no longer asks and the role it asks for the first time', () => {
    expect(reachChanges(SAMPLE, valid(updateComponent(SAMPLE, PLACE, 'signingPlace', { signer: 'owner' })))).toEqual<Reach[]>([
      { reaches: 'signingPlace', id: PLACE },
      { reaches: 'signers', role: 'customer', change: 'removed' },
      { reaches: 'signers', role: 'owner', change: 'added' },
    ])
  })

  // A place put in for a role no place asked is a signature asked of a
  // person nobody was asking.
  test('names a role no place asked, put in with its place', () => {
    expect(reachChanges(SAMPLE, placed(SAMPLE, 'witness-signs', 'witness'))).toEqual<Reach[]>([{ reaches: 'signers', role: 'witness', change: 'added' }])
  })

  // A role's last place taken away is a person the report no longer asks to
  // sign, whose signature the document then goes without.
  test('names a role whose last place is taken away', () => {
    expect(reachChanges(SAMPLE, valid(removeComponent(SAMPLE, PLACE)))).toEqual<Reach[]>([{ reaches: 'signers', role: 'customer', change: 'removed' }])
    expect(reachChanges(THREE, valid(removeComponent(THREE, 'owner-signs')))).toEqual<Reach[]>([{ reaches: 'signers', role: 'owner', change: 'removed' }])
  })

  // A further place for a person already asked, or one fewer while another
  // still asks them, asks the same people: named, no change could add a
  // place to date beside a signature.
  test('names nothing for a place put in, duplicated or taken away while its role stays asked', () => {
    expect(reachChanges(SAMPLE, placed(SAMPLE, 'customer-again', 'customer'))).toEqual([])
    expect(reachChanges(SAMPLE, valid(duplicateComponent(SAMPLE, PLACE)))).toEqual([])
    expect(reachChanges(THREE, valid(removeComponent(THREE, PLACE)))).toEqual([])
  })

  // A place's mark, its box, its caption, its style and its condition are
  // what it looks like and when it prints, not whom it asks: named, a
  // place could never be made larger by a change a person asks for.
  test.each(Object.entries(PLACE_CHANGES))('names nothing for its %s changed', (_member, patch) => {
    expect(reachChanges(SAMPLE, valid(updateComponent(SAMPLE, PLACE, 'signingPlace', patch)))).toEqual([])
  })

  // Nor where it stands.
  test('names nothing for the place moved to any place it may go', () => {
    const places = validLocations(SAMPLE, PLACE)
    expect(places.length).toBeGreaterThan(1)
    for (const place of places) expect(reachChanges(SAMPLE, valid(moveComponent(SAMPLE, PLACE, place))), JSON.stringify(place)).toEqual([])
  })
})
