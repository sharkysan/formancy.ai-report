// @vitest-environment node
import { createReportEditor, pageBlocks, pageWhites } from '@formancy/report-builder-core'
import { insertComponent, openReportSession } from '@formancy/report-core'
import { starterImages, STARTERS } from '@formancy/report-corpus'
import { renderPdfWithBoxes } from '@formancy/report-render-pdf'
import { resolveReport } from '@formancy/report-runtime'
import type { ReportDefinition } from '@formancy/report-spec'
import { expect, test } from 'vitest'
import { spanOf } from './page-places.js'
import type { Span } from './page-places.js'

/**
 * The white report-builder-core says there is between two parts, held to
 * what every starter prints (0137): the number beside it is what a ruler
 * says on the paper, or it is worth nothing. Read from where the renderer
 * says each component drew, which its own tests hold to the PDF.
 */

type Starter = (typeof STARTERS)[number]

/** A table's cell is this much larger than its words, over and under them, in points: the number is to the cell. */
const CELL = 2.5

/** Where more is printed than is said: a photo or a place to sign begins its box with room of its own, a framed section with its frame's, and over a previewed e-invoice stands that it is none. */
const LONGER: Readonly<Record<string, readonly string[]>> = {
  'service-inspection': ['defects', 'sign-off'],
  'e-invoice': ['logo'],
  'e-invoice-xrechnung': ['logo'],
  'flat-handover': ['photos-2', 'line-12', 'owner-places'],
}

/** The white of `report` between two things on one page, or over the first: what is said and what is printed, in points, by what stands under it. */
async function whitesOf(
  report: ReportDefinition,
  starter: Starter,
): Promise<readonly { readonly key: string; readonly said: number; readonly printed: number }[]> {
  const opened = openReportSession(report)
  if (!opened.ok) throw new Error('the starter is refused')
  const editor = createReportEditor(opened.session)
  const whites = pageWhites(report, editor.state(), pageBlocks(editor.state()), 'en')
  editor.dispose()
  const resolved = resolveReport(report, starter.data, {
    mode: 'preview',
    parameters: starter.parameters,
    images: starterImages,
    creationDate: '2026-12-28T00:00:00Z',
  })
  if (!resolved.ok) throw new Error(resolved.errors.map(({ message }) => message).join('; '))
  const { boxes } = await renderPdfWithBoxes(resolved.document, { maxPages: 40 })
  let over: Span | undefined
  return whites.flatMap((white) => {
    const span = spanOf(white, boxes)
    if (span === undefined) return []
    const [foot, { page, top }] = [over?.to ?? { page: 1, bottom: 0 }, span.from]
    over = span
    return foot.page === page && (foot.bottom > 0 || white.edge) ? [{ key: white.key, said: white.height, printed: top - foot.bottom }] : []
  })
}

// It said 0 where 2.1 mm were printed under a first page's header, and 0
// over a logo that stands 20 mm down the paper.
test.each(STARTERS.map((starter) => [starter.id, starter] as const))('the number is what %s prints', async (id, starter) => {
  const whites = await whitesOf(starter.report, starter)
  expect(whites.length).toBeGreaterThan(1)
  for (const { key, said, printed } of whites) {
    const more = printed - said
    if (LONGER[id]?.includes(key) === true) expect(more, key).toBeGreaterThan(0.1)
    else
      expect(Math.min(...[0, CELL, 2 * CELL].map((edge) => Math.abs(more - edge))), `${key}: ${String(said)} said, ${String(printed)} printed`).toBeLessThan(
        0.1,
      )
  }
})

test('over and under a rule it is what is printed too', async () => {
  const starter = STARTERS.find(({ id }) => id === 'quotation') as Starter
  const put = insertComponent(starter.report, { region: 'summary', index: 2 }, { id: 'rule', kind: 'line', thickness: 2 })
  if (!put.ok) throw new Error('the rule is refused')
  const whites = await whitesOf(put.report, starter)
  expect(whites.slice(-2).map(({ key }) => key)).toEqual(['rule', 'terms'])
  for (const { key, said, printed } of whites.slice(-2)) expect([key, Math.round(printed * 10) / 10]).toEqual([key, said])
})
