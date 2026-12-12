/**
 * A photo's JPEG written again without its metadata (0070), so that what a
 * camera wrote of where, when and on what it was taken never reaches a
 * PDF: PDFKit embeds a JPEG whole, every segment of it (pdfkit.js 0.19.1's
 * JPEG `embed`), and a phone's photo holds an Exif block with a position, a
 * thumbnail, an XMP packet and often a second image after its end.
 *
 * Kept, up to the first image's end and in their order: the segments a
 * decoder reads -- its quantisation and Huffman tables, its arithmetic
 * conditioning, its frame, its restart interval, its line count, and each
 * scan with its data, restart markers and stuffed bytes among it -- and
 * Adobe's APP14, which a decoder reads for the colour transform. Dropped:
 * every other application segment -- JFIF, Exif, XMP, IPTC, an ICC profile,
 * MPF -- every comment, and whatever follows the first image's end. Where
 * the first Exif block turns the photo, by an orientation of 2 to 8, that
 * orientation is written back as an Exif block of that one tag, the block
 * PDFKit reads to turn it, so that a photo held upright prints upright.
 * The first image's end is found by a walk of its own, through its
 * segments and each scan's data, and the file cut there before
 * `imageHeader` reads it: `imageHeader` holds a file to ending with an end
 * marker, and what a phone writes after it -- a Samsung camera's SEF
 * trailer, a motion photo's MP4 video -- ends with none.
 *
 * What it cannot write again whole it refuses, in `imageHeader`'s
 * vocabulary, rather than write short: an image whose end never comes, a
 * segment past the end, fill bytes in a scan, which no encoder writes, a
 * segment that is neither one a decoder reads nor metadata, which this
 * writer cannot say is safe to drop or to keep, and what `imageHeader`
 * refuses of the image so cut. A PNG passes as it is:
 * PDFKit copies nothing of one but its image data, its palette and its
 * transparency. The one writer of image bytes beside report-spec's readers.
 */
import { imageHeader, sniffImage } from './image-header.js'
import type { ImageRefusal, RasterHeader } from './image-header.js'

/**
 * The markers of the segments a decoder reads before and between scans:
 * every start of frame (C0 to CF but DHT, JPG and DAC), the Huffman tables
 * (C4), arithmetic conditioning (CC), the quantisation tables (DB), the
 * line count (DC), the restart interval (DD), a hierarchical progression's
 * (DE, DF), and Adobe's APP14 (EE). A scan (DA) is read with its data.
 */
const DECODED: ReadonlySet<number> = new Set([
  0xc0, 0xc1, 0xc2, 0xc3, 0xc4, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcc, 0xcd, 0xce, 0xcf, 0xdb, 0xdc, 0xdd, 0xde, 0xdf, 0xee,
])

const SOS = 0xda
const EOI = 0xd9
/** Every application segment, APP0 to APP15, and a comment: metadata, dropped but for APP14, which `DECODED` keeps. */
const isMetadata = (marker: number): boolean => (marker >= 0xe0 && marker <= 0xef) || marker === 0xfe

const malformed = (message: string): ImageRefusal => ({ ok: false, code: 'malformed', message })

/** An Exif block of the one tag, the Orientation (0x0112), a short, in a big-endian TIFF header with one directory: what PDFKit reads a turn from. */
function orientationBlock(orientation: number): number[] {
  const body = [0x45, 0x78, 0x69, 0x66, 0, 0, 0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, orientation, 0, 0, 0, 0, 0, 0]
  return [0xff, 0xe1, (body.length + 2) >> 8, (body.length + 2) & 0xff, ...body]
}

/**
 * Where the entropy-coded data of a scan that starts at `at` ends: at the
 * first marker that is neither a stuffed 0xFF (FF00) nor a restart (FFD0
 * to FFD7). A refusal where it holds fill bytes or runs to the end.
 */
function scanEnd(bytes: Uint8Array, at: number): number | ImageRefusal {
  for (let offset = at; offset + 1 < bytes.length; offset++) {
    if (bytes[offset] !== 0xff) continue
    const next = bytes[offset + 1]!
    if (next === 0x00 || (next >= 0xd0 && next <= 0xd7)) {
      offset++
      continue
    }
    if (next === 0xff) return malformed(`has fill bytes in its image data at byte ${offset}`)
    return offset
  }
  return malformed('is cut off in its image data')
}

/**
 * The segments a decoder reads of the first image in `bytes`, a JPEG past
 * its start, each scan with its data, and where that image ends, after its
 * end marker; or why it cannot be written again whole. Its own walk, so
 * that what a phone writes after the end -- a second image, a trailer of
 * its own, a motion photo's video -- is cut, whatever the file ends with.
 */
function firstImage(bytes: Uint8Array): { readonly kept: readonly Uint8Array[]; readonly end: number } | ImageRefusal {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const kept: Uint8Array[] = []
  for (let offset = 2; ;) {
    if (offset + 2 > bytes.length) return malformed(`is cut off at byte ${offset}`)
    if (bytes[offset] !== 0xff) return malformed(`has a malformed segment at byte ${offset}`)
    const marker = bytes[offset + 1]!
    if (marker === EOI) return { kept, end: offset + 2 }
    if (marker === 0xd8) return malformed(`has a second start of image at byte ${offset}`)
    if (offset + 4 > bytes.length) return malformed(`has a segment that runs past its end at byte ${offset}`)
    const end = offset + 2 + view.getUint16(offset + 2)
    if (end > bytes.length || end < offset + 4) return malformed(`has a segment that runs past its end at byte ${offset}`)
    if (marker === SOS) {
      const data = scanEnd(bytes, end)
      if (typeof data !== 'number') return data
      kept.push(bytes.subarray(offset, data))
      offset = data
      continue
    }
    if (DECODED.has(marker)) kept.push(bytes.subarray(offset, end))
    else if (!isMetadata(marker))
      return malformed(`has a segment (FF${marker.toString(16).toUpperCase()}) that is neither one a decoder reads nor metadata, at byte ${offset}`)
    offset = end
  }
}

/** What an image prints as: its type, its size and, for a JPEG, its turn. */
const printedAs = (header: RasterHeader): string =>
  `${header.mediaType} ${header.width} ${header.height} ${'orientation' in header ? String(header.orientation) : ''}`

/**
 * Why `written`, what was written of an image `header` was read of, does
 * not print as that image: `imageHeader` refuses it, or reads it at
 * another size or turn. Undefined where it prints as the image read.
 */
export function writtenRefusal(header: RasterHeader, written: Uint8Array): ImageRefusal | undefined {
  const again = imageHeader(written)
  return again.ok && printedAs(again) === printedAs(header) ? undefined : malformed('does not read again, once written without its metadata, as it read before')
}

/**
 * `bytes`, a JPEG written again without its metadata, or a PNG as it is;
 * or what is wrong with them. A JPEG's first image is found and cut first,
 * then read whole by `imageHeader`, whose refusal comes before anything is
 * written, and what is written is read again, and refused where it does
 * not print as the image read (`writtenRefusal`).
 */
export function withoutJpegMetadata(bytes: Uint8Array): { readonly ok: true; readonly bytes: Uint8Array } | ImageRefusal {
  if (sniffImage(bytes) !== 'image/jpeg') {
    const header = imageHeader(bytes)
    return header.ok ? { ok: true, bytes } : header
  }
  const image = firstImage(bytes)
  if ('ok' in image) return image
  const header = imageHeader(bytes.subarray(0, image.end))
  if (!header.ok) return header
  const orientation = 'orientation' in header ? header.orientation : undefined
  const parts = [
    bytes.subarray(0, 2),
    ...(orientation === undefined ? [] : [Uint8Array.from(orientationBlock(orientation))]),
    ...image.kept,
    bytes.subarray(image.end - 2, image.end),
  ]
  const written = new Uint8Array(parts.reduce((length, part) => length + part.length, 0))
  let at = 0
  for (const part of parts) {
    written.set(part, at)
    at += part.length
  }
  return writtenRefusal(header, written) ?? { ok: true, bytes: written }
}
