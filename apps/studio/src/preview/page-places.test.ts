import type { PageBlock, PagePlace } from '@formancy/report-builder-core'
import type { DrawnBox } from '@formancy/report-render-pdf/browser'
import { describe, expect, test } from 'vitest'
import { barAt, nearestMark, placeMarks, runningSeat, seatsOf, spanOf, spansOf } from './page-places.js'
import type { PlaceMark, Seat, Whites } from './page-places.js'

/** Where a place is seen on the paper (0136), from where each block drew. */

const SHEET = { width: 595, height: 842, margins: { top: 57, right: 57, bottom: 57, left: 57 } }
const block = (key: string): PageBlock => ({ key, region: 'body', parts: [], names: [key], ids: [key], draws: [key] })
const drew = (component: string, page: number, top: number, height: number, left = 57, width = 200): DrawnBox => ({
  subject: { component },
  page,
  depth: 0,
  box: { left, top, width, height },
})
const places = (...keys: readonly string[]): PagePlace[] =>
  [...keys, null].map((before, index) => ({ index, after: keys[index - 1] ?? null, before, label: String(index) }))
const spans = (keys: readonly string[], boxes: readonly DrawnBox[], whites: Whites = new Map()) => spansOf(keys.map(block), boxes, SHEET, whites)
const marksOf = (keys: readonly string[], boxes: readonly DrawnBox[], whites?: Whites) =>
  placeMarks(places(...keys), spans(keys, boxes, whites), SHEET).map(({ place, page, y }) => [place.index, page, y])

describe('a place on the paper', () => {
  test('stands half way between two blocks, and a little off the first and the last', () => {
    const boxes = [drew('a', 1, 100, 20), drew('b', 1, 140, 10), drew('c', 1, 160, 40)]
    expect(marksOf(['a', 'b', 'c'], boxes)).toEqual([
      [0, 1, 91],
      [1, 1, 130],
      [2, 1, 155],
      [3, 1, 209],
    ])
  })

  // A table of three pages: the place after it was drawn on the first,
  // through its rows.
  test('stands after the end of what runs over pages, on the page it ends on', () => {
    const boxes = [drew('a', 1, 100, 600), drew('a', 2, 57, 300), drew('b', 3, 57, 20)]
    expect(spanOf(block('a'), boxes)).toEqual({ from: { page: 1, top: 100 }, to: { page: 2, bottom: 357 } })
    expect(marksOf(['a', 'b'], boxes)[1]).toEqual([1, 2, 366])
  })

  // A sentence that prints for some customers alone has no place of its
  // own on another's page: two marks would stand in one spot.
  test('is left out beside what printed nothing, but for the one over it', () => {
    const boxes = [drew('a', 1, 100, 20), drew('c', 1, 160, 40)]
    expect(marksOf(['a', 'b', 'c'], boxes).map(([index]) => index)).toEqual([0, 1, 3])
  })

  // Two of them stood in the window drawn on the page, where nothing can
  // be put: one offered what was refused, the other put it under the window.
  test('is over an envelope’s window and under it, and not in it', () => {
    const boxes = [drew('sender', 1, 100, 9), drew('address', 1, 134, 40), drew('table', 1, 270, 100)]
    const keys = ['sender', 'address', 'table']
    const marks = placeMarks(places(...keys), spans(keys, boxes), SHEET, new Set(), { key: 'address', top: 110.55 })
    expect(marks.map(({ place, y }) => [place.index, y])).toEqual([
      [0, 91],
      [1, 109],
      [2, 261],
      [3, 379],
    ])
  })

  test('stands at the top of a page with nothing on it', () => {
    expect(marksOf([], [])).toEqual([[0, 1, 66]])
  })

  test('is the nearest one to the pointer, on the page under it', () => {
    const marks = placeMarks(places('a', 'b'), spans(['a', 'b'], [drew('a', 1, 100, 20), drew('b', 1, 140, 10)]), SHEET)
    expect(nearestMark(marks, 1, 128)?.place.index).toBe(1)
    expect(nearestMark(marks, 1, 400)?.place.index).toBe(2)
    expect(nearestMark(marks, 2, 128)).toBeNull()
  })

  // On a paper 611 pixels wide the "+" after the logo and the one after the
  // sender stood over each other by half (0136): in a margin without room
  // for a second column, a thumb and axe both hit the wrong one.
  test('seats no two buttons over each other, whatever the margin has room for', () => {
    const at = (...ys: number[]): PlaceMark[] => ys.map((y, index) => ({ place: { index, after: null, before: null, label: String(index) }, page: 1, y }))
    const seated = (margin: number, ...ys: number[]) => seatsOf(at(...ys), { scale: 1, margin, size: 24 })
    const apart = (seats: readonly Seat[]): boolean =>
      seats.every((one, index) => seats.slice(index + 1).every((other) => Math.abs(one.left - other.left) >= 24 || Math.abs(one.top - other.top) >= 24))
    // Room to spare: one column in the middle of the margin, and the one too near beside it.
    expect(seated(82, 60, 80, 140).map(({ left, top }) => [left, top])).toEqual([
      [29, 48],
      [3, 68],
      [29, 128],
    ])
    // Two columns and no more, side by side.
    expect(seated(54, 60, 80).map(({ left }) => left)).toEqual([28, 2])
    // One column: the second a little lower than its line; one that would be further from it than half a button is left to the list.
    expect(seated(50, 60, 76).map(({ top }) => top)).toEqual([48, 72])
    expect(seated(50, 60, 70, 80).map(({ mark }) => mark.y)).toEqual([60, 80])
    for (const margin of [40, 50, 54, 60, 82]) expect(apart(seated(margin, 20, 31, 42, 53, 64, 90)), String(margin)).toBe(true)
  })

  // At 641 pixels the invoice's head stood on the "+" before the logo
  // (0153): the button keeps 24 pixels while the page is drawn at 0.96.
  test('keeps the head and the foot clear of the places of the parts', () => {
    const scale = 0.96
    const margin = 56.69 * scale
    const size = 24
    const at = (...ys: number[]): PlaceMark[] => ys.map((y, index) => ({ place: { index, after: null, before: null, label: String(index) }, page: 1, y }))
    const seats = seatsOf(at(47.69, 105.21, 126.585, 196.325, 388.9, 416.869), { scale, margin, size })
    const left = Math.max(4, margin - size) / 2
    const clear = (top: number): boolean =>
      seats.every((seat) => left >= seat.left + size || seat.left >= left + size || top >= seat.top + size || seat.top >= top + size)
    const head = runningSeat(Math.max(8, 56.69 / 2), left, { scale, size, height: 841.89 }, seats, 'up')
    const foot = runningSeat(841.89 - 56.69 / 2, left, { scale, size, height: 841.89 }, seats, 'down')
    expect(head).not.toBeNull()
    expect(foot).not.toBeNull()
    expect(clear(head ?? 0)).toBe(true)
    expect(clear(foot ?? 0)).toBe(true)
    // Where the page is drawn larger they already stand apart, and stay at the middle of the margin.
    const wide = 1.5333333333333332
    const wideSeats = seatsOf(at(47.69, 105.21), { scale: wide, margin: 56.69 * wide, size })
    const wideLeft = Math.max(4, 56.69 * wide - size) / 2
    expect(runningSeat(56.69 / 2, wideLeft, { scale: wide, size, height: 841.89 }, wideSeats, 'up')).toBe((56.69 / 2) * wide - size / 2)
  })
})

describe('white that prints nothing', () => {
  // As the last thing on the page, it took the place after it along.
  test('has its places over and under it all the same', () => {
    const whites = new Map([['white', 40]])
    expect(marksOf(['a', 'white'], [drew('a', 1, 100, 20)], whites)).toEqual([
      [0, 1, 91],
      [1, 1, 120],
      [2, 1, 169],
    ])
    expect(marksOf(['white'], [], whites).map(([index]) => index)).toEqual([0, 1])
  })
})

describe('the bar at a part', () => {
  const size = { width: 190, height: 22 }

  test('stands right of a short text', () => {
    const own = drew('a', 1, 400, 14)
    expect(barAt(own.box, size, [own], 1, SHEET)).toMatchObject({ left: 265, top: 396 })
  })

  // Drawn over the total it stands beside, the one number everybody looks
  // for was gone while the part was selected.
  test('never covers what the page prints: under it, over it, or nowhere', () => {
    const own = drew('a', 1, 400, 14, 57, 480)
    const under = drew('b', 1, 420, 14, 57, 480)
    expect(barAt(own.box, size, [own, under], 1, SHEET)).toMatchObject({ left: 57, top: 372 })
    expect(barAt(own.box, size, [own, under, drew('c', 1, 380, 14, 57, 480)], 1, SHEET)).toBeNull()
    expect(barAt(own.box, size, [own], 1, SHEET)).toMatchObject({ left: 57, top: 420 })
  })

  // At 1280 by 720 the bar of the address ended two pixels in the word beside
  // it: what just fits by a reckoned width does not by the one it is drawn in.
  test('keeps a little clear of what the page prints', () => {
    const own = drew('a', 1, 400, 14)
    const beside = (left: number): DrawnBox => drew('b', 1, 400, 14, left, 60)
    expect(barAt(own.box, size, [own, beside(460)], 1, SHEET)).toMatchObject({ left: 265 })
    expect(barAt(own.box, size, [own, beside(457)], 1, SHEET)).toMatchObject({ left: 57, top: 420 })
  })

  // Three signs more made the bar wider than the white beside the invoice's facts, and it went to the margin, across the whole
  // page from what it was for. At the foot of what stands there, under the shorter address, it had room.
  test('stands left of a part by its foot, where what is beside it is shorter', () => {
    const facts = drew('facts', 1, 200, 60, 350, 180)
    const address = drew('address', 1, 200, 34, 57, 90)
    const table = drew('table', 1, 266, 200, 57, 480)
    const head = drew('head', 1, 170, 24, 57, 480)
    expect(barAt(facts.box, { width: 260, height: 20 }, [facts, address, table, head], 1, SHEET)).toMatchObject({ left: 82, top: 240 })
  })
})
