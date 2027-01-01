import { RenderRefusal, type SigningPlace } from '@formancy/report-runtime'
import { describe, expect, test, vi } from 'vitest'
import { renderPdf as renderInBrowser, renderPdfWithPlaces as placesInBrowser } from './browser.js'
import type { Engine } from './engine.js'
import { renderPdf as renderInNode, renderPdfWithPlaces as placesInNode } from './node.js'
import { PLACE_MARK, readPlaces, type PlaceOnPage } from './places.js'
import { documentOf, paragraph, TIMEOUT } from './testing/documents.js'

/**
 * `readPlaces` over pages typed as pdfmake 0.3.11 hands them to PDFKit's
 * document (0071), for what no document the renderer draws can show: pages
 * that hold a place's rule other than once, a rule drawn otherwise than
 * the renderer draws one, and no pages at all; and which entry reads them,
 * each entry's engine handing over no pages. That pdfmake hands them over
 * as typed here is `pdfmake.test.ts`'s; that what is read from them is
 * where the PDF draws each place is `signing-places.test.ts`'s.
 */

/**
 * Each entry's engine, run as it is but handing a render's `finish`
 * PDFKit's document with pdfmake's pages hidden, as a pdfmake release
 * without `_pdfMakePages` would: what reads the places finds none to read.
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

const A4 = { width: 595.28, height: 841.89 }

function place(id: string, signer?: string): SigningPlace {
  return { kind: 'signingPlace', id, ...(signer === undefined ? {} : { signer }), mark: 'signature', width: 100, height: 30, caption: [{ text: id }] }
}

/** A rule as pdfmake places it on a page, marked with a place's index. */
const rule = (mark: number, x1: number, y1: number): { type: string; item: Record<string, unknown> } => ({
  type: 'vector',
  item: { type: 'line', x1, y1, x2: x1 + 100, y2: y1, lineWidth: 0.5, [PLACE_MARK]: mark },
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

describe('where each place landed, read from the pages pdfmake drew', () => {
  // Read in page order, a page's places would follow pdfmake's order of
  // drawing them, which a column drawn after the one beside it reverses: a
  // host would number the tabs otherwise than the page reads. A preview's
  // place names no signer and is found, never reported; a line that is no
  // place, text and a mark past the places are passed over.
  test('reports every place that names a signer, by page, then top, then left, each its page and its box', () => {
    const places = [place('right', 'tenant'), place('left', 'owner'), place('later', 'tenant'), place('unsigned')]
    const pages = [
      {
        pageSize: A4,
        items: [
          { type: 'vector', item: { type: 'line', x1: 40, y1: 90, x2: 140, y2: 90 } },
          rule(0, 300, 120),
          { type: 'line', item: { [PLACE_MARK]: 1 } },
          rule(1, 40, 120),
          rule(3, 40, 300),
          rule(7, 40, 400),
        ],
      },
      { pageSize: { width: A4.height, height: A4.width }, items: [rule(2, 40, 60)] },
    ]
    expect(readPlaces({ _pdfMakePages: pages }, places)).toEqual([
      { id: 'left', signer: 'owner', mark: 'signature', page: 1, pageWidth: 595.28, pageHeight: 841.89, box: { left: 40, top: 90, width: 100, height: 30 } },
      { id: 'right', signer: 'tenant', mark: 'signature', page: 1, pageWidth: 595.28, pageHeight: 841.89, box: { left: 300, top: 90, width: 100, height: 30 } },
      { id: 'later', signer: 'tenant', mark: 'signature', page: 2, pageWidth: 841.89, pageHeight: 595.28, box: { left: 40, top: 30, width: 100, height: 30 } },
    ])
  })

  // A place found nowhere, or twice, has no one place to report: a guess
  // would send a signer's tab where nothing asks for a mark. A preview's
  // place is held to it too, though it is not reported.
  test('refuses a place whose rule the pages hold other than once, naming it', () => {
    const nowhere = refusalOf(() => readPlaces({ _pdfMakePages: [{ pageSize: A4, items: [rule(0, 40, 90)] }] }, [place('found', 'tenant'), place('lost')]))
    expect({ code: nowhere.code, subject: nowhere.subject }).toEqual({ code: 'unsupported', subject: 'lost' })
    expect(nowhere.message).toMatch(/lost is on the pages pdfmake drew nowhere/)
    const twice = refusalOf(() =>
      readPlaces(
        {
          _pdfMakePages: [
            { pageSize: A4, items: [rule(0, 40, 90)] },
            { pageSize: A4, items: [rule(0, 40, 90)] },
          ],
        },
        [place('twice', 'tenant')],
      ),
    )
    expect({ code: twice.code, subject: twice.subject }).toEqual({ code: 'unsupported', subject: 'twice' })
    expect(twice.message).toMatch(/twice is on the pages pdfmake drew 2 times/)
  })

  // A place is read from its rule alone: one drawn otherwise than
  // `content.ts` draws it -- an end that is no number, a rule that slopes,
  // one not as long as the box is wide -- says nothing a tab could be
  // placed by, and is refused, naming the place, never reported at a guess.
  // Within the hundredth of a point PDFKit's six decimals leave, the rule is
  // the place's, and the box reported is the place's own.
  test('refuses a rule drawn otherwise than a place’s, naming the place', () => {
    const drawn = (altered: Record<string, unknown>): PlaceOnPage[] =>
      readPlaces({ _pdfMakePages: [{ pageSize: A4, items: [{ type: 'vector', item: { ...rule(0, 40, 90).item, ...altered } }] }] }, [place('signs', 'tenant')])
    const malformed: readonly [Record<string, unknown>, RegExp][] = [
      [{ x1: Number.NaN }, /signs runs from NaN, 90 to 140, 90, which is no line on the page/],
      [{ x2: '140' }, /signs runs from 40, 90 to 140, 90, which is no line on the page/],
      [{ y1: Number.POSITIVE_INFINITY }, /signs runs from 40, Infinity to 140, 90, which is no line on the page/],
      [{ y2: undefined }, /signs runs from 40, 90 to 140, undefined, which is no line on the page/],
      [{ y2: 90.5 }, /signs slopes from 90 to 90.5 pt down the page/],
      [{ x2: 140.02 }, /signs is 100.02 pt long, and its box 100 pt wide/],
      [{ x1: 140, x2: 40 }, /signs is -100 pt long, and its box 100 pt wide/],
    ]
    for (const [altered, message] of malformed) {
      const refused = refusalOf(() => drawn(altered))
      expect({ code: refused.code, subject: refused.subject }, String(message)).toEqual({ code: 'unsupported', subject: 'signs' })
      expect(refused.message).toMatch(message)
    }
    expect(drawn({ x2: 140.005 }).map(({ box }) => box)).toEqual([{ left: 40, top: 60, width: 100, height: 30 }])
  })

  // `_pdfMakePages` is pdfmake's own, marked "TODO: Why?" in its source: a
  // release without it would leave every place unread, so a render asked
  // for its places is refused, naming the first, never drawn with nothing
  // said.
  test('refuses where pdfmake handed over no pages', () => {
    for (const document of [{}, { _pdfMakePages: 'pages' }]) {
      const refused = refusalOf(() => readPlaces(document, [place('first', 'tenant'), place('second', 'owner')]))
      expect({ code: refused.code, subject: refused.subject }).toEqual({ code: 'unsupported', subject: 'first' })
      expect(refused.message).toMatch(/no pages/)
    }
  })
})

describe('which entry reads the places', () => {
  const signed = documentOf('signed', [
    paragraph('Signed in Zürich'),
    { kind: 'signingPlace', id: 'tenant-signs', signer: 'tenant', mark: 'signature', width: 180, height: 36, caption: [{ text: 'Tenant' }] },
  ])

  // A preview names no signer, so `renderPdf` of one still reads no place: a pdfmake that hands over no pages leaves it drawing.
  test(
    'renderPdf of a preview reads no place, in Node or in a browser',
    async () => {
      const preview = documentOf('previewed', [
        paragraph('Signed in Zürich'),
        { kind: 'signingPlace', id: 'tenant-signs', mark: 'signature', width: 180, height: 36, caption: [{ text: 'Tenant' }] },
      ])
      for (const renderPdf of [renderInNode, renderInBrowser]) expect((await renderPdf(preview, { maxPages: 5 })).length).toBeGreaterThan(0)
    },
    TIMEOUT,
  )

  // A final render of named places writes their binding (0149), so `renderPdf` reads them too: a pdfmake that hands over no pages
  // refuses it, as it refuses `renderPdfWithPlaces`, rather than draw a PDF a writer would then refuse as unbound.
  test(
    'renderPdf of named places refuses where it cannot read them back, in Node or in a browser',
    async () => {
      for (const renderPdf of [renderInNode, renderInBrowser])
        await expect(renderPdf(signed, { maxPages: 5 })).rejects.toMatchObject({
          code: 'unsupported',
          subject: 'tenant-signs',
          message: expect.stringMatching(/no pages/),
        })
    },
    TIMEOUT,
  )

  // `renderPdfWithPlaces` says where each place landed, so a place it cannot read back is refused, naming it, in either entry: never a
  // PDF with no place reported, which a host would send with no tab on it.
  test(
    'renderPdfWithPlaces refuses where it cannot read the places back, in Node or in a browser',
    async () => {
      for (const withPlaces of [placesInNode, placesInBrowser])
        await expect(withPlaces(signed, { maxPages: 5 })).rejects.toMatchObject({
          code: 'unsupported',
          subject: 'tenant-signs',
          message: expect.stringMatching(/no pages/),
        })
    },
    TIMEOUT,
  )
})
