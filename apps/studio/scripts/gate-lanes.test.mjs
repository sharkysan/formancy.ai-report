import { expect, test } from 'vitest'
import { lanes, walk } from './gate-lanes.mjs'

/** A gate that notes the passes begun and ended, in order. */
function noting() {
  const seen = []
  return { seen, pass: ({ label }) => (seen.push(`begin ${label}`), { end: () => void seen.push(`end ${label}`) }) }
}
const LIST = ['320', '360', '641', '769'].map((label) => ({ label }))

/** A pass that is over when `over[label]` is called. */
function held() {
  const over = {}
  const make = (_kept, browser, { label }) =>
    new Promise((resolve, reject) => {
      over[label] = { by: browser, done: resolve, fail: (why) => reject(new Error(why)) }
    })
  return { over, make }
}
const drained = () => new Promise((resolve) => setTimeout(resolve, 0))

// A lane that waited for the other's pass would walk them two by two, as
// slow as the slower of each pair; and a pass made twice, or by nobody, is a
// width the report would hold the gate to.
test('makes every pass once, each lane taking the next as it is done', async () => {
  const gate = noting()
  const { over, make } = held()
  const walked = walk(gate, ['one', 'two'], LIST, make)
  expect(gate.seen).toEqual(['begin 320', 'begin 360'])
  over['360'].done()
  await drained()
  expect(gate.seen).toEqual(['begin 320', 'begin 360', 'end 360', 'begin 641'])
  over['641'].done()
  await drained()
  over['320'].done()
  over['769'].done()
  await walked
  expect(LIST.map(({ label }) => over[label].by)).toEqual(['one', 'two', 'two', 'two'])
  expect(gate.seen.filter((line) => line.startsWith('end'))).toHaveLength(LIST.length)
})

// Ended at once, the gate would close the browser under the other lane, and
// report the crash of a pass that had found nothing wrong.
test('a pass that throws ends the gate by its width, once the other at work is through its own', async () => {
  const gate = noting()
  const { over, make } = held()
  const walked = walk(gate, ['one', 'two'], LIST, make)
  over['320'].fail('Timeout 30000ms exceeded.')
  let ended = false
  const seen = walked.then(
    () => 'passed',
    (error) => {
      ended = true
      return error.message
    },
  )
  await drained()
  expect(ended).toBe(false)
  over['360'].done()
  expect(await seen).toBe('320: Timeout 30000ms exceeded.')
  expect(gate.seen).toEqual(['begin 320', 'begin 360', 'end 320', 'end 360'])
})

// On Windows two browsers share the machine's clipboard: a turn copied in
// one lane would be pasted in the other, and into whatever the person at the
// machine is doing.
test('is one lane where none is asked for, and refuses what it cannot make', () => {
  expect(lanes({}, 'win32')).toBe(1)
  expect(lanes({ STUDIO_GATE_LANES: '2' }, 'linux')).toBe(2)
  expect(() => lanes({ STUDIO_GATE_LANES: '2' }, 'win32')).toThrow('one clipboard')
  for (const asked of ['0', '5', 'two', '']) expect(() => lanes({ STUDIO_GATE_LANES: asked }, 'linux')).toThrow('not a number of passes')
})
