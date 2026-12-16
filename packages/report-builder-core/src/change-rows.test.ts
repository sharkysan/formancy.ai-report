/**
 * What each row of a model's change says, and what a run that ended
 * without an answer says (0095): a place named as the place chooser names
 * the same place, a column by its outline label and its position, a
 * report's own property by its field, and one no field shows by its key;
 * and a sentence for every ending report-ai's run has, in the editor's
 * language. The model is a script that answers at once.
 */
import type { AskModel, ChangeResult, RequestKind } from '@formancy/report-ai'
import type { Location } from '@formancy/report-core'
import type { ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { changeEnded } from './change-words.js'
import { createReportEditor } from './editor.js'
import type { ReportEditor } from './editor.js'
import type { DragSubject } from './model.js'
import type { ChangeReviewRow } from './model-change.js'
import { richReport, sessionOver } from './test-support.js'
import { editorText } from './text.js'
import type { EditorLocale } from './text.js'
import { translationWords } from './translation-words.js'

/** A step as the model writes it. */
const step = (command: string, ...args: unknown[]) => ({ command, args })

/** The rows an editor over `report` holds once a model answered `answer` to a change asked in `locale`. */
async function rowsOf(answer: readonly unknown[], report: ReportDefinition = richReport(), locale: EditorLocale = 'en'): Promise<readonly ChangeReviewRow[]> {
  const ask: AskModel<RequestKind> = () => Promise.resolve(JSON.stringify({ steps: answer }))
  const editor = createReportEditor(sessionOver(report), { locale, model: { ask } })
  editor.dispatch({ type: 'editChangeDescription', text: 'Change it.' })
  expect(await editor.askChange()).toEqual({ ok: true })
  return editor.state().change?.review?.rows ?? []
}

/** Every place the place chooser offers `subject` in an editor over the rich report, by its label. */
function chooserPlaces(subject: DragSubject): readonly { readonly location: Location; readonly label: string }[] {
  const editor: ReportEditor = createReportEditor(sessionOver(richReport()))
  expect(editor.dispatch({ type: 'startDrag', subject, via: 'keyboard' })).toEqual({ ok: true })
  return editor.state().dropTargets.map(({ location, label }) => ({ location, label }))
}

/** The first, a middle and the last of `list`: places in different lists, so that each case reads a list of its own. */
const spread = <T>(list: readonly T[]): T[] => [...new Set([list[0], list[Math.floor(list.length / 2)], list.at(-1)])].filter((each) => each !== undefined)

describe('a row’s summary', () => {
  // A person who chose a place by the place chooser reads the same words
  // for the place a model chose: an insert's or a move's summary names
  // it as the chooser names it, so that the two never disagree. A move
  // within the list it stands in is named without the component among
  // its neighbours, as the chooser names it, so every place in the body,
  // where the spacer stands, is read.
  test('names a place a step inserts or moves into as the place chooser names it', async () => {
    const paragraph = { id: 'extra', kind: 'text', content: [{ kind: 'text', text: 'Extra' }] }
    for (const { location, label } of spread(chooserPlaces({ kind: 'text' }))) {
      const [row] = await rowsOf([step('insertComponent', location, paragraph)])
      expect(row?.summary).toBe(`Insert Text: ${label}`)
    }
    const moves = chooserPlaces({ id: 'gap' })
    for (const { location, label } of [...spread(moves), ...moves.filter(({ location }) => location.region === 'body' && location.parent === undefined)]) {
      const [row] = await rowsOf([step('moveComponent', 'gap', location)])
      expect(row?.summary).toBe(`Move Spacer: ${label}`)
    }
  })

  // A column, and the table it stands in, are named by their outline
  // labels, and a position by its number from one, as the place
  // chooser's column targets are.
  test('names a column by its outline label and a position from one', async () => {
    const column = { id: 'qty', header: 'Qty', width: 40, align: 'right', value: { kind: 'text', text: '1' } }
    const rows = await rowsOf([
      step('moveColumn', 'lines', 'amount', 0),
      step('insertColumn', 'lines', 1, column),
      step('updateColumn', 'lines', 'sku', { header: 'Article' }),
    ])
    expect(rows.map(({ summary }) => summary)).toEqual(['Move Amount to column 1', 'Insert a column into Table, as column 2', 'Change SKU'])
  })
})

describe('what a row changes', () => {
  // A report's own property is said by the field the properties pane
  // shows it in, as the field shows it, so that a person reads the same
  // words in the row as in the pane.
  test('says a report’s own property by its field, as the field shows it', async () => {
    const [title, page] = await rowsOf([step('setTitle', 'Statement'), step('setPage', { ...richReport().page, orientation: 'landscape' })])
    expect(title).toMatchObject({ summary: 'Change the title', select: { type: 'select', id: null } })
    expect(title?.changes.map(({ text }) => text)).toEqual([`Title: ${richReport().title} → Statement`])
    expect(page?.changes.map(({ text }) => text)).toEqual(['Orientation: Portrait → Landscape'])
  })

  // A style is edited in no field, so what a step changes on one is said
  // by its key, a switch by yes or no and nothing as none; one put in
  // whole is said by its summary alone, and selects nothing.
  test('says a property no field shows by its key, and nothing for what a step puts in whole', async () => {
    const rows = await rowsOf([step('putStyle', 'small', { size: 9, italic: true }), step('putStyle', 'tiny', { size: 6 })])
    expect(rows.map(({ summary, select }) => [summary, select])).toEqual([
      ['Set the style “small”', null],
      ['Set the style “tiny”', null],
    ])
    expect(rows[0]?.changes.map(({ text }) => text)).toEqual(['size: 8 → 9', 'italic: none → yes'])
    expect(rows[1]?.changes).toEqual([])
  })

  // A row says what it changes in the editor's language, field labels,
  // options and quotes among it.
  test('says it in the editor’s language', async () => {
    const [row] = await rowsOf([step('putStyle', 'small', { size: 8, italic: false })], richReport(), 'de-CH')
    expect(row).toMatchObject({ step: 'Schritt 1', summary: 'Den Stil «small» setzen', toggle: 'Schritt 1 annehmen: Den Stil «small» setzen' })
    expect(row?.changes.map(({ text }) => text)).toEqual(['italic: keine → nein'])
  })
})

describe('a run that ended without an answer', () => {
  const words = translationWords(editorText('en'), 'en')
  const ended = (end: Partial<Extract<ChangeResult, { readonly ok: false }>>): string =>
    changeEnded({ ok: false, attempts: 3, problems: [], lastAnswer: '', ended: 'gave-up', ...end } as Extract<ChangeResult, { readonly ok: false }>, words)

  // Each ending is said as itself: one said as another would tell a
  // person to wait for a model that gave up, or to retry one that is
  // unreachable for a reason they can fix.
  test('says each ending as itself, with what it carries', () => {
    expect(ended({ ended: 'gave-up' })).toBe('Nothing has been applied. Attempts: 3, and the answer was still no list of steps.')
    expect(ended({ ended: 'unreachable', reason: 'offline' })).toBe('Nothing has been applied. The model could not be reached: offline')
    expect(ended({ ended: 'unreachable' })).toBe('Nothing has been applied. The model could not be reached.')
    expect(ended({ ended: 'busy' })).toBe('Nothing has been applied. The model is answering another request: finish or stop that one first.')
    const notAsked = (refusal: unknown): string => ended({ ended: 'not-asked', attempts: 0, refusal } as never)
    expect(notAsked({ code: 'no-description' })).toBe('Nothing was asked: describe the change first.')
    expect(notAsked({ code: 'request-too-large', bytes: 300000, max: 262144 })).toBe(
      'Nothing was asked. The request would be 300,000 bytes, past the 262,144 a request may have.',
    )
    expect(notAsked({ code: 'accounts-unread', readings: 5000, max: 4096 })).toBe(
      'Nothing was asked. Reading the report’s words for bank accounts would take more than the 4,096 readings a request may make, so none of them is sent unread.',
    )
  })
})
