/**
 * Text written where it stands, in the design view (0108): whose words can
 * be opened there, what stands between them, and that they are the
 * properties' own fields, in the language edited.
 */
import { describe, expect, test } from 'vitest'
import type { ReportEditor } from './editor.js'
import type { WritingPart } from './model-canvas.js'
import { editorOver, richReport } from './test-support.js'

const writing = (editor: ReportEditor) => editor.state().canvas.writing
const read = (parts: readonly WritingPart[] = []): string[] =>
  parts.map((part) => ('field' in part ? `${part.field.key}=${String(part.field.value)}` : part.text))

describe('the words of a component, opened on the page', () => {
  // The value of a field is the data's, one character of the sentence that
  // no typing changes (0118): a person who typed over "[Customer]" would
  // think they had written the customer's name.
  test.each([
    { id: 'intro', expected: ['/content=Introduction'] },
    { id: 'title', expected: ['/content=Orders for \uE000'] },
    { id: 'page-of', expected: ['/content=Page \uE000 of \uE001'] },
    { id: 'customer-signs', expected: ['/caption=Signed for \uE000'] },
    // A text of a value alone may have words written around it.
    { id: 'kept', expected: ['/content=\uE000'] },
    { id: 'lines', column: 'sku', expected: ['/header=SKU'] },
    { id: 'sales', expected: ['/title='] },
  ])('of $id are its one field, the properties’ own', ({ id, column, expected }) => {
    const { editor } = editorOver()
    expect(editor.dispatch({ type: 'write', id, ...(column === undefined ? {} : { column }) })).toEqual({ ok: true })
    const open = writing(editor)
    expect(read(open?.parts)).toEqual(expected)
    expect(editor.state().selection).toEqual(column === undefined ? { id } : { id, column })
    expect(open?.label).toContain('Write in ')
  })

  // Drawn twice, here and in the properties, a menu needs two names: one
  // for both is one a screen reader's user cannot tell apart.
  test('name the menu of values after whose words they are, where there is one', () => {
    const { editor } = editorOver()
    editor.dispatch({ type: 'write', id: 'intro' })
    expect(writing(editor)?.parts).toMatchObject([{ label: 'Introduction: Text', insert: 'Insert a value into Introduction: Text' }])
    editor.dispatch({ type: 'write', id: 'lines', column: 'sku' })
    expect(writing(editor)?.parts[0]).not.toHaveProperty('insert')
  })

  // A box with nothing to type, opened, would be an empty frame that takes
  // the keyboard.
  test.each(['rule', 'lines', 'order-code'])('is refused, and said why, for %s, which it selects', (id) => {
    const { editor } = editorOver()
    expect(editor.dispatch({ type: 'write', id })).toMatchObject({ ok: false, code: 'unavailable' })
    expect(writing(editor)).toBeNull()
    expect(editor.state().selection).toEqual({ id })
    expect(editor.state().status.text).toContain('no words of its own')
  })

  test('stand over the box, a column’s over its header alone', () => {
    const { editor } = editorOver()
    const box = (key: string) => editor.state().canvas.boxes.find((candidate) => candidate.key === key)?.px
    editor.dispatch({ type: 'write', id: 'intro' })
    expect(writing(editor)?.px).toEqual(box('intro'))
    editor.dispatch({ type: 'write', id: 'lines', column: 'sku' })
    expect(writing(editor)?.px).toMatchObject({ x: box('lines/sku')?.x, y: box('lines/sku')?.y })
    expect(writing(editor)?.px.height).toBeLessThan(box('lines/sku')?.height ?? 0)
  })

  // Two ways to write one word that did not agree would each undo the other.
  test('are written by the properties’ own fields, one step each', () => {
    const { editor, session } = editorOver()
    const before = session.document()
    editor.dispatch({ type: 'write', id: 'title' })
    const [part] = writing(editor)?.parts ?? []
    expect(part !== undefined && 'field' in part && editor.state().properties.fields.includes(part.field)).toBe(true)
    editor.dispatch({ type: 'setProperty', key: '/content', value: 'Order of \uE000' })
    expect(read(writing(editor)?.parts)).toEqual(['/content=Order of \uE000'])
    editor.dispatch({ type: 'undo' })
    expect(session.document()).toEqual(before)
  })

  // In French, a word typed on the page is the French one, and the report's own stays.
  test('are the words of the language edited', () => {
    const { editor, session } = editorOver({
      ...richReport(),
      translations: [{ locale: 'fr-CH', words: [{ word: 'Introduction', text: 'Présentation' }], expressions: [] }],
    })
    editor.dispatch({ type: 'setLanguage', locale: 'fr-CH' })
    editor.dispatch({ type: 'write', id: 'intro' })
    expect(read(writing(editor)?.parts)).toEqual(['/content/0/text=Présentation'])
    editor.dispatch({ type: 'setProperty', key: '/content/0/text', value: 'Avant-propos' })
    expect(session.document().translations?.[0]?.words).toEqual([{ word: 'Introduction', text: 'Avant-propos' }])
    // A translation is of each run's words, so a value stands between their fields as what it is.
    editor.dispatch({ type: 'write', id: 'title' })
    expect(read(writing(editor)?.parts)).toEqual(['/content/0/text=', '[Customer]'])
  })

  // Left open under another selection, the frame would write into what is no longer selected.
  test('close with Escape’s action, another selection and the component’s end, and open again only when asked', () => {
    const { editor } = editorOver()
    editor.dispatch({ type: 'write', id: 'intro' })
    editor.dispatch({ type: 'stopWriting' })
    expect(writing(editor)).toBeNull()
    editor.dispatch({ type: 'write', id: 'intro' })
    editor.dispatch({ type: 'select', id: 'title' })
    expect(writing(editor)).toBeNull()
    editor.dispatch({ type: 'select', id: 'intro' })
    expect(writing(editor)).toBeNull()
    editor.dispatch({ type: 'write' })
    expect(writing(editor)?.key).toBe('intro')
    editor.dispatch({ type: 'delete' })
    expect(writing(editor)).toBeNull()
  })

  test('is refused with nothing selected, and for what the report does not hold', () => {
    const { editor } = editorOver()
    expect(editor.dispatch({ type: 'write' })).toMatchObject({ ok: false, code: 'nothing-selected' })
    expect(editor.dispatch({ type: 'write', id: 'nowhere' })).toMatchObject({ ok: false, code: 'not-found' })
  })
})
