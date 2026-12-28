// @vitest-environment node
import { createReportEditor } from '@formancy/report-builder-core'
import type { EditorAction } from '@formancy/report-builder-core'
import { openReportSession } from '@formancy/report-core'
import { expectation, readDocx, readPdf, starterImages, STARTERS, verify, verifyDocx } from '@formancy/report-corpus'
import { renderDocx } from '@formancy/report-render-docx'
import { renderPdfWithBoxes } from '@formancy/report-render-pdf'
import { resolveReport } from '@formancy/report-runtime'
import { mmToPt } from '@formancy/report-spec'
import { expect, test } from 'vitest'

/**
 * What somebody puts beside each other or to a side, as it prints (0138):
 * the logo where it was said to stand, to a point, on the quotation's page,
 * and a Word file of the same. Read from where the renderer says each
 * component drew, with the whole page held by the corpus's own checks.
 */

const quotation = STARTERS.find(({ id }) => id === 'quotation')
const [LEFT, WIDTH] = [mmToPt(20), mmToPt(170)]

/** Where the parts named stand on the quotation once `actions` were done, each from the left of what the page prints, in points, and how far down. */
async function printed(
  actions: readonly EditorAction[],
  ...ids: readonly string[]
): Promise<readonly { readonly left: number; readonly right: number; readonly top: number }[]> {
  if (quotation === undefined) throw new Error('no quotation')
  const opened = openReportSession(quotation.report)
  if (!opened.ok) throw new Error('the quotation is refused')
  const editor = createReportEditor(opened.session)
  for (const action of actions) {
    const outcome = editor.dispatch(action)
    if (!outcome.ok) throw new Error(outcome.message)
  }
  editor.dispose()
  const options = { mode: 'preview', parameters: quotation.parameters, images: starterImages, creationDate: '2026-12-28T00:00:00Z' } as const
  const resolved = resolveReport(opened.session.document(), quotation.data, options)
  if (!resolved.ok) throw new Error(resolved.errors.map(({ message }) => message).join('; '))
  const { document } = resolved
  const { boxes, pdf } = await renderPdfWithBoxes(document, { maxPages: 5 })
  const fixture = { id: 'quotation', title: 'quotation', document, maxPages: 5, expect: expectation(document, { maxPagesExpected: 5 }) }
  expect([verify(fixture, await readPdf(pdf)), await verifyDocx(fixture, readDocx(renderDocx(document)))]).toEqual([[], []])
  return ids.map((id) => {
    const box = boxes.find(({ subject }) => 'component' in subject && subject.component === id)?.box
    if (box === undefined) throw new Error(`${id} is not printed`)
    return { left: box.left - LEFT, right: box.left + box.width - LEFT, top: box.top }
  })
}

const near = (points: number): number => Math.round(points)

test('the logo beside the sender stands level with it, past its one line and what is free between them, and further with the edge', async () => {
  const beside: EditorAction = { type: 'putBeside', key: 'logo', beside: 'sender', side: 'right', printed: { widths: { sender: { line: mmToPt(108.4) } } } }
  const [logo, sender] = await printed([beside], 'logo', 'sender')
  expect([near(logo?.left ?? 0), near((logo?.top ?? 0) - (sender?.top ?? 0))]).toEqual([near(mmToPt(109 + 5)), 0])
  const rows = createReportEditor((openReportSession(quotation?.report) as { session: Parameters<typeof createReportEditor>[0] }).session)
  rows.dispatch(beside)
  const row =
    rows
      .state()
      .outline.find(({ region }) => region === 'reportHeader')
      ?.nodes.find(({ kind }) => kind === 'columns')?.id ?? ''
  rows.dispose()
  const [moved] = await printed([beside, { type: 'setEdge', row, after: 0, millimetres: 120 }], 'logo')
  expect(near(moved?.left ?? 0)).toBe(near(mmToPt(125)))
})

test('at the right it ends where the page does, and in the middle it has as much on either side', async () => {
  const [right] = await printed([{ type: 'alignOnPage', key: 'logo', align: 'right' }], 'logo')
  expect(near(right?.right ?? 0)).toBe(near(WIDTH))
  const [middle] = await printed([{ type: 'alignOnPage', key: 'logo', align: 'center' }], 'logo')
  expect(near((middle?.left ?? 0) + (middle?.right ?? 0))).toBe(near(WIDTH))
  // Beside another it is in the middle of its own column.
  const [both] = await printed(
    [
      { type: 'putBeside', key: 'logo', beside: 'terms', side: 'right', printed: { widths: { terms: { line: mmToPt(20) } } } },
      { type: 'alignOnPage', key: 'logo', align: 'center' },
    ],
    'logo',
  )
  // Half of the page is the one's, five millimetres are free, and the rest is its own.
  expect(near((both?.left ?? 0) + (both?.right ?? 0))).toBe(near(mmToPt(82 + 5) + WIDTH))
})

test('a text at the right ends there, and the one beside it stays where it was', async () => {
  const [terms, sender] = await printed([{ type: 'alignOnPage', key: 'terms', align: 'right' }], 'terms', 'sender')
  expect([near(terms?.right ?? 0), near(sender?.left ?? 0)]).toEqual([near(WIDTH), 0])
})

// Its column no wider than itself, a logo at the right of it had no room before it: neither writer printed the page.
test('at the right of the narrowest column it can have, it prints', async () => {
  const [logo, sender] = await printed(
    [
      { type: 'putBeside', key: 'logo', beside: 'terms', side: 'left', printed: { align: 'right' } },
      {
        type: 'putBeside',
        key: 'sender',
        beside: 'terms',
        side: 'right',
        printed: { widths: { sender: { line: mmToPt(200) }, terms: { line: mmToPt(200) } } },
      },
    ],
    'logo',
    'sender',
  )
  expect(near(logo?.right ?? 0)).toBe(near(mmToPt(16)))
  expect(sender?.left ?? 0).toBeGreaterThan(logo?.right ?? Infinity)
})
