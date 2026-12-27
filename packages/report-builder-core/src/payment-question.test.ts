import type { ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { eInvoiceReport } from './image-test-support.js'
import { askedPayment, checkAccount, termProblem } from './payment-question.js'
import type { AccountAnswer, AccountCheck } from './payment-question.js'
import { billedReport, editorOver } from './test-support.js'
import { EDITOR_LOCALES, editorText } from './text.js'
import type { PropertyField } from './model-properties.js'

/**
 * What somebody in an office is told of an account while they type it
 * (0135), before anything is changed: that it is wrong, in words for
 * somebody with a bank statement, and what goes with it.
 */

const t = editorText('en')
const BILL = { part: 'paymentPart' } as const
const QR_IBAN = 'CH44 3199 9123 0008 8901 2'
const IBAN = 'CH93 0076 2011 6238 5295 7'

const check = (account: string, report: ReportDefinition = billedReport(), more: Omit<AccountAnswer, 'account'> = {}): AccountCheck => {
  const found = checkAccount(report, BILL, { account, ...more }, 'en')
  if (found === null) throw new Error('no account')
  return found
}

/** An e-invoice paid by transfer to `iban`, its bank named by a BIC. */
const transferTo = (iban: string): ReportDefinition => {
  const report = eInvoiceReport()
  const payment = { means: '58', iban: [{ kind: 'text' as const, text: iban }], bic: [{ kind: 'text' as const, text: 'COBADEFFXXX' }] }
  return { ...report, eInvoice: { ...report.eInvoice, payment } } as ReportDefinition
}

describe('an account typed', () => {
  // The rule is said by its number -- "ISO 13616: the IBAN modulo 97 is 1"
  // -- where the person has a statement beside them and wants to know that
  // a digit is wrong.
  test('is told to be wrong by what a person can look for', () => {
    expect(check('CH44 3199 9123 0008 8901 3').wrong).toBe(t('payment.digits'))
    expect(check('CH44 3199 9123 0008 8901 21').wrong).toBe(t('payment.long'))
    expect(check('4431999123').wrong).toBe(t('payment.notIban'))
    expect(check('DE89 3704 0044 0532 0130 00').wrong).toBe(t('payment.country'))
  })

  // Told at the second letter that it is wrong, a person looks for a
  // mistake they have not made yet.
  test('is unfinished, and no more, until it is as long as its country’s are', () => {
    for (const typed of ['', 'C', 'CH', 'CH93 0076 2011']) expect([typed, check(typed).unfinished], typed).toEqual([typed, true])
    expect(check(IBAN).unfinished).toBe(false)
  })

  test('is the same however it is spaced and written', () => {
    expect([check('ch4431999123000889012').same, check(QR_IBAN).same, check(IBAN).same]).toEqual([true, true, false])
    expect(check('ch9300762011623852957')).toMatchObject({ now: QR_IBAN, typed: IBAN, wrong: null })
  })

  // An ordinary IBAN takes the QR reference with it, and nobody saw it go.
  test('says what goes with it before it counts, and changes nothing', () => {
    const report = billedReport()
    expect(check(IBAN, report).says).toEqual([t('payment.toIban')])
    expect(check('CH58 3000 0000 0000 0000 0', report).says).toEqual([])
    const { editor, session } = editorOver(report)
    editor.dispatch({ type: 'select', ...BILL })
    expect(session.document()).toEqual(report)
  })

  // Pasted from a letter it begins with its name and ends the sentence, and
  // was told to begin with the letters of a country.
  test('is read as a letter or a statement writes it', () => {
    for (const typed of [`IBAN: ${IBAN}`, `IBAN ${IBAN}.`, 'CH93-0076-2011-6238-5295-7'])
      expect([typed, check(typed).typed, check(typed).wrong]).toEqual([typed, IBAN, null])
  })

  test('is taken with what goes with it, one undo step', () => {
    const { editor, session } = editorOver(billedReport())
    const before = session.document()
    editor.dispatch({ type: 'select', ...BILL })
    expect(editor.dispatch({ type: 'setAccount', account: 'ch9300762011623852957' }).ok).toBe(true)
    expect(session.document().paymentPart).toMatchObject({ account: [{ kind: 'text', text: IBAN }] })
    expect(session.document().paymentPart?.reference).toBeUndefined()
    expect(editor.state().status.text).toBe(t('status.accountTaken'))
    expect(editor.dispatch({ type: 'undo' }).ok).toBe(true)
    expect(session.document()).toEqual(before)
  })

  test('is not taken while something is wrong with it', () => {
    const { editor, session } = editorOver(billedReport())
    editor.dispatch({ type: 'select', ...BILL })
    const before = session.document()
    expect(editor.dispatch({ type: 'setAccount', account: 'CH44 3199 9123 0008 8901 3' })).toMatchObject({ ok: false, message: t('payment.digits') })
    expect(session.document()).toBe(before)
  })

  // The bill's own QR reference went with an ordinary IBAN, and the QR-IBAN
  // typed back over it was given SIX's example: money nobody can match.
  test('of the QR kind has the reference back that went before it', () => {
    const report = billedReport()
    const { reference } = report.paymentPart as NonNullable<ReportDefinition['paymentPart']>
    const { editor, session } = editorOver(report)
    editor.dispatch({ type: 'select', ...BILL })
    editor.dispatch({ type: 'setAccount', account: IBAN })
    expect(check(QR_IBAN, session.document()).says).toEqual([t('payment.toQrIban')])
    const held = { reference: reference as NonNullable<typeof reference> }
    expect(check(QR_IBAN, session.document(), held).says).toEqual([t('payment.referenceBack')])
    expect(editor.dispatch({ type: 'setAccount', account: QR_IBAN, ...held }).ok).toBe(true)
    expect(session.document()).toEqual(report)
  })

  // The BIC stayed the old bank's, in the code and in the e-invoice, once
  // the hint about it had gone.
  test('at another bank is asked its BIC, and taken with it alone', () => {
    const paid = transferTo('DE89 3704 0044 0532 0130 00')
    const ask = (bic?: string) =>
      checkAccount(paid, { part: 'eInvoice' }, { account: 'DE02 1203 0000 0000 2020 51', ...(bic === undefined ? {} : { bic }) }, 'en')
    expect(ask()).toMatchObject({ wrong: null, ready: false, bic: { now: 'COBADEFFXXX', wrong: null } })
    expect(ask('BYLA')?.bic?.wrong).toBe(t('payment.bicShape'))
    expect(ask('POFICHBEXXX')?.bic?.wrong).toBe(t('payment.bicCountry'))
    expect(ask('byladem1001')).toMatchObject({ ready: true, bic: { wrong: null } })
  })

  // Two savings banks of one city share the first five of a German bank
  // code's eight digits: read as a Swiss code is, one was taken for the other.
  test('is told to be at another bank by the whole of a German bank code', () => {
    const asks = (account: string) => checkAccount(transferTo('DE23 3705 0198 0000 0000 01'), { part: 'eInvoice' }, { account }, 'en')?.bic
    expect(asks('DE66 3705 0299 0000 0000 01')).not.toBeNull()
    expect(asks('DE93 3705 0198 0000 0000 02')).toBeNull()
  })

  // "This IBAN cannot be used here" sent somebody to look for a digit.
  test('that a payment in euro cannot have is said why', () => {
    const wrong = (account: string) => checkAccount(transferTo('DE89 3704 0044 0532 0130 00'), { part: 'eInvoice' }, { account }, 'en')?.wrong
    expect(wrong(QR_IBAN)).toBe(t('payment.qrIbanHere'))
    expect(wrong('TR33 0006 1005 1978 6457 8413 26')).toBe(t('payment.notSepa'))
    // An account in another country of SEPA is one more bank.
    expect(wrong('AT61 1904 3002 3457 3201')).toBeNull()
  })

  test('is asked of nothing that has none, and of none the data gives', () => {
    expect(checkAccount(billedReport(), null, { account: IBAN }, 'en')).toBeNull()
    expect(checkAccount(billedReport(), { part: 'eInvoice' }, { account: IBAN }, 'en')).toBeNull()
    const bill = billedReport()
    const read = { ...bill, paymentPart: { ...bill.paymentPart, account: [{ kind: 'expression', expression: { cel: '"x"' } }] } } as unknown as ReportDefinition
    expect(checkAccount(read, BILL, { account: IBAN }, 'en')).toBeNull()
  })

  test('is told in every language of the editor', () => {
    const said = EDITOR_LOCALES.map((locale) => checkAccount(billedReport(), BILL, { account: 'CH44 3199 9123 0008 8901 3' }, locale)?.wrong)
    expect(new Set(said).size).toBe(EDITOR_LOCALES.length)
  })
})

describe('what a payment asks', () => {
  // The amount, the payer and the reference are the template's: asked
  // here, somebody would type over what every bill reads from its data.
  test('is whose account it is and the words beside it, and not how the bill is read', () => {
    const { editor } = editorOver(billedReport())
    editor.dispatch({ type: 'select', ...BILL })
    const { fields } = editor.state().properties
    const asked = askedPayment('paymentPart', fields).map(({ key }) => key)
    expect(asked[0]).toBe('/creditor/name/0/text')
    expect(asked.every((key) => /^\/(creditor|message)/.test(key))).toBe(true)
    expect(asked).not.toContain('/creditor/country/0/text')
  })

  // A code holds a reference or words, never both, and the words typed
  // beside a reference were told to be empty and to hold a strange character.
  test('is no words of a code that holds a reference', () => {
    const field = (key: string, value: string) => ({ key, value }) as PropertyField
    const keys = (reference: string) =>
      askedPayment('epcQrCode', [field('/text', ''), field('/reference/0/text', reference), field('/information', '')]).map(({ key }) => key)
    expect(keys('RF18539007547034')).toEqual(['/information'])
    expect(keys('')).toEqual(['/text', '/information'])
  })

  test('is told by what is wrong with it, not by every rule at once', () => {
    expect(termProblem('/creditor/name/0/text', ' ', t)).toBe(t('payment.empty'))
    expect(termProblem('/creditor/name/0/text', 'x'.repeat(71), t)).toBe(t('payment.tooLong', { max: 70 }))
    expect(termProblem('/message', 'Merci \u{1f600}', t)).toBe(t('payment.characters'))
    expect(termProblem('/bic', 'BYLA', t)).toBe(t('payment.bicShape'))
    expect(termProblem('/payment/bic', 'POFICHBEXXX', t)).toBe(t('payment.bicCountry'))
  })
})
