/**
 * The families a whole page may be written in (0148), as an office calls
 * them: the renderer's own, and two more whose fonts the page carries.
 * Which one a report has is read from the digests it names.
 */
import digests from 'virtual:formancy-report-face-digests'
import { pageFaces } from '@formancy/report-builder-core'
import type { PageFaces } from '@formancy/report-builder-core'
import type { ReportDefinition } from '@formancy/report-spec'
import { faceBytes } from './bytes.js'
import type { FaceFile } from './files.js'

export type FamilyId = 'modern' | 'plain' | 'classic' | 'yours'

/** The three the Studio carries; a font a person brought is named `yours` and is none of them. */
type CarriedId = Exclude<FamilyId, 'yours'>

interface Family {
  readonly id: CarriedId
  /** Its files, face by face; none for the renderer's own. */
  readonly files: { readonly [K in keyof PageFaces]: FaceFile } | null
}

const four = (name: 'LiberationSerif' | 'LiberationSans'): NonNullable<Family['files']> => ({
  normal: `${name}-Regular`,
  bold: `${name}-Bold`,
  italic: `${name}-Italic`,
  boldItalic: `${name}-BoldItalic`,
})

export const FAMILIES: readonly Family[] = [
  { id: 'modern', files: null },
  { id: 'plain', files: four('LiberationSans') },
  { id: 'classic', files: four('LiberationSerif') },
]

const facesOf = ({ files }: Family): PageFaces | null =>
  files === null ? null : { normal: digests[files.normal], bold: digests[files.bold], italic: digests[files.italic], boldItalic: digests[files.boldItalic] }

/** The faces of the carried family `id`, by digest; null for Modern, whose faces the Studio has no file of. */
export const carriedFaces = (id: FamilyId): PageFaces | null => facesOf(FAMILIES.find((each) => each.id === id) ?? { id: 'modern', files: null })

/**
 * The family `report` is written in; `yours` for a font a person brought,
 * once `yours` knows its digest; null for one of its template's own.
 */
export function familyIn(report: ReportDefinition, yours: (digest: string) => boolean = () => false): FamilyId | null {
  const faces = pageFaces(report)
  const now = JSON.stringify(faces)
  const known = FAMILIES.find((family) => JSON.stringify(facesOf(family)) === now)?.id
  if (known !== undefined) return known
  return faces !== null && yours(faces.normal) ? 'yours' : null
}

/** The faces of `id` as a report names them, once `keep` was handed the bytes of each. */
export async function readyFaces(id: FamilyId, keep: (digest: string, bytes: Uint8Array) => void): Promise<PageFaces | null> {
  const family = FAMILIES.find((each) => each.id === id)
  if (family === undefined || family.files === null) return null
  await Promise.all(Object.values(family.files).map(async (file) => keep(digests[file], await faceBytes(file))))
  return facesOf(family)
}

/** The upright face of `id`, for a word shown in it; undefined for the renderer's own, which only that has. */
export async function sampleOf(id: FamilyId): Promise<Uint8Array | undefined> {
  const files = FAMILIES.find((each) => each.id === id)?.files
  if (id === 'yours') return undefined
  return files == null ? undefined : faceBytes(files.normal)
}
