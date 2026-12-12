import {
  drawingsOn,
  FLAT_HANDOVER,
  FLAT_HANDOVER_SUBMISSION_V1,
  HANDOVER_BOX,
  HANDOVER_JPEG_WRITTEN,
  HANDOVER_METADATA,
  placeProblems,
  placesOf,
  readPdf,
  readPdfObjects,
  regionsOn,
  starterImages,
  verify,
  verifyInk,
  type PdfPage,
  type ReadPdf,
} from '@formancy/report-corpus'
import { resolveReport, type Block, type ReportData, type ResolvedDocument } from '@formancy/report-runtime'
import { describe, expect, test } from 'vitest'
import { renderPdf, renderPdfWithPlaces } from './node.js'
import { fixtureOf, normalise, TIMEOUT, type Stated } from './testing/documents.js'
import { pageLines } from './testing/lines.js'

/**
 * The flat handover starter (0073), end to end: the report generated from
 * the handover form's version 1 and finished by report-core's commands,
 * resolved by the runtime against the handover the bridge read, rendered
 * by pdfmake and proved on the PDF it produced, read back with PDF.js
 * (0003). Its defects grouped by room in the order of their references,
 * each room's heading on the page of its first two (0059); page 1's own
 * header and the running header from page 2 (0060); the tenant's mark as
 * the drawing of its strokes and the photos from the bytes the host handed
 * over (0070); and the owner's two places where the renderer says they
 * landed (0071). The groups' order is worked out here from the data, with
 * Intl's collation for the starter's locale, not by the runtime.
 */

const CREATED = '2026-11-30T08:00:00Z'
const { report, data } = FLAT_HANDOVER
const header = data.header as Readonly<Record<string, unknown>>
const rows = data.detail as readonly Readonly<Record<string, string>>[]

/** `data` resolved in a final render with the starters' images, failing the test where it is refused. */
function resolved(handover: ReportData = data): ResolvedDocument {
  const outcome = resolveReport(report, handover, { mode: 'final', parameters: FLAT_HANDOVER.parameters, images: starterImages, creationDate: CREATED })
  if (!outcome.ok) throw new Error(`refused: ${outcome.errors.map((error) => `${error.stage} ${error.code} ${error.path} ${error.message}`).join('; ')}`)
  expect(outcome.warnings).toEqual([])
  return outcome.document
}

async function printed(document: ResolvedDocument): Promise<{ readonly bytes: Uint8Array; readonly pdf: ReadPdf }> {
  const bytes = await renderPdf(document, { maxPages: 10 })
  return { bytes, pdf: await readPdf(bytes) }
}

/** The starter's data with `answers` laid over its header. */
const answering = (answers: Readonly<Record<string, unknown>>): ReportData => ({ ...data, header: { ...header, ...answers } })

/** The number of the page a line starting with `words`, as whole words, is first printed on; 0 when none is. */
const pageWith = (pdf: ReadPdf, words: string): number =>
  pdf.pages.find((page) => pageLines(page).some((line) => ` ${line.text} `.startsWith(` ${normalise(words)} `)))?.number ?? 0

/** Each room, in the order the table's groups come, with its defects' references in the order of the references. */
function groups(): [string, string[]][] {
  const collator = new Intl.Collator('de-CH')
  const byRef = [...rows].sort((a, b) => collator.compare(a['ref'] ?? '', b['ref'] ?? ''))
  const rooms = [...new Set(byRef.map((row) => row['room'] ?? ''))].sort(collator.compare)
  return rooms.map((room) => [room, byRef.filter((row) => row['room'] === room).map((row) => row['ref'] ?? '')])
}

/** The defects' table's rows without the count each group's heading is kept with: the rule before 0059, each heading kept with its first row alone. */
const unkept = (blocks: readonly Block[]): Block[] =>
  blocks.map((block) => (block.kind === 'table' ? { ...block, rows: block.rows.map(({ keepWithRows: _kept, ...row }) => row) } : block))

/** The page the tenant signs on: the page that prints the signature's line. */
const signedOn = (pdf: ReadPdf): PdfPage => pdf.pages[pageWith(pdf, 'Unterschrift Mieterin oder Mieter:') - 1] as PdfPage

/** The mark's box, as the generator sizes it (0070). */
const MARK_BOX = { width: 180, height: 60 } as const

/** The mark's stroke, in the version's units: what the bridge draws it with (0070). */
const STROKE = 4

/** The mark's viewBox: the version's box widened by half its stroke on every side. */
const VIEW_BOX = [-STROKE / 2, -STROKE / 2, HANDOVER_BOX[0] + STROKE, HANDOVER_BOX[1] + STROKE] as const

/** How much the mark is scaled into its box: `contain`, the smaller of the two sides' scales. */
const MARK_SCALE = Math.min(MARK_BOX.width / VIEW_BOX[2], MARK_BOX.height / VIEW_BOX[3])

/** Where a point of the mark lands on the page: its viewBox drawn `contain` in the box, centred, as svg-to-pdfkit draws a viewBox xMidYMid meet. */
function onPage(box: { readonly x: number; readonly top: number }, point: readonly [number, number]): [number, number] {
  const left = box.x + (MARK_BOX.width - VIEW_BOX[2] * MARK_SCALE) / 2
  const top = box.top + (MARK_BOX.height - VIEW_BOX[3] * MARK_SCALE) / 2
  return [left + (point[0] - VIEW_BOX[0]) * MARK_SCALE, top + (point[1] - VIEW_BOX[1]) * MARK_SCALE]
}

/** How far a point of the drawn mark may stand from where `onPage` puts it: report-forms' `pdf.test.ts` measured 0.0013 pt at the most, and allows a hundredth. */
const MARK_TOLERANCE = 0.01

/** The photos' box, as the generator lays them out two to a row (0070). */
const PHOTO_BOX = { width: 234.94, height: 176.2 } as const

/** A photo of `pixels` drawn `contain` in its box, to the hundredth of a point. */
const contained = (pixels: readonly [number, number]): number[] => {
  const scale = Math.min(PHOTO_BOX.width / pixels[0], PHOTO_BOX.height / pixels[1])
  return [Math.round(pixels[0] * scale * 100) / 100, Math.round(pixels[1] * scale * 100) / 100]
}

const hundredths = (value: number): number => Math.round(value * 100) / 100

/** Whether `bytes` holds `part`, byte for byte, at some offset. */
const holds = (bytes: Uint8Array, part: readonly number[]): boolean => bytes.some((_, at) => part.every((byte, index) => bytes[at + index] === byte))

describe('the flat handover', () => {
  // A defect printed twice, left out, under another room's heading or out
  // of the order of its reference would hand the owner a list of the flat
  // that is not the tenant's. So on the PDF: every row once and in its
  // place by the corpus's `verify`, on two pages, and each room's heading
  // followed by its own defects, the rooms in the order Intl collates them
  // for Swiss German and the defects in the order of their references.
  test(
    'prints every defect once, under its room’s heading, the rooms in their order and each room’s defects by reference',
    async () => {
      const document = resolved()
      const { pdf } = await printed(document)
      // The keys are the references, in the order the groups print them: a room's name is printed by its heading and again in its column, on every row of the room.
      const stated: Stated = {
        minPagesExpected: 2,
        maxPagesExpected: 2,
        keys: groups().flatMap(([, refs]) => refs),
        exactText: [`Adresse: ${String(header['address'])}`, `Fotos: ${String(header['photos'])}`],
      }
      expect(verify(fixtureOf('flat-handover', document, stated), pdf)).toEqual([])
      const rooms = new Set(groups().map(([room]) => room))
      const read = pdf.pages
        .flatMap((page) => pageLines(page))
        .map((line) => line.text)
        .flatMap((text) => (rooms.has(text) ? [text] : /^M-\d\d /.test(text) ? [text.split(' ').slice(0, 2).join(' ')] : []))
      expect(read).toEqual(groups().flatMap(([room, refs]) => [room, ...refs.map((ref) => `${ref} ${room}`)]))
    },
    TIMEOUT,
  )

  // Each room's heading stands on the page of its first two defects. The
  // bedroom's falls at the foot of page 1, where its first defect would
  // fit under it and its second would not: kept with two, the heading and
  // both start page 2. With the count taken out of the resolved document,
  // the rule before 0059, the same heading stands on page 1 with one
  // defect under it: so the page end the starter is to show is really
  // met, and a count the renderer ignored would fail here.
  test(
    'keeps each room’s heading on the page of its first two defects, the bedroom’s moved with them to page 2',
    async () => {
      const document = resolved()
      const { pdf } = await printed(document)
      const pagesOf = (printedPdf: ReadPdf, room: string, refs: readonly string[]): number[] =>
        [room, ...refs.slice(0, 2).map((ref) => `${ref} ${room}`)].map((words) => pageWith(printedPdf, words))
      for (const [room, refs] of groups()) {
        const pages = pagesOf(pdf, room, refs)
        expect(new Set(pages).size, room).toBe(1)
      }
      const [room, refs] = groups().find(([each]) => each === 'Schlafzimmer') ?? ['', []]
      expect(pagesOf(pdf, room, refs)).toEqual([2, 2, 2])
      expect(pagesOf((await printed({ ...document, body: unkept(document.body) })).pdf, room, refs)).toEqual([1, 1, 2])
    },
    TIMEOUT,
  )

  // Page 1 opens with the title and the flat, and page 2 with the running
  // line naming the flat and the page (0060): the running line on page 1
  // would print above the title, and the title on page 2 would read as a
  // second handover.
  test(
    'prints page 1’s own header on page 1 and the running header on page 2 alone',
    async () => {
      const document = resolved()
      const { pdf } = await printed(document)
      const expected = fixtureOf('flat-handover', document, { maxPagesExpected: 2 }).expect
      const flat = `${String(header['address'])}, ${String(header['floor'])}`
      const running = `Wohnungsübergabe · ${String(header['address'])} · Seite 2`
      expect([regionsOn(expected, 1).own, regionsOn(expected, 1).headerLines, regionsOn(expected, 2).own]).toEqual([true, ['Wohnungsübergabe', flat], false])
      const [first, second] = pdf.pages.map((page) => pageLines(page).map((line) => line.text))
      expect(first?.slice(0, 2)).toEqual(['Wohnungsübergabe', flat])
      expect(first?.some((line) => line.startsWith('Wohnungsübergabe ·'))).toBe(false)
      expect(second?.[0]).toBe(running)
      expect([second?.includes('Wohnungsübergabe'), second?.includes(flat)]).toEqual([false, false])
    },
    TIMEOUT,
  )

  // The tenant's mark is the drawing of their strokes (0070): one path,
  // stroked, a subpath for each stroke through its very points mapped into
  // the box, as report-forms' `pdf.test.ts` holds one -- so it is known by
  // the strokes the tenant drew, not by its size alone -- and nothing of
  // it painted in the band around its box.
  test(
    'draws the tenant’s mark as their strokes, subpath by subpath, and nothing around it',
    async () => {
      const document = resolved()
      const { bytes, pdf } = await printed(document)
      expect(await verifyInk(fixtureOf('flat-handover', document, { maxPagesExpected: 2 }), bytes)).toEqual([])
      const page = signedOn(pdf)
      const [mark, ...others] = drawingsOn(page)
      expect(others).toEqual([])
      expect([mark?.box[2], mark?.box[3], mark?.paints]).toEqual([MARK_BOX.width, MARK_BOX.height, ['#000000']])
      const clip = page.clips.findIndex((box) => Math.abs(box.x - (mark?.box[0] ?? 0)) < 0.01 && Math.abs(box.top - (mark?.box[1] ?? 0)) < 0.01)
      const painted = page.paths.filter((each) => each.clip === clip)
      const strokes = (FLAT_HANDOVER_SUBMISSION_V1.data['signature'] as { readonly drawn: readonly (readonly (readonly [number, number])[])[] }).drawn
      const through = strokes.map((stroke) => stroke.map((point) => onPage({ x: mark?.box[0] ?? 0, top: mark?.box[1] ?? 0 }, point)))
      expect([painted.length, painted[0]?.paint, painted[0]?.fill, painted[0]?.subpaths.map((subpath) => subpath.length)]).toEqual([
        1,
        'stroke',
        undefined,
        through.map((points) => points.length),
      ])
      const off = (painted[0]?.subpaths ?? []).flatMap((subpath, index) =>
        subpath.map((point, at) => Math.hypot(point[0] - (through[index]?.[at]?.[0] ?? NaN), point[1] - (through[index]?.[at]?.[1] ?? NaN))),
      )
      expect(Math.max(...off)).toBeLessThan(MARK_TOLERANCE)
    },
    TIMEOUT,
  )

  // Each photo is an image object of its own box, the two PNGs known by
  // their sizes, the JPEG's stream the very bytes the bridge wrote again,
  // which hold nothing of where it was taken (0070); and the line that
  // counts them prints on their page, every photo's top below that whole
  // line, its descent included. A photo drawn at another size, or a JPEG
  // embedded as the tablet stored it, would print what the owner was not
  // to see; a count printed under its photos, or on another page, would
  // count what the reader has already passed.
  test(
    'prints each photo as an image object of its box, the JPEG as the bridge’s bytes with no position, under the line that counts them',
    async () => {
      const { bytes, pdf } = await printed(resolved())
      const page = signedOn(pdf)
      const count = pageLines(page).find((line) => line.text === 'Fotos: 3')
      if (count === undefined) throw new Error(`"Fotos: 3" is not printed on page ${page.number}, the photos' page`)
      expect(page.images.filter((each) => each.top < count.bottom).map((each) => [hundredths(each.top), hundredths(count.bottom)])).toEqual([])
      expect(page.images.map((each) => [hundredths(each.width), hundredths(each.height)])).toEqual([
        contained([64, 48]),
        contained([48, 64]),
        contained([48, 32]),
      ])
      const objects = (await readPdfObjects(bytes)).images
      expect(objects.map((each) => [each.width, each.height, each.filters])).toEqual([
        [64, 48, ['FlateDecode']],
        [48, 64, ['FlateDecode']],
        [48, 32, ['DCTDecode']],
      ])
      const stream = objects[2]?.stream ?? new Uint8Array()
      expect([...stream]).toEqual([...HANDOVER_JPEG_WRITTEN])
      expect([holds(stream, HANDOVER_METADATA.gpsTag), holds(stream, HANDOVER_METADATA.xmp), holds(stream, [0xff, 0xe1])]).toEqual([false, false, false])
    },
    TIMEOUT,
  )

  // The owner signs and dates later, on the paper or through a service
  // that reads where (0071): the places the renderer reports are held to
  // their rules and their captions on the PDF it returned, both on its
  // last page, beside each other under the tenant's mark -- on the mark's
  // page, which is held first, since a top compared across two pages says
  // nothing of which stands under which.
  test(
    'reports the owner’s two places where their rules and captions stand, on the last page under the tenant’s mark',
    async () => {
      const document = resolved()
      const { pdf: bytes, places } = await renderPdfWithPlaces(document, { maxPages: 10 })
      const pdf = await readPdf(bytes)
      expect(placeProblems(pdf, places, placesOf(document.body))).toEqual([])
      expect(places.map(({ id, signer, mark, page }) => [id, signer, mark, page])).toEqual([
        ['owner-signature', 'owner', 'signature', pdf.pages.length],
        ['owner-date', 'owner', 'date', pdf.pages.length],
      ])
      const signed = signedOn(pdf)
      const [mark, ...others] = drawingsOn(signed)
      expect([signed.number, mark === undefined, others.length]).toEqual([pdf.pages.length, false, 0])
      expect(places.every((place) => place.box.top > (mark?.box[1] ?? Infinity) + MARK_BOX.height)).toBe(true)
      expect(places[0]?.box.top).toBe(places[1]?.box.top)
    },
    TIMEOUT,
  )

  // A typed signature prints the name on its line and no drawing: the
  // mark's box is hidden (0070). The starter's data with its third photo
  // taken out -- its count 2 and its third place null, as the bridge reads
  // a handover of two -- prints two, and leaves no empty box where the
  // third would stand: the line under the photos follows their row. Both
  // are the starter's data edited here, not submissions read through the
  // bridge, which report-forms' tests read.
  test(
    'prints a typed name and no drawing, and two photos as two with no empty box after them',
    async () => {
      const typed = (await printed(resolved(answering({ signature_drawn: null, signature_typed: 'Jonas Brändli' })))).pdf
      const page = signedOn(typed)
      expect(pageLines(page).map((line) => line.text)).toContain('Unterschrift Mieterin oder Mieter: Jonas Brändli')
      expect(drawingsOn(page)).toEqual([])

      const two = (await printed(resolved(answering({ photos: '2', photos_3: null })))).pdf
      const photos = signedOn(two)
      expect(pageLines(photos).map((line) => line.text)).toContain('Fotos: 2')
      expect(photos.images.map((each) => [hundredths(each.width), hundredths(each.height)])).toEqual([contained([64, 48]), contained([48, 64])])
      const foot = Math.max(...photos.images.map((each) => each.top + each.height))
      const next = pageLines(photos).find((line) => line.top >= foot)
      expect(next?.text).toBe('Unterschrift Mieterin oder Mieter:')
      expect((next?.top ?? Infinity) - foot).toBeLessThan(PHOTO_BOX.height / 10)
    },
    TIMEOUT,
  )
})
