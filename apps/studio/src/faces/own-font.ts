/**
 * A font a person brings for the whole page: one static TrueType file,
 * read by report-spec's `readFont` (0040) and by nothing else. A file the
 * renderer would refuse is refused here, with the same code. The format
 * maps four faces (0043); a cut the file is not takes the face that was
 * given, and that is said.
 */
import type { PageFaces } from '@formancy/report-builder-core'
import { assetDigest, readFont } from '@formancy/report-spec'
import type { Font, FontRefusal } from '@formancy/report-spec'

export type OwnFont =
  | {
      readonly ok: true
      readonly digest: string
      readonly bytes: Uint8Array
      readonly faces: PageFaces
      readonly font: Font
      /** Whether the file is not a bold face, so bold on the page takes this one. */
      readonly missingBold: boolean
      /** Whether the file is not an italic face, so italic on the page takes this one. */
      readonly missingItalic: boolean
      /** The family name the font gives itself. */
      readonly name: string
    }
  | { readonly ok: false; readonly refusal: FontRefusal }

/** `bytes` as a family of one face, or the refusal `readFont` gives them. */
export function ownFont(bytes: Uint8Array): OwnFont {
  const font = readFont(bytes)
  if (!font.ok) return { ok: false, refusal: font }
  const digest = assetDigest(bytes)
  return {
    ok: true,
    digest,
    bytes,
    faces: { normal: digest, bold: digest, italic: digest, boldItalic: digest },
    font,
    missingBold: !font.style.bold,
    missingItalic: !font.style.italic,
    name: font.names.family,
  }
}

/** Whether a print refused `message` because a face had no glyph for a character. */
export const missingCharacter = (message: string): boolean => message.includes('has no glyph for')
