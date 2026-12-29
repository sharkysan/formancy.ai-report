import { describe, expect, test } from 'vitest'
import { columnSpans, ENVELOPE_WINDOW, ENVELOPE_WINDOWS, windowColumn } from './envelope-window.js'
import { append, edited, removeAt, refusals, setAt } from './test-support.js'
import { mmToPt } from './units.js'
import { validateReport } from './validate.js'

/** A text that prints `words`. */
const text = (id: string, words = id) => ({ id, kind: 'text', content: [{ kind: 'text', text: words }] })

/** A row with the address in the window at the left and the invoice's facts beside it, 15 mm margins: 180 mm to print on. */
const LEFT = {
  id: 'addresses',
  kind: 'columns',
  envelopeWindow: 'left',
  gap: mmToPt(20),
  columns: [
    { width: mmToPt(80), components: [text('customer')] },
    { width: 'fill', components: [text('facts')] },
  ],
}

/** The same with the window at the right: the facts change sides. */
const RIGHT = {
  ...LEFT,
  envelopeWindow: 'right',
  columns: [
    { width: 'fill', components: [text('facts')] },
    { width: mmToPt(78), components: [text('customer')] },
  ],
}

/** The fixture with `row` last in its report header, and `more` done to it. */
const withRow = (row: unknown, more?: (report: Record<string, unknown>) => void) =>
  edited((report) => {
    append(report, '/regions/reportHeader', row)
    more?.(report)
  })

const ROW = '/regions/reportHeader/2'

describe('the measures of an envelope’s window', () => {
  // Typed off the post's drawing in millimetres; a slip of one of them
  // would put every address a finger's width beside the window.
  test('are the post’s, from the upper left corner of the sheet', () => {
    expect(ENVELOPE_WINDOWS).toEqual(['left', 'right'])
    expect(ENVELOPE_WINDOW).toEqual({
      pane: { from: mmToPt(39), to: mmToPt(89) },
      top: mmToPt(47),
      bottom: mmToPt(81),
      clear: mmToPt(95),
      left: { pane: { from: mmToPt(5), to: mmToPt(105) }, shown: { from: mmToPt(15), to: mmToPt(95) }, seen: { from: 0, to: mmToPt(114) } },
      right: { pane: { from: mmToPt(106.5), to: mmToPt(206.5) }, shown: { from: mmToPt(117), to: mmToPt(196) }, seen: { from: mmToPt(98), to: mmToPt(210) } },
    })
  })

  // The window is 50 by 100 mm, and stands in the middle of what it may
  // show either way: the post's two areas and its own size agree.
  test('are a window of 50 by 100 mm in the middle of its play', () => {
    const { pane, top, bottom, left, right } = ENVELOPE_WINDOW
    const middle = ({ from, to }: { from: number; to: number }) => (from + to) / 2
    expect(pane.to - pane.from).toBeCloseTo(mmToPt(50), 1)
    expect(middle(pane)).toBeCloseTo((top + bottom) / 2, 1)
    for (const side of [left, right]) {
      expect(side.pane.to - side.pane.from).toBeCloseTo(mmToPt(100), 1)
      expect(middle(side.pane)).toBeCloseTo(middle(side.shown), 1)
    }
  })

  // The row's first column is not the one in a window at the right: the
  // facts would be read through it and the address through none.
  test('the window’s column is the outermost on its side', () => {
    expect([windowColumn('left', 3), windowColumn('right', 3), windowColumn('right', 2)]).toEqual([0, 2, 1])
  })

  // A fill column's edges are what the fixed ones and the gaps leave; one
  // that forgot the gaps would stand 5 mm beside itself.
  test('each column’s edges, the fill sharing what is left', () => {
    expect(columnSpans([100, 'fill', 50], 400, 10)).toEqual([
      { from: 0, to: 100 },
      { from: 110, to: 340 },
      { from: 350, to: 400 },
    ])
  })
})

describe('a row with the address in an envelope’s window', () => {
  // The property is the format's, so what reads a report back must keep it:
  // dropped, the address would move the next time the letterhead grew.
  test('is read at either side, and kept', () => {
    for (const row of [LEFT, RIGHT]) {
      const result = validateReport(withRow(row))
      expect(result.valid ? result.report.regions.reportHeader[2] : result.errors).toEqual(row)
    }
  })

  test('at no other side', () => {
    expect(refusals(withRow({ ...LEFT, envelopeWindow: 'middle' }))).toEqual([`not-one-of ${ROW}/envelopeWindow`])
  })

  // The window shows one place of one page. In the body a row may stand on
  // any page, in a page header on every one, and in a frame of its own it
  // stands where that does; and of two rows at one height one would be
  // printed over the other.
  test('stands in the report header by itself, and once', () => {
    const misplaced = (at: string) => [`misplaced-envelope-window ${at}/envelopeWindow`]
    const inBody = edited((report) => append(report, '/regions/body', LEFT))
    expect(refusals(inBody)).toEqual(misplaced('/regions/body/5'))
    expect(refusals(edited((report) => append(report, '/regions/pageHeader', LEFT)))).toEqual(misplaced('/regions/pageHeader/1'))
    expect(refusals(withRow({ id: 'frame', kind: 'section', components: [LEFT] }))).toEqual(misplaced(`${ROW}/components/0`))
    const twice = withRow(LEFT, (report) =>
      append(report, '/regions/reportHeader', {
        ...LEFT,
        id: 'again',
        columns: [
          { width: mmToPt(80), components: [] },
          { width: 'fill', components: [] },
        ],
      }),
    )
    expect(refusals(twice)).toEqual(misplaced('/regions/reportHeader/3'))
  })

  // The post measured an A4 sheet folded once: on another sheet, or one
  // turned, the address is elsewhere in the envelope.
  test('on an A4 page in portrait alone', () => {
    for (const [at, value] of [
      ['/page/size', 'Letter'],
      ['/page/orientation', 'landscape'],
    ] as const) {
      const report = withRow(LEFT, (r) => {
        // The fixture's QR-bill asks for the same page.
        removeAt(r, '/paymentPart')
        setAt(r, at, value)
      })
      expect(refusals(report), value).toEqual([`invalid-envelope-window ${ROW}/envelopeWindow`])
    }
  })

  // A top margin past the window's upper edge leaves no place for the
  // address: every render would be refused, with nothing said while it is edited.
  test('under a top margin that ends over the address', () => {
    const margin = (top: number) => refusals(withRow(LEFT, (r) => setAt(r, '/page/margins/top', top)))
    expect(margin(mmToPt(47))).toEqual([])
    expect(margin(mmToPt(47.5))).toEqual([`invalid-envelope-window ${ROW}/envelopeWindow`])
  })

  // What the window always shows is 80 mm wide. A column that goes on past
  // that is a line of the address cut in the middle, on its way to the post.
  test('the address inside what the window always shows', () => {
    const wide = (row: typeof LEFT | typeof RIGHT, column: number, width: number) => ({
      ...row,
      columns: row.columns.map((slot, index) => (index === column ? { ...slot, width } : slot)),
    })
    expect(refusals(withRow(wide(LEFT, 0, mmToPt(81))))).toEqual([`invalid-envelope-window ${ROW}/columns/0/width`])
    expect(refusals(withRow(wide(RIGHT, 1, mmToPt(79))))).toEqual([`invalid-envelope-window ${ROW}/columns/1/width`])
    // 10 mm of margin: the address begins to the left of what is always seen.
    expect(refusals(withRow({ ...LEFT, gap: mmToPt(24) }, (r) => setAt(r, '/page/margins/left', mmToPt(10))))).toEqual([
      `invalid-envelope-window ${ROW}/columns/0/width`,
    ])
  })

  // The sheet slides in its envelope. What stands beside the address too
  // near is read from outside: the number of an invoice, or its amount.
  test('what stands beside it is outside whatever the window may show', () => {
    expect(refusals(withRow({ ...LEFT, gap: mmToPt(18) }))).toEqual([`invalid-envelope-window ${ROW}/columns/1`])
    expect(refusals(withRow({ ...RIGHT, gap: mmToPt(18) }))).toEqual([`invalid-envelope-window ${ROW}/columns/0`])
    // Room that is left there prints nothing.
    const room = { ...LEFT, gap: 0, columns: [LEFT.columns[0], { width: mmToPt(20), components: [] }, LEFT.columns[1]] }
    expect(refusals(withRow(room))).toEqual([])
  })
})
