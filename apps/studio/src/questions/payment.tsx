/**
 * What a payment on the page asks (0135): the account it reaches, whose it
 * is, and the words beside it, for a QR-bill, an EPC QR code and an
 * e-invoice. What each bill reads from its data -- the amount, the payer,
 * the reference -- is the template's, and says so.
 */
import type { ReactElement } from 'react'
import { askedPayment, checkAccount, editorText, termProblem } from '@formancy/report-builder-core'
import type { EditorState, PropertyField, ReportEditor, ReportLevelPart, Selection } from '@formancy/report-builder-core'
import { EditorField } from '@formancy/report-builder-react'
import { componentAt, QR_BILL_EXAMPLE } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import { useStudioText } from '../text/text.js'
import type { StudioMessage } from '../text/en.js'
import { Account } from './account.js'
import type { KeptProps } from './account.js'
import { paymentKey } from './draft.js'
import { Elsewhere } from './elsewhere.js'

/** What each term is called for somebody who knows whose account it is, by the start of its field's key. */
const CALLED: readonly (readonly [start: string, words: StudioMessage])[] = [
  ['/creditor/name', 'payment.name'],
  ['/creditor/street', 'payment.street'],
  ['/creditor/buildingNumber', 'payment.number'],
  ['/creditor/postalCode', 'payment.postcode'],
  ['/creditor/town', 'payment.town'],
  ['/beneficiary', 'payment.name'],
  ['/payment/accountName', 'payment.name'],
  ['/bic', 'payment.bic'],
  ['/payment/bic', 'payment.bic'],
  ['/message', 'payment.message'],
  ['/text', 'payment.message'],
  ['/information', 'payment.note'],
]

const termOf = (key: string): readonly [start: string, words: StudioMessage] =>
  CALLED.find(([start]) => key === start || key.startsWith(`${start}/`)) ?? [key, 'payment.name']

/** What the payment does not ask, and where that comes from. */
function restOf(report: ReportDefinition, selection: Selection): StudioMessage {
  if ('id' in selection) {
    const code = componentAt(report, selection.id)?.component
    return code?.kind === 'epcQrCode' && code.reference !== undefined ? 'payment.restCode' : 'payment.restAmount'
  }
  if (selection.part === 'eInvoice') return 'payment.restInvoice'
  const reference = report.paymentPart?.reference
  if (reference === undefined) return 'payment.restPlain'
  const [run] = reference
  return run?.kind === 'text' && run.text === QR_BILL_EXAMPLE.reference ? 'payment.restExample' : 'payment.rest'
}

export function Payment({
  editor,
  state,
  report,
  selection,
  of,
  label,
  wrong,
  openSettings,
  kept,
  keep,
}: {
  readonly editor: ReportEditor
  readonly state: EditorState
  readonly report: ReportDefinition
  readonly selection: Selection
  readonly of: ReportLevelPart | 'epcQrCode'
  readonly label: string
  /** What is wrong with it, in the editor's own sentences. */
  readonly wrong: ReactElement | null
  readonly openSettings: () => void
} & KeptProps): ReactElement {
  const { t, locale } = useStudioText()
  const terms = new Map<string, { readonly words: StudioMessage; readonly fields: PropertyField[] }>()
  // While the new bank's BIC is asked with its account, the old bank's is not shown under it.
  const draft = kept.drafts.get(paymentKey(selection))
  const asksBank = draft !== undefined && checkAccount(report, selection, draft, locale)?.bic != null
  for (const field of askedPayment(of, state.properties.fields)) {
    const [start, words] = termOf(field.key)
    if (asksBank && words === 'payment.bic') continue
    terms.set(start, { words, fields: [...(terms.get(start)?.fields ?? []), field] })
  }
  return (
    <form className="asked payment" aria-label={label} onSubmit={(event) => event.preventDefault()}>
      {wrong}
      <Account editor={editor} selection={selection} report={report} kept={kept} keep={keep} />
      <div className="terms">
        {[...terms].map(([start, { words, fields }]) => (
          <div key={start} className="term" data-term={start.split('/').at(-1)}>
            {fields.map((field, at) =>
              field.kind === 'text' ? (
                <EditorField
                  key={field.key}
                  editor={editor}
                  field={{
                    ...field,
                    label: at === 0 ? t(words) : t('payment.further', { name: t(words) }),
                    ...(field.error === undefined ? {} : { error: termProblem(field.key, String(field.value), editorText(locale)) }),
                  }}
                />
              ) : (
                // A value among the words, or a term the data gives: read, and changed where the template is built.
                <p key={field.key} className="aside">
                  {t('payment.then', { value: field.options?.find(({ value }) => value === field.value)?.label ?? field.label })}
                </p>
              ),
            )}
          </div>
        ))}
      </div>
      <Elsewhere says={t(restOf(report, selection))} openSettings={openSettings} />
    </form>
  )
}
