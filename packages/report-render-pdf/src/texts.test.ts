import {
  ALL_FIXTURES,
  baselineOf,
  ENVELOPE_WINDOW_FIXTURES,
  FIRST_PAGE_FIXTURES,
  flatten,
  HEADERLESS_FIXTURES,
  KEEP_WITH_FIXTURES,
  KEPT_HEADING_FIXTURES,
  readPdf,
  SHIFTED_FIXTURES,
  starterImages,
  STARTERS,
  type Fixture,
  type ReadPdf,
} from '@formancy/report-corpus'
import { resolveReport, type Inline, type ResolvedDocument } from '@formancy/report-runtime'
import PDFDocument from 'pdfkit'
import { describe, expect, test } from 'vitest'
import type { PdfWithBoxes } from './boxes.js'
import { renderPdfWithBoxes as renderInBrowser } from './browser.js'
import { paragraphLines } from './lines.js'
import { renderPdfWithBoxes } from './node.js'
import { bareDocument, fixture, ledger, paragraph, TIMEOUT } from './testing/documents.js'
import { named } from './testing/named.js'
import { readTexts, type DrawnTexts } from './texts.js'

/**
 * What a render says of its paragraphs, held to the PDF it returned with it
 * (0122, 0003): the words of each of the document's paragraphs, broken by
 * `paragraphLines` in the width it is said to have and measured in the
 * bytes it is said to print in, stand on the PDF where PDF.js reads them,
 * at the start and on the baseline said. That is what a page does that
 * sets the words again, so a place, a width, a face or a size said wrong
 * is a page that shows a line the PDF has not.
 */

/** How far, in points, a word read back may stand from where it is said to: PDFKit writes what it places to a few decimals. */
const NEAR = 0.01

/** The words of a run; a page field's are the page's, and its line is left to the case that prints one. */
const wordsOf = (run: Inline): string | undefined => ('text' in run ? run.text : undefined)

/** The paragraphs and the captions of `document` by the component they print, their runs' words. */
function written(document: ResolvedDocument): Map<string, readonly (string | undefined)[]> {
  const blocks = flatten([...(document.firstPageHeader ?? []), ...document.pageHeader, ...document.body, ...document.pageFooter])
  return new Map(
    blocks.flatMap((block) => {
      const runs = block.kind === 'paragraph' ? block.runs : block.kind === 'signingPlace' ? block.caption : []
      return block.id === undefined || runs.length === 0 ? [] : [[block.id, runs.map(wordsOf)] as const]
    }),
  )
}

/** What is said of `document`'s paragraphs that the PDF does not hold. */
function unlike(document: ResolvedDocument, read: ReadPdf, { boxes, texts, faces }: Omit<PdfWithBoxes, 'pdf'>): string[] {
  const words = written(document)
  // One that drew nothing -- a header left off the only page there is -- stands nowhere.
  const problems = [...words.keys()]
    .filter((id) => boxes.some(({ subject }) => 'component' in subject && subject.component === id) && !texts.some(({ component }) => component === id))
    .map((id) => `nothing is said of ${id}`)
  const measuring = new PDFDocument()
  const opened = new Map(
    [...faces].map(([name, { bytes }]) => [
      name,
      (measuring.font(Buffer.from(bytes)) as unknown as { _font: { widthOfString(text: string, size: number): number } })._font,
    ]),
  )
  for (const { component, page, left, width, align, before, lines, runs } of texts) {
    const given = words.get(component)
    if (given === undefined) problems.push(`${component} is no paragraph of the document`)
    if (given === undefined || given.some((text) => text === undefined)) continue
    const measured = (text: string, run: number): number => opened.get(runs[run]!.face)!.widthOfString(text, runs[run]!.size)
    const said = paragraphLines(
      given.map((text) => ({ text: text! })),
      width,
      align,
      measured,
    )
    for (const [index, { top, baseline }] of lines.entries()) {
      const piece = said[before + index]?.pieces.find(({ text, run }) => text.trim() !== '' && runs[run]!.baseline === undefined)
      if (piece === undefined) continue
      // PDF.js reads a run that starts with a space, after one set off the line, from its first letter.
      const { text, run } = piece
      const starts = left + piece.x + measured(/^\s*/u.exec(text)![0], run)
      const [first] = text.trim().normalize('NFKC')
      const found = read.pages[page - 1]!.items.some(
        (item) =>
          [starts, left + piece.x].some((x) => Math.abs(item.x - x) < NEAR) &&
          Math.abs(baselineOf(item) - top - baseline) < NEAR &&
          item.text.trimStart().normalize('NFKC').startsWith(first!),
      )
      if (!found) problems.push(`${component}, page ${page}, line ${before + index + 1}: ${JSON.stringify(text)} is said at ${starts}, ${top + baseline}`)
    }
  }
  return problems
}

/** Every line of a component's paragraph said once: on this page, or before or after it. */
function uncounted(document: ResolvedDocument, { texts }: DrawnTexts): string[] {
  const body = new Set(flatten(document.body).map(({ id }) => id))
  return [...new Set(texts.map(({ component }) => component))].flatMap((id) => {
    const own = texts.filter(({ component }) => component === id)
    if (!body.has(id)) return own.every(({ before }) => before === 0) ? [] : [`${id} is a region's, and goes on from another page`]
    let before = 0
    return own.flatMap((text) => {
      const wrong = text.before === before ? [] : [`${id}, page ${text.page}: ${text.before} lines before it, and ${before} said`]
      before += text.lines.length
      return wrong
    })
  })
}

const CORPUS: readonly Fixture[] = [
  ...ALL_FIXTURES,
  ...FIRST_PAGE_FIXTURES,
  ...ENVELOPE_WINDOW_FIXTURES,
  ...HEADERLESS_FIXTURES,
  ...KEEP_WITH_FIXTURES,
  ...KEPT_HEADING_FIXTURES,
  ...SHIFTED_FIXTURES,
].filter(({ expect: { outcome } }) => outcome !== 'refuse')

describe('where each paragraph stands, and how it is set', () => {
  test.each(CORPUS.map((fixture) => [fixture.id, fixture] as const))(
    '%s',
    async (_, fixture) => {
      const document = named(fixture.document)
      const { pdf, ...said } = await renderPdfWithBoxes(document, { maxPages: fixture.maxPages })
      expect(unlike(document, await readPdf(pdf), said)).toEqual([])
      expect(uncounted(document, said)).toEqual([])
    },
    TIMEOUT,
  )

  test.each(
    STARTERS.flatMap((starter) =>
      [starter.report.locale, ...(starter.report.translations ?? []).map(({ locale }) => locale)].map((locale) => [starter.id, locale, starter] as const),
    ),
  )(
    '%s in %s',
    async (_, locale, starter) => {
      const outcome = resolveReport(starter.report, starter.data, {
        mode: 'final',
        parameters: starter.parameters,
        images: starterImages,
        creationDate: '2026-10-15T08:00:00Z',
        locale,
      })
      if (!outcome.ok) throw new Error(JSON.stringify(outcome.errors))
      const { pdf, ...said } = await renderPdfWithBoxes(outcome.document, { maxPages: 200 })
      expect(said.texts.length).toBeGreaterThan(0)
      expect(unlike(outcome.document, await readPdf(pdf), said)).toEqual([])
      expect(uncounted(outcome.document, said)).toEqual([])
    },
    TIMEOUT,
  )

  // A text that runs on to the next page is one paragraph at two places: its
  // second part broken as though it began there would show other lines.
  test('a text over a page break says how many of its lines stand before', async () => {
    const long = Array.from({ length: 1500 }, (_, index) => `word${index}`).join(' ')
    const document = bareDocument('Long', [{ ...paragraph(long), id: 'long' }])
    const { pdf, ...said } = await renderPdfWithBoxes(document, { maxPages: 5 })
    expect(said.texts.map(({ component, page, before }) => [component, page, before])).toEqual([
      ['long', 1, 0],
      ['long', 2, said.texts[0]!.lines.length],
    ])
    expect(unlike(document, await readPdf(pdf), said)).toEqual([])
  })

  // Every face at once, and what a page cannot know of its own: the size a
  // report leaves to the renderer, the colour it prints in without one, and
  // the smaller size of a run set off the line.
  test('says of each run its face, its size, its colour and where it is set', async () => {
    const { texts, faces } = await renderPdfWithBoxes(
      bareDocument('Runs', [
        { kind: 'paragraph', id: 'plain', runs: [{ text: 'CO' }, { text: '2', baseline: 'subscript' }, { text: ' bold', bold: true }] },
        { kind: 'paragraph', id: 'styled', runs: [{ text: 'Styled' }, { text: '' }], style: { size: 14, italic: true, color: '#b00020', align: 'right' } },
      ]),
      { maxPages: 1 },
    )
    expect(texts.map(({ component, align, runs }) => [component, align, runs])).toEqual([
      [
        'plain',
        'left',
        [
          { face: 'Roboto-Regular', size: 10, color: 'black' },
          { face: 'Roboto-Regular', size: 5.8, color: 'black', baseline: 'subscript' },
          { face: 'Roboto-Medium', size: 10, color: 'black' },
        ],
      ],
      [
        'styled',
        'right',
        [
          { face: 'Roboto-Italic', size: 14, color: '#b00020' },
          { face: 'Roboto-Italic', size: 14, color: '#b00020' },
        ],
      ],
    ])
    expect([...faces.keys()].sort()).toEqual(['Roboto-Italic', 'Roboto-Medium', 'Roboto-Regular'])
    expect([...faces.values()].map(({ unitsPerEm }) => unitsPerEm)).toEqual([2048, 2048, 2048])
  })

  // The page that sets the words again is a browser's, and the face it
  // loads the one pdfmake's browser build opened, read off its own fontkit.
  test('says the same in a browser’s entry, in the same bytes', async () => {
    const document = named(fixture('host-fonts').document)
    const [node, browser] = [await renderPdfWithBoxes(document, { maxPages: 5 }), await renderInBrowser(document, { maxPages: 5 })]
    expect(browser.texts).toEqual(node.texts)
    expect([...browser.faces.keys()]).toEqual([...node.faces.keys()])
    for (const [name, { bytes, unitsPerEm }] of node.faces) {
      expect(browser.faces.get(name)!.unitsPerEm).toBe(unitsPerEm)
      expect(Buffer.from(browser.faces.get(name)!.bytes).equals(Buffer.from(bytes)), name).toBe(true)
    }
  })

  // The words the runtime writes of its own print no component, and a
  // person cannot write them; a table's cell is no paragraph of its own.
  test('says nothing of a paragraph that prints no component, nor of a table', async () => {
    const { texts } = await renderPdfWithBoxes(
      bareDocument('Own', [paragraph('A label'), { ...ledger('lines', [{ kind: 'detail', cells: ['1', 'One', '1.00'] }]), id: 'lines' }]),
      { maxPages: 1 },
    )
    expect(texts).toEqual([])
  })

  // A run of which pdfmake drew no word would put every later run in the
  // face of the one before: the render says so and reports nothing.
  test('refuses a paragraph one of whose runs was drawn nowhere', () => {
    const paragraphMark = { component: 'text', runs: 2 }
    const word = {
      alignment: 'left',
      fontSize: 10,
      color: 'black',
      font: { font: { postscriptName: 'F', unitsPerEm: 1000, stream: { buffer: new Uint8Array() } } },
      reportRun: { paragraph: paragraphMark, run: 0 },
    }
    const item = { x: 0, y: 0, maxWidth: 100, inlines: [word], getWidth: () => 10, getHeight: () => 12, getAscenderHeight: () => 9 }
    expect(() => readTexts({ _pdfMakePages: [{ items: [{ type: 'line', item }] }] })).toThrow(expect.objectContaining({ code: 'unsupported', subject: 'text' }))
  })
})
