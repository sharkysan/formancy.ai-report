/**
 * The bytes of each font a page may be written in, loaded as somebody asks
 * for it: each a script of its own, about half a megabyte. This file is
 * what `embedded-notices.ts` names their licence by.
 */
import type { FaceFile } from './files.js'

const LOAD: { readonly [F in FaceFile]: () => Promise<{ readonly default: string }> } = {
  'LiberationSerif-Regular': () => import('virtual:formancy-report-face/LiberationSerif-Regular'),
  'LiberationSerif-Bold': () => import('virtual:formancy-report-face/LiberationSerif-Bold'),
  'LiberationSerif-Italic': () => import('virtual:formancy-report-face/LiberationSerif-Italic'),
  'LiberationSerif-BoldItalic': () => import('virtual:formancy-report-face/LiberationSerif-BoldItalic'),
  'LiberationSans-Regular': () => import('virtual:formancy-report-face/LiberationSans-Regular'),
  'LiberationSans-Bold': () => import('virtual:formancy-report-face/LiberationSans-Bold'),
  'LiberationSans-Italic': () => import('virtual:formancy-report-face/LiberationSans-Italic'),
  'LiberationSans-BoldItalic': () => import('virtual:formancy-report-face/LiberationSans-BoldItalic'),
}

/** `file`'s bytes, loaded once by the browser however often they are asked for. */
export async function faceBytes(file: FaceFile): Promise<Uint8Array> {
  const { default: base64 } = await LOAD[file]()
  return Uint8Array.from(atob(base64), (character) => character.charCodeAt(0))
}
