/**
 * What a final render writes into its PDF so that a signing writer can
 * refuse places, or a document, that were not read from those bytes
 * (0151). The digest of the PDF still shows the bytes are the render's;
 * these marks show the places and, for the payload writer, the document
 * belong to them. A host that rewrites the PDF and computes every digest
 * again is not seen, as a host that recomputes the PDF's digest is not.
 *
 * The marks are ASCII a PDF writer leaves in the file as written, so a
 * reader that does not parse the PDF can still find them.
 */
import { assetDigest } from './digest.js'

/** The mark a final render of named signing places writes, followed by the places' binding. */
export const PLACES_MARK = 'FormancyPlaces:'

/** The mark that same render writes of the document it drew, followed by the document's binding. */
export const DOCUMENT_MARK = 'FormancyDocument:'

/** A place as a final render reports it, as far as its binding reads it. */
export interface BoundPlace {
  readonly id: string
  readonly signer: string
  readonly mark: string
  readonly page: number
  readonly pageWidth: number
  readonly pageHeight: number
  readonly box: { readonly left: number; readonly top: number; readonly width: number; readonly height: number }
}

/** The SHA-256 of `places` in the order given, each by the fields a writer holds, written as a report names a digest. */
export function placesBinding(places: readonly BoundPlace[]): string {
  const canonical = places.map((place) => {
    const box = place?.box
    return {
      id: place?.id,
      signer: place?.signer,
      mark: place?.mark,
      page: place?.page,
      pageWidth: place?.pageWidth,
      pageHeight: place?.pageHeight,
      box: { left: box?.left, top: box?.top, width: box?.width, height: box?.height },
    }
  })
  return assetDigest(utf8(JSON.stringify(canonical)))
}

/**
 * The SHA-256 of `document` as plain data: lists and objects by sorted
 * keys, bytes by their digest, and anything else refused as no document a
 * render drew. Written as a report names a digest.
 */
export function documentBinding(document: unknown): string {
  return assetDigest(utf8(canonical(document, new Set())))
}

/** Whether `pdf` holds `mark` followed by `binding`, as the renderer wrote them. */
export function holdsBinding(pdf: Uint8Array, mark: string, binding: string): boolean {
  const needle = utf8(`${mark}${binding}`)
  if (needle.length === 0 || pdf.length < needle.length) return false
  outer: for (let at = 0; at <= pdf.length - needle.length; at++) {
    for (let i = 0; i < needle.length; i++) if (pdf[at + i] !== needle[i]) continue outer
    return true
  }
  return false
}

/** `pdf` with `mark` and `binding` written after its bytes, for a test whose PDF is not a render's. */
export function withBinding(pdf: Uint8Array, mark: string, binding: string): Uint8Array {
  const extra = utf8(`\n%${mark}${binding}\n`)
  const out = new Uint8Array(pdf.length + extra.length)
  out.set(pdf)
  out.set(extra, pdf.length)
  return out
}

/** A text as UTF-8 bytes: report-spec's ES2023 library has no `TextEncoder`. */
function utf8(text: string): Uint8Array {
  const bytes: number[] = []
  for (const character of text) {
    const code = character.codePointAt(0) as number
    if (code < 0x80) bytes.push(code)
    else if (code < 0x800) bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f))
    else if (code < 0x10000) bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f))
    else bytes.push(0xf0 | (code >> 18), 0x80 | ((code >> 12) & 0x3f), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f))
  }
  return Uint8Array.from(bytes)
}

function canonical(value: unknown, seen: Set<object>): string {
  if (value === null) return 'null'
  if (typeof value === 'string' || typeof value === 'boolean') return JSON.stringify(value)
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new TypeError('a document a render drew holds no infinite number')
    return JSON.stringify(value)
  }
  if (value === undefined) return 'null'
  if (typeof value !== 'object') throw new TypeError('a document a render drew is plain data')
  // A cycle is no document a render drew; the writer refuses it as
  // invalid-document before it binds, and a test may still hand one over.
  if (seen.has(value)) return '"cycle"'
  seen.add(value)
  try {
    if (ArrayBuffer.isView(value)) return JSON.stringify(assetDigest(viewBytes(value)))
    if (Array.isArray(value)) return `[${value.map((item) => canonical(item, seen)).join(',')}]`
    const prototype: unknown = Object.getPrototypeOf(value)
    if (prototype !== Object.prototype && prototype !== null) throw new TypeError('a document a render drew is a list or a plain object')
    const keys = Object.keys(value).sort()
    return `{${keys.map((key) => `${JSON.stringify(key)}:${canonical((value as Record<string, unknown>)[key], seen)}`).join(',')}}`
  } finally {
    seen.delete(value)
  }
}

function viewBytes(value: ArrayBufferView): Uint8Array {
  return new Uint8Array(value.buffer, value.byteOffset, value.byteLength)
}
