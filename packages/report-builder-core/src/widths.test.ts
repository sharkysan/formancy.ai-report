/**
 * A width drawn by its edge in the design view (0108): which edges what is
 * selected has, whose width each moves and which way, what the page looks
 * like while one is drawn, and the one step it leaves.
 */
import type { ReportDefinition, TableColumn, Width } from '@formancy/report-spec'
import { componentAt, mmToPt, ptToMm } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import type { ReportEditor } from './editor.js'
import { PX_PER_PT } from './geometry.js'
import { editorOver, richReport } from './test-support.js'

/** The rich report, its table of columns of these widths. */
function tableOf(...widths: Width[]): ReportDefinition {
  const report = richReport()
  const body = report.regions.body.map((component) => {
    if (component.kind !== 'table') return component
    const [first] = component.columns
    const columns = widths.map((width, index): TableColumn => ({ ...(first as TableColumn), id: `c${index}`, header: `C${index}`, width }))
    const { group: _group, totals: _totals, ...rest } = component
    return { ...rest, columns }
  })
  return { ...report, regions: { ...report.regions, body } }
}

const edges = (editor: ReportEditor) => editor.state().canvas.edges
const labels = (editor: ReportEditor) => edges(editor).map(({ label }) => label)
const boxOf = (editor: ReportEditor, key: string) => editor.state().canvas.boxes.find((box) => box.key === key)?.pt
const pixels = (mm: number, zoom = 1): number => mmToPt(mm) * PX_PER_PT * zoom
const widthOf = (report: ReportDefinition, id: string, column?: string): unknown => {
  const component = componentAt(report, id)?.component
  if (component?.kind === 'table') return component.columns.find((candidate) => candidate.id === column)?.width
  return component !== undefined && 'width' in component ? component.width : undefined
}

describe('the edges that can be drawn', () => {
  // An edge drawn over everything would be taken hold of where a person
  // meant to select or to drag the box under it.
  test('are the selection’s alone', () => {
    const { editor } = editorOver()
    expect(edges(editor)).toEqual([])
    editor.dispatch({ type: 'select', id: 'intro' })
    expect(edges(editor)).toEqual([])
    editor.dispatch({ type: 'select', id: 'logo-image' })
    const box = boxOf(editor, 'logo-image')
    expect(edges(editor).map(({ label, px }) => ({ label, x: px.x, width: px.width }))).toEqual([
      { label: 'Width (mm)', x: expect.closeTo(((box?.x ?? 0) + (box?.width ?? 0)) * PX_PER_PT, 1), width: 0 },
    ])
  })

  // The edge follows the hand only where the width it moves is on the side
  // that does: past the column that fills the rest, a column made wider
  // moves its left edge, and the edge drawn would stand still or run away.
  test.each<{ widths: Width[]; expected: string[] }>([
    { widths: [60, 'fill', 60, 80], expected: ['C0: Width (mm)', 'C2: Width (mm)', 'C3: Width (mm)'] },
    { widths: [60, 80, 'fill'], expected: ['C0: Width (mm)', 'C1: Width (mm)'] },
    { widths: ['fill', 60], expected: ['C1: Width (mm)'] },
    { widths: [60, 80], expected: ['C0: Width (mm)', 'C1: Width (mm)'] },
    { widths: [60, 'fill', 70, 'fill', 80], expected: ['C0: Width (mm)', 'C1: Width (mm)', 'C4: Width (mm)'] },
    { widths: ['fill', 'fill', 'fill'], expected: ['C0: Width (mm)'] },
    { widths: ['fill'], expected: [] },
  ])('of columns of $widths are $expected', ({ widths, expected }) => {
    const { editor } = editorOver(tableOf(...widths))
    for (const column of [undefined, 'c1']) {
      editor.dispatch({ type: 'select', id: 'lines', ...(column === undefined ? {} : { column }) })
      expect(labels(editor)).toEqual(expected)
    }
  })

  test.each<{ widths: Width[] }>([
    { widths: [60, 'fill', 60, 80] },
    { widths: ['fill', 'fill', 'fill'] },
    { widths: [60, 'fill', 70, 'fill', 80] },
    { widths: [60, 80, 'fill'] },
    { widths: [60, 80] },
  ])('of columns of $widths each go where they are drawn', ({ widths }) => {
    const { editor } = editorOver(tableOf(...widths))
    editor.dispatch({ type: 'select', id: 'lines' })
    for (const { key, px } of edges(editor)) {
      expect(editor.dispatch({ type: 'resize', edge: key, by: pixels(5) })).toEqual({ ok: true })
      // Within half a step: a width drawn lands on one.
      expect(Math.abs((edges(editor).find((edge) => edge.key === key)?.px.x ?? 0) - px.x - pixels(5))).toBeLessThan(pixels(0.26))
      editor.dispatch({ type: 'cancelResize' })
    }
  })

  test('are a layout’s columns too, and a code’s size', () => {
    const { editor, session } = editorOver()
    editor.dispatch({ type: 'select', id: 'heading' })
    expect(edges(editor)).toHaveLength(1)
    const [edge] = edges(editor)
    editor.dispatch({ type: 'resize', edge: edge?.key ?? '', by: pixels(-10) })
    expect(editor.dispatch({ type: 'endResize' })).toEqual({ ok: true })
    const heading = componentAt(session.document(), 'heading')?.component
    expect(heading?.kind === 'columns' ? heading.columns[0]?.width : undefined).toBeCloseTo(120 - mmToPt(10), 0)
    editor.dispatch({ type: 'select', id: 'order-code' })
    expect(labels(editor)).toEqual(['Size (mm)'])
  })
})

describe('a width drawn', () => {
  const sku = (editor: ReportEditor): string => {
    editor.dispatch({ type: 'select', id: 'lines', column: 'sku' })
    return edges(editor)[0]?.key ?? ''
  }

  // A page that stayed as it was until the button came up would be drawn
  // blind; one that committed on the way would leave an undo step a pixel.
  test('lays the page out as it would be, says its width, and changes nothing until it ends', () => {
    const { editor, session } = editorOver()
    const key = sku(editor)
    const before = session.document()
    const amount = boxOf(editor, 'lines/amount')?.width ?? 0
    editor.dispatch({ type: 'resize', edge: key, by: pixels(10) })
    expect(session.document()).toBe(before)
    expect(session.canUndo()).toBe(false)
    const mm = Math.round((ptToMm(80) + 10) * 2) / 2
    expect(edges(editor)[0]?.drawn).toBe(`${mm} mm`)
    expect(boxOf(editor, 'lines/sku')?.width).toBeCloseTo(mmToPt(mm), 1)
    expect(boxOf(editor, 'lines/amount')?.width).toBeCloseTo(amount - mmToPt(mm) + 80, 1)
    expect(editor.dispatch({ type: 'endResize' })).toEqual({ ok: true })
    expect(widthOf(session.document(), 'lines', 'sku')).toBe(mmToPt(mm))
    expect(editor.state().status.text).toContain('Width')
    expect(edges(editor)[0]?.drawn).toBeUndefined()
    editor.dispatch({ type: 'undo' })
    expect(session.document()).toEqual(before)
    expect(session.canUndo()).toBe(false)
  })

  // Drawn on a page at half its size, a hand's width is twice the paper's.
  test('is measured at the zoom', () => {
    const { editor, session } = editorOver()
    editor.dispatch({ type: 'setZoom', zoom: 0.5 })
    editor.dispatch({ type: 'resize', edge: sku(editor), by: pixels(10, 0.5) })
    editor.dispatch({ type: 'endResize' })
    expect(ptToMm(widthOf(session.document(), 'lines', 'sku') as number)).toBeCloseTo(ptToMm(80) + 10, 0)
  })

  // A click on an edge is no edit: 80 pt is 28.22 mm, on no step of the hand's.
  test('not moved, or let go of, leaves the width it had', () => {
    const { editor, session } = editorOver()
    const before = session.document()
    const key = sku(editor)
    editor.dispatch({ type: 'resize', edge: key, by: 0 })
    editor.dispatch({ type: 'endResize' })
    expect(session.document()).toBe(before)
    editor.dispatch({ type: 'resize', edge: key, by: pixels(10) })
    editor.dispatch({ type: 'cancelResize' })
    expect(editor.dispatch({ type: 'endResize' })).toEqual({ ok: true })
    expect(session.document()).toBe(before)
    expect(boxOf(editor, 'lines/sku')?.width).toBe(80)
  })

  // Past what the format allows, a drag that jumped back or refused at the
  // end would lose the width a person had drawn down to.
  test('stops at the last width the report takes', () => {
    const { editor, session } = editorOver()
    editor.dispatch({ type: 'select', id: 'sales' })
    const key = edges(editor)[0]?.key ?? ''
    for (const mm of [-20, -40, -80, -300]) editor.dispatch({ type: 'resize', edge: key, by: pixels(mm) })
    expect(editor.dispatch({ type: 'endResize' })).toEqual({ ok: true })
    expect(widthOf(session.document(), 'sales')).toBeCloseTo(300 - mmToPt(80), 0)
    expect(editor.state().properties.fields.every((field) => field.error === undefined)).toBe(true)
  })

  // The report changed under a drag -- by another builder, or an undo -- is
  // not the one the width was drawn on.
  test('is let go of when the report or the selection changes, and refused for an edge that is none', () => {
    const { editor, session } = editorOver()
    editor.dispatch({ type: 'setProperty', key: '/title', value: 'Another' })
    editor.dispatch({ type: 'resize', edge: sku(editor), by: pixels(10) })
    session.undo()
    expect(edges(editor)[0]?.drawn).toBeUndefined()
    editor.dispatch({ type: 'resize', edge: sku(editor), by: pixels(10) })
    editor.dispatch({ type: 'select', id: 'intro' })
    const before = session.document()
    expect(editor.dispatch({ type: 'endResize' })).toEqual({ ok: true })
    expect(session.document()).toBe(before)
    expect(editor.dispatch({ type: 'resize', edge: 'lines/sku/width', by: 10 })).toMatchObject({ ok: false, code: 'not-found' })
  })
})
