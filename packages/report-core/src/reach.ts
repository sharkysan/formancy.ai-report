/**
 * Whom a change reaches (0095): whether an edit changes whom a payment
 * reaches or of whom a signature is asked, decided once, by comparing the
 * report an edit found with the report it left, so that a model's proposal
 * can refuse such a step and a person can be told of it first.
 *
 * A payment is reached where the payment part or the e-invoice changes,
 * each compared whole; where an EPC QR code is put in or taken away, a
 * duplicate among them, where one changes a payment term, what its payload
 * encodes, by `EPC_MEMBERS`, and where its effective condition changes
 * (`reach-held.ts`), so that a code is never hidden by a change; and where
 * a payment reads what changed (`reach-reads.ts`): an aggregate its
 * members read, to the end of the chain, or a parameter they read, whose
 * default prints where a host supplies none, declared otherwise, and the
 * e-invoice whose totals it reads, which is reached where what its lines
 * are read from or what the page prints of its totals changes too. A QR
 * code is reached the same way, its content its terms: report-spec does
 * not refuse a payment's payload in one, and no list of the payloads a
 * scanner pays from is complete, so every QR code is taken for a payment.
 * And in every report, whether it pays or not, a component whose words
 * hold an account, in its own language or any it declares, is reached
 * where it is put in, taken away, written otherwise or shown otherwise
 * (`reach-accounts.ts`).
 *
 * A signature is reached where a signing place asks another role, a role
 * a host maps to a person (0071), and where the people the report asks
 * change: for each role, the effective conditions under which any of its
 * places prints, and those under which a place where it signs prints, a
 * role no place asked before or one no place asks any longer among them;
 * and where a place of the role is restyled, by its own style or a
 * container's, a section's fill around it, or a style they name declared
 * otherwise, since its rule is drawn in its style's colour over that
 * fill, which can hide it. Which of a role's
 * places is which, its places' captions and boxes, and a place to date
 * put in or taken away beside a signature that prints on the same
 * condition are not compared.
 *
 * A code moved, resized, framed, captioned or styled, and a place moved,
 * resized or captioned, reaches nothing where its effective condition
 * stays. It compares the report's own members, and the words of each
 * language it declares only where a component holds an account: none is
 * an EPC QR code's term, a QR code's content or a signing place's role,
 * which report-spec's `NOT_WORDS` names. Nor is a field's contract
 * compared, which a payment may read and which is the host's to state: a
 * step that edits one reaches nothing here.
 */
import type { Component, EpcPayloadFields, EpcQrCodeComponent, ReportDefinition, SigningMark } from '@formancy/report-spec'
import { accountChanges } from './reach-accounts.js'
import type { AccountChange } from './reach-accounts.js'
import { held } from './reach-held.js'
import type { Condition, Held, Placed } from './reach-held.js'
import { readChanges } from './reach-reads.js'
import type { ReadChanges } from './reach-reads.js'
import { same, sameSet } from './same.js'

/**
 * What a member of an EPC QR code is: a `term` where the code's payload
 * encodes it, report-spec's `EpcPayloadFields` -- whom it pays, into which
 * account, how much and against what -- so that a change to it reaches a
 * payment; a `placement` otherwise, a member that names the code or says
 * where and how it prints. A condition is a placement too, compared as
 * part of the code's effective condition.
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
  name: 'placement',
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
 * key, which is the report's own, as an id is, and never a person's name
 * or an account. A code's `terms` and a QR code's `content` are reached
 * where they change or where what they read does, a component that holds
 * an account's `words` where any string it holds does, and either's
 * `condition` where its effective condition, or what that reads, does.
 */
export type Reach =
  | { readonly reaches: 'paymentPart' }
  | { readonly reaches: 'eInvoice' }
  | { readonly reaches: 'printedAccount'; readonly id: string; readonly change: AccountChange }
  | { readonly reaches: 'epcQrCode'; readonly id: string; readonly change: 'inserted' | 'removed' | 'terms' | 'condition' }
  | { readonly reaches: 'qrCode'; readonly id: string; readonly change: 'inserted' | 'removed' | 'content' | 'condition' }
  | { readonly reaches: 'signingPlace'; readonly id: string }
  | { readonly reaches: 'signers'; readonly role: string }

/**
 * What changed between `before` and `after`, two reports the validator
 * accepted, that reaches a payment or a signature: the payment part, then
 * the e-invoice, then each component that holds an account, then each
 * EPC QR code, then each QR code, each of the three taken away or changed
 * in `before`'s order and put in in `after`'s, then each signing place
 * that asks another role, in `before`'s order, then each role whose places
 * changed as `signers` says, or one of whose places was restyled, in
 * `before`'s order, and each no place asked before, in `after`'s. Nothing
 * where nothing does.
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
  const reads = readChanges(before, after, was, is)
  const { invoice, through } = reads
  if (!same(before.paymentPart, after.paymentPart) || through([before.paymentPart], [after.paymentPart])) reached.push({ reaches: 'paymentPart' })
  if (invoice) reached.push({ reaches: 'eInvoice' })
  reached.push(...accountChanges(before, after, was, is, reads).map(({ id, change }) => ({ reaches: 'printedAccount' as const, id, change })))
  reached.push(...codeChanges('epcQrCode', was.epcQrCode, is.epcQrCode, (code) => EPC_TERMS.map((term) => code[term]), reads))
  reached.push(...codeChanges('qrCode', was.qrCode, is.qrCode, (code) => [code.content], reads))
  const restyled = new Set<string>()
  for (const [id, placed] of was.signingPlace) {
    const now = is.signingPlace.get(id)
    if (now === undefined) continue
    if (now.component.signer !== placed.component.signer) reached.push({ reaches: 'signingPlace', id })
    const [look, lookNow] = [lookOf(before, placed), lookOf(after, now)]
    if (!same(look, lookNow) || through([look], [lookNow])) restyled.add(placed.component.signer).add(now.component.signer)
  }
  const [askedBefore, askedAfter] = [signers(was), signers(is)]
  for (const role of new Set([...askedBefore.keys(), ...askedAfter.keys()])) {
    const [then, now] = [askedBefore.get(role) ?? UNASKED, askedAfter.get(role) ?? UNASKED]
    const changed = !sameSet(then.asked, now.asked) || !sameSet(then.signs, now.signs) || through(then.asked, now.asked)
    if (changed || restyled.has(role)) reached.push({ reaches: 'signers', role })
  }
  return reached
}

/**
 * What a signing place prints in, in `report`: its styling, each
 * container's style, style rules and fill and its own, and every style
 * they name as the report declares it. The renderer draws the place's
 * rule and its caption in its style's colour over the fill of each
 * section it stands in (`content.ts`), so a colour or a fill the page's
 * own can hide the place from the person asked to sign it.
 */
function lookOf(report: ReportDefinition, { styling }: Placed): unknown {
  const named = new Set(styling.flatMap(({ style, styleWhen }) => [style, ...(styleWhen ?? []).map((rule) => rule.style)]))
  const declared = [...named].filter((id): id is string => id !== undefined).map((id) => [id, report.styles.find((style) => style.id === id)] as const)
  return { styling, styles: Object.fromEntries(declared) }
}

type CodeKind = 'epcQrCode' | 'qrCode'

/**
 * What became of each code of `kind`, `was` in the report before and `is`
 * after: taken away, its terms -- `termsOf` it -- changed, or else its
 * effective condition, in `was`'s order, each directly or through what it
 * reads; then each put in, in `is`'s.
 */
function codeChanges<K extends CodeKind>(
  kind: K,
  was: ReadonlyMap<string, Placed<Extract<Component, { kind: K }>>>,
  is: ReadonlyMap<string, Placed<Extract<Component, { kind: K }>>>,
  termsOf: (code: Extract<Component, { kind: K }>) => readonly unknown[],
  { through }: ReadChanges,
): readonly Extract<Reach, { reaches: CodeKind }>[] {
  const terms = kind === 'epcQrCode' ? 'terms' : 'content'
  const reached = (id: string, change: 'inserted' | 'removed' | 'terms' | 'content' | 'condition') =>
    ({ reaches: kind, id, change }) as Extract<Reach, { reaches: CodeKind }>
  const found: Extract<Reach, { reaches: CodeKind }>[] = []
  for (const [id, { component, condition }] of was) {
    const now = is.get(id)
    if (now === undefined) {
      found.push(reached(id, 'removed'))
      continue
    }
    const [them, theyNow] = [termsOf(component), termsOf(now.component)]
    if (!same(them, theyNow) || through(them, theyNow)) found.push(reached(id, terms))
    else if (!same(condition, now.condition) || through(condition, now.condition)) found.push(reached(id, 'condition'))
  }
  for (const id of is.keys()) if (!was.has(id)) found.push(reached(id, 'inserted'))
  return found
}

/** Of a role, the effective condition of each of its places, and of each where it signs rather than dates. */
interface Asked {
  readonly asked: readonly Condition[]
  readonly signs: readonly Condition[]
}

const UNASKED: Asked = { asked: [], signs: [] }

/** Whether a place of each mark asks its signer to sign, rather than to date: a table over `SigningMark`, so that a mark added to the format does not compile until it is named. */
const SIGNS: { readonly [M in SigningMark]: boolean } = { signature: true, date: false }

/** Each role the signing places of `components` ask, in document order, with the conditions under which it is asked, and asked to sign. */
function signers(components: Held): ReadonlyMap<string, Asked> {
  const found = new Map<string, { asked: Condition[]; signs: Condition[] }>()
  for (const { component: place, condition } of components.signingPlace.values()) {
    const role = found.get(place.signer) ?? { asked: [], signs: [] }
    role.asked.push(condition)
    if (SIGNS[place.mark]) role.signs.push(condition)
    found.set(place.signer, role)
  }
  return found
}
