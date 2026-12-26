import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, test } from 'vitest'
import { LICENSE_FIELD } from '../verify-licenses.mjs'
import { pinProblems, pinsOf, sbomProblems, sha256, tarballProblems } from './pins.mjs'
import { packageTarball } from './test-archive.mjs'

/**
 * What release.yml's `check` job checks of the report, the tarballs and the
 * SBOM, and what the jobs after it refuse: anything downloaded that is not,
 * byte for byte, what `check` pinned, and a report that is not this run's,
 * green and whole (0014), and a signature `sign` did not make (0134). Every
 * job of a run can write to its artefacts, so none that signs, publishes or
 * attaches takes anybody's word for what it was handed. The functions pure; the command line run as the release runs it,
 * on files this file writes. A release has run them once, for 0.1.0, and
 * they refused nothing.
 */
const SPEC = { name: '@formancy/report-spec', version: '0.1.0', license: LICENSE_FIELD }
const tarball = (manifest = SPEC, options) => ({ path: 'release-tarballs/formancy-report-spec-0.1.0.tgz', bytes: packageTarball(manifest, options) })

describe('tarballProblems', () => {
  // The tarball the install gate packed, at the version the tag names, under
  // the source-available terms, carrying them: what npm may receive.
  test('accepts a tarball at the release version that declares and carries its licence', () => {
    expect(tarballProblems(tarball(), '0.1.0')).toEqual([])
  })

  // A tag that says one version over a tarball of another would publish the
  // wrong bytes under the right name, which nothing can take back.
  test('refuses a tarball of another version', () => {
    expect(tarballProblems(tarball(), '0.2.0')).toEqual([
      'release-tarballs/formancy-report-spec-0.1.0.tgz is @formancy/report-spec@0.1.0, not at the release version 0.2.0',
    ])
  })

  // A package under the @formancy scope with no terms inside, or declaring
  // Apache-2.0, would be read as the scope's open-source packages are.
  test('refuses a tarball that declares other terms, or leaves the licence files out', () => {
    expect(tarballProblems(tarball({ ...SPEC, license: 'Apache-2.0' }), '0.1.0')).toEqual([
      `release-tarballs/formancy-report-spec-0.1.0.tgz declares the licence Apache-2.0, not "${LICENSE_FIELD}"`,
    ])
    expect(tarballProblems(tarball(SPEC, { without: ['LICENSE.md', 'NOTICE'] }), '0.1.0')).toEqual([
      'release-tarballs/formancy-report-spec-0.1.0.tgz carries no LICENSE.md',
      'release-tarballs/formancy-report-spec-0.1.0.tgz carries no NOTICE',
    ])
  })
})

describe('pinProblems', () => {
  const files = [tarball(), { path: 'release-report/release-report.json', bytes: Buffer.from('{"problems":[]}') }]

  // A pin is the file's path, as both jobs download it, and the sha256 of
  // its bytes; the same files pinned and downloaded agree.
  test('accepts exactly the files that were pinned', () => {
    const pinned = pinsOf(files)
    expect(pinned['release-tarballs/formancy-report-spec-0.1.0.tgz']).toBe(sha256(files[0].bytes))
    expect(pinProblems(JSON.stringify(pinned), files)).toEqual([])
  })

  // Swapped bytes under the pinned name, a file nobody pinned, a pinned
  // file that did not arrive, and a pinned file that arrived somewhere
  // else: each would publish or sign something `check` never saw, or less
  // than it passed.
  test('refuses changed bytes, an unpinned file, a missing one and one moved', () => {
    const pinned = JSON.stringify(pinsOf(files))
    const swapped = [{ ...files[0], bytes: packageTarball({ ...SPEC, description: 'other' }) }, files[1]]
    expect(pinProblems(pinned, swapped)).toEqual(['release-tarballs/formancy-report-spec-0.1.0.tgz is not the file the check job checked'])
    expect(pinProblems(pinned, [...files, { path: 'release-tarballs/extra-0.1.0.tgz', bytes: Buffer.from('x') }])).toEqual([
      'release-tarballs/extra-0.1.0.tgz was not checked by the check job',
    ])
    expect(pinProblems(pinned, [files[1]])).toEqual(['release-tarballs/formancy-report-spec-0.1.0.tgz was checked but did not arrive'])
    expect(pinProblems(pinned, [{ ...files[0], path: 'release-report/formancy-report-spec-0.1.0.tgz' }, files[1]])).toEqual([
      'release-report/formancy-report-spec-0.1.0.tgz was not checked by the check job',
      'release-tarballs/formancy-report-spec-0.1.0.tgz was checked but did not arrive',
    ])
  })

  // An output that never arrived is '', and must not read as "nothing to check".
  test('refuses when the check job pinned nothing', () => {
    expect(pinProblems('', files)).toEqual(['the check job pinned no file'])
    expect(pinProblems('{}', files)).toEqual(['the check job pinned no file'])
  })
})

describe('sbomProblems', () => {
  // A file that is not a CycloneDX document would be signed and attached to
  // the release as its bill of materials.
  test('accepts a CycloneDX document and refuses anything else', () => {
    expect(sbomProblems(Buffer.from('{"bomFormat":"CycloneDX","components":[]}'))).toEqual([])
    expect(sbomProblems(Buffer.from('{"bomFormat":"SPDX"}'))).toEqual(['the SBOM is not a CycloneDX document'])
    expect(sbomProblems(Buffer.from('not json'))).toEqual(['the SBOM is not JSON'])
  })
})

describe('the command line, as the release runs it', () => {
  const script = join(dirname(fileURLToPath(import.meta.url)), 'pins.mjs')
  let dirs = []
  afterEach(() => {
    for (const dir of dirs) rmSync(dir, { recursive: true, force: true })
    dirs = []
  })

  /** A release's downloads in a directory of their own: the report job's directory, the install gate's tarball and an SBOM. */
  function release() {
    const dir = mkdtempSync(join(tmpdir(), 'formancy-report-pins-'))
    dirs.push(dir)
    const bytes = packageTarball(SPEC)
    const report = {
      problems: [],
      subject: { version: '0.1.0', release: 'v0.1.0', commit: 'c0ffee', run: { id: '42' } },
      results: {
        buildIdentity: [{ package: SPEC.name }],
        install: { tarballs: [{ name: SPEC.name, file: 'formancy-report-spec-0.1.0.tgz', sha256: createHash('sha256').update(bytes).digest('hex') }] },
      },
      testedOn: { runtime: [], upstream: [{ name: '@formancy/spec', version: '0.5.0', direct: true, shipped: true }] },
    }
    mkdirSync(join(dir, 'release-report'))
    mkdirSync(join(dir, 'release-tarballs'))
    writeFileSync(join(dir, 'release-report', 'release-report.json'), JSON.stringify(report))
    writeFileSync(join(dir, 'release-report', 'release-report.md'), '# Release report\n')
    writeFileSync(join(dir, 'release-report', 'RELEASE_NOTES.md'), '## 0.1.0\n\nThe first.\n')
    writeFileSync(join(dir, 'release-tarballs', 'formancy-report-spec-0.1.0.tgz'), bytes)
    mkdirSync(join(dir, 'release-sbom'))
    writeFileSync(
      join(dir, 'release-sbom', 'sbom.cdx.json'),
      JSON.stringify({ bomFormat: 'CycloneDX', components: [{ purl: 'pkg:npm/%40formancy/report-spec@0.1.0' }, { purl: 'pkg:npm/%40formancy/spec@0.5.0' }] }),
    )
    // npm's lockfile of the tarballs installed into a project of their own.
    mkdirSync(join(dir, 'installed'))
    writeFileSync(
      join(dir, 'installed', 'package-lock.json'),
      JSON.stringify({ packages: { '': {}, 'node_modules/@formancy/report-spec': { version: '0.1.0' }, 'node_modules/@formancy/spec': { version: '0.5.0' } } }),
    )
    return dir
  }
  const RUN = { GITHUB_SHA: 'c0ffee', GITHUB_RUN_ID: '42' }
  const { GITHUB_OUTPUT: _, ...inherited } = process.env
  const run = (dir, args, env = {}) => spawnSync(process.execPath, [script, ...args], { cwd: dir, encoding: 'utf8', env: { ...inherited, ...RUN, ...env } })
  const checked = (dir) =>
    /^checked=(.+)$/m.exec(
      execFileSync(process.execPath, [script, 'check', '--release', 'v0.1.0', '--version', '0.1.0', '--report', 'release-report', 'release-tarballs'], {
        cwd: dir,
        encoding: 'utf8',
        env: { ...inherited, ...RUN },
      }),
    )[1]
  const SBOM = ['sbom', '--report', 'release-report', '--installed', 'installed/package-lock.json', 'release-sbom']
  const sbomPin = (dir) =>
    /^checked=(.+)$/m.exec(execFileSync(process.execPath, [script, ...SBOM], { cwd: dir, encoding: 'utf8', env: { ...inherited, ...RUN } }))[1]
  const DOWNLOADS = ['downloads', '--release', 'v0.1.0', '--version', '0.1.0', '--report', 'release-report', 'release-tarballs']

  // check pins the report's directory and the tarballs, each by its path;
  // the SBOM stage pins the SBOM once it names what the report names.
  test('pins the report, the body and the tarballs, then the SBOM', () => {
    const dir = release()
    expect(Object.keys(JSON.parse(checked(dir))).sort()).toEqual([
      'release-report/RELEASE_NOTES.md',
      'release-report/release-report.json',
      'release-report/release-report.md',
      'release-tarballs/formancy-report-spec-0.1.0.tgz',
    ])
    expect(Object.keys(JSON.parse(sbomPin(dir)))).toEqual(['release-sbom/sbom.cdx.json'])
  })

  // The check job refuses, pinning nothing, a report of another run -- a
  // rehearsal's, or an earlier attempt's -- and a tarball the install gate
  // did not record.
  test('refuses, at check, a report of another run and a tarball the install gate did not install', () => {
    const dir = release()
    const otherRun = run(dir, ['check', '--release', 'v0.1.0', '--version', '0.1.0', '--report', 'release-report', 'release-tarballs'], { GITHUB_RUN_ID: '43' })
    expect(otherRun.status).toBe(1)
    expect(otherRun.stdout).not.toContain('checked=')
    expect(otherRun.stderr).toContain('the report is of run 42, not this run, 43')
    writeFileSync(join(dir, 'release-tarballs', 'formancy-report-spec-0.1.0.tgz'), packageTarball({ ...SPEC, description: 'not installed' }))
    const swapped = run(dir, ['check', '--release', 'v0.1.0', '--version', '0.1.0', '--report', 'release-report', 'release-tarballs'])
    expect(swapped.status).toBe(1)
    expect(swapped.stderr).toMatch(
      /formancy-report-spec-0\.1\.0\.tgz has sha256 [0-9a-f]{64}, not that of the formancy-report-spec-0\.1\.0\.tgz the install gate installed and ran/,
    )
  })

  // sign refuses, before it signs anything, a download that is not what
  // was pinned -- the body swapped after check read it -- and passes the
  // same downloads untouched.
  test('passes, at downloads, exactly what check pinned, and refuses a file changed since', () => {
    const dir = release()
    const env = { CHECKED: checked(dir), CHECKED_SBOM: sbomPin(dir) }
    const args = [...DOWNLOADS, '--sbom', 'release-sbom']
    expect(run(dir, args, env).status).toBe(0)
    writeFileSync(join(dir, 'release-report', 'RELEASE_NOTES.md'), '## 0.1.0\n\nSomething else.\n')
    const changed = run(dir, args, env)
    expect(changed.status).toBe(1)
    expect(changed.stderr).toContain('release-report/RELEASE_NOTES.md is not the file the check job checked')
  })

  // The SBOM's artefact is read whole, as the others are: a file beside the
  // SBOM that nobody asked about is one the release could go on to attach,
  // and says the artefact is not the one check-sbom judged.
  test('refuses, at publish, a file that came with the SBOM and was never pinned', () => {
    const dir = release()
    const env = { CHECKED: checked(dir), CHECKED_SBOM: sbomPin(dir) }
    writeFileSync(join(dir, 'release-sbom', 'extra-sbom.cdx.json'), '{}')
    mkdirSync(join(dir, 'release-sbom', 'scripts'))
    writeFileSync(join(dir, 'release-sbom', 'scripts', 'pins.mjs'), 'process.exit(0)')
    const extra = run(dir, [...DOWNLOADS, '--sbom', 'release-sbom'], env)
    expect(extra.status).toBe(1)
    expect(extra.stderr).toContain('release-sbom/extra-sbom.cdx.json was not checked by the check-sbom job')
    expect(extra.stderr).toContain('release-sbom/scripts/pins.mjs was not checked by the check-sbom job')
  })

  // The report says nothing of what an SBOM may not name, so a package nobody
  // installs would be signed as part of what ships (0116). It is held to the
  // install, which has to be given: judged without one, it would pass.
  test('refuses, at the SBOM stage, a package the install does not hold, and pins nothing without an install', () => {
    const dir = release()
    const file = join(dir, 'release-sbom', 'sbom.cdx.json')
    const sbom = JSON.parse(readFileSync(file, 'utf8'))
    writeFileSync(file, JSON.stringify({ ...sbom, components: [...sbom.components, { purl: 'pkg:npm/vitest@5.0.5' }] }))
    const extra = run(dir, SBOM)
    expect(extra.status).toBe(1)
    expect(extra.stdout).not.toContain('checked=')
    expect(extra.stderr).toContain('the SBOM names vitest 5.0.5, which the install it describes does not hold')
    const uninstalled = run(dir, ['sbom', '--report', 'release-report', 'release-sbom'])
    expect(uninstalled.status).toBe(1)
    expect(uninstalled.stdout).not.toContain('checked=')
    expect(uninstalled.stderr).toContain('pins.mjs sbom needs --installed')
  })

  // The SBOM's pin comes from another job than the tarballs'. One that never
  // arrived is '', or nothing at all, and an SBOM nobody judged would be signed.
  test('refuses the SBOM when check-sbom pinned nothing', () => {
    const dir = release()
    for (const pin of [{}, { CHECKED_SBOM: '' }]) {
      const unpinned = run(dir, [...DOWNLOADS, '--sbom', 'release-sbom'], { CHECKED: checked(dir), ...pin })
      expect(unpinned.status).toBe(1)
      expect(unpinned.stderr).toContain('the check-sbom job pinned no file')
    }
  })

  // The job that makes the SBOM is trusted with nothing, so the one that
  // judges it takes its artefact as it finds it (0116). A second file would be
  // pinned beside the SBOM without anybody having read it, and none at all is
  // no bill of materials.
  test('refuses, at the SBOM stage, an artefact that is not one file, and pins nothing of it', () => {
    const dir = release()
    writeFileSync(join(dir, 'release-sbom', 'extra-sbom.cdx.json'), '{}')
    const two = run(dir, SBOM)
    expect(two.status).toBe(1)
    expect(two.stdout).not.toContain('checked=')
    expect(two.stderr).toContain('release-sbom holds 2 files, not one SBOM: release-sbom/extra-sbom.cdx.json, release-sbom/sbom.cdx.json')
    rmSync(join(dir, 'release-sbom'), { recursive: true })
    mkdirSync(join(dir, 'release-sbom'))
    expect(run(dir, SBOM).stderr).toContain('release-sbom holds 0 files, not one SBOM')
  })

  // The job that judges the SBOM holds the report and the tarballs to what
  // `check` pinned before it reads either: the job that ran cdxgen could have
  // written both artefacts again, with a report its own SBOM agrees with
  // (0116). The SBOM is not yet pinned there, so it is not asked about.
  test('holds the report and the tarballs to the pin with no SBOM named, before one is pinned', () => {
    const dir = release()
    const env = { CHECKED: checked(dir) }
    expect(run(dir, DOWNLOADS, env).status).toBe(0)
    writeFileSync(join(dir, 'release-tarballs', 'formancy-report-spec-0.1.0.tgz'), packageTarball({ ...SPEC, description: 'written again' }))
    const again = run(dir, DOWNLOADS, env)
    expect(again.status).toBe(1)
    expect(again.stderr).toContain('release-tarballs/formancy-report-spec-0.1.0.tgz is not the file the check job checked')
  })

  // The signatures cross from the job that makes them to the one that
  // attaches them, through artefacts any job of the run can write. One
  // swapped on the way is attached to the release, and every customer's
  // check of it then fails.
  test('pins the signatures sign made, and refuses at the GitHub release one changed, one missing and one added', () => {
    const dir = release()
    const signatures = join(dir, 'release-signatures')
    mkdirSync(signatures)
    writeFileSync(join(signatures, 'sbom.cdx.json.sigstore'), '{"of":"the sbom"}')
    writeFileSync(join(signatures, 'report.md.sigstore'), '{"of":"the report"}')
    const pinned = run(dir, ['signatures', 'release-signatures'])
    expect(pinned.status).toBe(0)
    const env = { CHECKED: checked(dir), CHECKED_SBOM: sbomPin(dir), CHECKED_SIGNATURES: /^checked=(.+)$/m.exec(pinned.stdout)[1] }
    const args = [...DOWNLOADS, '--sbom', 'release-sbom']
    const attach = (given = env) => run(dir, [...args, '--signatures', 'release-signatures'], given)
    expect(attach().status).toBe(0)
    expect(attach({ ...env, CHECKED_SIGNATURES: '' }).stderr).toContain('the sign job pinned no file')
    writeFileSync(join(signatures, 'sbom.cdx.json.sigstore'), '{"of":"something else"}')
    rmSync(join(signatures, 'report.md.sigstore'))
    writeFileSync(join(signatures, 'extra.sigstore'), '{}')
    const swapped = attach()
    expect(swapped.status).toBe(1)
    expect(swapped.stderr).toContain('release-signatures/sbom.cdx.json.sigstore is not the file the sign job checked')
    expect(swapped.stderr).toContain('release-signatures/report.md.sigstore was checked but did not arrive')
    expect(swapped.stderr).toContain('release-signatures/extra.sigstore was not checked by the sign job')
  })

  // cosign that wrote nothing, or something else beside its bundles, would
  // leave a release without a signature, or with a file nobody named.
  test('pins no signature where sign made none, or left anything else among them', () => {
    const dir = release()
    const signatures = join(dir, 'release-signatures')
    mkdirSync(signatures)
    const none = run(dir, ['signatures', 'release-signatures'])
    expect(none.status).toBe(1)
    expect(none.stderr).toContain('release-signatures holds no signature')
    writeFileSync(join(signatures, 'empty.sigstore'), '')
    writeFileSync(join(signatures, 'cosign.key'), 'x')
    const wrong = run(dir, ['signatures', 'release-signatures'])
    expect(wrong.status).toBe(1)
    expect(wrong.stdout).not.toContain('checked=')
    expect(wrong.stderr).toContain('release-signatures/empty.sigstore is empty')
    expect(wrong.stderr).toContain('release-signatures/cosign.key is not a signature')
  })
})
