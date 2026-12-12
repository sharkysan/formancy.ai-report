import { MAX_STRING_LENGTH } from '@formancy/report-runtime'
import { checkSvg, cleanSvg, MAX_SVG_COORDINATE, MAX_SVG_SEGMENTS } from '@formancy/report-spec'
import { schemaHash } from '@formancy/spec'
import { describe, expect, test } from 'vitest'
import type { SubmissionRead } from './read.js'
import { MAX_SIGNATURE_RATIO, MIN_SIGNATURE_STROKE, SIGNATURE_STROKE } from './signature.js'
import { answers, field, formOf, headerOf, read, refusals, reportOf } from './test-support.js'

/**
 * A drawn signature as the drawing of its own strokes (0070): formancy
 * stores points, never a picture, so the bridge writes the mark as an SVG
 * of one stroked path, cleaned by report-spec's `cleanSvg` into the one
 * form the renderer draws (0030), and pins it by its digest. A typed name
 * is text, and a signature nobody gave is null in both.
 */

/** A signature field in a box of 300 by 100, read as its mark and as its typed name. */
const BOXED = formOf([{ key: 'signed', type: 'signature', box: [300, 100] }])
const REPORT = reportOf({ header: answers(field('mark', 'image', 'signed', { member: 'drawn' }), field('name', 'string', 'signed', { member: 'typed' })) })

/** The drawing a read printed for its field `id`, as the text it is, asked of the read's own lookup by the value it handed over. */
function drawingOf(outcome: SubmissionRead, id = 'mark'): string {
  const value = headerOf(outcome)[id] as { readonly asset: string; readonly digest: string }
  if (!outcome.ok) throw new Error('refused')
  const answered = outcome.images(value)
  if (answered === undefined) throw new Error(`the read's lookup has no image for ${JSON.stringify(value)}`)
  expect(answered.mediaType).toBe('image/svg+xml')
  return new TextDecoder().decode(answered.bytes)
}

/** The drawing of `strokes`, signed in `form`. */
const drawn = (strokes: unknown, form: unknown = BOXED): string => drawingOf(read(REPORT, form, { signed: { drawn: strokes } }))

/** A drawing's viewBox and stroke width, as numbers. */
function frame(svg: string): { readonly x: number; readonly y: number; readonly width: number; readonly height: number; readonly stroke: number } {
  const [x, y, width, height] = (/viewBox="([^"]+)"/.exec(svg)?.[1] ?? '').split(' ').map(Number) as [number, number, number, number]
  return { x, y, width, height, stroke: Number(/stroke-width="([^"]+)"/.exec(svg)?.[1]) }
}

const unboxed = formOf([{ key: 'signed', type: 'signature' }])

describe('a drawn mark', () => {
  // A mark the renderer would refuse at print refuses the whole report
  // there, long after the read said it was ready; one written in any form
  // but cleanSvg's is refused by checkSvg. The mark is exactly what
  // cleanSvg writes of it, and checkSvg accepts it.
  test('is the drawing cleanSvg writes of it, which checkSvg accepts', () => {
    const svg = new TextEncoder().encode(
      drawn([
        [[10, 10]],
        [
          [20, 20],
          [30, 40],
          [50, 60],
        ],
      ]),
    )
    expect(checkSvg(svg).ok).toBe(true)
    const cleaned = cleanSvg(svg)
    expect(cleaned.ok && [...cleaned.bytes]).toEqual([...svg])
  })

  // The mark is its strokes and nothing else: one path, painted with a
  // stroke and never filled, which would close each stroke into a shape;
  // a subpath for each stroke, so two strokes are not joined by a line
  // nobody drew; and a stroke of one point a line of no length, which the
  // round cap draws as the dot it was.
  test('is one path, stroked and not filled, a subpath for each stroke, and a point a line of no length', () => {
    expect(
      drawn([
        [[10, 10]],
        [
          [20, 20],
          [30, 40],
          [50, 60],
        ],
      ]),
    ).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 302 102"><path d="M10 10 L10 10 M20 20 L30 40 L50 60" fill="none" stroke="#000000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    )
  })

  // The mark stands where it was drawn: in the version's box, widened by
  // half the stroke on every side so that a point on its edge keeps its
  // whole stroke, which the box's own edge would clip unsaid. With no box,
  // the strokes' own extent, widened alike.
  test('stands in the version’s box, or the strokes’ extent, widened by half the stroke on every side', () => {
    expect(frame(drawn([[[0, 0]]]))).toEqual({ x: -1, y: -1, width: 302, height: 102, stroke: 2 })
    expect(
      frame(
        drawn(
          [
            [
              [40, 30],
              [340, 130],
            ],
          ],
          unboxed,
        ),
      ),
    ).toEqual({ x: 39, y: 29, width: 302, height: 102, stroke: 2 })
    // Every point of a mark on the box's corners keeps its whole stroke inside the viewBox.
    const corners = [
      [
        [0, 0],
        [300, 0],
        [300, 100],
        [0, 100],
      ],
    ] as const
    const { x, y, width, height, stroke } = frame(drawn(corners))
    for (const [px, py] of corners[0]) {
      expect(px - stroke / 2).toBeGreaterThanOrEqual(x)
      expect(py - stroke / 2).toBeGreaterThanOrEqual(y)
      expect(px + stroke / 2).toBeLessThanOrEqual(x + width)
      expect(py + stroke / 2).toBeLessThanOrEqual(y + height)
    }
  })

  // One width of stroke for every mark of a box, chosen against its larger
  // side, so a mark prints alike however large the space it was drawn in;
  // and never under one unit of the points' space, or a mark in a small
  // box, or of one point, would draw nothing.
  test(`is stroked at ${SIGNATURE_STROKE} of the larger side, never under ${MIN_SIGNATURE_STROKE}`, () => {
    expect(SIGNATURE_STROKE).toBe(1 / 150)
    expect(MIN_SIGNATURE_STROKE).toBe(1)
    expect(frame(drawn([[[1, 1]]], formOf([{ key: 'signed', type: 'signature', box: [600, 200] }]))).stroke).toBe(4)
    expect(frame(drawn([[[1, 1]]], formOf([{ key: 'signed', type: 'signature', box: [200, 600] }]))).stroke).toBe(4)
    expect(frame(drawn([[[1, 1]]], formOf([{ key: 'signed', type: 'signature', box: [60, 20] }]))).stroke).toBe(1)
  })

  // With no box, a mark of one point and one of one straight stroke have
  // an extent of no width or no height, which cleanSvg refuses as a
  // viewBox: the stroke's own width gives every side one unit at least,
  // so each draws, the point as a dot and the stroke as a line.
  test('draws a mark of one point, and of one straight stroke, where the version states no box', () => {
    expect(drawn([[[5, 7]]], unboxed)).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="4.5 6.5 1 1"><path d="M5 7 L5 7" fill="none" stroke="#000000" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    )
    expect(
      frame(
        drawn(
          [
            [
              [0, 50],
              [600, 50],
            ],
          ],
          unboxed,
        ),
      ),
    ).toEqual({ x: -2, y: 48, width: 604, height: 4, stroke: 4 })
    expect(
      frame(
        drawn(
          [
            [
              [0, 0],
              [0, 100],
            ],
          ],
          unboxed,
        ),
      ),
    ).toEqual({ x: -0.5, y: -0.5, width: 1, height: 101, stroke: 1 })
  })

  // What a mark costs to paint is bounded once, by cleanSvg: a stroked
  // path weighs twice its moves and lines, so 5,000 points where no stroke
  // is of one point is the most it admits, derived here from report-spec's
  // MAX_SVG_SEGMENTS and not a second bound of the bridge's. One more
  // point is refused as the answer it is, never cut short.
  test('reads a mark of 5,000 points, the most cleanSvg admits, and refuses one of 5,001', () => {
    const most = MAX_SVG_SEGMENTS / 2
    expect(most).toBe(5000)
    const strokes = (points: number): number[][][] =>
      Array.from({ length: points / 2 }, (_, index) => [
        [index % 300, 10],
        [index % 300, 90],
      ])
    expect(frame(drawn(strokes(most))).stroke).toBe(2)
    const past = [
      ...strokes(most - 2),
      [
        [1, 1],
        [2, 2],
        [3, 3],
      ],
    ]
    expect(refusals(read(REPORT, BOXED, { signed: { drawn: past } }))).toEqual(['invalid-answer /submission/data/signed'])
  })

  // What formancy's engine refuses of a mark is refused here too, at the
  // field's path, and no message quotes a point, which is the person's:
  // more points than the version takes, a point outside its box, a
  // coordinate that is no whole number, an answer of both routes or of
  // neither, and anything but strokes of points.
  test('refuses what formancy refuses of a mark, at the field’s path, quoting no point', () => {
    const bounded = formOf([{ key: 'signed', type: 'signature', box: [300, 100], maxPoints: 3 }])
    const cases: [string, unknown, unknown][] = [
      [
        'more points than maxPoints',
        bounded,
        {
          drawn: [
            [
              [1, 1],
              [2, 2],
            ],
            [
              [3, 3],
              [4, 4],
            ],
          ],
        },
      ],
      ['a point past the box', BOXED, { drawn: [[[301, 99]]] }],
      ['a point before the box', BOXED, { drawn: [[[-1, 99]]] }],
      ['a fraction', BOXED, { drawn: [[[12.5, 7]]] }],
      ['both routes', BOXED, { drawn: [[[1, 1]]], typed: 'Anna Schär' }],
      ['neither route', BOXED, {}],
      ['another key', BOXED, { drawn: [[[1, 1]]], colour: 'blue' }],
      ['a point of three numbers', BOXED, { drawn: [[[1, 1, 1]]] }],
      ['a point that is no list', BOXED, { drawn: [[{ x: 1, y: 1 }]] }],
      ['a stroke of numbers', BOXED, { drawn: [[1, 1]] }],
      ['a stroke that is no list', BOXED, { drawn: [7] }],
      ['strokes that are no list', BOXED, { drawn: { 0: [[1, 1]] } }],
      ['a typed name that is no text', BOXED, { typed: 7 }],
      ['a list', BOXED, [[[1, 1]]]],
      ['text', BOXED, 'Anna Schär'],
    ]
    for (const [what, form, answer] of cases) {
      const outcome = read(REPORT, form, { signed: answer })
      expect(refusals(outcome), what).toEqual(['invalid-answer /submission/data/signed'])
      if (!outcome.ok) for (const error of outcome.errors) expect(error.message, what).not.toMatch(/301|12\.5|Anna|99/)
    }
    // Where the version states no box, a point is bounded by nothing
    // formancy holds; one past the coordinates a drawing may have is
    // refused, said so, never drawn elsewhere.
    const far = read(REPORT, unboxed, {
      signed: {
        drawn: [
          [
            [0, 0],
            [MAX_SVG_COORDINATE + 1, 0],
          ],
        ],
      },
    })
    expect(refusals(far)).toEqual(['invalid-answer /submission/data/signed'])
    expect(far.ok || far.errors[0]?.message).toContain('past the coordinates a drawing may have')
    // A typed name longer than a value may be is refused before it is
    // read, as every string answer is, never trimmed or cut short; the
    // longest one a value may hold is read whole.
    const long = read(REPORT, BOXED, { signed: { typed: 'Anna'.padEnd(MAX_STRING_LENGTH + 1, 'a') } })
    expect(refusals(long)).toEqual(['invalid-answer /submission/data/signed'])
    expect(long.ok || long.errors[0]?.message).toContain('refused before it is read')
    const longest = 'Anna'.padEnd(MAX_STRING_LENGTH, 'a')
    expect(headerOf(read(REPORT, BOXED, { signed: { typed: longest } }))).toEqual({ mark: null, name: longest })
    // A point on the box's edge is inside it, as formancy's engine holds it.
    expect(drawn([[[300, 100]]])).toContain('M300 100 L300 100')
    // The bound is the version's: the same three points read where it takes them.
    expect(
      drawn(
        [
          [
            [1, 1],
            [2, 2],
            [3, 3],
          ],
        ],
        bounded,
      ),
    ).toContain('M1 1 L2 2 L3 3')
  })

  // A signature nobody gave prints as nothing, never as an empty drawing,
  // which cleanSvg refuses, nor as a name of blanks: formancy's own rule
  // for an unanswered signature, `@formancy/core`'s answered.ts at
  // v0.12.0, held here by its cases -- no stroke, strokes of no point, a
  // typed name trim leaves empty -- each null in both members. A stroke of
  // no point inside a mark is skipped.
  test('reads formancy’s unanswered signatures as null in both members, and skips a stroke of no point', () => {
    for (const answer of [{ drawn: [] }, { drawn: [[], []] }, { typed: '' }, { typed: ' \t\n' }, null])
      expect(headerOf(read(REPORT, BOXED, { signed: answer })), JSON.stringify(answer)).toEqual({ mark: null, name: null })
    expect(
      drawn([
        [],
        [
          [1, 1],
          [2, 2],
        ],
        [],
      ]),
    ).toContain('d="M1 1 L2 2"')
  })

  // Each route prints where it signed and nowhere else: a typed name is
  // its string, read as stored, with no mark; a mark is its drawing, with
  // no name.
  test('reads a typed name as its string with no mark, and a mark with no name', () => {
    expect(headerOf(read(REPORT, BOXED, { signed: { typed: ' Anna Schär ' } }))).toEqual({ mark: null, name: ' Anna Schär ' })
    const outcome = read(REPORT, BOXED, { signed: { drawn: [[[1, 1]]] } })
    expect(headerOf(outcome).name).toBeNull()
    expect(headerOf(outcome).mark).toEqual({ asset: 'form-image-1', digest: expect.stringMatching(/^sha256:[0-9a-f]{64}$/) })
  })
})

describe('the box', () => {
  /**
   * What one report of both members reads of a version of `box`: of a
   * submission signed by typing, and the codes it refuses one signed by
   * drawing with, none where it draws the mark.
   */
  function boxed(box: readonly [number, number]): { readonly typed: unknown; readonly drawn: string[] } {
    const form = formOf([{ key: 'signed', type: 'signature', box }])
    const typed = headerOf(read(REPORT, form, { signed: { typed: 'Anna Schär' } }))
    const outcome = read(REPORT, form, { signed: { drawn: [[[0, 0]]] } })
    if (!outcome.ok) for (const error of outcome.errors) expect(error.message).toContain(schemaHash(form))
    return { typed, drawn: outcome.ok ? [] : refusals(outcome) }
  }

  // A box no mark can be drawn in leaves the mark unread for the version:
  // a side under one unit, a box that, widened by its stroke, reaches past
  // MAX_SVG_COORDINATE, which cleanSvg refuses, and one whose longer side
  // is more than MAX_SIGNATURE_RATIO times its shorter, which the
  // generator could not lay out at a line's height. Each is held at its
  // bound and one past it. A submission signed by drawing is refused,
  // since printing its mark as nothing would read as unsigned; one signed
  // by typing reads, in the same report, its name beside a null mark,
  // where refusing the field would refuse every submission of the version.
  test('refuses a mark drawn in a box no mark is drawn in, at each bound and one past it, and reads a typed name beside it', () => {
    const typed = { mark: null, name: 'Anna Schär' }
    const refused = { typed, drawn: ['unsupported-field /submission/data/signed'] }
    const both = { typed, drawn: [] }
    expect(boxed([1, 1])).toEqual(both)
    expect(boxed([0.999, 1])).toEqual(refused)
    expect(boxed([1, 0.999])).toEqual(refused)
    // The widest box whose viewBox, its side and its stroke, stays within MAX_SVG_COORDINATE.
    const widest = Math.floor(MAX_SVG_COORDINATE / (1 + SIGNATURE_STROKE))
    expect(widest).toBe(993_377)
    expect(boxed([widest, 30_000])).toEqual(both)
    expect(boxed([widest + 1, 30_000])).toEqual(refused)
    expect(boxed([30_000, widest + 1])).toEqual(refused)
    expect(MAX_SIGNATURE_RATIO).toBe(40)
    expect(boxed([400, 10])).toEqual(both)
    expect(boxed([401, 10])).toEqual(refused)
    expect(boxed([10, 400])).toEqual(both)
    expect(boxed([10, 401])).toEqual(refused)
    // Unsigned reads as null in both, whatever the box.
    expect(headerOf(read(REPORT, formOf([{ key: 'signed', type: 'signature', box: [401, 10] }]), { signed: null }))).toEqual({ mark: null, name: null })
  })

  // The widest box's mark is drawn whole: its viewBox within the bound
  // cleanSvg holds every number to, and its strokes on its corners read.
  test('draws a mark in the widest box', () => {
    const widest = Math.floor(MAX_SVG_COORDINATE / (1 + SIGNATURE_STROKE))
    const form = formOf([{ key: 'signed', type: 'signature', box: [widest, 30_000] }])
    const { x, width } = frame(
      drawn(
        [
          [
            [0, 0],
            [widest, 30_000],
          ],
        ],
        form,
      ),
    )
    expect(width).toBeLessThanOrEqual(MAX_SVG_COORDINATE)
    expect(x + width).toBeLessThanOrEqual(MAX_SVG_COORDINATE)
  })
})
