/**
 * What the editor says of a model's change (0095), outside its rows: the
 * sentence a run that ended without an answer says, the one an answer
 * says, what a proposal never changes, said first, and the notes under
 * the rows. Words alone: what a run holds, and what may be pressed, are
 * change-review.ts's, and each row change-rows.ts's.
 */
import type { CHANGE_COMMANDS, ChangeProposal, ChangeRefusal, ChangeResult, RefusedStep } from '@formancy/report-ai'
import type { Reach } from '@formancy/report-core'
import { stepNumber } from './change-rows.js'
import { kindLabel } from './labels.js'
import { languageName } from './languages.js'
import type { PartKind } from './model.js'
import type { MessageId } from './text.js'
import type { TranslationWords } from './translation-words.js'

/** A command report-ai never offers because it changes the QR-bill, the e-invoice or the account they share. */
type PartCommand = { readonly [N in keyof typeof CHANGE_COMMANDS]: (typeof CHANGE_COMMANDS)[N] extends 'parts' ? N : never }[keyof typeof CHANGE_COMMANDS]

/**
 * What each command of the payment part's and the e-invoice's would
 * change: a table over report-ai's, so that one it adds to the group does
 * not compile until it is said here.
 */
const PART_WHAT: { readonly [C in PartCommand]: MessageId } = {
  putPaymentPart: 'change.what.paymentPart',
  updatePaymentPart: 'change.what.paymentPart',
  removePaymentPart: 'change.what.paymentPart',
  putEInvoice: 'change.what.eInvoice',
  updateEInvoice: 'change.what.eInvoice',
  removeEInvoice: 'change.what.eInvoice',
  setPaymentAccount: 'change.what.paymentAccount',
}

/** What a run that ended before it was asked says: a description blank or too long, a request past its bound, or accounts it could not read within theirs. */
function notAsked(refusal: ChangeRefusal, { t, number }: TranslationWords): string {
  switch (refusal.code) {
    case 'no-description':
      return t('change.status.blank')
    case 'description-too-long':
      return t('change.status.tooLong', { length: number.format(refusal.length), max: number.format(refusal.max) })
    case 'request-too-large':
      return t('change.status.tooLarge', { bytes: number.format(refusal.bytes), max: number.format(refusal.max) })
    case 'accounts-unread':
      return t('change.status.unread', { max: number.format(refusal.max) })
  }
}

/**
 * What a run that ended without an answer says. A switch over every
 * ending, so that one report-ai's run gains, and is given no sentence
 * here, does not compile (formancy.ai 0161).
 */
export function changeEnded(result: Extract<ChangeResult, { readonly ok: false }>, words: TranslationWords): string {
  const { t } = words
  switch (result.ended) {
    case 'gave-up':
      return t('change.status.gaveUp', { count: result.attempts })
    case 'stopped':
      return t('change.status.stopped')
    case 'unreachable':
      return result.reason === undefined ? t('change.status.unreachableNoReason') : t('change.status.unreachable', { reason: result.reason })
    case 'busy':
      return t('change.status.busy')
    case 'declined':
      // askChecked ends a decline with the reason the model gave, never without.
      return t('change.status.declined', { reason: result.reason as string })
    case 'not-asked':
      return notAsked(result.refusal, words)
  }
}

/** How many rows are ready, and, where a toggle took accepted rows out with the one it left out, which: or, with no row, that none can be applied. */
export function changeAnswered(proposal: ChangeProposal, fell: readonly string[], { t, list }: TranslationWords): string {
  if (proposal.rows.length === 0) return t('change.status.noneHeld')
  const ready = t('change.status.ready', { count: proposal.rows.length })
  if (fell.length === 0) return ready
  return `${ready} ${t('change.status.fell', { list: list.format(fell.map((key) => t('change.step', { n: stepNumber(key) }))) })}`
}

/** Whether `refused` would change what a proposal never changes: whom a payment reaches or a signature is asked of, or a part only a person edits. */
const reaching = (refused: RefusedStep): boolean => refused.reason === 'reaching' || (refused.reason === 'not-offered' && refused.group === 'parts')

/**
 * What a proposal never changes, a sentence for each step that would
 * change it, in the answer's order: what it would change -- by its outline
 * label, `label` giving it where the report holds it, else by its kind and
 * its id -- and that a person changes it in its own fields.
 */
export function changeReaching(refused: readonly RefusedStep[], label: (id: string) => string | undefined, words: TranslationWords): string[] {
  const { t, list } = words
  const name = (id: string, kind?: PartKind): string =>
    label(id) ?? (kind === undefined ? t('change.quoted', { text: id }) : t('change.unlabelled', { kind: kindLabel(kind, t), id }))
  const what = (reach: Reach): string => {
    switch (reach.reaches) {
      case 'paymentPart':
        return t('change.what.paymentPart')
      case 'eInvoice':
        return t('change.what.eInvoice')
      case 'printedAccount':
        return t('change.what.account', { name: name(reach.id) })
      case 'epcQrCode':
      case 'qrCode':
        return name(reach.id, reach.reaches)
      case 'signingPlace':
        return t('change.what.signingPlace', { name: name(reach.id, 'signingPlace') })
      case 'signers':
        return t('change.what.signers', { role: reach.role })
    }
  }
  return refused.filter(reaching).map((step) => {
    // A step refused as not offered for its group names a command of that group.
    const whats = step.reason === 'reaching' ? step.reaches.map(what) : [t(PART_WHAT[(step.step as { readonly command: PartCommand }).command])]
    return t('change.reaching', { step: t('change.step', { n: stepNumber(step.key) }), what: list.format([...new Set(whats)]) })
  })
}

/**
 * The notes under the rows, a sentence each: every step refused for
 * another reason than what it would change, with the sentence that
 * refused it, report-core's and report-ai's English in every editor
 * language; then, where a row stands, what each language the report
 * declares would lack with the accepted rows applied, `held` their hold,
 * counted as report-core's `missingWords` counts it.
 */
export function changeNotes(proposal: ChangeProposal, held: ChangeProposal, words: TranslationWords): string[] {
  const { t, locale } = words
  const notes = proposal.refused
    .filter((refused) => !reaching(refused))
    .map(({ key, message }) => t('change.refused', { step: t('change.step', { n: stepNumber(key) }), reason: message }))
  if (proposal.rows.length === 0) return notes
  for (const { locale: tag, missing } of held.languages) {
    const count = missing.paymentPart.length + missing.rest.length
    notes.push(t(count === 0 ? 'change.lacksNothing' : 'change.lacks', { language: languageName(tag, locale), count }))
  }
  return notes
}
