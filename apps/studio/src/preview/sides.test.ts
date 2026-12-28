import type { PageBlock } from '@formancy/report-builder-core'
import type { DrawnBox } from '@formancy/report-render-pdf/browser'
import { expect, test } from 'vitest'
import { flankAt, flanksOf, isOn, sideOf } from './sides.js'

/** Which part a pointer is beside on the paper, and on which side (0138). */

const box = (component: string, left: number, top: number, width: number, height: number, page = 1): DrawnBox => ({
  subject: { component },
  page,
  depth: 0,
  box: { left, top, width, height },
})
const block = (key: string, ...parts: readonly string[]): PageBlock =>
  ({ key, parts: parts.map((part) => ({ key: part, name: part, holds: [{ id: part }] })) }) as unknown as PageBlock
const blocks = [block('sender', 'sender'), block('row', 'address', 'facts'), block('table', 'table')]
const boxes = [
  box('sender', 57, 100, 300, 10),
  box('address', 57, 130, 80, 30),
  box('facts', 350, 130, 90, 50),
  box('table', 57, 200, 480, 500),
  box('table', 57, 57, 480, 100, 2),
]
const flanks = flanksOf(blocks, boxes)
const at = (x: number, y: number) => {
  const flank = flankAt(flanks, 1, x, y)
  return flank === null ? null : `${sideOf(flank, x)} of ${flank.key}`
}

test('a part is what the pointer is level with, however far its words reach, and beside one the nearest', () => {
  expect([at(500, 105), at(60, 105)]).toEqual(['right of sender', 'left of sender'])
  // Under the address, level with the facts, it is still at the address: nothing else stands there.
  expect([at(200, 170), at(330, 135), at(430, 135)]).toEqual(['right of address', 'left of facts', 'right of facts'])
  expect([at(200, 120), at(200, 90)]).toEqual([null, null])
})

// A table over two pages has no height a line could have beside it.
test('one that runs over pages is none', () => {
  expect([flanks.map(({ key }) => key), at(200, 300)]).toEqual([['sender', 'address', 'facts'], null])
})

test('the pointer is on what a part drew, and not on the white beside its words', () => {
  const [sender] = flanks
  expect(sender && [isOn(sender, 60, 105), isOn(sender, 400, 105), isOn(sender, 60, 125)]).toEqual([true, false, false])
})
