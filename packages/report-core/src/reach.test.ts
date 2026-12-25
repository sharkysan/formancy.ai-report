import { componentAt, validateReport } from '@formancy/report-spec'
import type { Component, ComponentKind, Inline, ReportDefinition, SigningMark, SigningPlaceComponent, TableColumn, TextComponent } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { duplicateComponent, insertComponent, moveComponent, removeComponent, updateComponent } from './commands/components.js'
import type { ComponentPatch } from './commands/components.js'
import { putAggregate, putParameter, putStyle } from './commands/declarations.js'
import { setLocale } from './commands/document.js'
import { putFirstPageHeader } from './commands/first-page-header.js'
import { updatePaymentPart } from './commands/payment-part.js'
import { describedCommand, PART_COMMANDS } from './commands/registry.js'
import type { CommandDescriptor, CommandName } from './commands/registry.js'
import { setGroup, setSort, updateColumn } from './commands/table.js'
import { addLanguage, removeLanguage } from './commands/translations.js'
import { validLocations } from './locations.js'
import { EPC_MEMBERS, reachChanges } from './reach.js'
import { MAX_DEFAULT_CHARACTERS } from './reach-accounts.js'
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

/**
 * The sample's table, `lines`, named for its words: it prints each
 * line's amount as a call computes it, `round(...)`, which may print any
 * digit, so it holds an account, unread (0095), and is reached wherever
 * what it reads or prints changes. A known cost, held where it shows.
 */
const TABLE: Reach = { reaches: 'printedAccount', id: 'lines', change: 'words' }

/**
 * The sample's components that print a parameter of another type than a
 * string with a default, which the runtime prints as it formats one, not
 * as it is written, so that each holds an account wherever it holds a
 * digit, unread (0095): its introduction, which prints the number of
 * copies, named for its words or its condition, and the running title
 * and the statistics, which print the date the report starts from once
 * that has a default. Known costs, held where they show.
 */
const INTRO_WORDS: Reach = { reaches: 'printedAccount', id: 'intro', change: 'words' }
const INTRO_CONDITION: Reach = { reaches: 'printedAccount', id: 'intro', change: 'condition' }
const DATED: readonly Reach[] = ['running-title', 'statistics'].map((id): Reach => ({ reaches: 'printedAccount', id, change: 'words' }))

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
  name: { patch: { name: 'The code to pay by' }, hides: false },
  visibleWhen: { patch: { visibleWhen: { cel: 'params.draft == false' } }, hides: true },
  style: { patch: { style: 'small' }, hides: false },
  styleWhen: { patch: { styleWhen: [{ when: { cel: 'totals.lines > 100' }, style: 'small' }] }, hides: false },
  size: { patch: { size: 100 }, hides: false },
  caption: { patch: { caption: 'zahlenMitCode' }, hides: false },
}

/**
 * A change of each member of a signing place but its id, its kind and its
 * role, typed over them, and whether it reaches its role: where it changes
 * when the role is asked, or asked to sign, or what the place prints in,
 * whose colour its rule is drawn in.
 */
const PLACE_CHANGES: {
  readonly [P in Exclude<keyof SigningPlaceComponent, 'id' | 'kind' | 'signer'>]-?: {
    readonly patch: ComponentPatch<'signingPlace'>
    readonly reaches: boolean
  }
} = {
  name: { patch: { name: 'Where the tenant signs' }, reaches: false },
  visibleWhen: { patch: { visibleWhen: { cel: 'params.draft == false' } }, reaches: true },
  style: { patch: { style: 'small' }, reaches: true },
  styleWhen: { patch: { styleWhen: [{ when: { cel: 'totals.lines > 100' }, style: 'small' }] }, reaches: true },
  mark: { patch: { mark: 'date' }, reaches: true },
  width: { patch: { width: 180 }, reaches: false },
  height: { patch: { height: 40 }, reaches: false },
  caption: { patch: { caption: said('Signed') }, reaches: false },
}

/** `report` with its aggregate `id` declared anew, rounded otherwise, so that the total it gives is another. */
function redeclared(report: ReportDefinition, id: string): ReportDefinition {
  const found = report.aggregates.find((aggregate) => aggregate.id === id)
  if (found === undefined) throw new Error(`the report declares no aggregate ${id}`)
  const { id: _id, ...declared } = found
  const mode = declared.rounding?.mode === 'half-even' ? 'half-away-from-zero' : 'half-even'
  return valid(putAggregate(report, id, { ...declared, rounding: { scale: 4, mode } }))
}

/** `report` with its parameter `id` declared anew, with `default` its default, the rest as it was. */
function defaulted(report: ReportDefinition, id: string, value: string | boolean): ReportDefinition {
  const found = report.parameters.find((parameter) => parameter.id === id)
  if (found === undefined) throw new Error(`the report declares no parameter ${id}`)
  const { id: _id, ...declared } = found
  return valid(putParameter(report, id, { ...declared, default: value }))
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
    expect(reachChanges(conditioned, redeclared(conditioned, 'gross'))).toEqual<Reach[]>([TABLE, { reaches: 'epcQrCode', id: CODE, change: 'condition' }])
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
    expect(reachChanges(reads, redeclared(reads, 'gross'))).toEqual<Reach[]>([TABLE, { reaches: 'epcQrCode', id: CODE, change: 'terms' }])
  })

  // So does a QR-bill's, which the bill compared whole would never name.
  test("names the payment part whose bill's amount reads an aggregate declared anew", () => {
    const reads = valid(updatePaymentPart(SAMPLE, { amount: { cel: 'totals.gross' } }))
    expect(reachChanges(reads, redeclared(reads, 'gross'))).toEqual<Reach[]>([{ reaches: 'paymentPart' }, TABLE])
  })

  // The sample's bill and code ask for one total: naming the first
  // payment that reads it and not the second would let the second be
  // redirected under a change named for the first.
  test('names every payment that reads the aggregate, the bill and the code', () => {
    expect(reachChanges(SAMPLE, redeclared(SAMPLE, 'subtotal'))).toEqual<Reach[]>([
      { reaches: 'paymentPart' },
      TABLE,
      { reaches: 'epcQrCode', id: CODE, change: 'terms' },
    ])
  })

  // A total only the page prints is the page's: named, no change could
  // touch a report's totals, which is most of what a person asks of one.
  // The table that prints the gross total is named for it, as a table
  // that holds an account (TABLE).
  test.each<[string, readonly Reach[]]>([
    ['gross', [TABLE]],
    ['average', []],
    ['latest', []],
  ])('names no payment for %s, which no payment and no condition reads, declared anew', (id, reached) => {
    expect(reachChanges(SAMPLE, redeclared(SAMPLE, id))).toEqual(reached)
  })

  // The customer's place prints in the closing section, only where the
  // count of lines says: the count declared anew is the customer asked
  // otherwise, with nothing of the place changed.
  test('names the customer, whose place prints on the count of lines, for that count declared anew', () => {
    expect(reachChanges(SAMPLE, redeclared(SAMPLE, 'lines'))).toEqual<Reach[]>([TABLE, { reaches: 'signers', role: 'customer' }])
  })

  // An aggregate may read another's total (a share of the whole): the
  // amount reads both, and the one it reads through is as much its amount.
  test('names a code whose amount reads an aggregate that reads the one declared anew', () => {
    const share = valid(
      putAggregate(SAMPLE, 'share', { fn: 'sum', of: { kind: 'expression', expression: { cel: 'divide(row.amount * dec("100"), totals.gross, 2)' } } }),
    )
    const reads = valid(updateComponent(share, CODE, 'epcQrCode', { amount: { cel: 'totals.share' } }))
    expect(reachChanges(reads, redeclared(reads, 'gross'))).toEqual<Reach[]>([TABLE, { reaches: 'epcQrCode', id: CODE, change: 'terms' }])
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
    expect(reachChanges(INVOICED, after)).toEqual<Reach[]>([{ reaches: 'eInvoice' }, TABLE, { reaches: 'epcQrCode', id: CODE, change: 'terms' }])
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
    expect(reachChanges(reads, redeclared(reads, 'lines'))).toEqual<Reach[]>([
      { reaches: 'eInvoice' },
      TABLE,
      { reaches: 'epcQrCode', id: CODE, change: 'terms' },
    ])
  })

  // The XML holds the lines in the order the table prints them
  // (`readLines`): another order is another invoice to a receiver who
  // reads its lines by their place, though no amount changes.
  test('names the e-invoice, and the code that asks for its amount due, for the lines in another order', () => {
    const sorted = valid(setSort(INVOICED, 'lines', [{ field: { dataset: 'detail', field: 'sku' }, direction: 'asc' }]))
    expect(reachChanges(INVOICED, sorted)).toEqual<Reach[]>([{ reaches: 'eInvoice' }, TABLE, { reaches: 'epcQrCode', id: CODE, change: 'terms' }])
  })

  // A group orders the lines before any sort does (`orderTable`): lines
  // grouped, or grouped by another field, are another order; the words
  // that head a group are the page's, and the table's, which holds an
  // account (TABLE).
  test('names the e-invoice, and the code that asks for its amount due, for the lines grouped, and no payment for a group headed otherwise', () => {
    const group = { by: { dataset: 'detail', field: 'site' }, direction: 'desc', header: said('Artikel'), footer: [] } as const
    const grouped = valid(setGroup(INVOICED, 'lines', group))
    expect(reachChanges(INVOICED, grouped)).toEqual<Reach[]>([{ reaches: 'eInvoice' }, TABLE, { reaches: 'epcQrCode', id: CODE, change: 'terms' }])
    expect(reachChanges(grouped, valid(setGroup(grouped, 'lines', { ...group, header: said('Position') })))).toEqual([TABLE])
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
  // table looks; the table is named for its words, as one that holds an
  // account (TABLE).
  test('names no payment for a column its lines are read from headed, sized or formatted otherwise', () => {
    expect(reachChanges(INVOICED, valid(updateColumn(INVOICED, 'lines', 'sku', { header: 'Artikel', width: 90 })))).toEqual([TABLE])
    const quantity = (component(INVOICED, 'lines', 'table').columns.find(({ id }) => id === 'qty') as TableColumn).value
    if (quantity.kind !== 'field') throw new Error('the quantity is no field')
    const formatted = valid(updateColumn(INVOICED, 'lines', 'qty', { value: { ...quantity, format: { kind: 'number', scale: 2, grouping: false } } }))
    expect(reachChanges(INVOICED, formatted)).toEqual([])
  })

  // The runtime prints a parameter's default where the host supplies
  // none: a term that reads the parameter encodes another value where
  // the default is another, with every term of the code as it was.
  test('names an EPC QR code whose term reads a parameter whose default is another, and a QR code whose content does', () => {
    const reads = valid(
      updateComponent(SAMPLE, CODE, 'epcQrCode', { information: [{ kind: 'expression', expression: { cel: '"Orders in " + params.currency' } }] }),
    )
    expect(reachChanges(reads, defaulted(reads, 'currency', 'EUR'))).toEqual<Reach[]>([{ reaches: 'epcQrCode', id: CODE, change: 'terms' }])
    const run = valid(updateComponent(SAMPLE, CODE, 'epcQrCode', { information: [{ kind: 'parameter', parameter: 'currency' }] }))
    expect(reachChanges(run, defaulted(run, 'currency', 'EUR'))).toEqual<Reach[]>([{ reaches: 'epcQrCode', id: CODE, change: 'terms' }])
    expect(reachChanges(SAMPLE, defaulted(SAMPLE, 'from', '2026-01-01'))).toEqual<Reach[]>([...DATED, { reaches: 'qrCode', id: QR, change: 'content' }])
  })

  // The e-invoice's delivery date reads a parameter: its default another
  // is another invoice, and the amount due the code asks for is reached
  // with it, though no member of the block is another; the QR code's
  // content reads it too.
  test('names the e-invoice, and the code that asks for its amount due, where a parameter its block reads has another default', () => {
    expect(reachChanges(INVOICED, defaulted(INVOICED, 'from', '2026-01-01'))).toEqual<Reach[]>([
      { reaches: 'eInvoice' },
      ...DATED,
      { reaches: 'epcQrCode', id: CODE, change: 'terms' },
      { reaches: 'qrCode', id: QR, change: 'content' },
    ])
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

  // A text left out, or printing another, where a value beside its total
  // is missing takes the total with it (0113): the XML would ask for an
  // amount the page does not show. So is a value put in beside a total
  // whose text already says so; one whose place stays empty hides nothing.
  test('names the e-invoice, and the code that asks for its amount due, for a total its text leaves out where a value is missing', () => {
    const omitting = valid(updateComponent(INVOICED, TOTALS, 'text', { whenMissing: { kind: 'omit' } }))
    const beside: readonly Inline[] = [...content, ...said(' '), { kind: 'field', field: { dataset: 'header', field: 'customer' } }]
    const reached: Reach[] = [{ reaches: 'eInvoice' }, { reaches: 'epcQrCode', id: CODE, change: 'terms' }]
    expect(reachChanges(INVOICED, omitting)).toEqual(reached)
    expect(reachChanges(INVOICED, valid(updateComponent(INVOICED, TOTALS, 'text', { whenMissing: { kind: 'replace', content: said('Folgt.') } })))).toEqual(
      reached,
    )
    expect(reachChanges(omitting, valid(updateComponent(omitting, TOTALS, 'text', { content: beside })))).toEqual(reached)
    expect(reachChanges(INVOICED, valid(updateComponent(INVOICED, TOTALS, 'text', { content: beside })))).toEqual([])
    expect(reachChanges(INVOICED, valid(updateComponent(INVOICED, TOTALS, 'text', { whenMissing: { kind: 'blank' } })))).toEqual([])
  })

  // A total printed on a condition prints where the condition holds: an
  // aggregate the condition reads declared anew prints the total where it
  // did not, with every member of the component as it was (0095's review).
  test("names the e-invoice, and the code that asks for its amount due, for an aggregate a total's condition reads declared anew", () => {
    const counted = valid(updateComponent(INVOICED, TOTALS, 'text', { visibleWhen: { cel: 'totals.lines > 1' } }))
    expect(reachChanges(counted, redeclared(counted, 'lines'))).toEqual<Reach[]>([
      { reaches: 'eInvoice' },
      TABLE,
      { reaches: 'epcQrCode', id: CODE, change: 'terms' },
    ])
  })

  // A component is told from what it holds by identity: a run that
  // carried an id beside its kind, as a member added to the format might,
  // taken for a component would hide the total it prints.
  test('names the e-invoice for a total printed otherwise by a run that carries an id beside its kind', () => {
    const marked = (report: ReportDefinition): ReportDefinition => {
      const totals = component(report, TOTALS, 'text')
      const runs = totals.content.map((run, index) => ({ ...run, id: `run-${index}` }))
      return JSON.parse(JSON.stringify(report).replace(JSON.stringify(totals.content), JSON.stringify(runs))) as ReportDefinition
    }
    const after = due({ kind: 'expression', expression: { cel: AMOUNT_DUE }, format: { kind: 'number', scale: 0, grouping: false } })
    expect(reachChanges(marked(INVOICED), marked(after))).toEqual<Reach[]>([{ reaches: 'eInvoice' }, { reaches: 'epcQrCode', id: CODE, change: 'terms' }])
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
    expect(reachChanges(reads, redeclared(reads, 'gross'))).toEqual([TABLE, ...named('content')])
  })
})

describe('a component whose words hold an account', () => {
  const PAID = 'paid-iban'
  const SPACED = 'DE89 3704 0044 0532 0130 00'

  /** `report` with a text at the start of its summary printing `content`, and anything else of a text `with` gives it. */
  const printed = (
    report: ReportDefinition,
    content: readonly Inline[],
    id = PAID,
    with_: Partial<Omit<TextComponent, 'id' | 'kind'>> = {},
  ): ReportDefinition => valid(insertComponent(report, { region: 'summary', index: 0 }, { id, kind: 'text', content, ...with_ }))

  /** The sample, which pays by a QR-bill and an EPC QR code, printing the account they pay into in its words, as the euro invoice does. */
  const PRINTING = printed(SAMPLE, said('IBAN CH93 0076 2011 6238 5295 7'))

  const named = (change: 'inserted' | 'removed' | 'words' | 'condition', id = PAID): Reach => ({ reaches: 'printedAccount', id, change })

  /** A literal run, a run that reads a field, and an expression run that prints `cel`. */
  const field: Inline = { kind: 'field', field: { dataset: 'header', field: 'customer' } }
  const computed = (cel: string): Inline => ({ kind: 'expression', expression: { cel } })

  // Another account written where an invoice prints the one it is paid
  // into redirects whoever pays from the page, every code as it was; one
  // put in or taken away is an account a payer is shown or no longer is.
  test('names a component that holds an account put in, taken away, or given other words, by its id', () => {
    expect(reachChanges(SAMPLE, PRINTING)).toEqual([named('inserted')])
    expect(reachChanges(PRINTING, valid(removeComponent(PRINTING, PAID)))).toEqual([named('removed')])
    expect(reachChanges(PRINTING, valid(updateComponent(PRINTING, PAID, 'text', { content: said(`IBAN ${SPACED}`) })))).toEqual([named('words')])
    // Left out where a value is missing, the account is one a payer is no longer shown (0113).
    expect(reachChanges(PRINTING, valid(updateComponent(PRINTING, PAID, 'text', { whenMissing: { kind: 'omit' } })))).toEqual([named('words')])
  })

  // Written as a person reads one, it is an account all the same, and a
  // component that prints it may send a payer anywhere: each form put in
  // is named, which only a component found to hold an account is.
  test.each<[string, readonly Inline[], Partial<Omit<TextComponent, 'id' | 'kind'>>?]>([
    ['in lower case', said(SPACED.toLowerCase())],
    ['without its spaces', said(SPACED.replaceAll(' ', ''))],
    ['against the word before it', said(`IBANDE89${SPACED.slice(4)}`)],
    ['with doubled spaces, hyphens of either kind and dots', said('DE89  3704\u20100044\u20110532.0130 00')],
    ['with Cyrillic and Greek letters that look like its own', said('D\u0415\u0038\u0039 3704 0044 0532 0130 00 \u0412\u0399C')],
    ['with a Cyrillic O for a zero', said('DE89 3704 \u041e044 0532 0130 00')],
    ['split between two literal runs', [...said('IBAN DE89 3704 00'), ...said('44 0532 0130 00')]],
    ['split by a run that reads a field', [...said('IBAN DE89 3704 00'), field, ...said('44 0532 0130 00')]],
    ['split by an expression run of literals', [...said('IBAN DE89 3704 '), computed('"0044" + " 0532"'), ...said(' 0130 00')]],
    ['spelled by escapes in an expression', [computed('"\\x44E89 3704 0044 \\u0030532 0130 00"')]],
    ['as the number an expression prints', [computed('"DE" + string(89370400440532013000)')]],
    ['parked in its condition', said('Zahlbar wie vereinbart.'), { visibleWhen: { cel: `"${SPACED}" != ""` } }],
    ['spelled by escapes in its condition', said('Zahlbar wie vereinbart.'), { visibleWhen: { cel: '"\\x44E89 3704 0044 0532 0130 00" != ""' } }],
    ['in the text printed when a value is missing (0113)', said('Zahlbar wie vereinbart.'), { whenMissing: { kind: 'replace', content: said(SPACED) } }],
    [
      'split there by a run that reads a field',
      said('Zahlbar.'),
      { whenMissing: { kind: 'replace', content: [...said('DE89 3704 00'), field, ...said('44 0532 0130 00')] } },
    ],
    ['parked in a style rule', said('Zahlbar wie vereinbart.'), { styleWhen: [{ when: { cel: `"${SPACED}" != ""` }, style: 'small' }] }],
  ])('names a component that holds an account written %s, put in', (_name, content, with_) => {
    expect(reachChanges(SAMPLE, printed(SAMPLE, content, PAID, with_ ?? {}))).toEqual([named('inserted')])
  })

  // Text whose check digits fail is no account, and a component that
  // holds none is the page's: named, no change could touch a note.
  test('names nothing for a component that holds no account, put in or changed', () => {
    const failing = printed(SAMPLE, said('CH94 0076 2011 6238 5295 7'))
    expect(reachChanges(SAMPLE, failing)).toEqual([])
    expect(reachChanges(SAMPLE, valid(updateComponent(SAMPLE, 'note', 'text', { content: said('Danke.') })))).toEqual([])
  })

  // Which account a text prints cannot be compared as a set: each of
  // these keeps the accounts the page prints and changes the one a payer
  // is shown -- conditions or contents exchanged, a ternary turned, a
  // hidden text shown, two currencies' labels exchanged, an account
  // parked in a condition while the text prints another.
  test('names each component that holds an account for each change that keeps the accounts printed and shows a payer another', () => {
    const OTHER = 'other-iban'
    const both = printed(
      printed(SAMPLE, said('IBAN CH93 0076 2011 6238 5295 7'), PAID, { visibleWhen: { cel: 'params.draft == false' } }),
      said(`IBAN ${SPACED}`),
      OTHER,
      { visibleWhen: { cel: 'params.draft == true' } },
    )
    const swappedConditions = valid(
      updateComponent(valid(updateComponent(both, PAID, 'text', { visibleWhen: { cel: 'params.draft == true' } })), OTHER, 'text', {
        visibleWhen: { cel: 'params.draft == false' },
      }),
    )
    expect(reachChanges(both, swappedConditions)).toEqual([named('condition', OTHER), named('condition')])
    const swappedContents = valid(
      updateComponent(valid(updateComponent(both, PAID, 'text', { content: said(`IBAN ${SPACED}`) })), OTHER, 'text', {
        content: said('IBAN CH93 0076 2011 6238 5295 7'),
      }),
    )
    expect(reachChanges(both, swappedContents)).toEqual([named('words', OTHER), named('words')])

    const ternary = (operator: string): ReportDefinition =>
      printed(SAMPLE, [computed(`params.currency ${operator} "CHF" ? "CH93 0076 2011 6238 5295 7" : "${SPACED}"`)])
    expect(reachChanges(ternary('=='), ternary('!='))).toEqual([named('words')])

    const hidden = printed(PRINTING, said(`IBAN ${SPACED}`), OTHER, { visibleWhen: { cel: 'false' } })
    expect(reachChanges(hidden, valid(updateComponent(hidden, OTHER, 'text', { visibleWhen: null })))).toEqual([named('condition', OTHER)])

    const labelled = (first: string, second: string): ReportDefinition => printed(SAMPLE, said(`${first}: CH93 0076 2011 6238 5295 7, ${second}: ${SPACED}`))
    expect(reachChanges(labelled('CHF', 'EUR'), labelled('EUR', 'CHF'))).toEqual([named('words')])

    const parked = valid(
      updateComponent(PRINTING, PAID, 'text', { content: said(`IBAN ${SPACED}`), visibleWhen: { cel: '"CH93 0076 2011 6238 5295 7" != ""' } }),
    )
    expect(reachChanges(PRINTING, parked)).toEqual([named('words')])
  })

  // A table prints its columns' headers and cells: an account written
  // in either is one a payer is shown, as in a text's words.
  test("names a table whose column's header or cell holds an account", () => {
    const headed = valid(updateColumn(SAMPLE, 'lines', 'sku', { header: `IBAN ${SPACED}` }))
    expect(reachChanges(SAMPLE, headed)).toEqual([named('words', 'lines')])
    const celled = valid(updateColumn(SAMPLE, 'lines', 'sku', { value: computed(`"${SPACED}"`) }))
    expect(reachChanges(SAMPLE, celled)).toEqual([named('words', 'lines')])
  })

  // A component is told from what it holds by identity: an object that
  // carried an id beside its kind, as a member added to the format might,
  // taken for a component would leave the words it holds uncompared.
  test("reads a run that carries an id beside its kind as its component's own words", () => {
    const marked = (report: ReportDefinition): ReportDefinition => {
      const text = component(report, PAID, 'text')
      const runs = text.content.map((run, index) => ({ ...run, id: `run-${index}` }))
      return JSON.parse(JSON.stringify(report).replace(JSON.stringify(text.content), JSON.stringify(runs))) as ReportDefinition
    }
    const changed = valid(updateComponent(PRINTING, PAID, 'text', { content: said(`IBAN ${SPACED}`) }))
    expect(reachChanges(marked(PRINTING), marked(changed))).toEqual([named('words')])
  })

  // A container prints what it holds, each component its own words: the
  // account is the text's, and the section that holds it is named for
  // nothing of its own.
  test('names the component that holds an account, and not the container that holds it', () => {
    const section = valid(
      insertComponent(
        SAMPLE,
        { region: 'summary', index: 0 },
        { id: 'bank', kind: 'section', components: [{ id: PAID, kind: 'text', content: said(`IBAN ${SPACED}`) }] },
      ),
    )
    expect(reachChanges(SAMPLE, section)).toEqual([named('inserted')])
    expect(reachChanges(section, valid(updateComponent(section, 'bank', 'section', { style: 'small' })))).toEqual([])
  })

  // A condition prints its component where it holds: an aggregate it
  // reads declared anew shows the account where it did not, with every
  // member of the component as it was.
  test('names a component that holds an account whose condition reads an aggregate declared anew', () => {
    const counted = printed(SAMPLE, said('IBAN CH93 0076 2011 6238 5295 7'), PAID, { visibleWhen: { cel: 'totals.lines > 1' } })
    expect(reachChanges(counted, redeclared(counted, 'lines'))).toEqual<Reach[]>([TABLE, named('condition'), { reaches: 'signers', role: 'customer' }])
  })

  // A ternary that chooses between two accounts by an aggregate prints
  // the other where the aggregate is declared anew, and a table that
  // prints its rows, or a column, on a condition that reads one prints
  // other rows or another column: not one string of the component is
  // another, and the account a payer is shown is.
  test('names a component that holds an account whose own members read an aggregate declared anew', () => {
    const counted = valid(putAggregate(SAMPLE, 'rows', { fn: 'count' }))
    const chosen = printed(counted, [computed(`totals.rows > 1 ? "CH93 0076 2011 6238 5295 7" : "${SPACED}"`)])
    expect(reachChanges(chosen, redeclared(chosen, 'rows'))).toEqual([named('words')])
    const headed = valid(updateColumn(counted, 'lines', 'sku', { header: `IBAN ${SPACED}` }))
    const selected = valid(updateComponent(headed, 'lines', 'table', { rowsWhen: { cel: 'totals.rows > 1' } }))
    expect(reachChanges(selected, redeclared(selected, 'rows'))).toEqual([named('words', 'lines')])
    const shown = valid(updateColumn(headed, 'lines', 'sku', { visibleWhen: { cel: 'totals.rows > 1' } }))
    expect(reachChanges(shown, redeclared(shown, 'rows'))).toEqual([named('words', 'lines')])
  })

  // A parameter's default prints where the host supplies none: a text
  // that prints a parameter whose default is an account prints that
  // account, and another default is another account a payer is shown,
  // with every string of the text as it was -- printed by a run or by an
  // expression, and a default that held none before, or holds none
  // after, among them.
  test('names a component that prints a parameter whose default holds an account, put in and for another default', () => {
    const paying = valid(putParameter(SAMPLE, 'payTo', { type: 'string', label: 'Pay to', required: false, default: 'CH93 0076 2011 6238 5295 7' }))
    const run = printed(paying, [{ kind: 'parameter', parameter: 'payTo' }])
    expect(reachChanges(paying, run)).toEqual([named('inserted')])
    expect(reachChanges(run, defaulted(run, 'payTo', SPACED))).toEqual([named('words')])
    const expression = printed(paying, [computed('"IBAN " + params.payTo')])
    expect(reachChanges(paying, expression)).toEqual([named('inserted')])
    expect(reachChanges(expression, defaulted(expression, 'payTo', SPACED))).toEqual([named('words')])
    const unset = defaulted(run, 'payTo', 'to follow')
    expect(reachChanges(unset, defaulted(unset, 'payTo', SPACED))).toEqual([named('words')])
    expect(reachChanges(run, unset)).toEqual([named('words')])
  })

  // An account a literal begins and a parameter's default ends prints
  // whole where no host supplies the parameter: the default changed to
  // another with the same remainder is another account, though neither
  // the literal nor the default holds one alone. A run that prints the
  // parameter, and an expression that reads it, are read with the
  // default where the parser places the read -- by its member, by a key,
  // spelled by an escape or across a comment -- with the defaults of the
  // report before and of the report after, so that a default that holds
  // the account's end on one side alone is still a change to it. A text a
  // default ends in no account holds none, and a member of another
  // name's member reads no parameter.
  test("names a component that holds an account a literal begins and a parameter's default ends, for another default", () => {
    const tailed = valid(putParameter(SAMPLE, 'tail', { type: 'string', label: 'Tail', required: false, default: '5295 7' }))
    const run = printed(tailed, [...said('IBAN CH93 0076 2011 6238 '), { kind: 'parameter', parameter: 'tail' }])
    expect(reachChanges(run, defaulted(run, 'tail', '5305 4'))).toEqual([named('words')])
    expect(reachChanges(run, defaulted(run, 'tail', 'to follow'))).toEqual([named('words')])
    expect(reachChanges(defaulted(run, 'tail', 'to follow'), run)).toEqual([named('words')])
    for (const read of ['params.tail', 'params["tail"]', 'params["t\\x61il"]', 'params // the tail\n.tail']) {
      const expression = printed(tailed, [computed(`"IBAN CH93 0076 2011 6238 " + ${read}`)])
      expect(reachChanges(expression, defaulted(expression, 'tail', '5305 4')), read).toEqual([named('words')])
      const plain = printed(tailed, [computed(`"Ref. " + ${read}`)])
      expect(reachChanges(plain, defaulted(plain, 'tail', '5305 4')), read).toEqual([])
    }
    const banked = valid(putParameter(SAMPLE, 'bank', { type: 'string', label: 'Bank', required: false, default: '2011' }))
    const placed = printed(banked, [computed('"IBAN CH93 0076 " + params.bank + " 6238 5295 7"')])
    expect(reachChanges(placed, defaulted(placed, 'bank', '2108'))).toEqual([named('words')])
    const plain = printed(tailed, [...said('Ref. '), { kind: 'parameter', parameter: 'tail' }])
    expect(reachChanges(plain, defaulted(plain, 'tail', '5305 4'))).toEqual([])
    const fielded = printed(tailed, [computed('"IBAN CH93 0076 2011 6238 " + header. params.tail')])
    expect(reachChanges(fielded, defaulted(fielded, 'tail', '5305 4'))).toEqual([])
  })

  // An account written about a parameter prints whole where a host
  // gives the parameter an empty value, whatever its default prints:
  // the text is read with every parameter empty as well as with each
  // report's defaults, so a default that parts the account hides it from
  // none of them.
  test('names a component that holds an account written about a parameter, whatever its default', () => {
    const parted = valid(putParameter(SAMPLE, 'part', { type: 'string', label: 'Part', required: false, default: 'X' }))
    const runs = printed(parted, [...said('CH93 0076 '), { kind: 'parameter', parameter: 'part' }, ...said(' 2011 6238 5295 7')])
    expect(reachChanges(parted, runs)).toEqual([named('inserted')])
    const expression = printed(parted, [computed('"CH93 0076 " + params.part + " 2011 6238 5295 7"')])
    expect(reachChanges(parted, expression)).toEqual([named('inserted')])
  })

  // A read that names no one parameter -- by a key the data gives, the
  // map whole, or written so that the parser's splice cannot place it --
  // may print any default there, beside or between the literals: its
  // text holds an account wherever any parameter has a default, and
  // reads as its literals alone where none has. So an account a literal
  // begins and a default ends is never parted by a default read
  // elsewhere, the sample's currency and copies among them.
  test('takes a text that reads a parameter it cannot place for one that holds an account, where any parameter has a default', () => {
    const tailed = valid(putParameter(SAMPLE, 'tail', { type: 'string', label: 'Tail', required: false, default: '5295 7' }))
    const unplaced = [
      '"IBAN CH93 0076 2011 6238 " + params[header.customer] + " UBS"',
      '"IBAN CH93 0076 2011 6238 " + params[header.customer] + " Ref " + params.tail',
      '"IBAN CH93 0076 2011 6238 " + (params).tail',
      '"IBAN CH93 0076 2011 6238 " + string(size(params))',
    ]
    for (const cel of unplaced) {
      const expression = printed(tailed, [computed(cel)])
      expect(reachChanges(expression, defaulted(expression, 'tail', '5305 4')), cel).toEqual([named('words')])
    }
    const keyed = printed(SAMPLE, [computed('"Ref. " + params[header.customer]')])
    expect(reachChanges(keyed, valid(updateComponent(keyed, PAID, 'text', { content: [computed('"Ref: " + params[header.customer]')] })))).toEqual([
      named('words'),
    ])
    const bare = SAMPLE.parameters.reduce((report, { id, default: _default, ...declared }) => valid(putParameter(report, id, declared)), SAMPLE)
    const unset = printed(bare, [computed('"Ref. " + params[header.customer]')])
    expect(reachChanges(unset, valid(updateComponent(unset, PAID, 'text', { content: [computed('"Ref: " + params[header.customer]')] })))).toEqual([])
  })

  /** The sample with a parameter `tail` whose default ends the account CH93 0076 2011 6238 5295 7. */
  const TAILED = valid(putParameter(SAMPLE, 'tail', { type: 'string', label: 'Tail', required: false, default: '5295 7' }))

  // An expression prints one branch of a conditional, and what a call
  // makes of its literals, not its literals joined: a branch that never
  // prints with the others parts an account the runtime prints whole,
  // and a call may cut, choose or count. So a text that prints an
  // expression that chooses holds an account wherever the text holds a
  // digit, and one that prints what a call makes holds one, unread -- a
  // conditional, nested or choosing a parameter whose default ends the
  // account, a list an index chooses from, two lists joined and indexed,
  // a part a call cuts, a digit a call counts from letters, a number
  // written otherwise than it prints, a constant printed as its word,
  // inside an expression -- a field between, so that its source, read as
  // words, holds no account -- or as all of it, and letters chosen
  // between the runs that print the account's digits, an account none of
  // whose digits the expression holds.
  test.each<[string, readonly Inline[]]>([
    ['one branch of a conditional', [computed('(header.paid ? "CH93 0076 2011 6238 5295 " : "Ref ") + "7"')]],
    ['one branch of a nested conditional', [computed('(header.paid ? "Ref " : header.due ? "CH93 0076 2011 6238 5295 " : "") + "7"')]],
    ['a parameter a conditional chooses', [computed('"CH93 0076 2011 6238 " + (header.paid ? "Ref " : params.tail)')]],
    ['a list an index chooses from', [computed('["CH93 0076 2011 6238 5295 ", "Ref "][header.kind] + "7"')]],
    ['two lists joined that an index chooses from', [computed('(["CH93 0076 2011 6238 5295 "] + ["Ref "])[header.kind] + "7"')]],
    ['a number written in hexadecimal', [computed('"CH93 0076 2011 6238 5295 " + string(0x7)')]],
    ['a constant CEL prints as a word', [computed('string(false) + header.customer + "45 5000 0000 0583 9825 7466"')]],
    ['a constant that is all of its expression', [computed('false'), ...said('45 5000 0000 0583 9825 7466')]],
    ['a part a call cuts', [computed('"CH93 0076 2011 6238 5295 X".substring(0, 25) + "7"')]],
    ['a digit a call counts', [computed('"CH93 0076 2011 6238 5295 " + string(size("abcdefg"))')]],
    ['letters chosen between the runs that print its digits', [...said('NL91 '), computed('(header.paid ? "AB" : "XY") + "NA"'), ...said(' 0417 1643 00')]],
  ])('names a component that prints an account by %s, put in', (_how, content) => {
    expect(reachChanges(TAILED, printed(TAILED, content))).toEqual([named('inserted')])
  })

  /** `text` written as a CEL bytes literal's body, each digit as the UTF-8 bytes of its full-width form. */
  const fullWidth = (text: string): string => text.replace(/[0-9]/g, (digit) => `\\xef\\xbc\\x9${digit}`)

  // A raw string prints its escapes as written, and string() reads a
  // bytes literal as UTF-8, where the literals are read as a plain
  // string's: r"\5" prints a backslash and a 5, which an account is read
  // past, where the reading writes nothing, and b"\xef\xbc\x97" a
  // full-width 7, every digit of an account so spelled among them. A
  // text that prints a string with a prefix holds an account, unread.
  test.each([
    ['a raw string a default ends', 'r"CH93 0076 2011 6238 \\5" + params.tail'],
    ['a bytes literal that ends it with a full-width digit', 'string(b"CH93 0076 2011 6238 5295 \\xef\\xbc\\x97")'],
    ['a bytes literal that spells every digit full-width', `string(b"${fullWidth('CH93 0076 2011 6238 5295 7')}")`],
  ])('names a component that prints an account by %s, put in', (_how, cel) => {
    const report = valid(putParameter(SAMPLE, 'tail', { type: 'string', label: 'Tail', required: false, default: '295 7' }))
    expect(reachChanges(report, printed(report, [computed(cel)]))).toEqual([named('inserted')])
  })

  // The runtime prints a date, a number or a boolean as its format and
  // the render's locale write it, never as its default is written, and
  // an expression computes with it: a date parameter's default,
  // 2026-01-07, prints 07.01.2026 in the report's de-CH, which ends an
  // account a literal begins, and two integers an expression adds print
  // their sum, not their defaults side by side. A text that prints a
  // parameter of any type but a string that has a default reads as one
  // that chooses. A string's default prints as it is written, and is read
  // so, by a run and by an expression, digits and all.
  test('names a component that prints an account a formatted default ends, put in, and reads a string default as written', () => {
    const dated = valid(putParameter(SAMPLE, 'due', { type: 'date', label: 'Due', required: false, default: '2026-01-07' }))
    const due = printed(dated, [...said('IBAN DE89 3704 0044 05'), { kind: 'parameter', parameter: 'due', format: { kind: 'date', style: 'medium' } }])
    expect(reachChanges(dated, due)).toEqual([named('inserted')])
    const added = valid(putParameter(SAMPLE, 'a', { type: 'integer', label: 'A', required: false, default: '3' }))
    const summed = valid(putParameter(added, 'b', { type: 'integer', label: 'B', required: false, default: '4' }))
    expect(reachChanges(summed, printed(summed, [computed('"CH93 0076 2011 6238 5295 " + string(params.a + params.b)')]))).toEqual([named('inserted')])
    expect(reachChanges(TAILED, printed(TAILED, [...said('Ref. '), { kind: 'parameter', parameter: 'tail' }]))).toEqual([])
    expect(reachChanges(TAILED, printed(TAILED, [computed('"Ref. " + params.tail')]))).toEqual([])
  })

  // Every account holds a digit: a text that chooses among words and
  // holds none prints none, whichever it chooses, and a condition prints
  // nothing, so that its literals are read joined whatever it computes.
  // Neither is named, put in, where every word it may print holds an O,
  // an I or an L a person may read as a digit.
  test('names nothing for a text that chooses among words and holds no digit, or for a condition that computes, put in', () => {
    expect(reachChanges(SAMPLE, printed(SAMPLE, [computed('header.paid ? "Gutschrift" : "Zahlung"')]))).toEqual([])
    const conditioned = printed(SAMPLE, said('Danke.'), PAID, { visibleWhen: { cel: 'size(header.customer) > 10 ? true : false' } })
    expect(reachChanges(SAMPLE, conditioned)).toEqual([])
  })

  // A source of every letter and every pair of letters leaves the
  // parser's splice no mark to cut it with: longer than any expression a
  // valid report holds, but a comparison reads reports nobody validated,
  // and such a text holds an account, unread, rather than throwing.
  test('takes a text whose expression the splice has no mark for for one that holds an account, unvalidated', () => {
    const letters = [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ']
    const pairs = letters.flatMap((first) => letters.filter((second) => second !== first).map((second) => first + second))
    const literals = Array.from({ length: Math.ceil(pairs.length / 300) }, (_, index) => JSON.stringify(pairs.slice(index * 300, (index + 1) * 300).join(' ')))
    const short = '"Ref. " + params.tail'
    const before = printed(TAILED, [computed(short)])
    const after = JSON.parse(
      JSON.stringify(before).replace(JSON.stringify(short), JSON.stringify([...literals, 'params.tail'].join(' + '))),
    ) as ReportDefinition
    expect(reachChanges(TAILED, before)).toEqual([])
    expect(reachChanges(TAILED, after)).toEqual([named('inserted')])
  })

  // A default a report prints over and over -- by many runs, or by an
  // expression that reads it many times -- would make a text far longer
  // than the report: a comparison writes at most MAX_DEFAULT_CHARACTERS
  // of defaults into the texts of both reports, every reading and
  // component together in the order it reads them, and a text that would
  // write more is taken for one that holds an account, unread. An
  // expression run is read in its list of runs and on its own, so it
  // writes its defaults twice.
  test('takes a text that would print more defaults than a comparison may for one that holds an account', () => {
    const long = valid(putParameter(SAMPLE, 'long', { type: 'string', label: 'Long', required: false, default: 'x'.repeat(200) }))
    const reads = Array.from({ length: 85 }, () => 'params.long').join('+')
    const content = Array.from({ length: 20 }, () => computed(reads))
    const written = 2 * content.length * 85 * 200
    expect(written).toBeLessThan(MAX_DEFAULT_CHARACTERS)
    expect(2 * written).toBeGreaterThan(MAX_DEFAULT_CHARACTERS)
    const once = printed(long, content, 'last')
    expect(reachChanges(long, once)).toEqual([])
    expect(reachChanges(long, printed(once, content, 'first'))).toEqual([named('inserted', 'last')])
  })

  // The budget is the comparison's, not a reading's: the report before
  // and the report after, each read with its own default and the
  // other's, spend one budget together, so that a pair of reports that
  // prints a default in every reading costs no more than one that
  // prints it in one. Texts each reading could write alone are taken
  // for ones that hold an account once the readings before them have
  // spent the budget, and are reached where the default changes.
  test('spends one budget of defaults over every reading of both reports', () => {
    const long = valid(putParameter(SAMPLE, 'long', { type: 'string', label: 'Long', required: false, default: 'x'.repeat(200) }))
    const reads = Array.from({ length: 85 }, () => 'params.long').join('+')
    const ids = Array.from({ length: 10 }, (_, index) => `c${String(index)}`)
    const before = [...ids].reverse().reduce((report, id) => printed(report, [computed(reads)], id), long)
    const after = defaulted(before, 'long', 'y'.repeat(200))
    const reading = 2 * ids.length * 85 * 200
    expect(reading).toBeLessThan(MAX_DEFAULT_CHARACTERS / 2)
    expect(4 * reading).toBeGreaterThan(MAX_DEFAULT_CHARACTERS)
    const reached = reachChanges(before, after)
    expect(reached).toHaveLength(5)
    expect(reached).toEqual(expect.arrayContaining(ids.slice(5).map((id) => named('words', id))))
  })

  // A parameter whose default holds an account is a payment's account
  // wherever it prints: a component that prints it against a word,
  // which reads the account's last group as letters, and one that
  // prints an amount in it as its currency, which prints no default as a
  // text, are reached by another default all the same, or by none, a
  // default in the report before alone holding an account.
  test('names a component that reads a parameter whose default holds an account, whatever it prints it in, for another default', () => {
    const lettered = 'DE89 3704 0044 0532 0130 OO'
    const paying = valid(putParameter(SAMPLE, 'payTo', { type: 'string', label: 'Pay to', required: false, default: lettered }))
    const against = [
      printed(paying, [{ kind: 'parameter', parameter: 'payTo' }, ...said('zahlbar')]),
      printed(paying, [computed('params.payTo + "zahlbar"')]),
      printed(paying, [
        { kind: 'parameter', parameter: 'threshold', format: { kind: 'currency', currency: { kind: 'parameter', parameter: 'payTo' }, scale: 2 } },
      ]),
    ]
    for (const report of against) {
      expect(reachChanges(report, defaulted(report, 'payTo', SPACED))).toEqual([named('words')])
      expect(reachChanges(report, defaulted(report, 'payTo', 'to follow'))).toEqual([named('words')])
    }
  })

  // A ternary that chooses between two accounts by a parameter, and a
  // condition that reads one, print the other account, or show one,
  // where the parameter's default is another.
  test('names a component that holds an account whose words or condition read a parameter whose default is another', () => {
    const chosen = printed(SAMPLE, [computed(`params.currency == "CHF" ? "CH93 0076 2011 6238 5295 7" : "${SPACED}"`)])
    expect(reachChanges(chosen, defaulted(chosen, 'currency', 'EUR'))).toEqual([named('words')])
    const shown = printed(SAMPLE, said(`IBAN ${SPACED}`), PAID, { visibleWhen: { cel: 'params.draft == false' } })
    expect(reachChanges(shown, defaulted(shown, 'draft', true))).toEqual([INTRO_CONDITION, TABLE, named('condition')])
  })

  // A component that does not print shows no account, and one that
  // prints where it did not shows one: a condition of its own or a
  // container's, put on, changed or taken off, is its condition changed.
  test('names a component that holds an account moved under a condition, and nothing for it moved where it prints as it did, or restyled', () => {
    expect(reachChanges(PRINTING, valid(moveComponent(PRINTING, PAID, { region: 'summary', parent: 'closing', index: 0 })))).toEqual([named('condition')])
    expect(reachChanges(PRINTING, valid(moveComponent(PRINTING, PAID, { region: 'body', index: 0 })))).toEqual([])
    expect(reachChanges(PRINTING, valid(updateComponent(PRINTING, PAID, 'text', { style: 'small' })))).toEqual([])
    // Nor called by a name, which prints nowhere (0126): a payer reads what they read.
    expect(reachChanges(PRINTING, valid(updateComponent(PRINTING, PAID, 'text', { name: 'How to pay' })))).toEqual([])
    const ruled = valid(updateComponent(PRINTING, PAID, 'text', { styleWhen: [{ when: { cel: 'totals.lines > 100' }, style: 'small' }] }))
    expect(reachChanges(PRINTING, ruled)).toEqual([])
  })

  // A known cost, held so it is seen if it changes: a page region is read
  // by the pages report-spec's rule leaves it off, never by the pages a
  // report runs to. The sample pays by a QR-bill, whose slip leaves the
  // page footer off the last page, so an account there prints on no page
  // of a report of one page, and on the first of two once a page break
  // elsewhere adds one, with no change to the footer named.
  test('names nothing for a component that holds an account in the page footer of a report paid by a QR-bill, a page break put in elsewhere', () => {
    const footed = printed(SAMPLE, said('IBAN CH93 0076 2011 6238 5295 7'), PAID)
    const inFooter = valid(moveComponent(footed, PAID, { region: 'pageFooter', index: 0 }))
    expect(reachChanges(inFooter, valid(insertComponent(inFooter, { region: 'body', index: 0 }, { id: 'turn', kind: 'pageBreak' })))).toEqual([])
  })

  /** The sample without its QR-bill, its EPC QR code and its QR code: a report that neither pays nor is paid by a code. */
  const UNPAID = (() => {
    const { paymentPart: _bill, ...billless } = SAMPLE
    return valid(removeComponent(valid(removeComponent(billless, CODE)), QR))
  })()

  // An account printed in a report with no part and no code is one a
  // payer is shown all the same: a quotation's bank details are where a
  // customer pays its invoice.
  test('names a component that holds an account in a report with no payment part, e-invoice or code', () => {
    expect(reachChanges(UNPAID, printed(UNPAID, said('IBAN CH93 0076 2011 6238 5295 7')))).toEqual([named('inserted')])
  })

  const WORD = 'Zahlbar auf'
  const OTHER_WORD = 'Zu zahlen auf'

  /** The sample printing `Zahlbar auf` in its words, declaring French with `words`. */
  const inFrench = (words: readonly { readonly word: string; readonly text: string }[]): ReportDefinition =>
    valid({ ok: true, report: { ...printed(SAMPLE, said(WORD)), translations: [{ locale: 'fr-CH', words, expressions: [] }] } })

  /** The sample whose French alone prints an account, for the word it prints. */
  const TRANSLATED = inFrench([{ word: WORD, text: 'Payable sur FR76 3000 6000 0112 3456 7890 189' }])

  /** `report` with its word `Zahlbar auf` written `Zu zahlen auf` instead. */
  const reworded = (report: ReportDefinition): ReportDefinition => valid(updateComponent(report, PAID, 'text', { content: said(OTHER_WORD) }))

  // A render in a language prints that language's words: a component
  // whose translation alone prints an account holds one, and its word
  // edited prints otherwise in that language, whichever translation then
  // applies, one that prints the same account among them.
  test('names a component that holds an account only a language prints, its word edited whatever that language then prints', () => {
    expect(reachChanges(TRANSLATED, reworded(TRANSLATED))).toEqual([named('words')])
    const same = inFrench([
      { word: WORD, text: 'Payable sur FR76 3000 6000 0112 3456 7890 189' },
      { word: OTHER_WORD, text: 'Virement sur FR76 3000 6000 0112 3456 7890 189' },
    ])
    expect(reachChanges(same, reworded(same))).toEqual([named('words')])
  })

  // A language added prints the report's words until they are translated,
  // the accounts among them; one taken away prints nothing. A language
  // added to a report that prints no account adds none: the sample with
  // its table printing each line's amount from the data, which holds
  // none, rather than as a call computes it (TABLE), and its number of
  // copies given no default, which its introduction would print as the
  // runtime formats it (INTRO_WORDS).
  test('names a language put in or taken away where a component holds an account, and nothing where none does', () => {
    expect(reachChanges(PRINTING, valid(addLanguage(PRINTING, 'fr-CH')))).toEqual([INTRO_WORDS, TABLE, named('words')])
    expect(reachChanges(TRANSLATED, valid(removeLanguage(TRANSLATED, 'fr-CH')))).toEqual([INTRO_WORDS, TABLE, named('words')])
    const fielded = valid(updateColumn(SAMPLE, 'lines', 'amount', { value: { kind: 'field', field: { dataset: 'detail', field: 'amount' } } }))
    const plain = valid(putParameter(fielded, 'copies', { type: 'integer', label: 'Copies', required: false }))
    expect(reachChanges(plain, valid(addLanguage(plain, 'fr-CH')))).toEqual([])
  })

  // The report's own words are compared with its own words: a locale set
  // otherwise writes none of them otherwise.
  test("names nothing for the report's locale set otherwise", () => {
    expect(reachChanges(PRINTING, valid(setLocale(PRINTING, 'fr-CH')))).toEqual([])
  })
})

describe("a container's condition", () => {
  const PAID = 'paid-iban'
  const KEPT: Location = { region: 'body', parent: 'keep', index: 0 }
  const CLOSING: Location = { region: 'summary', parent: 'closing', index: 0 }

  /** `report` with an account printed at `location`, and the EPC QR code, the QR code and the customer's place moved there. */
  const gathered = (report: ReportDefinition, location: Location): ReportDefinition => {
    const printing = valid(insertComponent(report, location, { id: PAID, kind: 'text', content: said('IBAN CH93 0076 2011 6238 5295 7') }))
    return [CODE, QR, PLACE].reduce((moved, id) => valid(moveComponent(moved, id, location)), printing)
  }

  const ALL: readonly Reach[] = [
    { reaches: 'printedAccount', id: PAID, change: 'condition' },
    { reaches: 'epcQrCode', id: CODE, change: 'condition' },
    { reaches: 'qrCode', id: QR, change: 'condition' },
    { reaches: 'signers', role: 'customer' },
  ]

  // What a container holds prints where its condition holds: a condition
  // put on it, changed or taken off prints each code, account and place
  // it holds where it did not, with nothing it holds changed.
  test('names each code, account and place a container holds for its condition put on, changed or taken off', () => {
    const kept = gathered(SAMPLE, KEPT)
    expect(reachChanges(kept, valid(updateComponent(kept, 'keep', 'keepTogether', { visibleWhen: { cel: 'params.draft == false' } })))).toEqual(ALL)
    const closing = gathered(SAMPLE, CLOSING)
    expect(reachChanges(closing, valid(updateComponent(closing, 'closing', 'section', { visibleWhen: { cel: 'totals.lines > 1' } })))).toEqual(ALL)
    expect(reachChanges(closing, valid(updateComponent(closing, 'closing', 'section', { visibleWhen: null })))).toEqual(ALL)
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

  // A place's box and its caption are what it looks like; its mark and
  // its condition are whether it asks its role to sign, and when; and its
  // style is the colour its rule is drawn in, which can hide it.
  test.each(Object.entries(PLACE_CHANGES))(
    'names the customer for its %s changed only where it changes when they are asked, asked to sign, or what the place prints in',
    (_member, { patch, reaches }) => {
      expect(reachChanges(SAMPLE, valid(updateComponent(SAMPLE, PLACE, 'signingPlace', patch)))).toEqual(reaches ? CUSTOMER : [])
    },
  )

  // The renderer draws a place's rule in its style's colour: a style it
  // names declared white, or a container's style laid under it, hides the
  // place from the person asked to sign it, with nothing of the place
  // changed (0095's review).
  test('names the customer for a style their place prints in declared otherwise, or their section restyled', () => {
    const styled = valid(updateComponent(SAMPLE, PLACE, 'signingPlace', { style: 'small' }))
    expect(reachChanges(styled, valid(putStyle(styled, 'small', { size: 8, italic: true, align: 'right', color: '#ffffff' })))).toEqual(CUSTOMER)
    const ruled = valid(updateComponent(SAMPLE, PLACE, 'signingPlace', { styleWhen: [{ when: { cel: 'totals.lines > 100' }, style: 'negative' }] }))
    expect(reachChanges(ruled, valid(putStyle(ruled, 'negative', { color: '#ffffff' })))).toEqual(CUSTOMER)
    expect(reachChanges(SAMPLE, valid(updateComponent(SAMPLE, 'closing', 'section', { style: 'negative' })))).toEqual(CUSTOMER)
    expect(reachChanges(SAMPLE, valid(putStyle(SAMPLE, 'negative', { color: '#ffffff' })))).toEqual([])
  })

  // The renderer draws a section's fill under what it holds: a fill of
  // the place's own colour hides its rule and its caption from the
  // person asked to sign, with every member of the place as it was.
  test('names the customer for the section their place prints in filled', () => {
    expect(reachChanges(SAMPLE, valid(updateComponent(SAMPLE, 'closing', 'section', { fill: '#000000' })))).toEqual(CUSTOMER)
  })

  // A style rule prints its style where its condition holds: an aggregate
  // only the rule reads declared anew prints the place white where it did
  // not, with every member of the place as it was.
  test("names the customer for an aggregate their place's style rule reads declared anew", () => {
    const counted = valid(putAggregate(SAMPLE, 'rows', { fn: 'count' }))
    const white = valid(putStyle(counted, 'negative', { color: '#ffffff' }))
    const ruled = valid(updateComponent(white, PLACE, 'signingPlace', { styleWhen: [{ when: { cel: 'totals.rows > 1' }, style: 'negative' }] }))
    expect(reachChanges(ruled, redeclared(ruled, 'rows'))).toEqual(CUSTOMER)
  })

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
