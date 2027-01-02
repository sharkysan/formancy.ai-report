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

const drawnBy = ({ draws }: Pick<PageBlock, 'draws'>, boxes: readonly DrawnBox[]): readonly DrawnBox[] => {
  const own = new Set(draws)
  return boxes.filter(({ subject }) => 'component' in subject && own.has(subject.component))
}

/** Where `block`, or whatever else is made of components, drew among `boxes`; undefined where it drew nothing. */
export function spanOf(block: Pick<PageBlock, 'draws'>, boxes: readonly DrawnBox[]): Span | undefined {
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

/** The block with an address in an envelope's window, by its key, and where that begins on its page, in points. */
export interface InWindow {
  readonly key: string
  readonly top: number
}

/** Each of `places` that can be seen, by the `spans` of the blocks they stand between, from the top of the paper; the one of a page that prints nothing at the top of its first; `ends` are the blocks that end a page, and `window` the one an envelope shows. */
export function placeMarks(
  places: readonly PagePlace[],
  spans: ReadonlyMap<string, Span>,
  sheet: Sheet,
  ends: ReadonlySet<string> = new Set(),
  window: InWindow | null = null,
): readonly PlaceMark[] {
  return places.flatMap((place): PlaceMark[] => {
    const over = place.after === null ? undefined : spans.get(place.after)
    const under = place.before === null ? undefined : spans.get(place.before)
    // After a page's end it stands where the new page begins.
    if (under !== undefined && place.after !== null && ends.has(place.after)) return [{ place, page: under.from.page, y: Math.max(OFF, under.from.top - OFF) }]
    // Over an envelope's window and under it, and not in it, where nothing can be put (0141).
    if (window !== null && over !== undefined && under !== undefined) {
      if (place.before === window.key) return [{ place, page: over.to.page, y: Math.min(over.to.bottom, window.top) }]
      if (place.after === window.key && over.to.page === under.from.page) return [{ place, page: under.from.page, y: under.from.top - OFF }]
    }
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

/**
 * Where the head's or the foot's "+" stands (0153), clear of the places of
 * the parts: at `y`, in CSS pixels from the top of the page, or moved the
 * way `toward` says until no button of `seats` meets it. A button keeps its
 * size while the page shrinks, so at the smallest scale the page is worked
 * on the head's can meet the one before the first part. Null where neither
 * way leaves it on the page and clear: the list beside the page has it.
 */
export function runningSeat(
  y: number,
  left: number,
  { scale, size, height }: { readonly scale: number; readonly size: number; readonly height: number },
  seats: readonly { readonly left: number; readonly top: number }[],
  toward: 'up' | 'down',
): number | null {
  const foot = height * scale - size
  const preferred = Math.min(foot, Math.max(0, y * scale - size / 2))
  const over = (top: number, seat: { readonly left: number; readonly top: number }): boolean =>
    left < seat.left + size + GAP && seat.left < left + size + GAP && top < seat.top + size + GAP && seat.top < top + size + GAP
  const apart = (top: number): boolean => top >= 0 && top <= foot && seats.every((seat) => !over(top, seat))
  const shifted = (direction: 'up' | 'down'): number | null => {
    let top = preferred
    for (let step = 0; step <= seats.length; step++) {
      if (apart(top)) return top
      const blocking = seats.filter((seat) => over(top, seat))
      if (blocking.length === 0) return null
      top = direction === 'up' ? Math.min(...blocking.map((seat) => seat.top)) - size - GAP : Math.max(...blocking.map((seat) => seat.top + size)) + GAP
    }
    return apart(top) ? top : null
  }
  return shifted(toward) ?? shifted(toward === 'up' ? 'down' : 'up')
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

/** Whether `bar` lies on the sheet and stands, by `air`, clear of `boxes` on `page`; what encloses `part`, a block of columns, is no ink of its own. */
export function freeAt(bar: Rect, part: Rect, boxes: readonly DrawnBox[], page: number, sheet: Sheet, air = AIR): boolean {
  if (bar.left < 4 || bar.left + bar.width > sheet.width - 4 || bar.top < 2 || bar.top + bar.height > sheet.height - 2) return false
  const encloses = (box: Rect): boolean =>
    box.left <= part.left && box.top <= part.top && box.left + box.width >= part.left + part.width && box.top + box.height >= part.top + part.height
  const clear = { left: bar.left - air, top: bar.top - air, width: bar.width + 2 * air, height: bar.height + 2 * air }
  return !boxes.some((each) => each.page === page && !encloses(each.box) && meets(clear, each.box))
}

/**
 * Where the bar of `size` stands beside the part that drew in `part`: right
 * of it, under it, over it or left of it, by its middle or its foot, wherever it covers nothing the page prints;
 * null where it would, and the margin is its place.
 */
export function barAt(
  part: Rect,
  size: { readonly width: number; readonly height: number },
  boxes: readonly DrawnBox[],
  page: number,
  sheet: Sheet,
  { air = AIR }: { readonly air?: number } = {},
): Rect | null {
  const [right, middle] = [part.left + part.width, part.top + part.height / 2]
  const edge = Math.max(4, Math.min(part.left, sheet.width - size.width - 4))
  const tries: readonly Rect[] = [
    { left: right + 8, top: part.height > 3 * size.height ? part.top : middle - size.height / 2, ...size },
    { left: edge, top: part.top + part.height + 6, ...size },
    { left: edge, top: part.top - size.height - 6, ...size },
    { left: part.left - size.width - 8, top: part.height > 3 * size.height ? part.top : middle - size.height / 2, ...size },
    // What stands beside a part of several lines is often shorter than it: an address beside the invoice's facts.
    { left: part.left - size.width - 8, top: part.top + part.height - size.height, ...size },
  ]
  return tries.find((bar) => freeAt(bar, part, boxes, page, sheet, air)) ?? null
}
