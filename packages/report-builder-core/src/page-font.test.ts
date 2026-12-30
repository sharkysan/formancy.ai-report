import { componentAt, emptyReport, validateReport } from '@formancy/report-spec'
import type { Component, PrintStyle, ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { fontOf, isPale, sizeStep } from './page-font.js'
import { editorOver, richReport } from './test-support.js'

/**
 * How one text of the page is written (0145): its size, its weight, its
 * slant and its colour. The format has them in a style, which other texts
 * may have too, so what is held here is whose look changes and what is left
 * behind in the report's list of styles.
 */
const text = (id: string, words: string, more: object = {}): Component => ({ id, kind: 'text', content: [{ kind: 'text', text: words }], ...more })
const rich = richReport()
const table = rich.regions.body.find(({ kind }) => kind === 'table') as Component

/** A page of `body`, with `styles` and what the table reads. */
function page(body: readonly Component[], styles: readonly PrintStyle[] = []): ReportDefinition {
  const base = emptyReport('page', 'Page', 'en')
  const { datasets, parameters, aggregates, assets } = rich
  const report: ReportDefinition = { ...base, datasets, parameters, aggregates, assets, styles, regions: { ...base.regions, body } }
  const outcome = validateReport(report)
  if (!outcome.valid) throw new Error(outcome.errors.map(({ code, path, message }) => `${code} ${path} ${message}`).join(', '))
  return report
}

function over(report: ReportDefinition) {
  const { editor, session } = editorOver(report)
  const styleOf = (id: string): PrintStyle | undefined => {
    const now = session.document()
    return now.styles.find((style) => style.id === componentAt(now, id)?.component.style)
  }
  return { editor, session, styleOf }
}

describe('fontOf', () => {
  // What the list shows is what prints: a text that names no style is printed at 10 points, upright and black, and the box said nothing.
  test('is what a text prints in, where it says nothing too', () => {
    const report = page([text('plain', 'Plain'), text('loud', 'Loud', { style: 'loud' })], [{ id: 'loud', size: 16, bold: true, color: '#1f4e79' }])
    expect(fontOf(report, 'plain')).toEqual({ size: 10, bold: false, italic: false, color: '#000000' })
    expect(fontOf(report, 'loud')).toEqual({ size: 16, bold: true, italic: false, color: '#1f4e79' })
  })

  // A picture has no font: offered one, the press would do nothing.
  test('is none of what is no text', () => {
    const report = page([{ id: 'line', kind: 'line', thickness: 0.5 }])
    expect(fontOf(report, 'line')).toBeNull()
    expect(fontOf(report, 'nowhere')).toBeNull()
  })
})

describe('setFont', () => {
  // A style is every text's that has it: the customer's street grew with the title.
  test('changes the one text, and no other that looked the same', () => {
    const { editor, session, styleOf } = over(
      page([text('one', 'One', { style: 'loud' }), text('two', 'Two', { style: 'loud' })], [{ id: 'loud', size: 14, bold: true }]),
    )
    expect(editor.dispatch({ type: 'setFont', id: 'one', change: { size: 22 } }).ok).toBe(true)
    expect(styleOf('one')).toMatchObject({ size: 22, bold: true })
    expect(styleOf('two')).toEqual({ id: 'loud', size: 14, bold: true })
    expect(editor.state().status.text).toBe('The font is 22 points now.')
    editor.dispatch({ type: 'undo' })
    expect(componentAt(session.document(), 'one')?.component.style).toBe('loud')
    expect(session.document().styles).toHaveLength(1)
  })

  // Six presses on "larger" left six styles in the report, five of them nobody's, each a warning in the list of problems.
  test('leaves one style behind, however often it is pressed', () => {
    const { editor, session, styleOf } = over(
      page([text('one', 'One', { style: 'loud' }), text('two', 'Two', { style: 'loud' })], [{ id: 'loud', size: 14, bold: true }]),
    )
    for (const size of [16, 18, 20, 22]) editor.dispatch({ type: 'setFont', id: 'one', change: { size } })
    editor.dispatch({ type: 'setFont', id: 'one', change: { italic: true } })
    editor.dispatch({ type: 'setFont', id: 'one', change: { color: '#1f4e79' } })
    expect(session.document().styles).toHaveLength(2)
    expect(styleOf('one')).toMatchObject({ size: 22, bold: true, italic: true, color: '#1f4e79' })
    expect(editor.state().diagnostics.filter(({ code }) => code === 'unused-style')).toEqual([])
  })

  // Brought back by hand to what it was, it is what it was: a second style that says the same is one more to keep in step.
  test('goes back to the style it had, and to none where it says nothing any more', () => {
    const { editor, session } = over(
      page([text('one', 'One', { style: 'loud' }), text('two', 'Two', { style: 'loud' }), text('three', 'Three')], [{ id: 'loud', size: 14, bold: true }]),
    )
    editor.dispatch({ type: 'setFont', id: 'one', change: { bold: false } })
    editor.dispatch({ type: 'setFont', id: 'one', change: { bold: true } })
    expect(componentAt(session.document(), 'one')?.component.style).toBe('loud')
    editor.dispatch({ type: 'setFont', id: 'three', change: { bold: true } })
    editor.dispatch({ type: 'setFont', id: 'three', change: { bold: false } })
    expect(componentAt(session.document(), 'three')?.component.style).toBeUndefined()
    expect(session.document().styles.map(({ id }) => id)).toEqual(['loud'])
  })

  // A template's own style is the choice of whoever built it, offered in the builder: taken away as the last text left it, it was gone for good.
  test('leaves a style of the template where it is, worn or not', () => {
    const { editor, session } = over(
      page(
        [text('one', 'One', { style: 'loud' })],
        [
          { id: 'loud', size: 14, bold: true },
          { id: 'quiet', size: 14 },
        ],
      ),
    )
    editor.dispatch({ type: 'setFont', id: 'one', change: { bold: false } })
    expect(componentAt(session.document(), 'one')?.component.style).toBe('quiet')
    expect(session.document().styles.map(({ id }) => id)).toEqual(['loud', 'quiet'])
  })

  // A table's head may wear the same style: taken for the text's alone, "larger" at the text made the table's head larger.
  test('counts a table that wears the style as somebody else', () => {
    const { editor, session, styleOf } = over(
      page([text('one', 'One', { style: 'loud' }), { ...table, headerStyle: 'loud' } as Component], [...rich.styles, { id: 'loud', size: 14, bold: true }]),
    )
    editor.dispatch({ type: 'setFont', id: 'one', change: { size: 20 } })
    expect(styleOf('one')).toMatchObject({ size: 20 })
    expect(session.document().styles.find(({ id }) => id === 'loud')).toMatchObject({ size: 14 })
  })

  // Pressed as it is, it is no edit: an undo that changes nothing is taken for a broken one.
  test('is no edit where it says what is', () => {
    const { editor, session } = over(page([text('one', 'One')]))
    const before = session.document()
    editor.dispatch({ type: 'setFont', id: 'one', change: { size: 10 } })
    editor.dispatch({ type: 'setFont', id: 'one', change: { color: '#000000' } })
    expect(session.document()).toBe(before)
  })

  // 4 to 96 points is what the format prints, and the person is told in the field's words, not by a report that stays as it was.
  test('refuses a size nothing is printed in, and what is no text', () => {
    const { editor, session } = over(page([text('one', 'One')]))
    const before = session.document()
    for (const size of [3, 97, Number.NaN]) expect(editor.dispatch({ type: 'setFont', id: 'one', change: { size } }).ok).toBe(false)
    expect(editor.state().status.text).toBe('A size is from 4 to 96.')
    expect(editor.dispatch({ type: 'setFont', id: 'gone', change: { bold: true } }).ok).toBe(false)
    expect(session.document()).toBe(before)
  })
})

describe('a text of a page whose text is all larger', () => {
  // The list said 16 and the page printed 17.6 (0147); and whoever typed 18 got 19.8.
  test('is said and changed in the size it prints at', () => {
    const base = page([text('one', 'One'), text('two', 'Two'), { ...table }], rich.styles)
    const { editor, session, styleOf } = over({ ...base, page: { ...base.page, textPercent: 110 } })
    expect(fontOf(session.document(), 'one')?.size).toBe(11)
    editor.dispatch({ type: 'setFont', id: 'one', change: { size: 18 } })
    expect([fontOf(session.document(), 'one')?.size, styleOf('one')?.size]).toEqual([18, 16.36])
    editor.dispatch({ type: 'copyFont', id: 'one', to: ['two'] })
    expect([fontOf(session.document(), 'two')?.size, styleOf('two')?.size]).toEqual([18, 16.36])
    // A press at a time, down through every size: 16 was 16.005, whose next size down was 16.
    const seen: number[] = []
    for (let press = 0; press < 4; press += 1) {
      const size = sizeStep(fontOf(session.document(), 'one')?.size ?? 0, false) ?? 0
      editor.dispatch({ type: 'setFont', id: 'one', change: { size } })
      seen.push(fontOf(session.document(), 'one')?.size ?? 0)
    }
    expect(seen).toEqual([16, 14, 12, 11])
  })
})

describe('copyFont', () => {
  // An address of three lines was made larger line by line, and one of them forgotten between two others.
  test('writes the other lines as the one is written, each where it stood, in one step', () => {
    const { editor, session, styleOf } = over(
      page(
        [text('one', 'One'), text('two', 'Two', { style: 'right' }), text('three', 'Three'), { ...table }],
        [...rich.styles, { id: 'right', align: 'right' }],
      ),
    )
    editor.dispatch({ type: 'setFont', id: 'one', change: { size: 12 } })
    editor.dispatch({ type: 'setFont', id: 'one', change: { bold: true } })
    const before = session.document()
    expect(editor.dispatch({ type: 'copyFont', id: 'one', to: ['two', 'three', table.id] }).ok).toBe(true)
    expect(['one', 'two', 'three'].map((id) => fontOf(session.document(), id))).toEqual(
      Array(3).fill({ size: 12, bold: true, italic: false, color: '#000000' }),
    )
    expect([styleOf('two')?.align, styleOf('three')?.align]).toEqual(['right', undefined])
    // One look, one style: the two that are the same wear the same.
    expect(styleOf('three')?.id).toBe(styleOf('one')?.id)
    editor.dispatch({ type: 'undo' })
    expect(session.document()).toEqual(before)
  })
})

describe('sizeStep', () => {
  // The sizes a word processor offers: from 10 a press goes to 11 and not to 10.1, and from 18 to 20.
  test('goes to the next size a person knows, from one between them too, and stops at either end', () => {
    expect([sizeStep(10, true), sizeStep(10, false), sizeStep(18, true), sizeStep(10.5, true), sizeStep(10.5, false)]).toEqual([11, 9, 20, 11, 10])
    expect([sizeStep(96, true), sizeStep(6, false), sizeStep(5, false)]).toEqual([undefined, undefined, undefined])
  })
})

describe('isPale', () => {
  // Yellow words look well on a screen, and nobody reads them on paper.
  test('says of a colour that it is hard to read on white paper', () => {
    expect(['#000000', '#555555', '#1f4e79', '#b00020'].map(isPale)).toEqual([false, false, false, false])
    expect(['#ffff00', '#cccccc', '#ffffff', '#ffa500'].map(isPale)).toEqual([true, true, true, true])
  })
})
