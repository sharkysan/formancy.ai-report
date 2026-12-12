import { encodePng, pngOf } from '@formancy/report-corpus'
import { assetDigest, imageHeader, MAX_ASSET_BYTES, withoutImageMetadata } from '@formancy/report-spec'
import { schemaHash } from '@formancy/spec'
import { describe, expect, test } from 'vitest'
import { filesToRead } from './read.js'
import type { FileLookup, SubmissionRead } from './read.js'
import { answers, field, formOf, headerOf, lookupOf, photoJpeg, read, readData, refusals, reportOf, rowsOf, stored, SUBMISSION, WHERE } from './test-support.js'

/**
 * A form's photos, from the bytes the host hands over (0070): formancy
 * stores where a file went, never its bytes, so the host hands them over
 * through its lookup, the bridge fetching nothing; each is known by its
 * bytes, read whole by report-spec's readers, a JPEG written again without
 * its metadata, and pinned by its digest. The read's own lookup answers
 * exactly the images it returned.
 */

const FORM = formOf([
  { key: 'photos', type: 'file', accept: ['image/*'], maxItems: 4 },
  { key: 'rows', type: 'repeater', fields: [{ key: 'shots', type: 'file' }] },
])
const REPORT = reportOf({
  header: answers(
    field('first', 'image', 'photos', { member: '1' }),
    field('second', 'image', 'photos', { member: '2' }),
    field('count', 'integer', 'photos', { member: 'count' }),
  ),
})
const PNG = encodePng(12, 8, (x, y) => [x * 20, y * 30, 90])
const OTHER = encodePng(6, 10, () => [10, 200, 10])

/** The image a read returned for its field `id`, asked of the read's own lookup by the value it handed over. */
function imageOf(outcome: SubmissionRead, id: string): { readonly mediaType: string; readonly bytes: Uint8Array } {
  const value = headerOf(outcome)[id] as { readonly asset: string; readonly digest: string }
  if (!outcome.ok) throw new Error('refused')
  const answered = outcome.images(value)
  if (answered === undefined) throw new Error(`the read's lookup has no image for ${JSON.stringify(value)}`)
  return answered
}

/** A read of `photos` with the host's bytes `files`, by storage key. */
const readWith = (photos: unknown, files: FileLookup | Readonly<Record<string, Uint8Array>>): SubmissionRead =>
  read(REPORT, FORM, { photos }, { files: typeof files === 'function' ? files : lookupOf(files).lookup })

describe('a photo', () => {
  // A browser says what a file is from its name, and a person names a
  // file as they like: a PNG called report.pdf and typed as a JPEG is a
  // PNG. Each is known by its bytes, by report-spec's sniffImage, and the
  // read's lookup answers it as what its bytes say.
  test('is read as a PNG or a JPEG by its bytes, never by its stored type or name', () => {
    const outcome = readWith([stored('a', PNG, { name: 'report.pdf', contentType: 'image/jpeg' }), stored('b', photoJpeg(), { contentType: 'image/png' })], {
      a: PNG,
      b: photoJpeg(),
    })
    expect(headerOf(outcome).count).toBe('2')
    expect(imageOf(outcome, 'first')).toEqual({ mediaType: 'image/png', bytes: PNG })
    expect(imageOf(outcome, 'second').mediaType).toBe('image/jpeg')
  })

  // What a camera wrote of where, when and on what the photo was taken
  // would stand in the PDF unseen, as PDFKit embeds a JPEG whole, and in a
  // Word file, which holds a PNG whole too: what the read returns of either
  // is what report-spec's withoutImageMetadata writes of it, which holds no
  // position and no words, a PNG of the chunks its pixels print from.
  test('is a JPEG or a PNG written again without its metadata', () => {
    const view = new DataView(PNG.buffer, PNG.byteOffset, PNG.byteLength)
    const [header, data] = [PNG.subarray(16, 29), PNG.subarray(41, 41 + view.getUint32(33))]
    const said = Uint8Array.from([...new TextEncoder().encode('Comment'), 0, ...WHERE.comment])
    const tagged = pngOf([
      ['IHDR', header],
      ['tEXt', said],
      ['IDAT', data],
      ['tIME', Uint8Array.from([0x07, 0xea, 11, 30, 14, 5, 9])],
      ['IEND', new Uint8Array(0)],
    ])
    const outcome = readWith([stored('a', photoJpeg(6)), stored('b', tagged)], { a: photoJpeg(6), b: tagged })
    const written = withoutImageMetadata(photoJpeg(6))
    expect(written.ok && [...imageOf(outcome, 'first').bytes]).toEqual(written.ok && [...written.bytes])
    const text = String.fromCharCode(...imageOf(outcome, 'first').bytes)
    expect(text).not.toContain(String.fromCharCode(...WHERE.comment))
    expect(text).not.toContain(String.fromCharCode(...WHERE.gpsTag))
    expect([...imageOf(outcome, 'second').bytes]).toEqual([...PNG])
  })

  // A picture the renderer would refuse refuses the report at print, long
  // after the read said it was ready; so does one no engine draws. Only a
  // PNG and a JPEG are read: an SVG, which a photo field holds no approved
  // drawing as, a GIF, a WebP, a HEIC and a PDF are each refused by their
  // bytes, whatever the host calls them.
  test('refuses an SVG, a GIF, a WebP, a HEIC and a PDF as invalid-file', () => {
    const bytes = (text: string): Uint8Array => Uint8Array.from([...text].map((character) => character.charCodeAt(0)))
    const kinds: [string, Uint8Array][] = [
      ['an SVG', bytes('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><rect width="1" height="1"/></svg>')],
      ['a GIF', bytes('GIF89a\u0001\u0000\u0001\u0000\u0000\u0000\u0000;')],
      [
        'a WebP',
        bytes('RIFF\u001a\u0000\u0000\u0000WEBPVP8L\u000d\u0000\u0000\u0000/\u0000\u0000\u0000\u0010\u0007\u0010\u0011\u0011\u0088\u0088þ\u0007\u0000'),
      ],
      ['a HEIC', bytes('\u0000\u0000\u0000\u0018ftypheic\u0000\u0000\u0000\u0000mif1heic')],
      ['a PDF', bytes('%PDF-1.7\n%âãÏÓ\n1 0 obj << >> endobj\n%%EOF\n')],
    ]
    for (const [what, file] of kinds)
      expect(refusals(readWith([stored('a', file, { contentType: 'image/png' })], { a: file })), what).toEqual(['invalid-file /submission/data/photos/0'])
  })

  // Bytes of another length than the submission stored are not the file
  // it recorded, whatever they show. A file past MAX_ASSET_BYTES is refused
  // before the host is asked for it, and bytes past it before they are
  // copied. A picture larger than the renderer draws is refused in
  // report-spec's own words.
  test('refuses another length than the stored size, a file past MAX_ASSET_BYTES before it is read, and a picture past MAX_ASSET_SIDE', () => {
    expect(refusals(readWith([stored('a', PNG, { size: PNG.length + 1 })], { a: PNG }))).toEqual(['invalid-file /submission/data/photos/0'])
    const huge = lookupOf({ a: PNG })
    expect(refusals(readWith([stored('a', PNG, { size: MAX_ASSET_BYTES + 1 })], huge.lookup))).toEqual(['invalid-file /submission/data/photos/0'])
    expect(huge.asked).toEqual([])
    const past = new Uint8Array(MAX_ASSET_BYTES + 1)
    expect(refusals(readWith([stored('a', PNG)], { a: past }))).toEqual(['invalid-file /submission/data/photos/0'])
    // A Uint8Array is the host's object, and its subclass's byteLength the host's code: one that says the stored size over bytes of another length is measured by the bytes it holds.
    class Lying extends Uint8Array {
      override get byteLength(): number {
        return PNG.length + 5
      }
    }
    const lying = new Lying(PNG.length)
    lying.set(PNG)
    expect(refusals(readWith([stored('a', PNG, { size: PNG.length + 5 })], () => lying))).toEqual(['invalid-file /submission/data/photos/0'])
    const wide = encodePng(5000, 1, () => [0, 0, 0])
    const outcome = readWith([stored('a', wide)], { a: wide })
    expect(refusals(outcome)).toEqual(['invalid-file /submission/data/photos/0'])
    expect(outcome.ok || outcome.errors[0]?.message).toContain('is 5000 × 1 pixels; the limit is 4096 pixels a side')
  })

  // A photo is what imageHeader reads of the bytes that print, not of the
  // bytes handed over. imageHeader reads this JPEG whole: it takes the
  // stray end marker after the frame for a segment of four bytes and goes
  // on to the scan. A writer that ended the image there would return 86
  // bytes of tables and no scan, which no reader draws, and the report
  // would be refused at print, long after the read said it was ready.
  test('refuses a JPEG whose bytes as written again do not read as it did', () => {
    const seg = (marker: number, body: readonly number[]): number[] => [0xff, marker, (body.length + 2) >> 8, (body.length + 2) & 0xff, ...body]
    const stray = Uint8Array.from([
      ...[0xff, 0xd8],
      ...seg(0xdb, [0, ...Array<number>(64).fill(1)]),
      ...seg(0xc0, [8, 0, 8, 0, 8, 1, 1, 0x11, 0]),
      ...[0xff, 0xd9, 0x00, 0x04, 0x00, 0x00],
      ...seg(0xc4, [0x00, 1, ...Array<number>(15).fill(0), 0]),
      ...seg(0xc4, [0x10, 1, ...Array<number>(15).fill(0), 0]),
      ...seg(0xda, [1, 1, 0x00, 0, 63, 0]),
      ...[0x3f, 0xff, 0xd9],
    ])
    expect(imageHeader(stray)).toMatchObject({ ok: true, width: 8, height: 8 })
    expect(refusals(readWith([stored('a', stray)], { a: stray }))).toEqual(['invalid-file /submission/data/photos/0'])
  })

  // A photo the host cannot hand over refuses the read, and is never
  // printed as nothing, which would read as no photo taken. A lookup that
  // throws is the host's own failure, and its words, which may name the
  // file, are kept from the read.
  test('refuses a file the host has no bytes for as missing-file, and one whose lookup throws as file-lookup-failed', () => {
    expect(refusals(readWith([stored('a', PNG)], {}))).toEqual(['missing-file /submission/data/photos/0'])
    const throwing: FileLookup = () => {
      throw new Error('bucket tenant-7 refused a.png')
    }
    const outcome = readWith([stored('a', PNG)], throwing)
    expect(refusals(outcome)).toEqual(['file-lookup-failed /submission/data/photos/0'])
    expect(JSON.stringify(outcome)).not.toContain('bucket')
    const none = read(REPORT, FORM, { photos: [stored('a', PNG)] })
    expect(refusals(none)).toEqual(['missing-file /submission/data/photos/0'])
    const answers: [string, unknown][] = [
      ['null', null],
      ['text', 'bytes'],
      ['a list', [1, 2, 3]],
      ['a buffer', new ArrayBuffer(PNG.length)],
    ]
    for (const [what, answer] of answers) {
      const odd = readWith([stored('a', PNG)], () => answer as Uint8Array)
      expect(refusals(odd), what).toEqual(['invalid-file /submission/data/photos/0'])
    }
  })

  // What prints is what the read returned, pinned by its digest: the
  // digest is that of the bytes the read's lookup answers, and those are a
  // copy, so a host that changes its bytes after the read, or the answer
  // it was given, prints nothing changed.
  test('pins the bytes it returns by their digest, and copies them', () => {
    const mine = PNG.slice()
    const outcome = readWith([stored('a', mine)], { a: mine })
    const value = headerOf(outcome).first as { readonly asset: string; readonly digest: string }
    expect(value).toEqual({ asset: 'form-image-1', digest: assetDigest(PNG) })
    mine.fill(0)
    const answered = imageOf(outcome, 'first')
    expect(assetDigest(answered.bytes)).toBe(value.digest)
    answered.bytes.fill(0)
    expect([...imageOf(outcome, 'first').bytes]).toEqual([...PNG])
  })

  // The read's lookup is asked before the host's own approved assets: one
  // that answered another asset, or this asset at another digest, would
  // print what the read never returned.
  test('answers the images it returned, by their asset and digest, and nothing else', () => {
    const outcome = readWith([stored('a', PNG), stored('b', OTHER)], { a: PNG, b: OTHER })
    if (!outcome.ok) throw new Error('refused')
    const first = headerOf(outcome).first as { readonly asset: string; readonly digest: string }
    const second = headerOf(outcome).second as { readonly asset: string; readonly digest: string }
    expect(second).toEqual({ asset: 'form-image-2', digest: assetDigest(OTHER) })
    expect(outcome.images({ asset: first.asset, digest: second.digest })).toBeUndefined()
    expect(outcome.images({ asset: 'logo', digest: first.digest })).toBeUndefined()
    expect(outcome.images({ asset: 'form-image-3', digest: first.digest })).toBeUndefined()
    expect(outcome.images(null as never)).toBeUndefined()
    // A reference of another shape, from a host that passes on what it was given, is no image it returned.
    expect(outcome.images({ asset: 1, digest: first.digest } as never)).toBeUndefined()
    expect(outcome.images('form-image-1' as never)).toBeUndefined()
    // A place past the files the submission holds is null, and asks for nothing.
    const one = lookupOf({ a: PNG })
    expect(headerOf(read(REPORT, FORM, { photos: [stored('a', PNG)] }, { files: one.lookup }))).toMatchObject({
      first: { asset: 'form-image-1' },
      second: null,
      count: '1',
    })
    expect(one.asked).toEqual([{ storageKey: 'a', size: PNG.length, contentType: 'image/png' }])
  })

  // A stored file that is not formancy's shape -- a name, an id and a
  // storage key of text, a type, a whole number of bytes -- is another
  // version's answer, or no answer: refused as the answer it is.
  test('refuses a stored file that is not one, as invalid-answer', () => {
    const file = stored('a', PNG)
    for (const answer of [
      [{ ...file, size: -1 }],
      [{ ...file, size: 1.5 }],
      [{ ...file, storageKey: '' }],
      [{ ...file, id: 7 }],
      [file, 'b'],
      { 0: file },
      'a.png',
    ])
      expect(refusals(readWith(answer, { a: PNG })), JSON.stringify(answer)).toEqual(['invalid-answer /submission/data/photos'])
  })
})

describe('filesToRead', () => {
  // A host fetches the bytes it hands over before the read, which is
  // synchronous: it is told the stored files the read would ask for, by
  // the field and the place that reads each, and never a row's file, which
  // no component prints. It reads the photos' answers alone, not every
  // answer a second time, so of a submission another answer refuses it
  // lists files the read then never asks for; of one the read reads, what
  // it lists is exactly what the read asks for.
  test('names the stored files of the header a read would ask for, and never a row’s', () => {
    const photos = [stored('a', PNG), stored('b', OTHER), stored('c', PNG)]
    const report = reportOf({
      header: answers(
        field('first', 'image', 'photos', { member: '1' }),
        field('third', 'image', 'photos', { member: '3' }),
        field('fourth', 'image', 'photos', { member: '4' }),
      ),
      detail: rowsOf('rows', field('shots', 'integer', 'shots', { member: 'count' })),
    })
    const data = { photos, rows: [{ shots: [stored('row', PNG)] }] }
    const listed = filesToRead(report, { form: FORM, submission: { id: SUBMISSION, data } })
    expect(listed).toEqual({
      ok: true,
      files: [
        { field: 'first', place: 1, file: { storageKey: 'a', size: PNG.length, contentType: 'image/png' } },
        { field: 'third', place: 3, file: { storageKey: 'c', size: PNG.length, contentType: 'image/png' } },
      ],
    })
    const { lookup, asked } = lookupOf({ a: PNG, b: OTHER, c: PNG, row: PNG })
    expect(readData(read(report, FORM, data, { files: lookup })).detail).toEqual([{ shots: '1' }])
    expect(listed.ok && asked).toEqual(listed.ok && listed.files.map(({ file }) => file))
    // What a read refuses before it asks, filesToRead refuses: a version the input does not hash to.
    expect(filesToRead(report, { form: FORM, formHash: schemaHash(formOf([])), submission: { id: SUBMISSION, data } })).toMatchObject({
      ok: false,
      errors: [{ code: 'hash-mismatch', path: '/formHash' }],
    })
    // And a photo's answer it would refuse before asking for its bytes: a file stored past MAX_ASSET_BYTES is never fetched.
    const huge = { photos: [stored('a', PNG, { size: MAX_ASSET_BYTES + 1 })], rows: [] }
    expect(filesToRead(report, { form: FORM, submission: { id: SUBMISSION, data: huge } })).toMatchObject({
      ok: false,
      errors: [{ code: 'invalid-file', path: '/submission/data/photos/0' }],
    })
    // Of a submission whose row the read refuses, the files are listed, and the read asks for none of them.
    const elsewhere = { photos, rows: [{ shots: 'a.png' }] }
    expect(filesToRead(report, { form: FORM, submission: { id: SUBMISSION, data: elsewhere } })).toMatchObject({
      ok: true,
      files: [{ field: 'first' }, { field: 'third' }],
    })
    const unasked = lookupOf({ a: PNG, b: OTHER, c: PNG })
    expect(refusals(read(report, FORM, elsewhere, { files: unasked.lookup }))).toEqual(['invalid-answer /submission/data/rows/0/shots'])
    expect(unasked.asked).toEqual([])
    // A report that reads no header asks for no file, whatever the rows hold.
    const rowsAlone = reportOf({ detail: rowsOf('rows', field('shots', 'integer', 'shots', { member: 'count' })) })
    expect(filesToRead(rowsAlone, { form: FORM, submission: { id: SUBMISSION, data } })).toEqual({ ok: true, files: [] })
  })
})

describe('what a refusal says', () => {
  // A file's name, its storage key and its content type are the
  // customer's, and an error ends up in a log: no message or path of any
  // refusal of a file holds one of them.
  test('holds no file’s name, storage key or content type', () => {
    const secret = { name: 'Hauptstrasse-12-Unfall.jpg', contentType: 'image/x-hauptstrasse' }
    const key = 'tenant-7/Hauptstrasse-12/unfall'
    const file = (bytes: Uint8Array, more = {}): unknown => [stored(key, bytes, { ...secret, ...more })]
    const outcomes = [
      readWith(file(PNG), {}),
      readWith(file(PNG), () => {
        throw new Error(key)
      }),
      readWith(file(PNG, { size: 3 }), { [key]: PNG }),
      readWith(file(Uint8Array.from([0x47, 0x49, 0x46, 0x38])), { [key]: Uint8Array.from([0x47, 0x49, 0x46, 0x38]) }),
      readWith([{ ...(file(PNG) as object[])[0], size: -1 }], { [key]: PNG }),
    ]
    for (const outcome of outcomes) {
      expect(outcome.ok).toBe(false)
      expect(JSON.stringify(outcome)).not.toMatch(/Hauptstrasse|Unfall|x-hauptstrasse|tenant-7/)
    }
  })
})
