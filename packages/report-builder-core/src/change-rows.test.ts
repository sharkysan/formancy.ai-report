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
  return editor.state().dropTargets.flatMap(({ location, label }) => ('region' in location ? [{ location, label }] : []))
}

/** The rich report, page 1 printing a header of its own that holds a logo and an address. */
function ownHeader(): ReportDefinition {
  const report = richReport()
  const firstPageHeader = [
    { id: 'logo-top', kind: 'image', source: { kind: 'asset', asset: 'logo' }, width: 100, height: 40, fit: 'contain' },
    { id: 'address', kind: 'text', content: [{ kind: 'text', text: 'Seestrasse 1' }] },
  ]
  return { ...report, regions: { ...report.regions, firstPageHeader } } as ReportDefinition
}

/** The rich report, its chart's values printed as amounts in the code `code`. */
function chartIn(code: string): ReportDefinition {
  const report = richReport()
  const body = report.regions.body.map((component) =>
    component.id === 'sales' ? { ...component, valueFormat: { kind: 'currency', scale: 2, currency: { kind: 'code', code } } } : component,
  )
  return { ...report, regions: { ...report.regions, body } } as ReportDefinition
}

/** Each line of `rows` whose two sides read the same: a line that says nothing changed where something did. */
const unchanged = (rows: readonly ChangeReviewRow[]): string[] =>
  rows.flatMap(({ changes }) => changes.filter(({ before, after }) => before === after).map(({ text }) => text))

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

  // A field that shows less than it holds -- a currency's source, which
  // shows a code typed as "A code" whichever code it is -- would read
  // "A code → A code" for a step that changes the code: what changed is
  // said by the field that shows it, or by its key where none does, and
  // never by a line whose two sides read the same.
  test('says what changed under a field that reads the same before and after by the field that shows it', async () => {
    const rows = await rowsOf(
      [step('updateComponent', 'sales', 'chart', { valueFormat: { kind: 'currency', scale: 2, currency: { kind: 'code', code: 'EUR' } } })],
      chartIn('CHF'),
    )
    expect(rows[0]?.changes.map(({ text }) => text)).toEqual(['Currency code: CHF → EUR'])
    expect(unchanged(rows)).toEqual([])
  })

  // A header page 1 already has, replaced by an empty one, would read
  // "Header on page 1: A header of its own → A header of its own" while
  // its logo and its address are deleted, which only the PDF would show:
  // the row says it replaces the header, and what the header holds
  // before and after, each component by its outline label, and by its id
  // where another component's label reads the same; one it keeps and
  // changes is said by its keys, under its name.
  test('says what a step that puts in or takes away page 1’s own header deletes, puts in and changes', async () => {
    const replaced = await rowsOf([step('putFirstPageHeader', [])], ownHeader())
    expect(replaced.map(({ summary, changes }) => [summary, changes.map(({ text }) => text)])).toEqual([
      ['Replace page 1’s own header', ['First page header: Image: logo (logo-top) and Seestrasse 1 → none']],
    ])
    const kept = await rowsOf([step('putFirstPageHeader', [{ id: 'address', kind: 'text', content: [{ kind: 'text', text: 'Seestrasse 2' }] }])], ownHeader())
    expect(kept[0]?.changes.map(({ text }) => text)).toEqual([
      'First page header: Image: logo (logo-top) and Seestrasse 1 → Seestrasse 1',
      'Seestrasse 1, content/0/text: “Seestrasse 1” → “Seestrasse 2”',
    ])
    const removed = await rowsOf([step('removeFirstPageHeader')], ownHeader())
    expect(removed.map(({ summary, changes }) => [summary, changes.map(({ text }) => text)])).toEqual([
      [
        'Print the page header on page 1 too',
        ['Header on page 1: A header of its own (none while empty) → The page header', 'First page header: Image: logo (logo-top) and Seestrasse 1 → none'],
      ],
    ])
    const given = await rowsOf([step('putFirstPageHeader', [{ id: 'hello', kind: 'text', content: [{ kind: 'text', text: 'Hello' }] }])])
    expect(given.map(({ summary, changes }) => [summary, changes.map(({ text }) => text)])).toEqual([
      ['Give page 1 a header of its own', ['Header on page 1: The page header → A header of its own (none while empty)', 'First page header: none → Hello']],
    ])
    const [logo] = ownHeader().regions.firstPageHeader ?? []
    const street = { id: 'street', kind: 'text', content: [{ kind: 'text', text: 'Seestrasse 1' }] }
    const relabelled = await rowsOf([step('putFirstPageHeader', [logo, street])], ownHeader())
    expect(relabelled[0]?.changes.map(({ text }) => text)).toEqual([
      'First page header: Image “logo-top” and Text “address” → Image “logo-top” and Text “street”',
    ])
    expect(unchanged([...replaced, ...kept, ...removed, ...given, ...relabelled])).toEqual([])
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
