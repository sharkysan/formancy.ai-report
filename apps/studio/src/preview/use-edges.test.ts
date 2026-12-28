import { expect, test } from 'vitest'
import { slid } from './use-edges.js'

/** Two columns of a hundred points with ten between them, from the left end of a page's words at fifty. */
const EDGE = { left: 100, right: 100, gap: 10 }
const at = (left: number) => ({ left, top: 0, width: 20, height: 10 })

// A logo at the right of the page was taken off it by an edge pulled to the right, and stood there again once that was let go.
test('what stands at the right of its column stays by that column’s end as the edge is pulled', () => {
  expect(slid(at(230), 50, EDGE, 130, 'right')).toBe(0)
  expect(slid(at(160), 50, EDGE, 130, 'left')).toBe(30)
  expect(slid(at(200), 50, EDGE, 130, 'center')).toBe(15)
  // Left of the edge it is the other way round: what is at the left stays, and what is at the right goes with the edge.
  expect(slid(at(50), 50, EDGE, 130, null)).toBe(0)
  expect(slid(at(130), 50, EDGE, 130, 'right')).toBe(30)
  expect(slid(at(90), 50, EDGE, 80, 'center')).toBe(-10)
  // A third in the row is in neither column.
  expect(slid(at(300), 50, EDGE, 130, 'left')).toBeNull()
})
