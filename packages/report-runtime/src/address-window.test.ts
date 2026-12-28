import { ENVELOPE_WINDOW, mmToPt } from '@formancy/report-spec'
import type { Component, ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { addressWindow } from './address-window.js'
import { RenderRefusal } from './document.js'
import type { Block, Columns, ResolvedDocument } from './document.js'
import { PREVIEW_LABEL, resolveReport } from './resolve.js'
import { sampleData, sampleReport } from './test-support.js'

/**
 * The row with the address in an envelope's window (0141), found in the
 * resolved document for whatever prints it: what stands over it, the white
 * beside it taken as the window's, and what no engine places refused.
 */

const words = (id: string): Block => ({ kind: 'paragraph', id, runs: [{ text: id }] })
const white = (id: string, height: number): Block => ({ kind: 'spacer', id, height })
const row = (side: 'left' | 'right' = 'left', id = 'addresses'): Columns => ({
  kind: 'columns',
  id,
  envelopeWindow: side,
  columns: [
    { width: 200, blocks: [words('customer')] },
    { width: 'fill', blocks: [words('facts')] },
  ],
})

const page = { size: 'A4', orientation: 'portrait', margins: { top: 56.69, right: 56.69, bottom: 56.69, left: 56.69 } } as const
const documentOf = (body: readonly Block[], more: Partial<ResolvedDocument> = {}): ResolvedDocument => ({
  info: { title: 'Invoice', creationDate: '2026-12-28T00:00:00.000Z' },
  page,
  pageHeader: [],
  pageFooter: [],
  body,
  ...more,
})

/** The refusal `document` meets, as its code and what it is about. */
function refusal(document: ResolvedDocument): string {
  try {
    addressWindow(document)
  } catch (error) {
    if (error instanceof RenderRefusal) return `${error.code} ${String(error.subject)}`
    throw error
  }
  return 'none'
}

describe('the row in an envelope’s window', () => {
  // Every report that was prints as it did: a row that says nothing of a
  // window is a row, wherever it stands.
  test('is none where no row says so', () => {
    const { envelopeWindow: _none, ...plain } = row()
    expect(addressWindow(documentOf([words('sender'), plain]))).toBeUndefined()
  })

  // What a report says goes to the engine; lost on the way, the address
  // printed wherever the letterhead ended.
  test('is resolved from the report’s', () => {
    const report = sampleReport()
    const address: Component = {
      id: 'addresses',
      kind: 'columns',
      envelopeWindow: 'left',
      gap: mmToPt(20),
      columns: [
        { width: mmToPt(60), components: [] },
        { width: 'fill', components: [] },
      ],
    }
    const windowed: ReportDefinition = { ...report, regions: { ...report.regions, reportHeader: [address] } }
    const outcome = resolveReport(windowed, sampleData(), { mode: 'final', parameters: { from: '2026-01-01' }, creationDate: '2026-12-28T00:00:00Z' })
    if (!outcome.ok) throw new Error(JSON.stringify(outcome.errors))
    expect(addressWindow(outcome.document)).toMatchObject({ index: 0, column: 0, over: [], row: { id: 'addresses', envelopeWindow: 'left' } })
  })

  // The window decides the white over and under the address. Added to it,
  // the 12 pt a template has over its address would push the address down,
  // and the 18 pt under it the table, by as much.
  test('takes the white right over it and under it for its own', () => {
    const [sender, gap, own, after, more, table] = [words('sender'), white('gap', 12), row(), white('after', 18), white('more', 2), words('table')]
    const placed = addressWindow(documentOf([sender, white('high', 5), sender, gap, own, after, more, table, white('late', 40)]))
    expect(placed).toEqual({
      row: own,
      index: 4,
      column: 0,
      over: [sender, white('high', 5), sender],
      top: ENVELOPE_WINDOW.top,
      bottom: ENVELOPE_WINDOW.bottom,
      label: undefined,
      clear: ENVELOPE_WINDOW.clear - 20,
    })
    // More white than the window asks for is more than it asks for, and no less than none.
    expect(addressWindow(documentOf([own, white('after', 400)]))?.clear).toBe(ENVELOPE_WINDOW.top)
  })

  // A preview's label over the letterhead is no part of the report, and an
  // engine is told which paragraph that is.
  test('says which label the runtime put over it', () => {
    const report = sampleReport()
    const row_: Component = {
      id: 'addresses',
      kind: 'columns',
      envelopeWindow: 'left',
      columns: [
        { width: mmToPt(60), components: [] },
        { width: 'fill', components: [] },
      ],
    }
    const data = { ...sampleData(), completeness: { complete: false, captured: 1 } } as ReturnType<typeof sampleData>
    const windowed: ReportDefinition = { ...report, regions: { ...report.regions, reportHeader: [row_] } }
    const outcome = resolveReport(windowed, data, { mode: 'preview', parameters: { from: '2026-01-01' }, creationDate: '2026-12-28T00:00:00Z' })
    if (!outcome.ok) throw new Error(JSON.stringify(outcome.errors))
    expect(addressWindow(outcome.document)?.label?.runs).toEqual([{ text: PREVIEW_LABEL }])
    expect(addressWindow(documentOf([row()], { pageHeader: [words('running')] }))?.label).toBeUndefined()
  })

  test('has the address in its last column where the window is at the right', () => {
    expect(addressWindow(documentOf([row('right')]))?.column).toBe(1)
  })
})

describe('a row no engine can put in a window', () => {
  // A document a host changed after it was resolved. Printed all the same,
  // the address would stand somewhere, and nobody would be told.
  test('is refused, by its id', () => {
    expect(refusal(documentOf([row(), row('left', 'again')]))).toBe('unsupported again')
    expect(refusal(documentOf([{ kind: 'section', id: 'frame', blocks: [row()] }]))).toBe('unsupported addresses')
    expect(refusal(documentOf([{ kind: 'columns', columns: [{ width: 'fill', blocks: [row()] }] }]))).toBe('unsupported addresses')
    expect(refusal(documentOf([], { pageHeader: [row()] }))).toBe('unsupported addresses')
    expect(refusal(documentOf([], { firstPageHeader: [row()] }))).toBe('unsupported addresses')
    expect(refusal(documentOf([], { pageFooter: [row()] }))).toBe('unsupported addresses')
    expect(refusal(documentOf([row('middle' as 'left')]))).toBe('unsupported addresses')
  })

  // On another sheet the window is elsewhere, and after a page's end the
  // row is not on the page that is folded into the envelope.
  test('on another page than an A4 in portrait, over its top margin, or under a page’s end', () => {
    expect(refusal(documentOf([row()], { page: { ...page, size: 'Letter' } }))).toBe('unsupported addresses')
    expect(refusal(documentOf([row()], { page: { ...page, orientation: 'landscape' } }))).toBe('unsupported addresses')
    expect(refusal(documentOf([row()], { page: { ...page, margins: { ...page.margins, top: mmToPt(48) } } }))).toBe('unsupported addresses')
    expect(refusal(documentOf([words('cover'), { kind: 'pageBreak' }, row()]))).toBe('unsupported addresses')
    expect(refusal(documentOf([{ kind: 'section', blocks: [{ kind: 'pageBreak' }] }, row()]))).toBe('unsupported addresses')
  })

  test('refuses nothing of what the row itself holds', () => {
    expect(refusal(documentOf([words('sender'), row(), { kind: 'pageBreak' }, words('terms')]))).toBe('none')
  })
})
