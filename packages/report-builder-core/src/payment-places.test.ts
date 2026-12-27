import { componentAt, emptyReport, validateReport } from '@formancy/report-spec'
import type { Component, ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { accountLine, differingLine } from './payment-places.js'
import { checkAccount } from './payment-question.js'
import { editorOver } from './test-support.js'
import { editorText } from './text.js'

/**
 * One payment named in several places (0135): the code a customer scans and
 * the line a customer reads must never name two accounts, whoever changes
 * one, and wherever.
 */

const t = editorText('en')
const OLD = 'DE89 3704 0044 0532 0130 00'
const NEW = 'DE02 1203 0000 0000 2020 51'
const OTHER = 'DE75 5121 0800 1245 1261 99'
const BIC = 'COBADEFFXXX'
const NEW_BIC = 'BYLADEM1001'
const FIRM = 'Muster GmbH'

const text = (id: string, words: string): Component => ({ id, kind: 'text', content: [{ kind: 'text', text: words }] })
const code = (id: string, iban: string): Component => ({
  id,
  kind: 'epcQrCode',
  size: 90,
  beneficiary: [{ kind: 'text', text: FIRM }],
  iban: [{ kind: 'text', text: iban }],
  bic: [{ kind: 'text', text: BIC }],
  amount: { cel: 'dec("1.00")' },
})

/** A page that pays by a code, with the lines that print the same account beside it; the firm's own line and another account's elsewhere. */
function paidReport(): ReportDefinition {
  const base = emptyReport('paid', 'Paid', 'de-DE')
  const report: ReportDefinition = {
    ...base,
    regions: {
      ...base.regions,
      reportHeader: [text('firm', FIRM)],
      summary: [
        {
          id: 'payment',
          kind: 'columns',
          columns: [
            { width: 100, components: [code('code', OLD)] },
            { width: 'fill', components: [text('to', `Empfänger: ${FIRM}`), text('iban', `IBAN: ${OLD}`), text('bic', `BIC: ${BIC}`)] },
          ],
        },
        text('foot', `Konto ${OLD.replaceAll(' ', '')}, ${FIRM}`),
        text('second', `Zweites Konto: ${OTHER}`),
      ],
    },
    translations: [{ locale: 'en', words: [{ word: `IBAN: ${OLD}`, text: `Account: ${OLD}` }], expressions: [] }],
  }
  const outcome = validateReport(report)
  if (!outcome.valid) throw new Error(outcome.errors.map(({ code: rule, path }) => `${rule} ${path}`).join(', '))
  return report
}

const wordsOf = (report: ReportDefinition, id: string): string | undefined => {
  const component = componentAt(report, id)?.component
  return component?.kind === 'text' ? component.content.map((run) => (run.kind === 'text' ? run.text : '')).join('') : undefined
}

describe('a payment’s account', () => {
  // The code paid the new account and the line under it printed the old
  // one, with nothing said: found by two reviews of the built page.
  test('is written in every line that prints it, spaced as it was, with its bank, in one undo step', () => {
    const { editor, session } = editorOver(paidReport())
    const before = session.document()
    editor.dispatch({ type: 'select', id: 'code' })
    expect(checkAccount(before, { id: 'code' }, { account: NEW, bic: NEW_BIC }, 'en')?.says).toEqual([t('payment.along', { places: t('payment.with.lines') })])
    expect(editor.dispatch({ type: 'setAccount', account: NEW, bic: NEW_BIC }).ok).toBe(true)
    const after = session.document()
    expect(componentAt(after, 'code')?.component).toMatchObject({ iban: [{ text: NEW }], bic: [{ text: NEW_BIC }] })
    expect(['to', 'iban', 'bic', 'foot'].map((id) => wordsOf(after, id))).toEqual([
      `Empfänger: ${FIRM}`,
      `IBAN: ${NEW}`,
      `BIC: ${NEW_BIC}`,
      `Konto ${NEW.replaceAll(' ', '')}, ${FIRM}`,
    ])
    expect(editor.dispatch({ type: 'undo' }).ok).toBe(true)
    expect(session.document()).toEqual(before)
  })

  test('leaves another account’s line alone', () => {
    const { editor, session } = editorOver(paidReport())
    editor.dispatch({ type: 'select', id: 'code' })
    editor.dispatch({ type: 'setAccount', account: NEW, bic: NEW_BIC })
    expect(wordsOf(session.document(), 'second')).toBe(`Zweites Konto: ${OTHER}`)
  })

  // A word is translated by its exact text: the line changed, and the
  // English page lacked it, or printed the old account.
  test('follows in every language the line is written in', () => {
    const { editor, session } = editorOver(paidReport())
    editor.dispatch({ type: 'select', id: 'code' })
    editor.dispatch({ type: 'setAccount', account: NEW, bic: NEW_BIC })
    expect(session.document().translations).toEqual([{ locale: 'en', words: [{ word: `IBAN: ${NEW}`, text: `Account: ${NEW}` }], expressions: [] }])
  })

  test('typed in the properties is written in them too, and said', () => {
    const { editor, session } = editorOver(paidReport())
    editor.dispatch({ type: 'select', id: 'code' })
    expect(editor.dispatch({ type: 'setProperty', key: '/iban/0/text', value: NEW }).ok).toBe(true)
    expect(wordsOf(session.document(), 'iban')).toBe(`IBAN: ${NEW}`)
    expect(editor.state().status.text).toBe(t('status.changedAlong', { field: t('field.iban') }))
  })
})

describe('whose account it is', () => {
  test('is written in the line beside the account, and not in the firm’s own', () => {
    const { editor, session } = editorOver(paidReport())
    editor.dispatch({ type: 'select', id: 'code' })
    expect(editor.dispatch({ type: 'setProperty', key: '/beneficiary/0/text', value: 'Muster AG' }).ok).toBe(true)
    expect([wordsOf(session.document(), 'to'), wordsOf(session.document(), 'firm')]).toEqual(['Empfänger: Muster AG', FIRM])
  })

  // The words are taken as they are typed: a name of one letter is in half
  // the words of the page, and each would have been written over.
  test('typed letter by letter from the first, changes no other word', () => {
    const { editor, session } = editorOver(paidReport())
    editor.dispatch({ type: 'select', id: 'code' })
    for (const value of ['B', 'BA', 'BAN', 'BANK AG']) editor.dispatch({ type: 'setProperty', key: '/beneficiary/0/text', value })
    expect(['to', 'iban', 'bic'].map((id) => wordsOf(session.document(), id))).toEqual(['Empfänger: BANK AG', `IBAN: ${OLD}`, `BIC: ${BIC}`])
  })
})

describe('a line that prints an account', () => {
  test('leads to the payment whose account it is', () => {
    expect(accountLine(paidReport(), 'iban')).toEqual({ selection: { id: 'code' }, prints: 'account', differs: false })
    expect(accountLine(paidReport(), 'foot')).toEqual({ selection: { id: 'code' }, prints: 'account', differs: false })
    expect(accountLine(paidReport(), 'to')).toBeNull()
  })

  // Typed over in the line alone, the code went on paying the old account.
  test('is told where it prints another than the code beside it pays, and not where it stands apart', () => {
    const { editor, session } = editorOver(paidReport())
    editor.dispatch({ type: 'select', id: 'iban' })
    editor.dispatch({ type: 'setProperty', key: '/content', value: `IBAN: ${NEW}` })
    expect(wordsOf(session.document(), 'iban')).toBe(`IBAN: ${NEW}`)
    expect(accountLine(session.document(), 'iban')).toEqual({ selection: { id: 'code' }, prints: 'account', differs: true })
    expect(accountLine(session.document(), 'second')).toBeNull()
  })

  // One digit typed wrong is no account at all, and the line lost its mark
  // and its way to the code, while the page printed it.
  test('is told where what it prints is no account, by a digit wrong, missing or too many', () => {
    const { editor, session } = editorOver(paidReport())
    editor.dispatch({ type: 'select', id: 'iban' })
    for (const typed of [NEW.replace(/1$/, '9'), NEW.slice(0, -1), `${NEW}4`, NEW.replaceAll(' ', '').replace(/1$/, '9')]) {
      editor.dispatch({ type: 'setProperty', key: '/content', value: `IBAN: ${typed}` })
      expect([typed, accountLine(session.document(), 'iban')]).toEqual([typed, { selection: { id: 'code' }, prints: 'account', differs: true }])
    }
    // What stands beside an account and only looks like the start of one.
    for (const other of ['USt-IdNr. DE123456789', 'Referenz: RF72 2026 0815', 'Tel. 0221 4710 820']) {
      editor.dispatch({ type: 'setProperty', key: '/content', value: other })
      expect([other, accountLine(session.document(), 'iban')]).toEqual([other, null])
    }
  })

  // The new bank typed into its line alone, and the code went on naming the old one.
  test('is told of the BIC too, by its label and never by its shape', () => {
    const { editor, session } = editorOver(paidReport())
    expect(accountLine(session.document(), 'bic')).toEqual({ selection: { id: 'code' }, prints: 'bic', differs: false })
    expect(differingLine(session.document())).toBeNull()
    editor.dispatch({ type: 'select', id: 'bic' })
    editor.dispatch({ type: 'setProperty', key: '/content', value: `BIC: ${NEW_BIC}` })
    expect(accountLine(session.document(), 'bic')).toEqual({ selection: { id: 'code' }, prints: 'bic', differs: true })
    expect(differingLine(session.document())).toEqual({ selection: { id: 'code' }, prints: 'bic', differs: true })
    editor.dispatch({ type: 'setProperty', key: '/content', value: 'HAUSTECHNIK' })
    expect(accountLine(session.document(), 'bic')).toBeNull()
  })
})
