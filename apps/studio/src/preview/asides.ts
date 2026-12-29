/**
 * Where a part in the hand lands that is taken to the side (0138): beside
 * the part the pointer is level with, or at a side of the room it has, and
 * where it will stand there, before it is let go. What the report makes of
 * it is report-builder-core's; how wide each prints is read from the page.
 */
import { componentAt } from '@formancy/report-spec'
import type { Alignment } from '@formancy/report-spec'
import type { Printed, PrintedWidth } from '@formancy/report-builder-core'
import type { Rect } from './page-places.js'
import { flankAt, sideOf } from './sides.js'
import type { Flank } from './sides.js'
import type { Arranging, Movable } from '../questions/arranging.js'
import type { StudioText } from '../text/text.js'

/** Where it lands: beside a part, or at a side of the room it has. */
export type Goal = { readonly to: string; readonly side: 'left' | 'right'; readonly printed: Printed } | { readonly align: Alignment }

export interface Aside {
  readonly goal: Goal
  readonly page: number
  /** Where it will stand, in points, an upright line at its left; null where what it stands beside makes room for it, and the line is at that. */
  readonly ghost: Rect | null
  readonly line: { readonly x: number; readonly top: number; readonly height: number }
}

/** What a part would do at a point: land aside; not, and why; or nothing of the kind, with neither. */
export interface Found {
  readonly aside: Aside | null
  readonly says: string | null
}

export const NOTHING: Found = { aside: null, says: null }
/** How far past the words of a part the point is before it is in the free space beside them, and how far beside a part its line stands, in points. */
const PAST = 8
const LINE = 6
/** What the part `part` does at a point of the page, once taken from its place among `flanks`, each text as wide as `widths` says. */
export function asidesOf(
  part: Movable,
  flanks: readonly Flank[],
  arranging: Arranging,
  widths: Readonly<Record<string, PrintedWidth>>,
  t: StudioText,
): (at: { readonly page: number; readonly x: number; readonly y: number }, sideways: boolean, here: boolean) => Found {
  const { sheet, report } = arranging
  const own = flanks.find(({ key }) => key === part.key)
  const page = sheet.width - sheet.margins.left - sheet.margins.right
  const room = part.width?.room ?? { left: 0, width: page }
  const [first] = part.holds
  /** One as wide as it is, which stands in its column where it is let go: a picture, a code, a box. */
  const placed = part.holds.length === 1 && part.aligned !== null && componentAt(report, first ?? '')?.component.kind !== 'text'
  const answered = new Map<string, ReturnType<Arranging['lands']>>()
  const third = (across: number): Alignment => (across < 1 / 3 ? 'left' : across < 2 / 3 ? 'center' : 'right')
  function ghostAt(left: number, width: number, top: number, align: Alignment): Rect {
    const wide = Math.min(own?.ink.width ?? width, width)
    const free = width - wide
    return { left: sheet.margins.left + left + (align === 'left' ? 0 : align === 'center' ? free / 2 : free), top, width: wide, height: own?.ink.height ?? 0 }
  }

  function besideAt(flank: Flank, x: number): Found {
    const side = sideOf(flank, x)
    const key = `${flank.key} ${side}`
    const lands = answered.get(key) ?? arranging.lands(part.key, flank.key, side, { widths })
    answered.set(key, lands)
    if (lands === null) return NOTHING
    if (typeof lands === 'string') return { aside: null, says: lands }
    const align = placed ? third((x - sheet.margins.left - lands.left) / lands.width) : 'left'
    const ghost = ghostAt(lands.left, lands.width, flank.ink.top, align)
    // Drawn over the one it goes to the right of, which moves for it, it stood to the left of that.
    const past = flank.ink.left + flank.ink.width
    const moves = side === 'right' && sheet.margins.left + lands.left < past
    return {
      aside: {
        goal: { to: flank.key, side, printed: { widths, ...(placed ? { align } : {}) } },
        page: flank.page,
        ghost: moves ? null : ghost,
        line: { x: moves ? past + LINE : sheet.margins.left + lands.left - LINE, top: flank.ink.top - 4, height: flank.ink.height + 8 },
      },
      says: t(side === 'left' ? 'beside.left' : 'beside.right', { name: flank.name }),
    }
  }

  return ({ page: on, x, y }, sideways, here) => {
    const flank = flankAt(flanks, on, x, y)
    const across = (x - sheet.margins.left - room.left) / room.width
    const within = own !== undefined && flank?.block === own.block && (!part.inRow || (across >= 0 && across <= 1))
    if (flank !== null && !within) {
      const free = x < flank.ink.left - PAST || x > flank.ink.left + flank.ink.width + PAST
      return sideways || free ? besideAt(flank, x) : NOTHING
    }
    // Level with itself, or with nothing on its way up or down beside where it stands.
    if (own === undefined || !sideways || !(within || (flank === null && here))) return NOTHING
    // Pulled over to the other side it was said to stand there already (0141).
    if (part.inWindow) return { aside: null, says: t('window.pulled') }
    if (part.aligned === null) return NOTHING
    const align = third(across)
    if (align === part.aligned) return { aside: null, says: t('beside.there') }
    const ink = ghostAt(room.left, room.width, own.ink.top, align)
    return {
      aside: { goal: { align }, page: own.page, ghost: ink, line: { x: ink.left - LINE, top: ink.top - 4, height: ink.height + 8 } },
      says: t(`align.${align}`),
    }
  }
}
