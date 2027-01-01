import { componentAt, emptyReport, validateReport } from '@formancy/report-spec'
import type { Component, PrintStyle, ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { pageFaces } from './page-letters.js'
import type { PageFaces } from './page-letters.js'
import { blockFontOf } from './page-block-font.js'
import { editorOver, richReport } from './test-support.js'

/**
 * One text in a font of its own (0152): the page stays as it is, the same
 * faces may stand on several texts, and a text that names none follows the
 * page.
 */
const digest = (letter: string): string => `sha256:${letter.repeat(64)}`
const SERIF: PageFaces = { normal: digest('a'), bold: digest('b'), italic: digest('c'), boldItalic: digest('d') }
const OTHER: PageFaces = { normal: digest('e'), bold: digest('e'), italic: digest('e'), boldItalic: digest('e') }
const text = (id: string, words: string, more: object = {}): Component => ({ id, kind: 'text', content: [{ kind: 'text', text: words }], ...more })
const rich = richReport()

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

describe('blockFontOf', () => {
  test('is the page where a text names no font of its own', () => {
    const report = page([text('one', 'One')])
    expect(blockFontOf(report, 'one')).toEqual({ of: 'page' })
  })

  test('is none of what is no text', () => {
    const report = page([{ id: 'line', kind: 'line', thickness: 0.5 }])
    expect(blockFontOf(report, 'line')).toBeNull()
  })
})

describe('setBlockFont', () => {
  // Without this, a title in another family would rewrite the whole page.
  test('writes one text in the faces, and leaves the page and every other text as they were', () => {
    const { editor, session, styleOf } = over(page([text('one', 'One', { style: 'title' }), text('two', 'Two')], [{ id: 'title', size: 16, bold: true }]))
    expect(editor.dispatch({ type: 'setBlockFont', id: 'one', faces: SERIF, name: 'Classic' }).ok).toBe(true)
    const now = session.document()
    expect(pageFaces(now)).toBeNull()
    expect(styleOf('one')?.font).toBe('face-1')
    expect(styleOf('one')?.size).toBe(16)
    expect(styleOf('two')?.font).toBeUndefined()
    expect(now.fonts?.['face-1']?.normal).toBeDefined()
    expect(blockFontOf(now, 'one')).toEqual({ of: 'faces', faces: SERIF })
    expect(blockFontOf(now, 'two')).toEqual({ of: 'page' })
    expect(editor.state().status.text).toMatch(/Classic|Schrift|font/)
  })

  // The same file uploaded once is chosen twice: mapping it twice would spend two of the eight tokens for one font.
  test('reuses the token already mapped to those faces, on a second text', () => {
    const { editor, session, styleOf } = over(page([text('one', 'One'), text('two', 'Two')]))
    expect(editor.dispatch({ type: 'setBlockFont', id: 'one', faces: SERIF, name: 'Classic' }).ok).toBe(true)
    expect(editor.dispatch({ type: 'setBlockFont', id: 'two', faces: SERIF, name: 'Classic' }).ok).toBe(true)
    expect(styleOf('one')?.font).toBe('face-1')
    expect(styleOf('two')?.font).toBe('face-1')
    expect(Object.keys(session.document().fonts ?? {})).toEqual(['face-1'])
  })

  test('gives a text back to the page, and drops a token nothing names any more', () => {
    const { editor, session, styleOf } = over(page([text('one', 'One'), text('two', 'Two')]))
    editor.dispatch({ type: 'setBlockFont', id: 'one', faces: SERIF, name: 'Classic' })
    editor.dispatch({ type: 'setBlockFont', id: 'two', faces: OTHER, name: 'Other' })
    expect(editor.dispatch({ type: 'setBlockFont', id: 'one', faces: null, name: '' }).ok).toBe(true)
    expect(styleOf('one')?.font).toBeUndefined()
    expect(styleOf('two')?.font).toBe('face-2')
    expect(session.document().fonts?.['face-1']).toBeUndefined()
    expect(session.document().fonts?.['face-2']).toBeDefined()
    expect(blockFontOf(session.document(), 'one')).toEqual({ of: 'page' })
  })

  test('is one undo step', () => {
    const { editor, session } = over(page([text('one', 'One')]))
    const before = session.document()
    editor.dispatch({ type: 'setBlockFont', id: 'one', faces: SERIF, name: 'Classic' })
    editor.dispatch({ type: 'undo' })
    expect(session.document()).toEqual(before)
  })

  test('refuses what is no text, and a ninth family when eight tokens are taken', () => {
    const texts = Array.from({ length: 9 }, (_, index) => text(`t${String(index)}`, `T${String(index)}`))
    const { editor } = over(page([...texts, { id: 'line', kind: 'line', thickness: 0.5 }]))
    expect(editor.dispatch({ type: 'setBlockFont', id: 'line', faces: SERIF, name: 'Classic' }).ok).toBe(false)
    for (let index = 0; index < 8; index += 1) {
      const faces: PageFaces = {
        normal: digest(index.toString(16)),
        bold: digest(index.toString(16)),
        italic: digest(index.toString(16)),
        boldItalic: digest(index.toString(16)),
      }
      expect(editor.dispatch({ type: 'setBlockFont', id: `t${String(index)}`, faces, name: `F${String(index)}` }).ok).toBe(true)
    }
    expect(editor.dispatch({ type: 'setBlockFont', id: 't8', faces: SERIF, name: 'Classic' }).ok).toBe(false)
  })
})
