/*
 * What a packed package carries, as npm installed it from its tarball:
 *
 *   node packed-files.mjs <package>
 *
 * Every file under node_modules/<package> is to be its manifest, its
 * README, its licence files or under its dist/, and nothing else. The
 * envelope writer's tests read an excerpt of the signing service's OpenAPI
 * file, kept in its fixtures/ outside its manifest's `files`, which no
 * tarball is to carry (0072): a manifest that named fixtures/, or a build
 * that copied the excerpt beside its code, fails here, naming the file.
 * What dist/ holds is the build's, and the release report's hash of it.
 */
import { readdirSync } from 'node:fs'
import { join, relative } from 'node:path'

const name = process.argv[2]
if (name === undefined) throw new Error('name the package whose packed files to list')

/** The files a published package carries beside its dist/. */
const BESIDE = new Set(['package.json', 'README.md', 'LICENSE.md', 'NOTICE'])

const root = join('node_modules', ...name.split('/'))
const files = readdirSync(root, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => relative(root, join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
  .sort()
const stray = files.filter((file) => !BESIDE.has(file) && !file.startsWith('dist/'))
if (stray.length > 0) throw new Error(`${name} was packed with files beside its manifest, its README, its licence files and its dist/: ${stray.join(', ')}`)
if (!files.some((file) => file.startsWith('dist/'))) throw new Error(`${name} was packed with no dist/`)
for (const file of BESIDE) if (!files.includes(file)) throw new Error(`${name} was packed without ${file}`)
console.log(`ok: ${name} was packed with ${String(files.length)} files, its manifest, its README, its licence files and its dist/ alone`)
