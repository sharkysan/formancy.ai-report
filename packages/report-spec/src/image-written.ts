/**
 * What the photo writer of `image-metadata.ts` writes of an image, and the
 * one copy both kinds' writers make: a module of its own so that neither
 * imports the writer that imports it.
 */
import type { ImageRefusal, RasterHeader } from './image-header.js'

/** What a writer wrote of an image, with the header `imageHeader` read of the image; or why it wrote nothing. */
export type Written = { readonly ok: true; readonly header: RasterHeader; readonly bytes: Uint8Array } | ImageRefusal

/**
 * Copies `bytes` from `start` to `end` into `written` at `at`, and answers
 * where the next copy goes: a short run byte by byte, since a view made of
 * each of a million segments costs more than the copy, and a long one, an
 * image's data, whole.
 */
export function copied(bytes: Uint8Array, start: number, end: number, written: Uint8Array, at: number): number {
  if (end - start > 64) written.set(bytes.subarray(start, end), at)
  else for (let index = start; index < end; index++) written[at + index - start] = bytes[index]!
  return at + end - start
}
