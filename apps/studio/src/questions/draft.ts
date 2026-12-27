/**
 * What was typed of an account and is not taken yet (0135). It stands
 * nowhere on the page, so it is kept while its part is closed, another view
 * is open or another template is shown, and the list and the page say that
 * it waits: whoever was called to the telephone would otherwise print the
 * old account and believe it was the new one.
 */
import { checkAccount } from '@formancy/report-builder-core'
import type { AccountLine, EditorLocale, Selection } from '@formancy/report-builder-core'
import type { Inline, ReportDefinition } from '@formancy/report-spec'
import type { StudioMessage } from '../text/en.js'

/** An account typed, and the BIC typed with it. */
export interface AccountDraft {
  readonly account: string
  readonly bic: string
}

/** What one template keeps of a visit: the accounts typed and not taken, by the payment, and the QR reference that went with a QR-IBAN. */
export interface Kept {
  readonly drafts: ReadonlyMap<string, AccountDraft>
  readonly reference?: readonly Inline[]
}

export const NOTHING_KEPT: Kept = { drafts: new Map() }

/** A payment by what selects it. */
export const paymentKey = (selection: Selection): string => ('part' in selection ? selection.part : `id ${selection.id}`)

/** `kept` with the draft of the payment `key` replaced, or let go for null. */
export function withDraft(kept: Kept, key: string, draft: AccountDraft | null): Kept {
  const drafts = new Map(kept.drafts)
  if (draft === null) drafts.delete(key)
  else drafts.set(key, draft)
  return { ...kept, drafts }
}

/** Whether an account typed for the payment `selection` waits: there is one, and it is not the one that stands there. */
export function waits(report: ReportDefinition, kept: Kept, selection: Selection, locale: EditorLocale): boolean {
  const draft = kept.drafts.get(paymentKey(selection))
  if (draft === undefined || draft.account.trim() === '') return false
  return checkAccount(report, selection, draft, locale)?.same === false
}

/** Whether any account typed in the template waits. */
export function anyWaits(report: ReportDefinition, kept: Kept, locale: EditorLocale): boolean {
  return [...kept.drafts.keys()].some((key) =>
    waits(report, kept, key.startsWith('id ') ? { id: key.slice(3) } : { part: key as 'paymentPart' | 'eInvoice' }, locale),
  )
}

/** What is said of a line that prints a payment's account or BIC, in the list and over the page. */
export const lineSays = ({ prints, differs }: AccountLine): StudioMessage =>
  prints === 'account' ? (differs ? 'payment.lineDiffers' : 'payment.line') : differs ? 'payment.lineDiffersBic' : 'payment.lineBic'
