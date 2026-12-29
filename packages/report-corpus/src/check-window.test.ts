import { describe, expect, test } from 'vitest'
import type { Page } from './check-page.js'
import { windowProblems } from './check-window.js'
import { envelopeWindowLeft, envelopeWindowRight } from './fixtures/envelope-window.js'
import type { PdfTextItem } from './read-pdf.js'

/**
 * The check of an address in an envelope's window (0141), on pages typed
 * out by hand: one drawn right, which it must pass, or a check that always
 * complained would pass every test below; and each way one goes wrong.
 */

const MM = 72 / 25.4
/** A run of text whose box begins `x` and `top` millimetres in and down. */
const run = (text: string, x: number, top: number, size = 10): PdfTextItem => ({
  text,
  x: x * MM,
  top: top * MM,
  bottom: top * MM + size,
  height: size,
  width: text.length * size * 0.5,
  angle: 0,
  font: 'Roboto-Regular',
})
const page = (items: readonly PdfTextItem[]): Page => ({
  page: { number: 1, width: 595.28, height: 841.89, items, images: [], paths: [], clips: [] },
  lines: [],
  header: [],
  footer: [],
  body: [],
  drawings: [],
  charts: [],
})

const ADDRESS = [run('Bakery Miller Ltd', 20, 47.5), run('12 High Street', 20, 51.6), run('3011 Sample City', 20, 55.7)]
const AROUND = [run('Invented Supplies Ltd', 20, 36, 8), run('Number: 2026-0731', 117, 53), run('Description', 20, 96)]
const problems = (items: readonly PdfTextItem[]): string[] => windowProblems(envelopeWindowLeft.document, [page(items)])

describe('an address in an envelope’s window', () => {
  test('passes where it stands in it alone', () => {
    expect(problems([...ADDRESS, ...AROUND])).toEqual([])
  })

  // The letterhead pushed the address down: out of the window it comes back
  // from the post, and half in it as well.
  test('is found out where it stands lower, or not at all', () => {
    const lower = ADDRESS.map((item) => ({ ...item, top: item.top + 30 * MM, bottom: item.bottom + 30 * MM }))
    expect(problems([...lower, ...AROUND]).join()).toMatch(/not 'Bakery Miller Ltd 12 High Street 3011 Sample City'/)
    const little = ADDRESS.map((item) => ({ ...item, top: item.top + 3 * MM, bottom: item.bottom + 3 * MM }))
    expect(problems([...little, ...AROUND])).toEqual([expect.stringMatching(/^the address begins at/)])
    expect(problems([...ADDRESS.slice(1), ...AROUND]).join()).toMatch(/not 'Bakery Miller/)
  })

  // What the whole step is for: the first line of the table, or the number
  // of the invoice, read by whoever carries the envelope.
  test('is not alone where anything else stands in what the window may show', () => {
    expect(problems([...ADDRESS, ...AROUND, run('Service of the oven', 20, 90)])).toEqual([
      expect.stringMatching(/^'Service of the oven' at .* is read through/),
    ])
    expect(problems([...ADDRESS, ...AROUND, run('CHF 480.00', 105, 60)])).toEqual([expect.stringMatching(/^'CHF 480.00' at .* is read through/)])
    const pictured = page([...ADDRESS, ...AROUND])
    const image = { x: 60 * MM, top: 70 * MM, bottom: 80 * MM, width: 20, height: 28 }
    expect(windowProblems(envelopeWindowLeft.document, [{ ...pictured, page: { ...pictured.page, images: [image] } }])).toEqual([
      expect.stringMatching(/^an image at .* is read through/),
    ])
  })

  // The same page is wrong for a window at the right.
  test('is sought on the side the window is on', () => {
    expect(windowProblems(envelopeWindowRight.document, [page([...ADDRESS, ...AROUND])]).length).toBeGreaterThan(0)
  })
})
