/**
 * How the room of a row is divided once one more stands in it (0138). What
 * stands beside each other keeps its words whole and, as long as there is
 * room anywhere in the row, on their lines: room is taken from the one at
 * the left first, so that what stands further right stays where it is, and
 * then from where most is free.
 */
import { mmToPt, ptToMm, roundPt } from '@formancy/report-spec'
import type { Alignment, Component, ReportDefinition } from '@formancy/report-spec'
import { lineAbout, wordAbout } from './geometry.js'

/** The least a column somebody draws is wide, in points: a word of a letter's size. */
export const NARROWEST = mmToPt(10)

/** How wide something is on one line, and how wide its widest word is, in points. */
export interface PrintedWidth {
  readonly line: number
  readonly word?: number | undefined
}

/** What is known of the parts as they are printed: how wide each text is, by its component's id, and where in its column the one that is put there is to stand. */
export interface Printed {
  readonly widths?: Readonly<Record<string, PrintedWidth>> | undefined
  readonly align?: Alignment | undefined
}

/** What a column needs, in points: for everything in it to stand on one line, and at the least, for no word of it to be broken. */
export interface Need {
  readonly line: number
  readonly word: number
  /** Whether it is as wide as it is, a picture, and wants no more. */
  readonly fixed: boolean
}

/** The least that is room beside a picture, in points: a column of none is printed by neither writer. */
const LEFT_FREE = mmToPt(1)
const leftFree = (components: readonly Component[]): number => (components.length === 0 ? LEFT_FREE : 0)

/** How wide `component` is whatever it stands in, in points: a picture's own width; 0 for what goes with its column. */
export function ownWidth(component: Component): number {
  switch (component.kind) {
    case 'image':
    case 'chart':
    case 'rectangle':
    case 'signingPlace':
      return component.width
    case 'qrCode':
    case 'epcQrCode':
      return component.size
    case 'section':
      return component.components.reduce((most, each) => Math.max(most, ownWidth(each)), 0) + framed(component)
    case 'keepTogether':
      return component.components.reduce((most, each) => Math.max(most, ownWidth(each)), 0)
    case 'columns':
      return component.columns.reduce(
        (sum, { width, components }) => sum + Math.max(width === 'fill' ? leftFree(components) : width, ...components.map(ownWidth)),
        (component.gap ?? 0) * (component.columns.length - 1),
      )
    default:
      return 0
  }
}

/** What a section's frame takes of its width, in points. */
const framed = ({ padding, border }: Extract<Component, { kind: 'section' }>): number => 2 * ((padding ?? 0) + (border?.thickness ?? 0))

/** The least a column holding `components` is wide: none for one left empty. */
export const leastOf = (components: readonly Component[]): number => (components.length === 0 ? 0 : Math.max(NARROWEST, ...components.map(ownWidth)))

/** What a column holding `components` needs: a text as it is `printed`, or about, by the number of its characters. */
export function needOf(report: ReportDefinition, components: readonly Component[], printed: Printed): Need {
  const need = (component: Component): Wide => {
    switch (component.kind) {
      case 'text': {
        const size = report.styles.find(({ id }) => id === component.style)?.size
        const known = printed.widths?.[component.id]
        const line = known?.line ?? lineAbout(component, size)
        return { line: whole(line), word: whole(Math.min(line, known?.word ?? wordAbout(component, size))) }
      }
      case 'section': {
        const { line, word } = most(component.components.map(need))
        return { line: line + framed(component), word: word + framed(component) }
      }
      case 'keepTogether':
        return most(component.components.map(need))
      case 'columns': {
        const between = (component.gap ?? 0) * (component.columns.length - 1)
        const each = component.columns.map((slot) => {
          const own = slot.components.length === 0 ? { line: LEFT_FREE, word: LEFT_FREE } : most(slot.components.map(need))
          return slot.width === 'fill' ? own : { line: Math.max(slot.width, own.word), word: Math.max(slot.width, own.word) }
        })
        return { line: sumOf(each.map(({ line }) => line)) + between, word: sumOf(each.map(({ word }) => word)) + between }
      }
      default:
        return { line: ownWidth(component), word: ownWidth(component) }
    }
  }
  if (components.length === 0) return { line: 0, word: 0, fixed: true }
  const { line, word } = most(components.map(need))
  const least = Math.max(NARROWEST, word)
  return {
    line: Math.max(least, line),
    word: least,
    fixed: components.every((component) => component.kind !== 'section' && component.kind !== 'columns' && ownWidth(component) > 0),
  }
}

type Wide = Omit<Need, 'fixed'>
const sumOf = (widths: readonly number[]): number => widths.reduce((sum, width) => sum + width, 0)
const most = (needs: readonly Wide[]): Wide => ({
  line: Math.max(0, ...needs.map(({ line }) => line)),
  word: Math.max(0, ...needs.map(({ word }) => word)),
})
/** `points` as the next whole millimetre, which a person reads. */
const whole = (points: number): number => mmToPt(Math.ceil(ptToMm(points) - 0.01))

/** Where one more stands among the columns of a row: before the one at `at`, which takes its room from the one at `from`; close to the one after it, or where its half of that room begins. */
export interface Place {
  readonly at: number
  readonly from: number
  readonly close: boolean
}

/**
 * How wide the columns `laid` wide are, in points, once one more stands
 * among them, with `gap` before or after it: `needs` has what each needs,
 * the new one's among them. Null where a word would have to be broken.
 */
export function divided(laid: readonly number[], needs: readonly Need[], { at, from, close }: Place, gap: number): readonly number[] | null {
  const room = sumOf(laid) - gap
  if (sumOf(needs.map(({ word }) => word)) > room + 0.01) return null
  const before = at <= from
  const old = needs.filter((_, index) => index !== at)
  const [giver, fresh] = [old[from] as Need, needs[at] as Need]
  const [left, right] = before ? [fresh, giver] : [giver, fresh]
  const both = (laid[from] ?? 0) - gap
  const wanted = left.line + right.line
  /** Its own two at `from`, and the others as they are. */
  const put = (widths: readonly number[], first: number, second: number): readonly number[] => [
    ...widths.slice(0, from),
    first,
    second,
    ...widths.slice(from + 1),
  ]

  if (wanted <= both + 0.01) {
    const half = close ? both - right.line : left.fixed ? left.line : Math.min(Math.max(both / 2, left.line), both - right.line)
    const first = Math.max(left.line, floored(half))
    return put(laid, first, both - first)
  }
  const free = laid.map((width, index) => (index === from ? 0 : Math.max(0, width - (old[index]?.line ?? 0))))
  if (sumOf(free) + 0.01 >= wanted - both) {
    const given = [...laid]
    for (let missing = wanted - both; missing > 0.01;) {
      const index = free.indexOf(Math.max(...free))
      const some = Math.min(missing, free[index] ?? 0)
      if (some <= 0) break
      given[index] = (given[index] ?? 0) - some
      free[index] = 0
      missing -= some
    }
    return put(given, left.line, right.line)
  }
  return levelled(needs, room)
}

/** `needs` in `room` that is too little for all of them on one line: the narrow ones have theirs, and the long ones break in what is left, as wide as each other. */
function levelled(needs: readonly Need[], room: number): readonly number[] {
  let [low, high] = [0, room]
  const at = (level: number): readonly number[] => needs.map(({ line, word }) => Math.min(line, Math.max(word, level)))
  for (let step = 0; step < 40; step += 1) {
    const middle = (low + high) / 2
    if (sumOf(at(middle)) > room) high = middle
    else low = middle
  }
  return at(low).map((width, index) => (width >= (needs[index]?.line ?? 0) - 0.01 ? width : Math.max(needs[index]?.word ?? 0, floored(width))))
}

/** `points` as the whole millimetre under it. */
const floored = (points: number): number => roundPt(mmToPt(Math.floor(ptToMm(points) + 0.01)))
