import { plural, points, quoted } from './check-page.js'
import type { SigningMark } from './document.js'
import { SAME_LINE } from './lines.js'
import type { ExpectedPlace } from './places.js'
import { baselineOf, type PdfBox, type PdfPage, type PdfPath, type PdfTextItem, type ReadPdf } from './read-pdf.js'

/**
 * A signing place proved on the PDF it produced (0003, 0071). Its box is
 * room and paints nothing, so a place is known by what the renderer draws
 * under the room: its rule, a stroked path of one straight subpath across
 * the page, as long as the box is wide, along the box's foot; and its
 * caption, the first line of text under the rule between its ends. A line
 * of that length with the same words under it could stand in for one, as a
 * drawing is known by its size; the documents these checks read hold none.
 *
 * Two checks. `placesDrawn`, which `verify` runs, finds each place of the
 * document by its rule and its caption, as many as the document holds, and
 * holds its room to nothing drawn. `placeProblems` holds what the renderer
 * reported, `renderPdfWithPlaces`'s places, to the PDF it returned: as many
 * as the document's places that name a signer, counted from the document,
 * in order of page, top and left, each on a page of the size it says, its
 * rule where its box's foot is and its caption under it.
 */

/** How far, in points, a rule or a page's side may stand from where a report says it is and still be it: PDFKit writes six decimals, and PDF.js reads them back. */
export const PLACE_TOLERANCE = 0.01

/** A place as the renderer reports where it landed: its page from 1, that page's size, and its box, in points from the page's top-left corner. */
export interface ReportedPlace {
  readonly id: string
  readonly signer: string
  readonly mark: SigningMark
  readonly page: number
  readonly pageWidth: number
  readonly pageHeight: number
  readonly box: { readonly left: number; readonly top: number; readonly width: number; readonly height: number }
}

/** A rule a page strokes across it: its ends and the line it runs along, in points from the page's top-left corner, and where it stands among the paths the page paints. */
interface Stroke {
  readonly left: number
  readonly right: number
  readonly foot: number
  readonly index: number
}

/**
 * Each place of `expected` found on `pdf`'s pages by its rule and its
 * caption: as many rules of its width with its caption under them as the
 * document holds places of both, and nothing drawn in the room above any
 * of them -- no text, no image and no path of the page inside its box but
 * the ground it stands on (`roomProblems`).
 */
export function placesDrawn(pdf: ReadPdf, expected: readonly ExpectedPlace[]): string[] {
  const problems: string[] = []
  const counted = new Set<string>()
  for (const place of expected) {
    const key = `${points(place.width)} ${place.caption}`
    if (counted.has(key)) continue
    counted.add(key)
    const wanted = expected.filter((other) => `${points(other.width)} ${other.caption}` === key).length
    const found = pdf.pages.flatMap((page) =>
      strokes(page)
        .filter((stroke) => near(stroke.right - stroke.left, place.width) && captioned(page, stroke, place.caption))
        .map((stroke) => ({ page, stroke })),
    )
    if (found.length !== wanted) {
      problems.push(
        `${plural(wanted, 'signing place')} ${place.width} pt wide captioned ${quoted(place.caption)}: ${plural(found.length, 'rule')} of that length with that caption under it`,
      )
      continue
    }
    for (const { page, stroke } of found) problems.push(...roomProblems(page, stroke, place))
  }
  return problems
}

/**
 * What the renderer reported of `expected`'s places, held to the PDF it
 * returned: every place that names a signer reported once and no other, in
 * order of page, then top, then left; each with its signer, mark and box
 * as the document has them, on a page of the size the PDF says; its rule
 * stroked along its box's foot from its left to its right; and its
 * caption the first line under the rule between its ends.
 */
export function placeProblems(pdf: ReadPdf, reported: readonly ReportedPlace[], expected: readonly ExpectedPlace[]): string[] {
  const signed = expected.filter((place) => place.signer !== undefined)
  const problems = [
    ...signed.flatMap((place) => {
      const times = reported.filter((each) => each.id === place.id).length
      return times === 1 ? [] : [`the signing place ${place.id} is reported ${plural(times, 'time')}`]
    }),
    ...reported
      .filter((each) => !signed.some((place) => place.id === each.id))
      .map((each) => `the signing place ${each.id} is reported, and the document holds no such place that names a signer`),
  ]
  reported.forEach((each, index) => {
    const before = reported[index - 1]
    if (before !== undefined && order(before, each) > 0)
      problems.push(`the signing place ${each.id} is reported after ${before.id}, which stands below it or to its right`)
  })
  for (const each of reported) {
    const place = signed.find((candidate) => candidate.id === each.id)
    if (place !== undefined) problems.push(...reportedProblems(pdf, each, place))
  }
  return problems
}

/** Page, then top, then left. */
function order(a: ReportedPlace, b: ReportedPlace): number {
  return a.page - b.page || a.box.top - b.box.top || a.box.left - b.box.left
}

/** One reported place held to the document's and to the page it names. */
function reportedProblems(pdf: ReadPdf, each: ReportedPlace, place: ExpectedPlace): string[] {
  const named = `the signing place ${each.id}`
  const stated = [
    ...(each.signer === place.signer ? [] : [`${named} is reported for ${quoted(each.signer)}, and the document names ${quoted(place.signer ?? '')}`]),
    ...(each.mark === place.mark ? [] : [`${named} is reported as a ${each.mark}, and the document asks for a ${place.mark}`]),
    ...(near(each.box.width, place.width) && near(each.box.height, place.height)
      ? []
      : [`${named} is reported ${points(each.box.width)} × ${points(each.box.height)} pt, and the document's box is ${place.width} × ${place.height} pt`]),
  ]
  const page = pdf.pages[each.page - 1]
  if (page === undefined) return [...stated, `${named} is reported on page ${each.page}, and the PDF has ${plural(pdf.pages.length, 'page')}`]
  const size =
    near(each.pageWidth, page.width) && near(each.pageHeight, page.height)
      ? []
      : [
          `${named} is reported on a page ${points(each.pageWidth)} × ${points(each.pageHeight)} pt, and page ${each.page} is ${points(page.width)} × ${points(page.height)} pt`,
        ]
  const foot = each.box.top + each.box.height
  const right = each.box.left + each.box.width
  const rule = strokes(page).find((stroke) => near(stroke.left, each.box.left) && near(stroke.right, right) && near(stroke.foot, foot))
  if (rule === undefined)
    return [
      ...stated,
      ...size,
      `${named}: page ${each.page} strokes no rule from ${points(each.box.left)} to ${points(right)} at ${points(foot)}, its box's foot`,
    ]
  const caption =
    place.caption === '' || captioned(page, rule, place.caption)
      ? []
      : [`${named}: the first line under its rule on page ${each.page} is not its caption ${quoted(place.caption)}`]
  return [...stated, ...size, ...caption, ...roomProblems(page, rule, place)]
}

/** Whether two lengths in points are one, as far as PDFKit writes and PDF.js reads them. */
function near(a: number, b: number): boolean {
  return Math.abs(a - b) <= PLACE_TOLERANCE
}

/** Every rule `page` strokes across it: a stroked path of one subpath, from one point to another on one line across the page, its ends left to right. */
function strokes(page: PdfPage): Stroke[] {
  return page.paths.flatMap((path, index): Stroke[] => {
    const [subpath, ...more] = path.subpaths
    if (path.stroke === undefined || subpath?.length !== 2 || more.length > 0) return []
    const [[x1, y1], [x2, y2]] = subpath as readonly [readonly [number, number], readonly [number, number]]
    return near(y1, y2) ? [{ left: Math.min(x1, x2), right: Math.max(x1, x2), foot: y1, index }] : []
  })
}

/**
 * Whether the first line of text under `rule`, between its ends, opens
 * `caption`: the runs across the page wholly between its ends whose top is
 * under the rule, read on the baseline nearest it, left to right. Spaces
 * are not compared: a line wraps at one, and an engine may draw a line as
 * one run or as one per word. Nothing is found under a rule whose caption
 * prints nothing, and nothing need be.
 */
function captioned(page: PdfPage, rule: Stroke, caption: string): boolean {
  if (caption === '') return true
  const under = page.items.filter(
    (item) => item.angle === 0 && item.top > rule.foot && item.x >= rule.left - PLACE_TOLERANCE && item.x + item.width <= rule.right + PLACE_TOLERANCE,
  )
  const nearest = under.reduce<PdfTextItem | undefined>(
    (first, item) => (first === undefined || baselineOf(item) < baselineOf(first) ? item : first),
    undefined,
  )
  if (nearest === undefined) return false
  const line = under
    .filter((item) => Math.abs(baselineOf(item) - baselineOf(nearest)) < SAME_LINE * Math.min(item.height, nearest.height))
    .sort((a, b) => a.x - b.x)
    .map((item) => item.text)
    .join('')
  const squashed = squash(line)
  return squashed !== '' && squash(caption).startsWith(squashed)
}

/** Text without its whitespace. */
const squash = (text: string): string => text.replace(/\s+/g, '')

/** How far inside a box something must reach to be drawn in its room: a line stroked along its edge, the rule's own half above its foot among them, is not. */
const EDGE = 0.5

/**
 * What `page` draws inside the room above `rule`, a place `place.height`
 * tall: text, an image or a path. A fill that covers the whole room,
 * stroked nowhere and painted before the rule, is the ground the place is
 * signed on -- a section's fill, which pdfmake paints before what the
 * section holds -- and is not in it; a fill over part of the room, a path
 * stroked in it, and anything painted after the rule over it are.
 */
function roomProblems(page: PdfPage, rule: Stroke, place: ExpectedPlace): string[] {
  const room: PdfBox = { x: rule.left, top: rule.foot - place.height, bottom: rule.foot, width: rule.right - rule.left, height: place.height }
  const inside = (box: PdfBox): boolean =>
    box.x < room.x + room.width - EDGE && box.x + box.width > room.x + EDGE && box.top < room.bottom - EDGE && box.bottom > room.top + EDGE
  const encloses = (box: PdfBox): boolean =>
    box.x <= room.x + EDGE && box.x + box.width >= room.x + room.width - EDGE && box.top <= room.top + EDGE && box.bottom >= room.bottom - EDGE
  const ground = (path: PdfPath, index: number): boolean => index < rule.index && path.stroke === undefined && path.fill !== undefined && encloses(path)
  const at = `the room of the signing place ${place.id} on page ${page.number}`
  return [
    ...page.items.filter(inside).map((item) => `${at} holds the text ${quoted(item.text)}`),
    ...page.images.filter(inside).map((image) => `${at} holds an image at ${points(image.x)}, ${points(image.top)}`),
    ...page.paths.filter((path, index) => inside(path) && !ground(path, index)).map((path) => `${at} holds a path at ${points(path.x)}, ${points(path.top)}`),
  ]
}
