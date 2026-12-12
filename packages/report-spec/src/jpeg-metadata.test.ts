import { describe, expect, test } from 'vitest'
import { imageHeader } from './image-header.js'
import { exifSegment, frameSegment, jpegOf } from './image-test-support.js'
import { withoutImageMetadata, writtenRefusal } from './image-metadata.js'

/**
 * A photo's metadata dropped before it reaches a PDF (0070): PDFKit embeds
 * a JPEG whole, every segment of it, so a phone's position, time and
 * device, an XMP packet, a thumbnail and a second image after the first's
 * end would stand in the PDF unseen. `withoutImageMetadata` writes the
 * JPEG again from the segments a decoder reads, and the orientation alone
 * of its Exif block. Each fixture is made here from its parts, and the
 * expected output from the same parts, so that the whole output is
 * compared, byte for byte.
 */

/** A JPEG segment: its marker, its length, which counts itself, and its body. */
const seg = (marker: number, body: readonly number[]): number[] => [0xff, marker, (body.length + 2) >> 8, (body.length + 2) & 0xff, ...body]
const ascii = (text: string): number[] => [...text].map((character) => character.charCodeAt(0))
const u16 = (value: number): number[] => [(value >> 8) & 0xff, value & 0xff]
const u32 = (value: number): number[] => [(value >>> 24) & 0xff, (value >>> 16) & 0xff, (value >>> 8) & 0xff, value & 0xff]
/** An entry of a big-endian image file directory: its tag, its type, its count and its value or offset, four bytes. */
const entry = (tag: number, type: number, count: number, value: readonly number[]): number[] => [...u16(tag), ...u16(type), ...u32(count), ...value]

const SOI = [0xff, 0xd8]
const EOI = [0xff, 0xd9]

/** What a camera writes and nothing decodes. */
const JFIF = seg(0xe0, [...ascii('JFIF'), 0, 1, 1, 0, 0, 72, 0, 72, 0, 0])
/** The thumbnail an Exif block holds: a JPEG of its own, inside the block. */
const THUMBNAIL = [...jpegOf()]

/**
 * An Exif block of a phone's photo: its first directory turns it by
 * `orientation` and points to a GPS directory, which holds a latitude and a
 * longitude, and to a second directory, which holds a thumbnail.
 */
function phoneExif(orientation: number): number[] {
  // The first directory at 8: three entries, then the second directory's offset.
  const gps = 8 + 2 + 3 * 12 + 4
  const latitude = gps + 2 + 2 * 12 + 4
  const longitude = latitude + 24
  const second = longitude + 24
  const thumbnail = second + 2 + 2 * 12 + 4
  const rational = (...parts: number[]): number[] => parts.flatMap((part) => [...u32(part), ...u32(1)])
  const tiff = [
    ...[0x4d, 0x4d, 0, 42, ...u32(8)],
    ...[
      ...u16(3),
      ...entry(0x0112, 3, 1, [...u16(orientation), 0, 0]),
      ...entry(0x8825, 4, 1, u32(gps)),
      ...entry(0x0131, 2, 4, ascii('Cam\0')),
      ...u32(second),
    ],
    ...[...u16(2), ...entry(0x0002, 5, 3, u32(latitude)), ...entry(0x0004, 5, 3, u32(longitude)), ...u32(0)],
    ...rational(46, 56, 48),
    ...rational(7, 26, 39),
    ...[...u16(2), ...entry(0x0201, 4, 1, u32(thumbnail)), ...entry(0x0202, 4, 1, u32(THUMBNAIL.length)), ...u32(0)],
    ...THUMBNAIL,
  ]
  return seg(0xe1, [...ascii('Exif'), 0, 0, ...tiff])
}

const XMP = seg(0xe1, [...ascii('http://ns.adobe.com/xap/1.0/'), 0, ...ascii('<x:xmpmeta><exif:GPSLatitude>46,56.8N</exif:GPSLatitude></x:xmpmeta>')])
const IPTC = seg(0xed, [...ascii('Photoshop 3.0'), 0, ...ascii('8BIM'), 4, 4, 0, 0, 0, 0, 0, 8, 0x1c, 2, 0x5a, 0, 4, ...ascii('Bern')])
const COMMENT = seg(0xfe, ascii('taken at Hauptstrasse 12'))
const ICC = seg(0xe2, [...ascii('ICC_PROFILE'), 0, 1, 1, ...Array<number>(128).fill(7)])
/** The Multi-Picture Format's segment, naming the second image after the first's end. */
const MPF = seg(0xe2, [...ascii('MPF'), 0, ...ascii('MM'), 0, 42, ...u32(8), 0, 0])
/** A second image after the first's end, as a phone writes a depth map or a preview. */
const SECOND = [...jpegOf({ width: 4, height: 4 })]

/** A Samsung camera's trailer after the image's end: its own blocks, then `SEFT`. */
const SEF = [...ascii('SEFH'), 0x6b, 0, 0, 0, ...Array<number>(24).fill(0x55), 0x20, 0, 0, 0, ...ascii('SEFT')]
/** A motion photo's video after the image's end: an MP4 file's first boxes, `ftyp` and `mdat`, its data holding what reads as markers. */
const MP4 = [...u32(20), ...ascii('ftypmp42'), ...u32(0), ...ascii('isom'), ...u32(16), ...ascii('mdat'), 0xff, 0xd8, 0xff, 0xd9, 0xff, 0xda, 0x12, 0x34]

/** What a decoder reads: a quantisation table, the frame, two Huffman tables, the scan and its data. */
const DQT = seg(0xdb, [0, ...Array<number>(64).fill(1)])
const DHT_DC = seg(0xc4, [0x00, 1, ...Array<number>(15).fill(0), 0])
const DHT_AC = seg(0xc4, [0x10, 1, ...Array<number>(15).fill(0), 0])
const SOS = seg(0xda, [1, 1, 0x00, 0, 63, 0])
/** A scan's data, holding a stuffed 0xFF and a restart marker, which are data and no segment. */
const DATA = [0x12, 0xff, 0x00, 0x34, 0xff, 0xd0, 0x56]
const SOF = frameSegment({ width: 16, height: 8, components: 1 })

const decoded = [...DQT, ...SOF, ...DHT_DC, ...DHT_AC, ...SOS, ...DATA, ...EOI]

/** The phone's photo: every kind of metadata around what a decoder reads, and a second image after its end. */
function phonePhoto(orientation: number): Uint8Array {
  return Uint8Array.from([...SOI, ...JFIF, ...phoneExif(orientation), ...XMP, ...ICC, ...MPF, ...IPTC, ...COMMENT, ...decoded, ...SECOND])
}

/** What `withoutImageMetadata` writes of `bytes`, failing the test where it refuses them. */
function written(bytes: Uint8Array): Uint8Array {
  const result = withoutImageMetadata(bytes)
  if (!result.ok) throw new Error(`refused ${result.code}: ${result.message}`)
  return result.bytes
}

/** The refusal of `bytes`, failing the test where they are written. */
function refusal(bytes: Uint8Array): string {
  const result = withoutImageMetadata(bytes)
  if (result.ok) throw new Error('written, where a refusal was expected')
  return result.code
}

/** Where `needle` stands in `haystack`, or -1. */
function find(haystack: Uint8Array, needle: readonly number[]): number {
  outer: for (let at = 0; at + needle.length <= haystack.length; at++) {
    for (let index = 0; index < needle.length; index++) if (haystack[at + index] !== needle[index]) continue outer
    return at
  }
  return -1
}

describe('withoutImageMetadata, of a JPEG', () => {
  // A phone's photo prints a position, a time, a device and a second
  // picture into every PDF it stands in, unseen by the person who took it,
  // unless all of them are dropped: the Exif block with its GPS directory
  // and its thumbnail, an XMP packet, an IPTC block, a comment, an ICC
  // profile, the JFIF header and the MPF segment, and everything after the
  // first image's end. What a decoder reads is written as it was, in its
  // order, its scan's data byte for byte, the end marker last.
  test('holds none of the metadata, and every segment a decoder reads, its scan and its end', () => {
    const photo = phonePhoto(1)
    const output = written(photo)
    expect([...output]).toEqual([...SOI, ...decoded])
    // Each part of the metadata is in the input, and none in the output.
    for (const part of [JFIF, phoneExif(1), XMP, ICC, MPF, IPTC, COMMENT, THUMBNAIL, SECOND]) {
      expect(find(photo, part)).toBeGreaterThan(0)
      expect(find(output, part)).toBe(-1)
    }
    expect(find(output, ascii('8BIM'))).toBe(-1)
    expect(find(output, [0x88, 0x25])).toBe(-1)
  })

  // A photo held upright prints turned unless its orientation survives:
  // PDFKit turns a JPEG by its first Exif block's orientation, so 2 to 8
  // is written back as an Exif block of that one tag, the same block the
  // corpus's turned JPEG holds and PDFKit draws, and an upright photo, 1 or
  // no Exif block, is written with none.
  test('writes an orientation of 2 to 8 back as an Exif block of that one tag, and none for an upright photo', () => {
    for (const orientation of [2, 3, 4, 5, 6, 7, 8])
      expect([...written(phonePhoto(orientation))], `${orientation}`).toEqual([...SOI, ...exifSegment(orientation), ...decoded])
    expect([...written(phonePhoto(1))]).toEqual([...SOI, ...decoded])
    expect([...written(Uint8Array.from([...SOI, ...JFIF, ...decoded]))]).toEqual([...SOI, ...decoded])
    // An orientation past 8 is none, as PDFKit and imageHeader read it.
    expect([...written(phonePhoto(9))]).toEqual([...SOI, ...decoded])
  })

  // What a decoder reads of a JPEG is read again from the output at the
  // size the input was shown at: a quarter turn kept, a frame unchanged,
  // so nothing the page lays out moves when the metadata goes.
  test('is read by imageHeader at the input’s size', () => {
    for (const orientation of [1, 3, 6, 8]) {
      const [before, after] = [imageHeader(phonePhoto(orientation)), imageHeader(written(phonePhoto(orientation)))]
      expect(after, `${orientation}`).toEqual(before)
    }
    const turned = imageHeader(written(phonePhoto(6)))
    expect(turned.ok && [turned.width, turned.height, turned.mediaType === 'image/jpeg' ? turned.orientation : undefined]).toEqual([8, 16, 6])
  })

  // A progressive JPEG is several scans, each with tables before it: a
  // writer that stopped at the first scan would print a blur, one that
  // dropped a table between scans would print nothing. Every scan is kept
  // with its tables, its restart interval and Adobe's APP14, which a
  // decoder reads for the colour transform; a comment between scans is
  // dropped as any comment is.
  test('keeps every scan of a progressive JPEG, its tables, its restart interval and APP14', () => {
    const adobe = seg(0xee, [...ascii('Adobe'), 0, 100, 0, 0, 0, 0, 1])
    const dri = seg(0xdd, u16(4))
    const progressive = frameSegment({ marker: 0xc2, width: 8, height: 8, components: 1 })
    const dc = seg(0xda, [1, 1, 0x00, 0, 0, 0])
    const ac = seg(0xda, [1, 1, 0x00, 1, 63, 0])
    const refine = seg(0xda, [1, 1, 0x00, 1, 63, 0x10])
    // The first scan, then the rest: a refinement scan's data holds a restart marker and a stuffed byte.
    const first = [...adobe, ...DQT, ...progressive, ...dri, ...DHT_DC, ...dc, 0x7f]
    const rest = [...DHT_AC, ...ac, 0x7f, 0xff, 0xd1, 0x3f, ...refine, 0xff, 0x00, 0x7f]
    const input = Uint8Array.from([...SOI, ...JFIF, ...first, ...COMMENT, ...rest, ...EOI])
    expect([...written(input)]).toEqual([...SOI, ...first, ...rest, ...EOI])
    expect(imageHeader(written(input))).toEqual(imageHeader(input))
  })

  // A phone writes more after a photo's end than a second image: a
  // Samsung camera a trailer of its own (SEF), a motion photo its video as
  // an MP4 file. Neither ends with an end marker, so a photo held to its
  // last two bytes, as imageHeader holds a file, would be refused, and
  // every such photo with it. The first image is found by a walk of its
  // own -- its segments, then each scan's data, stuffed bytes and restart
  // markers among it, up to its end -- cut there, and only then read.
  test('cuts what follows the first image’s end, whatever the file ends with', () => {
    for (const [what, trailer] of [
      ['a SEF trailer', SEF],
      ['an MP4 file', MP4],
    ] as const) {
      const photo = Uint8Array.from([...SOI, ...phoneExif(6), ...decoded, ...trailer])
      expect(imageHeader(photo).ok, what).toBe(false)
      expect([...written(photo)], what).toEqual([...SOI, ...exifSegment(6), ...decoded])
      expect(imageHeader(written(photo)), what).toEqual(imageHeader(Uint8Array.from([...SOI, ...phoneExif(6), ...decoded])))
    }
  })

  // A progressive photo's scans are each followed by tables and another
  // scan: a walk that took the first scan's data for the image's end would
  // cut a blur, and one that took a stuffed byte or a restart marker for a
  // marker would cut it short. Every scan is kept, and the MP4 after the
  // end is not.
  test('walks every scan of a progressive JPEG to its end before it cuts', () => {
    const progressive = frameSegment({ marker: 0xc2, width: 8, height: 8, components: 1 })
    const dc = seg(0xda, [1, 1, 0x00, 0, 0, 0])
    const ac = seg(0xda, [1, 1, 0x00, 1, 63, 0])
    const refine = seg(0xda, [1, 1, 0x00, 1, 63, 0x10])
    const image = [...SOI, ...DQT, ...progressive, ...DHT_DC, ...dc, 0x7f, 0xff, 0x00, ...DHT_AC, ...ac, 0xff, 0xd3, 0x3f, ...refine, 0x01, ...EOI]
    expect([...written(Uint8Array.from([...image, ...MP4]))]).toEqual(image)
    expect(imageHeader(written(Uint8Array.from([...image, ...MP4])))).toEqual(imageHeader(Uint8Array.from(image)))
  })

  // A JPEG whose end never comes is cut off, wherever it stops: in a
  // scan's data, or between segments. Written as far as it went, it would
  // print what a decoder makes of half a picture.
  test('refuses a JPEG whose end never comes', () => {
    const scanned = [...SOI, ...DQT, ...SOF, ...DHT_DC, ...DHT_AC, ...SOS, 0x12, 0xff, 0x00, 0x34]
    const message = (bytes: readonly number[]): string => {
      const result = withoutImageMetadata(Uint8Array.from(bytes))
      return result.ok ? 'written' : result.message
    }
    expect(message(scanned)).toBe('is cut off in its image data')
    expect(message([...scanned, ...SEF])).toBe('is cut off in its image data')
    expect(message([...SOI, ...DQT])).toBe('is cut off at byte 71')
    expect(message([...SOI, ...DQT, 0xff, 0xdb])).toBe('has a segment that runs past its end at byte 71')
    // A walk that lost its place between segments is refused where it lost it, never read on as image data.
    expect(message([...SOI, ...DQT, 0x00, ...decoded])).toBe('has a malformed segment at byte 71')
  })

  // The output is read again before it is returned, and refused where it
  // does not read as the image did: a writer that stopped short, or wrote
  // a turn or a size of its own, would hand over bytes that print
  // otherwise than what was checked, or that the renderer refuses at
  // print, long after the read said they were ready. Each is a writer's
  // fault no input of the writer's reaches, so the rule is held alone:
  // the 86 bytes a writer that ended the image at a stray end marker
  // after the frame would write, another size, and another turn.
  test('holds what it wrote to what imageHeader read of the image', () => {
    const shortened = Uint8Array.from([...SOI, ...DQT, ...SOF, ...EOI])
    expect(shortened.length).toBe(86)
    const image = Uint8Array.from([...SOI, ...decoded])
    const read = imageHeader(image)
    if (!read.ok) throw new Error(read.message)
    expect(writtenRefusal(read, written(image))).toBeUndefined()
    expect(writtenRefusal(read, shortened)?.code).toBe('malformed')
    expect(
      writtenRefusal(
        read,
        Uint8Array.from([...SOI, ...DQT, ...frameSegment({ width: 8, height: 16, components: 1 }), ...DHT_DC, ...DHT_AC, ...SOS, ...DATA, ...EOI]),
      )?.code,
    ).toBe('malformed')
    const six = imageHeader(written(phonePhoto(6)))
    if (!six.ok) throw new Error(six.message)
    expect(writtenRefusal(six, written(phonePhoto(6)))).toBeUndefined()
    expect(writtenRefusal(six, written(phonePhoto(8)))?.message).toBe('does not read again, once written without its metadata, as it read before')
  })

  // A decoder reads Adobe's APP14 for the colour transform and nothing
  // else of an APP14: one of another identifier is some application's own,
  // metadata to drop. Adobe's is kept, at Adobe's length; one that names
  // Adobe at another length a decoder may still read, so dropping it could
  // change the colours and keeping it keeps what nobody read: it is
  // refused.
  test('keeps Adobe’s APP14 alone, at Adobe’s length', () => {
    const adobe = seg(0xee, [...ascii('Adobe'), 0, 100, 0, 0, 0, 0, 1])
    const other = seg(0xee, [...ascii('Other'), 0, 1, 2, 3])
    expect([...written(Uint8Array.from([...SOI, ...other, ...adobe, ...decoded]))]).toEqual([...SOI, ...adobe, ...decoded])
    const longer = seg(0xee, [...ascii('Adobe'), 0, 100, 0, 0, 0, 0, 1, 0])
    expect(refusal(Uint8Array.from([...SOI, ...longer, ...decoded]))).toBe('malformed')
  })

  // What cannot be written again whole is refused, never written short:
  // what imageHeader refuses, in its words; a scan cut off before its end
  // marker, or holding fill bytes, which no encoder writes; and a segment
  // that is neither one a decoder reads nor metadata, which this writer
  // cannot say is safe to drop or to keep.
  test('refuses what it cannot write again whole', () => {
    expect(refusal(Uint8Array.from(ascii('GIF89a')))).toBe('not-raster')
    expect(refusal(jpegOf({ width: 5000 }))).toBe('too-large')
    // Each of these imageHeader reads, which stops at the first scan and
    // asks only that the file end with an end marker, as a phone's second
    // image makes it end.
    const scanned = [...SOI, ...DQT, ...SOF, ...DHT_DC, ...DHT_AC, ...SOS, 0x12]
    const cases: [string, number[]][] = [
      ['a table after the scan that runs past the end', [...scanned, 0xff, 0xc4, 0x00, 0x40, ...EOI]],
      ['fill bytes in the scan', [...scanned, 0xff, 0xff, ...EOI]],
      ['a segment no decoder reads and no metadata is', [...SOI, ...seg(0xf7, [1, 2]), ...decoded]],
      ['a scan that ends at a start of image', [...scanned, ...SOI, ...EOI]],
      // A stray end marker after the frame, which imageHeader reads as a segment of the length after it: written up to it, the photo would be 86 bytes of tables that no reader draws.
      ['an end marker after the frame, before the image', [...SOI, ...DQT, ...SOF, ...EOI, 0x00, 0x02, ...DHT_DC, ...DHT_AC, ...SOS, ...DATA, ...EOI]],
    ]
    for (const [what, bytes] of cases) {
      expect(imageHeader(Uint8Array.from(bytes)).ok, what).toBe(true)
      expect(refusal(Uint8Array.from(bytes)), what).toBe('malformed')
    }
  })
})
