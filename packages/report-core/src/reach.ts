/**
 * Whom a change reaches (0095): whether an edit changes whom a payment
 * reaches or of whom a signature is asked, decided once, by comparing the
 * report an edit found with the report it left, so that a model's proposal
 * can refuse such a step and a person can be told of it first.
 *
 * A payment is reached where the payment part or the e-invoice changes,
 * each compared whole, where an EPC QR code is put in or taken away, a
 * duplicate among them, and where one changes a payment term, what its
 * payload encodes, by `EPC_MEMBERS`; a signature, where a signing place
 * asks another role (0071). A code or a place moved, resized, framed,
 * captioned, styled or shown on a condition reaches nothing, and neither
 * does a signing place put in or taken away, which asks the role it names
 * or no longer asks it.
 *
 * It compares the report's own members. A language's words are not
 * compared: none is an EPC QR code's term or a signing place's role, which
 * report-spec's `NOT_WORDS` names, and no step a change may hold writes
 * one.
 */
import type { Component, EpcPayloadFields, EpcQrCodeComponent, ReportDefinition } from '@formancy/report-spec'
import { walkComponents } from '@formancy/report-spec'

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

/** What an edit reaches, named and never quoted: the part, or the component by its id and what became of it. */
export type Reach =
  | { readonly reaches: 'paymentPart' }
  | { readonly reaches: 'eInvoice' }
  | { readonly reaches: 'epcQrCode'; readonly id: string; readonly change: 'inserted' | 'removed' | 'terms' }
  | { readonly reaches: 'signingPlace'; readonly id: string }

/**
 * What changed between `before` and `after`, two reports the validator
 * accepted, that reaches a payment or a signature: the payment part, then
 * the e-invoice, then each EPC QR code taken away or whose terms changed,
 * in `before`'s order, each put in, in `after`'s, then each signing place
 * that asks another role, in `before`'s. Nothing where nothing does.
 *
 * Each is compared by value, never by identity, since an edit hands back
 * the validator's copy, and a component by its id, which is unique in a
 * valid report: a code taken away and another put in under its id is one
 * code whose terms are compared, and a code put in under a new id where
 * another was taken away is two, one taken away and one put in.
 */
export function reachChanges(before: ReportDefinition, after: ReportDefinition): readonly Reach[] {
  const reached: Reach[] = []
  if (!same(before.paymentPart, after.paymentPart)) reached.push({ reaches: 'paymentPart' })
  if (!same(before.eInvoice, after.eInvoice)) reached.push({ reaches: 'eInvoice' })
  const [codesBefore, codesAfter] = [byId(before, 'epcQrCode'), byId(after, 'epcQrCode')]
  for (const [id, code] of codesBefore) {
    const now = codesAfter.get(id)
    if (now === undefined) reached.push({ reaches: 'epcQrCode', id, change: 'removed' })
    else if (EPC_TERMS.some((term) => !same(code[term], now[term]))) reached.push({ reaches: 'epcQrCode', id, change: 'terms' })
  }
  for (const id of codesAfter.keys()) if (!codesBefore.has(id)) reached.push({ reaches: 'epcQrCode', id, change: 'inserted' })
  const placesAfter = byId(after, 'signingPlace')
  for (const [id, place] of byId(before, 'signingPlace')) {
    const now = placesAfter.get(id)
    if (now !== undefined && now.signer !== place.signer) reached.push({ reaches: 'signingPlace', id })
  }
  return reached
}

/** Every component of `kind` in `report`, by its id, in document order. */
function byId<K extends 'epcQrCode' | 'signingPlace'>(report: ReportDefinition, kind: K): ReadonlyMap<string, Extract<Component, { kind: K }>> {
  const found = new Map<string, Extract<Component, { kind: K }>>()
  for (const { component } of walkComponents(report)) if (component.kind === kind) found.set(component.id, component as Extract<Component, { kind: K }>)
  return found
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
