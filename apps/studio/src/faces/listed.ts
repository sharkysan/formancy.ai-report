/**
 * A font a person added to the list beside the page (0152): one static
 * TrueType file, named as the font names itself, kept for the tab.
 */
import type { PageFaces } from '@formancy/report-builder-core'

export interface ListedFont {
  readonly name: string
  readonly digest: string
  readonly bytes: Uint8Array
  readonly faces: PageFaces
  readonly missing: { readonly bold: boolean; readonly italic: boolean }
}

/** Whether `faces` are those of `listed`. */
export const sameFaces = (one: PageFaces, other: PageFaces): boolean =>
  one.normal === other.normal && one.bold === other.bold && one.italic === other.italic && one.boldItalic === other.boldItalic

/** The listed font `faces` are, if any. */
export const listedOf = (listed: readonly ListedFont[], faces: PageFaces | null): ListedFont | undefined =>
  faces === null ? undefined : listed.find((font) => sameFaces(font.faces, faces))
