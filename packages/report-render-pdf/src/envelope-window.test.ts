import { ENVELOPE_WINDOW_FIXTURES, readPdf, verify, type PdfPage } from '@formancy/report-corpus'
import { ENVELOPE_WINDOW, PREVIEW_LABEL, RenderRefusal, type Block, type Columns, type ResolvedDocument } from '@formancy/report-runtime'
import { describe, expect, test } from 'vitest'
import { renderPdf, renderPdfWithBoxes } from './node.js'
import { bareDocument, expectation, paragraph, TIMEOUT } from './testing/documents.js'

/**
 * The address in an envelope's window (0141), proved on the PDF: its row at
 * its height on page 1 whatever stands over it, what follows it under what
 * the window may show, and a refusal where there is no room for that. The
 * corpus's check finds the address and what is read beside it; here is what
 * moves it, and what does not.
 */

const [left] = ENVELOPE_WINDOW_FIXTURES
const MARGINS = left!.document.page.margins
const rowOf = (document: ResolvedDocument): Columns => document.body.find((block): block is Columns => block.kind === 'columns')!

/** `text` where page 1 prints it: the top of its box. */
function topOf(page: PdfPage, text: string): number {
  const found = page.items.filter((item) => item.text === text)
  expect(found, text).toHaveLength(1)
  return found[0]!.top
}

/** The left fixture with `over` for what stands over its row, and `under` right after it, before one last line. */
const between = (over: readonly Block[], under: readonly Block[] = [], row = rowOf(left!.document)): ResolvedDocument => ({
  ...bareDocument('Window', [...over, row, ...under, paragraph('After')]),
  page: left!.document.page,
})
const pageOf = async (document: ResolvedDocument): Promise<PdfPage> => (await readPdf(await renderPdf(document, { maxPages: 3 }))).pages[0]!
/** What the renderer refuses `document` with; undefined where it draws it, and anything else thrown on. */
async function refusalOf(document: ResolvedDocument): Promise<RenderRefusal | undefined> {
  try {
    await renderPdf(document, { maxPages: 5 })
    return undefined
  } catch (error) {
    if (error instanceof RenderRefusal) return error
    throw error
  }
}
const spacer = (height: number): Block => ({ kind: 'spacer', height })

describe("a row in an envelope's window", () => {
  // The letterhead grew by a line and the address left the window with it,
  // which nobody sees before the letters come back.
  test(
    'stands at its height whatever stands over it',
    async () => {
      const tops = await Promise.all(
        [[], [paragraph('Sender')], [paragraph('Sender'), spacer(12)], [spacer(30), paragraph('Sender'), paragraph('Its address'), spacer(500)]].map(
          async (over) => topOf(await pageOf(between(over)), 'Bakery Miller Ltd'),
        ),
      )
      for (const top of tops) expect(top).toBeCloseTo(tops[0]!, 2)
      expect(tops[0]! - ENVELOPE_WINDOW.top).toBeGreaterThan(-1)
      expect(tops[0]! - ENVELOPE_WINDOW.top).toBeLessThan(4)
    },
    TIMEOUT,
  )

  // Under the row the window may still show the sheet: the first line of
  // the invoice's table was read from outside. The white a report has there
  // counts, and more of it than that is more.
  test(
    'is followed by what stands under all the window may show',
    async () => {
      const after = async (...under: Block[]): Promise<number> => topOf(await pageOf(between([], under)), 'After')
      const [none, some, much] = await Promise.all([after(), after(spacer(18)), after(spacer(120))])
      expect(none - ENVELOPE_WINDOW.clear).toBeGreaterThan(-1)
      expect(none - ENVELOPE_WINDOW.clear).toBeLessThan(4)
      expect(some).toBeCloseTo(none, 2)
      expect(much).toBeGreaterThan(none + 20)
    },
    TIMEOUT,
  )

  // A click on the page selects what was printed there (0102): the white
  // the renderer puts in names no component, and the row is still the row.
  test(
    'is reported where it stands, and the white around it as nothing',
    async () => {
      const { boxes } = await renderPdfWithBoxes(left!.document, { maxPages: 5 })
      const row = boxes.filter(({ subject }) => 'component' in subject && subject.component === 'addresses')
      expect(row.length).toBeGreaterThan(0)
      expect(Math.min(...row.map(({ box }) => box.top))).toBeGreaterThan(ENVELOPE_WINDOW.top - 1)
      expect(new Set(boxes.map(({ subject }) => ('component' in subject ? subject.component : subject.part)))).toEqual(new Set(['logo', 'addresses', 'lines']))
    },
    TIMEOUT,
  )

  // The check would pass a renderer that did nothing for a letterhead that
  // happens to be as tall as the place over the window.
  test(
    'is found out by the corpus where it is printed as any row is',
    async () => {
      for (const fixture of ENVELOPE_WINDOW_FIXTURES) {
        const { document } = fixture
        const { envelopeWindow: _none, ...plain } = rowOf(document)
        const flowing = { ...document, body: document.body.map((block) => (block === rowOf(document) ? plain : block)) }
        const pdf = await readPdf(await renderPdf(flowing, { maxPages: 5 }))
        expect(verify({ ...fixture, expect: expectation(document, { minPagesExpected: 1, maxPagesExpected: 3 }) }, pdf).join('\n'), fixture.id).toMatch(
          /envelope's window/,
        )
      }
    },
    TIMEOUT,
  )
})

describe('a row its window has no room for', () => {
  // Drawn over the address, or the address moved: neither is said by a PDF
  // that looks whole. What stands over it is as tall as its lines are.
  test(
    'is refused where what stands over it goes on past where it begins',
    async () => {
      const room = ENVELOPE_WINDOW.top - MARGINS.top
      expect(await refusalOf(between([{ kind: 'rectangle', width: 10, height: room - 0.1, fill: '#000000' }]))).toBeUndefined()
      const tall = await refusalOf(between([{ kind: 'rectangle', width: 10, height: room + 0.1, fill: '#000000' }]))
      expect([tall?.code, tall?.subject]).toEqual(['content-too-large', 'addresses'])
      expect(tall?.message).toBe("what stands over the address ends 47.0 mm down the page, and an envelope's window shows the address from 47.0 mm on")
      // Page 1's own header stands over it as well, with the space after it.
      const headed = await refusalOf({
        ...between([paragraph('Sender')]),
        firstPageHeader: [{ kind: 'rectangle', width: 10, height: room - 10, fill: '#000000' }],
      })
      expect([headed?.code, headed?.subject]).toEqual(['content-too-large', 'addresses'])
    },
    TIMEOUT,
  )

  // The label the runtime puts over a preview is not on what is posted: a
  // report that prints was refused in its own preview.
  test(
    'is not refused for a label of the runtime’s own',
    async () => {
      const room = ENVELOPE_WINDOW.top - MARGINS.top
      const full: Block = { kind: 'rectangle', width: 10, height: room - 8, fill: '#000000' }
      const label: Block = { kind: 'paragraph', runs: [{ text: PREVIEW_LABEL }], style: { size: 8, bold: true, color: '#b00020' } }
      const headed = (header: readonly Block[], over: Block): ResolvedDocument => ({ ...between([over]), pageHeader: header })
      expect(await refusalOf(headed([label], full))).toBeUndefined()
      const top = topOf(await pageOf(headed([label], full)), 'Bakery Miller Ltd')
      expect(top - ENVELOPE_WINDOW.top).toBeLessThan(12)
      expect((await refusalOf(headed([paragraph('Preview', { size: 8, bold: true, color: '#b00020' })], full)))?.code).toBe('content-too-large')
      expect((await refusalOf(headed([label], { ...full, height: room })))?.code).toBe('content-too-large')
    },
    TIMEOUT,
  )

  // The seventh line of an address is under the window's lower edge.
  test(
    'is refused where the address is longer than the window shows',
    async () => {
      const row = rowOf(left!.document)
      const lines = (count: number): Columns => ({
        ...row,
        columns: [{ ...row.columns[0]!, blocks: Array.from({ length: count }, (_, index) => paragraph(`Line ${index + 1}`, { size: 10 })) }, row.columns[1]!],
      })
      expect(await refusalOf(between([], [], lines(8)))).toBeUndefined()
      const long = await refusalOf(between([], [], lines(9)))
      expect([long?.code, long?.subject]).toEqual(['content-too-large', 'addresses'])
      expect(long?.message).toMatch(/^the address is 37\.\d mm tall, and an envelope's window always shows 34\.0 mm of it$/)
    },
    TIMEOUT,
  )

  // What stands over it may be taller than any page.
  test(
    'is refused, and nothing crashes, where that is taller than a page',
    async () => {
      const over = Array.from({ length: 200 }, (_, index) => paragraph(`Line ${index}`))
      const refusal = await refusalOf(between(over))
      expect([refusal?.code, refusal?.subject]).toEqual(['content-too-large', 'addresses'])
    },
    TIMEOUT,
  )
})
