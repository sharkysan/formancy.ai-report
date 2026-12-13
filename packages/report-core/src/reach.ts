/**
 * Whom a change reaches (0095): whether an edit changes whom a payment
 * reaches or of whom a signature is asked, decided once, by comparing the
 * report an edit found with the report it left, so that a model's proposal
 * can refuse such a step and a person can be told of it first.
 *
 * A payment is reached where the payment part or the e-invoice changes,
 * each compared whole, where an EPC QR code is put in or taken away, a
 * duplicate among them, and where one changes a payment term, what its
 * payload encodes, by `EPC_MEMBERS`. A QR code may carry a payment's
 * payload too, which report-spec does not refuse: one is reached where it
 * is put in or taken away, or its content changes, unless its content,
 * before and after, is literal text that opens with no payment's service
 * tag (`mayPay`). And a payment is reached through what it reads
 * (`readChanges`): an aggregate its members read, to the end of the chain,
 * declared otherwise, and the e-invoice whose totals it reads, which is
 * reached through the columns its lines are read from too.
 *
 * A signature is reached where a signing place asks another role, a role
 * a host maps to a person (0071), and where the roles the report asks to
 * sign change: a role no place asked before, or one no place asks any
 * longer. A code or a place moved, resized, framed, captioned, styled or
 * shown on a condition reaches nothing, and so does a signing place put
 * in, duplicated or taken away while its role stays asked.
 *
 * It compares the report's own members. A language's words are not
 * compared: none is an EPC QR code's term, a QR code's content or a
 * signing place's role, which report-spec's `NOT_WORDS` names, and no step
 * a change may hold writes one. Nor are a parameter's default and a
 * field's contract, which a payment may read and which are the host's to
 * state: no step a change may hold edits them.
 */
import { E_INVOICE_LINE_COLUMNS, E_INVOICE_NAMES, walkComponents } from '@formancy/report-spec'
import type { Component, EInvoiceLineColumn, EpcPayloadFields, EpcQrCodeComponent, Inline, ReportDefinition, TextInline } from '@formancy/report-spec'
import { AGGREGATE_NAMES, expressionReads, readsMember } from './expressions/reads.js'

/**
 * What a member of an EPC QR code is: a `term` where the code's payload
 * encodes it, report-spec's `EpcPayloadFields` -- whom it pays, into which
 * account, how much and against what -- so that a change to it reaches a
 * payment; a `placement` otherwise, a member that names the code or says
 * where and how it prints.
 */
type MemberRole<M> = M extends keyof EpcPayloadFields ? 'term' : 'placement'

/**
 * Each member of an EPC QR code, a term or a placement. A model is shown
 * a code by its placements alone (0095). A table over the component's
 * members, each held by its type to what the payload encodes, so a member
 * added to the component does not compile until it is named, and none is
 * named other than the payload says.
 */
export const EPC_MEMBERS = Object.freeze({
  id: 'placement',
  kind: 'placement',
  visibleWhen: 'placement',
  style: 'placement',
  styleWhen: 'placement',
  size: 'placement',
  caption: 'placement',
  beneficiary: 'term',
  iban: 'term',
  bic: 'term',
  amount: 'term',
  purpose: 'term',
  reference: 'term',
  text: 'term',
  information: 'term',
} as const satisfies { readonly [M in keyof EpcQrCodeComponent]-?: MemberRole<M> })

/** An EPC QR code's payment terms, by `EPC_MEMBERS`. */
export type EpcTerm = { readonly [M in keyof typeof EPC_MEMBERS]: (typeof EPC_MEMBERS)[M] extends 'term' ? M : never }[keyof typeof EPC_MEMBERS]

const EPC_TERMS = (Object.keys(EPC_MEMBERS) as (keyof typeof EPC_MEMBERS)[]).filter((member): member is EpcTerm => EPC_MEMBERS[member] === 'term')

/**
 * What an edit reaches, named and never quoted: the part, a component by
 * its id and what became of it, or a role the report asks to sign by its
 * key, which is the report's own, as an id is, and never a person's name.
 * A code's `terms` and a QR code's `content` are reached where they change
 * or where what they read does.
 */
export type Reach =
  | { readonly reaches: 'paymentPart' }
  | { readonly reaches: 'eInvoice' }
  | { readonly reaches: 'epcQrCode'; readonly id: string; readonly change: 'inserted' | 'removed' | 'terms' }
  | { readonly reaches: 'qrCode'; readonly id: string; readonly change: 'inserted' | 'removed' | 'content' }
  | { readonly reaches: 'signingPlace'; readonly id: string }
  | { readonly reaches: 'signers'; readonly role: string; readonly change: 'added' | 'removed' }

/**
 * What changed between `before` and `after`, two reports the validator
 * accepted, that reaches a payment or a signature: the payment part, then
 * the e-invoice, then each EPC QR code taken away or whose terms changed,
 * in `before`'s order, each put in, in `after`'s, then each QR code the
 * same way, then each signing place that asks another role, in `before`'s,
 * then each role no place asks any longer, in `before`'s order, and each
 * role no place asked before, in `after`'s. Nothing where nothing does.
 *
 * Each is compared by value, never by identity, since an edit hands back
 * the validator's copy, and a component by its id, which is unique in a
 * valid report: a code taken away and another put in under its id is one
 * code whose terms are compared, and a code put in under a new id where
 * another was taken away is two, one taken away and one put in.
 */
export function reachChanges(before: ReportDefinition, after: ReportDefinition): readonly Reach[] {
  const reached: Reach[] = []
  const [was, is] = [held(before), held(after)]
  const { invoice, through } = readChanges(before, after, was, is)
  if (!same(before.paymentPart, after.paymentPart) || through([before.paymentPart], [after.paymentPart])) reached.push({ reaches: 'paymentPart' })
  if (invoice) reached.push({ reaches: 'eInvoice' })
  for (const [id, code] of was.epcQrCode) {
    const now = is.epcQrCode.get(id)
    const [terms, termsNow] = [EPC_TERMS.map((term) => code[term]), EPC_TERMS.map((term) => now?.[term])]
    if (now === undefined) reached.push({ reaches: 'epcQrCode', id, change: 'removed' })
    else if (!same(terms, termsNow) || through(terms, termsNow)) reached.push({ reaches: 'epcQrCode', id, change: 'terms' })
  }
  for (const id of is.epcQrCode.keys()) if (!was.epcQrCode.has(id)) reached.push({ reaches: 'epcQrCode', id, change: 'inserted' })
  for (const [id, code] of was.qrCode) {
    const now = is.qrCode.get(id)
    if (now === undefined) {
      if (mayPay(code.content)) reached.push({ reaches: 'qrCode', id, change: 'removed' })
    } else if (((mayPay(code.content) || mayPay(now.content)) && !same(code.content, now.content)) || through([code.content], [now.content])) {
      reached.push({ reaches: 'qrCode', id, change: 'content' })
    }
  }
  for (const [id, code] of is.qrCode) if (!was.qrCode.has(id) && mayPay(code.content)) reached.push({ reaches: 'qrCode', id, change: 'inserted' })
  for (const [id, place] of was.signingPlace) {
    const now = is.signingPlace.get(id)
    if (now !== undefined && now.signer !== place.signer) reached.push({ reaches: 'signingPlace', id })
  }
  const [rolesBefore, rolesAfter] = [roles(was), roles(is)]
  for (const role of rolesBefore) if (!rolesAfter.has(role)) reached.push({ reaches: 'signers', role, change: 'removed' })
  for (const role of rolesAfter) if (!rolesBefore.has(role)) reached.push({ reaches: 'signers', role, change: 'added' })
  return reached
}

/**
 * The service tags a payment's payload opens with, as a scanner reads the
 * first line: `BCD`, an EPC QR code's (EPC069-12), and `SPC`, a Swiss QR
 * code's (SIX's Implementation Guidelines). Read as leniently as a scanner
 * might read it, so that a code is never taken for no payment where one
 * reads it as a payment: white space before the line, blank lines among
 * it, and after it on the line are passed over, the line ends at a
 * carriage return or a line feed, and its letters are compared in either
 * case, ASCII's alone.
 */
const SERVICE_TAG = /^\s*(?:BCD|SPC)\s*?(?:[\r\n]|$)/i

/**
 * Whether a QR code's content may be a payment's payload: anything but
 * literal text that opens with no service tag (`SERVICE_TAG`). A run that
 * reads a field, a parameter, an expression or an aggregate prints what
 * the data gives it, which no edit can know, so it may.
 */
function mayPay(content: readonly Inline[]): boolean {
  if (!content.every((run): run is TextInline => run.kind === 'text')) return true
  return SERVICE_TAG.test(content.map((run) => run.text).join(''))
}

/**
 * What changed between `before` and `after` that a payment reads beyond
 * its own members: whether the e-invoice is reached, and whether a
 * payment whose members are `members` in `before` and `membersNow` in
 * `after` is reached through what they read -- an aggregate either reads,
 * to the end of the chain, declared otherwise, or, where either reads the
 * e-invoice's totals, `invoice`, `vatBasis` or `vatAmount`, the e-invoice
 * reached.
 *
 * The e-invoice is reached where its block changes, compared whole, where
 * a column it names prints its lines by another value (0027), or through
 * an aggregate either reads. Those are what its lines and so its totals
 * are read from: report-spec holds the lines' table to every detail row,
 * with no condition on its rows and no other table beside it (0062), and
 * its order, its group, its footer and how a column looks order and print
 * the lines and change no line and no total. Which of the e-invoice's
 * terms its totals are computed from is the runtime's to say
 * (`e-invoice-totals.ts`), and is not said twice: a payment that reads its
 * totals is reached wherever the e-invoice is.
 *
 * What a payment reads is looked for only where something it could read
 * changed: an aggregate declared otherwise, or the e-invoice.
 */
function readChanges(
  before: ReportDefinition,
  after: ReportDefinition,
  was: Held,
  is: Held,
): { readonly invoice: boolean; readonly through: (members: readonly unknown[], membersNow: readonly unknown[]) => boolean } {
  const ids = new Set([...before.aggregates, ...after.aggregates].map(({ id }) => id))
  const redeclared = new Set([...ids].filter((id) => !same(aggregate(before, id), aggregate(after, id))))
  const [linesBefore, linesAfter] = [lineValues(before, was), lineValues(after, is)]
  /** What `members` read in `before` and `membersNow` in `after`. */
  const reads = (members: readonly unknown[], membersNow: readonly unknown[]): readonly [Reads, Reads] => [readsOf(before, members), readsOf(after, membersNow)]
  /** Whether either of `read` holds an aggregate declared otherwise. */
  const redefined = (read: readonly [Reads, Reads]): boolean => read.some(({ aggregates }) => [...aggregates].some((id) => redeclared.has(id)))
  const invoice =
    !same(before.eInvoice, after.eInvoice) ||
    !same(linesBefore, linesAfter) ||
    (redeclared.size > 0 && redefined(reads([before.eInvoice, linesBefore], [after.eInvoice, linesAfter])))
  return {
    invoice,
    through: (members, membersNow) => {
      if (redeclared.size === 0 && !invoice) return false
      const read = reads(members, membersNow)
      return redefined(read) || (invoice && read.some((found) => found.invoice))
    },
  }
}

/** What a payment, or an aggregate, reads beyond its own members: the aggregates it reads, by id, and whether it reads the e-invoice's totals. */
interface Reads {
  readonly aggregates: ReadonlySet<string>
  readonly invoice: boolean
}

/**
 * What `values` read in `report`: each aggregate a run among them names,
 * each an expression among them reads, by what the parser the compiler
 * asks says it reads (`reads.ts`), one that reads `totals` whole reading
 * every aggregate, and each those aggregates read in turn, to the end of
 * the chain; and whether any reads the e-invoice's totals. A walk of the
 * values themselves, a run and an expression known by their shapes, so
 * that a member a payment holds is read wherever it holds a run or an
 * expression, with no list of its members to keep.
 */
function readsOf(report: ReportDefinition, values: readonly unknown[]): Reads {
  const aggregates = new Set<string>()
  let invoice = false
  const declared = report.aggregates.map(({ id }) => id)
  const walk = (value: unknown): void => {
    if (typeof value !== 'object' || value === null) return
    const record = value as Readonly<Record<string, unknown>>
    if (record.kind === 'aggregate' && typeof record.aggregate === 'string') aggregates.add(record.aggregate)
    if (typeof record.cel === 'string') {
      const read = expressionReads([record.cel])
      for (const id of declared) if (readsMember(read, AGGREGATE_NAMES, id)) aggregates.add(id)
      if (E_INVOICE_NAMES.some((name) => read.has(name))) invoice = true
    }
    for (const member of Object.values(record)) walk(member)
  }
  walk(values)
  // A set's walk visits what is added to it as it walks: each aggregate
  // read reads what its own value reads, to the end of the chain, and a
  // cycle, which the compiler diagnoses, ends where it began.
  for (const id of aggregates) walk(report.aggregates.find((found) => found.id === id)?.of)
  return { aggregates, invoice }
}

/** The aggregate `id` as `report` declares it; none where it declares none. */
function aggregate(report: ReportDefinition, id: string): unknown {
  return report.aggregates.find((declared) => declared.id === id)
}

/** The value each column the e-invoice names prints its lines by, by the term it prints; none in a report that is no e-invoice. */
function lineValues(report: ReportDefinition, components: Held): Readonly<Record<string, unknown>> | undefined {
  const lines = report.eInvoice?.lines
  if (lines === undefined) return undefined
  const columns = components.table.get(lines.table)?.columns ?? []
  return Object.fromEntries(LINE_COLUMNS.map((term) => [term, columns.find((column) => column.id === lines[term])?.value]))
}

const LINE_COLUMNS = Object.keys(E_INVOICE_LINE_COLUMNS) as EInvoiceLineColumn[]

/** The kinds of component a reach is decided over. */
type HeldKind = 'epcQrCode' | 'qrCode' | 'signingPlace' | 'table'

/** The components of each kind a reach is decided over, by their ids, in document order, from one walk. */
type Held = { readonly [K in HeldKind]: ReadonlyMap<string, Extract<Component, { kind: K }>> }

const HELD_KINDS: ReadonlySet<string> = new Set<HeldKind>(['epcQrCode', 'qrCode', 'signingPlace', 'table'])

function held(report: ReportDefinition): Held {
  const found = { epcQrCode: new Map(), qrCode: new Map(), signingPlace: new Map(), table: new Map() }
  for (const { component } of walkComponents(report)) if (HELD_KINDS.has(component.kind)) found[component.kind as HeldKind].set(component.id, component)
  return found
}

/** The roles a report's signing places ask to sign, each once, in document order. */
function roles(components: Held): ReadonlySet<string> {
  return new Set([...components.signingPlace.values()].map((place) => place.signer))
}

/**
 * Whether two values a report holds are the same JSON: arrays item by
 * item, objects member by member in any order, a member that holds
 * `undefined` the same as one left out, as JSON writes it.
 */
function same(left: unknown, right: unknown): boolean {
  if (left === right) return true
  if (typeof left !== 'object' || typeof right !== 'object' || left === null || right === null) return false
  if (Array.isArray(left) || Array.isArray(right)) {
    return Array.isArray(left) && Array.isArray(right) && left.length === right.length && left.every((item, index) => same(item, right[index]))
  }
  const [these, those] = [members(left), members(right)]
  return these.length === those.length && these.every(([key, value]) => same(value, (right as Record<string, unknown>)[key]))
}

/** The members of `value` that hold something, as JSON would write them. */
function members(value: object): readonly (readonly [string, unknown])[] {
  return Object.entries(value).filter(([, member]) => member !== undefined)
}
