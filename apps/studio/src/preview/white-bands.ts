/**
 * Where the white between two parts is on the paper (0137):
 * report-builder-core says which there are and how tall, and the render
 * where what stands over and under each drew. A spacer draws nothing, so
 * its place is worked out from its neighbours'.
 */
import type { PageWhite } from '@formancy/report-builder-core'
import type { DrawnBox } from '@formancy/report-render-pdf/browser'
import { spanOf } from './page-places.js'
import type { Sheet, Span } from './page-places.js'

/** The white between two things, across a page, in points from its top. */
export interface Band {
  readonly white: PageWhite
  readonly page: number
  readonly top: number
  readonly bottom: number
  /** Whether what stands under it is on the same page, and moves with its lower edge. */
  readonly above: boolean
}

/** What a page prints under a white, in points from its top: from where to where it is taken up, and how far down it may be seen. */
export interface Lift {
  readonly from: number
  readonly to: number
  readonly foot: number
  /** How much taller the white may be before the page is full, in points. */
  readonly room: number
  /** Where the payment part begins at the foot of the page, which it leaves once that is full: null where there is none. */
  readonly slip: number | null
}

/** How much more than its height the white between two things may be to the eye, in points: the edge of a table's cells. */
const PLAY = 6
/** What the print leaves over the foot of every page, in points: `REGION_GAP` of report-render-pdf. */
const OVER_A_FOOT = 6
/** How far a frame or a table's last rule stands under its words, in points. */
const EDGE = 4
/** Half a rule along the top of what stands under a white, in points, which is taken up with it. */
const RULE = 1

/** Whether a table's cell is what `component`s drew first on their first page, or last on their last: its edge is a little further out than its words, which the render measures. */
function cells(of: Pick<PageWhite, 'draws'>, span: Span, boxes: readonly DrawnBox[]): { readonly first: boolean; readonly last: boolean } {
  const own = new Set(of.draws)
  const columns = boxes.filter(({ subject }) => 'component' in subject && subject.column !== undefined && own.has(subject.component))
  return {
    first: columns.some(({ page, box }) => page === span.from.page && box.top < span.from.top + 1),
    last: columns.some(({ page, box }) => page === span.to.page && box.top + box.height > span.to.bottom - 1),
  }
}

/** Where each of `whites` is on the paper; none over what printed nothing for the customer shown. */
export function bandsOf(whites: readonly PageWhite[], boxes: readonly DrawnBox[], sheet: Sheet): readonly Band[] {
  let foot: { readonly page: number; readonly bottom: number; readonly cell: boolean } | null = null
  return whites.flatMap((white): Band[] => {
    const span = spanOf(white, boxes)
    if (span === undefined) return []
    const { page, top } = span.from
    const over = foot
    const cell = cells(white, span, boxes)
    foot = { ...span.to, cell: cell.last }
    // What an envelope's window decides is drawn as nobody's to pull (0141).
    if (white.window === true) return []
    if (over !== null && over.page < page && !white.begins) {
      const bottom = Math.max(over.bottom, Math.min(over.bottom + white.height, sheet.height - sheet.margins.bottom))
      return [{ white, page: over.page, top: over.bottom, bottom, above: false }]
    }
    const seen = over?.page === page ? top - over.bottom : white.height
    const whole = seen >= white.height - 1 && seen <= white.height + (over?.cell === true || cell.first ? PLAY : 1)
    // What it is more than its height is the edge of a table's cell, on whichever side one is.
    const more = whole ? Math.max(0, seen - white.height) : 0
    const parts = Number(over?.cell === true) + Number(cell.first)
    const edge = parts === 0 ? 0 : more / parts
    return [
      {
        white,
        page,
        top: top - (whole ? Math.max(0, seen) : white.height) + (over?.cell === true ? edge : 0),
        bottom: top - (cell.first ? edge : 0),
        above: true,
      },
    ]
  })
}

/** What moves with the lower edge of `band`: all that stands under it on its page, but for what every page or the payment part prints at its foot; null where nothing does. */
export function liftOf({ page, bottom, above }: Band, whites: readonly PageWhite[], boxes: readonly DrawnBox[], sheet: Sheet): Lift | null {
  if (!above) return null
  // An address in an envelope's window stays where it is, and all under it: what is over it moves alone, as far as its white may grow (0141).
  const address = whites.find((white) => white.window === true)
  const stands = address === undefined ? undefined : spanOf(address, boxes)?.from
  if (stands?.page === page && stands.top > bottom) {
    const over = boxes.filter(({ page: at, box }) => at === page && box.top + box.height > bottom && box.top + box.height <= stands.top + RULE)
    const last = Math.max(bottom, ...over.map(({ box }) => box.top + box.height))
    return { from: bottom - RULE, to: Math.min(last + EDGE, stands.top), foot: stands.top, room: Infinity, slip: null }
  }
  const flows = new Set(whites.flatMap(({ draws }) => draws))
  const own = [bottom]
  const feet = [sheet.height - sheet.margins.bottom]
  let slip: number | null = null
  for (const { subject, page: at, box } of boxes) {
    if (at !== page || box.top + box.height <= bottom) continue
    if ('part' in subject) slip = Math.min(slip ?? Infinity, box.top)
    else if (flows.has(subject.component)) own.push(box.top + box.height)
    else feet.push(box.top - OVER_A_FOOT)
  }
  const last = Math.max(...own)
  const foot = Math.min(...feet.filter((each) => each >= last - 1))
  const to = Math.min(last + EDGE, slip ?? foot)
  return { from: bottom - RULE, to, foot: Math.max(foot, to), room: (slip ?? foot) - last, slip }
}
