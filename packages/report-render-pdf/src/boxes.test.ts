import { RenderRefusal } from '@formancy/report-runtime'
import { describe, expect, test, vi } from 'vitest'
import { BOX_MARK, boxAt, markBoxes, readBoxes, SUBJECT, type BoxSubject, type DrawnBox } from './boxes.js'
import { renderPdf as renderInBrowser, renderPdfWithBoxes as boxesInBrowser } from './browser.js'
import type { Engine } from './engine.js'
import { renderPdf as renderInNode, renderPdfWithBoxes as boxesInNode } from './node.js'
import { documentOf, paragraph, TIMEOUT } from './testing/documents.js'

/**
 * `markBoxes` over definitions typed as the renderer builds them, and
 * `readBoxes` over pages typed as pdfmake 0.3.11 hands them to PDFKit's
 * document (0102), for what no document the renderer draws can show: an
 * item placed at no number, a marked item of a kind no box is read from,
 * and no pages at all; which entry reads them, each entry's engine handing
 * over no pages; and `boxAt`'s choice among boxes that overlap. That
 * pdfmake hands pages over as typed here is `pdfmake.test.ts`'s; that
 * what is read from them is where the PDF draws each component is
 * `boxes-drawn.test.ts`'s.
 */

/**
 * Each entry's engine, run as it is but handing a render's `finish`
 * PDFKit's document with pdfmake's pages hidden, as a pdfmake release
 * without `_pdfMakePages` would: what reads the boxes finds none to read.
 */
const { hidingPages } = vi.hoisted(() => ({
  hidingPages: (real: Engine): Engine => ({
    ...real,
    run: (definition, host, finish) =>
      real.run(
        definition,
        host,
        finish && ((pdf) => finish(new Proxy(pdf, { get: (target, key) => (key === '_pdfMakePages' ? undefined : Reflect.get(target, key)) }))),
      ),
  }),
}))
vi.mock('./node-engine.js', async (importOriginal) => ({ engine: hidingPages((await importOriginal<typeof import('./node-engine.js')>()).engine) }))
vi.mock('./browser-engine.js', async (importOriginal) => ({ engine: hidingPages((await importOriginal<typeof import('./browser-engine.js')>()).engine) }))

const frame: BoxSubject = { component: 'frame' }
const title: BoxSubject = { component: 'title' }
const amount: BoxSubject = { component: 'lines', column: 'amount' }
const slip: BoxSubject = { part: 'paymentPart' }

/** A line as pdfmake places it on a page: its words, each its own x and width, at the line's place. */
const line = (
  x: number,
  y: number,
  ...words: readonly (readonly [number, number, readonly BoxSubject[] | undefined])[]
): { type: string; item: Record<string, unknown> } => ({
  type: 'line',
  item: {
    x,
    y,
    inlines: words.map(([at, width, chain], index) => ({
      text: `w${String(index)}`,
      x: at,
      width,
      height: 12,
      ...(chain === undefined ? {} : { [BOX_MARK]: chain }),
    })),
  },
})

function refusalOf(read: () => unknown): RenderRefusal {
  try {
    read()
  } catch (error) {
    expect(error).toBeInstanceOf(RenderRefusal)
    return error as RenderRefusal
  }
  throw new Error('nothing was refused')
}

describe('everything a definition draws, marked with the subjects whose nodes enclose it', () => {
  // A word is found by the run pdfmake broke it from, an image, an SVG and a
  // vector by itself: were a run of one string left unmarked, or a column,
  // a table's cell or a stack's node passed over, what it drew would be in
  // no box, and a click on it would select nothing or the wrong component.
  test('marks every run, image, SVG and vector inside a subject, the innermost first, at any depth', () => {
    const content = [
      {
        stack: [
          { text: 'Plain', [SUBJECT]: title },
          { text: ['Run of a string', { text: [{ text: 'Nested' }, ''] }, ''] },
          {
            columns: [
              { image: 'logo', width: 10 },
              { svg: '<svg/>', width: 10 },
            ],
          },
          { canvas: [{ type: 'line', x1: 0, y1: 0, x2: 10, y2: 0 }, 'no vector'] },
          { table: { body: [[{ text: '12.00', [SUBJECT]: amount }, { text: '' }]] } },
        ],
        [SUBJECT]: frame,
      },
    ]
    markBoxes(content, [slip])
    const inner = [frame, slip]
    expect(content).toEqual([
      {
        stack: [
          { text: [{ text: 'Plain', [BOX_MARK]: [title, ...inner] }], [SUBJECT]: title },
          { text: [{ text: 'Run of a string', [BOX_MARK]: inner }, { text: [{ text: 'Nested', [BOX_MARK]: inner }, ''], [BOX_MARK]: inner }, ''] },
          {
            columns: [
              { image: 'logo', width: 10, [BOX_MARK]: inner },
              { svg: '<svg/>', width: 10, [BOX_MARK]: inner },
            ],
          },
          { canvas: [{ type: 'line', x1: 0, y1: 0, x2: 10, y2: 0, [BOX_MARK]: inner }, 'no vector'] },
          { table: { body: [[{ text: [{ text: '12.00', [BOX_MARK]: [amount, ...inner] }], [SUBJECT]: amount }, { text: '' }]] } },
        ],
        [SUBJECT]: frame,
      },
    ])
  })

  // Outside every subject nothing is changed: the runtime's own label on a
  // copy names no component, and a definition marked where nothing asked
  // would lay out otherwise than the one `renderPdf` draws.
  test('leaves what no subject encloses as it was built', () => {
    const content = { stack: [{ text: 'Copy' }, { text: ['A', 'B'] }, { image: 'logo' }, { canvas: [{ type: 'rect', x: 0, y: 0, w: 1, h: 1 }] }] }
    const built = structuredClone(content)
    markBoxes(content)
    expect(content).toEqual(built)
  })
})

describe('where each subject landed, read from the pages pdfmake drew', () => {
  // A subject's box is everything it and the subjects inside it drew on a
  // page: a component broken across two lines, or across a page, is one box
  // a page, and a word outside every subject belongs to none. Each image,
  // SVG and vector is measured as pdfmake's renderer draws it -- an image
  // that covers its box by that box, a vector with half its stroke. Read in
  // the order a page is drawn, a box would follow pdfmake's drawing, which
  // a column drawn after the one beside it reverses.
  test('reports a box for each subject on each page it drew on, by page, depth, top and left', () => {
    const pages = [
      {
        items: [
          line(40, 100, [0, 30, [title, frame]], [34, 20, [title, frame]], [60, 10, undefined]),
          line(40, 112, [0, 25, [title, frame]]),
          { type: 'vector', item: { type: 'line', x1: 40, y1: 130, x2: 140, y2: 130, lineWidth: 1, [BOX_MARK]: [frame] } },
          { type: 'image', item: { x: 300, y: 20, _width: 50, _height: 40, cover: { width: 60, height: 45 }, [BOX_MARK]: [frame] } },
          { type: 'vector', item: { type: 'rect', x: 10, y: 10, w: 1, h: 1 } },
        ],
      },
      {
        items: [
          { type: 'svg', item: { x: 40, y: 50, _width: 30, _height: 20, [BOX_MARK]: [slip] } },
          {
            type: 'vector',
            item: {
              type: 'polyline',
              points: [
                { x: 200, y: 60 },
                { x: 260, y: 40 },
                { x: 220, y: 80 },
              ],
              [BOX_MARK]: [amount],
            },
          },
          { type: 'vector', item: { type: 'ellipse', x: 100, y: 200, r1: 10, r2: 5, lineWidth: 2, [BOX_MARK]: [amount] } },
          { type: 'vector', item: { type: 'rect', x: 120, y: 30, w: 20, h: 10, [BOX_MARK]: [slip] } },
        ],
      },
    ]
    const at = (subject: BoxSubject, page: number, depth: number, left: number, top: number, right: number, bottom: number): DrawnBox => ({
      subject,
      page,
      depth,
      box: { left, top, width: right - left, height: bottom - top },
    })
    expect(readBoxes({ _pdfMakePages: pages })).toEqual([
      at(frame, 1, 0, 39.5, 20, 360, 130.5),
      at(title, 1, 1, 40, 100, 94, 124),
      at(slip, 2, 0, 40, 30, 140, 70),
      at(amount, 2, 0, 89, 40, 260, 206),
    ])
  })

  // A box is never reported at a guess: an item pdfmake placed at what is
  // no number, or a marked item of a kind no extent is read from, would put
  // a click's selection where nothing of its component is drawn.
  test('refuses an item placed at no number, or a marked item it cannot measure', () => {
    const read = (item: Record<string, unknown>, type = 'vector'): DrawnBox[] =>
      readBoxes({ _pdfMakePages: [{ items: [{ type, item: { ...item, [BOX_MARK]: [title] } }] }] })
    const malformed: readonly [() => unknown, RegExp][] = [
      [() => read({ type: 'rect', x: Number.NaN, y: 0, w: 1, h: 1 }), /placed a rectangle at NaN/],
      [() => read({ x: 0, y: 0, _width: '10', _height: 10 }, 'image'), /placed an image at 10/],
      [() => read({ x: 0, y: 0, _width: 10 }, 'svg'), /placed an svg at undefined/],
      [() => read({ type: 'line', x1: 0, y1: 0, x2: Number.POSITIVE_INFINITY, y2: 0 }), /placed a line at Infinity/],
      [() => read({ type: 'polyline', points: [] }), /a marked line of no points/],
      [() => read({ type: 'ellipse', x: 0, y: 0, r1: 1 }), /placed an ellipse at undefined/],
      [() => read({ type: 'path', d: 'M0 0' }), /a marked vector path whose extent is not read/],
      [() => read({ text: 'beyond' }, 'beginClip'), /a marked beginClip {2}whose extent is not read/],
      [() => readBoxes({ _pdfMakePages: [{ items: [line(Number.NaN, 0, [0, 1, [title]])] }] }), /placed a line at NaN/],
      [() => readBoxes({ _pdfMakePages: [{ items: [line(0, 0, [0, Number.NaN, [title]])] }] }), /placed a word at NaN/],
    ]
    for (const [reading, message] of malformed) {
      const refused = refusalOf(reading)
      expect(refused.code, String(message)).toBe('unsupported')
      expect(refused.message).toMatch(message)
    }
    expect(readBoxes({ _pdfMakePages: [{ items: [{ type: 'line', item: { x: 0, y: 0 } }, line(0, 0, [0, 5, undefined])] }] })).toEqual([])
  })
})

describe('the box a point selects', () => {
  const boxes: readonly DrawnBox[] = [
    { subject: frame, page: 1, depth: 0, box: { left: 0, top: 0, width: 200, height: 100 } },
    { subject: title, page: 1, depth: 1, box: { left: 10, top: 10, width: 50, height: 10 } },
    { subject: amount, page: 1, depth: 2, box: { left: 10, top: 10, width: 50, height: 10 } },
    { subject: slip, page: 2, depth: 0, box: { left: 0, top: 0, width: 200, height: 100 } },
  ]

  // A click selects what it is on and nothing around it: of boxes that
  // hold the point, the smallest, and of two as large the one inside the
  // other. Beside every box, or on another page, it selects nothing, and
  // `slop` points of play let a click just beside a thin rule select it.
  test('selects the innermost box that holds the point, on its page, within the play asked for', () => {
    expect(boxAt(boxes, 1, 20, 15)?.subject).toEqual(amount)
    expect(boxAt(boxes, 1, 100, 50)?.subject).toEqual(frame)
    expect(boxAt(boxes, 2, 20, 15)?.subject).toEqual(slip)
    expect(boxAt(boxes, 1, 250, 50)).toBeUndefined()
    expect(boxAt(boxes, 3, 20, 15)).toBeUndefined()
    expect(boxAt(boxes, 1, 203, 50)).toBeUndefined()
    expect(boxAt(boxes, 1, 203, 50, 4)?.subject).toEqual(frame)
  })

  // The play is for a click that just misses a thin rule, never for one
  // on a box: on a phone four pixels are most of a line, and the next
  // line, a little shorter, would take a click on this one. A box the
  // play alone reaches is taken only inside the innermost box that holds
  // the point, as a rule inside a frame is, and never beside it.
  test('takes a box the play alone reaches inside the innermost box that holds the point, never beside it', () => {
    const customer: BoxSubject = { component: 'customer' }
    const street: BoxSubject = { component: 'street' }
    const rule: BoxSubject = { component: 'rule' }
    const lines: readonly DrawnBox[] = [
      { subject: frame, page: 1, depth: 0, box: { left: 0, top: 0, width: 200, height: 100 } },
      { subject: customer, page: 1, depth: 1, box: { left: 10, top: 10, width: 80, height: 11 } },
      { subject: street, page: 1, depth: 1, box: { left: 10, top: 21, width: 70, height: 11 } },
      { subject: rule, page: 1, depth: 1, box: { left: 10, top: 50, width: 100, height: 0.5 } },
    ]
    expect(boxAt(lines, 1, 20, 18, 9)?.subject).toEqual(customer)
    expect(boxAt(lines, 1, 20, 24, 9)?.subject).toEqual(street)
    expect(boxAt(lines, 1, 20, 40, 9)?.subject).toEqual(street)
    expect(boxAt(lines, 1, 20, 52, 4)?.subject).toEqual(rule)
    expect(boxAt(lines, 1, 20, 70, 4)?.subject).toEqual(frame)
  })

  // A box's width is its right edge less its left, so the right edge
  // added back can be a rounding error past the edge of the box it lies
  // in, and a rule along a frame's right edge would be taken as beside it.
  test('takes a box inside the one that holds the point though its edge, added back, is a rounding error past', () => {
    const rule: BoxSubject = { component: 'rule' }
    const right = 0.9
    const edge: readonly DrawnBox[] = [
      { subject: frame, page: 1, depth: 0, box: { left: 0.1, top: 0, width: right - 0.1, height: 10 } },
      { subject: rule, page: 1, depth: 1, box: { left: 0.3, top: 9.9, width: right - 0.3, height: 0.1 } },
    ]
    expect(0.3 + (right - 0.3)).toBeGreaterThan(0.1 + (right - 0.1))
    expect(boxAt(edge, 1, 0.5, 9, 1)?.subject).toEqual(rule)
  })
})

describe('which entry reads the boxes', () => {
  // `_pdfMakePages` is pdfmake's own, marked "TODO: Why?" in its source: a
  // release without it would leave every component unfound, so a render
  // asked for its boxes is refused in either entry, never handed over with
  // none, and a render that asks for none is drawn as ever.
  test(
    'refuses a render asked for its boxes where pdfmake hands over no pages, in either entry, and draws one asked for none',
    async () => {
      const document = documentOf('boxed', [paragraph('Boxed')])
      for (const boxed of [boxesInNode, boxesInBrowser]) {
        const refused = await boxed(document, { maxPages: 5 }).then(
          () => undefined,
          (error: unknown) => error,
        )
        expect(refused).toBeInstanceOf(RenderRefusal)
        expect((refused as RenderRefusal).message).toMatch(/no pages to read where each component landed/)
      }
      for (const render of [renderInNode, renderInBrowser]) expect((await render(document, { maxPages: 5 })).length).toBeGreaterThan(0)
    },
    TIMEOUT,
  )
})
