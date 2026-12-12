import {
  drawingsOn,
  encodePng,
  expectation,
  readPdf,
  readPdfObjects,
  SITE_VISIT_HIGH,
  SITE_VISIT_REPORT,
  SITE_VISIT_SUBMISSION_V1,
  SITE_VISIT_V1,
  SITE_VISIT_V2,
  verify,
  verifyInk,
} from '@formancy/report-corpus'
import type { PdfPage, PdfTextItem } from '@formancy/report-corpus'
import { renderPdf } from '@formancy/report-render-pdf'
import { resolveReport } from '@formancy/report-runtime'
import type { Component, ReportDefinition } from '@formancy/report-spec'
import { schemaHash } from '@formancy/spec'
import { describe, expect, test } from 'vitest'
import { readSubmission } from './read.js'
import type { SubmissionRead } from './read.js'
import { answers, field, formOf, lookupOf, photoJpeg, reportOf, stored, SUBMISSION, WHERE } from './test-support.js'

/**
 * A reprint of a form's submission uses the labels of the version that
 * collected it, never today's (plan 12.2), proved on the PDF it produced,
 * read back with PDF.js (0003) -- not on the data handed over, and not on
 * the document the renderer was given.
 */

/** Long enough for a render on a runner busy with other suites; one that hangs still fails. */
const TIMEOUT = 120_000

/** The items printed on the line of `item`, on its page: their tops within half a point. */
const lineOf = (items: readonly PdfTextItem[], item: PdfTextItem): string[] =>
  items.filter((other) => Math.abs(other.top - item.top) < 0.5).map((other) => other.text.trim())

describe('a submission printed', () => {
  // The site visit's version 2 rewrote the label of a high severity,
  // "Hoch" to "Kritisch". A version-1 visit, read against version 1 and
  // printed, prints "Hoch" on every finding of high severity and
  // "Kritisch" nowhere; every finding is a row, in place, with the
  // header above the table and the total under it (the corpus's checks);
  // and the manifest kept beside the PDF names the version by the hash the
  // bridge computed, version 1's and not version 2's.
  test(
    'prints a version-1 visit with version 1’s labels, every finding a row, and names version 1 in its manifest',
    async () => {
      const read = readSubmission(SITE_VISIT_REPORT, { form: SITE_VISIT_V1, submission: SITE_VISIT_SUBMISSION_V1 })
      if (!read.ok) throw new Error(`refused: ${JSON.stringify(read.errors)}`)
      const resolution = resolveReport(SITE_VISIT_REPORT, read.data, { mode: 'final', creationDate: '2026-10-22T08:00:00Z', timeZone: 'Europe/Zurich' })
      if (!resolution.ok) throw new Error(`refused: ${JSON.stringify(resolution.errors)}`)
      expect(resolution.manifest.source).toEqual({
        provider: 'formancy-form',
        submissions: [{ id: SITE_VISIT_SUBMISSION_V1.id, form: 'site-visit', formHash: schemaHash(SITE_VISIT_V1) }],
      })
      expect(schemaHash(SITE_VISIT_V1)).not.toBe(schemaHash(SITE_VISIT_V2))

      const pdf = await readPdf(await renderPdf(resolution.document, { maxPages: 10 }))
      const stated = {
        maxPagesExpected: 2,
        exactText: ['Ergebnis: Reparaturen nötig (repair)', 'Sicherheit: Mittel', 'Dach geprüft', 'Inspektor: Anna Schär, Ausweis BE-4471'],
      }
      expect(
        verify(
          {
            id: 'site-visit-v1',
            title: 'A version-1 site visit',
            document: resolution.document,
            maxPages: 10,
            expect: expectation(resolution.document, stated),
          },
          pdf,
        ),
      ).toEqual([])

      const items = pdf.pages.flatMap((page) => page.items.map((item) => ({ ...item, top: item.top + page.number * 10_000 })))
      const findings = (SITE_VISIT_SUBMISSION_V1.data['findings'] as readonly { readonly ref: string; readonly severity: string }[]).map(({ ref }) => {
        const key = items.find((item) => item.text.trim() === ref)
        return [ref, key === undefined ? [] : lineOf(items, key)] as const
      })
      for (const [ref, line] of findings) {
        const severity = (SITE_VISIT_SUBMISSION_V1.data['findings'] as readonly { readonly ref: string; readonly severity: string }[]).find(
          (finding) => finding.ref === ref,
        )?.severity
        expect(line, ref).toContain(severity === 'high' ? SITE_VISIT_HIGH.v1 : 'Niedrig')
      }
      expect(items.filter((item) => item.text.trim() === SITE_VISIT_HIGH.v1)).toHaveLength(4)
      expect(items.some((item) => item.text.includes(SITE_VISIT_HIGH.v2))).toBe(false)
    },
    TIMEOUT,
  )
})

/** A visit's photos, of a field that takes four, and its signature, in a box of three by one. */
const SIGNED_FORM = formOf([
  { key: 'photos', type: 'file', accept: ['image/png', 'image/jpeg'], maxItems: 4 },
  { key: 'sign', type: 'signature', box: [600, 200] },
])

/** A box for each photo: 160 by 120, four by three. */
const PHOTO_BOX = { width: 160, height: 120 } as const

/** The mark's box: 300 by 100, half the version's box, so the mapping from its points is a scale and not the identity. */
const MARK_BOX = { width: 300, height: 100 } as const

const image = (id: string, field: string, box: { readonly width: number; readonly height: number }): Component => ({
  id,
  kind: 'image',
  source: { kind: 'field', field: { dataset: 'header', field } },
  ...box,
  fit: 'contain',
})

/** A report of the visit's signature, drawn and typed, its four photos' places and their count, each image in a box of its own. */
const SIGNED_REPORT: ReportDefinition = {
  ...reportOf({
    header: answers(
      field('mark', 'image', 'sign', { member: 'drawn' }),
      field('name', 'string', 'sign', { member: 'typed' }),
      ...[1, 2, 3, 4].map((place) => field(`photo${place}`, 'image', 'photos', { member: String(place) })),
      field('count', 'integer', 'photos', { member: 'count' }),
    ),
  }),
  regions: {
    reportHeader: [],
    pageHeader: [],
    body: [
      {
        id: 'signed',
        kind: 'text',
        content: [
          { kind: 'text', text: 'Signed: ' },
          { kind: 'field', field: { dataset: 'header', field: 'name' } },
        ],
      },
      // Room for the lines' ink above and below, which `verifyInk` would otherwise find in the band around the mark.
      { id: 'gap', kind: 'spacer', height: 6 },
      image('mark-image', 'mark', MARK_BOX),
      { id: 'gap-after', kind: 'spacer', height: 6 },
      {
        id: 'counted',
        kind: 'text',
        content: [
          { kind: 'text', text: 'Photos: ' },
          { kind: 'field', field: { dataset: 'header', field: 'count' } },
        ],
      },
      ...[1, 2, 3, 4].map((place) => image(`photo-${place}`, `photo${place}`, PHOTO_BOX)),
    ],
    pageFooter: [],
    summary: [],
  },
}

/** Three photos a visit attached, each known by its pixel size: a PNG of four by three, which fills its box, an upright PNG and a square JPEG a phone wrote, its Exif block saying where it was taken. */
const PHOTOS = { wide: encodePng(40, 30, (x, y) => [x * 6, y * 8, 90]), tall: encodePng(30, 40, () => [20, 140, 60]), phone: photoJpeg() }
const FILES = [stored('wide', PHOTOS.wide), stored('tall', PHOTOS.tall), stored('phone', PHOTOS.phone, { contentType: 'image/jpeg', name: 'phone.jpg' })]

/** A visit of `data` read against the form, its photos handed over by storage key. */
function visit(data: Record<string, unknown>): Extract<SubmissionRead, { ok: true }> {
  const read = readSubmission(SIGNED_REPORT, { form: SIGNED_FORM, submission: { id: SUBMISSION, data } }, { files: lookupOf(PHOTOS).lookup })
  if (!read.ok) throw new Error(`refused: ${JSON.stringify(read.errors)}`)
  return read
}

/** The PDF of `read`, its images from the read's own lookup, and what the corpus expects of it. */
async function printedVisit(read: Extract<SubmissionRead, { ok: true }>, id: string) {
  const resolution = resolveReport(SIGNED_REPORT, read.data, {
    mode: 'final',
    creationDate: '2026-12-11T08:00:00Z',
    timeZone: 'Europe/Zurich',
    images: read.images,
  })
  if (!resolution.ok) throw new Error(`refused: ${JSON.stringify(resolution.errors)}`)
  const bytes = await renderPdf(resolution.document, { maxPages: 2 })
  const fixture = { id, title: id, document: resolution.document, maxPages: 2, expect: expectation(resolution.document, { maxPagesExpected: 1 }) }
  const pdf = await readPdf(bytes)
  return { bytes, fixture, pdf, page: pdf.pages[0] as PdfPage, manifest: resolution.manifest }
}

/** The mark's viewBox: the version's box of 600 by 200 widened by half its stroke of 4 on every side. */
const VIEW_BOX = [-2, -2, 604, 204] as const

/** How much the mark is scaled into its box: `contain`, the smaller of the two sides' scales. */
const MARK_SCALE = Math.min(MARK_BOX.width / VIEW_BOX[2], MARK_BOX.height / VIEW_BOX[3])

/**
 * Where a point of the mark lands on the page: the mark's viewBox is the
 * version's box widened by half its stroke, 4 units, on every side, and
 * is drawn `contain` in the image's box, centred, as svg-to-pdfkit draws
 * a viewBox xMidYMid meet.
 */
function onPage(box: { readonly x: number; readonly top: number }, point: readonly [number, number]): [number, number] {
  const left = box.x + (MARK_BOX.width - VIEW_BOX[2] * MARK_SCALE) / 2
  const top = box.top + (MARK_BOX.height - VIEW_BOX[3] * MARK_SCALE) / 2
  return [left + (point[0] - VIEW_BOX[0]) * MARK_SCALE, top + (point[1] - VIEW_BOX[1]) * MARK_SCALE]
}

/** Whether `bytes` holds `part`, byte for byte, at some offset. */
const holds = (bytes: Uint8Array, part: readonly number[]): boolean => bytes.some((_, at) => part.every((byte, index) => bytes[at + index] === byte))

/** The two points' distance, in points. */
const distance = (a: readonly [number, number], b: readonly [number, number]): number => Math.hypot(a[0] - b[0], a[1] - b[1])

/**
 * How far a point of the drawn mark may stand from where `onPage` puts it,
 * in points: PDF.js hands a path over as 32-bit floats, and the drawing's
 * numbers pass through svg-to-pdfkit's matrix. Measured at 0.0013 pt at
 * the most on 11 December 2026, and allowed a hundredth.
 */
const MARK_TOLERANCE = 0.01

describe('a signature and photos printed', () => {
  // A form's signature and photos print as images of the header (0070),
  // proved on the PDF (0003). The mark is painted inside the clip of its
  // image's box: its strokes one path, stroked and not filled, a subpath
  // for each through its very points mapped into the box -- so it is
  // known by its strokes, not by its size alone -- and a stroke of one
  // point the dot of its round cap, which svg-to-pdfkit fills, a circle as
  // wide as the stroke on the point; nothing is painted in the band around
  // it. Each photo is an image object of its own box, the
  // PNGs known by their sizes, the JPEG's stream the very bytes the bridge
  // returned, which hold no Exif block and no comment of where it was
  // taken; the place past the three attached prints nothing. The manifest
  // names the version by its hash.
  test(
    'prints the mark as its own strokes, each photo as an image object of its box, the JPEG as the bridge’s bytes',
    async () => {
      const strokes = [
        [
          [20, 20],
          [300, 150],
          [580, 40],
        ],
        [
          [100, 180],
          [150, 170],
        ],
        [[400, 180]],
      ] as const
      const read = visit({ photos: FILES, sign: { drawn: strokes } })
      const { bytes, fixture, pdf, page, manifest } = await printedVisit(read, 'signed-visit')
      expect(manifest.source).toEqual({ provider: 'formancy-form', submissions: [{ id: SUBMISSION, form: 'site-visit', formHash: schemaHash(SIGNED_FORM) }] })
      expect(verify(fixture, pdf)).toEqual([])
      expect(await verifyInk(fixture, bytes)).toEqual([])

      const [mark, ...others] = drawingsOn(page)
      expect(others).toEqual([])
      expect([mark?.box[2], mark?.box[3], mark?.paints]).toEqual([300, 100, ['#000000']])
      const clip = page.clips.findIndex((box) => Math.abs(box.x - (mark?.box[0] ?? 0)) < 0.01 && Math.abs(box.top - (mark?.box[1] ?? 0)) < 0.01)
      const painted = page.paths.filter((each) => each.clip === clip)
      const box = { x: mark?.box[0] ?? 0, top: mark?.box[1] ?? 0 }
      // The strokes of more than one point: one stroked path, not filled, a subpath each through its very points.
      const lines = painted.filter((each) => each.paint === 'stroke')
      const through = strokes.filter((stroke) => stroke.length > 1).map((stroke) => stroke.map((point) => onPage(box, point)))
      expect([lines.length, lines[0]?.fill, lines[0]?.subpaths.map((subpath) => subpath.length)]).toEqual([
        1,
        undefined,
        through.map((points) => points.length),
      ])
      const off = (lines[0]?.subpaths ?? []).flatMap((subpath, index) => subpath.map((point, at) => distance(point, through[index]?.[at] ?? [NaN, NaN])))
      expect(Math.max(...off)).toBeLessThan(MARK_TOLERANCE)
      // A stroke of one point, a line of no length in the SVG, is the dot of its round cap, which svg-to-pdfkit fills: a circle as wide as the stroke, on the point.
      const dots = painted.filter((each) => each.paint === 'fill')
      const stroke = 4 * MARK_SCALE
      expect(
        dots.map((dot) => [
          distance([dot.x + dot.width / 2, dot.top + dot.height / 2], onPage(box, [400, 180])) < MARK_TOLERANCE,
          Math.abs(dot.width - stroke) < MARK_TOLERANCE && Math.abs(dot.height - stroke) < MARK_TOLERANCE,
          dot.stroke,
        ]),
      ).toEqual([[true, true, undefined]])
      expect(painted).toHaveLength(2)

      // The PNGs at their boxes, each by its own proportions, drawn `contain` and centred; the JPEG, square, as high as its box.
      const contained = (pixels: readonly [number, number]): number[] => {
        const scale = Math.min(PHOTO_BOX.width / pixels[0], PHOTO_BOX.height / pixels[1])
        return [Math.round(pixels[0] * scale * 100) / 100, Math.round(pixels[1] * scale * 100) / 100]
      }
      expect(page.images.map((each) => [Math.round(each.width * 100) / 100, Math.round(each.height * 100) / 100])).toEqual([
        contained([40, 30]),
        contained([30, 40]),
        contained([8, 8]),
      ])
      const returned = read.images(read.data.header?.['photo3'] as { readonly asset: string; readonly digest: string })
      const objects = (await readPdfObjects(bytes)).images
      const jpeg = objects.find((each) => each.filters.includes('DCTDecode'))
      const stream = jpeg?.stream ?? new Uint8Array()
      expect([stream.length > 0, [...stream]]).toEqual([true, [...(returned?.bytes ?? [])]])
      expect([holds(stream, WHERE.gpsTag), holds(stream, WHERE.comment), holds(stream, [0xff, 0xe1])]).toEqual([false, false, false])
      expect(objects.filter((each) => each.filters.includes('FlateDecode') && each.softMask === undefined).map((each) => [each.width, each.height])).toEqual(
        expect.arrayContaining([
          [40, 30],
          [30, 40],
        ]),
      )
    },
    TIMEOUT,
  )

  // A typed signature prints the name on its line and draws nothing in
  // the mark's box; an unsigned one prints neither, and holds no photo
  // either, the count's line saying none.
  test(
    'prints a typed name and draws no mark, and an unsigned visit neither',
    async () => {
      const typed = await printedVisit(visit({ photos: FILES.slice(0, 1), sign: { typed: 'Anna Muster' } }), 'typed-visit')
      expect(typed.page.items.map((item) => item.text.trim())).toContain('Signed: Anna Muster')
      expect([drawingsOn(typed.page), typed.page.images.length]).toEqual([[], 1])
      const unsigned = await printedVisit(visit({ photos: [], sign: { drawn: [[]] } }), 'unsigned-visit')
      expect(unsigned.page.items.map((item) => item.text.trim())).toEqual(['Signed:', 'Photos: 0'])
      expect([drawingsOn(unsigned.page), unsigned.page.images]).toEqual([[], []])
    },
    TIMEOUT,
  )
})
