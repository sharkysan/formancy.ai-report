// What release.yml's `check` and `check-sbom` jobs checked, pinned by sha256,
// and the refusal of anything else by the jobs after them (0014;
// formancy.ai-data 0035's shape).
//
// Every job of a run can write to its artefacts. So `check`, which holds
// `contents: read` and no secret, checks the release report the gates built
// and the tarballs, and writes their sha256 as its output. cdxgen, whose
// dependencies nothing locks, makes the SBOM in `sbom`, a job after it;
// `check-sbom`, a third, which cdxgen never ran in, holds the report and the
// tarballs to that pin, and the SBOM to what the report says a consumer's
// install brings (0017) and to a lockfile npm writes there of the same
// tarballs, and pins it (0116). `sign`, before it signs anything, and
// `github-release`, before it attaches anything, refuse a downloaded file that
// is not, byte for byte, one those two pinned, and a report that is not this
// run's, green and whole; publish.mjs asks the same for `publish`. What `sign`
// makes crosses to `github-release` the same way, and is pinned the same way
// (0134):
//
//   node scripts/release/pins.mjs check --release <r> --version <x.y.z> --report <dir> <tarball dir>   >> "$GITHUB_OUTPUT"
//   node scripts/release/pins.mjs sbom --report <dir> --installed <package-lock.json> <sbom dir>       >> "$GITHUB_OUTPUT"
//   node scripts/release/pins.mjs signatures <dir>                                                     >> "$GITHUB_OUTPUT"
//   node scripts/release/pins.mjs downloads --release <r> --version <x.y.z> --report <dir> <tarball dir> [--sbom <dir>] [--signatures <dir>]
//
// with GITHUB_SHA and GITHUB_RUN_ID, which every step has, and, for
// `downloads`, CHECKED, what `check` pinned, with `--sbom` CHECKED_SBOM, what
// `check-sbom` did, and with `--signatures` CHECKED_SIGNATURES, what `sign`
// did. `check` ends before cdxgen starts, so what it pins is
// what the gates uploaded. A pin is a file's path as both jobs download it.
// Each artefact is a directory of its own, read whole: fetched over the
// checkout, one could replace this file, and be judged by what it brought.
//
// Node's built-ins and the repository's own scripts only: the jobs that run
// this install nothing.

import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { basename, join, relative } from 'node:path'
import {
  installedTarballProblems,
  notesProblems,
  reportFilesProblems,
  reportProblems,
  sbomInstallProblems,
  sbomReportProblems,
} from '../release-report/verify-publish.mjs'
import { LICENSE_FIELD, LICENSE_FILES } from '../verify-licenses.mjs'
import { readTarball } from './tarball.mjs'

/** The hex sha256 of `bytes`. */
export const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex')

/** What a release reads of a tarball (`{ path, bytes }`): its file name and sha256, and its manifest's name, version and licence, and the licence files it carries. */
export function describe({ path, bytes }) {
  const entries = readTarball(bytes)
  const manifest = JSON.parse(entries.get('package/package.json')?.toString('utf8') ?? '{}')
  return {
    file: basename(path),
    sha256: sha256(bytes),
    name: manifest.name,
    version: manifest.version,
    license: manifest.license,
    carries: LICENSE_FILES.filter((file) => entries.has(`package/${file}`)),
  }
}

/**
 * What is wrong with a tarball a release would publish (`{ path, bytes }`):
 * not at `version`, declaring other terms than LICENSE_FIELD, or carrying no
 * LICENSE.md or NOTICE. Empty when nothing is.
 */
export function tarballProblems({ path, bytes }, version) {
  const { name, version: packed, license, carries } = describe({ path, bytes })
  const problems = []
  if (packed !== version) problems.push(`${path} is ${String(name)}@${String(packed)}, not at the release version ${version}`)
  if (license !== LICENSE_FIELD) problems.push(`${path} declares the licence ${String(license)}, not "${LICENSE_FIELD}"`)
  for (const file of LICENSE_FILES) if (!carries.includes(file)) problems.push(`${path} carries no ${file}`)
  return problems
}

/** What the SBOM's bytes are not: JSON, and a CycloneDX document. Empty when they are both. */
export function sbomProblems(bytes) {
  let document
  try {
    document = JSON.parse(bytes.toString('utf8'))
  } catch {
    return ['the SBOM is not JSON']
  }
  return document?.bomFormat === 'CycloneDX' ? [] : ['the SBOM is not a CycloneDX document']
}

/** The pins of `files` (`[{ path, bytes }]`): each file's path, '/'-separated, and the sha256 of its bytes, in path order. */
export function pinsOf(files) {
  return Object.fromEntries(files.map(({ path, bytes }) => [path.replaceAll('\\', '/'), sha256(bytes)]).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
}

/**
 * What differs between `checked` -- the JSON `pinsOf` wrote in `job`, as its
 * output carries it -- and `files`: changed bytes, a file nobody pinned, and a pinned
 * file that did not arrive. Pinning nothing is a problem too: an output that
 * never arrived is '', which must not read as "nothing to check".
 */
export function pinProblems(checked, files, job = 'check') {
  let pinned
  try {
    pinned = JSON.parse(checked ?? '')
  } catch {
    pinned = {}
  }
  if (typeof pinned !== 'object' || pinned === null || Object.keys(pinned).length === 0) return [`the ${job} job pinned no file`]
  const arrived = pinsOf(files)
  const problems = []
  for (const [file, digest] of Object.entries(arrived)) {
    if (!(file in pinned)) problems.push(`${file} was not checked by the ${job} job`)
    else if (pinned[file] !== digest) problems.push(`${file} is not the file the ${job} job checked`)
  }
  for (const file of Object.keys(pinned)) if (!(file in arrived)) problems.push(`${file} was checked but did not arrive`)
  return problems
}

/** Every file in `dir`, whatever directory of it holds it, as `{ path, bytes }`, its path as the workflow names it: relative to where the job runs, '/'-separated. */
export function filesIn(dir) {
  return readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((entry) => !entry.isDirectory())
    .map((entry) => join(entry.parentPath, entry.name))
    .sort()
    .map((file) => ({ path: relative(process.cwd(), file).replaceAll('\\', '/'), bytes: readFileSync(file) }))
}

/** The release report in `dir`, parsed. */
export const readReport = (dir) => JSON.parse(readFileSync(join(dir, 'release-report.json'), 'utf8'))

/** This run, as the report is held to it: the release and version given, and the commit and run GitHub says. */
function thisRun(release, version, env = process.env) {
  for (const name of ['GITHUB_SHA', 'GITHUB_RUN_ID']) if (!env[name]) throw new Error(`pins.mjs holds the report to this run, and ${name} is not set`)
  return { release, version, commit: env.GITHUB_SHA, runId: env.GITHUB_RUN_ID }
}

/**
 * Everything `check` refuses before it pins: the report, the files beside
 * it, the body, and the tarballs -- each at the version, under its licence,
 * and the install gate's.
 */
export function checkProblems({ reportDir, tarballDir, release, version, env = process.env }) {
  const files = filesIn(tarballDir)
  const tarballs = files.filter(({ path }) => path.endsWith('.tgz'))
  const notes = join(reportDir, 'RELEASE_NOTES.md')
  return [
    ...reportFilesProblems(readdirSync(reportDir)),
    ...(existsSync(join(reportDir, 'release-report.json')) ? reportProblems(readReport(reportDir), thisRun(release, version, env)) : []),
    ...notesProblems(existsSync(notes) ? readFileSync(notes, 'utf8') : null),
    ...(tarballs.length === 0 ? [`${tarballDir} holds no tarball`] : []),
    ...files.filter(({ path }) => !path.endsWith('.tgz')).map(({ path }) => `${path} is not a tarball`),
    ...tarballs.flatMap((file) => tarballProblems(file, version)),
    ...(existsSync(join(reportDir, 'release-report.json')) ? installedTarballProblems(readReport(reportDir), tarballs.map(describe)) : []),
  ]
}

/** What is wrong with the artefact `sbom` handed on, `[{ path, bytes }]`, before anything reads it: it is one file, and nothing beside it. */
export function oneSbomProblems(dir, files) {
  if (files.length === 1) return []
  return [`${dir} holds ${String(files.length)} files, not one SBOM${files.length === 0 ? '' : `: ${files.map(({ path }) => path).join(', ')}`}`]
}

/** Exit naming every problem, or say nothing was wrong. */
function settle(problems, what) {
  if (problems.length > 0) {
    console.error(`${what}:\n${problems.map((problem) => `  - ${problem}`).join('\n')}`)
    process.exit(1)
  }
}

/** What is wrong with the signatures `sign` made, `[{ path, bytes }]`, before they are pinned: none, an empty one, or a file that is not one. */
export function signatureProblems(dir, files) {
  if (files.length === 0) return [`${dir} holds no signature`]
  return files.flatMap(({ path, bytes }) => {
    if (!path.endsWith('.sigstore')) return [`${path} is not a signature`]
    return bytes.length === 0 ? [`${path} is empty`] : []
  })
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('scripts/release/pins.mjs')) {
  const [stage, ...rest] = process.argv.slice(2)
  const options = {}
  const positional = []
  for (let at = 0; at < rest.length; at += 1) {
    if (rest[at].startsWith('--')) options[rest[at].slice(2)] = rest[(at += 1)]
    else positional.push(rest[at])
  }
  const need = (name) => {
    if (options[name] === undefined || options[name] === '') throw new Error(`pins.mjs ${String(stage)} needs --${name}`)
    return options[name]
  }
  if (stage === 'check') {
    const [tarballDir] = positional
    if (tarballDir === undefined) throw new Error('usage: pins.mjs check --release <r> --version <x.y.z> --report <dir> <tarball dir>')
    const reportDir = need('report')
    settle(checkProblems({ reportDir, tarballDir, release: need('release'), version: need('version') }), 'The report and the tarballs are not this release')
    console.log(`checked=${JSON.stringify(pinsOf([...filesIn(reportDir), ...filesIn(tarballDir)]))}`)
  } else if (stage === 'sbom') {
    const [dir] = positional
    if (dir === undefined) throw new Error('usage: pins.mjs sbom --report <dir> --installed <package-lock.json> <sbom dir>')
    const report = readReport(need('report'))
    const lockfile = JSON.parse(readFileSync(need('installed'), 'utf8'))
    const files = filesIn(dir)
    settle(oneSbomProblems(dir, files), 'The SBOM’s artefact is not what the sbom job makes')
    settle(sbomProblems(files[0].bytes), 'The SBOM is not one')
    const sbom = JSON.parse(files[0].bytes.toString('utf8'))
    settle([...sbomReportProblems(report, sbom), ...sbomInstallProblems(sbom, lockfile)], 'The SBOM is not this release’s')
    console.log(`checked=${JSON.stringify(pinsOf(files))}`)
  } else if (stage === 'signatures') {
    const [dir] = positional
    if (dir === undefined) throw new Error('usage: pins.mjs signatures <dir>')
    const files = filesIn(dir)
    settle(signatureProblems(dir, files), 'The signatures are not what sign makes')
    console.log(`checked=${JSON.stringify(pinsOf(files))}`)
  } else if (stage === 'downloads') {
    const [tarballDir, ...others] = positional
    if (tarballDir === undefined || others.length > 0)
      throw new Error('usage: pins.mjs downloads --release <r> --version <x.y.z> --report <dir> <tarball dir> [--sbom <dir>] [--signatures <dir>]')
    const reportDir = need('report')
    settle(
      [
        ...pinProblems(process.env.CHECKED, [...filesIn(reportDir), ...filesIn(tarballDir)]),
        ...(options.sbom === undefined ? [] : pinProblems(process.env.CHECKED_SBOM, filesIn(need('sbom')), 'check-sbom')),
        ...(options.signatures === undefined ? [] : pinProblems(process.env.CHECKED_SIGNATURES, filesIn(need('signatures')), 'sign')),
        ...reportProblems(readReport(reportDir), thisRun(need('release'), need('version'))),
      ],
      'What was downloaded is not what this run pinned, or not this run’s; this job goes no further',
    )
    console.log('downloads: every file is one this run pinned, and the report is this run’s')
  } else {
    throw new Error('usage: pins.mjs check|sbom|signatures|downloads ...')
  }
}
