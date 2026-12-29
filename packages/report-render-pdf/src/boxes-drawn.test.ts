import {
  ALL_FIXTURES,
  boxProblems,
  CHART_FIXTURES,
  CODE_FIXTURES,
  E_INVOICE_SAMPLES,
  EURO_INVOICE_SAMPLES,
  ENVELOPE_WINDOW_FIXTURES,
  FIRST_PAGE_FIXTURES,
  HEADERLESS_FIXTURES,
  INVOICE_SAMPLES,
  KEEP_WITH_FIXTURES,
  KEPT_HEADING_FIXTURES,
  readPdf,
  SHIFTED_FIXTURES,
  starterImages,
  STARTERS,
  SVG_FIXTURES,
  XRECHNUNG_SAMPLES,
  type Fixture,
  type PdfTextItem,
  type ReadPdf,
} from '@formancy/report-corpus'
import { RenderRefusal, resolveReport, type Block, type DataMode, type Paragraph, type ResolvedDocument } from '@formancy/report-runtime'
import { describe, expect, test } from 'vitest'
import { boxAt, type BoxSubject, type DrawnBox } from './boxes.js'
import { renderPdf, renderPdfWithBoxes } from './node.js'
import { billDocument, GERMAN, resolvedBill } from './testing/bills.js'
import { details, documentOf, ledger, paragraph, TIMEOUT } from './testing/documents.js'
import { named, ownWords } from './testing/named.js'

/**
 * Where each component landed (0102), proved on the PDF the renderer
 * returned with it (0003): over every document the corpus holds, each block
 * named as the runtime names those it resolves, the PDF is the very bytes
 * `renderPdf` draws of the document as written -- the names and the marks
 * print nothing -- and every run PDF.js reads is in a box on its page, by
 * the corpus's `boxProblems`; and on documents whose every paragraph prints
 * words no other does, the box a click at a run's middle selects is the
 * component that printed it, where pdfmake's hook would say it is
 * elsewhere: moved whole to the next page, inside a frame, in the page
 * header of every page, a table's cell, the QR-bill's slip.
 */

/** Section 20's fixtures, and those of every later addition that draws: the corpus test's own list. */
const CORPUS: readonly Fixture[] = [
  ...ALL_FIXTURES,
  ...SVG_FIXTURES,
  ...KEEP_WITH_FIXTURES,
  ...FIRST_PAGE_FIXTURES,
  ...ENVELOPE_WINDOW_FIXTURES,
  ...CHART_FIXTURES,
  ...SHIFTED_FIXTURES,
  ...CODE_FIXTURES,
  ...KEPT_HEADING_FIXTURES,
  ...HEADERLESS_FIXTURES,
]

async function refusalOf(rendering: Promise<unknown>): Promise<string> {
  const error: unknown = await rendering.then(
    () => 'rendered',
    (thrown: unknown) => thrown,
  )
  return error instanceof RenderRefusal ? `${error.code} ${error.message}` : String(error)
}

describe('every document of the corpus, asked where its components landed', () => {
  // A mark that printed, or a name that moved a line, would make the
  // Preview a PDF other than the one a host prints; a word left unmarked
  // is one a click selects nothing for. A document the renderer refuses
  // is refused as it is without boxes, for the same reason.
  for (const each of CORPUS) {
    test(
      `${each.id}: is the PDF renderPdf draws, every run in a box`,
      async () => {
        const options = { maxPages: each.maxPages }
        const plain = await renderPdf(each.document, options).catch(() => undefined)
        if (plain === undefined) {
          expect(await refusalOf(renderPdfWithBoxes(named(each.document), options))).toBe(await refusalOf(renderPdf(each.document, options)))
          return
        }
        const { pdf, boxes } = await renderPdfWithBoxes(named(each.document), options)
        expect(Buffer.from(pdf).equals(Buffer.from(plain))).toBe(true)
        expect(boxes.length).toBeGreaterThan(0)
        expect(boxProblems(await readPdf(pdf), boxes)).toEqual([])
      },
      TIMEOUT,
    )
  }
})

/** `text` as a paragraph of the body naming the component `id`. */
const words = (id: string, text: string): Paragraph => ({ ...paragraph(text), id })

/** The run PDF.js reads that is `text`, and its page. */
function runOf(read: ReadPdf, text: string): { readonly page: number; readonly item: PdfTextItem } {
  const found = read.pages.flatMap((page) => page.items.filter((item) => item.text === text).map((item) => ({ page: page.number, item })))
  expect(found, text).toHaveLength(1)
  return found[0]!
}

/** What a click at the middle of the run `text` selects. */
function clicked(read: ReadPdf, boxes: readonly DrawnBox[], text: string): BoxSubject | undefined {
  const { page, item } = runOf(read, text)
  return boxAt(boxes, page, item.x + item.width / 2, (item.top + item.bottom) / 2)?.subject
}

/** `document` rendered with its boxes, its page regions' blocks named, as the runtime names them, where it names none, and the boxes held to the PDF. */
async function drawn(document: ResolvedDocument): Promise<{ readonly read: ReadPdf; readonly boxes: readonly DrawnBox[] }> {
  const { pdf, boxes } = await renderPdfWithBoxes(named(document), { maxPages: 20 })
  const read = await readPdf(pdf)
  expect(boxProblems(read, boxes)).toEqual([])
  return { read, boxes }
}

/** `count` numbered paragraphs, each naming its own component: 70 leave less of page 1 than one more line takes. */
const lines = (count: number): Block[] => Array.from({ length: count }, (_, index) => words(`line-${index + 1}`, `Line ${index + 1}`))

/** Every starter and sample the corpus holds, once each: what the Studio's Preview prints. */
const EVERY = [
  ...new Map([...STARTERS, ...INVOICE_SAMPLES, ...EURO_INVOICE_SAMPLES, ...E_INVOICE_SAMPLES, ...XRECHNUNG_SAMPLES].map((each) => [each.id, each])).values(),
]

describe('every starter and sample, resolved as the Preview resolves it, asked where its components landed', () => {
  // The Preview asks every render where its components landed (0102), each
  // block named by the runtime and not by `named`: a starter whose PDF
  // changed by a byte would be a Preview of a report other than the one a
  // host prints, and one whose words lay outside every box a Preview a
  // click selects nothing on -- or one refused, a Preview with no pages.
  // The labels the runtime writes of its own, a preview's and a copy's,
  // print no component and are in no box.
  test.each(EVERY.flatMap((each) => (['preview', 'final'] as const).map((mode) => [each.id, mode, each] as const)))(
    '%s, %s: is the PDF renderPdf draws, every run in a box',
    async (_id, mode: DataMode, each) => {
      const outcome = resolveReport(each.report, each.data, { mode, parameters: each.parameters, images: starterImages, creationDate: '2026-12-22T08:00:00Z' })
      if (!outcome.ok) throw new Error(`refused: ${outcome.errors.map((error) => `${error.code} ${error.path}`).join('; ')}`)
      const options = { maxPages: 40 }
      const { pdf, boxes } = await renderPdfWithBoxes(outcome.document, options)
      expect(Buffer.from(pdf).equals(Buffer.from(await renderPdf(outcome.document, options)))).toBe(true)
      expect(boxProblems(await readPdf(pdf), boxes, ownWords(outcome.document))).toEqual([])
    },
    TIMEOUT,
  )
})

describe('a click at a run selects the component that printed it', () => {
  // A paragraph in a kept block in a framed section is three subjects
  // deep: a click on its words selects it, not the block or the frame
  // around it, and the frame is found around it, one level out.
  test('selects the innermost component, at any depth', async () => {
    const document = documentOf('Depth', [
      words('first', 'First words'),
      {
        kind: 'section',
        id: 'frame',
        border: { thickness: 1, color: '#000000' },
        padding: 6,
        blocks: [{ kind: 'keepTogether', id: 'kept', blocks: [words('inner', 'Inner words')] }],
      },
    ])
    const { read, boxes } = await drawn(document)
    expect(clicked(read, boxes, 'First words')).toEqual({ component: 'first' })
    expect(clicked(read, boxes, 'Inner words')).toEqual({ component: 'inner' })
    const depth = (id: string): number[] => boxes.filter(({ subject }) => 'component' in subject && subject.component === id).map((box) => box.depth)
    expect([depth('frame'), depth('kept'), depth('inner')]).toEqual([[0], [1], [2]])
  })

  // A section with neither border, fill nor padding prints nothing of its
  // own and flows as its blocks, nested or not: it is still a component a
  // person selects, from the outline among others, and the paper outlines
  // it around what it holds, one level out from each block, else the
  // selection would be marked nowhere.
  test('finds a section with no frame around its blocks, one level out, nested in another', async () => {
    const document = documentOf('Unframed', [
      {
        kind: 'section',
        id: 'outer',
        blocks: [words('heading', 'Order 2026-0042'), { kind: 'section', id: 'inner', blocks: [words('terms', 'Terms of delivery')] }],
      },
    ])
    const { read, boxes } = await drawn(document)
    expect(clicked(read, boxes, 'Order 2026-0042')).toEqual({ component: 'heading' })
    expect(clicked(read, boxes, 'Terms of delivery')).toEqual({ component: 'terms' })
    const of = (id: string): DrawnBox[] => boxes.filter(({ subject }) => 'component' in subject && subject.component === id)
    expect([of('outer'), of('heading'), of('inner'), of('terms')].map((found) => found.map((box) => box.depth))).toEqual([[0], [1], [1], [2]])
    const [outer, heading, terms] = [of('outer')[0]!.box, of('heading')[0]!.box, of('terms')[0]!.box]
    expect(outer.top).toBe(heading.top)
    expect(outer.top + outer.height).toBe(terms.top + terms.height)
  })

  // pdfmake's hook reports a kept block's nodes where the block starts,
  // on page 1, when it moves the block whole to page 2 (0071): the box is
  // read where it was drawn.
  test('finds a block moved whole to the next page on the page it was drawn on', async () => {
    const document = documentOf('Moved', [
      ...lines(70),
      { kind: 'keepTogether', id: 'moved', blocks: [words('kept-1', 'Kept one'), words('kept-2', 'Kept two')] },
    ])
    const { read, boxes } = await drawn(document)
    expect(runOf(read, 'Kept one').page).toBe(2)
    expect(clicked(read, boxes, 'Kept one')).toEqual({ component: 'kept-1' })
    expect(clicked(read, boxes, 'Kept two')).toEqual({ component: 'kept-2' })
    expect(boxes.filter(({ subject }) => 'component' in subject && subject.component === 'moved').map((box) => box.page)).toEqual([2])
  })

  // The page header prints on every page, and is one component: a click on
  // it on any page selects that component, and it has a box on each.
  test("finds a page header's component on every page", async () => {
    const document = named(documentOf('Every page', lines(100)))
    const { read, boxes } = await drawn(document)
    const header = document.pageHeader[0]!.id
    expect(read.pages.length).toBeGreaterThan(1)
    expect(boxes.filter(({ subject }) => 'component' in subject && subject.component === header).map((box) => box.page)).toEqual(
      read.pages.map((page) => page.number),
    )
  })

  // A cell prints a column's value: a click on it selects that column of
  // its table, which the builder's outline holds as a row of its own; a
  // header's title is its column's too.
  test("selects a table's column at one of its cells, the header's title among them", async () => {
    const table = ledger('ledger', details(1, 3), [
      { id: 'key', width: 70, align: 'left' },
      { id: 'description', width: 'fill', align: 'left' },
      { id: 'amount', width: 90, align: 'right' },
    ])
    const { read, boxes } = await drawn(documentOf('Ledger', [table]))
    expect(clicked(read, boxes, 'Line item 2')).toEqual({ component: 'ledger', column: 'description' })
    expect(clicked(read, boxes, 'Amount')).toEqual({ component: 'ledger', column: 'amount' })
    expect(clicked(read, boxes, 'ROW-0003')).toEqual({ component: 'ledger', column: 'key' })
  })

  // The slip is the QR-bill's, a part of the report and no component: a
  // click on its words selects the part.
  test("selects the QR-bill at its slip's words", async () => {
    const { read, boxes } = await drawn(billDocument(resolvedBill(GERMAN), [words('intro', 'Invoice')]))
    expect(clicked(read, boxes, 'Zahlteil')).toEqual({ part: 'paymentPart' })
    expect(clicked(read, boxes, 'Invoice')).toEqual({ component: 'intro' })
  })
})
