import { expectation, readDocx, readPdf, STARTERS, starterImages, verify, verifyDocx } from '@formancy/report-corpus'
import { renderPdf } from '@formancy/report-render-pdf'
import { resolveReport } from '@formancy/report-runtime'
import type { ResolvedDocument } from '@formancy/report-runtime'
import { describe, expect, test } from 'vitest'
import { renderDocx } from './render.js'

/**
 * All text of a report larger or smaller (0147), on what is printed: each
 * run of the PDF at its per cent of the size it had, the payment slip as
 * SIX has it, and both files held whole by the corpus's own checks.
 */
const starter = (id: string) => {
  const found = STARTERS.find((each) => each.id === id)
  if (found === undefined) throw new Error(`no starter ${id}`)
  return found
}

/** `node` with each table's columns of a width of their own as much wider: a report's lengths are its own (0147), and a word its column does not hold is refused. */
const widened = (node: unknown, by: number): unknown => {
  if (Array.isArray(node)) return node.map((each) => widened(each, by))
  if (typeof node !== 'object' || node === null) return node
  const wider = 'width' in node && 'header' in node && typeof node.width === 'number' ? { ...node, width: Math.round(node.width * by * 100) / 100 } : node
  return Object.fromEntries(Object.entries(wider).map(([key, value]) => [key, widened(value, by)]))
}

function documentOf(id: string, textPercent?: number): ResolvedDocument {
  const { report, data, parameters } = starter(id)
  const sized =
    textPercent === undefined
      ? report
      : ({ ...report, page: { ...report.page, textPercent }, regions: widened(report.regions, textPercent / 100) } as typeof report)
  const resolved = resolveReport(sized, data, { mode: 'final', parameters, images: starterImages, creationDate: '2026-12-30T00:00:00Z' })
  if (!resolved.ok) throw new Error(resolved.errors.map(({ message }) => message).join('; '))
  return resolved.document
}

/** Each text the PDF prints with the sizes it stands in, over every page; `slip` where it is the bill's. */
async function sizes(document: ResolvedDocument): Promise<ReadonlyMap<string, readonly number[]>> {
  const { pages } = await readPdf(await renderPdf(document, { maxPages: 10 }))
  const found = new Map<string, number[]>()
  const slip = document.paymentPart === undefined ? undefined : pages.length
  for (const { number, items, height } of pages)
    for (const { text, height: size, top } of items) {
      if (text.trim() === '') continue
      const key = `${number === slip && top > height - 312 ? 'slip: ' : ''}${text.trim()}`
      found.set(key, [...(found.get(key) ?? []), Math.round(size * 100) / 100])
    }
  return found
}
const least = (all: readonly number[] = []): readonly number[] => [...new Set(all)].toSorted((a, b) => a - b)

describe('all text at a per cent of its size', () => {
  test.each([
    ['quotation', 103],
    ['quotation', 90],
    ['sales-report', 110],
    ['invoice', 103],
  ])('prints %s at %i per cent, in both files', async (id, percent) => {
    const [plain, sized] = [documentOf(id), documentOf(id, percent)]
    const [before, after] = [await sizes(plain), await sizes(sized)]
    let compared = 0
    for (const [text, had] of before) {
      const has = after.get(text)
      // A word a line ends with elsewhere is another run: what is the same run is compared, and that is most of them.
      if (has === undefined) continue
      compared += 1
      const wanted = text.startsWith('slip: ') ? had : had.map((size) => Math.round(size * percent) / 100)
      expect([text, least(has)]).toEqual([text, least(wanted)])
    }
    expect(compared).toBeGreaterThan(before.size * 0.7)
    if (plain.paymentPart !== undefined) return
    const fixture = { id, title: id, document: sized, maxPages: 10, expect: expectation(sized, { maxPagesExpected: 10 }) }
    expect(verify(fixture, await readPdf(await renderPdf(sized, { maxPages: 10 })))).toEqual([])
    expect(await verifyDocx(fixture, readDocx(renderDocx(sized)))).toEqual([])
  })

  // Only text grows (0147): "Zwischensumme" at 9.9 points is wider than the column it stands in, and no page is printed without its end.
  test('refuses a word its column no longer holds', async () => {
    const { report, data, parameters } = starter('quotation')
    const larger = { ...report, page: { ...report.page, textPercent: 110 } }
    const resolved = resolveReport(larger, data, { mode: 'final', parameters, images: starterImages, creationDate: '2026-12-30T00:00:00Z' })
    if (!resolved.ok) throw new Error('the quotation is refused')
    await expect(renderPdf(resolved.document, { maxPages: 10 })).rejects.toMatchObject({ code: 'content-too-large' })
  })
})
