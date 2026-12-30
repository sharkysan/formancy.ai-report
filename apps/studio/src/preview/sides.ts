/**
 * The parts as they stand on the paper, for one that is put beside another
 * (0138): which the pointer is at, and on which side of it.
 */
import type { PageBlock } from '@formancy/report-builder-core'
import type { DrawnBox } from '@formancy/report-render-pdf/browser'
import { spanOf } from './page-places.js'
import type { Rect } from './page-places.js'

/** A part where it drew, on one page. */
export interface Flank {
  readonly key: string
  readonly name: string
  /** The block it is in, by its key: what stands beside each other is in one. */
  readonly block: string
  readonly page: number
  /** The smallest rectangle around what it drew, in points. */
  readonly ink: Rect
}

/** How far around what a part drew the pointer still is at it, in points. */
const NEAR = 4

/** Every part of `blocks` that drew on one page, from its top; one that runs over several has nothing beside it. */
export function flanksOf(blocks: readonly PageBlock[], boxes: readonly DrawnBox[]): readonly Flank[] {
  return blocks.flatMap((block) =>
    block.parts.flatMap(({ key, name, holds }): Flank[] => {
      const draws = holds.map(({ id }) => id)
      const span = spanOf({ draws }, boxes)
      if (span === undefined || span.from.page !== span.to.page) return []
      const own = boxes
        .filter(({ subject, page }) => page === span.from.page && 'component' in subject && draws.includes(subject.component))
        .map(({ box }) => box)
      const [left, right] = [Math.min(...own.map((box) => box.left)), Math.max(...own.map((box) => box.left + box.width))]
      return [
        { key, name, block: block.key, page: span.from.page, ink: { left, top: span.from.top, width: right - left, height: span.to.bottom - span.from.top } },
      ]
    }),
  )
}

/** The part the point is at, `x` and `y` in points: of those beside each other the nearest. A block is as wide as the page, wherever its words end. */
export function flankAt(flanks: readonly Flank[], page: number, x: number, y: number): Flank | null {
  const at = flanks.filter((flank) => flank.page === page && y >= flank.ink.top - NEAR && y <= flank.ink.top + flank.ink.height + NEAR)
  // In a row the tallest says how far down it goes: beside a short one its neighbour is what the point is at.
  const inRows = flanks.filter((flank) => at.some(({ block }) => block === flank.block))
  const away = ({ ink }: Flank): number => Math.max(ink.left - x, x - ink.left - ink.width, 0)
  return inRows.reduce<Flank | null>((best, flank) => (best === null || away(flank) < away(best) ? flank : best), null)
}

/** Which side of `flank` the point `x` is on. */
export const sideOf = ({ ink }: Flank, x: number): 'left' | 'right' => (x < ink.left + ink.width / 2 ? 'left' : 'right')

/** Whether the point is on what `flank` drew. */
export const isOn = ({ ink }: Flank, x: number, y: number, grip = 0): boolean =>
  x >= ink.left - Math.max(NEAR, grip) && x <= ink.left + ink.width + NEAR && y >= ink.top - NEAR / 2 && y <= ink.top + ink.height + NEAR / 2
