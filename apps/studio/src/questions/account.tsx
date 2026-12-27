/**
 * The account a payment on the page reaches (0135), typed from a bank
 * statement by somebody who does it once in years. It is no field that
 * writes as it is typed: what is typed is checked at every key and told
 * where it is wrong, and before it counts the old and the new stand one
 * over the other, in fours as a statement prints them, with what goes with
 * the old, and the new bank's BIC asked where the payment names one.
 *
 * Enter leads to the button and does not press it, so that a paste and a
 * return never change whom every invoice pays before anybody has read it.
 * One press takes it, in one undo step. What is typed is kept by the page
 * until it is taken or given up (`draft.ts`).
 */
import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent, ReactElement } from 'react'
import { checkAccount, editorText } from '@formancy/report-builder-core'
import type { ReportEditor, Selection } from '@formancy/report-builder-core'
import type { ReportDefinition } from '@formancy/report-spec'
import { useStudioText } from '../text/text.js'
import { paymentKey, withDraft } from './draft.js'
import type { AccountDraft, Kept } from './draft.js'

export interface KeptProps {
  /** What was typed and waits, and what a QR-IBAN may have back. */
  readonly kept: Kept
  readonly keep: (kept: Kept) => void
}

/** What is wrong with a field, said once the keyboard has left it or the button was pressed. */
function Said({ id, says }: { readonly id: string; readonly says: string | null }): ReactElement | null {
  return says === null ? null : (
    <p id={id} role="alert" className="wrong" data-severity="error">
      {says}
    </p>
  )
}

export function Account({
  editor,
  selection,
  report,
  kept,
  keep,
}: {
  readonly editor: ReportEditor
  readonly selection: Selection
  readonly report: ReportDefinition
} & KeptProps): ReactElement {
  const { t, locale } = useStudioText()
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const bank = useRef<HTMLInputElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const answers = useRef<HTMLDivElement>(null)
  /** What the keyboard has left: something half typed is told so then, and not at its third letter. */
  const [left, setLeft] = useState<'account' | 'bic' | null>('account')
  const key = paymentKey(selection)
  const draft = kept.drafts.get(key) ?? null
  const type = (next: Partial<AccountDraft>): void => {
    setLeft(null)
    keep(withDraft(kept, key, { account: draft?.account ?? '', bic: draft?.bic ?? '', ...next }))
  }
  const answer = { account: draft?.account ?? '', bic: draft?.bic ?? '', ...(kept.reference === undefined ? {} : { reference: kept.reference }) }
  const check = checkAccount(report, selection, answer, locale)
  const changing = draft !== null && check?.same === false
  const shows = changing && check.wrong === null
  // What is to be read and pressed grows under the field, past the list's edge: it is brought into sight, the buttons and all.
  const grown = `${shows} ${check?.bic === null} ${check?.says.length}`
  useEffect(() => {
    if (shows) answers.current?.scrollIntoView?.({ block: 'nearest' })
  }, [grown, shows])
  if (check === null) return <p className="aside">{t('payment.fromData')}</p>
  const wrong = changing && (!check.unfinished || left === 'account') ? check.wrong : null
  const lacks = shows && check.bic !== null && answer.bic.trim() === ''
  const wrongBic = left !== 'bic' ? null : lacks ? editorText(locale)('payment.bicAsked') : (check.bic?.wrong ?? null)
  const giveUp = (): void => {
    keep(withDraft(kept, key, null))
    setLeft(null)
    input.current?.focus()
  }
  const take = (): void => {
    if (!check.ready) {
      setLeft('bic')
      bank.current?.focus()
      return
    }
    if (!editor.dispatch({ type: 'setAccount', ...answer }).ok) return
    const reference = check.reference === 'goes' ? report.paymentPart?.reference : undefined
    keep({ ...withDraft(kept, key, null), ...(reference === undefined ? {} : { reference }) })
    input.current?.focus()
  }
  /** Enter in a field goes on to what is asked next, and presses nothing. */
  const goOn = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key !== 'Enter') return
    event.preventDefault()
    if (!shows) setLeft('account')
    else if (check.ready) button.current?.focus()
    else if (event.currentTarget === bank.current) setLeft('bic')
    else bank.current?.focus()
  }
  return (
    <div
      className="account"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || draft === null) return
        event.stopPropagation()
        giveUp()
      }}
    >
      <label htmlFor={id}>{t('payment.iban')}</label>
      <input
        ref={input}
        id={id}
        type="text"
        value={draft?.account ?? check.now}
        autoComplete="off"
        spellCheck={false}
        aria-invalid={wrong === null ? undefined : true}
        aria-describedby={wrong === null ? undefined : `${id}-wrong`}
        onChange={(event) => type({ account: event.target.value })}
        onBlur={() => setLeft('account')}
        onKeyDown={goOn}
      />
      <Said id={`${id}-wrong`} says={wrong} />
      <div {...(shows ? { className: 'account-change', role: 'group', 'aria-label': t('payment.change') } : {})}>
        {/* There from the start, so that a screen reader is told what comes into it. */}
        <div aria-live="polite">
          {!shows ? null : (
            <dl>
              <dt>{t('payment.before')}</dt>
              <dd>{check.now}</dd>
              <dt>{t('payment.after')}</dt>
              <dd>{check.typed}</dd>
            </dl>
          )}
        </div>
        {!shows || check.bic === null ? null : (
          <div className="account-bank">
            <label htmlFor={`${id}-bic`}>{t('payment.bicNew')}</label>
            <input
              ref={bank}
              id={`${id}-bic`}
              type="text"
              value={answer.bic}
              autoComplete="off"
              spellCheck={false}
              aria-invalid={wrongBic === null ? undefined : true}
              aria-describedby={`${wrongBic === null ? '' : `${id}-bic-wrong `}${id}-bic-where`}
              onChange={(event) => type({ bic: event.target.value })}
              onBlur={(event) => {
                if (event.target.value.trim() !== '') setLeft('bic')
              }}
              onKeyDown={goOn}
            />
            <Said id={`${id}-bic-wrong`} says={wrongBic} />
            <small id={`${id}-bic-where`}>{t('payment.bicWhere')}</small>
          </div>
        )}
        <div aria-live="polite">
          {check.says.map((says) => (
            <p key={says}>{says}</p>
          ))}
        </div>
        {!shows ? null : (
          <div ref={answers} className="account-answers">
            <button
              ref={button}
              type="button"
              className="tool"
              data-first="true"
              aria-disabled={check.ready ? undefined : true}
              // The Enter that led here, still held down, is no press.
              onKeyDown={(event) => {
                if (event.repeat) event.preventDefault()
              }}
              onClick={take}
            >
              {t('payment.take')}
            </button>
            <button type="button" className="tool" onClick={giveUp}>
              {t('payment.keep')}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
