/**
 * Where the page's places stand on the paper (0136): report-builder-core
 * says which there are, between which blocks, and the render where each
 * block drew. A place is drawn half way between the two, or a little under
 * or over the one there is; a block that printed nothing for the customer
 * shown has no place of its own to be seen at, and is stepped over.
 */
import type { PageBlock, PagePlace } from '@formancy/report-builder-core'
import type { DrawnBox } from '@formancy/report-render-pdf/browser'

/** The sheet, in points: its size and its margins. */
export interface Sheet {
  readonly width: number
  readonly height: number
  readonly margins: { readonly top: number; readonly right: number; readonly bottom: number; readonly left: number }
}

/** A place on the paper: its page and how far down it, in points. */
export interface PlaceMark {
  readonly place: PagePlace
  readonly page: number
  readonly y: number
}

/** Where a block drew: from its top on its first page to its foot on its last. */
export interface Span {
  readonly from: { readonly page: number; readonly top: number }
  readonly to: { readonly page: number; readonly bottom: number }
}

/** How far from a block a place with nothing on its other side is drawn, in points. */
const OFF = 9

const drawnBy = ({ draws }: PageBlock, boxes: readonly DrawnBox[]): readonly DrawnBox[] => {
  const own = new Set(draws)
  return boxes.filter(({ subject }) => 'component' in subject && own.has(subject.component))
}

/** Where `block` drew among `boxes`; undefined where it drew nothing. */
export function spanOf(block: PageBlock, boxes: readonly DrawnBox[]): Span | undefined {
  const own = drawnBy(block, boxes)
  if (own.length === 0) return undefined
  const [first, last] = [Math.min(...own.map(({ page }) => page)), Math.max(...own.map(({ page }) => page))]
  return {
    from: { page: first, top: Math.min(...own.filter(({ page }) => page === first).map(({ box }) => box.top)) },
    to: { page: last, bottom: Math.max(...own.filter(({ page }) => page === last).map(({ box }) => box.top + box.height)) },
  }
}

/** The blocks that are white somebody put there, by their keys, and how tall each is, in points: they draw nothing, and stand under what is over them. */
export type Whites = ReadonlyMap<string, number>

/** Where each of `blocks` is on the paper, by its key: where it drew, or for white, from the foot of what is over it; none for one that printed nothing. */
export function spansOf(blocks: readonly PageBlock[], boxes: readonly DrawnBox[], sheet: Sheet, whites: Whites): ReadonlyMap<string, Span> {
  const spans = new Map<string, Span>()
  let foot = { page: 1, bottom: sheet.margins.top }
  for (const block of blocks) {
    const height = whites.get(block.key)
    const span =
      height === undefined ? spanOf(block, boxes) : { from: { page: foot.page, top: foot.bottom }, to: { page: foot.page, bottom: foot.bottom + height } }
    if (span === undefined) continue
    spans.set(block.key, span)
    foot = span.to
  }
  return spans
}

/**
 * The white `block` is, across the sheet: from the foot of what is over it
 * to the top of what is under it, or as tall as it is where nothing is.
 */
export function whiteOf(block: PageBlock, blocks: readonly PageBlock[], spans: ReadonlyMap<string, Span>, sheet: Sheet): Rect & { readonly page: number } {
  const at = blocks.indexOf(block)
  const own = spans.get(block.key) ?? { from: { page: 1, top: sheet.margins.top }, to: { page: 1, bottom: sheet.margins.top } }
  const under = spans.get(blocks[at + 1]?.key ?? '')
  const bottom = under !== undefined && under.from.page === own.to.page && under.from.top > own.from.top ? under.from.top : own.to.bottom
  return {
    page: own.from.page,
    left: sheet.margins.left,
    top: own.from.top,
    width: sheet.width - sheet.margins.left - sheet.margins.right,
    height: bottom - own.from.top,
  }
}

/** Each of `places` that can be seen, by the `spans` of the blocks they stand between, from the top of the paper; the one of a page that prints nothing at the top of its first. */
export function placeMarks(places: readonly PagePlace[], spans: ReadonlyMap<string, Span>, sheet: Sheet): readonly PlaceMark[] {
  return places.flatMap((place): PlaceMark[] => {
    const over = place.after === null ? undefined : spans.get(place.after)
    const under = place.before === null ? undefined : spans.get(place.before)
    if (over !== undefined && under !== undefined) {
      // Over two pages it stands under what is before it, where somebody reading looks for what goes on.
      const y = over.to.page === under.from.page && under.from.top > over.to.bottom - 1 ? (over.to.bottom + under.from.top) / 2 : over.to.bottom + OFF
      return [{ place, page: over.to.page, y }]
    }
    if (over !== undefined) return [{ place, page: over.to.page, y: over.to.bottom + OFF }]
    if (under !== undefined && place.after === null) return [{ place, page: under.from.page, y: Math.max(OFF, under.from.top - OFF) }]
    return place.after === null && place.before === null ? [{ place, page: 1, y: sheet.margins.top + OFF }] : []
  })
}

/** The mark of `marks` nearest to a point of page `page`, `y` down it; null where there is none on it. */
export function nearestMark(marks: readonly PlaceMark[], page: number, y: number): PlaceMark | null {
  let best: PlaceMark | null = null
  for (const mark of marks) if (mark.page === page && (best === null || Math.abs(mark.y - y) < Math.abs(best.y - y))) best = mark
  return best
}

/** A place's button on the page: its corner, in CSS pixels. */
export interface Seat {
  readonly mark: PlaceMark
  readonly left: number
  readonly top: number
}

/** How far a button stands from the page's edge and from another beside it, in CSS pixels. */
const GAP = 2

/**
 * Where the buttons of one page's `marks` stand in its left margin, both
 * `margin` and `size` in CSS pixels, no two over each other: in the middle
 * of it, each at its line; one too near the last beside it, where the margin
 * has room for two; and else a little lower. One that would stand further
 * from its line than half a button is left out: it would be taken for
 * another place's, and the list beside the page has it.
 */
export function seatsOf(
  marks: readonly PlaceMark[],
  { scale, margin, size }: { readonly scale: number; readonly margin: number; readonly size: number },
): readonly Seat[] {
  const tops = marks.map(({ y }) => y * scale - size / 2)
  const crowded = tops.some((top, index) => index > 0 && top < (tops[index - 1] ?? 0) + size)
  const middle = Math.max(GAP, (margin - size) / 2)
  const pair = crowded && margin >= 2 * (size + GAP)
  const inner = pair ? Math.max(middle, size + 2 * GAP) : middle
  const columns = (pair ? [inner, inner - size - GAP] : [inner]).map((left) => ({ left, foot: -Infinity }))
  return marks.flatMap((mark, index): Seat[] => {
    const own = tops[index] ?? 0
    const column = columns.find(({ foot }) => foot <= own) ?? columns.reduce((best, each) => (each.foot < best.foot ? each : best))
    const top = Math.max(own, column.foot)
    if (top - own > size / 2) return []
    column.foot = top + size
    return [{ mark, left: column.left, top }]
  })
}

/** A rectangle on the page, in points. */
export interface Rect {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}

const meets = (one: Rect, other: Rect): boolean =>
  one.left < other.left + other.width && other.left < one.left + one.width && one.top < other.top + other.height && other.top < one.top + one.height

/** How far the bar stands from what the page prints, in points: its width is reckoned from its words before it is drawn. */
const AIR = 4

/** Whether `bar` lies on the sheet and stands clear of `boxes` on `page`; what encloses `part`, a block of columns, is no ink of its own. */
export function freeAt(bar: Rect, part: Rect, boxes: readonly DrawnBox[], page: number, sheet: Sheet): boolean {
  if (bar.left + bar.width > sheet.width - 4 || bar.top < 2 || bar.top + bar.height > sheet.height - 2) return false
  const encloses = (box: Rect): boolean =>
    box.left <= part.left && box.top <= part.top && box.left + box.width >= part.left + part.width && box.top + box.height >= part.top + part.height
  const clear = { left: bar.left - AIR, top: bar.top - AIR, width: bar.width + 2 * AIR, height: bar.height + 2 * AIR }
  return !boxes.some((each) => each.page === page && !encloses(each.box) && meets(clear, each.box))
}

/**
 * Where the bar of `size` stands beside the part that drew in `part`: right
 * of it, under it or over it, wherever it covers nothing the page prints;
 * null where it would, and the margin is its place.
 */
export function barAt(
  part: Rect,
  size: { readonly width: number; readonly height: number },
  boxes: readonly DrawnBox[],
  page: number,
  sheet: Sheet,
): Rect | null {
  const [right, middle] = [part.left + part.width, part.top + part.height / 2]
  const edge = Math.max(4, Math.min(part.left, sheet.width - size.width - 4))
  const tries: readonly Rect[] = [
    { left: right + 8, top: part.height > 3 * size.height ? part.top : middle - size.height / 2, ...size },
    { left: edge, top: part.top + part.height + 6, ...size },
    { left: edge, top: part.top - size.height - 6, ...size },
  ]
  return tries.find((bar) => freeAt(bar, part, boxes, page, sheet)) ?? null
}
