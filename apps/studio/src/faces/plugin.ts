/**
 * The Vite plugin that hands the page the fonts a page may be written in
 * (0148), each as one module of its bytes in base64, which the page loads
 * once somebody asks for it: its policy lets it fetch nothing, and a script
 * of its own it may load. Beside them one small module of their digests, by
 * which a report names them, worked out here from the very files.
 *
 * Only `vite.config.ts` and a test import this file; nothing the page loads
 * does. The files are Liberation Serif and Sans 2.1.5 as their release
 * ships them, whose licence `embedded-notices.ts` names.
 */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'
import { FACE_FILES } from './files.js'
import type { FaceFile } from './files.js'

/** Where the files are: the renderer has two of them for the QR-bill's slip, and the corpus the rest. */
const FOLDERS = { renderer: 'report-render-pdf/fonts', corpus: 'report-corpus/src/fixtures/host-fonts' } as const
const inRenderer: readonly FaceFile[] = ['LiberationSans-Regular', 'LiberationSans-Bold']

const bytesOf = (file: FaceFile): Buffer =>
  readFileSync(fileURLToPath(new URL(`../../../../packages/${inRenderer.includes(file) ? FOLDERS.renderer : FOLDERS.corpus}/${file}.ttf`, import.meta.url)))

const DIGESTS_IMPORT = 'virtual:formancy-report-face-digests'
const FACE_IMPORT = 'virtual:formancy-report-face/'

/** The modules' ids once resolved, this repository's own by what the notices plugin is told: the fonts in them are named there by the file that asks for them. */
export const FACE_MODULES: readonly string[] = [`\0${DIGESTS_IMPORT}`, ...FACE_FILES.map((file) => `\0${FACE_IMPORT}${file}`)]

export function faces(): Plugin {
  return {
    name: 'formancy-report:faces',
    resolveId: (id) => (FACE_MODULES.includes(`\0${id}`) ? `\0${id}` : undefined),
    load(id) {
      if (id === FACE_MODULES[0])
        return `export default ${JSON.stringify(Object.fromEntries(FACE_FILES.map((file) => [file, `sha256:${createHash('sha256').update(bytesOf(file)).digest('hex')}`])))}\n`
      const file = FACE_FILES.find((each) => id === `\0${FACE_IMPORT}${each}`)
      return file === undefined ? undefined : `export default ${JSON.stringify(bytesOf(file).toString('base64'))}\n`
    },
  }
}
