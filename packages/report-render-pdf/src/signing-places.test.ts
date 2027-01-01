import { createHash } from 'node:crypto'
import { placeProblems, placesOf, readPdf, verify, type ReadPdf, type ReportedPlace } from '@formancy/report-corpus'
import { RenderRefusal, type Block, type ResolvedDocument, type SigningPlace } from '@formancy/report-runtime'
import { describe, expect, test } from 'vitest'
import { renderPdf, renderPdfWithPlaces } from './node.js'
import {
  BODY_HEIGHT,
  BODY_SIZE,
  details,
  documentOf,
  fixtureOf,
  LINE,
  ledger,
  PAGE,
  paragraph,
  PRINTABLE_WIDTH,
  SMALL_SIZE,
  TIMEOUT,
} from './testing/documents.js'
import { copied, invoiced } from './testing/e-invoice.js'

/**
 * Where each signing place landed (0071), proved on the PDF the renderer
 * returned with it (0003): every place `renderPdfWithPlaces` reports is
 * held by the corpus's `placeProblems` to that PDF, read back with PDF.js
 * -- its rule stroked along its box's foot from its left to its right,
 * within 0.01 pt, its caption the first line under it, its page's size the
 * page's, as many places as the document holds that name a signer, by
 * page, then top, then left -- and the document's expectation, with its
 * places, by `verify`. Each case puts a place where pdfmake's hook would
 * say it is elsewhere: moved whole to the next page, second in a block
 * that moves, in columns inside one, after a table that runs over pages,
 * under page 1's own header, on a page turned.
 */

/** A place for `signer`, 180 by 36 points, captioned in 9 pt. */
function place(id: string, signer: string, caption: string, more: Partial<SigningPlace> = {}): SigningPlace {
  return { kind: 'signingPlace', id, signer, mark: 'signature', width: 180, height: 36, caption: [{ text: caption }], style: { size: BODY_SIZE }, ...more }
}

/** Where a `documentOf` body starts on every page: under the page header's one 8 pt line and the 6 pt gap. */
const BODY_TOP = PAGE.margins.top + SMALL_SIZE * LINE + 6

/** A 9 pt line of the body. */
const LINE_9 = BODY_SIZE * LINE

/** `count` lines of the body, numbered: 66 leave 43.05 pt of page 1, less than a place and its caption take. */
const lines = (count: number): Block[] => Array.from({ length: count }, (_, index) => paragraph(`Line ${index + 1}`))

/** `document` rendered with its places, each held to the PDF it returned, and the PDF held to the document's expectation. */
async function landed(document: ResolvedDocument, maxPagesExpected = 3): Promise<{ readonly places: readonly ReportedPlace[]; readonly read: ReadPdf }> {
  const { pdf, places } = await renderPdfWithPlaces(document, { maxPages: 20 })
  const read = await readPdf(pdf)
  expect(placeProblems(read, places, placesOf(document.body))).toEqual([])
  expect(verify(fixtureOf('signing-places', document, { maxPagesExpected }), read)).toEqual([])
  return { places, read }
}

describe('where each place landed, on the PDF it was read from', () => {
  // The plain cases: a place first in the body, at its very top, under one line and under nine, on page 1, its left the page's margin and
  // its top where the lines before it end -- stated here, and held on the PDF to its rule within 0.01 pt by `placeProblems`.
  test(
    'a place on page 1, at the body’s top, one line down and nine lines down',
    async () => {
      for (const before of [0, 1, 9]) {
        const { places } = await landed(documentOf('page one', [...lines(before), place('tenant-signs', 'tenant', 'Tenant')]))
        expect(places, `${before} lines before it`).toEqual([
          {
            id: 'tenant-signs',
            signer: 'tenant',
            mark: 'signature',
            page: 1,
            pageWidth: 595.28,
            pageHeight: 841.89,
            box: { left: 40, top: expect.closeTo(BODY_TOP + before * LINE_9, 6), width: 180, height: 36 },
          },
        ])
      }
    },
    TIMEOUT,
  )

  // pdfmake moves a place that does not fit to the next page whole, and its hook still says it starts on page 1 (`pdfmake.test.ts`):
  // reported there, a signer's tab would land in the last lines of page 1.
  test(
    'a place pushed whole to the next page',
    async () => {
      const { places } = await landed(documentOf('pushed', [...lines(66), place('tenant-signs', 'tenant', 'Tenant')]))
      expect(places.map(({ page, box }) => [page, box.top])).toEqual([[2, expect.closeTo(BODY_TOP, 6)]])
    },
    TIMEOUT,
  )

  // Inside a keep-together block that moves, every node reports the block's start, on the page it left: the place is second in it.
  test(
    'a place second in a keep-together block that moves',
    async () => {
      const kept: Block = { kind: 'keepTogether', blocks: [paragraph('Agreed and signed'), place('tenant-signs', 'tenant', 'Tenant')] }
      const { places } = await landed(documentOf('kept', [...lines(66), kept]))
      expect(places.map(({ page, box }) => [page, box.top])).toEqual([[2, expect.closeTo(BODY_TOP + LINE_9, 6)]])
    },
    TIMEOUT,
  )

  // A signature and its date side by side, in columns of a block that moves: each its own column's left, on the page it moved to, in order of left;
  // one ruled in colour with its caption centred, one with no style of its own, its caption at the renderer's size.
  test(
    'places in columns inside a keep-together block that moves',
    async () => {
      const column = (blocks: readonly Block[]): { readonly width: 'fill'; readonly blocks: readonly Block[] } => ({ width: 'fill', blocks })
      const { style: _unstyled, ...dates } = place('tenant-dates', 'tenant', 'Date', { mark: 'date', width: 100 })
      const kept: Block = {
        kind: 'keepTogether',
        blocks: [
          paragraph('Agreed and signed'),
          {
            kind: 'columns',
            columns: [
              column([place('landlord-signs', 'landlord', 'Landlord', { width: 150, style: { size: BODY_SIZE, color: '#1f4e79', align: 'center' } })]),
              column([place('tenant-signs', 'tenant', 'Tenant', { width: 150 })]),
              column([dates]),
            ],
          },
        ],
      }
      const { places } = await landed(documentOf('columns', [...lines(66), kept]))
      const third = PRINTABLE_WIDTH / 3
      expect(places.map(({ id, page, box }) => [id, page, box.left, box.top])).toEqual([
        ['landlord-signs', 2, 40, expect.closeTo(BODY_TOP + LINE_9, 6)],
        ['tenant-signs', 2, expect.closeTo(40 + third, 6), expect.closeTo(BODY_TOP + LINE_9, 6)],
        ['tenant-dates', 2, expect.closeTo(40 + 2 * third, 6), expect.closeTo(BODY_TOP + LINE_9, 6)],
      ])
    },
    TIMEOUT,
  )

  // A signature block on a grey band: a place inside a filled section stands on the section's fill, which pdfmake paints before what the
  // section holds, inset by its padding -- reported where its rule is, and the fill under it no drawing in its room.
  test(
    'a place inside a filled section',
    async () => {
      const band: Block = { kind: 'section', padding: 6, fill: '#eeeeee', blocks: [...lines(2), place('tenant-signs', 'tenant', 'Tenant')] }
      const { places } = await landed(documentOf('band', [paragraph('Signed in Zürich'), band]))
      expect(places.map(({ box }) => [box.left, box.top])).toEqual([[46, expect.closeTo(BODY_TOP + 3 * LINE_9 + 6, 6)]])
    },
    TIMEOUT,
  )

  // A table whose header repeats on every page it reaches: the place after it lands under its last row, wherever pdfmake ended it.
  test(
    'a place after a table that runs over pages',
    async () => {
      const { places, read } = await landed(documentOf('table', [ledger('lines', details(1, 90)), place('tenant-signs', 'tenant', 'Tenant')]))
      expect(read.pages.length).toBeGreaterThan(1)
      expect(places.map(({ page }) => page)).toEqual([read.pages.length])
    },
    TIMEOUT,
  )

  // Page 1's body starts under page 1's own header (0060), taller here than the page header: a place first in the body stands there.
  test(
    'a place under page 1’s own header',
    async () => {
      const document = { ...documentOf('letterhead', [place('tenant-signs', 'tenant', 'Tenant')]), firstPageHeader: [paragraph('Letterhead', { size: 24 })] }
      const { places } = await landed(document)
      expect(places.map(({ page, box }) => [page, box.top])).toEqual([[1, expect.closeTo(PAGE.margins.top + 24 * LINE + 6, 6)]])
    },
    TIMEOUT,
  )

  // A page turned is wider than it is tall: a place on it says so, and stands where the turned page's body starts.
  test(
    'a place on a landscape page',
    async () => {
      const turned = {
        ...documentOf('turned', [paragraph('Signed in Zürich'), place('tenant-signs', 'tenant', 'Tenant')]),
        page: { ...PAGE, orientation: 'landscape' as const },
      }
      const { places } = await landed(turned)
      expect(places.map(({ pageWidth, pageHeight, box }) => [pageWidth, pageHeight, box.left, box.top])).toEqual([
        [841.89, 595.28, 40, expect.closeTo(BODY_TOP + LINE_9, 6)],
      ])
    },
    TIMEOUT,
  )

  // A writer that places a tab as a share of its page reads no PDF: the page's size it is given is the one pdfmake drew it on,
  // which is the MediaBox PDFKit writes and PDF.js reads back, upright and turned.
  test(
    'each place carries the width and height of the page it was drawn on, A4 upright and turned',
    async () => {
      for (const orientation of ['portrait', 'landscape'] as const) {
        const document = { ...documentOf(orientation, [...lines(66), place('tenant-signs', 'tenant', 'Tenant')]), page: { ...PAGE, orientation } }
        const { pdf, places } = await renderPdfWithPlaces(document, { maxPages: 20 })
        const read = await readPdf(pdf)
        const [{ page, pageWidth, pageHeight }] = places as [ReportedPlace]
        expect([pageWidth, pageHeight]).toEqual(orientation === 'portrait' ? [595.28, 841.89] : [841.89, 595.28])
        expect([read.pages[page - 1]!.width, read.pages[page - 1]!.height]).toEqual([pageWidth, pageHeight])
      }
    },
    TIMEOUT,
  )
})

describe('what a render with places is', () => {
  const document = documentOf('signed', [paragraph('Signed in Zürich'), place('tenant-signs', 'tenant', 'Tenant')])

  // One render, its PDF the one `renderPdf` gives and named by its digest: a host sends for signing the very bytes the places were read from.
  test(
    'the same bytes as renderPdf, named by their SHA-256',
    async () => {
      const { pdf, digest } = await renderPdfWithPlaces(document, { maxPages: 20 })
      expect(pdf).toEqual(await renderPdf(document, { maxPages: 20 }))
      expect(digest).toBe(`sha256:${createHash('sha256').update(pdf).digest('hex')}`)
    },
    TIMEOUT,
  )

  // A preview names no signer (the runtime's), so it reports no place: a preview sent for signing would be signed. Its rule and its
  // caption are drawn all the same, and the expectation finds them. A final render of named places writes their binding into the PDF
  // (0149), so the preview's PDF is not the final render's.
  test(
    'a preview reports none, and draws its places as the final render does',
    async () => {
      const { signer: _none, ...preview } = place('tenant-signs', 'tenant', 'Tenant')
      const previewed = documentOf('signed', [paragraph('Signed in Zürich'), preview])
      const { places } = await landed(previewed)
      expect(places).toEqual([])
      expect(await renderPdf(previewed, { maxPages: 20 })).not.toEqual(await renderPdf(document, { maxPages: 20 }))
    },
    TIMEOUT,
  )

  test(
    'a final render of named places holds their binding, and the document’s, in the PDF',
    async () => {
      const { pdf, places } = await renderPdfWithPlaces(document, { maxPages: 20 })
      const text = new TextDecoder('latin1').decode(pdf)
      expect(text).toContain('FormancyPlaces:')
      expect(text).toContain('FormancyDocument:')
      expect(places).toHaveLength(1)
    },
    TIMEOUT,
  )

  // A preview's caption may be white space alone where its values are not yet read (0100): it names no signer, nobody signs it, and
  // its rule is drawn with nothing under it, as the runtime resolves it. A final render's place, which names its signer, is refused
  // so (above).
  test(
    'a preview draws a place whose caption is white space alone, its rule and nothing under it',
    async () => {
      const { signer: _none, ...preview } = place('tenant-signs', 'tenant', ' ')
      const { places } = await landed(documentOf('previewed', [paragraph('Signed in Zürich'), preview]))
      expect(places).toEqual([])
    },
    TIMEOUT,
  )

  // A report without a place reports none, and is the PDF it always was.
  test(
    'a document without a place reports none',
    async () => {
      const { places } = await landed(documentOf('none', [paragraph('Nothing to sign')]))
      expect(places).toEqual([])
    },
    TIMEOUT,
  )
})

describe('a place that cannot be drawn whole is refused, never clipped', () => {
  const refusal = async (document: ResolvedDocument): Promise<RenderRefusal> => {
    const error: unknown = await renderPdfWithPlaces(document, { maxPages: 20 }).catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(RenderRefusal)
    return error as RenderRefusal
  }

  // Wider than the column it stands in, its rule would run into the next column, or past the page's edge.
  test(
    'a place wider than its column',
    async () => {
      const columns: Block = {
        kind: 'columns',
        columns: [
          { width: 100, blocks: [place('tenant-signs', 'tenant', 'Tenant')] },
          { width: 'fill', blocks: [paragraph('Beside')] },
        ],
      }
      expect(await refusal(documentOf('wide', [columns]))).toMatchObject({ code: 'content-too-large', subject: 'tenant-signs' })
    },
    TIMEOUT,
  )

  // Taller than the body, its rule and caption would print past the page's foot, or nowhere: a box that is, refused before anything is
  // laid out, and a box that fits with a caption that takes it past the body, which only the body's pass measures.
  test(
    'a place taller than the body, by its box or by its caption',
    async () => {
      expect(await refusal(documentOf('tall', [place('tenant-signs', 'tenant', 'Tenant', { height: BODY_HEIGHT })]))).toMatchObject({
        code: 'content-too-large',
        subject: 'tenant-signs',
      })
      const captioned = await refusal(documentOf('captioned', [place('tenant-signs', 'tenant', 'Tenant', { height: BODY_HEIGHT - 5 })]))
      expect({ code: captioned.code, subject: captioned.subject }).toEqual({ code: 'content-too-large', subject: 'tenant-signs' })
      expect(captioned.message).toMatch(/^the signing place tenant-signs is [\d.]+ pt tall; a page's body is/)
    },
    TIMEOUT,
  )

  // report-spec refuses a place in a page region; a document put together otherwise is refused for where it stands: the region prints on
  // every page, or before the pages are counted, and a place there would be many places, or none pdfmake drew in the body.
  test(
    'a place in a page region',
    async () => {
      const footed = { ...documentOf('footer', []), pageFooter: [place('tenant-signs', 'tenant', 'Tenant')] }
      expect(await refusal(footed)).toMatchObject({ code: 'unsupported', subject: 'tenant-signs' })
    },
    TIMEOUT,
  )

  // A document put together otherwise than report-spec reads a place: a box of no size would put a tab nowhere, a mark the renderer does
  // not know a tab of a kind nobody asked for, a signer that is not a field key -- not text, empty, a person's name -- a role no report
  // could name and no host maps; a page field in its caption has no value outside the page regions, and a run set off the line prints
  // beside a run on the line alone (0061). Each refused, naming the place.
  test(
    'a place the renderer cannot print as it is written',
    async () => {
      const malformed: readonly [Partial<SigningPlace>, RegExp][] = [
        [{ width: 0 }, /is 0 × 36 pt/],
        [{ height: Number.NaN }, /is 180 × NaN pt/],
        [{ mark: 'initials' as SigningPlace['mark'] }, /asks for a mark 'initials'/],
        [{ signer: 7 as unknown as string }, /names a signer that is a number, which is no field key/],
        [{ signer: '' }, /names a signer '', which is no field key/],
        [{ signer: 'Anna Muster' }, /names a signer 'Anna Muster', which is no field key/],
        [{ caption: [{ field: 'pageNumber' }] as unknown as SigningPlace['caption'] }, /prints a page field in its caption/],
        [{ caption: [{ text: 'Signed', baseline: 'superscript' }] }, /below or above the line/],
        [{ caption: [] }, /has no caption/],
        [{ caption: [{ text: ' ' }, { text: '\u00A0' }] }, /names its signer and its caption prints nothing but white space/],
        [{ caption: [{ text: '\u200B' }] }, /names its signer and its caption prints nothing but white space and characters that show as nothing/],
      ]
      for (const [more, message] of malformed) {
        const refused = await refusal(documentOf('malformed', [place('tenant-signs', 'tenant', 'Tenant', more)]))
        expect({ code: refused.code, subject: refused.subject }, String(message)).toEqual({ code: 'unsupported', subject: 'tenant-signs' })
        expect(refused.message).toMatch(message)
      }
    },
    TIMEOUT,
  )

  // A host keys each place by its id: two places of one id would be two tabs a host cannot tell apart, one of them sent where the other
  // stands. report-spec refuses a component id twice; a document put together otherwise is refused, naming the id, wherever the second
  // stands -- in a block, or beside a preview's place, which names no signer.
  test(
    'two places of one id',
    async () => {
      const { signer: _none, ...preview } = place('tenant-signs', 'tenant', 'Tenant')
      for (const second of [place('tenant-signs', 'owner', 'Owner'), preview]) {
        const refused = await refusal(documentOf('twice', [place('tenant-signs', 'tenant', 'Tenant'), { kind: 'keepTogether', blocks: [second] }]))
        expect({ code: refused.code, subject: refused.subject }).toEqual({ code: 'unsupported', subject: 'tenant-signs' })
        expect(refused.message).toMatch(/the signing place tenant-signs stands twice in the document/)
      }
    },
    TIMEOUT,
  )

  // An invoice is signed by none of its parties (0071): a Factur-X's invoice is the XML its PDF/A-3b embeds, and an XRechnung's PDF is
  // its labelled copy. A document put together by hand -- the e-invoice gate's variants lay a sample's e-invoice on another -- is refused
  // as the validator refuses the report, by `pdfa-check.ts`, naming the place.
  test(
    'a place beside an e-invoice, a Factur-X or an XRechnung’s copy',
    async () => {
      const signed = documentOf('invoice', [paragraph('Invoice'), { kind: 'keepTogether', blocks: [place('tenant-signs', 'tenant', 'Tenant')] }])
      for (const document of [invoiced(signed), copied(signed)]) {
        const refused = await refusal(document)
        expect(refused).toMatchObject({ code: 'unsupported', subject: 'tenant-signs' })
        expect(refused.message).toMatch(/signed by none of its parties/)
      }
      await expect(renderPdf(invoiced(signed), { maxPages: 20 })).rejects.toMatchObject({ code: 'unsupported', subject: 'tenant-signs' })
    },
    TIMEOUT,
  )
})
