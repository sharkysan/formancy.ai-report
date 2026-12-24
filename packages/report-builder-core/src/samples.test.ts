/**
 * What a host's sample customers read of the text selected (0119): a line
 * a customer, beside the words, in the editor's language; read once a
 * report, never by the editor itself, and never told to a model.
 */
import { createRelay } from '@formancy/report-ai'
import type { RequestKind } from '@formancy/report-ai'
import type { ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test, vi } from 'vitest'
import type { ReportEditor, ReportEditorOptions } from './editor.js'
import type { SampleCustomer, SampleReading, SampleTexts } from './samples.js'
import { editorOver, richReport } from './test-support.js'

/** A customer who reads `reading` in the introduction, and the title as `title`. */
const customer = (name: string, reading: Partial<SampleReading> = {}, title = 'Orders for Ada'): SampleCustomer => ({
  name,
  read: () => ({
    ok: true,
    texts: new Map([
      ['intro', { kind: 'printed', text: 'Introduction', missing: [], ...reading }],
      ['title', { kind: 'printed', text: title, missing: [] }],
    ]),
  }),
})

function selecting(id: string, samples: readonly SampleCustomer[], options: ReportEditorOptions = {}, report?: ReportDefinition) {
  const over = editorOver(report ?? richReport(), { ...options, samples })
  over.editor.dispatch({ type: 'select', id })
  return over
}
const shown = (editor: ReportEditor) => editor.state().properties.samples

describe('what the sample customers read', () => {
  test('stands beside the text selected, a line a customer, after its words', () => {
    const { editor } = selecting('title', [customer('Ada'), customer('Bo', {}, 'Orders for Bo')])
    expect(shown(editor)).toEqual({
      label: 'What your sample customers read',
      after: 1,
      lines: [
        { name: 'Ada', kind: 'printed', text: 'Orders for Ada', note: null },
        { name: 'Bo', kind: 'printed', text: 'Orders for Bo', note: null },
      ],
      typed: [],
      unread: null,
    })
    expect(editor.state().properties.rows[0]).toMatchObject({ group: { key: '/content' } })
  })

  // Three lines alike would teach a person to read past them, and the next
  // text's one that differs with them.
  test('is said once where all of them read the same', () => {
    const { editor } = selecting('intro', [customer('Ada'), customer('Bo')])
    expect(shown(editor)?.lines).toEqual([{ name: 'All of them', kind: 'printed', text: 'Introduction', note: null }])
    const lacking = selecting('intro', [customer('Ada'), customer('Bo', { kind: 'gap', missing: ['Contact'] })])
    expect(shown(lacking.editor)?.lines.map(({ name }) => name)).toEqual(['Ada', 'Bo'])
  })

  // Only the text itself is a customer's to read: a table's list of lines,
  // or the report's own properties, would show one that is not there.
  test('is of a text alone, and of nothing where the host gave no customer', () => {
    const { editor } = selecting('lines', [customer('Ada')])
    expect(shown(editor)).toBeUndefined()
    editor.dispatch({ type: 'select', id: null })
    expect(shown(editor)).toBeUndefined()
    expect(shown(selecting('intro', []).editor)).toBeUndefined()
  })

  // What becomes of a missing value differs by the answer given, and a
  // person who read "Bo" and an empty line would think nothing is wrong.
  test.each([
    ['gap', 'Prints a gap. Missing: Valid until and Contact'],
    ['replaced', 'Prints the other text. Missing: Valid until and Contact'],
    ['omitted', 'Left out. Missing: Valid until and Contact'],
    ['refused', 'Holds the final report back. Missing: Valid until and Contact'],
    ['hidden', 'Not printed: a condition does not hold.'],
  ] as const)('says what became of the text: %s', (kind, note) => {
    const { editor } = selecting('intro', [customer('Ada', { kind, text: 'x', missing: ['Valid until', 'Contact'] })])
    expect(shown(editor)?.lines).toEqual([{ name: 'Ada', kind, text: 'x', note }])
  })

  test('is said in the editor’s language', () => {
    const { editor } = selecting('intro', [customer('Ada', { kind: 'gap', missing: ['Gültig bis'] })], { locale: 'de-CH' })
    expect(shown(editor)).toMatchObject({ label: 'Das lesen Ihre Beispielkunden', lines: [{ note: 'Druckt eine Lücke. Es fehlt: Gültig bis' }] })
  })

  // A report with an error is refused for every customer: the same line
  // three times would read as three customers' faults.
  test('says once that none can be read, and on its line where one customer’s cannot', () => {
    const refused: SampleCustomer = { name: 'Cy', read: () => ({ ok: false }) }
    const broken: SampleCustomer = {
      name: 'Di',
      read: () => {
        throw new Error('the host’s own')
      },
    }
    expect(shown(selecting('intro', [refused, broken]).editor)).toMatchObject({ lines: [], unread: 'Cannot be read until the report’s errors are gone.' })
    const { lines } = shown(selecting('intro', [customer('Ada'), broken, { name: 'Ed', read: () => ({ ok: true, texts: new Map() }) }]).editor) ?? {}
    expect(lines?.map(({ kind, note }) => [kind, note])).toEqual([
      ['printed', null],
      ['unread', 'Cannot be read with this customer’s data.'],
      ['unread', 'Cannot be read with this customer’s data.'],
    ])
  })

  // Each reading resolves the whole report: read again for every state --
  // a zoom, a pane hidden -- a large one would hold the keyboard up.
  test('is read once a report and language, of what the session holds, and not before a text is selected', () => {
    const read = vi.fn<(report: ReportDefinition, locale: string) => SampleTexts>(() => ({ ok: true, texts: new Map() }))
    const french: ReportDefinition = { ...richReport(), translations: [{ locale: 'fr-CH', words: [], expressions: [] }] }
    const { editor, session } = editorOver(french, { samples: [{ name: 'Ada', read }] })
    editor.state()
    expect(read).not.toHaveBeenCalled()
    editor.dispatch({ type: 'select', id: 'intro' })
    editor.state()
    editor.dispatch({ type: 'zoomIn' })
    editor.dispatch({ type: 'select', id: 'title' })
    editor.state()
    expect(read.mock.calls).toEqual([[session.document(), 'de-CH']])
    editor.dispatch({ type: 'select', id: 'intro' })
    editor.dispatch({ type: 'setProperty', key: '/content', value: 'Hello' })
    editor.state()
    expect(read).toHaveBeenLastCalledWith(session.document(), 'de-CH')
    editor.dispatch({ type: 'setLanguage', locale: 'fr-CH' })
    editor.state()
    expect(read).toHaveBeenLastCalledWith(session.document(), 'fr-CH')
    expect(read).toHaveBeenCalledTimes(3)
    // In another language each run is a group, and the lines stand after the last of them.
    editor.dispatch({ type: 'select', id: 'title' })
    expect(shown(editor)?.after).toBe(2)
  })

  // A sample is a customer's data in a host that hands over real ones: it
  // is for the person's eyes, and the request a model reads is the report's.
  test('never reaches a model’s request', async () => {
    const relay = createRelay<RequestKind>()
    const { editor } = selecting('intro', [customer('Zoë Secret', { text: 'Introduction for Zoë Secret', missing: ['Zoë’s date'], kind: 'gap' })], {
      model: { relay },
    })
    expect(JSON.stringify(shown(editor))).toContain('Zoë Secret')
    editor.dispatch({ type: 'editChangeDescription', text: 'Shorten it.' })
    const asked = editor.askChange()
    await vi.waitFor(() => expect(editor.state().change?.relay).not.toBeNull())
    expect(editor.state().change?.relay?.request.value).toContain('Introduction')
    expect(editor.state().change?.relay?.request.value).not.toContain('Zoë')
    editor.dispatch({ type: 'stopChange' })
    await asked
  })
})
