import type { Content, DynamicBackground, DynamicContent, TDocumentDefinitions } from 'pdfmake/interfaces.js'
import { QR_BILL_TOP, REGION_LEFT_OFF, RenderRefusal, type Block, type LeftOffBy, type ResolvedDocument, type Table } from '@formancy/report-runtime'
import type { CheckedBill } from './bill.js'
import { markBoxes, SUBJECT } from './boxes.js'
import { newBuild, type Build, type Fields, type TablePlan } from './build.js'
import type { Checked, Page } from './check.js'
import type { Measured } from './check-walk.js'
import { contentOf } from './content.js'
import { pdfaOptions } from './pdfa.js'
import { ABOVE_SLIP, slipContent } from './slip.js'
import type { RenderFonts } from './host-fonts.js'
import { DEFAULT_SIZE } from './style.js'
import { checkShifted } from './shifted.js'
import { checkWords } from './words.js'

/**
 * The pdfmake document definitions a render hands pdfmake, built from the
 * resolved document and what was measured: pure, the same in Node and in a
 * browser, and the one place either entry's definitions come from. What
 * runs them is the entry's own (`node.ts`, `browser-engine.ts`).
 *
 * The page regions: pdfmake draws its header inside the top page margin and
 * its footer inside the bottom one, and lays the body out between. So
 * pdfmake's margins are the document's enlarged by each region's measured
 * height and a 6pt gap, and each region is drawn at the document's own
 * margin: the header from the top of the printable area down, the footer
 * ending at its bottom. Nothing of the body can reach into either.
 *
 * Page 1's own header (0060): the header's box is the top margin, one for
 * every page, so a header of page 1's own taller than the page header could
 * not be drawn there whole, nor given room there without taking it from
 * every later page. It is drawn in page 1's background, which pdfmake lays
 * out in a box as large as the page, at the document's own margin, where
 * the page header would stand; the page header's function draws nothing on
 * page 1; and page 1's body is moved by the difference between the two
 * headers' rooms, an empty node with that top margin at its head, down or
 * up (`pdfmake.test.ts` holds all three).
 */

/** The document's default text style: the font token-less text prints in -- the mapped `sans` host family, or Roboto -- at the default size (0043). */
export function defaultStyle(fonts: RenderFonts): { readonly font: string; readonly fontSize: number } {
  return { font: fonts.defaultFamily, fontSize: DEFAULT_SIZE }
}

/** Between the page header and the body, and between the body and the page footer. */
export const REGION_GAP = 6

/** Space each page region takes from the printable area, its gap to the body included; nothing for a region with no blocks. */
export interface Regions {
  readonly header: number
  readonly footer: number
  /** What page 1's header takes: its own where the document has one (0060), nothing for its none, and `header` where page 1 prints the page header. */
  readonly first: number
}

/** The document as the checks read it, its charts drawn (`drawCharts`): what the body's builds are made from, the PDF's among them. */
export type Drawn = Omit<Checked, 'charts'> & { readonly charts: Build['charts'] }

/** The drawn charts of a build made before the charts are drawn: none, since a chart stands in the body alone. */
const UNDRAWN: Build['charts'] = new Map()

/** What a measuring pass lays out: one item per thing measured, and the build that holds their images and marks. */
export interface Measurement {
  readonly items: readonly Content[]
  readonly build: Build
}

/**
 * The page header and footer that have blocks, each one item, with every
 * page field printed as the page limit: as many digits as the field can
 * have. A region that wraps only for some page numbers is measured at its
 * widest, which is not the same thing, and is not refused.
 */
export function regionsMeasurement(
  document: ResolvedDocument,
  checked: Checked,
  fonts: RenderFonts,
  maxPages: number,
): Measurement & { readonly present: readonly (readonly Block[])[] } {
  const fields: Fields = { pageNumber: maxPages, pageCount: maxPages }
  const present = [document.pageHeader, document.pageFooter].filter((blocks) => blocks.length > 0)
  // The page regions hold no chart: check.ts refuses one there.
  const build = newBuild('measure', { ...checked, charts: UNDRAWN }, fonts)
  return { present, build, items: present.map((blocks): Content => ({ stack: contentOf(blocks, build, checked.page.width, { fields }) })) }
}

/** Page 1's own header (0060), one item, laid out as page 1's background lays it out: a page region with no page field. */
export function firstPageHeaderMeasurement(blocks: readonly Block[], checked: Checked, fonts: RenderFonts): Measurement {
  // Page 1's own header holds no chart, as the page regions hold none: check.ts refuses one there.
  const build = newBuild('measure', { ...checked, charts: UNDRAWN }, fonts)
  return { build, items: [{ stack: contentOf(blocks, build, checked.page.width, {}) }] }
}

/** The body's tables and keep-together blocks, each one item laid out at the width it stands at. */
export function bodyMeasurement(measured: readonly Measured[], checked: Drawn, fonts: RenderFonts): Measurement {
  const build = newBuild('measure', checked, fonts)
  const items = measured.map(({ block, width }): Content => ({ stack: contentOf([block], build, width), margin: [0, 0, checked.page.width - width, 0] }))
  return { items, build }
}

/** Where the body starts and ends on every page, from the top of the paper: inside the margins and below and above the page regions; page 1's body starts `first - header` lower (0060). */
export function bodyBounds(page: Page, regions: Regions): { readonly top: number; readonly bottom: number } {
  return { top: page.margins.top + regions.header, bottom: page.paperHeight - page.margins.bottom - regions.footer }
}

/**
 * How much of the last page's body a QR-bill's slip takes: from where its
 * drawing starts, the instruction above it, to the body's foot. Nothing if
 * the body ends above the slip on every page.
 */
export function slipReservation(page: Page, regions: Regions): number {
  return Math.max(0, bodyBounds(page, regions).bottom - (QR_BILL_TOP - ABOVE_SLIP))
}

/**
 * The PDF's definition. pdfmake's own page limit, `maxPagesNumber`, cuts the
 * document short; the renderer's throws out of the layout instead, from the
 * function pdfmake calls for each page's background, as the page after the
 * last one allowed is added. So no more than one page past the limit is ever
 * laid out, and nothing is written.
 *
 * A QR-bill's slip is the last page's footer, in place of the page footer:
 * pdfmake lays the footer out once every page is, knowing their count, and
 * gives what is placed above the footer's top the room down to the paper's
 * foot (`pdfmake.test.ts` holds both). The body keeps the slip's room at
 * its end, a spacer as tall as `slipReservation`: where the last page has
 * less room left, pdfmake moves to a new page and starts it without the
 * space, and the slip has that page to itself.
 *
 * A document drawn as a PDF/A -- an e-invoice's PDF/A-3b, or the PDF/A-2b
 * a host asked for (`pdfa-check.ts`) -- has its version and subset in the
 * definition (`pdfaOptions`); a PDF/A-3b's file and XMP are the final
 * pass's hook (`render.ts`), and a PDF/A-2b has none. Neither moves a
 * line: the measuring passes, which have neither, lay the page out as this
 * one does.
 *
 * `marked`, where the render is asked where each component landed (0102),
 * everything the body, every page region and the slip draw is marked with
 * the subjects that drew it (`boxes.ts`), which prints nothing: the slip
 * as the QR-bill's part.
 */
export function layoutDefinition(
  document: ResolvedDocument,
  checked: Drawn,
  regions: Regions,
  plans: ReadonlyMap<Table, TablePlan>,
  fonts: RenderFonts,
  maxPages: number,
  bill?: CheckedBill,
  marked = false,
): TDocumentDefinitions {
  const page: Page = checked.page
  const { margins } = page
  const { top: bodyTop, bottom: bodyBottom } = bodyBounds(page, regions)
  const firstShift = regions.first - regions.header
  const build = newBuild('render', checked, fonts, { top: bodyTop, bottom: bodyBottom, firstShift }, plans)
  /** A page region's content, built anew for each page pdfmake draws it on, which changes what it lays out. */
  const region = (blocks: readonly Block[], margin: [number, number, number, number]): ((fields?: Fields) => Content) | undefined => {
    if (blocks.length === 0) return undefined
    return (fields) => ({ stack: contentOf(blocks, build, page.width, fields === undefined ? {} : { fields }), margin })
  }
  const pageHeader = region(document.pageHeader, [margins.left, margins.top, margins.right, 0])
  const pageFooter = region(document.pageFooter, [margins.left, REGION_GAP, margins.right, 0])
  const own = document.firstPageHeader
  const firstPage = own === undefined ? undefined : region(own, [margins.left, margins.top, margins.right, 0])
  // What of the report leaves a page region off a page, by report-spec's rule, which report-core reads a component's pages by (0095).
  const carried: { readonly [B in LeftOffBy]: boolean } = { firstPageHeader: own !== undefined, paymentPart: bill !== undefined }
  /** Whether the page region `name` is left off page `pageNumber` of `pageCount`. */
  const leftOff = (name: keyof typeof REGION_LEFT_OFF, pageNumber: number, pageCount: number): boolean => {
    const { page, by } = REGION_LEFT_OFF[name]
    return carried[by] && pageNumber === (page === 'first' ? 1 : pageCount)
  }
  const header: DynamicContent | undefined =
    pageHeader === undefined
      ? undefined
      : (pageNumber, pageCount) => (leftOff('pageHeader', pageNumber, pageCount) ? null : pageHeader({ pageNumber, pageCount }))
  const footer: DynamicContent | undefined = pageFooter === undefined ? undefined : (pageNumber, pageCount) => pageFooter({ pageNumber, pageCount })
  // Once now, so that their images are in the dictionary before pdfmake reads it.
  pageHeader?.({ pageNumber: 1, pageCount: 1 })
  pageFooter?.({ pageNumber: 1, pageCount: 1 })
  firstPage?.()
  // pdfmake lays the footer out from the body's foot, so the slip's parts are placed from there.
  const slip =
    bill === undefined
      ? undefined
      : (): Content => Object.assign({ stack: slipContent(bill, QR_BILL_TOP, bodyBottom, page.paperWidth) }, { [SUBJECT]: { part: 'paymentPart' } })
  const last: DynamicContent | undefined =
    slip === undefined
      ? footer
      : (pageNumber, pageCount, size) => (leftOff('pageFooter', pageNumber, pageCount) ? slip() : footer?.(pageNumber, pageCount, size))
  const reserved = bill === undefined ? [] : [{ stack: [], margin: [0, slipReservation(page, regions), 0, 0] } satisfies Content]
  // Page 1's body moved to start below the header page 1 prints, where that is not the page header (0060).
  const shifted = firstShift === 0 ? [] : [{ stack: [], margin: [0, firstShift, 0, 0] } satisfies Content]
  const content = [...shifted, ...contentOf(document.body, build, page.width), ...reserved]
  const background: DynamicBackground = (number) => {
    // pdfmake has measured every word, and laid out no line yet.
    if (number === 1) {
      checkWords(build.words)
      checkShifted(build.shifted)
    }
    if (number > maxPages) throw new RenderRefusal('too-many-pages', `the report needs more than ${maxPages} pages`)
    // Page 1's own header, in a box as large as the page; its words were held to their room when it was measured.
    return number === 1 && firstPage !== undefined ? firstPage() : null
  }
  if (marked) markBoxes(content)
  return {
    ...(checked.pdfa === undefined ? {} : pdfaOptions(checked.pdfa)),
    info: { title: document.info.title, creationDate: checked.creationDate },
    pageSize: { width: page.paperWidth, height: page.paperHeight },
    pageMargins: [margins.left, bodyTop, margins.right, page.paperHeight - bodyBottom],
    defaultStyle: defaultStyle(fonts),
    content,
    images: build.images,
    ...(header === undefined ? {} : { header: marking(header, marked) }),
    ...(last === undefined ? {} : { footer: marking(last, marked) }),
    background: marking(background, marked),
    pageBreakBefore: (node, queries) => {
      const rule = node.headlineLevel === undefined ? undefined : build.rules.get(node.headlineLevel)
      return rule?.(node, queries) ?? false
    },
  }
}

/** `region`, its content marked with the subjects that draw it each time pdfmake asks for it, where `marked` (0102). */
function marking<Args extends unknown[]>(
  region: (...args: Args) => Content | null | undefined,
  marked: boolean,
): (...args: Args) => Content | null | undefined {
  if (!marked) return region
  return (...args) => {
    const content = region(...args)
    markBoxes(content)
    return content
  }
}
