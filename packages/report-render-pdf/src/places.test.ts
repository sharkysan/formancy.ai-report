import { RenderRefusal, type SigningPlace } from '@formancy/report-runtime'
import { describe, expect, test } from 'vitest'
import { PLACE_MARK, readPlaces } from './places.js'

/**
 * `readPlaces` over pages typed as pdfmake 0.3.11 hands them to PDFKit's
 * document (0071), for what no document the renderer draws can show: pages
 * that hold a place's rule other than once, and no pages at all. That
 * pdfmake hands them over as typed here is `pdfmake.test.ts`'s; that what
 * is read from them is where the PDF draws each place is
 * `signing-places.test.ts`'s.
 */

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

  // `_pdfMakePages` is pdfmake's own, marked "TODO: Why?" in its source: a
  // release without it would leave every place unread, so a render with
  // one is refused, naming the first, never drawn with nothing said.
  test('refuses where pdfmake handed over no pages', () => {
    for (const document of [{}, { _pdfMakePages: 'pages' }]) {
      const refused = refusalOf(() => readPlaces(document, [place('first', 'tenant'), place('second', 'owner')]))
      expect({ code: refused.code, subject: refused.subject }).toEqual({ code: 'unsupported', subject: 'first' })
      expect(refused.message).toMatch(/no pages/)
    }
  })
})
