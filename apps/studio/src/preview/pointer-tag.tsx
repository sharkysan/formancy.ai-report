import type { CSSProperties, ReactElement } from 'react'
import type { Point } from './follow.js'

/** How wide what is said at the pointer may be, in CSS pixels. */
const WIDEST = 300

/** Over the hand and right of it, or left, where the window ends. */
const beside = ({ x, y }: Point): CSSProperties => ({
  bottom: `${String(Math.max(8, window.innerHeight - y + 12))}px`,
  ...(x > window.innerWidth - WIDEST ? { right: `${String(window.innerWidth - x + 14)}px` } : { left: `${String(x + 14)}px` }),
})

/** What is said at the pointer as it pulls (0136, 0137): what is in the hand or how tall a white is, and under it what comes of it; grey where letting go does nothing. */
export function PointerTag({
  at,
  says,
  more = null,
  lands,
}: {
  readonly at: Point
  readonly says: string
  readonly more?: string | null
  readonly lands: boolean
}): ReactElement {
  return (
    <span aria-hidden="true" className="paper-taken" data-lands={lands ? 'true' : undefined} style={beside(at)}>
      {says}
      {more === null ? null : <small>{more}</small>}
    </span>
  )
}
