/**
 * A photo written again without its metadata (0070), so that what a
 * camera, a phone or an editor wrote of where, when and on what it was
 * made never reaches a document: PDFKit embeds a JPEG whole, every segment
 * of it, and the Word writer packs a picture's bytes whole, a PNG's every
 * chunk (0068). A JPEG is written of the segments a decoder reads
 * (`jpeg-metadata.ts`), a PNG of the chunks that say how its pixels print
 * (`png-metadata.ts`), and what either wrote is read again by
 * `imageHeader`, and refused unless it prints as the image read. The one
 * writer of image bytes beside report-spec's readers.
 */
import { imageHeader, sniffImage } from './image-header.js'
import type { ImageRefusal, RasterHeader } from './image-header.js'
import { jpegWithoutMetadata } from './jpeg-metadata.js'
import { pngWithoutMetadata } from './png-metadata.js'

/** What a writer keeps of an image, in order, with the header `imageHeader` read of the image; or why it keeps nothing. */
export type Kept = { readonly ok: true; readonly header: RasterHeader; readonly parts: readonly Uint8Array[] } | ImageRefusal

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
  return again.ok && printedAs(again) === printedAs(header)
    ? undefined
    : { ok: false, code: 'malformed', message: 'does not read again, once written without its metadata, as it read before' }
}

/**
 * `bytes`, a JPEG or a PNG, written again without its metadata; or what is
 * wrong with them, in `imageHeader`'s vocabulary, anything else refused as
 * `not-raster`. What is written is read again, and refused where it does
 * not print as the image read (`writtenRefusal`).
 */
export function withoutImageMetadata(bytes: Uint8Array): { readonly ok: true; readonly bytes: Uint8Array } | ImageRefusal {
  const kept = sniffImage(bytes) === 'image/jpeg' ? jpegWithoutMetadata(bytes) : pngWithoutMetadata(bytes)
  if (!kept.ok) return kept
  const written = new Uint8Array(kept.parts.reduce((length, part) => length + part.length, 0))
  let at = 0
  for (const part of kept.parts) {
    written.set(part, at)
    at += part.length
  }
  return writtenRefusal(kept.header, written) ?? { ok: true, bytes: written }
}
