import type { DrawnBox } from '@formancy/report-render-pdf/browser'
import type { Rect } from './page-places.js'

/** The first page any of the components `own` is drawn on. */
export const firstPage = (boxes: readonly DrawnBox[], own: ReadonlySet<string>): number | undefined =>
  boxes.find(({ subject }) => 'component' in subject && own.has(subject.component))?.page

/** The smallest rectangle around `boxes`. */
export function around(boxes: readonly Rect[]): Rect {
  const [left, top] = [Math.min(...boxes.map((box) => box.left)), Math.min(...boxes.map((box) => box.top))]
  const [right, bottom] = [Math.max(...boxes.map((box) => box.left + box.width)), Math.max(...boxes.map((box) => box.top + box.height))]
  return { left, top, width: right - left, height: bottom - top }
}
