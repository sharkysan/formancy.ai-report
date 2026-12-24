import { describe, expect, test } from 'vitest'
import { createReportEditor } from './editor.js'
import type { EditorState } from './model.js'
import type { EditorAction } from './model-actions.js'
import { offerReport } from './scenario-missing.js'
import { sessionOver, richReport } from './test-support.js'
import { EDITOR_LOCALES, editorText } from './text.js'
import type { EditorLocale } from './text.js'

/**
 * The language an editor speaks, chosen while it is open (0114): every word
 * it says after is in the new one, and everything a person has in it --
 * the report's history, what is selected, the zoom, the panes -- stays.
 * `scenarios.test.ts` runs every scenario over an editor that was made in
 * another language, so that no action keeps the one it was made with.
 */

const NAMES = { en: 'Preview', 'de-CH': 'Vorschau', 'fr-CH': 'Aperçu' } as const

/** What a person reads, without the live region, which has said that the language changed, and the counts of what happened. */
const shown = ({ status: _status, revision: _revision, ...state }: EditorState): unknown => state

describe('the language an editor speaks', () => {
  // A label left in the language before is a screen in two languages, and
  // nobody would find which: the whole state is held to the one an editor
  // made in the new language gives over the same session.
  test.each(EDITOR_LOCALES)('is, once chosen, the language of everything it says: %s', (locale) => {
    const session = sessionOver(richReport())
    const from: EditorLocale = locale === 'en' ? 'fr-CH' : 'en'
    const hostView = { name: NAMES, shown: true, place: 'beside' } as const
    const changed = createReportEditor(session, { locale: from, hostView })
    const made = createReportEditor(session, { locale, hostView })
    for (const editor of [changed, made]) {
      editor.dispatch({ type: 'select', id: 'title' })
      editor.dispatch({ type: 'setZoom', zoom: 1.25 })
      editor.dispatch({ type: 'hidePanel', panel: 'data' })
    }
    changed.dispatch({ type: 'setProperty', key: '/keepWithNext', value: true })
    // Read before the change, so that what is kept is a state in the language before.
    expect(changed.state().locale).toBe(from)
    expect(changed.dispatch({ type: 'setEditorLocale', locale })).toEqual({ ok: true })
    expect(changed.state().hostView?.name).toBe(NAMES[locale])
    expect(shown(changed.state())).toEqual(shown(made.state()))
  })

  // A number in an announcement or a refusal is written where it is said:
  // French writes a decimal with a comma, and one formatted as the editor
  // was made would tell a reader of it that 170.5 mm are left.
  test('is the language of the numbers it says, in an announcement and in a refusal', () => {
    const session = sessionOver(richReport())
    const changed = createReportEditor(session, { locale: 'en' })
    changed.dispatch({ type: 'setEditorLocale', locale: 'fr-CH' })
    const made = createReportEditor(session, { locale: 'fr-CH' })
    const said = (editor: typeof made, action: EditorAction) => [editor.dispatch(action), editor.state().status.text]
    const actions: readonly EditorAction[] = [
      { type: 'zoomIn' },
      { type: 'select', id: 'box' },
      { type: 'setProperty', key: '/width', value: '400.5' },
      { type: 'setProperty', key: '/width', value: 'wide' },
      { type: 'hidePanel', panel: 'data' },
      { type: 'removePart' } as unknown as EditorAction,
    ]
    for (const action of actions) expect(said(changed, action), JSON.stringify(action)).toEqual(said(made, action))
    changed.dispatch({ type: 'setProperty', key: '/width', value: '400.5' })
    expect(changed.state().status.text).toMatch(/\d,\d/)
  })

  // The history is the report's, not the language's: an edit lost because
  // somebody chose German would be a report lost.
  test('keeps what can be undone, and names it in the new language', () => {
    const session = sessionOver(offerReport())
    const editor = createReportEditor(session)
    editor.dispatch({ type: 'select', id: 'valid' })
    editor.dispatch({ type: 'setProperty', key: '/whenMissing', value: 'omit' })
    editor.dispatch({ type: 'setEditorLocale', locale: 'de-CH' })
    const { history, status, selection } = editor.state()
    expect(selection).toEqual({ id: 'valid' })
    expect(status.text).toBe(editorText('de-CH')('status.editorLocale'))
    expect(history.undoLabel).toContain(editorText('de-CH')('field.whenMissing'))
    expect(editor.dispatch({ type: 'undo' })).toEqual({ ok: true })
    expect(session.document()).toEqual(sessionOver(offerReport()).document())
  })

  // A refusal is a sentence in the language it was refused in; kept on its
  // field, it would stand there in the one before.
  test('lets go of a refused value, whose reason was said in the language before', () => {
    const editor = createReportEditor(sessionOver(richReport()))
    editor.dispatch({ type: 'select', id: 'gap' })
    editor.dispatch({ type: 'setProperty', key: '/height', value: 'tall' })
    expect(editor.state().properties.fields.find(({ key }) => key === '/height')?.error).toBeDefined()
    editor.dispatch({ type: 'setEditorLocale', locale: 'fr-CH' })
    expect(editor.state().properties.fields.find(({ key }) => key === '/height')?.error).toBeUndefined()
  })

  // A host in plain JavaScript may send any tag: one the editor has no
  // words in would leave every label a missing message.
  test('is refused where the editor has no words in it, and tells nobody where it speaks it already', () => {
    const editor = createReportEditor(sessionOver(offerReport()), { locale: 'de-CH' })
    let heard = 0
    editor.subscribe(() => heard++)
    expect(editor.dispatch({ type: 'setEditorLocale', locale: 'de-CH' })).toEqual({ ok: true })
    expect(heard).toBe(0)
    expect(editor.dispatch({ type: 'setEditorLocale', locale: 'it' as EditorLocale })).toMatchObject({ ok: false, code: 'invalid-value' })
    expect(editor.state().locale).toBe('de-CH')
  })
})
