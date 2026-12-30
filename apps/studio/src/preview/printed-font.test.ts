// @vitest-environment node
import { createReportEditor } from '@formancy/report-builder-core'
import type { FontChange } from '@formancy/report-builder-core'
import { openReportSession } from '@formancy/report-core'
import { expectation, readDocx, readPdf, starterImages, STARTERS, verify, verifyDocx } from '@formancy/report-corpus'
import { renderDocx } from '@formancy/report-render-docx'
import { renderPdf } from '@formancy/report-render-pdf'
import { resolveReport } from '@formancy/report-runtime'
import { expect, test } from 'vitest'

/**
 * How a text is written as somebody set it (0145), as it prints: on the
 * quotation's page and in a Word file of the same, each held whole by the
 * corpus's own checks, and every other text as it was.
 */
const quotation = STARTERS.find(({ id }) => id === 'quotation')

/** Each text of the quotation's page with the size it prints in, once `changes` were made to the text `id`. */
async function printed(id: string, changes: readonly FontChange[]): Promise<ReadonlyMap<string, number>> {
  if (quotation === undefined) throw new Error('no quotation')
  const opened = openReportSession(quotation.report)
  if (!opened.ok) throw new Error('the quotation is refused')
  const editor = createReportEditor(opened.session)
  for (const change of changes) {
    const outcome = editor.dispatch({ type: 'setFont', id, change })
    if (!outcome.ok) throw new Error(outcome.message)
  }
  editor.dispose()
  const options = { mode: 'final', parameters: quotation.parameters, images: starterImages, creationDate: '2026-12-30T00:00:00Z' } as const
  const resolved = resolveReport(opened.session.document(), quotation.data, options)
  if (!resolved.ok) throw new Error(resolved.errors.map(({ message }) => message).join('; '))
  const { document } = resolved
  const pdf = await readPdf(await renderPdf(document, { maxPages: 5 }))
  const fixture = { id: 'quotation', title: 'quotation', document, maxPages: 5, expect: expectation(document, { maxPagesExpected: 5 }) }
  expect([verify(fixture, pdf), await verifyDocx(fixture, readDocx(renderDocx(document)))]).toEqual([[], []])
  return new Map(pdf.pages.flatMap(({ items }) => items.map(({ text, height }) => [text, Math.round(height * 10) / 10])))
}

// Made larger in the list alone, the title went to the customer as it was; and with a style changed instead of a text, half the page
// grew with it.
test('a title made larger, slanted and coloured prints so in both files, and nothing else is another size', async () => {
  const before = await printed('title', [])
  const after = await printed('title', [{ size: 22 }, { italic: true }, { color: '#1f4e79' }])
  expect([before.get('Offerte'), after.get('Offerte')]).toEqual([16, 22])
  const others = (sizes: ReadonlyMap<string, number>) => [...sizes].filter(([text]) => text !== 'Offerte')
  expect(others(after)).toEqual(others(before))
  expect(others(after).length).toBeGreaterThan(20)
})
