import { imageHeader, sniffImage } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import {
  FLAT_HANDOVER_SUBMISSION_V1,
  FLAT_HANDOVER_SUBMISSION_V2,
  FLAT_HANDOVER_V1,
  FLAT_HANDOVER_V2,
  HANDOVER_BOX,
  HANDOVER_METADATA,
  handoverFile,
} from './flat-handover.js'

/**
 * The flat handover fixture says what it is (0073): two versions of one
 * form that differ by a declared rename and an added photo, a submission
 * of each answering its own version, the photos a host keeps for them,
 * and a mark drawn inside the version's box. That a version is valid to
 * the pinned `@formancy/spec`, and what formancy's `diffSchemas` reads
 * of the two, is report-forms' `starter.test.ts` to hold: the corpus does
 * not depend on `@formancy/spec` or the bridge.
 */

type Field = { readonly key: string; readonly type: string; readonly renamedFrom?: string; readonly fields?: readonly Field[] }

const fieldsOf = (form: Readonly<Record<string, unknown>>): readonly Field[] => (form['model'] as { readonly fields: readonly Field[] }).fields
const defectsOf = (form: Readonly<Record<string, unknown>>): readonly Field[] => fieldsOf(form).find((field) => field.key === 'defects')?.fields ?? []
const keysOf = (fields: readonly Field[]): string[] => fields.map((field) => field.key)
const rowsOf = (data: Readonly<Record<string, unknown>>): readonly Readonly<Record<string, unknown>>[] =>
  data['defects'] as readonly Readonly<Record<string, unknown>>[]

/** A stored file as formancy's server keeps one: what it is and where it went, never its bytes. */
interface Stored {
  readonly id: string
  readonly name: string
  readonly size: number
  readonly contentType: string
  readonly storageKey: string
}

const photosOf = (data: Readonly<Record<string, unknown>>): readonly Stored[] => data['photos'] as readonly Stored[]

/** Whether `bytes` holds `part`, byte for byte, at some offset. */
const holds = (bytes: Uint8Array, part: readonly number[]): boolean => bytes.some((_, at) => part.every((byte, index) => bytes[at + index] === byte))

describe('the flat handover', () => {
  // The review's proof on the PDF follows one declared rename and says one
  // added field (0048): were anything else different between the versions,
  // the review would follow or say more than the record claims; and were
  // the rename not declared, nothing would be followed at all.
  test('version 2 renames the room `space`, declared, and adds a photo to each defect’s row, and nothing else', () => {
    const space = defectsOf(FLAT_HANDOVER_V2).find((field) => field.key === 'space')
    expect(space?.renamedFrom).toBe('room')
    expect(keysOf(defectsOf(FLAT_HANDOVER_V2))).toEqual(['ref', 'space', 'description', 'urgency', 'photo'])
    expect(defectsOf(FLAT_HANDOVER_V2).find((field) => field.key === 'photo')?.type).toBe('file')
    const { renamedFrom: _from, ...rest } = space as Field
    const restored = {
      ...FLAT_HANDOVER_V2,
      model: {
        fields: fieldsOf(FLAT_HANDOVER_V2).map((field) =>
          field.key === 'defects'
            ? {
                ...field,
                fields: (field.fields ?? []).filter((row) => row.key !== 'photo').map((row) => (row.key === 'space' ? { ...rest, key: 'room' } : row)),
              }
            : field,
        ),
      },
    }
    expect(restored).toEqual(FLAT_HANDOVER_V1)
  })

  // A submission with an answer under a key its version does not have is
  // one of another form; a version-1 row that held `space`, or a version-2
  // row that held `room`, would print, or be refused, for the wrong
  // reason. The starter's data runs onto a second page only if there are
  // many defects, and its table orders them only if they arrive out of
  // the order of their references.
  test('each submission answers its own version, the first with many defects out of the order of their references', () => {
    for (const [form, { data }] of [
      [FLAT_HANDOVER_V1, FLAT_HANDOVER_SUBMISSION_V1],
      [FLAT_HANDOVER_V2, FLAT_HANDOVER_SUBMISSION_V2],
    ] as const) {
      expect(Object.keys(data).filter((key) => !keysOf(fieldsOf(form)).includes(key))).toEqual([])
      for (const row of rowsOf(data)) expect(Object.keys(row).filter((key) => key !== '_id' && !keysOf(defectsOf(form)).includes(key))).toEqual([])
    }
    expect(rowsOf(FLAT_HANDOVER_SUBMISSION_V1.data).every((row) => typeof row['room'] === 'string' && !Object.hasOwn(row, 'space'))).toBe(true)
    expect(rowsOf(FLAT_HANDOVER_SUBMISSION_V2.data).every((row) => typeof row['space'] === 'string' && !Object.hasOwn(row, 'room'))).toBe(true)
    const refs = rowsOf(FLAT_HANDOVER_SUBMISSION_V1.data).map((row) => row['ref'] as string)
    expect(refs.length).toBeGreaterThan(15)
    expect(refs).not.toEqual([...refs].sort())
    expect(FLAT_HANDOVER_SUBMISSION_V1.id).not.toBe(FLAT_HANDOVER_SUBMISSION_V2.id)
  })

  // The photos the host hands over by their storage keys: a PNG of 64 by
  // 48 pixels, one of 48 by 64 and a JPEG of 48 by 32, known apart on the
  // PDF by those sizes; each of the size its stored file records, or the
  // bridge refuses it as another file. Each is read by report-spec's
  // header, so a photo it refused could not pass as one of another size.
  // The JPEG stands upright -- its Exif block says orientation 1, which
  // the header reports as no orientation -- and carries what a phone
  // writes of where it was taken, an Exif block's GPS directory and an XMP
  // packet, which the bridge drops (0070): without them, the PDF's stream
  // could not show that it holds none.
  test('its photos are PNGs of 64 by 48 and 48 by 64 pixels and an upright JPEG of 48 by 32 carrying a position, each of its stored size', () => {
    const photos = photosOf(FLAT_HANDOVER_SUBMISSION_V1.data)
    const read = photos.map((file) => {
      const bytes = handoverFile(file) ?? new Uint8Array()
      const header = imageHeader(bytes)
      if (!header.ok) throw new Error(`report-spec refused the photo ${file.storageKey}: ${header.code}`)
      return { type: sniffImage(bytes), stored: bytes.length === file.size, size: [header.width, header.height], turned: Object.hasOwn(header, 'orientation') }
    })
    expect(read).toEqual([
      { type: 'image/png', stored: true, size: [64, 48], turned: false },
      { type: 'image/png', stored: true, size: [48, 64], turned: false },
      { type: 'image/jpeg', stored: true, size: [48, 32], turned: false },
    ])
    const jpeg = handoverFile(photos[2] as Stored) ?? new Uint8Array()
    expect([holds(jpeg, HANDOVER_METADATA.gpsTag), holds(jpeg, HANDOVER_METADATA.xmp)]).toEqual([true, true])
    for (const file of photosOf(FLAT_HANDOVER_SUBMISSION_V2.data)) expect(handoverFile(file)?.length).toBe(file.size)
  })

  // formancy's engine refuses a point outside the box its version states,
  // and one that is no whole number (0070): a mark that left the box would
  // be refused by the bridge, and the starter would print no signature.
  test('its mark is strokes of whole points, each inside the version’s box', () => {
    const signature = fieldsOf(FLAT_HANDOVER_V1).find((field) => field.key === 'signature') as Field & { readonly box?: readonly number[] }
    expect(signature.box).toEqual(HANDOVER_BOX)
    const strokes = (FLAT_HANDOVER_SUBMISSION_V1.data['signature'] as { readonly drawn: readonly (readonly (readonly [number, number])[])[] }).drawn
    expect(strokes.length).toBeGreaterThan(1)
    const outside = strokes
      .flat()
      .filter(([x, y]) => !Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x > HANDOVER_BOX[0] || y > HANDOVER_BOX[1])
    expect(outside).toEqual([])
    expect(strokes.every((stroke) => stroke.length > 1)).toBe(true)
  })
})
