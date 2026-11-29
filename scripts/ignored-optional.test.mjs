import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, describe, expect, test } from 'vitest'
import { parse } from 'yaml'

/**
 * recheck's builds stay off this machine and every runner (0084).
 *
 * `@formancy/server-core` 0.14.0 is a devDependency of report-server-core's
 * against-formancy.test.ts alone, which reads its types and loads nothing of
 * it. It takes recheck, whose optional packages are a GraalVM executable for
 * each platform and a JAR, which no review here has read, so
 * pnpm-workspace.yaml names each in `ignoredOptionalDependencies` and pnpm
 * 12.4.2 leaves them out of the lockfile and of node_modules. This holds that
 * it does, and that the list names every optional package the recheck the
 * lockfile installs declares: a recheck release that added a build would
 * otherwise bring it in under a name the list does not hold.
 */
const repo = join(dirname(fileURLToPath(import.meta.url)), '..')

/** Whether `name` is a build of recheck's: its JAR or a platform's executable, by the names recheck gives them. */
const isRecheckBuild = (name) => name.startsWith('recheck-')

/**
 * The file names a build of recheck ships its code as: recheck 4.6.2's
 * lib/main.js runs `recheck` on Linux and macOS, `recheck.exe` on Windows,
 * and `recheck.jar` where neither is there.
 */
const BUILD_FILES = new Set(['recheck', 'recheck.exe', 'recheck.jar'])

/** `ignoredOptionalDependencies` of the pnpm-workspace.yaml at `root`. */
export function ignoredOptional(root = repo) {
  const settings = parse(readFileSync(join(root, 'pnpm-workspace.yaml'), 'utf8'))
  return Array.isArray(settings?.ignoredOptionalDependencies) ? settings.ignoredOptionalDependencies : []
}

/** Every package `lockfile`, pnpm-lock.yaml's text, installs, as `name@version`, from its `packages:` and `snapshots:` keys. */
function lockedPackages(lockfile) {
  const found = new Set()
  for (const [, name, version] of lockfile.matchAll(/^ {2}'?((?:@[^@\s'/]+\/)?[^@\s'/]+)@([^'\s:(]+)/gm)) found.add(`${name}@${version}`)
  return [...found]
}

/**
 * What is wrong with the install at `root`: a build of recheck, or a package
 * the list ignores, that the lockfile installs; one in node_modules/.pnpm,
 * by its directory or by a file a build ships; an optional dependency of an
 * installed recheck that the list does not name; and a recheck the lockfile
 * installs whose manifest is not there to read, which would leave its
 * builds untold rather than found to be none.
 */
export function recheckProblems(root = repo) {
  const problems = []
  const ignored = ignoredOptional(root)
  const rechecks = new Set()
  for (const locked of lockedPackages(readFileSync(join(root, 'pnpm-lock.yaml'), 'utf8'))) {
    const name = locked.slice(0, locked.lastIndexOf('@'))
    if (isRecheckBuild(name) || ignored.includes(name)) problems.push(`pnpm-lock.yaml installs ${locked}, a build of recheck`)
    if (name === 'recheck') rechecks.add(locked)
  }
  const read = new Set()
  const store = join(root, 'node_modules', '.pnpm')
  for (const entry of existsSync(store) ? readdirSync(store) : []) {
    // `<name>@<version>`, a scope's `/` written `+`, holding its own package at node_modules/<name>.
    const name = entry.replace(/@[^@]*$/, '').replace(/^(@[^+]+)\+/, '$1/')
    if (isRecheckBuild(name)) problems.push(`node_modules/.pnpm holds ${entry}, a build of recheck`)
    const own = join(store, entry, 'node_modules', ...name.split('/'))
    const files = existsSync(own) ? readdirSync(own) : []
    for (const file of files) if (BUILD_FILES.has(file)) problems.push(`node_modules/.pnpm/${entry}/node_modules/${name}/${file} is a build of recheck`)
    if (name === 'recheck' && files.includes('package.json')) {
      read.add(entry)
      const optional = Object.keys(JSON.parse(readFileSync(join(own, 'package.json'), 'utf8')).optionalDependencies ?? {})
      for (const build of optional)
        if (!ignored.includes(build)) problems.push(`${entry} declares ${build}, which pnpm-workspace.yaml's ignoredOptionalDependencies does not name`)
    }
  }
  for (const locked of rechecks)
    if (!read.has(locked)) problems.push(`pnpm-lock.yaml installs ${locked}, and node_modules/.pnpm holds no manifest of it to read its builds from`)
  return problems
}

const made = mkdtempSync(join(tmpdir(), 'ignored-optional-'))
afterAll(() => rmSync(made, { recursive: true, force: true }))

/** A root of `files`, each path to its text, under a directory of its own. */
function fixture(files) {
  const root = mkdtempSync(join(made, 'root-'))
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    writeFileSync(join(root, path), text)
  }
  return root
}

const WORKSPACE = 'ignoredOptionalDependencies:\n  - recheck-jar\n  - recheck-windows-x64\n'
const LOCKFILE = "lockfileVersion: '9.0'\n\npackages:\n\n  recheck@4.6.2:\n    resolution: {integrity: sha512-x}\n\nsnapshots:\n\n  recheck@4.6.2: {}\n"
const RECHECK = JSON.stringify({ name: 'recheck', optionalDependencies: { 'recheck-jar': '4.6.2', 'recheck-windows-x64': '4.6.2' } })

describe("recheck's builds", () => {
  /** A root of the workspace, the lockfile and the recheck it installs, with `more` beside them. */
  const installed = (more = {}) =>
    fixture({
      'pnpm-workspace.yaml': WORKSPACE,
      'pnpm-lock.yaml': LOCKFILE,
      'node_modules/.pnpm/recheck@4.6.2/node_modules/recheck/package.json': RECHECK,
      ...more,
    })

  // The check is only worth what it finds: each way a build could arrive --
  // in the lockfile, as a store directory, as the file it ships (recheck's
  // own lib/main.js runs `recheck` on Linux and macOS, `recheck.exe` on
  // Windows, and `recheck.jar` where neither is there), or as a build a
  // later recheck declares and the list does not name -- is found here,
  // against a root made for the case, before the real one is judged; and a
  // recheck the lockfile installs whose manifest is nowhere to read is a
  // problem of its own, since its builds could then not be told at all.
  test('are found in the lockfile, in node_modules, by the files they ship, and as a build the list does not name', () => {
    expect(recheckProblems(installed())).toEqual([])
    expect(recheckProblems(installed({ 'pnpm-lock.yaml': `${LOCKFILE}\n  recheck-windows-x64@4.6.2: {}\n` }))).toEqual([
      'pnpm-lock.yaml installs recheck-windows-x64@4.6.2, a build of recheck',
    ])
    expect(recheckProblems(installed({ 'node_modules/.pnpm/recheck-jar@4.6.2/node_modules/recheck-jar/recheck.jar': 'PK' }))).toEqual([
      'node_modules/.pnpm holds recheck-jar@4.6.2, a build of recheck',
      'node_modules/.pnpm/recheck-jar@4.6.2/node_modules/recheck-jar/recheck.jar is a build of recheck',
    ])
    expect(recheckProblems(installed({ 'node_modules/.pnpm/recheck-linux-x64@4.6.2/node_modules/recheck-linux-x64/recheck': 'ELF' }))).toEqual([
      'node_modules/.pnpm holds recheck-linux-x64@4.6.2, a build of recheck',
      'node_modules/.pnpm/recheck-linux-x64@4.6.2/node_modules/recheck-linux-x64/recheck is a build of recheck',
    ])
    expect(
      recheckProblems(
        installed({
          'node_modules/.pnpm/recheck@4.6.2/node_modules/recheck/package.json': JSON.stringify({
            name: 'recheck',
            optionalDependencies: { 'recheck-jar': '4.6.2', 'recheck-windows-x64': '4.6.2', 'recheck-windows-arm64': '4.6.2' },
          }),
        }),
      ),
    ).toEqual(["recheck@4.6.2 declares recheck-windows-arm64, which pnpm-workspace.yaml's ignoredOptionalDependencies does not name"])
    expect(recheckProblems(fixture({ 'pnpm-workspace.yaml': WORKSPACE, 'pnpm-lock.yaml': LOCKFILE }))).toEqual([
      'pnpm-lock.yaml installs recheck@4.6.2, and node_modules/.pnpm holds no manifest of it to read its builds from',
    ])
  })

  // On this checkout: none in the lockfile, none in node_modules, and the
  // list naming every build the installed recheck declares, read from its
  // manifest. A pnpm that stopped applying the list, a recheck that added a
  // build, or a list cut short would put an executable nobody read on every
  // machine that installs.
  test('are nowhere in this checkout’s lockfile or node_modules, and the list names every one recheck declares', () => {
    expect(recheckProblems()).toEqual([])
  })
})
