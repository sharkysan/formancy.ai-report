import { componentAt, validateReport } from '@formancy/report-spec'
import type { Component, Inline, ReportDefinition, SigningPlaceComponent } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { duplicateComponent, insertComponent, moveComponent, removeComponent, updateComponent } from './commands/components.js'
import type { ComponentPatch } from './commands/components.js'
import { describedCommand, PART_COMMANDS } from './commands/registry.js'
import type { CommandDescriptor, CommandName } from './commands/registry.js'
import { validLocations } from './locations.js'
import { EPC_MEMBERS, reachChanges } from './reach.js'
import type { EpcTerm, Reach } from './reach.js'
import { accepted, eInvoiceSample, sampleReport, xrechnungSample } from './test-support.js'

/**
 * Whom a change reaches (0095): what `reachChanges` names between the
 * report an edit found and the report it left, run through the commands
 * a model's proposal holds, so that what is compared is the validator's
 * copy an edit hands back. `report-corpus`'s `reach.test.ts` holds it over
 * every report the corpus holds.
 */

/** One literal run. */
const said = (text: string): readonly Inline[] => [{ kind: 'text', text }]

/** The sample: a QR-bill, the EPC QR code `payment-code` and the signing place `customer-signs`, where the customer signs. */
const SAMPLE = sampleReport()
const CODE = 'payment-code'
const PLACE = 'customer-signs'

/** The component `id` of `kind` in `report`, as it stands. */
function component<K extends 'epcQrCode' | 'signingPlace'>(report: ReportDefinition, id: string, kind: K): Extract<Component, { kind: K }> {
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

/** The report `descriptor` leaves of `report`; fails the test where it is refused. */
function edited(report: ReportDefinition, descriptor: CommandDescriptor): ReportDefinition {
  return accepted(describedCommand(descriptor)(report))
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
    const inserted = accepted(insertComponent(SAMPLE, { region: 'summary', index: SAMPLE.regions.summary.length }, { ...code, id: 'second-code' }))
    expect(reachChanges(SAMPLE, inserted)).toEqual<Reach[]>([{ reaches: 'epcQrCode', id: 'second-code', change: 'inserted' }])
    const duplicated = duplicateComponent(SAMPLE, CODE)
    if (!duplicated.ok) throw new Error('the code was not duplicated')
    expect(reachChanges(SAMPLE, duplicated.report)).toEqual<Reach[]>([{ reaches: 'epcQrCode', id: duplicated.id, change: 'inserted' }])
  })

  // A code taken away is named, so that one taken away and put back with
  // other terms by a later step is never a code nobody compared.
  test('names a code taken away', () => {
    expect(reachChanges(SAMPLE, accepted(removeComponent(SAMPLE, CODE)))).toEqual<Reach[]>([{ reaches: 'epcQrCode', id: CODE, change: 'removed' }])
  })

  // Each term says whom the code pays, into which account, how much or
  // against what: one left out of the comparison is a payment redirected
  // by an edit to that member alone.
  test.each(Object.entries(TERM_CHANGES))('names its %s changed', (_term, { from, patch }) => {
    const before = from === undefined ? SAMPLE : accepted(updateComponent(SAMPLE, CODE, 'epcQrCode', from))
    expect(reachChanges(before, accepted(updateComponent(before, CODE, 'epcQrCode', patch)))).toEqual<Reach[]>([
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
    expect(reachChanges(SAMPLE, accepted(updateComponent(SAMPLE, CODE, 'epcQrCode', patch)))).toEqual([])
  })

  // Nor where it stands: a code moved to a page's lower edge, as
  // Austria's PSA asks, is the change a person most often wants of it.
  test('names nothing for the code moved to any place it may go', () => {
    const places = validLocations(SAMPLE, CODE)
    expect(places.length).toBeGreaterThan(1)
    for (const place of places) expect(reachChanges(SAMPLE, accepted(moveComponent(SAMPLE, CODE, place))), JSON.stringify(place)).toEqual([])
  })
})

describe('a signing place', () => {
  // A place names the role a host maps to a person (0071): another role is
  // a signature asked of someone else, at the place the first was asked.
  test('names a place that asks another role', () => {
    expect(reachChanges(SAMPLE, accepted(updateComponent(SAMPLE, PLACE, 'signingPlace', { signer: 'owner' })))).toEqual<Reach[]>([
      { reaches: 'signingPlace', id: PLACE },
    ])
  })

  // A place's mark, its box, its caption, its style and its condition are
  // what it looks like and when it prints, not whom it asks: named, a
  // place could never be made larger by a change a person asks for.
  test.each(Object.entries(PLACE_CHANGES))('names nothing for its %s changed', (_member, patch) => {
    expect(reachChanges(SAMPLE, accepted(updateComponent(SAMPLE, PLACE, 'signingPlace', patch)))).toEqual([])
  })

  // Nor where it stands.
  test('names nothing for the place moved to any place it may go', () => {
    const places = validLocations(SAMPLE, PLACE)
    expect(places.length).toBeGreaterThan(1)
    for (const place of places) expect(reachChanges(SAMPLE, accepted(moveComponent(SAMPLE, PLACE, place))), JSON.stringify(place)).toEqual([])
  })

  // A place put in asks the role it names, and one taken away no longer
  // asks it; neither asks a role in place of another, which is what 0095
  // refuses.
  test('names nothing for a place put in, duplicated or taken away', () => {
    const place = component(SAMPLE, PLACE, 'signingPlace')
    const [first] = validLocations(SAMPLE, { ...place, id: 'second-signs' })
    if (first === undefined) throw new Error('a second place may go nowhere')
    expect(reachChanges(SAMPLE, accepted(insertComponent(SAMPLE, first, { ...place, id: 'second-signs' })))).toEqual([])
    expect(reachChanges(SAMPLE, accepted(duplicateComponent(SAMPLE, PLACE)))).toEqual([])
    expect(reachChanges(SAMPLE, accepted(removeComponent(SAMPLE, PLACE)))).toEqual([])
  })
})
