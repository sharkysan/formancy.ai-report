/**
 * A formancy form's photos, from the bytes the host hands over (0070).
 *
 * A file field's answer is a list of stored files, `{ id, name, size,
 * contentType, storageKey }`, never the bytes: the storage key says where
 * the deployment keeps them, opaque to everything but its server. The host
 * hands the bytes over through its lookup, synchronously, as the runtime's
 * lookup of an approved asset does; the bridge fetches nothing. Of each
 * answer it refuses bytes past `MAX_ASSET_BYTES` before reading them, and
 * of another length than the stored size; knows the picture by its bytes,
 * by `sniffImage`, never by the stored type or name, and reads a PNG or a
 * JPEG and nothing else; writes it again by `withoutImageMetadata`, which
 * reads it whole by `imageHeader`, and what it wrote again, so that what
 * the renderer would refuse is refused here, in report-spec's words, and
 * a JPEG's metadata never reaches a PDF; and pins what it returns by
 * `assetDigest`.
 *
 * A file's name, its storage key and its content type are the customer's:
 * no message holds one, and a lookup's exception, which may name the file,
 * is kept from the read.
 */
import type { AssetResolver, ImageBytes } from '@formancy/report-runtime'
import { assetDigest, MAX_ASSET_BYTES, sniffImage, withoutImageMetadata } from '@formancy/report-spec'
import { isStoredFile } from '@formancy/spec'
import type { StoredFile } from '@formancy/spec'

/** A stored file a read asks the host's bytes of, as the submission stores it: where the deployment keeps it, how many bytes it is, and the type a browser said it was. */
export interface StoredFileRef {
  readonly storageKey: string
  readonly size: number
  readonly contentType: string
}

/** The host's lookup of a stored file's bytes, or undefined where it has none. Synchronous, as the runtime's lookup of an approved asset is: a host fetches what `filesToRead` names before it reads. */
export type FileLookup = (file: StoredFileRef) => Uint8Array | undefined

/** `value`, a copied file field's answer, as its stored files, each formancy's shape; undefined where it is no such list. */
export function storedFiles(value: unknown): readonly StoredFile[] | undefined {
  return Array.isArray(value) && value.every((file) => isStoredFile(file)) ? value : undefined
}

/** What a read asks the host of a stored file: the three things the lookup is given, copied, and nothing that names it to a person. */
export const refOf = (file: StoredFile): StoredFileRef => ({ storageKey: file.storageKey, size: file.size, contentType: file.contentType })

/** Why a stored file can be read of no host: a size past `MAX_ASSET_BYTES`, refused before the host is asked; or undefined. */
export function sizeRefusal(file: StoredFileRef): string | undefined {
  return file.size > MAX_ASSET_BYTES ? `is a file of more than the ${MAX_ASSET_BYTES} bytes an image may have, refused before it is read` : undefined
}

/** What a photo is read as: a PNG or a JPEG, which the renderer draws, and nothing else. */
export type PhotoType = 'image/png' | 'image/jpeg'

/**
 * What the bridge reads a photo as, known by its bytes, and the extensions
 * a browser's file chooser offers each under: the one list of what it
 * reads, which the generator holds a file field's `accept` to
 * (`generate-media.ts`).
 */
export const PHOTO_TYPES: { readonly [T in PhotoType]: readonly string[] } = {
  'image/png': ['.png'],
  'image/jpeg': ['.jpeg', '.jpg', '.jpe', '.jfif'],
}

const isPhotoType = (type: string | undefined): type is PhotoType => type !== undefined && Object.hasOwn(PHOTO_TYPES, type)

/** A photo read: its bytes, as they print, and their media type; or why not, by the code it is refused with. */
export type PhotoRead =
  | { readonly ok: true; readonly mediaType: PhotoType; readonly bytes: Uint8Array }
  | { readonly ok: false; readonly code: 'missing-file' | 'file-lookup-failed' | 'invalid-file'; readonly why: string }

const invalid = (why: string): PhotoRead => ({ ok: false, code: 'invalid-file', why })

/** `TypedArray.prototype`'s `byteLength`, whose getter reads the length a typed array's own slot holds. */
const BYTE_LENGTH = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(Uint8Array.prototype) as object, 'byteLength')

/**
 * `array`'s length in bytes as its own slot holds it: `TypedArray`'s
 * getter, called on the value, never what a subclass's getter says, which
 * is the host's code. It throws for anything that is no typed array, a
 * Proxy of one among them.
 */
const byteLength = (array: Uint8Array): number => BYTE_LENGTH?.get?.call(array) as number

/** The bytes the host hands over for `file`, copied, or why they are none: no answer, an exception, which is not kept, or no bytes of the stored length. */
function handedOver(lookup: FileLookup | undefined, file: StoredFileRef): Uint8Array | PhotoRead {
  if (lookup === undefined) return { ok: false, code: 'missing-file', why: 'has no bytes the host hands over: it gave no lookup of stored files' }
  let answer: unknown
  try {
    // Read inside the guard too: a Uint8Array's subclass is the host's code, and may throw.
    answer = lookup({ ...file })
    if (answer === undefined)
      return {
        ok: false,
        code: 'missing-file',
        why: 'has no bytes the host hands over; a photo it cannot hand over refuses the read, and never prints as nothing',
      }
    if (!(answer instanceof Uint8Array)) return invalid('is no bytes, as the host answered it')
    if (byteLength(answer) !== file.size) return invalid('is bytes of another length than the submission stored, so not the file it recorded')
    // Copied here, so that nothing the host changes afterwards reaches the report.
    return new Uint8Array(answer)
  } catch {
    return { ok: false, code: 'file-lookup-failed', why: 'could not be had: the host’s lookup of it failed' }
  }
}

/** The photo `file` is, from the bytes the host hands over through `lookup`, written as it prints; or why not. */
export function readPhoto(lookup: FileLookup | undefined, file: StoredFileRef): PhotoRead {
  const bytes = handedOver(lookup, file)
  if (!(bytes instanceof Uint8Array)) return bytes
  // Known by its bytes alone: the stored type and name are what a browser said of a file a person chose.
  const sniffed = sniffImage(bytes)
  if (!isPhotoType(sniffed)) return invalid('is no PNG and no JPEG by its bytes: a photo prints as one of the two, and a host converts any other')
  const written = withoutImageMetadata(bytes)
  return written.ok ? { ok: true, mediaType: sniffed, bytes: written.bytes } : invalid(written.message)
}

/**
 * The images one read returned, by asset: each a drawn mark or a photo,
 * with its digest and its bytes as they print. Its lookup, of the
 * runtime's shape, answers exactly those, by their asset and their
 * digest, a copy each time, and nothing else.
 */
export class ReadImages {
  readonly #held = new Map<string, { readonly digest: string; readonly mediaType: string; readonly bytes: Uint8Array }>()

  /** Holds `bytes` as `asset`, and gives the value an image field holds of them: the asset and their digest. */
  add(asset: string, mediaType: string, bytes: Uint8Array): { readonly asset: string; readonly digest: string } {
    const digest = assetDigest(bytes)
    this.#held.set(asset, { digest, mediaType, bytes })
    return { asset, digest }
  }

  readonly lookup: AssetResolver = (ref): ImageBytes | undefined => {
    if (typeof ref !== 'object' || ref === null) return undefined
    const held = this.#held.get(ref.asset)
    return held === undefined || held.digest !== ref.digest ? undefined : { mediaType: held.mediaType, bytes: held.bytes.slice() }
  }
}
