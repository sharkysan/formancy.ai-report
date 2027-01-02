/**
 * A report's totals and parameters in the properties (0158): lists after
 * the styles, a total added and put into a sentence, an unused one deleted
 * without a question, a used one only after a replacement, none offered
 * where the payment part pays the total, and a parameter moved.
 */
import { describe, expect, test } from 'vitest'
import type { EditorState } from './model.js'
import type { EditorOutcome } from './model-actions.js'
import type { PropertyGroup } from './model-properties.js'
import { billedReport, editorOver, richReport } from './test-support.js'

function ok(outcome: EditorOutcome): void {
  expect(outcome).toEqual({ ok: true })
}

function groups(state: EditorState): PropertyGroup[] {
  return state.properties.rows.flatMap((row) => ('group' in row ? [row.group] : []))
}

function group(state: EditorState, key: string): PropertyGroup | undefined {
  return groups(state).find((candidate) => candidate.key === key)
}

function field(state: EditorState, key: string) {
  return state.properties.fields.find((candidate) => candidate.key === key)
}

describe('the report’s totals and parameters', () => {
  // Without a list, a person can print a total and never change what it is.
  test('stand after the styles, each with how many places use it', () => {
    const { editor } = editorOver(billedReport())
    const keys = groups(editor.state()).map(({ key }) => key)
    expect(keys.indexOf('/aggregates')).toBeGreaterThan(keys.indexOf('/styles'))
    expect(keys.indexOf('/parameters')).toBeGreaterThan(keys.indexOf('/aggregates'))
    expect(group(editor.state(), '/aggregates/total')?.label).toContain('total')
    expect(group(editor.state(), '/aggregates/total')?.note).toMatch(/payment|Zahlteil|bulletin/i)
  })

  test('adds a total that sums the amount, in one undo step', () => {
    const { editor, session } = editorOver(richReport())
    ok(editor.dispatch({ type: 'addTotal' }))
    expect(
      session.document().aggregates.some((item) => item.id === 'summe1' && item.fn === 'sum' && item.of?.kind === 'field' && item.of.field.field === 'amount'),
    ).toBe(true)
    expect(field(editor.state(), '/aggregates/summe1/fn')?.value).toBe('sum')
    ok(editor.dispatch({ type: 'undo' }))
    expect(session.document().aggregates.some((item) => item.id === 'summe1')).toBe(false)
  })

  test('puts a new total into a sentence', () => {
    const { editor, session } = editorOver(richReport())
    ok(editor.dispatch({ type: 'addTotal' }))
    ok(editor.dispatch({ type: 'select', id: 'title' }))
    const sentence = editor.state().properties.fields.find((candidate) => candidate.kind === 'sentence')
    const offered = sentence?.sentence?.insert?.offered.map(({ label }) => label) ?? []
    expect(offered).toContain('Total: summe1')
    const letter = sentence?.sentence?.insert?.offered.find(({ label }) => label === 'Total: summe1')?.letter
    if (sentence === undefined || letter === undefined) throw new Error('the total was not offered')
    ok(editor.dispatch({ type: 'setProperty', key: sentence.key, value: `${sentence.value}${letter}` }))
    expect(session.document().regions.reportHeader.some((component) => component.kind === 'columns')).toBe(true)
    const title = JSON.stringify(session.document())
    expect(title).toContain('"aggregate":"summe1"')
  })

  test('deletes an unused total without a question, and a used one only after a replacement', () => {
    const unused = editorOver(richReport())
    ok(unused.editor.dispatch({ type: 'addTotal' }))
    ok(unused.editor.dispatch({ type: 'askRemoveTotal', id: 'summe1' }))
    expect(unused.session.document().aggregates.some((item) => item.id === 'summe1')).toBe(false)

    const used = editorOver(richReport())
    ok(used.editor.dispatch({ type: 'askRemoveTotal', id: 'total' }))
    expect(used.session.document().aggregates.some((item) => item.id === 'total')).toBe(true)
    expect(field(used.editor.state(), '/aggregates/total/replacement')).toBeDefined()
  })

  test('does not offer none where the payment part pays the total', () => {
    const { editor } = editorOver(billedReport())
    ok(editor.dispatch({ type: 'addTotal' }))
    ok(editor.dispatch({ type: 'askRemoveTotal', id: 'total' }))
    const options = field(editor.state(), '/aggregates/total/replacement')?.options?.map(({ label }) => label) ?? []
    expect(options).not.toContain('None')
    expect(options).toContain('summe1')
  })

  test('adds a parameter with a default, and moves it', () => {
    const { editor, session } = editorOver(richReport())
    ok(editor.dispatch({ type: 'addParameter' }))
    expect(session.document().parameters.some((item) => item.id === 'parameter1' && item.default === '' && item.required === false)).toBe(true)
    ok(editor.dispatch({ type: 'moveParameter', id: 'parameter1', to: 0 }))
    expect(session.document().parameters.map((item) => item.id)).toEqual(['parameter1', 'from'])
    ok(editor.dispatch({ type: 'undo' }))
    expect(session.document().parameters.map((item) => item.id)).toEqual(['from', 'parameter1'])
  })

  test('does not offer a name to change', () => {
    const { editor } = editorOver(richReport())
    ok(editor.dispatch({ type: 'openTotal', id: 'total' }))
    expect(field(editor.state(), '/aggregates/total/id')).toBeUndefined()
    expect(field(editor.state(), '/aggregates/total/fn')).toBeDefined()
  })
})
