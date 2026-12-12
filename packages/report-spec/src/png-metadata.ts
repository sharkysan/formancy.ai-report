/**
 * A PNG written again of the chunks that say how its pixels print, each
 * whole and in its order (0070): its header, palette and transparency,
 * which PDFKit reads; its gamma, chromaticities, colour space, ICC profile
 * and significant bits, which say what its colours are; and its image data
 * and its end. Every other chunk is dropped whole: an eXIf block, text --
 * tEXt, zTXt and iTXt, an XMP packet among them -- the time it was made
 * (tIME), and whatever a chunk of a type not named here holds, a C2PA
 * manifest, an animation's frames and an editor's own chunks among it.
 * PDFKit copies nothing of a PNG but its pixels, its palette and its
 * transparency, but the Word writer packs a picture's bytes whole (0068).
 *
 * The chunks are walked once `imageHeader` has read the file whole, each
 * CRC checked and nothing after the end chunk, so each stands where its
 * length says.
 */
import { imageHeader } from './image-header.js'
import type { Kept } from './image-metadata.js'

/** The chunk types kept, as their four letters. */
const KEPT: ReadonlySet<string> = new Set(['IHDR', 'PLTE', 'tRNS', 'gAMA', 'cHRM', 'sRGB', 'iCCP', 'sBIT', 'IDAT', 'IEND'])

/** What of `bytes`, a PNG, is written again: its signature and the chunks `KEPT` names, with the header `imageHeader` read of it; or `imageHeader`'s refusal. */
export function pngWithoutMetadata(bytes: Uint8Array): Kept {
  const header = imageHeader(bytes)
  if (!header.ok) return header
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const parts = [bytes.subarray(0, 8)]
  for (let offset = 8; offset < bytes.length;) {
    const end = offset + 12 + view.getUint32(offset)
    if (KEPT.has(String.fromCharCode(...bytes.subarray(offset + 4, offset + 8)))) parts.push(bytes.subarray(offset, end))
    offset = end
  }
  return { ok: true, header, parts }
}
