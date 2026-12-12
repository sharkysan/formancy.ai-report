/**
 * A formancy form's signature and its photos in the header of a report
 * generated from it (0070): what the mapping reads of each (`kinds.ts`)
 * declared as the fields a report reads, and handed to the layout as one
 * block, which lays the image boxes out.
 *
 * - A signature is two fields, the typed name, a `string` by `typed`, and
 *   the drawn mark, an `image` by `drawn`, both nullable: either route
 *   leaves the other null, and nobody need sign. Its box is the version's
 *   box's proportions, three to one where it states none, and a box the
 *   bridge draws no mark in leaves the signature out, said.
 * - A file field whose `accept` admits images alone is its count, an
 *   `integer`, and up to `MAX_GENERATED_PHOTOS` places, each an `image` by
 *   its place, or the version's `maxItems` where that is fewer. Any other
 *   file field may hold a document as well as a photo, and is left out,
 *   said, so that no submission that attached one is refused for it.
 *
 * Every field of one formancy field is labelled by its label, so that a
 * review's relabel finds each (0048); its line prints the label whole, and
 * a field is labelled by the key where the label is longer than a field's
 * label holds, as every line's is.
 */
import { MAX_LABEL_LENGTH, isFieldKey } from '@formancy/report-spec'
import type { FieldContract, FieldType } from '@formancy/report-spec'
import type { FieldDef } from '@formancy/spec'
import { named } from './errors.js'
import { claimed, MAX_LINE_LABEL, mayBeNull, note, saidOf, tooDeep } from './generate-fields.js'
import type { Draft, Place, Planned } from './generate-fields.js'
import { labelOf, printable } from './generate-labels.js'
import type { GenerateNote } from './notes.js'
import { boxRefusal } from './signature.js'

/** The most places for photos a generated report lays out of one file field: two rows of two, a first draft's, which an author widens by hand. */
export const MAX_GENERATED_PHOTOS = 4

/** The proportions of a mark's box, width to height, where the version states no box: a line to sign on, chosen. */
export const UNBOXED_RATIO = 3

/** A part of the header that prints images, before it is laid out. */
export type MediaBlock =
  | {
      readonly kind: 'signature'
      /** The typed name, which its label's line prints. */
      readonly typed: Planned
      /** The drawn mark, in a box of `ratio`, width to height. */
      readonly drawn: Planned
      readonly ratio: number
    }
  | {
      readonly kind: 'photos'
      /** How many files the submission holds, which its label's line prints. */
      readonly count: Planned
      /** Each place, from the first. */
      readonly places: readonly Planned[]
    }

/** An image media type, by its subtype's syntax, or every image. */
const IMAGE_TYPE = /^image\/(?:\*|[a-z0-9][a-z0-9!#$&^_.+-]*)$/

/** The extensions of images, as a browser's file chooser offers them: what an `accept` of these alone admits is an image. */
const IMAGE_EXTENSIONS: ReadonlySet<string> = new Set([
  '.avif',
  '.bmp',
  '.gif',
  '.heic',
  '.heif',
  '.jfif',
  '.jpe',
  '.jpeg',
  '.jpg',
  '.png',
  '.svg',
  '.tif',
  '.tiff',
  '.webp',
])

/**
 * Whether `accept` admits images alone: it names one at least, and each,
 * as the HTML attribute reads it -- trimmed, in any case -- is an image's
 * media type, every image's, or an image's extension. A file field without
 * one admits any file.
 */
export function imagesAlone(accept: readonly string[] | undefined): boolean {
  if (accept === undefined || accept.length === 0) return false
  return accept.every((entry) => {
    const token = entry.trim().toLowerCase()
    return IMAGE_TYPE.test(token) || IMAGE_EXTENSIONS.has(token)
  })
}

/** One field of the block: its id, its type, the member it reads, and whether it may hold no answer. */
interface Part {
  readonly id: string
  readonly type: FieldType
  readonly member?: string
  readonly nullable: boolean
}

/**
 * Whether `def` is left out of the header, after saying why at `where`: a
 * file field that may hold another file than a photo, and a signature
 * whose box the bridge draws no mark in.
 */
function leftOut(draft: Draft, def: FieldDef, path: string, where: string): boolean {
  if (def.type === 'file' && !imagesAlone(def.accept)) {
    note(
      draft,
      'files-excluded',
      where,
      `${named(path)} is left out: a file field whose accept is absent or admits more than images may hold a document as well as a photo, and a report prints photos alone`,
    )
    return true
  }
  const refusal = def.type === 'signature' ? boxRefusal(def.box) : undefined
  if (refusal === undefined) return false
  note(draft, 'unsupported-excluded', where, `${named(path)} is left out: a signature whose box has ${refusal}, so no mark is drawn of it`)
  return true
}

/** The parts of `def`, a signature or a file field of photos, and what is said of what was assumed of them, before their labels. */
function partsOf(draft: Draft, def: FieldDef, place: Place, path: string): { readonly parts: readonly Part[]; readonly said: GenerateNote } {
  if (def.type === 'signature')
    return {
      parts: [
        { id: `${def.key}_drawn`, type: 'image', member: 'drawn', nullable: true },
        { id: `${def.key}_typed`, type: 'string', member: 'typed', nullable: true },
      ],
      said: {
        code: 'signature-drawn-or-typed',
        path: '',
        message: `${named(path)} is a signature, drawn or typed: the mark prints in a box under its label's line, and a typed name on that line, the box hidden`,
      },
    }
  const shown = Math.min(MAX_GENERATED_PHOTOS, def.maxItems ?? MAX_GENERATED_PHOTOS)
  const places = Array.from({ length: shown }, (_, index): Part => ({
    id: `${def.key}_${index + 1}`,
    type: 'image',
    member: String(index + 1),
    nullable: true,
  }))
  return {
    parts: [{ id: def.key, type: 'integer', member: 'count', nullable: mayBeNull(draft, def, place, path) }, ...places],
    said: {
      code: 'photos-shown',
      path: '',
      message: `${named(path)} may hold more files than the ${shown} places the report shows for photos: past them, a submission's photos print as their count alone`,
    },
  }
}

/**
 * The block `def`, a signature or a file field, prints in the header at
 * `place`, what is said of it noted at `where`, its place in the form; or
 * undefined after listing it as left out or refusing it.
 */
export function mediaOf(
  draft: Draft,
  def: FieldDef,
  place: Place,
  where: string,
): { readonly block: MediaBlock; readonly fields: readonly Planned[] } | undefined {
  const keys = [...place.keys, def.key]
  const path = `${place.target}${def.key}`
  if (leftOut(draft, def, path, where) || tooDeep(draft, keys, path, where)) return undefined
  const label = labelOf(draft, def.label, def.key)
  if (!printable(draft, label.text, where, named(path))) return undefined
  if (label.text.length > MAX_LINE_LABEL) {
    draft.f.report(
      where,
      'label-too-long',
      `${named(path)} is labelled longer than the ${MAX_LINE_LABEL} characters a line holds before its value; it is refused, never cut short`,
    )
    return undefined
  }
  const { parts, said } = partsOf(draft, def, place, path)
  if (parts.some((part) => !isFieldKey(part.id))) {
    draft.f.report(
      where,
      'id-too-long',
      `${named(path)}'s key leaves no room in a field key's 64 characters for what it is read as, so its fields have no id a report takes; it is refused, never cut short`,
    )
    return undefined
  }
  if (!parts.every((part) => claimed(draft, 'header', part.id, { path }, where))) return undefined
  const fitted = label.text.length <= MAX_LABEL_LENGTH ? label.text : def.key
  const many = def.type === 'file' && (def.maxItems === undefined || def.maxItems > parts.length - 1)
  if (def.type === 'signature' || many) draft.notes.push({ ...said, path: where })
  draft.notes.push(...saidOf(label, where, named(path), 'key'))
  if (fitted !== label.text)
    note(
      draft,
      'long-label',
      where,
      `${named(path)} is labelled longer than the ${MAX_LABEL_LENGTH} characters a field's label holds: its line prints the label whole, and its fields are labelled by its key`,
    )
  const count = parts[0] as Part
  if (def.type === 'file' && !count.nullable)
    note(
      draft,
      'present-always',
      where,
      `${named(path)}'s count is declared never null: the version requires it, and no rule hides it, what holds it or its page`,
    )
  const fields = parts.map((part): Planned => {
    const field: FieldContract = {
      id: part.id,
      type: part.type,
      label: fitted,
      nullable: part.nullable,
      form: { path: keys.join('.'), ...(part.member === undefined ? {} : { member: part.member }) },
    }
    return { field, line: label.text, prints: 'plain' }
  })
  const block: MediaBlock =
    def.type === 'signature'
      ? { kind: 'signature', drawn: fields[0] as Planned, typed: fields[1] as Planned, ratio: def.box === undefined ? UNBOXED_RATIO : def.box[0] / def.box[1] }
      : { kind: 'photos', count: fields[0] as Planned, places: fields.slice(1) }
  return { block, fields }
}
