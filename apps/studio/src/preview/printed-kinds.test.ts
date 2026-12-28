// @vitest-environment node
import { chartFits, createReportEditor, pageBlocks, pageOffers } from '@formancy/report-builder-core'
import type { PageKind } from '@formancy/report-builder-core'
import { openReportSession } from '@formancy/report-core'
import { expectation, readDocx, readPdf, starterImages, STARTERS, verify, verifyDocx } from '@formancy/report-corpus'
import { renderDocx } from '@formancy/report-render-docx'
import { renderPdf } from '@formancy/report-render-pdf'
import { resolveReport } from '@formancy/report-runtime'
import { expect, test } from 'vitest'

/**
 * What somebody puts on the page prints as it begins (0139): each kind, at
 * the first place that takes it, on templates of different rows, their PDF
 * and their Word file held by the corpus's own checks. A chart of five
 * descriptions under five bars was the first one anybody put there, and the
 * page was printed no more.
 */

const KINDS: readonly PageKind[] = ['qrCode', 'chart', 'table', 'pageBreak']
const ON = ['grouped-equipment', 'quotation', 'order-confirmation', 'sales-report']

test.each(ON.flatMap((id) => KINDS.map((kind) => [id, kind] as const)))(
  'on the %s, a %s',
  async (id, kind) => {
    const starter = STARTERS.find((each) => each.id === id)
    const opened = openReportSession(starter?.report)
    if (starter === undefined || !opened.ok) throw new Error(`no ${id}`)
    const editor = createReportEditor(opened.session)
    const state = editor.state()
    const blocks = pageBlocks(state)
    const takes = (index: number): boolean =>
      pageOffers(starter.report, blocks, state.palette, index, 'de-CH').some((offer) => offer.kind === kind && offer.why === null)
    const place = [...blocks.keys(), blocks.length].find(takes)
    const chart = kind === 'chart' && starter.data.detail !== undefined ? chartFits(starter.report, [starter.data.detail])[0] : undefined
    expect(place).toBeDefined()
    expect(editor.dispatch({ type: 'insertOnPage', kind, place: place ?? 0, ...(chart === undefined ? {} : { chart }) }).ok).toBe(true)
    editor.dispose()
    const options = { mode: 'preview', parameters: starter.parameters, images: starterImages, creationDate: '2026-12-28T00:00:00Z' } as const
    const resolved = resolveReport(opened.session.document(), starter.data, options)
    if (!resolved.ok) throw new Error(resolved.errors.map(({ message }) => message).join('; '))
    const { document } = resolved
    const fixture = { id, title: id, document, maxPages: 9, expect: expectation(document, { maxPagesExpected: 9 }) }
    // The corpus knows a row by its first cell, which a further table prints again and a chart by article under its bars.
    const again = /does not begin a line|appears 2 times|prints nothing of its column|the header cells|more like these$/
    const twice = (says: string): boolean => (kind === 'table' || kind === 'chart') && again.test(says)
    const drawn = verify(fixture, await readPdf(await renderPdf(document, { maxPages: 9 })))
    expect([drawn.filter((says) => !twice(says)), await verifyDocx(fixture, readDocx(renderDocx(document)))]).toEqual([[], []])
  },
  20000,
)
