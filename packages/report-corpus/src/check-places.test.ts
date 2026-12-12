import { describe, expect, test } from 'vitest'
import { placeProblems, placesDrawn, type ReportedPlace } from './check-places.js'
import type { ExpectedPlace } from './places.js'
import type { PdfPage, PdfPath, PdfTextItem, ReadPdf } from './read-pdf.js'

/**
 * A signing place proved on the PDF it produced (0003, 0071):
 * `placesDrawn` and `placeProblems` held to reads of places as the
 * renderer draws them, one right and the others each wrong in the one way
 * a check exists to see.
 *
 * The corpus cannot render a place: report-render-pdf's tests depend on
 * it, so it depends on no renderer. Each read here is built by hand in
 * the shapes `readPdf` gives, after the geometry the renderer draws: a
 * 9 pt line, then a box 180 by 36 points whose rule is stroked along its
 * foot from its left to its right, and its caption under the rule, on the
 * corpus's A4 page. report-render-pdf's `signing-places.test.ts` holds
 * the checks to the real renders of every place it reports.
 */

const LEFT = 40
const TOP = 61.921875
const FOOT = TOP + 36
const REGULAR = 'BZZZZZ+Roboto-Regular'

/** A run of 9 pt text whose top, as `readPdf` places it, is `top`. */
const run = (text: string, x: number, top: number, width = text.length * 5): PdfTextItem => ({
  text,
  x,
  top,
  bottom: top + 9,
  width,
  height: 9,
  angle: 0,
  font: REGULAR,
})

/** A rule stroked across the page from `left` to `right` at `y`, as pdfmake strokes a canvas line. */
const rule = (left: number, right: number, y: number): PdfPath => ({
  x: left,
  top: y,
  bottom: y,
  width: right - left,
  height: 0,
  paint: 'stroke',
  stroke: '#000000',
  subpaths: [
    [
      [left, y],
      [right, y],
    ],
  ],
  curves: [],
})

/** A rectangle filled in grey and stroked nowhere, as pdfmake fills a section's cell: from `left` to `right`, `top` to `bottom`. */
const filled = (left: number, top: number, right: number, bottom: number): PdfPath => ({
  x: left,
  top,
  bottom,
  width: right - left,
  height: bottom - top,
  paint: 'fill',
  fill: '#eeeeee',
  subpaths: [
    [
      [left, top],
      [right, top],
      [right, bottom],
      [left, bottom],
    ],
  ],
  curves: [],
})

/** A page of A4 with `items` and `paths` on it, and nothing else. */
const page = (number: number, items: readonly PdfTextItem[], paths: readonly PdfPath[], width = 595.28, height = 841.89): PdfPage => ({
  number,
  width,
  height,
  items,
  images: [],
  paths,
  clips: [],
})

const read = (...pages: readonly PdfPage[]): ReadPdf => ({ pages, fonts: [], attachments: [] })

/** The caption's line, its top under the rule's lower half and the gap the renderer leaves. */
const captionAt = (text: string, left: number, foot: number): PdfTextItem => run(text, left, foot + 0.25 + 3 + 1.15)

/** Page 1 as the renderer draws one place: a line above it, its rule and its caption. */
const ONE = page(1, [run('Signed in Zürich', LEFT, 52.5), captionAt('Tenant', LEFT, FOOT)], [rule(LEFT, LEFT + 180, FOOT)])

const PLACE: ExpectedPlace = { id: 'tenant-signs', signer: 'tenant', mark: 'signature', width: 180, height: 36, caption: 'Tenant' }
const REPORTED: ReportedPlace = {
  id: 'tenant-signs',
  signer: 'tenant',
  mark: 'signature',
  page: 1,
  pageWidth: 595.28,
  pageHeight: 841.89,
  box: { left: LEFT, top: TOP, width: 180, height: 36 },
}

describe('a place reported where the PDF draws it', () => {
  // The read each other case spoils in one way: were the checks to fault it, every render would fail them.
  test('passes both checks', () => {
    expect(placesDrawn(read(ONE), [PLACE])).toEqual([])
    expect(placeProblems(read(ONE), [REPORTED], [PLACE])).toEqual([])
  })

  // A place reported a point off where its rule is drawn would put a signer's tab beside the line: the check holds the box's foot,
  // its left and its right to the rule within 0.01 pt, and a box moved by one point in any direction is no place it drew.
  test.each([
    ['down', { top: TOP + 1 }],
    ['up', { top: TOP - 1 }],
    ['right', { left: LEFT + 1 }],
    ['wider', { width: 181 }],
  ])('a box moved %s by one point is refused', (_way, moved) => {
    const problems = placeProblems(read(ONE), [{ ...REPORTED, box: { ...REPORTED.box, ...moved } }], [PLACE])
    expect(problems.some((problem) => /strokes no rule from/.test(problem))).toBe(true)
  })

  // A report a hundredth of a point off is the same place: PDFKit writes six decimals and PDF.js reads them back.
  test('a box within 0.01 pt of its rule is its place', () => {
    expect(placeProblems(read(ONE), [{ ...REPORTED, box: { ...REPORTED.box, top: TOP + 0.009, left: LEFT - 0.009 } }], [PLACE])).toEqual([])
  })

  // A rule drawn where the report says, with other words under it, is another rule of that length: its caption is what tells it apart.
  test('a rule with other words under it is not the place', () => {
    const other = page(1, [captionAt('Landlord', LEFT, FOOT)], [rule(LEFT, LEFT + 180, FOOT)])
    expect(placeProblems(read(other), [REPORTED], [PLACE])).toEqual([
      "the signing place tenant-signs: the first line under its rule on page 1 is not its caption 'Tenant'",
    ])
    expect(placesDrawn(read(other), [PLACE])).toEqual(["1 signing place 180 pt wide captioned 'Tenant': 0 rules of that length with that caption under it"])
  })

  // The caption is the first line under the rule between its ends: words under it farther along the page, outside the box, are not.
  test('a caption beside the box is not under it', () => {
    const beside = page(1, [captionAt('Tenant', LEFT + 200, FOOT)], [rule(LEFT, LEFT + 180, FOOT)])
    expect(placeProblems(read(beside), [REPORTED], [PLACE])).toHaveLength(1)
  })

  // A caption that wraps prints its first words under the rule: the check reads the first line, and it opens the caption.
  test('a wrapped caption is found by its first line', () => {
    const wrapped = page(1, [captionAt('Signed for', LEFT, FOOT), run('the tenant', LEFT, FOOT + 15.9)], [rule(LEFT, LEFT + 180, FOOT)])
    const place = { ...PLACE, caption: 'Signed for the tenant' }
    expect(placeProblems(read(wrapped), [REPORTED], [place])).toEqual([])
    expect(placesDrawn(read(wrapped), [place])).toEqual([])
  })

  // An engine may draw a line one run a word, in any order on the page: the caption is read along its baseline from left to right.
  test('a caption drawn one run a word, the right one first, is read left to right', () => {
    const words = page(1, [captionAt('the tenant', LEFT + 50, FOOT), captionAt('Signed for', LEFT, FOOT)], [rule(LEFT, LEFT + 180, FOOT)])
    expect(placesDrawn(read(words), [{ ...PLACE, caption: 'Signed for the tenant' }])).toEqual([])
  })

  // The box is room a signer writes in: anything the page draws inside it would print under the signature.
  test('text in the room is refused by both checks', () => {
    const crowded = page(1, [...ONE.items, run('Over', LEFT + 10, TOP + 10)], ONE.paths)
    expect(placesDrawn(read(crowded), [PLACE])).toEqual(["the room of the signing place tenant-signs on page 1 holds the text 'Over'"])
    expect(placeProblems(read(crowded), [REPORTED], [PLACE])).toEqual(["the room of the signing place tenant-signs on page 1 holds the text 'Over'"])
  })

  // An image or a drawing in the room is as much in a signer's way as text: a logo or a rule across the box would print under the mark.
  test('an image or a path in the room is refused', () => {
    const pictured = { ...ONE, images: [{ x: LEFT + 20, top: TOP + 5, bottom: TOP + 25, width: 40, height: 20 }] }
    expect(placesDrawn(read(pictured), [PLACE])).toEqual(['the room of the signing place tenant-signs on page 1 holds an image at 60, 66.92'])
    const crossed = page(1, ONE.items, [...ONE.paths, rule(LEFT + 10, LEFT + 100, TOP + 18)])
    expect(placeProblems(read(crossed), [REPORTED], [PLACE])).toEqual(['the room of the signing place tenant-signs on page 1 holds a path at 50, 79.92'])
  })

  // A section's fill under a place is the ground it is signed on, not something in its way: pdfmake fills a section's cell before it
  // draws what the section holds, so a fill that covers the whole room, painted before the rule, is admitted. A fill that covers part
  // of the room is a shape drawn in it, a path stroked over the whole room is lines the check does not trace, and anything painted
  // after the rule over the room, a fill among it, is drawn over the place: each still refused.
  test('a fill under the whole room, painted before the rule, is the ground it is signed on', () => {
    const band = filled(LEFT - 6, TOP - 20, LEFT + 300, FOOT + 30)
    const grounded = page(1, ONE.items, [band, ...ONE.paths])
    expect(placesDrawn(read(grounded), [PLACE])).toEqual([])
    expect(placeProblems(read(grounded), [REPORTED], [PLACE])).toEqual([])
    const part = page(1, ONE.items, [filled(LEFT + 20, TOP - 20, LEFT + 300, FOOT + 30), ...ONE.paths])
    expect(placesDrawn(read(part), [PLACE])).toEqual(['the room of the signing place tenant-signs on page 1 holds a path at 60, 41.92'])
    const stroked = page(1, ONE.items, [{ ...band, paint: 'fillStroke', stroke: '#000000' }, ...ONE.paths])
    expect(placesDrawn(read(stroked), [PLACE])).toEqual(['the room of the signing place tenant-signs on page 1 holds a path at 34, 41.92'])
    const over = page(1, ONE.items, [...ONE.paths, band])
    expect(placeProblems(read(over), [REPORTED], [PLACE])).toEqual(['the room of the signing place tenant-signs on page 1 holds a path at 34, 41.92'])
  })

  // The line above the box ends where the box begins, a table's rule across the page may run along its top, and the rule's own half
  // stands inside it: none is drawn in its room.
  test('what touches the box at its edges is not in its room', () => {
    const touching = page(1, [run('Above', LEFT, TOP - 9)], [rule(LEFT, 555.28, TOP), ...ONE.paths])
    expect(placesDrawn(read({ ...touching, items: [...touching.items, ...ONE.items] }), [PLACE])).toEqual([])
  })

  // A page of another size than the report says: a writer that places a tab as a share of its page would place it on the wrong page.
  test('a page of another size than reported', () => {
    expect(placeProblems(read(ONE), [{ ...REPORTED, pageWidth: 841.89, pageHeight: 595.28 }], [PLACE])).toEqual([
      'the signing place tenant-signs is reported on a page 841.89 × 595.28 pt, and page 1 is 595.28 × 841.89 pt',
    ])
  })

  // A page the PDF does not have names no place at all.
  test('a page the PDF does not have', () => {
    expect(placeProblems(read(ONE), [{ ...REPORTED, page: 2 }], [PLACE])).toEqual([
      'the signing place tenant-signs is reported on page 2, and the PDF has 1 page',
    ])
  })

  // The signer, the mark and the box are the document's: a report that names another would send another person's tab.
  test('a signer, a mark or a box other than the document’s', () => {
    expect(placeProblems(read(ONE), [{ ...REPORTED, signer: 'landlord', mark: 'date' }], [PLACE])).toEqual([
      "the signing place tenant-signs is reported for 'landlord', and the document names 'tenant'",
      'the signing place tenant-signs is reported as a date, and the document asks for a signature',
    ])
  })
})

describe('the places reported, counted from the document', () => {
  const second: ExpectedPlace = { id: 'landlord-signs', signer: 'landlord', mark: 'signature', width: 180, height: 36, caption: 'Landlord' }
  const LANDLORD = 300
  const TWO = page(
    1,
    [captionAt('Tenant', LEFT, FOOT), captionAt('Landlord', LANDLORD, FOOT)],
    [rule(LEFT, LEFT + 180, FOOT), rule(LANDLORD, LANDLORD + 180, FOOT)],
  )
  const landlord: ReportedPlace = { ...REPORTED, id: 'landlord-signs', signer: 'landlord', box: { ...REPORTED.box, left: LANDLORD } }

  // Every place that names a signer is reported once: one left out would leave a signer nowhere to sign, and one twice would ask twice.
  test('one left out, and one reported twice', () => {
    expect(placeProblems(read(TWO), [REPORTED], [PLACE, second])).toEqual(['the signing place landlord-signs is reported 0 times'])
    expect(placeProblems(read(TWO), [REPORTED, REPORTED, landlord], [PLACE, second])).toContain('the signing place tenant-signs is reported 2 times')
  })

  // A place the document does not hold, or one a preview's, which names no signer, is never reported.
  test('a place the document does not hold, or a preview’s', () => {
    const preview: ExpectedPlace = { id: 'tenant-signs', mark: 'signature', width: 180, height: 36, caption: 'Tenant' }
    expect(placeProblems(read(ONE), [REPORTED], [preview])).toEqual([
      'the signing place tenant-signs is reported, and the document holds no such place that names a signer',
    ])
    expect(placeProblems(read(ONE), [], [preview])).toEqual([])
    // Its rule and caption are drawn all the same, and found by them.
    expect(placesDrawn(read(ONE), [preview])).toEqual([])
  })

  // Places come by page, then top, then left: a writer reading them in order would place the landlord's tab first.
  test('in order of page, then top, then left', () => {
    expect(placeProblems(read(TWO), [REPORTED, landlord], [PLACE, second])).toEqual([])
    expect(placeProblems(read(TWO), [landlord, REPORTED], [PLACE, second])).toEqual([
      'the signing place tenant-signs is reported after landlord-signs, which stands below it or to its right',
    ])
  })

  // Two places alike -- the same width, the same caption -- are found as two rules: one drawn would leave a signer one place short.
  test('two places alike are two rules', () => {
    const alike = { ...second, caption: 'Tenant' }
    const both = page(1, [captionAt('Tenant', LEFT, FOOT), captionAt('Tenant', LANDLORD, FOOT)], TWO.paths)
    expect(placesDrawn(read(both), [PLACE, alike])).toEqual([])
    expect(placesDrawn(read(ONE), [PLACE, alike])).toEqual([
      "2 signing places 180 pt wide captioned 'Tenant': 1 rule of that length with that caption under it",
    ])
  })
})
