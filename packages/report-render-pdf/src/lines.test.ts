import {
  ALL_FIXTURES,
  ENVELOPE_WINDOW_FIXTURES,
  FIRST_PAGE_FIXTURES,
  HEADERLESS_FIXTURES,
  KEEP_WITH_FIXTURES,
  KEPT_HEADING_FIXTURES,
  readPdf,
  SHIFTED_FIXTURES,
  starterImages,
  STARTERS,
  type Fixture,
} from '@formancy/report-corpus'
import { resolveReport, type ResolvedDocument } from '@formancy/report-runtime'
import { createRequire } from 'node:module'
import { describe, expect, test, vi } from 'vitest'
import type { Engine } from './engine.js'
import { measureOnCanvas, paragraphLines } from './lines.js'
import { renderPdfWithBoxes } from './node.js'
import { documentOf, TIMEOUT } from './testing/documents.js'
import { runLines } from './testing/lines.js'
import { randomParagraphs } from './testing/random-paragraphs.js'
import type { ComparedLine, LaidOutText } from './testing/laid-out.js'

/**
 * `paragraphLines` held to pdfmake (0121): every text a render lays out --
 * a paragraph's, a table cell's, a page header's -- broken where pdfmake
 * broke it and each word where pdfmake placed it, over the corpus's
 * fixtures, every starter in every language it is written in, and random
 * paragraphs of what a report's words are made of. Read from the pages
 * pdfmake hands PDFKit's document, and measured in the faces it opened, so
 * that what is held is the rule alone; that the PDF prints a line where
 * those pages have it is one case's, read back with PDF.js (0003).
 */

const { laid } = await vi.hoisted(async () => ({ laid: new (await import('./testing/laid-out.js')).LaidOut() }))
vi.mock('./node-engine.js', async (importOriginal) => ({ engine: laid.collecting((await importOriginal<{ engine: Engine }>()).engine) }))

/** Closer than this the two are one: sums of the same widths, taken in another order. */
const SAME = 1e-6

/** What the rule says otherwise than pdfmake drew it, a text at a time. */
function otherwise(texts: readonly LaidOutText[]): string[] {
  return texts.flatMap(({ runs, width, align, drawn, said }) => {
    // A column header's text is drawn whole again on each page its table runs on to.
    const at = drawn.findIndex((line, index) => !same(line, said[index % said.length]!))
    return at < 0 && drawn.length % said.length === 0
      ? []
      : [`${JSON.stringify(runs)} in ${width} ${align}: line ${at} is ${JSON.stringify(drawn[at])}, said ${JSON.stringify(said[at])}`]
  })
}

function same(one: ComparedLine, other: ComparedLine): boolean {
  return (
    Math.abs(one.x - other.x) < SAME &&
    one.pieces.length === other.pieces.length &&
    one.pieces.every((piece, index) => {
      const twin = other.pieces[index]!
      return piece.run === twin.run && piece.text === twin.text && Math.abs(piece.x - twin.x) < SAME && Math.abs(piece.width - twin.width) < SAME
    })
  )
}

/** Every fixture of the corpus a PDF is drawn of that is told from the others by its texts. */
const CORPUS: readonly Fixture[] = [
  ...ALL_FIXTURES,
  ...FIRST_PAGE_FIXTURES,
  ...ENVELOPE_WINDOW_FIXTURES,
  ...HEADERLESS_FIXTURES,
  ...KEEP_WITH_FIXTURES,
  ...KEPT_HEADING_FIXTURES,
  ...SHIFTED_FIXTURES,
].filter(({ expect: { outcome } }) => outcome !== 'refuse')

/** What a line prints, without its spaces and the characters PDF.js gives back as none or as others. */
const letters = (texts: readonly string[]): string =>
  texts
    .join('')
    .normalize('NFKC')
    .replace(/[\s\u00ad\u200b]/gu, '')

async function laidOut(document: ResolvedDocument, maxPages = 200): Promise<LaidOutText[]> {
  await renderPdfWithBoxes(document, { maxPages })
  return laid.read()
}

/** What a line's pieces leave out of their runs' text, or say twice: nothing but line breaks. */
function unaccounted({ runs, lines }: LaidOutText): string[] {
  const at = runs.map(() => 0)
  const problems: string[] = []
  const passed = (run: number, to: number): void => {
    const between = runs[run]!.slice(at[run], to)
    if (to < at[run]! || !/^[\r\n]*$/u.test(between)) problems.push(`${JSON.stringify(runs[run])} at ${at[run]}: ${JSON.stringify(between)}`)
  }
  for (const { run, start, end, text } of lines.flatMap(({ pieces }) => pieces)) {
    passed(run, start)
    if (runs[run]!.slice(start, end) !== text) problems.push(`${JSON.stringify(text)} is not ${JSON.stringify(runs[run])} from ${start} to ${end}`)
    at[run] = end
  }
  runs.forEach((text, run) => passed(run, text.length))
  return problems
}

describe('the lines a paragraph prints in, said without rendering', () => {
  // A paragraph shown to break elsewhere than it prints is a page a person
  // lays out by lines the PDF does not have.
  test.each([1, 2, 3, 4, 5, 6, 7, 8])(
    'random paragraphs, %i',
    async (seed) => {
      const width = [120, 180, 240, 300][seed % 4]!
      const document = documentOf('Random paragraphs', [{ kind: 'columns', columns: [{ width, blocks: randomParagraphs(seed, 50) }] }])
      const texts = (await laidOut(document)).filter((text) => text.width === width)
      expect(texts).toHaveLength(50)
      expect(otherwise(texts)).toEqual([])
      // A piece that names another part of its run is a caret set where nobody clicked.
      expect(texts.flatMap(unaccounted)).toEqual([])
    },
    TIMEOUT,
  )

  // Every way a text stands in a report, not a paragraph's alone: a table's
  // cells by their column, a caption by its box, a header on every page.
  test.each(CORPUS.map((fixture) => [fixture.id, fixture] as const))(
    '%s',
    async (_, { document, maxPages }) => {
      const texts = await laidOut(document, maxPages)
      expect(texts.length).toBeGreaterThan(0)
      expect(otherwise(texts)).toEqual([])
    },
    TIMEOUT,
  )

  // What a person opens first, in each language it is written in.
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
      const texts = await laidOut(outcome.document)
      expect(texts.length).toBeGreaterThan(0)
      expect(otherwise(texts)).toEqual([])
    },
    TIMEOUT,
  )

  // pdfmake's pages are not the PDF: a line moved as it is written would
  // stand elsewhere than the rule says, and every case above would pass.
  test(
    'on the PDF, each line starts and ends where the rule says',
    async () => {
      const [left, right] = [60, 155.28]
      const blocks = randomParagraphs(9, 80)
      const { pdf } = await renderPdfWithBoxes(
        {
          info: { title: 'Lines', creationDate: '2026-01-01T00:00:00Z' },
          page: { size: 'A4', orientation: 'portrait', margins: { top: 40, right, bottom: 40, left } },
          pageHeader: [],
          pageFooter: [],
          body: blocks,
        },
        { maxPages: 50 },
      )
      const seen = (await readPdf(pdf)).pages.flatMap((page) =>
        runLines(page).flatMap((items) => {
          const inked = items.filter(({ text }) => text.trim() !== '')
          if (inked.length === 0) return []
          return [{ text: letters(items.map(({ text }) => text)), left: inked[0]!.x - left }]
        }),
      )
      const said = laid.read().flatMap(({ lines }) =>
        lines.flatMap(({ pieces }) => {
          const inked = pieces.find(({ text }) => text.trim() !== '')
          return inked === undefined ? [] : [{ text: letters(pieces.map(({ text }) => text)), left: inked.x }]
        }),
      )
      expect(seen.map(({ text }) => text)).toEqual(said.map(({ text }) => text))
      expect(Math.max(...seen.map((line, index) => Math.abs(line.left - said[index]!.left)))).toBeLessThan(0.01)
    },
    TIMEOUT,
  )

  // pdfmake asks for any 1.x of linebreak: a release beside this package's
  // own would break the PDF's lines by one table and the page's by another.
  test('breaks by the very linebreak pdfmake breaks by', () => {
    const own = createRequire(import.meta.url)
    expect(own.resolve('linebreak')).toBe(createRequire(own.resolve('pdfmake')).resolve('linebreak'))
  })

  // A text emptied while it is typed has no run, and so no face: its one
  // line is one to type on, not an error in the middle of a word.
  test('a paragraph of nothing is one empty line, in no face', () => {
    const measure = measureOnCanvas({ font: '', fontKerning: '', textRendering: '', measureText: () => ({ width: 1 }) }, [])
    expect(paragraphLines([], 100, 'right', measure)).toEqual([{ pieces: [], x: 100, width: 0, ended: false }])
  })

  // Safari on a Mac sets its text by another engine than the WebKit a test
  // here can launch: an answer a hair beside a unit is that unit's, or a
  // full line would break by the noise of one browser.
  test('a canvas that answers a hair beside a unit is taken to mean it', () => {
    const answering = (noise: number): number =>
      measureOnCanvas({ font: '', fontKerning: '', textRendering: '', measureText: (text) => ({ width: 500 * text.length + noise }) }, [
        { family: 'Roboto', bold: false, italic: false, size: 10, unitsPerEm: 2048 },
      ])('CHF 12', 0)
    expect(answering(0)).toBe(3000 * 2 * (1000 / 2048) * 0.01)
    expect([answering(0.01), answering(-0.01)]).toEqual([answering(0), answering(0)])
  })

  // A host's font may have the tab Roboto has not, and pdfmake prints it as
  // four spaces: counted as one character, every word after it is misplaced.
  test('a tab is four spaces, and one character of its run', () => {
    const [line, ...more] = paragraphLines([{ text: 'a\tb' }], 100, 'left', (text) => text.length)
    expect(more).toEqual([])
    expect(line!.pieces).toEqual([
      { run: 0, start: 0, end: 2, text: 'a    ', x: 0, width: 5 },
      { run: 0, start: 2, end: 3, text: 'b', x: 5, width: 1 },
    ])
  })
})
