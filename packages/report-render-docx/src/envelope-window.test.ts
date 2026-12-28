import { ENVELOPE_WINDOW_FIXTURES, expectation, verifyDocx, type Docx, type DocxTable, type Fixture } from '@formancy/report-corpus'
import { ENVELOPE_WINDOW, eInvoiceCopyParagraph, type Block, type Columns, type ResolvedDocument } from '@formancy/report-runtime'
import { describe, expect, test } from 'vitest'
import { MAX_DOCX_PARAGRAPHS } from './limits.js'
import { renderDocx } from './render.js'
import { refusalOf, written } from './testing/support.js'

/**
 * The address in an envelope's window in a Word file (0141): page 1 begins
 * with a row at least as tall as the page is down to it, and goes on under
 * a row at least as tall as the window may show. The corpus's check holds
 * both fixtures in `corpus.test.ts`; here is that it notices, and what no
 * fixture has. Where Word puts a row is Word's, and no test here says it.
 */

const [left, right] = ENVELOPE_WINDOW_FIXTURES as readonly [Fixture, Fixture]
const windowOf = (document: ResolvedDocument): Columns => document.body.find((block): block is Columns => block.kind === 'columns')!
const problems = async (fixture: Fixture, docx: Docx): Promise<string> => (await verifyDocx(fixture, docx)).join('\n')
const fixtureOf = (document: ResolvedDocument): Fixture => ({ ...left, document, expect: expectation(document, { maxPagesExpected: 9 }) })
const heightOf = (docx: Docx, at: number): number | undefined => (docx.body[at] as DocxTable).rows[0]?.height?.value

describe("the address in an envelope's window", () => {
  // Word grows a row past "at least" and cuts at "exactly": the rows are at
  // least, and together they are the page down to 47 and to 95 mm.
  test('stands under a row as tall as the page is down to it, in one as tall as the window may show', () => {
    const docx = written(left.document)
    const { top } = left.document.page.margins
    expect(heightOf(docx, 0)! + 1 + top).toBeCloseTo(ENVELOPE_WINDOW.top, 1)
    // The 18 pt under the row are the rest of what the window may show.
    expect(heightOf(docx, 2)! + 18 + ENVELOPE_WINDOW.top).toBeCloseTo(ENVELOPE_WINDOW.clear, 1)
  })

  // Page 1's own header in a header of the file moves the body down by its
  // height, which only Word knows: the address with it, out of the window.
  test('has page 1’s header over it in the body, and page 1 none of its own', async () => {
    const docx = written(right.document)
    expect([docx.page.titlePage, docx.firstHeader]).toEqual([true, undefined])
    expect(docx.header).toBeDefined()
    // The page header where the document gives page 1 none of its own, printed there and on the pages after it.
    const { firstPageHeader: _own, ...running } = right.document
    expect(await problems(fixtureOf(running), written(running))).toBe('')
  })

  test('is found out by the corpus where either row is of another height, or page 1 has a header', async () => {
    const docx = written(left.document)
    const [head, between, address, ...rest] = docx.body as readonly [DocxTable, Docx['body'][number], DocxTable, ...Docx['body']]
    const lower = (table: DocxTable, value: number, rule: 'atLeast' | 'exact' = 'atLeast'): DocxTable => ({
      ...table,
      rows: table.rows.map((row) => ({ ...row, height: { value, rule } })),
    })
    expect(await problems(left, docx)).toBe('')
    expect(await problems(left, { ...docx, body: [lower(head, 60), between, address, ...rest] })).toMatch(
      /what stands over the address is given at least 60 pt/,
    )
    expect(await problems(left, { ...docx, body: [head, between, lower(address, 60), ...rest] })).toMatch(/the row with the address is given at least 60 pt/)
    expect(await problems(left, { ...docx, body: [lower(head, heightOf(docx, 0)!, 'exact'), between, address, ...rest] })).toMatch(/is given exactly/)
    expect(await problems(left, { ...docx, body: [address, ...rest] })).toMatch(/page 1 does not begin with a row/)
    expect(await problems(right, { ...written(right.document), firstHeader: { part: 'header2.xml', blocks: [] } })).toMatch(/firstPageHeader holds nothing/)
  })

  // A copy of an e-invoice says so at the top of every page (0077), page 1
  // among them, whose header is in the body here.
  test('keeps a copy’s label at the top of page 1', async () => {
    const label = eInvoiceCopyParagraph('xrechnung', 'de')!
    const copy: ResolvedDocument = { ...left.document, pageHeader: [label] }
    expect(await problems(fixtureOf(copy), written(copy))).toBe('')
    const docx = written(copy)
    const [head, ...rest] = docx.body as readonly [DocxTable, ...Docx['body']]
    const [cell] = head.rows[0]!.cells
    const bare = { ...head, rows: [{ ...head.rows[0]!, cells: [{ ...cell!, blocks: cell!.blocks.slice(1) }] }] }
    expect(await problems(fixtureOf(copy), { ...docx, body: [bare, ...rest] })).toMatch(/page 1's own header does not open with the label of a copy/)
  })

  // What page 1 prints of the page header is written twice, and a file's
  // bound is on what is written.
  test('counts the page header it writes a second time', async () => {
    const lines = (count: number): Block[] => Array.from({ length: count }, () => ({ kind: 'paragraph', runs: [{ text: 'x' }] }))
    const half = Math.ceil(MAX_DOCX_PARAGRAPHS / 2)
    const document = (more: Partial<Columns>): ResolvedDocument => ({
      ...left.document,
      pageHeader: lines(half),
      body: [{ ...windowOf(left.document), ...more }],
    })
    const { envelopeWindow: _none, ...plain } = windowOf(left.document)
    expect(() => renderDocx({ ...document({}), body: [plain] })).not.toThrow()
    expect(refusalOf(document({})).code).toBe('content-too-large')
  })

  test('refuses a row no engine puts in a window', () => {
    const twice: ResolvedDocument = { ...left.document, body: [...left.document.body, { ...windowOf(left.document), id: 'again' }] }
    expect(refusalOf(twice)).toMatchObject({ code: 'unsupported', subject: 'again' })
  })
})
