/**
 * What somebody in an office is asked about a payment on the page (0135):
 * the account it reaches, whose it is, and the words beside it, of a
 * QR-bill, an EPC QR code or an e-invoice, and never how its amount, its
 * payer or its reference are read.
 *
 * An account is no field like another. A digit swapped pays somebody else
 * or nobody, an account of the other kind takes the reference with it
 * (`payment-part.ts`), and one at another bank has another BIC. So what is
 * typed is checked while it is typed, in words for somebody who has a bank
 * statement and no rule in front of them, and what else changes with it is
 * said before it counts, read off the report the edit would leave. Whether
 * the report takes it is report-core's answer, asked by the very command
 * `setAccount` runs.
 */
import { tryEdit, updatePaymentPart } from '@formancy/report-core'
import type { Command } from '@formancy/report-core'
import {
  checkEpcBic,
  checkEpcIban,
  checkIbanCheckDigits,
  checkQrBillAccount,
  EPC_BENEFICIARY_RULE,
  EPC_INFORMATION_RULE,
  EPC_TEXT_RULE,
  epcPairing,
  ibanLength,
  QR_BILL_ADDRESS_RULES,
  QR_BILL_MESSAGE_RULE,
} from '@formancy/report-spec'
import type { Inline, ReportDefinition } from '@formancy/report-spec'
import { DONE } from './model-actions.js'
import type { EditorOutcome } from './model-actions.js'
import type { PropertyField } from './model-properties.js'
import type { ReportLevelPart, Selection } from './model.js'
import type { PartLent } from './part-actions.js'
import { followed, followers, inFours, placeAt, plainAccount } from './payment-places.js'
import type { Followed, PaymentPlace } from './payment-places.js'
import { propertyChange, propertyTarget } from './properties.js'
import type { PropertyTarget } from './properties.js'
import type { EditorLocale, EditorText, MessageId } from './text.js'
import { editorWords } from './words.js'
import type { EditorWords } from './words.js'

/** A new account as a person gives it. */
export interface AccountAnswer {
  /** The account, as it was typed or pasted. */
  readonly account: string
  /** The BIC of its bank, where it is asked for. */
  readonly bic?: string
  /** The QR reference an ordinary IBAN took with it before, for a QR-IBAN to have back in place of SIX's example. */
  readonly reference?: readonly Inline[]
}

/** What an answer would do to the account of what is selected. */
export interface AccountCheck {
  /** The account as it stands, in fours. */
  readonly now: string
  /** What was typed, in fours. */
  readonly typed: string
  /** Whether it is the account that stands there, however it was spaced. */
  readonly same: boolean
  /** Why it cannot be taken; null where it can. */
  readonly wrong: string | null
  /** Whether it is only not long enough yet, which nobody is told while they type. */
  readonly unfinished: boolean
  /** The BIC as it stands, "" for none, where the account is at another bank and its own is asked for, and what is wrong with the one given; null where none is asked. */
  readonly bic: { readonly now: string; readonly wrong: string | null } | null
  /** What else changes with it, each a sentence. */
  readonly says: readonly string[]
  /** What becomes of a bill's QR reference: it goes with a QR-IBAN, SIX's example comes with one, or the one given comes back; null for nothing. */
  readonly reference: 'goes' | 'example' | 'back' | null
  /** Whether `setAccount` takes the answer as it stands. */
  readonly ready: boolean
}

/** What the words of a payment are, by the field's key, in the order they are asked: an amount, a payer, a reference and a language are the template's. */
const ASKED: { readonly [K in ReportLevelPart | 'epcQrCode']: readonly string[] } = {
  paymentPart: ['/creditor/name', '/creditor/street', '/creditor/buildingNumber', '/creditor/postalCode', '/creditor/town', '/message'],
  eInvoice: ['/payment/bic', '/payment/accountName'],
  epcQrCode: ['/beneficiary', '/bic', '/text', '/information'],
}

/** Whether `key` is the term `term`, or one of its runs. */
const within = (key: string, term: string): boolean => key === term || key.startsWith(`${term}/`)

/**
 * The fields of the payment `of` that are asked beside the page, its
 * account apart: each the very field the properties have. A code that holds
 * a reference holds no words beside it (EPC 2.2), and is asked for none.
 */
export function askedPayment(of: ReportLevelPart | 'epcQrCode', fields: readonly PropertyField[]): readonly PropertyField[] {
  const referred = fields.some(({ key, value }) => within(key, '/reference') && value !== '')
  return ASKED[of].filter((term) => !(referred && term === '/text')).flatMap((term) => fields.filter(({ key }) => within(key, term)))
}

/** How many characters each term asked beside the page may hold, and whether it may be empty. */
const HOLDS: readonly (readonly [term: string, rule: { readonly max: number; readonly required?: boolean }])[] = [
  ['/creditor/name', QR_BILL_ADDRESS_RULES.name],
  ['/creditor/street', QR_BILL_ADDRESS_RULES.street],
  ['/creditor/buildingNumber', QR_BILL_ADDRESS_RULES.buildingNumber],
  ['/creditor/postalCode', QR_BILL_ADDRESS_RULES.postalCode],
  ['/creditor/town', QR_BILL_ADDRESS_RULES.town],
  ['/message', QR_BILL_MESSAGE_RULE],
  ['/beneficiary', { ...EPC_BENEFICIARY_RULE, required: true }],
  ['/text', EPC_TEXT_RULE],
  ['/information', EPC_INFORMATION_RULE],
]

/** Why the words `typed` of the term keyed `key` were not taken, for somebody who knows no rule of it: empty, too long, or a character it cannot hold. */
export function termProblem(key: string, typed: string, t: EditorText): string {
  if (within(key, '/bic') || within(key, '/payment/bic')) return t(checkEpcBic(typed).ok ? 'payment.bicCountry' : 'payment.bicShape')
  const rule = HOLDS.find(([term]) => within(key, term))?.[1]
  if (typed.trim() === '') return t('payment.empty')
  return rule !== undefined && [...typed].length > rule.max ? t('payment.tooLong', { max: rule.max }) : t('payment.characters')
}

/** Why `iban`, capitals without spaces, is no account anywhere: null where it may be one. */
function misread(iban: string, t: EditorText): { readonly wrong: string; readonly unfinished?: boolean } | null {
  const length = ibanLength(iban.slice(0, 2))
  if (iban.length < 2) return { wrong: t('payment.short'), unfinished: true }
  if (length === undefined) return { wrong: t('payment.notIban') }
  if (iban.length < length) return { wrong: t('payment.short'), unfinished: true }
  if (iban.length > length) return { wrong: t('payment.long') }
  return checkIbanCheckDigits(iban).ok ? null : { wrong: t('payment.digits') }
}

/** Why `iban`, an account somewhere, is none this payment may have: null where it may be. */
function misplaced(report: ReportDefinition, selection: Selection, iban: string, t: EditorText): string | null {
  const billed = 'part' in selection && selection.part === 'paymentPart'
  // An e-invoice's account is its bill's too (0044).
  if ((billed || report.eInvoice !== undefined) && report.paymentPart !== undefined && !/^(CH|LI)/.test(iban)) return t('payment.country')
  if (billed || checkEpcIban(iban).ok) return null
  const swiss = checkQrBillAccount(iban)
  return t(swiss.ok && swiss.value.qrIban ? 'payment.qrIbanHere' : 'payment.notSepa')
}

/**
 * Whether the BIC of `iban`'s bank is asked for. No rule holds a BIC to an
 * account but by its country, and a transfer by the old one goes astray: so
 * it is asked with every account at another bank. The bank's own code
 * stands after the country and the check digits, eight digits of it in
 * Germany, where it is longest; where it is shorter, it is asked for
 * another account of one bank too, which costs a glance.
 */
function asksBic({ terms, takesBic }: PaymentPlace, iban: string): boolean {
  if (!takesBic) return false
  if (terms.bic === undefined) return epcPairing(iban, null).length > 0
  return plainAccount(terms.account ?? '').slice(4, 12) !== iban.slice(4, 12)
}

/** What is wrong with `bic` for `iban`; null for nothing, and for one not given yet. */
function wrongBic(bic: string, iban: string, t: EditorText): string | null {
  if (bic === '') return null
  if (!checkEpcBic(bic).ok) return t('payment.bicShape')
  return epcPairing(iban, bic).length === 0 ? null : t('payment.bicCountry')
}

/** Where the account of each payment is kept, by what selects it. */
const accountKey = (selection: Selection): string => ('part' in selection ? (selection.part === 'paymentPart' ? '/account' : '/payment/iban') : '/iban')

/** The command that writes `iban`, and `bic` where one is given, into the payment `selection` names and all that names it with it; and which reference went, came or came back. */
function accountChange(
  report: ReportDefinition,
  selection: Selection,
  iban: string,
  bic: string | null,
  reference: readonly Inline[] | undefined,
): { readonly command: Command<object>; readonly reference: AccountCheck['reference'] } {
  const change = propertyChange(report, propertyTarget(report, selection) as PropertyTarget, accountKey(selection), [{ kind: 'text', text: inFours(iban) }])
  const kept = reference !== undefined
  const became = change.said === 'status.changedToIban' ? 'goes' : change.said !== 'status.changedToQrIban' ? null : kept ? 'back' : 'example'
  const command: Command<object> = (before) => {
    const paid = change.command(before)
    const referred = paid.ok && became === 'back' && kept ? updatePaymentPart(paid.report, { reference }) : paid
    if (!referred.ok || bic === null) return referred
    return followed((r) => (placeAt(r, selection) as PaymentPlace).write('bic', bic)(r), selection)(referred.report)
  }
  return { command, reference: became }
}

/** What is said of a bill's QR reference as its account is changed. */
const REFERENCE: { readonly [R in NonNullable<AccountCheck['reference']>]: MessageId } = {
  goes: 'payment.toIban',
  example: 'payment.toQrIban',
  back: 'payment.referenceBack',
}

/** What follows an account, as a sentence names it. */
const FOLLOWED: { readonly [F in Followed]: MessageId } = {
  bill: 'payment.with.bill',
  eInvoice: 'payment.with.eInvoice',
  code: 'payment.with.code',
  lines: 'payment.with.lines',
}

/** What `answer` would do to the account of what `selection` names in `report`, said in `locale`; null where it names none, or one the data gives. */
export function checkAccount(report: ReportDefinition, selection: Selection | null, answer: AccountAnswer, locale: EditorLocale): AccountCheck | null {
  const place = selection === null ? undefined : placeAt(report, selection)
  if (selection === null || place?.terms.account === undefined) return null
  const { t, list } = editorWords(locale)
  const [now, iban] = [place.terms.account, plainAccount(answer.account)]
  const held = {
    now: inFours(now),
    typed: inFours(iban),
    same: plainAccount(now) === iban,
    wrong: null,
    unfinished: false,
    bic: null,
    says: [],
    reference: null,
    ready: false,
  }
  if (held.same) return held
  const no = misread(iban, t)
  if (no !== null) return { ...held, ...no }
  const misfit = misplaced(report, selection, iban, t)
  if (misfit !== null) return { ...held, wrong: misfit }
  const given = (answer.bic ?? '').replaceAll(/\s+/g, '').toUpperCase()
  const bic = asksBic(place, iban) ? { now: place.terms.bic ?? '', wrong: wrongBic(given, iban, t) } : null
  if (bic !== null && (given === '' || bic.wrong !== null)) return { ...held, bic }
  const change = accountChange(report, selection, iban, bic === null ? null : given, answer.reference)
  const outcome = tryEdit(report, (draft) => void draft.apply(change.command))
  if (!outcome.ok) return { ...held, bic, wrong: t('payment.refused') }
  const along = followers(report, outcome.report, selection).map((what) => t(FOLLOWED[what]))
  return {
    ...held,
    bic,
    reference: change.reference,
    says: [
      ...(change.reference === null ? [] : [t(REFERENCE[change.reference])]),
      ...(along.length === 0 ? [] : [t('payment.along', { places: list.format(along) })]),
    ],
    ready: true,
  }
}

/** Writes the account `answer` gives into the payment that is selected and all that names it, one undo step; refused where `checkAccount` does not find it ready. */
export function setAccount(lent: PartLent, { t, locale }: EditorWords, answer: AccountAnswer): EditorOutcome {
  const { report } = lent.current()
  const { selection } = lent.local()
  const check = checkAccount(report, selection, answer, locale)
  if (check === null || selection === null) return lent.refuse('not-found', t('payment.refused'))
  if (check.same) return DONE
  if (!check.ready) return lent.refuse('invalid-value', check.wrong ?? check.bic?.wrong ?? t('payment.bicAsked'))
  const bic = check.bic === null ? null : (answer.bic ?? '').replaceAll(/\s+/g, '').toUpperCase()
  return lent.applyEdit(
    {
      command: accountChange(report, selection, plainAccount(answer.account), bic, answer.reference).command,
      step: { do: 'change', field: { id: 'field.iban' } },
      announce: 'status.accountTaken',
      then: () => selection,
    },
    () => '',
  )
}
