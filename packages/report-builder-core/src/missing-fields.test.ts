import { componentAt, MISSING_KINDS, reportWords } from '@formancy/report-spec'
import type { ReportDefinition, TextComponent } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import type { EditorState } from './model.js'
import type { EditorOutcome } from './model-actions.js'
import type { PropertyField } from './model-properties.js'
import { MISSING_WORDS } from './missing-fields.js'
import { offerReport } from './scenario-missing.js'
import { editorOver } from './test-support.js'
import { EDITOR_LOCALES, editorText } from './text.js'

/**
 * What a text says prints when a value is missing, asked in the editor
 * (0113): the question on every text that reads a value and on no other,
 * its four answers and none, the other text's own words, and the warning
 * standing on the question until it is answered.
 */

function ok(outcome: EditorOutcome): void {
  if (!outcome.ok) throw new Error(`refused: ${outcome.code} ${outcome.message}`)
}

const t = editorText('en')
const label = t('field.whenMissing')
const field = (state: EditorState, name: string): PropertyField | undefined => state.properties.fields.find((candidate) => candidate.label === name)
const answer = (report: ReportDefinition): TextComponent['whenMissing'] => (componentAt(report, 'valid')?.component as TextComponent).whenMissing

/** An editor over the offer with its text `id` selected. */
function selecting(id: string, report = offerReport()): ReturnType<typeof editorOver> {
  const over = editorOver(report)
  ok(over.editor.dispatch({ type: 'select', id }))
  return over
}

describe('what prints when a value is missing', () => {
  // Asked of a heading, the question would have no answer that changes
  // anything, and stand in the way on every text there is.
  test('is asked of a text that reads a value, and of no other', () => {
    expect(field(selecting('valid').editor.state(), label)).toMatchObject({ key: '/whenMissing', kind: 'select', value: '' })
    expect(field(selecting('title').editor.state(), label)).toBeUndefined()
  })

  // Each answer writes what the runtime reads, and "not decided" writes
  // nothing: a key left behind would silence the warning.
  test('offers every answer the format has, and none, and writes what is chosen', () => {
    const { editor, session } = selecting('valid')
    expect(field(editor.state(), label)?.options?.map((option) => option.value)).toEqual(['', ...MISSING_KINDS])
    for (const kind of MISSING_KINDS) {
      ok(editor.dispatch({ type: 'setProperty', key: '/whenMissing', value: kind }))
      expect(answer(session.document())?.kind).toBe(kind)
      expect(field(editor.state(), label)?.value).toBe(kind)
    }
    ok(editor.dispatch({ type: 'setProperty', key: '/whenMissing', value: '' }))
    expect(Object.hasOwn(componentAt(session.document(), 'valid')?.component as object, 'whenMissing')).toBe(false)
  })

  // The other text starts empty, and is written in a field of its own:
  // choosing the answer a person already gave must not empty it again.
  test('has the other text written in its own field, and keeps it when its answer is chosen again', () => {
    const { editor, session } = selecting('valid')
    ok(editor.dispatch({ type: 'setProperty', key: '/whenMissing', value: 'replace' }))
    expect(field(editor.state(), t('field.otherText'))).toMatchObject({ key: '/whenMissing/content', kind: 'sentence', value: '' })
    ok(editor.dispatch({ type: 'setProperty', key: '/whenMissing/content', value: 'Valid on request.' }))
    ok(editor.dispatch({ type: 'setProperty', key: '/whenMissing', value: 'replace' }))
    expect(answer(session.document())).toEqual({ kind: 'replace', content: [{ kind: 'text', text: 'Valid on request.' }] })
    expect(reportWords(session.document()).map(({ text }) => text)).toContain('Valid on request.')
    // A value alone in it: named as the text it is all of, it would be a second field of that name.
    const letter = field(editor.state(), t('field.otherText'))?.sentence?.insert?.offered[0]?.letter
    ok(editor.dispatch({ type: 'setProperty', key: '/whenMissing/content', value: String(letter) }))
    expect(editor.state().properties.fields.flatMap((one) => (one.key.startsWith('/whenMissing/') ? [one.label] : []))).toEqual([
      'Other text',
      'Other text, part 1: Field',
    ])
  })

  // A warning that led to the text and not to the question would leave a
  // person looking for what it wants.
  test('stands under its warning until it is answered', () => {
    const { editor } = selecting('valid')
    const warned = 'text "valid" prints a gap where "Valid until" has no value: say what prints then'
    expect(field(editor.state(), label)?.error).toBe(warned)
    expect(editor.state().diagnostics.map(({ code, message, target }) => [code, message, target])).toEqual([['gap-in-text', warned, { id: 'valid' }]])
    ok(editor.dispatch({ type: 'setProperty', key: '/whenMissing', value: 'omit' }))
    expect(field(editor.state(), label)?.error).toBeUndefined()
    expect(editor.state().diagnostics).toEqual([])
  })

  // An answer whose words are missing in a language would be read in
  // English by a person who chose German.
  test('words every answer in every language, none like another', () => {
    for (const locale of EDITOR_LOCALES) {
      const words = Object.values(MISSING_WORDS).map((id) => editorText(locale)(id))
      expect(new Set(words).size).toBe(MISSING_KINDS.length)
    }
  })
})
