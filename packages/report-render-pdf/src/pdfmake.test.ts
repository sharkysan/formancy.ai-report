import { createHash } from 'node:crypto'
import fs, { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { PassThrough } from 'node:stream'
import { fileURLToPath } from 'node:url'
import pdfmake from 'pdfmake'
import type { CanvasLine, Content, ContentSvg, CustomTableLayout, TDocumentDefinitions } from 'pdfmake/interfaces.js'
import { rasterPixels, readAnnotations, readPdf, readPdfObjects, readXmp, type PdfTextItem } from '@formancy/report-corpus'
import { RenderRefusal } from '@formancy/report-runtime'
import { describe, expect, test, vi } from 'vitest'
import { collect, type PdfStream } from './engine.js'
import { renderPdf } from './node.js'
import type { RenderOptions } from './options.js'
import { PDF_A_3B, type PdfKitDocument, type PdfKitFileOptions } from './pdfa.js'
import { converterOptions } from './svg-content.js'
import { ROBOTO_ASCENT } from './style.js'
import { TABLE_LAYOUT, UNSEEN_LAYOUT } from './table.js'
import { fixture } from './testing/documents.js'
import { readDrawing, type DrawnPage } from './testing/drawing.js'
import { dataUrl, DECODED, imageOrder, SIDE } from './testing/decoding.js'
import { invoiced } from './testing/e-invoice.js'
import { ROBOTO_REGULAR } from './testing/fonts.js'
import { encodePng } from './testing/images.js'
import { colourAt, MARK, svg, svgAsset } from './testing/svg.js'

/**
 * pdfmake as the Node entry configures it, and the PDF read from it.
 */

const attempt = (source: string): Promise<Buffer> =>
  pdfmake.createPdf({ images: { source }, content: [{ image: 'source', width: 10, height: 10 }] }).getBuffer()

describe('pdfmake as the renderer configures it', () => {
  // The renderer's documents name no file and no address, but pdfmake reads
  // either when a definition names one. Its policies are what would stop a
  // definition that reached it from reading the server's files or calling
  // out: set by the renderer, they allow the four font files and nothing else.
  test('reads no file but its fonts, and no address at all', async () => {
    await renderPdf(fixture('one-row').document, { maxPages: 5 })
    await expect(attempt('https://example.invalid/logo.png')).rejects.toThrow(/Access to URL denied/)
    await expect(attempt(fileURLToPath(import.meta.url))).rejects.toThrow(/Access to local file denied/)
  })

  // pdfmake's fonts and policies are one setting for the whole process. A
  // host that configured pdfmake for something else -- every file and
  // address allowed, no fonts -- must not change what the renderer renders
  // with: it sets its own again for every render, so the render still embeds
  // Roboto, and afterwards pdfmake still reads nothing else.
  test('sets its fonts and policies again for each render, over what anything else set', async () => {
    pdfmake.setFonts({})
    pdfmake.setLocalAccessPolicy(() => true)
    pdfmake.setUrlAccessPolicy(() => true)
    const pdf = await readPdf(await renderPdf(fixture('one-row').document, { maxPages: 5 }))
    expect(pdf.fonts.map((font) => font.name.replace(/^[A-Z]{6}\+/, ''))).toContain('Roboto-Regular')
    expect(pdf.fonts.filter((font) => !font.embedded)).toEqual([])
    await expect(attempt(fileURLToPath(import.meta.url))).rejects.toThrow(/Access to local file denied/)
    await expect(attempt('https://example.invalid/logo.png')).rejects.toThrow(/Access to URL denied/)
  })

  // A host face goes into pdfmake's virtual files for one render and out
  // again afterwards, since the files are process-wide and pdfmake has no
  // delete: its VirtualFileSystem keeps them in a plain `storage` object,
  // which the renderer writes a key into and deletes (engine.ts's
  // registerHostFonts). Were pdfmake to hold them elsewhere, or to stop
  // exposing `storage`, a process would leak every host font it ever drew,
  // and this fails first.
  test('keeps its virtual files in a storage object a key can be deleted from', () => {
    const { virtualfs } = pdfmake as unknown as { virtualfs: { storage: Record<string, unknown>; existsSync(name: string): boolean } }
    expect(typeof virtualfs.storage).toBe('object')
    const name = 'formancy-report-render-pdf/font/pin.ttf'
    virtualfs.storage[name] = new Uint8Array([1, 2, 3])
    expect(virtualfs.existsSync(name)).toBe(true)
    delete virtualfs.storage[name]
    expect(virtualfs.existsSync(name)).toBe(false)
  })

  /** The ICC profile PDFKit reads for a PDF/A's output intent, from its own `data` folder (pdfkit.js 5265). */
  const profile = path.resolve(
    path.dirname(createRequire(createRequire(import.meta.url).resolve('pdfmake')).resolve('pdfkit')),
    'data',
    'sRGB_IEC61966_2_1.icc',
  )

  // A PDF/A's output intent is the ICC profile PDFKit reads from its own
  // `data` folder with `fs`, past pdfmake's policy, as it ends the
  // document (pdfkit.js 5265): the one file beside the fonts a render
  // reads (0031, amending 0005), and only a PDF/A's -- an e-invoice's
  // PDF/A-3b, or the PDF/A-2b a host asked for (0057). A host that
  // bundles the Node entry must copy it there, as it does the fonts. Were
  // PDFKit to read anything else -- its standard fonts' metrics, a second
  // profile -- or a plain report to read the profile, this fails first.
  test('reads, for a PDF/A alone -- an e-invoice’s or a PDF/A-2b -- the ICC profile PDFKit ships besides the fonts, and nothing else', async () => {
    const fonts = path.join(path.dirname(createRequire(import.meta.url).resolve('pdfmake/package.json')), 'fonts', 'Roboto')
    const reads = async (document: Parameters<typeof renderPdf>[0], options: RenderOptions = { maxPages: 5 }): Promise<string[]> => {
      const spy = vi.spyOn(fs, 'readFileSync')
      try {
        await renderPdf(document, options)
        return [...new Set(spy.mock.calls.map(([file]) => path.resolve(String(file))))].sort()
      } finally {
        spy.mockRestore()
      }
    }
    const { document } = fixture('one-row')
    const plain = await reads(document)
    expect(plain.length).toBeGreaterThan(0)
    expect(plain.filter((file) => path.dirname(file) !== fonts)).toEqual([])
    expect(await reads(invoiced(document))).toEqual([...plain, profile].sort())
    expect(await reads(document, { maxPages: 5, pdfa: '2b' })).toEqual([...plain, profile].sort())
  })

  // A host whose bundle of the Node entry left PDFKit's profile behind has
  // no output intent to give a PDF/A-2b, and a 2b without one is no PDF/A.
  // The render rejects with the file system's own error -- the profile
  // read here from a folder that is not there, as such a bundle reads it
  // -- which is no refusal of the document, and returns no PDF at all:
  // neither a 2b without its intent nor a plain PDF a host would file as
  // one.
  test('rejects a PDF/A-2b whose profile PDFKit cannot read with the file system’s error, and returns no PDF', async () => {
    const readFileSync = fs.readFileSync.bind(fs)
    const missing = path.join(path.dirname(profile), 'missing', path.basename(profile))
    const spy = vi
      .spyOn(fs, 'readFileSync')
      .mockImplementation((file, options) => readFileSync(path.resolve(String(file)) === profile ? missing : file, options))
    try {
      const outcome = await renderPdf(fixture('one-row').document, { maxPages: 5, pdfa: '2b' }).then(
        (bytes) => bytes,
        (error: unknown) => error,
      )
      expect(outcome).toMatchObject({ code: 'ENOENT' })
      expect(outcome).toBeInstanceOf(Error)
      expect(outcome).not.toBeInstanceOf(RenderRefusal)
    } finally {
      spy.mockRestore()
    }
  })
})

describe("pdfmake's measuring, which the renderer reads", () => {
  // The word check reads each text node's widest word from the _minWidth
  // pdfmake writes onto it, in the function pdfmake calls for the first
  // page's background, before it lays out a line (words.ts). Were pdfmake
  // to stop writing it, or to call that function first, every word would
  // pass unchecked; this fails first.
  test("has written each text node's widest word by the time it asks for the first background", async () => {
    // A render leaves pdfmake configured with the renderer's fonts and policies.
    await renderPdf(fixture('one-row').document, { maxPages: 5 })
    const node = { text: 'short WWWWWWWWWW tail' }
    const lone = { text: 'WWWWWWWWWW' }
    const seen: unknown[] = []
    await pdfmake
      .createPdf({
        content: [node, lone],
        defaultStyle: { font: 'Roboto' },
        background: (page) => {
          if (page === 1) seen.push((node as { _minWidth?: unknown })._minWidth, (lone as { _maxWidth?: unknown })._maxWidth)
          return null
        },
      })
      .getBuffer()
    expect(typeof seen[0]).toBe('number')
    expect(seen[0]).toBeCloseTo(seen[1] as number, 6)
  })

  // The check of a run set below or above the line reads a text node's
  // words, `_inlines`, by the same function, before a line takes any of
  // them (shifted.ts, 0061): each word's `sub` and `sup`, its `width`, its
  // `leadingCut` and `trailingCut`, and `noNewLine` on a word chained to
  // the next, which `TextBreaker` sets where the two runs' words make one.
  // Were pdfmake to stop writing any of them where the renderer reads it,
  // or to chain words otherwise -- "H" to the lowered "2" and the "2" to
  // "O", a mark to the word a no-break space starts, and a mark before a
  // space to that space alone, a word that prints nothing, but no word
  // after a space -- a run could be left alone on a line unchecked; this
  // fails first.
  test("has written a text node's words, chained, with their shift, width and cuts, by the time it asks for the first background", async () => {
    await renderPdf(fixture('one-row').document, { maxPages: 5 })
    const node = {
      text: [
        { text: 'Water H' },
        { text: '2', sub: true },
        { text: 'O, a mark' },
        { text: '1', sup: true },
        { text: '\u00a0read, ' },
        { text: '2', sup: true },
        { text: ' then.' },
      ],
    }
    const seen: unknown[] = []
    await pdfmake
      .createPdf({
        content: [node],
        defaultStyle: { font: 'Roboto', fontSize: 10 },
        background: (page) => {
          if (page === 1) seen.push(...((node as { _inlines?: readonly object[] })._inlines ?? []).map((inline) => ({ ...inline })))
          return null
        },
      })
      .getBuffer()
    const words = seen as readonly {
      text: string
      sub: boolean
      sup: boolean
      noNewLine?: boolean
      width: number
      leadingCut: number
      trailingCut: number
      fontSize: number
    }[]
    expect(words.map(({ text, sub, sup, noNewLine }) => [text, sub, sup, noNewLine === true])).toEqual([
      ['Water ', false, false, false],
      ['H', false, false, true],
      ['2', true, false, true],
      ['O, ', false, false, false],
      ['a ', false, false, false],
      ['mark', false, false, true],
      ['1', false, true, true],
      ['\u00a0read, ', false, false, false],
      ['2', false, true, true],
      [' ', false, false, false],
      ['then.', false, false, false],
    ])
    for (const each of words) {
      expect(typeof each.width).toBe('number')
      expect(typeof each.leadingCut).toBe('number')
      expect(typeof each.trailingCut).toBe('number')
    }
    // The size pdfmake sets such a word at, which the document states as SHIFTED_SIZE, and a word's spaces at its end as its trailing cut.
    expect(words[2]!.fontSize).toBeCloseTo(5.8, 9)
    expect(words[0]!.trailingCut).toBeGreaterThan(0)
    expect(words[1]!.trailingCut).toBe(0)
  })
})

describe("PDFKit's images that decode before they embed, which the renderer writes in order", () => {
  // The hazard 0035 works around, in pdfmake alone: PDFKit numbers an
  // image's soft mask, and writes the image, when its decode finishes
  // (pdfkit.js 3926-3996), so a small image's mask takes the first number
  // and is written first, before a large one's drawn above it -- in 200 of
  // 200 renders (19 October 2026). The renderer's `image-order.ts` holds
  // its own PDFs to the order pdfmake opened their images; once PDFKit
  // numbers and writes its images as it opens them, this fails, and that
  // can go.
  test("numbers and writes a small image's soft mask before a large one's drawn above it", async () => {
    await renderPdf(fixture('one-row').document, { maxPages: 5 })
    const bytes = await pdfmake
      .createPdf({
        images: { large: dataUrl(DECODED.alpha), small: dataUrl(DECODED.small) },
        content: [
          { image: 'large', width: 100 },
          { image: 'small', width: 100 },
        ],
        defaultStyle: { font: 'Roboto' },
      })
      .getBuffer()
    const { widths, masks, masksAt, drawnAt } = await imageOrder(new Uint8Array(bytes))
    expect(widths).toEqual([SIDE.alpha, SIDE.small])
    expect(masks).toHaveLength(2)
    expect(masks[0]).toBeGreaterThan(masks[1]!)
    expect(masksAt[0]).toBeGreaterThan(masksAt[1]!)
    expect(drawnAt[0]).toBeGreaterThan(drawnAt[1]!)
  })
})

describe("pdfmake's positions, which the table rules read", () => {
  // A block's rule reads the page its last row starts on from the row's
  // cell itself (build.ts's pageOf), because pdfmake's queries walk every
  // node to the end of the document for each rule. pdfmake records each
  // node's positions on the node, and corrects the page of one with an id
  // that an unbreakable block moved to the next page; this fails first if
  // either stops.
  test('records each node’s pages on it, and corrects a moved one with an id', async () => {
    await renderPdf(fixture('one-row').document, { maxPages: 5 })
    const filler = Array.from({ length: 70 }, (_, index) => ({ text: `Line ${index}`, fontSize: 9 }))
    const moved = { text: 'moved', id: 'moved' }
    const seen: (number | undefined)[] = []
    await pdfmake
      .createPdf({
        content: [...filler, { stack: [{ text: 'kept' }, moved], unbreakable: true }],
        defaultStyle: { font: 'Roboto' },
        pageBreakBefore: (node) => {
          if (node.id === 'moved') seen.push(node.startPosition.pageNumber, (moved as { positions?: { pageNumber: number }[] }).positions?.[0]?.pageNumber)
          return false
        },
      })
      .getBuffer()
    expect(seen).toEqual([2, 2])
  })

  // A table's header rows are laid out once and kept as a fragment of the
  // very lines laid out, which pdfmake adds again at the top of every page
  // the table continues on (src/PageElementWriter.js 78,
  // src/TableProcessor.js 604); each time, it writes the page it adds
  // them on into the first position of each line's node with an id
  // (src/ElementWriter.js 340). So a header cell with an id says it
  // starts on the last page the table reaches, and a body row's cell
  // where it does, the first row here kept with the header as the
  // renderer's planned tables keep it (`keepWithHeaderRows`): why a
  // heading is kept with a table's first body row and not its header
  // (content.ts's anchorOf). This fails first if pdfmake stops writing
  // that page, and the reason goes with it.
  test("writes the last page a table's header repeats on into its cell's start, and leaves a body row's", async () => {
    await renderPdf(fixture('one-row').document, { maxPages: 5 })
    const rows = Array.from({ length: 150 }, (_, index) => [{ text: `Row ${index}` }])
    const seen = new Map<string, number>()
    const pdf = await readPdf(
      new Uint8Array(
        await pdfmake
          .createPdf({
            content: [
              { table: { headerRows: 1, keepWithHeaderRows: 1, body: [[{ text: 'Header', id: 'header' }], [{ text: 'First', id: 'first' }], ...rows] } },
            ],
            defaultStyle: { font: 'Roboto' },
            pageBreakBefore: (node) => {
              if (node.id !== undefined) seen.set(node.id, node.startPosition.pageNumber)
              return false
            },
          })
          .getBuffer(),
      ),
    )
    expect(pdf.pages.length).toBeGreaterThan(2)
    expect(pdf.pages.map((page) => page.items.filter((item) => item.text === 'Header').length)).toEqual(pdf.pages.map(() => 1))
    expect(Object.fromEntries(seen)).toEqual({ header: pdf.pages.length, first: 1 })
  })

  // A table without a header row (0078) is handed to pdfmake under a
  // header of no height -- empty stacks, no padding, no rule under it, the
  // renderer's `UNSEEN_LAYOUT` --
  // so that its first rows move with it and its top rule repeats with it
  // (table.ts). An empty text is no such cell: pdfmake lays it out a line
  // tall, which is the band a header of nothing printed. This fails first
  // if pdfmake gives the header room, or draws anything for it: every row,
  // on each page, stands where it does in a table pdfmake is handed with no
  // header row, its rows kept whole, and the PDF holds the same text and
  // the same paths.
  test('lays a header row of empty stacks, with no padding and no rule under it, out in no room, as a table of no header row', async () => {
    await renderPdf(fixture('one-row').document, { maxPages: 5 })
    const rows = Array.from({ length: 150 }, (_, index) => [{ text: `Row ${index}` }, { text: 'x' }])
    // The renderer's own layouts: a table's, and a table's under a header of no height.
    const layout = (unseen: boolean): CustomTableLayout => (unseen ? UNSEEN_LAYOUT : TABLE_LAYOUT)
    const drawn = async (header: Content[][]): Promise<{ readonly rows: string[]; readonly paths: string[] }> => {
      const pdf = await readPdf(
        new Uint8Array(
          await pdfmake
            .createPdf({
              content: [
                {
                  table: { headerRows: header.length, keepWithHeaderRows: 1, dontBreakRows: true, body: [...header, ...rows] },
                  layout: layout(header.length > 0),
                },
              ],
              defaultStyle: { font: 'Roboto', fontSize: 9 },
            })
            .getBuffer(),
        ),
      )
      return {
        rows: pdf.pages.flatMap((page) => page.items.map((item) => `${page.number} ${item.text} ${item.top.toFixed(3)}`)),
        paths: pdf.pages.flatMap((page) => page.paths.map((path) => `${page.number} ${path.top.toFixed(3)} ${path.width.toFixed(3)}`)),
      }
    }
    const none = await drawn([])
    expect(new Set(none.rows.map((row) => row.split(' ')[0])).size).toBeGreaterThan(2)
    expect(await drawn([[{ stack: [] }, { stack: [] }]])).toEqual(none)
    expect((await drawn([[{ text: '' }, { text: '' }]])).rows).not.toEqual(none.rows)
  })
})

describe("pdfmake's detached nodes, which a chart is drawn as", () => {
  /** pdfmake's PDF of `content`, on a page 300 by 200 points with margins of 20, as a render leaves pdfmake configured, read; and as drawn. */
  async function laidOut(content: Content[]): Promise<{ readonly read: Awaited<ReturnType<typeof readPdf>>; readonly drawn: ReturnType<typeof readDrawing> }> {
    await renderPdf(fixture('one-row').document, { maxPages: 5 })
    const pdf = new Uint8Array(
      await pdfmake
        .createPdf({ pageSize: { width: 300, height: 200 }, pageMargins: [20, 20, 20, 20], content, defaultStyle: { font: 'Roboto', fontSize: 10 } })
        .getBuffer(),
    )
    return { read: await readPdf(pdf), drawn: readDrawing(pdf) }
  }
  /** Roboto's ascender at 10 points: a line's baseline below its top. */
  const ASCENT = (1900 / 2048) * 10
  const baseline = (item: { readonly bottom: number; readonly height: number }): number => item.bottom - 0.2 * item.height

  // A chart is one unbreakable stack (chart-content.ts): its drawing and
  // each of its words placed by `relativePosition` from the stack's top
  // left, and a spacer of its box's height after them. pdfmake 0.3.11 lays
  // a node with a relativePosition out detached (src/LayoutBuilder.js 413,
  // 506): from where the flow stands, moved by its offset, its margins
  // unread, and the flow left where it was; and moving it changes where it
  // stands and not the room it is fitted against (src/DocumentContext.js
  // 419, `moveToRelative`). That is the room a detached node is fitted
  // against outside an unbreakable block, as here. Inside one, as a
  // chart's stack is, pdfmake 0.3.11 fits nothing, the block's room being
  // NaN (the case after the next), and the stack is fitted once, as a
  // fragment; were pdfmake to read that room, a chart's words would be
  // fitted as this word is, against the room at the chart's top. Here a
  // word 55 points below the flow, where 60 points are left and 5 below
  // its offset, prints there, its line past the body's foot, and the next
  // node starts where it did. Were pdfmake to fit a detached node against
  // the room below its offset, a chart's lowest words would go to the
  // next page without its marks once that room is read; to keep the room
  // one took, a chart would take more than its box; to read its margins,
  // a word would stand off its place -- this fails first.
  test('lays a relatively placed node out from where the flow stands, fitted against the room there, and leaves the flow where it was', async () => {
    const { read } = await laidOut([
      { stack: [], margin: [0, 100, 0, 0] },
      { text: 'Low', relativePosition: { x: 30, y: 55 }, margin: [50, 50, 0, 0] },
      { text: 'Next' },
    ])
    expect(read.pages).toHaveLength(1)
    const at = (text: string): readonly [number, number] => {
      const item = read.pages[0]!.items.find((each) => each.text === text)!
      return [item.x, baseline(item)]
    }
    expect(at('Low')[0]).toBeCloseTo(20 + 30, 3)
    expect(at('Low')[1]).toBeCloseTo(20 + 100 + 55 + ASCENT, 3)
    expect(at('Next')[0]).toBeCloseTo(20, 3)
    expect(at('Next')[1]).toBeCloseTo(20 + 100 + ASCENT, 3)
  })

  // The stack moves whole: in an unbreakable stack whose spacer does not
  // fit where it stands, the detached drawing and word go to the next page
  // with it, at their offsets from its top, and are painted in the order
  // the stack holds them, the word after the drawing's paths, over them.
  // pdfmake records where each node of the stack starts on the page its
  // layout began on, and corrects that page, once it moves the stack, for
  // text with an id alone (src/ElementWriter.js 340): a drawing says it
  // starts on the page the stack left, which is why a heading is kept
  // with a chart's first word (content.ts's anchorOf).
  test('moves an unbreakable stack of detached nodes to the next page whole, painted in its order, correcting the page of its text alone', async () => {
    const drawing = { svg: svg('<rect width="100" height="100" fill="#1f4e79"/>'), width: 40, height: 80, relativePosition: { x: 0, y: 0 } }
    const word = { text: 'Over', id: 'over', relativePosition: { x: 5, y: 60 } }
    const { read, drawn } = await laidOut([
      { stack: [], margin: [0, 100, 0, 0] },
      { stack: [drawing, word, { stack: [], margin: [0, 80, 0, 0] }], unbreakable: true },
      { text: 'After' },
    ])
    expect(read.pages.map((page) => page.items.map(({ text }) => text))).toEqual([[], ['Over', 'After']])
    const [over, after] = read.pages[1]!.items as [PdfTextItem, PdfTextItem]
    expect([over.x, baseline(over)].map((each) => Math.round(each * 1000) / 1000)).toEqual([25, Math.round((20 + 60 + ASCENT) * 1000) / 1000])
    expect(baseline(after)).toBeCloseTo(20 + 80 + ASCENT, 3)
    expect(read.pages[1]!.clips).toEqual([expect.objectContaining({ x: 20, top: 20, width: 40 })])
    const [, page] = drawn as [unknown, DrawnPage]
    const marks = page.shapes.filter(({ fill }) => fill === '#1f4e79').map(({ paint }) => paint)
    expect(marks).toHaveLength(1)
    expect(page.text).toHaveLength(2)
    expect(Math.min(...page.text.map(({ painted }) => painted))).toBeGreaterThan(Math.max(...marks))
    const pages = (node: object): number | undefined => (node as { readonly positions?: readonly { readonly pageNumber: number }[] }).positions?.[0]?.pageNumber
    expect([pages(drawing), pages(word)]).toEqual([1, 2])
  })

  // pdfmake 0.3.11 makes an unbreakable block's context with its writer's
  // `pushContext()`, which reads the current page's `height`
  // (src/ElementWriter.js 410), a property a page does not have -- its
  // size is its `pageSize` -- so the block's room is NaN, every fit inside
  // it passes, and a chart's stack is fitted once, as a fragment as tall
  // as its spacer (src/PageElementWriter.js 138; chart-content.ts). A
  // pdfmake that reads the room fails this: a chart's words are then
  // fitted where they stand, against the room at its top, which the first
  // case here holds.
  test('fits nothing inside an unbreakable block, whose room it reads as NaN', () => {
    const require = createRequire(import.meta.url)
    const js = path.join(path.dirname(require.resolve('pdfmake/package.json')), 'js')
    type Context = { addPage(size: object, margins: object): void; readonly availableHeight: number }
    const DocumentContext = (require(path.join(js, 'DocumentContext.js')) as { default: new () => Context }).default
    const ElementWriter = (require(path.join(js, 'ElementWriter.js')) as { default: new (context: Context) => { pushContext(): void; context(): Context } })
      .default
    const context = new DocumentContext()
    context.addPage({ width: 300, height: 200 }, { left: 20, right: 20, top: 20, bottom: 20 })
    const writer = new ElementWriter(context)
    expect(writer.context().availableHeight).toBe(160)
    writer.pushContext()
    expect(writer.context().availableHeight).toBeNaN()
  })
})

describe("pdfmake's pages, which a signing place is read from (0071)", () => {
  /** Roboto's line at 10 points: 2400 of 2048 units. */
  const LINE_10 = (2400 / 2048) * 10
  /** A rule 100 points long, 30 points down its canvas, as a signing place's is drawn along its box's foot, marked as the renderer marks one: by a property pdfmake does not know. */
  const rule = (mark: number): CanvasLine & { readonly signingPlace: number } => ({
    type: 'line',
    x1: 0,
    y1: 30,
    x2: 100,
    y2: 30,
    lineWidth: 0.5,
    signingPlace: mark,
  })
  /**
   * On a page 300 by 200 points with margins of 20, as a render leaves
   * pdfmake configured: an unbreakable stack of a rule and its caption at
   * the top of page 1, a spacer that leaves 38.28 points of the body, and
   * an unbreakable stack too tall for them -- a line, a rule and a caption
   * with an id, 53.44 points -- which pdfmake moves to page 2 whole.
   */
  const content = (first: CanvasLine, second: CanvasLine): Content[] => [
    { stack: [{ canvas: [first] }, { text: 'First' }], unbreakable: true },
    { stack: [], margin: [0, 80, 0, 0] },
    { stack: [{ text: 'Above' }, { canvas: [second] }, { text: 'Caption', id: 'caption' }], unbreakable: true },
  ]
  const definition = (first: CanvasLine, second: CanvasLine): TDocumentDefinitions => ({
    pageSize: { width: 300, height: 200 },
    pageMargins: [20, 20, 20, 20],
    content: content(first, second),
    defaultStyle: { font: 'Roboto', fontSize: 10 },
  })

  // The keep rules read where a node starts from pdfmake's hook, and a
  // signing place is never read so: inside an unbreakable block pdfmake
  // records every node where the block starts, the outer context's place
  // (src/ElementWriter.js, `getCurrentPositionOnPage`), and once it moves
  // the block to the next page it corrects the page of a text line with an
  // id alone, never a top (src/ElementWriter.js, `addFragment`). Here the
  // moved stack's line, its rule 30 points lower and its caption under the
  // rule all say they start 141.72 points down, where the stack began on
  // page 1, and only the caption says page 2. Were pdfmake to report each
  // node where it is drawn, the hook would be a second account of where a
  // place landed, and reading the pages pdfmake drew no longer the one
  // account: this fails first.
  test('reports every node of an unbreakable block where the block starts, and corrects a moved one’s page alone, for a text line with an id', async () => {
    await renderPdf(fixture('one-row').document, { maxPages: 5 })
    const seen: Record<string, readonly [number, number]> = {}
    await pdfmake
      .createPdf({
        ...definition(rule(1), rule(2)),
        pageBreakBefore: (node) => {
          const name =
            node.canvas === undefined
              ? typeof node.text === 'string'
                ? node.text
                : undefined
              : `rule ${(node.canvas[0] as ReturnType<typeof rule>).signingPlace}`
          if (name !== undefined) seen[name] = [node.startPosition.pageNumber, Math.round(node.startPosition.top * 1000) / 1000]
          return false
        },
      })
      .getBuffer()
    const start = Math.round((20 + 30 + LINE_10 + 80) * 1000) / 1000
    expect(seen).toEqual({ 'rule 1': [1, 20], First: [1, 20], Above: [1, start], 'rule 2': [1, start], Caption: [2, start] })
  })

  // What a text's place and look are read from (0122): each line on those
  // pages has the width it was given and says how wide, how tall and how
  // far down its baseline it is, and each word of it keeps the run's own
  // properties beside its size, its colour and the face PDFKit opened, whose
  // fontkit font has the file's bytes whole.
  test('draws a line that keeps the width it had and its words’ runs, sizes, colours and faces', async () => {
    await renderPdf(fixture('one-row').document, { maxPages: 5 })
    const content = [{ text: [{ text: 'One two', reportRun: 1 }], alignment: 'right' as const, fontSize: 10, color: '#b00020' }]
    const document = (await pdfmake.createPdf({ content, pageSize: { width: 200, height: 200 }, pageMargins: 20 }).getStream()) as unknown as PdfStream & {
      readonly _pdfMakePages: readonly {
        readonly items: readonly {
          readonly type: string
          readonly item: Record<string, unknown> & { getWidth(): number; getHeight(): number; getAscenderHeight(): number }
        }[]
      }[]
    }
    const [{ type, item }] = document._pdfMakePages[0]!.items as [{ type: string; item: (typeof document)['_pdfMakePages'][number]['items'][number]['item'] }]
    expect([type, item['maxWidth'], item['y']]).toEqual(['line', 160, 20])
    expect(item['x']).toBeCloseTo(180 - item.getWidth(), 9)
    expect([item.getHeight(), item.getAscenderHeight()]).toEqual([expect.closeTo(LINE_10, 9), expect.closeTo(ROBOTO_ASCENT * 10, 9)])
    const words = item['inlines'] as readonly (Record<string, unknown> & {
      readonly font: { readonly font: { readonly postscriptName: string; readonly stream: { readonly buffer: Uint8Array } } }
    })[]
    expect(words.map(({ text, reportRun, fontSize, color, alignment }) => [text, reportRun, fontSize, color, alignment])).toEqual([
      ['One ', 1, 10, '#b00020', 'right'],
      ['two', 1, 10, '#b00020', 'right'],
    ])
    expect(words[0]!.font.font.postscriptName).toBe('Roboto-Regular')
    expect(Buffer.from(words[0]!.font.font.stream.buffer).equals(Buffer.from(ROBOTO_REGULAR))).toBe(true)
  })

  // What a signing place is read from instead: pdfmake hands PDFKit's
  // document the pages it draws, `_pdfMakePages` (src/Renderer.js,
  // `renderPages`, marked "TODO: Why?"), each vector where it is drawn and
  // with its own properties -- in a block moved whole too, since
  // `addFragment` copies each vector with its own (`pack`) and moves the
  // copy (`offsetVector`). Here the first rule is on page 1, 30 points
  // under the body's top, and the moved one on page 2 under its line, each
  // once, from the left margin 100 points across, on a page of the size
  // pdfmake was given; and the PDF strokes each there. A pdfmake that drops
  // `_pdfMakePages`, copies a vector without its own properties or leaves
  // it where its block's layout began fails this first, and every render
  // of a signing place with it.
  test('hands PDFKit the pages it draws, each vector where it is drawn with its own properties kept, in a block moved whole as well', async () => {
    await renderPdf(fixture('one-row').document, { maxPages: 5 })
    type Drawn = {
      readonly pageSize: { readonly width: number; readonly height: number }
      readonly items: readonly { readonly type: string; readonly item: Record<string, unknown> }[]
    }
    const document = (await pdfmake.createPdf(definition(rule(1), rule(2))).getStream()) as unknown as PdfStream & { readonly _pdfMakePages: readonly Drawn[] }
    const pages = document._pdfMakePages
    const marked = pages.flatMap((page, index) =>
      page.items.flatMap(({ type, item }) =>
        type === 'vector' && typeof item['signingPlace'] === 'number'
          ? [{ mark: item['signingPlace'], page: index + 1, x1: item['x1'], x2: item['x2'], y1: item['y1'], y2: item['y2'] }]
          : [],
      ),
    )
    const second = 20 + LINE_10 + 30
    expect(marked).toEqual([
      { mark: 1, page: 1, x1: 20, x2: 120, y1: 50, y2: 50 },
      { mark: 2, page: 2, x1: 20, x2: 120, y1: expect.closeTo(second, 9), y2: expect.closeTo(second, 9) },
    ])
    expect(pages.map(({ pageSize }) => [pageSize.width, pageSize.height])).toEqual([
      [300, 200],
      [300, 200],
    ])
    const pdf = await readPdf(await collect(document))
    const strokes = pdf.pages.map((page) =>
      page.paths
        .filter(({ paint }) => paint === 'stroke')
        .map(({ subpaths }) =>
          subpaths
            .flat()
            .flat()
            .map((each) => Math.round(each * 1000) / 1000),
        ),
    )
    const at = Math.round(second * 1000) / 1000
    expect(strokes).toEqual([[[20, 50, 120, 50]], [[20, at, 120, at]]])
  })
})

describe("pdfmake's footer, which a QR-bill's slip is drawn as", () => {
  // The slip is the last page's footer (definition.ts): pdfmake lays the
  // footer out once every page is, knowing their count, in a box as tall as
  // the bottom margin, and content placed absolutely above that box's top
  // has the room down to the paper's foot. Were pdfmake to stop calling the
  // footer with the count, or to measure that room from the box, a slip
  // would be drawn on the wrong page or lose its lower lines without a
  // word; this fails first.
  test('lays out content placed above the footer’s top on the last page, with the room down to the paper’s foot', async () => {
    await renderPdf(fixture('one-row').document, { maxPages: 5 })
    const lines = Array.from({ length: 30 }, (_, index) => ({ text: `Slip line ${index}`, fontSize: 10, lineHeight: 1 }))
    const calls: (readonly [number, number])[] = []
    const bytes = await pdfmake
      .createPdf({
        pageSize: { width: 595.28, height: 841.89 },
        pageMargins: [40, 40, 40, 40],
        content: [{ text: 'Body', pageBreak: 'after' }, { text: 'More' }],
        defaultStyle: { font: 'Roboto' },
        footer: (page, count) => {
          calls.push([page, count])
          return page === count ? { stack: lines, absolutePosition: { x: 40, y: -320 } } : null
        },
      })
      .getBuffer()
    expect(calls).toEqual([
      [1, 2],
      [2, 2],
    ])
    const pdf = await readPdf(new Uint8Array(bytes))
    expect(pdf.pages[0]!.items.filter((item) => item.text.startsWith('Slip line'))).toEqual([])
    const drawn = pdf.pages[1]!.items.filter((item) => item.text.startsWith('Slip line'))
    expect(drawn).toHaveLength(30)
    // Roboto's line is 2400 of its 2048 units, its ascender 1900: the first line's top 320 pt above the footer's, at 841.89 - 40.
    const baseline = (item: (typeof drawn)[number]): number => item.bottom - 0.2 * item.height
    expect(baseline(drawn[0]!)).toBeCloseTo(841.89 - 40 - 320 + (1900 / 2048) * 10, 2)
    expect(baseline(drawn[29]!) - baseline(drawn[0]!)).toBeCloseTo(29 * (2400 / 2048) * 10, 2)
  })
})

describe("pdfmake's page top, which page 1's own header is drawn by (0060)", () => {
  const A4 = { width: 595.28, height: 841.89 } as const
  const ROBOTO_LINE = 2400 / 2048
  const tops = (pdf: Awaited<ReturnType<typeof readPdf>>, page: number, prefix: string): number[] =>
    pdf.pages[page - 1]!.items.filter((item) => item.text.startsWith(prefix)).map((item) => item.top)

  // Page 1's own header is drawn in page 1's background, because pdfmake's
  // header box is the top margin, one for every page, and loses what does
  // not fit it. The background is laid out from the paper's top left in a
  // box as large as the page, so a header far taller than the margin is
  // drawn whole there, at the margins it is given; and it is asked for once
  // a page, with the page's number. Were pdfmake to cut the background to
  // the margin, or stop asking for page 1's, a letterhead would lose lines
  // without a word; this fails first.
  test('lays page 1’s background out in a box as large as the page, whatever its top margin', async () => {
    await renderPdf(fixture('one-row').document, { maxPages: 5 })
    const asked: number[] = []
    const lines = Array.from({ length: 30 }, (_, index) => ({ text: `Letterhead line ${index}`, fontSize: 10 }))
    const bytes = await pdfmake
      .createPdf({
        pageSize: A4,
        pageMargins: [40, 50, 40, 40],
        content: [{ text: 'Body', pageBreak: 'after' }, { text: 'More' }],
        defaultStyle: { font: 'Roboto' },
        background: (page) => {
          asked.push(page)
          return page === 1 ? { stack: lines, margin: [40, 30, 40, 0] } : null
        },
      })
      .getBuffer()
    expect(asked).toEqual([1, 2])
    const pdf = await readPdf(new Uint8Array(bytes))
    const drawn = tops(pdf, 1, 'Letterhead line')
    expect(drawn).toHaveLength(30)
    // Roboto's ascender is 1900 of its 2048 units, and a run's box stands 0.8 of its size above its baseline: the first line from 30 pt down, far past the 50 pt margin.
    expect(drawn[0]).toBeCloseTo(30 + (1900 / 2048) * 10 - 0.8 * 10, 2)
    expect(drawn[29]! - drawn[0]!).toBeCloseTo(29 * ROBOTO_LINE * 10, 2)
    expect(tops(pdf, 2, 'Letterhead line')).toEqual([])
  })

  // pdfmake's top margin stays the page header's, which every later page
  // needs, and page 1's body is moved by the difference: an empty node
  // whose top margin is that difference, down or up. pdfmake moves its
  // cursor by a top margin and clamps none, so a negative one starts the
  // next line that much higher; were it to clamp, page 1's body would start
  // under a header it does not print; this fails first.
  test('moves the next line by an empty node’s top margin, up for a negative one', async () => {
    await renderPdf(fixture('one-row').document, { maxPages: 5 })
    const first = async (shift: number | undefined): Promise<number> => {
      const content = [
        ...(shift === undefined ? [] : [{ stack: [], margin: [0, shift, 0, 0] as [number, number, number, number] }]),
        { text: 'First line', fontSize: 10 },
      ]
      const bytes = await pdfmake.createPdf({ pageSize: A4, pageMargins: [40, 120, 40, 40], content, defaultStyle: { font: 'Roboto' } }).getBuffer()
      return tops(await readPdf(new Uint8Array(bytes)), 1, 'First line')[0]!
    }
    const at = await first(undefined)
    expect((await first(-80)) - at).toBeCloseTo(-80, 2)
    expect((await first(25)) - at).toBeCloseTo(25, 2)
  })

  // On page 1 of a report with a first page header of its own, the page
  // header's function returns null (`definition.ts`), and pdfmake draws no
  // header there: nothing is laid out in the margin over page 1's own
  // header. Were pdfmake to draw a default instead, or to skip only an
  // undefined, the two would print over each other. The function here
  // returns what the renderer's does.
  test('draws no header on a page whose header function returns null', async () => {
    await renderPdf(fixture('one-row').document, { maxPages: 5 })
    const bytes = await pdfmake
      .createPdf({
        pageSize: A4,
        pageMargins: [40, 60, 40, 40],
        content: [{ text: 'Body', pageBreak: 'after' }, { text: 'More' }],
        defaultStyle: { font: 'Roboto' },
        header: (page) => (page === 1 ? null : { text: 'Running header', margin: [40, 40, 40, 0] }),
      })
      .getBuffer()
    const pdf = await readPdf(new Uint8Array(bytes))
    // In the order the page draws them: a header is laid out once every page is, after the body.
    expect(pdf.pages.map((page) => page.items.map((item) => item.text))).toEqual([['Body'], ['More', 'Running header']])
  })

  // pdfmake paints a table's fill under its rows by inserting it after the
  // page's background items, which it counts by the background's positions
  // rather than by the items themselves. Under page 1's own header -- text,
  // a rule, an image -- a filled table first on page 1 must still paint its
  // fill under its own text, and lose nothing of the header: were the fill
  // inserted after its text, the text would be painted over, which only the
  // pixels show; this fails first.
  test('paints a filled table first on page 1 under its own text, beneath a background of text, a rule and an image', async () => {
    await renderPdf(fixture('one-row').document, { maxPages: 5 })
    const png = `data:image/png;base64,${Buffer.from(encodePng(4, 4, () => [0, 90, 0])).toString('base64')}`
    const bytes = await pdfmake
      .createPdf({
        pageSize: A4,
        pageMargins: [40, 120, 40, 40],
        content: [{ table: { widths: [200], body: [[{ text: 'Filled cell', fontSize: 20, fillColor: '#ffd700' }]] }, layout: 'noBorders' }],
        defaultStyle: { font: 'Roboto' },
        images: { mark: png },
        background: (page) =>
          page === 1
            ? {
                stack: [
                  { text: 'Letterhead', fontSize: 12 },
                  { canvas: [{ type: 'line', x1: 0, y1: 1, x2: 300, y2: 1, lineWidth: 2 }] },
                  { image: 'mark', width: 20, height: 20 },
                  { text: 'Under the mark', fontSize: 9 },
                ],
                margin: [40, 40, 40, 0],
              }
            : null,
      })
      .getBuffer()
    const pdf = await readPdf(new Uint8Array(bytes))
    expect(pdf.pages[0]!.items.map((item) => item.text)).toEqual(['Letterhead', 'Under the mark', 'Filled cell'])
    expect(pdf.pages[0]!.images).toHaveLength(1)
    const cell = pdf.pages[0]!.items.find((item) => item.text === 'Filled cell')!
    const pixels = await rasterPixels(new Uint8Array(bytes), 1, 4)
    // The fill beside the text, and the text's own black where its first glyph's stem stands: painted over the fill.
    expect(colourAt(pixels, 4, cell.x + cell.width + 20, cell.top + cell.height / 2)).toBe('#ffd700')
    const inked = Array.from({ length: Math.ceil(cell.width * 4) }, (_, x) => colourAt(pixels, 4, cell.x + x / 4, cell.top + cell.height * 0.6))
    expect(inked.some((colour) => colour === '#000000')).toBe(true)
  })
})

describe("pdfmake's SVG converter, which draws an SVG asset", () => {
  /** `node`, an SVG node, alone on an A4 page 40 pt in from the left and the top, as pdfmake 0.3.11 draws it once a render has configured it. */
  async function drawn(node: ContentSvg & { readonly options?: object }): Promise<Uint8Array> {
    await renderPdf(fixture('one-row').document, { maxPages: 5 })
    return new Uint8Array(await pdfmake.createPdf({ pageSize: 'A4', pageMargins: [40, 40, 40, 40], content: [node] }).getBuffer())
  }
  const latin1 = (bytes: Uint8Array): string => Buffer.from(bytes).toString('latin1')
  const count = (bytes: Uint8Array, pattern: RegExp): number => (latin1(bytes).match(pattern) ?? []).length

  // svg-to-pdfkit opens an <image>'s href as a file through PDFKit, which
  // pdfmake's local access policy does not guard: the renderer's allows
  // its fonts alone, and the file is embedded all the same. That is what
  // the renderer's image callback, and the check before it, exist for; an
  // upgrade that guards it shows here.
  test("opens an <image>'s local file past pdfmake's local access policy", async () => {
    const directory = mkdtempSync(path.join(tmpdir(), 'report-render-pdf-'))
    try {
      const file = path.join(directory, 'secret.png').split(path.sep).join('/')
      writeFileSync(
        file,
        encodePng(4, 4, () => [255, 0, 0]),
      )
      const pdf = await drawn({ svg: svg(`<image href="${file}" width="10" height="10"/>`), width: 40, height: 40 })
      expect((await readPdf(pdf)).pages[0]!.images).toHaveLength(1)
      await expect(attempt(file)).rejects.toThrow(/Access to local file denied/)
    } finally {
      rmSync(directory, { recursive: true, force: true })
    }
  })

  // pdfmake measures an SVG by reading it with xmldoc, and hands the
  // converter what xmldoc writes back, with the box's size added: the
  // drawing re-indented, one element a line, and otherwise as written. The
  // canonical form holds nothing xmldoc and the converter's own reader could
  // read apart -- no text, no entity, no DOCTYPE, no prefix -- so the
  // second reading is of the same tree; a pdfmake that rewrote more would
  // show here.
  test('hands the converter what xmldoc writes back: re-indented, with the box’s size', async () => {
    const text = new TextDecoder().decode(svgAsset(MARK).bytes)
    const node = { svg: text, width: 42.52, height: 42.52 }
    await drawn(node)
    const elements = text.slice(text.indexOf('>') + 1, text.lastIndexOf('</svg>')).replace(/(?<=\/>)(?=<)/g, '\n  ')
    expect(node.svg).toBe(`${text.slice(0, text.indexOf('>'))} width="42.52" height="42.52">\n  ${elements}\n</svg>`)
  })

  // Without a warning callback the converter says what it cannot draw to
  // the console and draws on, otherwise than written: a clip path that
  // clips itself is drawn without its clip. The renderer's callback refuses
  // instead (`svg-threats.test.ts`).
  test('warns to the console and draws on, without a warning callback', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const pdf = await drawn({
        svg: svg('<clipPath id="c"><rect clip-path="url(#c)" width="1" height="1"/></clipPath><rect width="10" height="10" clip-path="url(#c)"/>'),
        width: 40,
        height: 40,
      })
      expect(pdf.length).toBeGreaterThan(0)
      expect(warn.mock.calls.map(([message]) => String(message))).toEqual(['SVGtoPDF: loop of circular references for id "c"'])
    } finally {
      warn.mockRestore()
    }
  })

  // `cover` is drawn as `xMidYMid slice`, past the box, and the outer
  // svg's viewport clips it: the converter sets a clip of exactly the box
  // before it draws. Were it to stop, a covered logo would paint over what
  // stands beside it.
  test('clips the drawing to its viewport, the box', async () => {
    const [page] = readDrawing(
      await drawn({
        svg: svg('<rect width="200" height="100" fill="#1f4e79"/>', '0 0 200 100'),
        width: 40,
        height: 40,
        options: { preserveAspectRatio: 'xMidYMid slice' },
      }),
    )
    expect(page!.clips).toEqual([{ kind: 'line', x: 40, top: 40, width: 40, height: 40 }])
    expect(page!.shapes.map(({ x, width }) => [x, width])).toEqual([[20, 80]])
  })

  // The converter draws a clip path again for every element it clips, and
  // a gradient again for every shape painted with it; each clip, and each
  // translucent gradient twice over, is a transparency group whose box is
  // the whole page in the drawing's units, whatever the drawing's size
  // (0030). report-spec counts each reference and MAX_SVG_GROUPS
  // bounds the groups by that; a converter that drew either once, or a
  // group of the drawing's own size, would show here.
  test('draws a clip path and a gradient for every reference, each group the size of the page', async () => {
    const clipped = (uses: number): string =>
      svg(`<clipPath id="c"><rect width="50" height="50"/></clipPath>${'<rect width="10" height="10" fill="#000" clip-path="url(#c)"/>'.repeat(uses)}`)
    const painted = (uses: number, opacity: string): string =>
      svg(
        `<linearGradient id="g"><stop/><stop offset="1" stop-color="#fff" stop-opacity="${opacity}"/></linearGradient>${'<rect width="10" height="10" fill="url(#g)"/>'.repeat(uses)}`,
      )
    const box = 42.52
    const once = await drawn({ svg: clipped(1), width: box, height: box })
    const thrice = await drawn({ svg: clipped(3), width: box, height: box })
    expect([count(once, /\/Subtype \/Form/g), count(thrice, /\/Subtype \/Form/g), count(thrice, /\/SMask/g)]).toEqual([1, 3, 3])
    expect([
      count(await drawn({ svg: painted(3, '1'), width: box, height: box }), /\/ShadingType/g),
      count(await drawn({ svg: painted(3, '0.5'), width: box, height: box }), /\/ShadingType/g),
    ]).toEqual([3, 6])
    // The viewBox is 100 units in a box of 42.52 pt: the group's box, in those units, is the A4 page.
    const [x1, y1, x2, y2] = /\/BBox \[([^\]]*)\]/.exec(latin1(once))![1]!.split(' ').map(Number) as [number, number, number, number]
    expect([((x2 - x1) * box) / 100, ((y2 - y1) * box) / 100].map((side) => Math.round(side * 100) / 100)).toEqual([595.28, 841.89])
  })

  // The converter writes a link annotation for an <a>, to any address --
  // `javascript:` included -- whatever its callbacks say: it has no
  // callback for a link. The cleaner unwraps every <a> and the renderer's
  // own list of elements refuses one (`svg-content.ts`); the callbacks
  // alone would not.
  test("writes an <a>'s link whatever its callbacks say", async () => {
    const pdf = await drawn({
      svg: svg('<a href="javascript:app.alert(1)"><rect width="100" height="100" fill="#f00"/></a>'),
      width: 40,
      height: 40,
      options: converterOptions('linked', 'contain'),
    })
    expect(await readAnnotations(pdf)).toEqual([{ page: 1, subtype: 'Link', url: 'javascript:app.alert(1)' }])
  })
})

describe('reading the PDF out of PDFKit', () => {
  // pdfmake's own getBuffer waits for the end of the stream and never
  // listens for an error, so a stream that fails would leave the render
  // pending forever: a job that neither finishes nor fails.
  test('rejects when the stream fails, rather than waiting for an end that never comes', async () => {
    const stream = new PassThrough()
    const reading = collect(stream)
    stream.destroy(new Error('the stream failed'))
    await expect(reading).rejects.toThrow('the stream failed')
  })

  // Every chunk, in order: a PDF missing a chunk, or with two swapped, is a
  // file no reader opens.
  test('joins every chunk in order', async () => {
    // PDFKit has written its pages by the time pdfmake hands the stream over; ending it writes the rest.
    const stream = new PassThrough()
    stream.write(Buffer.from('%PDF-'))
    stream.write(Buffer.from('1.3'))
    expect(new TextDecoder().decode(await collect(stream))).toBe('%PDF-1.3')
  })
})

describe("pdfkit's PDF/A-3 and embedded files, which an e-invoice is drawn with", () => {
  const CREATED = new Date('2026-10-16T08:00:00Z')
  const XML = new TextEncoder().encode('<?xml version="1.0" encoding="UTF-8"?>\n<Rechnung>Grüße</Rechnung>\n')

  /**
   * A PDF of `text` that pdfmake makes as the renderer leaves it configured,
   * with `definition`'s options -- a PDF/A-3b's by default -- and `finish`
   * acting on PDFKit's document before it is ended, as the renderer's own
   * hook does.
   */
  async function pdf(
    text: string,
    {
      definition = PDF_A_3B as TDocumentDefinitions,
      title = 'Rechnung',
      finish,
    }: { definition?: TDocumentDefinitions; title?: string; finish?: (document: PdfKitDocument) => void } = {},
  ): Promise<Uint8Array> {
    await renderPdf(fixture('one-row').document, { maxPages: 5 })
    const document = (await pdfmake
      .createPdf({ ...definition, info: { title, creationDate: CREATED }, content: [{ text }], defaultStyle: { font: 'Roboto' } })
      .getStream()) as unknown as PdfStream & PdfKitDocument
    finish?.(document)
    return collect(document)
  }
  const embed =
    (relationship?: string) =>
    (document: PdfKitDocument): void => {
      // Without a relationship as PDFKit's own types have it: the option left out.
      const options = {
        name: 'factur-x.xml',
        type: 'text/xml',
        description: 'Rechnung',
        creationDate: CREATED,
        modifiedDate: CREATED,
        ...(relationship === undefined ? {} : { relationship }),
      }
      document.file(XML.buffer.slice(XML.byteOffset, XML.byteOffset + XML.byteLength), options as PdfKitFileOptions)
    }

  // pdfmake hands the definition's version to PDFKit, which writes the
  // XMP only at a version above 1.3 (pdfkit.js 6070), the default of both.
  // A PDF/A subset without the version is a PDF 1.3 with an output intent
  // and no XMP, which veraPDF fails (6.6.2.1-1), and nothing says so: the
  // renderer sets both, and this fails first if PDFKit stops needing it,
  // or starts writing XMP where it is not asked to.
  test('writes no XMP without version 1.7, a PDF/A subset or not', async () => {
    const without = await readPdfObjects(await pdf('PDF/A', { definition: { subset: PDF_A_3B.subset, content: [] } }))
    expect(without).toMatchObject({ version: '1.3', metadata: undefined })
    expect(without.outputIntents).toHaveLength(1)
    const withVersion = await readPdfObjects(await pdf('PDF/A'))
    expect(withVersion.version).toBe('1.7')
    expect(withVersion.metadata).toBeDefined()
  })

  // The relationship is an option PDFKit takes and @types/pdfkit 0.17.6
  // does not declare, which `pdfa.ts` types itself. Without it PDFKit
  // writes Unspecified (pdfkit.js 5163), which BR-HYBRID-11 warns of and
  // veraPDF passes: were PDFKit to drop or rename the option, every
  // e-invoice would say so unseen by any validator in the gate.
  test('writes the relationship it is given as /AFRelationship, which its types leave out, and Unspecified without one', async () => {
    const given = await readPdfObjects(await pdf('Rechnung', { finish: embed('Alternative') }))
    expect(given.associatedFiles.map(({ relationship }) => relationship)).toEqual(['Alternative'])
    const left = await readPdfObjects(await pdf('Rechnung', { finish: embed() }))
    expect(left.associatedFiles.map(({ relationship }) => relationship)).toEqual(['Unspecified'])
  })

  // PDFKit writes the title into the XMP's dc:title unescaped (pdfkit.js
  // 6025-6032), so a title with an ampersand or an angle bracket
  // leaves the XMP not well-formed, where veraPDF fails it (6.6.2.1-4,
  // 6.6.2.1-5, 6.6.4-1, measured on 1.30.3 on 2026-10-17). It is why an
  // e-invoice's title is refused there, in report-spec and in the
  // renderer, and the information dictionary keeps the title as written.
  // The day PDFKit escapes it, this fails, and the refusal can be weighed
  // again.
  test('writes the title into the XMP unescaped, so that an ampersand leaves it not well-formed', async () => {
    const objects = await readPdfObjects(await pdf('Rechnung', { title: 'Müller & Söhne <AG>' }))
    expect(objects.info['Title']).toBe('Müller & Söhne <AG>')
    expect(objects.metadata?.xmp).toContain('<rdf:li xml:lang="x-default">Müller & Söhne <AG></rdf:li>')
    expect(() => readXmp(objects.metadata!.xmp)).toThrow()
  })

  // ISO 32000-1 (Table 46) asks for /CheckSum as the MD5's 16 bytes;
  // PDFKit writes its 32 hexadecimal digits as a literal string
  // (pdfkit.js 472-474, 5205), which veraPDF 1.30.3 does not flag: it
  // reports the checksum as the file declares it (the e-invoice gate's
  // control-checksum.pdf, recorded on 18 October 2026). It
  // is left as PDFKit writes it, a patch being a copy (0002's spirit), and
  // `limitations.json` says so; this fails the day it changes, either way.
  test('writes /CheckSum as the MD5 in 32 hexadecimal digits, not the 16 bytes ISO 32000-1 asks for', async () => {
    const [file] = (await readPdfObjects(await pdf('Rechnung', { finish: embed('Alternative') }))).associatedFiles
    const checkSum = file?.embedded?.params?.checkSum
    expect(checkSum).toHaveLength(32)
    expect(Buffer.from(checkSum!).toString('latin1')).toBe(createHash('md5').update(XML).digest('hex'))
  })

  // PDFKit's trailer /ID is the MD5 of the information dictionary
  // (pdfkit.js 607-616), not of the content: two PDFs of one title and one
  // creation date share it, whatever they print. PDF/A asks only that there
  // is one (6.1.3-1); ISO 32000-1 asks that it be based on the content.
  // Left as PDFKit writes it, and said so in `limitations.json`: two
  // e-invoices of one title, created in the same second, share an /ID.
  test('gives two PDFs of one title and creation date one /ID, whatever they print', async () => {
    const [one, two] = [await readPdfObjects(await pdf('Rechnung 1')), await readPdfObjects(await pdf('Rechnung 2'))]
    expect(one.id).toBeDefined()
    expect(two.id).toEqual(one.id)
    expect((await readPdfObjects(await pdf('Rechnung 1', { title: 'Gutschrift' }))).id).not.toEqual(one.id)
  })
})

describe('what a box is read from: every drawn item keeps the marks it was given', () => {
  // Where each component landed is read from the pages pdfmake drew
  // (0102, `boxes.ts`), each word by the run it was broken from: pdfmake
  // copies a run's own properties onto every word it breaks it into
  // (src/TextBreaker.js, `copyStyle`), a line keeps its words when it is
  // copied into a fragment -- a block moved whole, a table's header
  // repeated on a page (src/Line.js, `clone`) -- and an image and an SVG
  // keep their own properties on their item, copied with it as a vector is
  // (`pack`). Here one run is broken into two lines, a kept block holding
  // a run, an image and an SVG moves to page 2, and a table's marked
  // header repeats there. A pdfmake that copies a word without its run's
  // properties, or an item without its own, fails this first, and every
  // box with it.
  test("copies a run's own property onto every word, and keeps an image's and an SVG's on its item, moved and repeated", async () => {
    await renderPdf(fixture('one-row').document, { maxPages: 5 })
    const png = `data:image/png;base64,${Buffer.from(encodePng(2, 2, () => [0, 0, 0])).toString('base64')}`
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>'
    const filler = Array.from({ length: 9 }, (_, index) => ({ text: `Filler ${index + 1}` }))
    const document = (await pdfmake
      .createPdf({
        pageSize: { width: 300, height: 200 },
        pageMargins: [20, 20, 20, 20],
        defaultStyle: { font: 'Roboto', fontSize: 10 },
        content: [
          { text: [{ text: 'Run broken into words across two lines of this narrow page', mark: 'broken' }] } as Content,
          ...filler,
          {
            stack: [
              { text: [{ text: 'Kept words', mark: 'kept' }] },
              { image: png, width: 10, height: 10, mark: 'image' },
              { svg, width: 10, height: 10, mark: 'svg' },
            ],
            unbreakable: true,
          } as Content,
          {
            table: {
              headerRows: 1,
              widths: [100],
              body: [[{ text: [{ text: 'Header', mark: 'header' }] }], ...Array.from({ length: 14 }, (_, index) => [`Row ${index + 1}`])],
            },
          } as Content,
        ],
      })
      .getStream()) as unknown as PdfStream & {
      readonly _pdfMakePages: readonly { readonly items: readonly { readonly type: string; readonly item: Record<string, unknown> }[] }[]
    }
    const marks = document._pdfMakePages.map((page) =>
      page.items.flatMap(({ type, item }) =>
        type === 'line'
          ? (item['inlines'] as Record<string, unknown>[]).flatMap((word) =>
              typeof word['mark'] === 'string' ? [`${word['mark']} ${String(word['text']).trim()}`] : [],
            )
          : typeof item['mark'] === 'string'
            ? [`${type} ${item['mark']}`]
            : [],
      ),
    )
    const broken = 'Run broken into words across two lines of this narrow page'.split(' ').map((word) => `broken ${word}`)
    expect(marks[0]!.slice(0, broken.length)).toEqual(broken)
    expect(marks[1]!.slice(0, 4)).toEqual(['kept Kept', 'kept words', 'image image', 'svg svg'])
    expect(marks.filter((page) => page.includes('header Header')).length).toBeGreaterThan(1)
  })
})
