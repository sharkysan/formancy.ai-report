/**
 * A photo's JPEG written again without its metadata (0070): PDFKit embeds
 * a JPEG whole, every segment of it (pdfkit.js 0.19.1's JPEG `embed`), and
 * a phone's photo holds an Exif block with a position, a thumbnail, an XMP
 * packet and often a second image after its end.
 *
 * Kept, up to the first image's end and in their order: the segments a
 * decoder reads -- its quantisation and Huffman tables, its arithmetic
 * conditioning, its frame, its restart interval, its line count, and each
 * scan with its data, restart markers and stuffed bytes among it -- and
 * Adobe's APP14, at Adobe's length, which a decoder reads for the colour
 * transform. Dropped: every other application segment -- JFIF, Exif, XMP,
 * IPTC, an ICC profile, MPF, an APP14 of another identifier -- every
 * comment, and whatever follows the first image's end. Where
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
 * segment that is neither one a decoder reads nor metadata, and an APP14
 * that names Adobe at another length than Adobe's, which this writer
 * cannot say is safe to drop or to keep, and what `imageHeader` refuses of
 * the image so cut.
 */
import { imageHeader } from './image-header.js'
import type { ImageRefusal } from './image-header.js'
import { copied } from './image-written.js'
import type { Written } from './image-written.js'

/**
 * The markers of the segments a decoder reads before and between scans:
 * every start of frame (C0 to CF but DHT, JPG and DAC), the Huffman tables
 * (C4), arithmetic conditioning (CC), the quantisation tables (DB), the
 * line count (DC), the restart interval (DD), a hierarchical progression's
 * (DE, DF). A scan (DA) is read with its data, and Adobe's APP14 (EE) as
 * `adobeKept` says.
 */
const DECODED: ReadonlySet<number> = new Set([
  0xc0, 0xc1, 0xc2, 0xc3, 0xc4, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcc, 0xcd, 0xce, 0xcf, 0xdb, 0xdc, 0xdd, 0xde, 0xdf,
])

const SOS = 0xda
const EOI = 0xd9
const APP14 = 0xee
/** Every application segment, APP0 to APP15, and a comment: metadata, dropped but for Adobe's APP14. */
const isMetadata = (marker: number): boolean => (marker >= 0xe0 && marker <= 0xef) || marker === 0xfe

const malformed = (message: string): ImageRefusal => ({ ok: false, code: 'malformed', message })

/** `Adobe`, which Adobe's APP14 opens with. */
const ADOBE = [0x41, 0x64, 0x6f, 0x62, 0x65]
/** Adobe's APP14 whole, its marker and length among it: `Adobe`, a version, two flags and the transform, 12 bytes, after the four. */
const ADOBE_SEGMENT = 16

/**
 * Whether the APP14 from `offset` to `end` is kept: Adobe's, at Adobe's
 * length, which a decoder reads for the colour transform, is; one of
 * another identifier, which no decoder reads, is not; and one that names
 * Adobe at another length, which a decoder may still read, is refused,
 * since dropping it could change the colours. A refusal, or whether it is
 * kept.
 */
function adobeKept(bytes: Uint8Array, offset: number, end: number): boolean | ImageRefusal {
  if (!ADOBE.every((byte, index) => offset + 4 + index < end && bytes[offset + 4 + index] === byte)) return false
  return end - offset === ADOBE_SEGMENT
    ? true
    : malformed(
        `has an Adobe segment (FFEE) of another length than Adobe's, which a decoder may read and this writer cannot say is safe to drop or to keep, at byte ${offset}`,
      )
}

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
 * Walks the first image in `bytes`, a JPEG past its start, handing `keep`
 * where each segment a decoder reads stands, each scan with its data, and
 * answers where that image ends, after its end marker; or why it cannot
 * be written again whole. Its own walk, so that what a phone writes after
 * the end -- a second image, a trailer of its own, a motion photo's video
 * -- is cut, whatever the file ends with. It keeps no view of a segment:
 * a file of 20 MiB can hold five million of four bytes each.
 */
function firstImage(bytes: Uint8Array, keep: (start: number, end: number) => void): number | ImageRefusal {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  for (let offset = 2; ;) {
    if (offset + 2 > bytes.length) return malformed(`is cut off at byte ${offset}`)
    if (bytes[offset] !== 0xff) return malformed(`has a malformed segment at byte ${offset}`)
    const marker = bytes[offset + 1]!
    if (marker === EOI) return offset + 2
    if (marker === 0xd8) return malformed(`has a second start of image at byte ${offset}`)
    if (offset + 4 > bytes.length) return malformed(`has a segment that runs past its end at byte ${offset}`)
    const end = offset + 2 + view.getUint16(offset + 2)
    if (end > bytes.length || end < offset + 4) return malformed(`has a segment that runs past its end at byte ${offset}`)
    if (marker === SOS) {
      const data = scanEnd(bytes, end)
      if (typeof data !== 'number') return data
      keep(offset, data)
      offset = data
      continue
    }
    const adobe = marker === APP14 ? adobeKept(bytes, offset, end) : false
    if (typeof adobe !== 'boolean') return adobe
    if (DECODED.has(marker) || adobe) keep(offset, end)
    else if (!isMetadata(marker))
      return malformed(`has a segment (FF${marker.toString(16).toUpperCase()}) that is neither one a decoder reads nor metadata, at byte ${offset}`)
    offset = end
  }
}

/**
 * `bytes`, a JPEG, written again without its metadata, with the header
 * `imageHeader` read of its first image; or what is wrong with them. The
 * first image is walked and cut first, then read whole by `imageHeader`,
 * whose refusal comes before anything is written; then walked again to
 * copy what it keeps into a file of the length the first walk summed.
 */
export function jpegWithoutMetadata(bytes: Uint8Array): Written {
  let length = 0
  const end = firstImage(bytes, (start, stop) => {
    length += stop - start
  })
  if (typeof end !== 'number') return end
  const header = imageHeader(bytes.subarray(0, end))
  if (!header.ok) return header
  const block = 'orientation' in header && header.orientation !== undefined ? orientationBlock(header.orientation) : []
  const written = new Uint8Array(2 + block.length + length + 2)
  written.set(bytes.subarray(0, 2))
  written.set(block, 2)
  let at = 2 + block.length
  firstImage(bytes, (start, stop) => {
    at = copied(bytes, start, stop, written, at)
  })
  written.set(bytes.subarray(end - 2, end), at)
  return { ok: true, header, bytes: written }
}
