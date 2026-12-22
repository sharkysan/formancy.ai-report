import { describe, expect, test } from 'vitest'
import { BOX_TOLERANCE, boxProblems, type ReportedBox } from './check-boxes.js'
import type { PdfPage, PdfTextItem, ReadPdf } from './read-pdf.js'

/**
 * Where each component landed, proved on the PDF it was read from (0003,
 * 0102): `boxProblems` held to reads built by hand in the shapes `readPdf`
 * gives, one right and the others each wrong in the one way the check
 * exists to see. The corpus renders nothing, as `check-places.test.ts`
 * says; report-render-pdf's `boxes-drawn.test.ts` holds the check to the
 * real render of every document the corpus holds.
 */

/** A run of 9 pt text whose top, as `readPdf` places it, is `top`. */
const run = (text: string, x: number, top: number, width = text.length * 5): PdfTextItem => ({
  text,
  x,
  top,
  bottom: top + 9,
  width,
  height: 9,
  angle: 0,
  font: 'BZZZZZ+Roboto-Regular',
})

const page = (number: number, items: readonly PdfTextItem[]): PdfPage => ({ number, width: 595.28, height: 841.89, items, images: [], paths: [], clips: [] })

const read = (...pages: readonly PdfPage[]): ReadPdf => ({ pages, fonts: [], attachments: [] })

/** A box on `page` from `left` and `top`, `width` by `height` points. */
const at = (page: number, left: number, top: number, width: number, height: number): ReportedBox => ({ page, box: { left, top, width, height } })

describe('every run a page prints is in a box on its page', () => {
  // The plain case: two lines, each in its own box, and a box around both.
  test('holds runs inside their boxes', () => {
    const pdf = read(page(1, [run('Title', 40, 50), run('Body', 40, 70)]), page(2, [run('Foot', 40, 800)]))
    expect(boxProblems(pdf, [at(1, 40, 48, 100, 12), at(1, 40, 68, 100, 12), at(1, 40, 48, 100, 32), at(2, 38, 798, 40, 12)])).toEqual([])
  })

  // A word printed where no box stands is one a click on the Preview
  // selects nothing for: a component whose words the renderer did not
  // mark, or a box read on another page than the one it printed on.
  test('finds a run in no box, and one whose box is on another page', () => {
    const pdf = read(page(1, [run('Title', 40, 50), run('Loose', 300, 400)]), page(2, [run('Moved', 40, 60)]))
    expect(boxProblems(pdf, [at(1, 40, 48, 100, 12), at(1, 40, 58, 100, 12)])).toEqual([
      'page 1 prints "Loose" at 312.50, 404.50, in no component\'s box',
      'page 2 prints "Moved" at 52.50, 64.50, in no component\'s box',
    ])
  })

  // Rounding past the tolerance is a box that misses: a run's middle one
  // point and a hundredth outside its box is outside it.
  test('takes a middle within the tolerance of a box, and not past it', () => {
    const middle = { x: 40 + 12.5, y: 50 + 4.5 }
    const pdf = read(page(1, [run('Title', 40, 50)]))
    expect(boxProblems(pdf, [at(1, middle.x + BOX_TOLERANCE, 40, 50, 20)])).toEqual([])
    expect(boxProblems(pdf, [at(1, middle.x + BOX_TOLERANCE + 0.01, 40, 50, 20)])).toHaveLength(1)
  })
})

describe('the words the runtime prints of its own are in no box', () => {
  // A preview's label and a copy's are written by the runtime and print no
  // component: in no box, a click on one selects nothing, as it should;
  // inside one, it would select a component that did not print it. Only a
  // run of those words is held so -- any other run in no box is still found.
  test('holds a run of the runtime’s own words in no box, and finds one inside a box', () => {
    const label = 'Preview: not an e-invoice, and not a final report'
    const pdf = read(page(1, [run(label, 40, 20), run('Title', 40, 50), run('Loose', 300, 400)]))
    const loose = 'page 1 prints "Loose" at 312.50, 404.50, in no component\'s box'
    expect(boxProblems(pdf, [at(1, 40, 48, 100, 12)], [label])).toEqual([loose])
    expect(boxProblems(pdf, [at(1, 40, 48, 100, 12), at(1, 0, 0, 595, 40)], [label])).toEqual([
      `page 1 prints the runtime's own "${label}" at ${(40 + label.length * 2.5).toFixed(2)}, 24.50, inside a component's box`,
      loose,
    ])
  })
})

describe('every box is on a page of the PDF, inside its paper', () => {
  // A box read off a page the PDF does not hold, of a negative size or
  // past the paper, would place a click where nothing was drawn.
  test('finds a box past the last page, one of no size and one past its paper', () => {
    const pdf = read(page(1, []))
    expect(boxProblems(pdf, [at(2, 40, 40, 10, 10), at(1, 40, 40, -1, 10), at(1, 590, 40, 10, 10), at(1, 40, -2, 10, 10)])).toEqual([
      'a box is on page 2 of a PDF of 1',
      'a box on page 1 is -1 by 10 pt',
      'a box on page 1, 590, 40, 10 by 10 pt, reaches past its paper, 595.28 by 841.89 pt',
      'a box on page 1, 40, -2, 10 by 10 pt, reaches past its paper, 595.28 by 841.89 pt',
    ])
  })
})
