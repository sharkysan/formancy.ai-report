import type { PageWhite } from '@formancy/report-builder-core'
import type { DrawnBox } from '@formancy/report-render-pdf/browser'
import { expect, test } from 'vitest'
import { bandsOf, liftOf } from './white-bands.js'

/**
 * Where the white between two parts is on the paper (0137), and what goes
 * down with the lower of the two as it is drawn.
 */

const sheet = { width: 595, height: 842, margins: { top: 57, right: 57, bottom: 57, left: 57 } }
const box = (component: string, page: number, top: number, height: number): DrawnBox => ({
  subject: { component },
  page,
  depth: 0,
  box: { left: 57, top, width: 200, height },
})
const white = (key: string, height: number, more: Partial<PageWhite> = {}): PageWhite => ({
  key,
  draws: [key],
  made: [],
  height,
  least: 0,
  begins: false,
  edge: false,
  places: [],
  label: key,
  ...more,
})
const said = (whites: readonly PageWhite[], boxes: readonly DrawnBox[]) =>
  bandsOf(whites, boxes, sheet).map(({ white: { key }, page, top, bottom }) => `${key} ${String(page)}: ${String(top)}-${String(bottom)}`)

// Its edge stood in the words of a table's first row, a millimetre under
// the rule it is measured to: a render measures words, and a cell is more.
test('it is as tall as it is between what stands over and under it, a table’s cells to their edge, and over the first', () => {
  const cell = (top: number, height: number): DrawnBox => ({ ...box('table', 1, top, height), subject: { component: 'table', column: 'a' } })
  const boxes = [box('title', 1, 77, 20), box('table', 1, 117.5, 100), cell(117.5, 100), box('terms', 1, 230, 12), box('thanks', 1, 250, 12)]
  expect(said([white('title', 20), white('table', 18), white('terms', 10), white('thanks', 2)], boxes)).toEqual([
    'title 1: 57-77',
    'table 1: 97-115',
    'terms 1: 220-230',
    // More than its height is something the page leaves there and nobody set, between columns of two lengths: it is over what stands under it.
    'thanks 1: 248-250',
  ])
})

// What printed nothing for this customer left two whites in one place, and
// a drag of one moved the edge of both.
test('over what printed nothing it is not seen, and what stands under that keeps its own', () => {
  const boxes = [box('title', 1, 57, 20), box('terms', 1, 107, 12)]
  expect(said([white('title', 0), white('discount', 20), white('terms', 10)], boxes)).toEqual(['title 1: 57-57', 'terms 1: 97-107'])
})

test('before what went to the next page it is at the foot of the page before, no further than its margin, and after a page’s end at the head of the next', () => {
  const boxes = [box('table', 1, 57, 703), box('terms', 2, 57, 12), box('thanks', 3, 77, 12)]
  expect(said([white('table', 0), white('terms', 60), white('thanks', 20, { begins: true })], boxes)).toEqual([
    'table 1: 57-57',
    'terms 1: 760-785',
    'thanks 3: 57-77',
  ])
})

test('what goes with it is all under it on its page that is not the page’s own foot', () => {
  const whites = [white('table', 0), white('terms', 10), white('thanks', 0)]
  const boxes = [
    box('table', 1, 57, 100),
    box('terms', 1, 167, 12),
    box('thanks', 1, 179, 12),
    box('footer', 1, 770, 10),
    { ...box('slip', 1, 600, 200), subject: { part: 'paymentPart' } as const },
  ]
  const band = bandsOf(whites, boxes, sheet)[1]
  // The payment part leaves the page once what is over it reaches it, and not before: it said so of the sentence, which stayed.
  expect(band && liftOf(band, whites, boxes, sheet)).toEqual({ from: 166, to: 195, foot: 764, room: 409, slip: 600 })
  const without = boxes.slice(0, -1)
  expect(band && liftOf(band, whites, without, sheet)).toEqual({ from: 166, to: 195, foot: 764, room: 573, slip: null })
  // Of what went to the next page nothing on this one moves.
  const [, next] = bandsOf([white('table', 0), white('terms', 10)], [box('table', 1, 57, 700), box('terms', 2, 57, 12)], sheet)
  expect(next && liftOf(next, whites, boxes, sheet)).toBeNull()
})

// Under a logo that was pulled down the whole invoice went with it, and
// sprang back as it was let go: the address in an envelope's window had
// stood still all along (0141).
test('over an address in an envelope’s window it takes along what stands over that alone, and the window’s own white is nobody’s to pull', () => {
  const whites = [white('logo', 0), white('sender', 2), white('addresses', 12, { window: true }), white('table', 18, { window: true }), white('terms', 10)]
  const boxes = [box('logo', 1, 57, 42), box('sender', 1, 101, 9), box('addresses', 1, 133, 40), box('table', 1, 270, 100), box('terms', 1, 380, 12)]
  expect(said(whites, boxes)).toEqual(['logo 1: 57-57', 'sender 1: 99-101', 'terms 1: 370-380'])
  const [, sender, terms] = bandsOf(whites, boxes, sheet)
  expect(sender && liftOf(sender, whites, boxes, sheet)).toEqual({ from: 100, to: 114, foot: 133, room: Infinity, slip: null })
  // Under the window the page moves as any.
  expect(terms && liftOf(terms, whites, boxes, sheet)).toMatchObject({ from: 379, to: 396 })
})
