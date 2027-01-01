import type { Content, TDocumentDefinitions } from 'pdfmake/interfaces.js'
import {
  DOCUMENT_MARK,
  documentBinding,
  PLACES_MARK,
  placesBinding,
  RenderRefusal,
  type Block,
  type Chart,
  type PageSetup,
  type ResolvedDocument,
  type Table,
} from '@formancy/report-runtime'
import { checkBill, refusePage, type CheckedBill } from './bill.js'
import { refuseOversized } from './bound.js'
import type { Build, ChartDrawing, TablePlan } from './build.js'
import { drawEmpty } from './chart-empty.js'
import { chartFaces, type ChartFace, type ChartFaces } from './chart-faces.js'
import { checkDocument, refuseTall, type Checked, type Page } from './check.js'
import {
  bodyMeasurement,
  defaultStyle,
  firstPageHeaderMeasurement,
  layoutDefinition,
  REGION_GAP,
  regionsMeasurement,
  slipReservation,
  type Drawn,
  type Regions,
} from './definition.js'
import { loadOnce, type Engine, type MeasuredFace } from './engine.js'
import { placeAddress } from './envelope-window.js'
import { planFonts, type RenderFonts } from './host-fonts.js'
import { FIT_SLACK, measure, refuseLineUnderHeader, rowPitches, SENTINEL_LINE, SENTINEL_ROOM, tablePlan } from './measure.js'
import { MAX_RENDER_PAGES, type RenderOptions } from './options.js'
import { embedEInvoice, type PdfKitDocument } from './pdfa.js'
import { readPlaces, type PlaceOnPage } from './places.js'
import { readBoxes, type DrawnBox } from './boxes.js'
import { readTexts, type DrawnTexts } from './texts.js'
import { ABOVE_SLIP, informationContent, PAYMENT_PART, RECEIPT } from './slip.js'
import { UNSEEN_HEADER } from './table.js'

/**
 * A resolved document rendered with pdfmake, refused rather than truncated,
 * clipped or dropped: the renderer both entries share, given the one thing
 * they do differently, the engine that runs a pdfmake definition with its
 * fonts ([0005](../../../docs/decisions/0005-pdfmake-renders-reports-behind-one-adapter.md)).
 *
 * Three passes, each a pdfmake layout. The first measures the page header
 * and footer, and the second the body's keep-together blocks and table rows
 * (`measure.ts`), because pdfmake loses what does not fit where it must
 * without saying so. The third is the PDF, laid out again by pdfmake for
 * each page break a keep-with-next or table rule asks for. Before them the
 * renderer refuses what it cannot draw (`check.ts`, and `bill.ts` for a
 * QR-bill); between them it decides the page margins, refuses what cannot
 * fit on any page or within the page limit (`bound.ts`), draws the body's
 * charts (`drawCharts`), which both later passes lay out alike, and
 * chooses how each table breaks. A document with a QR-bill has two passes
 * more, one for each part of its slip, which measure their information
 * (`measureSlip`).
 * A document with a Factur-X e-invoice is drawn as a PDF/A-3b on the third
 * pass, which alone embeds its XML (`pdfa.ts`); one with an XRechnung as a
 * plain PDF, the copy its label says it is (0038); and a final render a
 * host asks for as `pdfa: '2b'` as a PDF/A-2b, which embeds nothing and
 * runs no hook (`pdfa-check.ts`, 0057).
 *
 * A document that gives page 1 a header of its own (0060) has one pass
 * more, which measures it as the page header is measured, and two bodies:
 * page 1's, under its own header, and every later page's, under the page
 * header. What a page must hold whole -- a keep-together block, a table's
 * line under its repeated header -- is held to the later pages' body,
 * where pdfmake moves what page 1 cannot hold; a block of fixed height and
 * a line to the shorter of the two, since pdfmake draws an image or an SVG
 * on a page that holds nothing whatever its room, and page 1 under a
 * header of space alone holds nothing; and the page limit to page 1's body
 * and the later pages' it leaves.
 *
 * A document whose address stands in an envelope's window (0141) has one
 * more, which measures what stands over that row, so that the third pass
 * lays it out at its height with white over it (`envelope-window.ts`).
 *
 * Asked for its places (`renderPdfWithPlaces`, 0071), a document that
 * holds a signing place is read once more as the third pass's PDF is
 * written: where pdfmake drew each place's rule, on the pages it hands
 * PDFKit's document (`places.ts`), which moves no line. `renderPdf` asks
 * for none, and reads none.
 *
 * Asked where each component landed (`renderPdfWithBoxes`, 0102), the
 * third pass's definition is marked with the subjects that draw it
 * (`boxes.ts`), which prints nothing, and its pages read as the PDF is
 * written.
 */

/** A render's PDF, where each of its signing places that names a signer landed on it (`places.ts`), and where each component did (`boxes.ts`): none where none were asked for. */
export interface Rendered {
  readonly pdf: Uint8Array
  readonly places: readonly PlaceOnPage[]
  readonly boxes: readonly DrawnBox[]
  readonly drawn: DrawnTexts
}

/** What a render is asked to read of the pages it drew, besides the PDF. */
export type Read = 'places' | 'boxes' | undefined

export async function render(engine: Engine, document: ResolvedDocument, options: RenderOptions, read?: Read): Promise<Rendered> {
  const { signal, maxPages, pdfa } = options
  if (!Number.isSafeInteger(maxPages) || maxPages < 1 || maxPages > MAX_RENDER_PAGES)
    throw new RangeError(`maxPages must be a whole number of pages, from 1 to ${String(MAX_RENDER_PAGES)}; it is ${String(maxPages)}`)
  // A level misspelt or not drawn would otherwise be a plain PDF a host files as an archival one.
  if (pdfa !== undefined && pdfa !== '2b') throw new RangeError(`pdfa must be '2b' or left out; it is ${String(pdfa)}`)
  stopIfCancelled(signal)
  // Each host face read with readFont, its layout tables stripped, and the engine's virtual files made, before anything is laid out (0043).
  const fonts = planFonts(document.fonts, await engine.glyphs())
  const checked = await checkDocument(document, fonts, maxPages, pdfa)
  const bill = document.paymentPart === undefined ? undefined : checkBill(document.paymentPart, document.page, await engine.billGlyphs())
  // An EPC QR code's caption prints in Liberation Sans too, which a browser loads only when asked; its words are the PSA's, which the face has glyphs for.
  if (checked.captioned) await engine.billGlyphs()
  await stopIfCancelledSoon(signal)
  const regions = await measureRegions(engine, document, checked, fonts, maxPages)
  await stopIfCancelledSoon(signal)
  const bodyHeight = checked.page.height - regions.header - regions.footer
  if (bodyHeight <= 0) throw new RenderRefusal('content-too-large', `the page header and footer leave no room for the body (${bodyHeight.toFixed(2)} pt)`)
  // Page 1's body, under its own header where it has one (0060): the same as every page's where it prints the page header.
  const firstBody = checked.page.height - regions.first - regions.footer
  if (firstBody <= 0)
    throw new RenderRefusal(
      'content-too-large',
      `the first page header and the page footer leave page 1 no room for its body (${firstBody.toFixed(2)} pt)`,
      'firstPageHeader',
    )
  if (bill !== undefined) await measureSlip(engine, bill, checked.page, document.page, regions, fonts)
  refuseTall(checked.tall, Math.min(bodyHeight, firstBody))
  refuseOversized(document.body, { first: firstBody, later: bodyHeight }, maxPages, fonts, bill === undefined ? 0 : slipReservation(checked.page, regions))
  const drawn: Drawn = { ...checked, charts: await drawCharts(engine, checked.charts, fonts) }
  await stopIfCancelledSoon(signal)
  // A row in an envelope's window at its height on page 1, under what stands over it (0141).
  const placed = await placeAddress(engine, document, drawn, fonts, checked.page.margins.top + regions.first)
  await stopIfCancelledSoon(signal)
  const plans = await measureBody(engine, drawn, fonts, { first: firstBody, later: bodyHeight }, maxPages)
  await stopIfCancelledSoon(signal)
  const embed = checked.pdfa?.subset === 'PDF/A-3b' ? embedEInvoice(checked.pdfa.file, checked.creationDate) : undefined
  let places: readonly PlaceOnPage[] = []
  let boxes: readonly DrawnBox[] = []
  let texts: DrawnTexts = { texts: [], faces: new Map() }
  // A final render of named places writes their binding, and the document's,
  // into the PDF (0151), so a writer can refuse places that were not read
  // from those bytes. `renderPdf` writes the same marks, so its PDF stays
  // the one `renderPdfWithPlaces` gives. A preview names no signer and
  // writes none.
  const named = checked.places.some((place) => place.signer !== undefined)
  // Named places are read on every entry, so `renderPdf`, `renderPdfWithPlaces`
  // and `renderPdfWithBoxes` write the same marks and the same bytes.
  const readsPlaces = named || (read === 'places' && checked.places.length > 0)
  const finish =
    read !== 'boxes' && !readsPlaces
      ? embed
      : (pdf: PdfKitDocument): void => {
          embed?.(pdf)
          if (read === 'boxes') {
            boxes = readBoxes(pdf)
            texts = readTexts(pdf)
          }
          if (readsPlaces) {
            places = readPlaces(pdf, checked.places)
            if (named && places.length > 0) {
              pdf.info['FormancyPlaces'] = `${PLACES_MARK}${placesBinding(places)}`
              pdf.info['FormancyDocument'] = `${DOCUMENT_MARK}${documentBinding(document)}`
            }
          }
        }
  const pdf = await engine.run(layoutDefinition(placed, drawn, regions, plans, fonts, maxPages, bill, read === 'boxes'), fonts.engine, finish)
  await stopIfCancelledSoon(signal)
  return { pdf, places, boxes, drawn: texts }
}

/** How much taller than its section a slip's information may lay out and still fit: rounding, not layout. */
const SECTION_SLACK = 0.01

/**
 * Refuses a QR-bill's slip that cannot be drawn whole where SIX puts it: on
 * a page whose top margin, with the header under it and the instruction to
 * separate over the slip, reaches into it, by report-spec's rule
 * (`refusePage`); or with information taller than its section (SG 6),
 * which would run into the section below it or off the paper. Each part's
 * information is laid out as the slip lays it out (`slip.ts`), on a sheet
 * as tall as its section and the three sentinels around it: what does not
 * fit on the sheet is taller than the section, and pdfmake's next page
 * refuses it. The header is the taller of page 1's and the page header
 * (0060): the slip prints on the last page, which is known only once the
 * pages are laid out, and on a one-page report is page 1.
 */
async function measureSlip(engine: Engine, bill: CheckedBill, page: Page, setup: PageSetup, regions: Regions, fonts: RenderFonts): Promise<void> {
  refusePage(setup, Math.max(regions.header, regions.first) + ABOVE_SLIP)
  for (const part of [PAYMENT_PART, RECEIPT]) {
    const { width, height, millimetres } = part.information
    const refusal = (): RenderRefusal =>
      new RenderRefusal(
        'content-too-large',
        `${part.name}'s information is taller than its section: SIX gives it ${millimetres} mm (${height.toFixed(2)} pt)`,
        'paymentPart',
      )
    const item: Content = { stack: informationContent(bill.bill, part), margin: [0, 0, page.paperWidth - width, 0] }
    const sheet = { width: page.paperWidth, height: height + 3 * SENTINEL_LINE + SECTION_SLACK, left: 0, right: 0 }
    await measure(engine, sheet, [item], resources(fonts, {}), refusal, { words: [], shifted: [] }, fonts.engine)
  }
}

/**
 * The page header's and footer's heights, measured once, on a page as tall
 * as the printable area: two regions that do not fit on it leave no body.
 * Page 1's own header (0060) is measured on a page of its own, as tall:
 * what does not fit on it is taller than the printable area.
 */
async function measureRegions(engine: Engine, document: ResolvedDocument, checked: Checked, fonts: RenderFonts, maxPages: number): Promise<Regions> {
  const { present, items, build } = regionsMeasurement(document, checked, fonts, maxPages)
  const heights =
    present.length === 0
      ? []
      : (await measureOnPrintable(engine, checked, fonts, items, build, 'the page header and footer are taller than the printable area')).heights
  const space = (blocks: readonly Block[]): number => (blocks.length === 0 ? 0 : heights[present.indexOf(blocks)]! + REGION_GAP)
  const header = space(document.pageHeader)
  const own = document.firstPageHeader
  if (own === undefined) return { header, footer: space(document.pageFooter), first: header }
  if (own.length === 0) return { header, footer: space(document.pageFooter), first: 0 }
  const first = firstPageHeaderMeasurement(own, checked, fonts)
  const measured = await measureOnPrintable(
    engine,
    checked,
    fonts,
    first.items,
    first.build,
    'the first page header is taller than the printable area',
    'firstPageHeader',
  )
  return { header, footer: space(document.pageFooter), first: measured.heights[0]! + REGION_GAP }
}

/** `items` measured on a page as tall as the printable area and their sentinels, refused as `content-too-large` when they do not fit on it. */
async function measureOnPrintable(
  engine: Engine,
  checked: Checked,
  fonts: RenderFonts,
  items: readonly Content[],
  build: Pick<Build, 'images' | 'words' | 'shifted'>,
  overflow: string,
  subject?: string,
): Promise<{ readonly heights: readonly number[] }> {
  const { page } = checked
  return measure(
    engine,
    { width: page.paperWidth, height: page.height + SENTINEL_ROOM * (items.length + 2), left: page.margins.left, right: page.margins.right },
    items,
    resources(fonts, build.images),
    () => new RenderRefusal('content-too-large', overflow, subject),
    build,
    fonts.engine,
  )
}

/** The drawing, which alone imports ECharts (`chart-draw.ts`): imported the first time a document holds a chart that is not empty, and kept (`loadOnce`). */
const chartDraw = loadOnce(() => import('./chart-draw.js'))

/**
 * The body's charts, as `check.ts` collected them, drawn (0058): each
 * chart's faces read from the plan (`chartFaces`), every face any of them
 * prints in opened once for measuring, in the engine's own pdfmake
 * (`Engine.widths`), and each laid out by ECharts (`drawChart`) -- or,
 * with nothing to draw, its title and its empty text placed without it
 * (`drawEmpty`). ECharts is imported where a chart is not empty, and never
 * otherwise (R23). The widths are the render's alone, dropped with it, as
 * every face it reads is (0043).
 */
async function drawCharts(engine: Engine, charts: Checked['charts'], fonts: RenderFonts): Promise<Build['charts']> {
  if (charts.length === 0) return new Map()
  const faces = new Map(charts.map(({ block }): [Chart, ChartFaces] => [block, chartFaces(block, fonts)]))
  const measured = new Map<string, MeasuredFace>()
  for (const { words, title } of faces.values())
    for (const { family, face } of [words, ...(title === undefined ? [] : [title])] satisfies ChartFace[]) measured.set(`${family}/${face}`, { family, face })
  const widths = await engine.widths(fonts.engine, [...measured.values()])
  const drawing = charts.some(({ block }) => block.empty === undefined) ? await chartDraw() : undefined
  return new Map(
    charts.map(({ block }): [Chart, ChartDrawing] => {
      const each = faces.get(block)!
      return [block, drawing === undefined || block.empty !== undefined ? { words: drawEmpty(block, each, widths) } : drawing.drawChart(block, each, widths)]
    }),
  )
}

/**
 * Measures the body's keep-together blocks, signing places and tables, refuses a block no
 * page can hold and a table's line no page holds under its repeated header
 * (`refuseLineUnderHeader`), and plans how each table breaks. On a page as tall as the
 * page limit's bodies and one more -- page 1's, under its own header where
 * it has one (0060), and the later pages' -- content that does not fit on
 * it needs more pages than the limit, whatever else the body holds, so it
 * is refused here, after laying out at most that much of it. What a page
 * must hold whole is held to the later pages' body, where pdfmake moves
 * what page 1 cannot hold.
 *
 * A block inside framed sections has less of each page than the body: their
 * borders and padding above and below it, which is what `inset` holds.
 */
async function measureBody(
  engine: Engine,
  checked: Drawn,
  fonts: RenderFonts,
  bodies: { readonly first: number; readonly later: number },
  maxPages: number,
): Promise<ReadonlyMap<Table, TablePlan>> {
  const { measured, page } = checked
  if (measured.length === 0) return new Map()
  const bodyHeight = bodies.later
  const { items, build } = bodyMeasurement(measured, checked, fonts)
  const sheet = (maxPages + 1) * bodyHeight + (bodies.first - bodyHeight)
  const { heights, top, ends } = await measure(
    engine,
    { width: page.paperWidth, height: sheet + SENTINEL_ROOM * (items.length + 2), left: page.margins.left, right: page.margins.right },
    items,
    resources(fonts, build.images),
    () => new RenderRefusal('too-many-pages', `the report needs more than ${maxPages} pages`),
    build,
    fonts.engine,
  )
  const plans = new Map<Table, TablePlan>()
  measured.forEach(({ block, at, inset, under }, index) => {
    const room = bodyHeight - inset
    if (block.kind !== 'table' && heights[index]! > room - FIT_SLACK) {
      // A signing place's caption may wrap (0071), which only this pass measures.
      const [what, subject] = block.kind === 'keepTogether' ? [`the keep-together block ${at}`, at] : [`the signing place ${block.id}`, block.id]
      throw new RenderRefusal(
        'content-too-large',
        `${what} is ${heights[index]!.toFixed(2)} pt tall; a page's body is ${room.toFixed(2)} pt where it stands`,
        subject,
      )
    }
    if (block.kind === 'table') {
      const rows = build.measuredRows.get(block)!
      const pitches = rowPitches(
        rows.map((row) => row.mark),
        top,
        ends[index]!,
      )
      const planned = rows.map((row, at) => ({ kind: row.kind, pitch: pitches[at]!, keep: row.keep, prints: row.prints }))
      // A table without a header row is laid out here without the header of no height pdfmake is handed, which the plan reads first.
      const headed = block.header !== undefined
      refuseLineUnderHeader(block, under!, headed ? pitches[0]! : 0, room)
      plans.set(block, tablePlan(headed ? planned : [UNSEEN_HEADER, ...planned], room))
    }
  })
  return plans
}

function resources(fonts: RenderFonts, images: Record<string, string>): Required<Pick<TDocumentDefinitions, 'defaultStyle' | 'images'>> {
  return { defaultStyle: defaultStyle(fonts), images }
}

function stopIfCancelled(signal: AbortSignal | undefined): void {
  if (signal?.aborted === true) throw new RenderRefusal('cancelled', 'the render was cancelled')
}

/**
 * `stopIfCancelled`, once the event loop has turned. Every await of a pass
 * resolves without it turning -- pdfmake's work is synchronous and PDFKit's
 * stream events come on the microtask queue -- so without this an abort
 * from a timer arrived only once the PDF was written: a 417-page render
 * resolved after 10.7 seconds with a PDF its caller had abandoned after 50
 * milliseconds (2026-10-15).
 */
async function stopIfCancelledSoon(signal: AbortSignal | undefined): Promise<void> {
  if (signal !== undefined) await new Promise((resolve) => setTimeout(resolve, 0))
  stopIfCancelled(signal)
}
