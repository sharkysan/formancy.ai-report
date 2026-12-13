import { componentAt, validateReport } from '@formancy/report-spec'
import type { Component, ComponentKind, Inline, ReportDefinition, SigningMark, SigningPlaceComponent, TableColumn } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { duplicateComponent, insertComponent, moveComponent, removeComponent, updateComponent } from './commands/components.js'
import type { ComponentPatch } from './commands/components.js'
import { putAggregate } from './commands/declarations.js'
import { setLocale } from './commands/document.js'
import { putFirstPageHeader } from './commands/first-page-header.js'
import { updatePaymentPart } from './commands/payment-part.js'
import { describedCommand, PART_COMMANDS } from './commands/registry.js'
import type { CommandDescriptor, CommandName } from './commands/registry.js'
import { setSort, updateColumn } from './commands/table.js'
import { addLanguage, removeLanguage } from './commands/translations.js'
import { validLocations } from './locations.js'
import { EPC_MEMBERS, reachChanges } from './reach.js'
import type { EpcTerm, Reach } from './reach.js'
import type { CommandOutcome } from './outcome.js'
import type { Location } from './tree.js'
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
function component<K extends ComponentKind>(report: ReportDefinition, id: string, kind: K): Extract<Component, { kind: K }> {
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

/** A change of each member that places the code and that an edit may change -- not its id or its kind -- typed over them, and whether it may keep the code from printing. */
const PLACEMENT_CHANGES: {
  readonly [P in Exclude<keyof typeof EPC_MEMBERS, EpcTerm | 'id' | 'kind'>]: { readonly patch: ComponentPatch<'epcQrCode'>; readonly hides: boolean }
} = {
  visibleWhen: { patch: { visibleWhen: { cel: 'params.draft == false' } }, hides: true },
  style: { patch: { style: 'small' }, hides: false },
  styleWhen: { patch: { styleWhen: [{ when: { cel: 'totals.lines > 100' }, style: 'small' }] }, hides: false },
  size: { patch: { size: 100 }, hides: false },
  caption: { patch: { caption: 'zahlenMitCode' }, hides: false },
}

/** A change of each member of a signing place but its id, its kind and its role, typed over them, and whether it changes when its role is asked, or asked to sign. */
const PLACE_CHANGES: {
  readonly [P in Exclude<keyof SigningPlaceComponent, 'id' | 'kind' | 'signer'>]-?: { readonly patch: ComponentPatch<'signingPlace'>; readonly asks: boolean }
} = {
  visibleWhen: { patch: { visibleWhen: { cel: 'params.draft == false' } }, asks: true },
  style: { patch: { style: 'small' }, asks: false },
  styleWhen: { patch: { styleWhen: [{ when: { cel: 'totals.lines > 100' }, style: 'small' }] }, asks: false },
  mark: { patch: { mark: 'date' }, asks: true },
  width: { patch: { width: 180 }, asks: false },
  height: { patch: { height: 40 }, asks: false },
  caption: { patch: { caption: said('Signed') }, asks: false },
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

/** Where a component moved to `location` of the sample prints: inside the closing section, only where the report has lines; in the page footer, on every page but the last, where the QR-bill's slip stands; or wherever the report prints. */
function printsUnder(location: Location): 'closing' | 'footer' | 'always' {
  if (location.parent === 'closing') return 'closing'
  return location.region === 'pageFooter' ? 'footer' : 'always'
}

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
  // by an edit to that member alone. Its account is the code's term and
  // no account the words print, which a code's members never are.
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

  // How large a code prints, how it is framed or styled, say nothing of
  // whom it pays; a condition says whether it prints at all, and a code
  // that does not print leaves whoever pays from the page to pay from
  // what does. Each named as it is, or a code could be hidden by a change
  // a person reads as a layout edit.
  test.each(Object.entries(PLACEMENT_CHANGES))('names its %s changed only where it hides the code', (_member, { patch, hides }) => {
    expect(reachChanges(SAMPLE, valid(updateComponent(SAMPLE, CODE, 'epcQrCode', patch)))).toEqual<Reach[]>(
      hides ? [{ reaches: 'epcQrCode', id: CODE, change: 'condition' }] : [],
    )
  })

  // So is a code moved where a container's condition, or the slip on the
  // last page, keeps it from printing; moved anywhere else, to a page's
  // lower edge as Austria's PSA asks among them, it is the change a person
  // most often wants of it.
  test('names a code moved under a condition as its condition changed, and nothing for it moved anywhere else', () => {
    const places = validLocations(SAMPLE, CODE)
    expect(new Set(places.map(printsUnder))).toEqual(new Set(['closing', 'footer', 'always']))
    for (const place of places) {
      const expected: Reach[] = printsUnder(place) === 'always' ? [] : [{ reaches: 'epcQrCode', id: CODE, change: 'condition' }]
      expect(reachChanges(SAMPLE, valid(moveComponent(SAMPLE, CODE, place))), JSON.stringify(place)).toEqual(expected)
    }
  })

  // A condition that reads a total hides the code as the total's
  // declaration says, as surely as by its own text.
  test('names a code whose condition reads an aggregate declared anew as its condition changed', () => {
    const conditioned = valid(updateComponent(SAMPLE, CODE, 'epcQrCode', { visibleWhen: { cel: 'totals.gross > dec("0")' } }))
    expect(reachChanges(conditioned, redeclared(conditioned, 'gross'))).toEqual<Reach[]>([{ reaches: 'epcQrCode', id: CODE, change: 'condition' }])
  })

  // The page header prints on every page but page 1 once page 1 has a
  // header of its own (0060): a code in it is then off a report of one
  // page, with nothing of the code changed.
  test('names a code in the page header as its condition changed where page 1 is given a header of its own', () => {
    const headed = valid(moveComponent(SAMPLE, CODE, { region: 'pageHeader', index: 0 }))
    expect(reachChanges(headed, valid(putFirstPageHeader(headed, [])))).toEqual<Reach[]>([{ reaches: 'epcQrCode', id: CODE, change: 'condition' }])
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

  // The sample's bill and code ask for one total: naming the first
  // payment that reads it and not the second would let the second be
  // redirected under a change named for the first.
  test('names every payment that reads the aggregate, the bill and the code', () => {
    expect(reachChanges(SAMPLE, redeclared(SAMPLE, 'subtotal'))).toEqual<Reach[]>([
      { reaches: 'paymentPart' },
      { reaches: 'epcQrCode', id: CODE, change: 'terms' },
    ])
  })

  // A total only the page prints is the page's: named, no change could
  // touch a report's totals, which is most of what a person asks of one.
  test.each(['gross', 'average', 'latest'])('names nothing for %s, which no payment and no condition reads, declared anew', (id) => {
    expect(reachChanges(SAMPLE, redeclared(SAMPLE, id))).toEqual([])
  })

  // The customer's place prints in the closing section, only where the
  // count of lines says: the count declared anew is the customer asked
  // otherwise, with nothing of the place changed.
  test('names the customer, whose place prints on the count of lines, for that count declared anew', () => {
    expect(reachChanges(SAMPLE, redeclared(SAMPLE, 'lines'))).toEqual<Reach[]>([{ reaches: 'signers', role: 'customer' }])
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
    const reads = valid(updateComponent(SAMPLE, CODE, 'epcQrCode', { information: [{ kind: 'aggregate', aggregate: 'average', over: 'report' }] }))
    expect(reachChanges(reads, redeclared(reads, 'average'))).toEqual<Reach[]>([{ reaches: 'epcQrCode', id: CODE, change: 'terms' }])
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

  // A total a column reads is the column's value as much as its
  // expression is: declared anew, the lines, and the amount due the code
  // asks for, change with every member of the table as it was, so a
  // comparison of the table alone would let a change rewrite the
  // invoice's lines through a declaration no row of the table shows.
  test('names the e-invoice, and the code, where an aggregate a column its lines are read from reads is declared anew', () => {
    const reads = valid(
      updateColumn(INVOICED, 'lines', 'sku', { value: { kind: 'expression', expression: { cel: 'row.sku + " / " + string(totals.lines)' } } }),
    )
    expect(reachChanges(reads, redeclared(reads, 'lines'))).toEqual<Reach[]>([{ reaches: 'eInvoice' }, { reaches: 'epcQrCode', id: CODE, change: 'terms' }])
  })

  // The XML holds the lines in the order the table prints them
  // (`readLines`): another order is another invoice to a receiver who
  // reads its lines by their place, though no amount changes.
  test('names the e-invoice, and the code that asks for its amount due, for the lines in another order', () => {
    const sorted = valid(setSort(INVOICED, 'lines', [{ field: { dataset: 'detail', field: 'sku' }, direction: 'asc' }]))
    expect(reachChanges(INVOICED, sorted)).toEqual<Reach[]>([{ reaches: 'eInvoice' }, { reaches: 'epcQrCode', id: CODE, change: 'terms' }])
  })

  // Text is sorted as the report's locale sorts it: another locale may
  // order the lines otherwise, though no value changes.
  test('names the e-invoice, and the code that asks for its amount due, for the locale its lines are sorted in', () => {
    expect(reachChanges(INVOICED, valid(setLocale(INVOICED, 'fr-CH')))).toEqual<Reach[]>([
      { reaches: 'eInvoice' },
      { reaches: 'epcQrCode', id: CODE, change: 'terms' },
    ])
  })

  // A column's header, width and format print the lines and change none:
  // a format that would round a term the XML writes as the data gives it
  // refuses the render. Named, no change could touch how the invoice's
  // table looks.
  test('names nothing for a column its lines are read from headed, sized or formatted otherwise', () => {
    expect(reachChanges(INVOICED, valid(updateColumn(INVOICED, 'lines', 'sku', { header: 'Artikel', width: 90 })))).toEqual([])
    const quantity = (component(INVOICED, 'lines', 'table').columns.find(({ id }) => id === 'qty') as TableColumn).value
    if (quantity.kind !== 'field') throw new Error('the quantity is no field')
    const formatted = valid(updateColumn(INVOICED, 'lines', 'qty', { value: { ...quantity, format: { kind: 'number', scale: 2, grouping: false } } }))
    expect(reachChanges(INVOICED, formatted)).toEqual([])
  })
})

describe("what the page prints of the e-invoice's totals", () => {
  const TOTALS = 'invoice-totals'
  const AMOUNT_DUE = 'invoice.duePayable'
  const content = component(INVOICED, TOTALS, 'text').content

  /** The e-invoice sample's totals with the amount due's run replaced by `run`. */
  const due = (run: Inline): ReportDefinition =>
    valid(
      updateComponent(INVOICED, TOTALS, 'text', {
        content: content.map((found) => (found.kind === 'expression' && found.expression.cel === AMOUNT_DUE ? run : found)),
      }),
    )

  // The page prints the invoice a person reads beside its XML (0027): a
  // total printed otherwise, printed again, taken away or hidden is
  // another invoice to whoever reads the page, with the XML as it was.
  test('names the e-invoice, and the code that asks for its amount due, for a total printed otherwise, again, nowhere or on a condition', () => {
    const duplicated = duplicateComponent(INVOICED, TOTALS)
    if (!duplicated.ok) throw new Error('the totals were not duplicated')
    const afters = {
      'another total': due({ kind: 'expression', expression: { cel: 'invoice.grandTotal' } }),
      'another format': due({ kind: 'expression', expression: { cel: AMOUNT_DUE }, format: { kind: 'number', scale: 0, grouping: false } }),
      'printed again': valid(duplicated),
      'taken away': valid(removeComponent(INVOICED, TOTALS)),
      'on a condition': valid(updateComponent(INVOICED, TOTALS, 'text', { visibleWhen: { cel: 'params.draft == false' } })),
      'printed by another text': valid(
        updateComponent(INVOICED, 'note', 'text', { content: [...said('Fällig '), { kind: 'expression', expression: { cel: AMOUNT_DUE } }] }),
      ),
    }
    for (const [name, after] of Object.entries(afters)) {
      expect(reachChanges(INVOICED, after), name).toEqual<Reach[]>([{ reaches: 'eInvoice' }, { reaches: 'epcQrCode', id: CODE, change: 'terms' }])
    }
  })

  // The words around a total, its style and where it stands are the
  // page's: named, no change could touch the invoice's summary.
  test('names nothing for the words around a total, its style or its place', () => {
    const worded = content.map((found) => (found.kind === 'text' && found.text === 'Netto ' ? { ...found, text: 'Net ' } : found))
    expect(reachChanges(INVOICED, valid(updateComponent(INVOICED, TOTALS, 'text', { content: worded })))).toEqual([])
    expect(reachChanges(INVOICED, valid(updateComponent(INVOICED, TOTALS, 'text', { style: 'small' })))).toEqual([])
    expect(reachChanges(INVOICED, valid(moveComponent(INVOICED, TOTALS, { region: 'summary', index: 0 })))).toEqual([])
  })
})

describe('a QR code', () => {
  /** `report` with the QR code `order-code` printing `text`, literally and alone. */
  const printing = (report: ReportDefinition, text: string): ReportDefinition => valid(updateComponent(report, QR, 'qrCode', { content: said(text) }))

  /** The sample with its QR code printing a link. */
  const LINKED = printing(SAMPLE, 'https://example.com/orders')

  const named = (change: 'inserted' | 'removed' | 'content' | 'condition', id = QR): readonly Reach[] => [{ reaches: 'qrCode', id, change }]

  // Report-spec does not refuse a payment's payload in a QR code, and no
  // list of the payloads a scanner pays from is complete: a code that
  // prints a link is a payment as surely as one that prints an EPC
  // payload, and a model's change can neither put one in, nor take one
  // away, nor change what one prints.
  test('names a code that prints a link put in, taken away, or given other content', () => {
    const copy = duplicateComponent(LINKED, QR)
    if (!copy.ok) throw new Error('the code was not duplicated')
    expect(reachChanges(LINKED, valid(copy))).toEqual(named('inserted', copy.id))
    expect(reachChanges(LINKED, valid(removeComponent(LINKED, QR)))).toEqual(named('removed'))
    expect(reachChanges(LINKED, printing(LINKED, 'https://example.com/invoices'))).toEqual(named('content'))
  })

  // Whatever it printed, and whatever it prints: content that reads the
  // data, a payment's payload, one after a line end other than a carriage
  // return or a line feed, another scheme's, and a line that opens with
  // no tag at all.
  test.each([
    ['content that reads the data', SAMPLE],
    ['an EPC payload', printing(SAMPLE, 'BCD\n002\n1\nSCT\n\nErika Mustermann\nDE89370400440532013000\nEUR12.30')],
    ['a Swiss payload after a line separator', printing(SAMPLE, ' SPC\r\n0200\r\n1\r\nCH5800791123000889012')],
    ['a payment link', printing(SAMPLE, 'https://pay.example/?iban=DE89370400440532013000&amount=12.30')],
    ['a first line that is no tag', printing(SAMPLE, 'Orders\nBCD')],
  ])('names a code given other content where it printed %s', (_name, from) => {
    expect(reachChanges(from, LINKED)).toEqual(named('content'))
    expect(reachChanges(LINKED, from)).toEqual(named('content'))
  })

  // A code that does not print is a payment taken away as surely as one
  // removed: a condition of its own, a container's, or the slip on the
  // last page.
  test('names a code given a condition, or moved under one, as its condition changed', () => {
    expect(reachChanges(LINKED, valid(updateComponent(LINKED, QR, 'qrCode', { visibleWhen: { cel: 'params.draft == false' } })))).toEqual(named('condition'))
    const places = validLocations(LINKED, QR)
    const hidden = places.filter((place) => printsUnder(place) !== 'always')
    expect(new Set(hidden.map(printsUnder))).toEqual(new Set(['closing', 'footer']))
    for (const place of hidden) expect(reachChanges(LINKED, valid(moveComponent(LINKED, QR, place))), JSON.stringify(place)).toEqual(named('condition'))
  })

  // How large a code prints, how it corrects errors, how it looks and
  // where it stands, where it prints as it did, say nothing of what it
  // encodes.
  test('names nothing for a code resized, correcting errors otherwise, restyled, or moved where it prints as it did', () => {
    const patches: readonly ComponentPatch<'qrCode'>[] = [{ size: 100 }, { errorCorrection: 'H' }, { style: 'small' }]
    for (const patch of patches) expect(reachChanges(LINKED, valid(updateComponent(LINKED, QR, 'qrCode', patch))), JSON.stringify(patch)).toEqual([])
    const places = validLocations(LINKED, QR).filter((place) => printsUnder(place) === 'always')
    expect(places.length).toBeGreaterThan(1)
    for (const place of places) expect(reachChanges(LINKED, valid(moveComponent(LINKED, QR, place))), JSON.stringify(place)).toEqual([])
  })

  // A code that prints a total prints what the total sums.
  test('names a code whose content reads an aggregate declared anew', () => {
    const reads = valid(updateComponent(SAMPLE, QR, 'qrCode', { content: [{ kind: 'aggregate', aggregate: 'gross', over: 'report' }] }))
    expect(reachChanges(reads, redeclared(reads, 'gross'))).toEqual(named('content'))
  })
})

describe('an account the words print', () => {
  const PAID = 'paid-iban'

  /** `report` with a text at the start of its summary printing `content`. */
  const printed = (report: ReportDefinition, content: readonly Inline[]): ReportDefinition =>
    valid(insertComponent(report, { region: 'summary', index: 0 }, { id: PAID, kind: 'text', content }))

  /** The sample, which pays by a QR-bill and an EPC QR code, printing the account they pay into in its words, as the euro invoice does. */
  const PRINTING = printed(SAMPLE, said('IBAN CH93 0076 2011 6238 5295 7'))

  const ACCOUNT: readonly Reach[] = [{ reaches: 'printedAccount' }]

  // Another account written where an invoice prints the one it is paid
  // into redirects whoever pays from the page, every code as it was.
  test('names an account printed in place of another, put in or taken away, in a report that pays', () => {
    expect(reachChanges(PRINTING, valid(updateComponent(PRINTING, PAID, 'text', { content: said('IBAN DE89 3704 0044 0532 0130 00') })))).toEqual(ACCOUNT)
    expect(reachChanges(SAMPLE, PRINTING)).toEqual(ACCOUNT)
    expect(reachChanges(PRINTING, valid(removeComponent(PRINTING, PAID)))).toEqual(ACCOUNT)
  })

  // Written as a person writes one, it is an account all the same.
  test.each([
    ['in lower case', said('iban de89 3704 0044 0532 0130 00')],
    ['without its spaces', said('DE89370400440532013000')],
    ['between words', said('Konto:DE89 3704 0044 0532 0130 00 bei der Bank')],
    ['split between two literal runs', [...said('IBAN DE89 3704 00'), ...said('44 0532 0130 00')]],
    ['quoted in an expression', [{ kind: 'expression', expression: { cel: '"DE89 3704 0044 0532 0130 00"' } }] as const],
  ])('names an account written %s', (_name, content) => {
    expect(reachChanges(PRINTING, valid(updateComponent(PRINTING, PAID, 'text', { content })))).toEqual(ACCOUNT)
  })

  // Text whose check digits fail is no account, and an account printed
  // again, moved or restyled is the same account: named, no change could
  // touch an invoice's bank details.
  test('names nothing for text whose check digits fail, nor for the account printed again, moved or restyled', () => {
    const again = duplicateComponent(PRINTING, PAID)
    if (!again.ok) throw new Error('the text was not duplicated')
    const afters = {
      'check digits that fail': valid(
        insertComponent(PRINTING, { region: 'summary', index: 0 }, { id: 'not-an-account', kind: 'text', content: said('CH94 0076 2011 6238 5295 7') }),
      ),
      'printed again': valid(again),
      moved: valid(moveComponent(PRINTING, PAID, { region: 'body', index: 0 })),
      restyled: valid(updateComponent(PRINTING, PAID, 'text', { style: 'small' })),
    }
    for (const [name, after] of Object.entries(afters)) expect(reachChanges(PRINTING, after), name).toEqual([])
  })

  /** The sample without its QR-bill and its EPC QR code: a report whose one code is the plain QR code `order-code`. */
  const CODED = (() => {
    const { paymentPart: _bill, ...billless } = SAMPLE
    return valid(removeComponent(billless, CODE))
  })()

  // A plain QR code may pay as surely as an EPC QR code: the account the
  // words print beside it is the one whoever pays from the page pays into.
  test('names an account printed otherwise in a report whose one code is a plain QR code', () => {
    const coded = printed(CODED, said('IBAN CH93 0076 2011 6238 5295 7'))
    expect(reachChanges(coded, valid(updateComponent(coded, PAID, 'text', { content: said('IBAN DE89 3704 0044 0532 0130 00') })))).toEqual(ACCOUNT)
  })

  // A report that neither pays nor is paid prints an account as it prints
  // any other words: a quotation's bank details are the page's.
  test('names nothing for an account printed in a report with no payment part, e-invoice or code', () => {
    const unpaid = valid(removeComponent(CODED, QR))
    expect(reachChanges(unpaid, printed(unpaid, said('IBAN CH93 0076 2011 6238 5295 7')))).toEqual([])
  })

  const WORD = 'Zahlbar auf'
  const OTHER = 'Zu zahlen auf'

  /** The sample printing `Zahlbar auf` in its words, declaring French with `words`. */
  const inFrench = (words: readonly { readonly word: string; readonly text: string }[]): ReportDefinition =>
    valid({ ok: true, report: { ...printed(SAMPLE, said(WORD)), translations: [{ locale: 'fr-CH', words, expressions: [] }] } })

  /** The sample whose French alone prints an account, for the word it prints. */
  const TRANSLATED = inFrench([{ word: WORD, text: 'Payable sur FR76 3000 6000 0112 3456 7890 189' }])

  /** `report` with its word `Zahlbar auf` written `Zu zahlen auf` instead. */
  const reworded = (report: ReportDefinition): ReportDefinition => valid(updateComponent(report, PAID, 'text', { content: said(OTHER) }))

  // A render in a language prints that language's words: an account only
  // its translation prints is an account a reader in that language pays
  // into. A source word edited so that its translation no longer applies,
  // or another does, prints another in that language, with the report's
  // own words holding none.
  test("names an account only a language prints, its word edited so that its translation no longer applies, or another's does", () => {
    expect(reachChanges(TRANSLATED, reworded(TRANSLATED))).toEqual(ACCOUNT)
    const another = inFrench([
      { word: WORD, text: 'Payable sur FR76 3000 6000 0112 3456 7890 189' },
      { word: OTHER, text: 'Payable sur DE89 3704 0044 0532 0130 00' },
    ])
    expect(reachChanges(another, reworded(another))).toEqual(ACCOUNT)
  })

  // A language added prints the report's words until they are translated,
  // the accounts among them; one taken away prints nothing.
  test('names a language added where the words print an account, and one taken away whose words print one', () => {
    expect(reachChanges(PRINTING, valid(addLanguage(PRINTING, 'fr-CH')))).toEqual(ACCOUNT)
    expect(reachChanges(TRANSLATED, valid(removeLanguage(TRANSLATED, 'fr-CH')))).toEqual(ACCOUNT)
  })

  // Where the translation that applies after the edit prints the account
  // the one before did, every language prints what it printed, and a
  // language added that prints no account adds none: named, no change
  // could touch a translated invoice's words.
  test('names nothing for a word edited so that another translation printing the same account applies, nor for a language added that prints none', () => {
    const same = inFrench([
      { word: WORD, text: 'Payable sur FR76 3000 6000 0112 3456 7890 189' },
      { word: OTHER, text: 'Virement sur FR76 3000 6000 0112 3456 7890 189' },
    ])
    expect(reachChanges(same, reworded(same))).toEqual([])
    expect(reachChanges(SAMPLE, valid(addLanguage(SAMPLE, 'fr-CH')))).toEqual([])
  })
})

describe('a signing place', () => {
  const IN_CLOSING: Location = { region: 'summary', parent: 'closing', index: 0 }
  const AT_START: Location = { region: 'summary', index: 0 }

  /** `report` with a place like the customer's, as `id`, asking `signer` to `mark`, at `location`. */
  function placed(report: ReportDefinition, id: string, signer: string, location: Location, mark: SigningMark = 'signature'): ReportDefinition {
    return valid(insertComponent(report, location, { ...component(SAMPLE, PLACE, 'signingPlace'), id, signer, mark }))
  }

  /** The sample with the customer asked again at `customer-again` and the owner at `owner-signs`, both where the first place prints. */
  const THREE = placed(placed(SAMPLE, 'customer-again', 'customer', IN_CLOSING), 'owner-signs', 'owner', IN_CLOSING)

  /** The sample with the customer's place out of the closing section, at the summary's start, where it prints whatever the data. */
  const FREE = valid(moveComponent(SAMPLE, PLACE, AT_START))

  const CUSTOMER: readonly Reach[] = [{ reaches: 'signers', role: 'customer' }]

  // A place names the role a host maps to a person (0071): another role is
  // a signature asked of someone else, at the place the first was asked,
  // though both are asked where they were.
  test('names a place that asks another role, both roles asked as before', () => {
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
      { reaches: 'signers', role: 'customer' },
      { reaches: 'signers', role: 'owner' },
    ])
  })

  // A place put in for a role no place asked is a signature asked of a
  // person nobody was asking, and a role's last place taken away a person
  // the document then goes without.
  test('names a role no place asked, put in with its place, and one whose last place is taken away', () => {
    expect(reachChanges(SAMPLE, placed(SAMPLE, 'witness-signs', 'witness', IN_CLOSING))).toEqual<Reach[]>([{ reaches: 'signers', role: 'witness' }])
    expect(reachChanges(SAMPLE, valid(removeComponent(SAMPLE, PLACE)))).toEqual(CUSTOMER)
    expect(reachChanges(THREE, valid(removeComponent(THREE, 'owner-signs')))).toEqual<Reach[]>([{ reaches: 'signers', role: 'owner' }])
  })

  // A place that does not print asks nobody: a condition put on the
  // customer's only place, or the place moved into a section that prints
  // on one -- one the report holds, or one a step put in before -- is the
  // customer asked otherwise, with their role as it was.
  test('names the customer for a condition put on their only place, or their place moved under one', () => {
    expect(reachChanges(FREE, valid(updateComponent(FREE, PLACE, 'signingPlace', { visibleWhen: { cel: 'params.draft == false' } })))).toEqual(CUSTOMER)
    expect(reachChanges(FREE, valid(moveComponent(FREE, PLACE, IN_CLOSING)))).toEqual(CUSTOMER)
    const section = valid(
      insertComponent(
        FREE,
        { region: 'summary', index: FREE.regions.summary.length },
        { id: 'later', kind: 'section', visibleWhen: { cel: 'params.draft == false' }, components: [] },
      ),
    )
    expect(reachChanges(FREE, section)).toEqual([])
    expect(reachChanges(FREE, valid(moveComponent(section, PLACE, { region: 'summary', parent: 'later', index: 0 })))).toEqual(CUSTOMER)
  })

  // A place where the customer dates is no signature: the place marked to
  // date, or their last place to sign taken away while one to date stays,
  // asks the customer to sign nowhere.
  test('names the customer for their place marked to date, or their last place to sign taken away while one to date stays', () => {
    expect(reachChanges(SAMPLE, valid(updateComponent(SAMPLE, PLACE, 'signingPlace', { mark: 'date' })))).toEqual(CUSTOMER)
    const dated = placed(SAMPLE, 'customer-dates', 'customer', IN_CLOSING, 'date')
    expect(reachChanges(dated, valid(removeComponent(dated, PLACE)))).toEqual(CUSTOMER)
  })

  // Asked as they were -- a place to date put in beside a signature that
  // prints whatever the data, a second such place for a role already
  // asked, a copy of a place, one of two places taken away -- the people a
  // report asks are the same: named, no change could add a date line.
  test('names nothing for a place that leaves each role asked, and asked to sign, as it was', () => {
    const edits: readonly (readonly [string, ReportDefinition, ReportDefinition])[] = [
      ['a date beside the signature', FREE, placed(FREE, 'customer-dates', 'customer', AT_START, 'date')],
      ['a second signature', FREE, placed(FREE, 'customer-again', 'customer', AT_START)],
      ['a copy', SAMPLE, valid(duplicateComponent(SAMPLE, PLACE))],
      ['one of two taken away', THREE, valid(removeComponent(THREE, PLACE))],
    ]
    for (const [name, before, after] of edits) expect(reachChanges(before, after), name).toEqual([])
  })

  // Only who is asked, to sign or to date, and on what condition, is
  // compared: which of a role's places is which is not, so a role's two
  // places that exchange their marks are named nothing (0095's costs).
  test("names nothing for which of a role's places is which", () => {
    const dated = placed(SAMPLE, 'customer-dates', 'customer', IN_CLOSING, 'date')
    const exchanged = valid(
      updateComponent(valid(updateComponent(dated, PLACE, 'signingPlace', { mark: 'date' })), 'customer-dates', 'signingPlace', { mark: 'signature' }),
    )
    expect(reachChanges(dated, exchanged)).toEqual([])
  })

  // A place's box, its caption and its style are what it looks like; its
  // mark and its condition are whether it asks its role to sign, and when.
  test.each(Object.entries(PLACE_CHANGES))(
    'names the customer for its %s changed only where it changes when they are asked, or asked to sign',
    (_member, { patch, asks }) => {
      expect(reachChanges(SAMPLE, valid(updateComponent(SAMPLE, PLACE, 'signingPlace', patch)))).toEqual(asks ? CUSTOMER : [])
    },
  )

  // Where it stands, within the section that prints it, says nothing of
  // whom it asks; out of that section, it prints where it did not.
  test('names the customer for the place moved out of the section that prints it, and nothing for it moved within', () => {
    const places = validLocations(SAMPLE, PLACE)
    expect(new Set(places.map(printsUnder))).toEqual(new Set(['closing', 'always']))
    for (const place of places) {
      expect(reachChanges(SAMPLE, valid(moveComponent(SAMPLE, PLACE, place))), JSON.stringify(place)).toEqual(printsUnder(place) === 'closing' ? [] : CUSTOMER)
    }
  })
})
