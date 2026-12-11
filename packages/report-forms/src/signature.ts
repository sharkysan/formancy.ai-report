/**
 * A formancy signature read (0070): a drawn mark as the drawing of its own
 * strokes, a typed name as text, and a signature nobody gave as null.
 *
 * formancy stores points, never a picture (formancy.ai 0083): `{ drawn }`,
 * strokes of whole-number points in the version's `box` where it states
 * one, or `{ typed }`. The bridge holds an answer to what formancy's engine
 * holds it to -- one route, whole numbers, inside the box, edges included,
 * no more points than `maxPoints` -- and writes a mark as an SVG of one
 * stroked path, a subpath a stroke, which report-spec's `cleanSvg` cleans
 * into the one form the renderer draws (0030). What a mark costs to paint
 * is bounded there, once: `cleanSvg` refuses one past `MAX_SVG_SEGMENTS`,
 * which a stroked path weighs at twice its moves and lines.
 *
 * Unsigned is formancy's own rule, `@formancy/core`'s `answered.ts` at
 * v0.12.0, restated from a package this repository does not depend on and
 * held to formancy's cases by `signature.test.ts`: a mark whose strokes
 * hold no point, and a typed name `trim` leaves empty.
 */
import { MAX_STRING_LENGTH } from '@formancy/report-runtime'
import { cleanSvg, MAX_SVG_COORDINATE } from '@formancy/report-spec'
import type { FieldDef } from '@formancy/spec'

/**
 * A mark's stroke, as a share of the larger side of the box it was drawn
 * in. Chosen, not measured: a 600 by 200 box, formancy's controls' own
 * where a version states none, gives a stroke of 4, the width of a pen's
 * line drawn across a canvas that size.
 */
export const SIGNATURE_STROKE = 1 / 150

/** The thinnest a mark's stroke is, in the units of its points: chosen, so that a mark in a small box, or of one point, draws, and no side of its viewBox is under the 1 `cleanSvg` holds a side to. */
export const MIN_SIGNATURE_STROKE = 1

/**
 * How many times its shorter side a box's longer side may be. Chosen, so
 * that the generator's box for a mark of such proportions, as wide as a
 * portrait A4 page's printable width allows, is a line high at least:
 * 481.89 pt wide is 12.04 pt high, over the 11.72 pt a line of the
 * draft's body takes on the PDF (`generate-print.test.ts`).
 */
export const MAX_SIGNATURE_RATIO = 40

/** A point of a mark: two whole numbers, in the units of the version's box. */
export type Point = readonly [number, number]

/** A signature's answer held to its version: what it signed, or null where it signed nothing; or why it is no answer formancy's engine stores. */
export type SignatureRead =
  | { readonly ok: true; readonly signed: null | { readonly typed: string } | { readonly drawn: readonly (readonly Point[])[] } }
  | { readonly ok: false; readonly why: string }

/** The stroke a mark is drawn with in a box, or an extent, whose larger side is `side`. */
const strokeOf = (side: number): number => Math.max(side * SIGNATURE_STROKE, MIN_SIGNATURE_STROKE)

/**
 * Why the bridge draws no mark in `box`, or undefined where it draws one:
 * a side under 1, a side that, widened by its stroke, reaches past
 * `MAX_SVG_COORDINATE`, which `cleanSvg` refuses, or a longer side more
 * than `MAX_SIGNATURE_RATIO` times the shorter. No box is no refusal: the
 * strokes' own extent is the drawing's.
 */
export function boxRefusal(box: readonly [number, number] | undefined): string | undefined {
  if (box === undefined) return undefined
  const [width, height] = box
  const [shorter, longer] = [Math.min(width, height), Math.max(width, height)]
  if (shorter < 1) return 'a side under 1, the least a drawing’s side is'
  if (longer + strokeOf(longer) > MAX_SVG_COORDINATE) return `a side that, with its stroke, reaches past the ${MAX_SVG_COORDINATE} a drawing’s number may be`
  if (longer > shorter * MAX_SIGNATURE_RATIO) return `a side more than ${MAX_SIGNATURE_RATIO} times the other, which a report lays out no taller than a line`
  return undefined
}

const no = (why: string): SignatureRead => ({ ok: false, why })

/** `value`'s strokes, each a list of points of two whole numbers, held to `def`'s box and `maxPoints`; or why they are none. */
function strokesOf(value: unknown, def: FieldDef): { readonly strokes: readonly (readonly Point[])[] } | { readonly why: string } {
  if (!Array.isArray(value)) return { why: 'a drawn mark is a list of strokes, each a list of points, each two whole numbers' }
  const strokes: Point[][] = []
  let points = 0
  for (const stroke of value as unknown[]) {
    if (!Array.isArray(stroke)) return { why: 'a drawn mark is a list of strokes, each a list of points, each two whole numbers' }
    const drawn: Point[] = []
    for (const point of stroke as unknown[]) {
      if (!Array.isArray(point) || point.length !== 2 || !point.every((coordinate) => Number.isInteger(coordinate)))
        return { why: 'a point of a drawn mark is two whole numbers, as formancy’s engine stores one' }
      const [x, y] = point as [number, number]
      if (def.box !== undefined && (x < 0 || y < 0 || x > def.box[0] || y > def.box[1]))
        return { why: 'a drawn mark holds a point outside the box its version records points in' }
      drawn.push([x, y])
    }
    points += drawn.length
    if (def.maxPoints !== undefined && points > def.maxPoints) return { why: `a drawn mark of more points than the ${def.maxPoints} its version takes` }
    strokes.push(drawn)
  }
  return { strokes }
}

/**
 * `value`, a copied signature answer of `def`, held to what formancy's
 * engine stores: exactly one route, `drawn` or `typed`, and nothing else.
 */
export function readSignature(value: unknown, def: FieldDef): SignatureRead {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return no('a signature’s answer is a drawn mark or a typed name')
  const keys = Object.keys(value)
  const answer = value as { readonly drawn?: unknown; readonly typed?: unknown }
  if (keys.length !== 1 || !(keys[0] === 'drawn' || keys[0] === 'typed'))
    return no('a signature’s answer is a drawn mark or a typed name, one of the two and nothing else')
  if (keys[0] === 'typed') {
    if (typeof answer.typed !== 'string') return no('a typed signature is text')
    if (answer.typed.length > MAX_STRING_LENGTH)
      return no(`a typed signature of more than the ${MAX_STRING_LENGTH} characters a value may have, refused before it is read, never cut short`)
    return { ok: true, signed: answer.typed.trim() === '' ? null : { typed: answer.typed } }
  }
  const read = strokesOf(answer.drawn, def)
  if ('why' in read) return no(read.why)
  const strokes = read.strokes.filter((stroke) => stroke.length > 0)
  return { ok: true, signed: strokes.length === 0 ? null : { drawn: strokes } }
}

/** The least and the greatest of the strokes' coordinates, across and down, in one walk: a spread of every point would pass each as an argument. */
function extentOf(strokes: readonly (readonly Point[])[]): readonly [number, number, number, number] {
  let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const [x, y] of strokes.flat()) {
    ;[left, top, right, bottom] = [Math.min(left, x), Math.min(top, y), Math.max(right, x), Math.max(bottom, y)]
  }
  return [left, top, right, bottom]
}

/**
 * The drawing of `strokes`, signed in `box` or, where the version states
 * none, in their own extent: one path, a subpath a stroke and a stroke of
 * one point a line of no length, stroked black with round caps and joins,
 * in a viewBox widened by half the stroke on every side, cleaned by
 * `cleanSvg`; or why `cleanSvg` refuses it, in words that quote no point.
 */
export function markOf(
  strokes: readonly (readonly Point[])[],
  box: readonly [number, number] | undefined,
): { readonly bytes: Uint8Array } | { readonly why: string } {
  const [left, top, right, bottom] = box === undefined ? extentOf(strokes) : [0, 0, box[0], box[1]]
  const [width, height] = [right - left, bottom - top]
  const stroke = strokeOf(Math.max(width, height))
  // A stroke of one point is a line of no length to itself, which the round cap draws as a dot.
  const path = strokes
    .map((points) => (points.length === 1 ? [...points, ...points] : points).map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x} ${y}`).join(' '))
    .join(' ')
  const viewBox = [left - stroke / 2, top - stroke / 2, width + stroke, height + stroke].join(' ')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"><path d="${path}" fill="none" stroke="#000000" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  const cleaned = cleanSvg(new TextEncoder().encode(svg))
  if (cleaned.ok) return { bytes: cleaned.bytes }
  return {
    why:
      cleaned.code === 'too-large'
        ? 'a drawn mark costs more to paint than a drawing may: its strokes hold more points than report-spec’s cleanSvg draws'
        : 'a drawn mark report-spec’s cleanSvg draws no drawing of: its points lie past the coordinates a drawing may have',
  }
}
