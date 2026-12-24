/**
 * The faces a render prints in, loaded into the page from the bytes the
 * render handed over (0122, 0123), so that words typed on the paper are set
 * in the very font the PDF embeds. Nothing is fetched: a font made of bytes
 * asks no address, and the page's policy has none to allow.
 */
import type { DrawnFace } from '@formancy/report-render-pdf/browser'
import { familyOf } from './writable.js'

/** What is loaded, by the face's name: a face of other bytes under the same name takes its place. */
const loaded = new Map<string, { readonly bytes: Uint8Array; readonly face: FontFace; readonly ready: Promise<unknown> }>()

const same = (one: Uint8Array, other: Uint8Array): boolean => one.length === other.length && one.every((byte, index) => byte === other[index])

/** Loads each of `faces` the page has not loaded yet, and waits for them all. */
export async function loadFaces(faces: ReadonlyMap<string, DrawnFace>): Promise<void> {
  await Promise.all(
    [...faces].map(([name, { bytes }]) => {
      const known = loaded.get(name)
      if (known !== undefined && same(known.bytes, bytes)) return known.ready
      if (known !== undefined) document.fonts.delete(known.face)
      const copy = Uint8Array.from(bytes)
      const face = new FontFace(familyOf(name), copy)
      document.fonts.add(face)
      const ready = face.load()
      loaded.set(name, { bytes: copy, face, ready })
      return ready
    }),
  )
}
