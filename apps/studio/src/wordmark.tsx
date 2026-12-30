/** The mark before the product's name, in the bar of every page: a picture of what the name says, so nothing reads it out. */
import type { ReactElement } from 'react'
import { MARK } from './mark.js'

export function Mark(): ReactElement {
  return (
    <svg className="mark" viewBox={MARK.viewBox} aria-hidden="true" focusable="false">
      {MARK.shapes.map((shape) => (
        <rect key={`${String(shape.x)} ${String(shape.y)}`} {...shape} />
      ))}
    </svg>
  )
}
