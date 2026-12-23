import type { Selection } from '@formancy/report-builder-core'
import { STARTER_IMAGES, STARTERS } from '@formancy/report-corpus'
import type { BoxSubject, DrawnBox } from '@formancy/report-render-pdf/browser'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeAll, expect, test, vi } from 'vitest'
import { studioImages } from '../images/image-store.js'
import { decodeStarters, encodeStarters } from '../starters/codec.js'
import { studioStarters } from '../starters/starters.js'
import { createWorkspace } from '../workspace.js'
import type { Opened, Workspace } from '../workspace.js'
import type { PreviewOutcome, PreviewRequest } from './pipeline.js'
import { PreviewPane } from './preview-pane.js'

/**
 * A click on the Preview's paper selects in the builder what printed there,
 * and the paper outlines what the builder has selected (0102): the
 * invoice starter resolved and drawn by the real pipeline, with the boxes
 * its render reports, over a PDF.js stand-in, since jsdom has no canvas.
 * A page's scale and the selection's mark are read from the DOM -- the
 * mark is hidden from the accessibility tree, the builder's outline being
 * what says what is selected -- and a click is placed by that scale, jsdom
 * laying nothing out.
 */

/** A box the pipeline adds to every render, of a component no outline holds: as a change held for review adds one. */
const UNKNOWN_ID = 'added-by-a-change'
const UNKNOWN: DrawnBox = { subject: { component: UNKNOWN_ID }, page: 1, depth: 9, box: { left: 1, top: 1, width: 2, height: 2 } }

const seen = vi.hoisted(() => ({ boxes: [] as readonly DrawnBox[] }))

vi.mock('./pipeline.js', async (importOriginal) => {
  const pipeline = await importOriginal<typeof import('./pipeline.js')>()
  return {
    ...pipeline,
    preview: async (request: PreviewRequest, signal: AbortSignal, options?: { readonly maxPages?: number }): Promise<PreviewOutcome> => {
      const outcome = await pipeline.preview(request, signal, options)
      if (outcome.kind !== 'printed') return outcome
      seen.boxes = [...outcome.boxes, UNKNOWN]
      return { ...outcome, boxes: seen.boxes }
    },
  }
})

vi.mock('./pdf-document.js', () => ({
  loadPdf: () => ({
    promise: Promise.resolve({
      pageCount: 1,
      pageSize: () => Promise.resolve({ width: 595.28, height: 841.89 }),
      drawPage: () => ({ done: Promise.resolve(), cancel: () => undefined }),
    }),
    destroy: () => undefined,
  }),
}))

const { starters, images } = decodeStarters(encodeStarters(STARTERS, STARTER_IMAGES))
let workspace: Workspace | undefined

beforeAll(() => {
  // jsdom has no object URLs; the download links need them.
  URL.createObjectURL = () => 'blob:click-select'
  URL.revokeObjectURL = () => undefined
})

afterEach(() => {
  cleanup()
  workspace?.dispose()
  seen.boxes = []
})

/** The invoice's Preview, printed, and its first page as drawn. */
async function invoice(): Promise<{ readonly opened: Opened; readonly page: HTMLElement; readonly scale: number }> {
  const listed = studioStarters(starters)
  const kept = studioImages(images)
  workspace = createWorkspace(listed, { images: kept.store })
  const opened = workspace.open('invoice')
  render(<PreviewPane id="preview" place="beside" opened={opened} images={kept.resolve} select={() => undefined} />)
  await screen.findByText('Preview: up to date.')
  const page = await screen.findByRole('group', { name: 'Page 1 of 1' })
  return { opened, page, scale: Number(page.style.getPropertyValue('--total-scale-factor')) }
}

/** The first box on page 1 whose subject `wanted` takes, the innermost first. */
const boxOf = (wanted: (subject: BoxSubject) => boolean): DrawnBox => {
  const found = seen.boxes.filter((each) => each.page === 1 && wanted(each.subject)).sort((a, b) => b.depth - a.depth)[0]
  if (found === undefined) throw new Error('the invoice reports no such box on page 1')
  return found
}

/** A component's own box, not a column's, nor the one no outline holds: the innermost there is. */
const component = (subject: BoxSubject): boolean => 'component' in subject && subject.column === undefined && subject.component !== UNKNOWN_ID

/** A click at the middle of `box`'s rectangle on `page`, drawn at `scale`. */
const clickAt = (page: HTMLElement, scale: number, { box }: DrawnBox): void => {
  fireEvent.click(page, { clientX: (box.left + box.width / 2) * scale, clientY: (box.top + box.height / 2) * scale })
}

/** The selection's marks on `page`, each its left and top in points. */
const marks = (page: HTMLElement, scale: number): number[][] =>
  [...page.querySelectorAll<HTMLElement>('.paper-mark')].map((mark) =>
    ['left', 'top'].map((side) => Math.round((parseFloat(mark.style.getPropertyValue(side)) / scale) * 100) / 100),
  )

// What a click lands on is selected in the builder, as its outline row
// would select it: the innermost component -- the invoice's customer,
// inside its columns -- a table's column by its cell, the QR-bill's slip. The paper outlines each where it landed, which a click on the
// paper and a row of the outline alike leave selected.
test('selects in the builder the paragraph, the column and the slip a click lands on, and outlines each', async () => {
  const { opened, page, scale } = await invoice()
  const selected = (): Selection | null => opened.editor.state().selection
  const paragraph = boxOf(component)
  const column = boxOf((subject) => 'component' in subject && subject.column !== undefined)
  const slip = boxOf((subject) => 'part' in subject)
  const id = (box: DrawnBox): string => ('component' in box.subject ? box.subject.component : '')

  clickAt(page, scale, paragraph)
  await waitFor(() => expect(selected()).toEqual({ id: id(paragraph) }))
  await waitFor(() => expect(marks(page, scale)).toEqual([[paragraph.box.left, paragraph.box.top].map((at) => Math.round(at * 100) / 100)]))
  clickAt(page, scale, column)
  await waitFor(() => expect(selected()).toEqual({ id: id(column), column: (column.subject as { column: string }).column }))
  clickAt(page, scale, slip)
  await waitFor(() => expect(selected()).toEqual({ part: 'paymentPart' }))
  await waitFor(() => expect(marks(page, scale)).toEqual([[slip.box.left, slip.box.top].map((at) => Math.round(at * 100) / 100)]))
  act(() => void opened.editor.dispatch({ type: 'select', id: id(paragraph) }))
  await waitFor(() => expect(marks(page, scale)).toHaveLength(1))
  expect(marks(page, scale)[0]).toEqual([paragraph.box.left, paragraph.box.top].map((at) => Math.round(at * 100) / 100))
})

// A component no outline holds -- one a change held for review adds --
// is printed but cannot be selected: the click selects nothing, and what
// the builder had selected stays selected.
test('selects nothing where a click lands on a component the outline does not hold', async () => {
  const { opened, page, scale } = await invoice()
  const paragraph = boxOf(component)
  clickAt(page, scale, paragraph)
  await waitFor(() => expect(opened.editor.state().selection).not.toBeNull())
  const before = opened.editor.state().selection
  clickAt(page, scale, UNKNOWN)
  expect(opened.editor.state().selection).toEqual(before)
})
