import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, test } from 'vitest'
import { namedPackages } from './release-report/collect.mjs'
import { collectStep, expectedKeys, gateJobs, readWorkflow } from './workflows.mjs'

/**
 * The shape of the workflows a release depends on, parsed with `yaml`, as
 * formancy.ai-data holds its own (its 0035; here 0014): CI and the release
 * run one gates workflow, whose every job collects what it found and whose
 * last job builds the release report from it; the release decides once
 * whether it publishes; every check on what it would publish -- the report
 * among them -- runs in a job that holds `contents: read` and no secret, and
 * pins what it checked; and everything permanent is in three jobs behind one
 * condition, which sign, publish and attach only what was pinned, with npm,
 * which nothing can undo, in a job of its own and as late as it can be (0134).
 * This holds the shape, not the behaviour: a rehearsal exercises everything
 * before those three, and no release had run them as three by 26 December 2026.
 */
const gates = readWorkflow(undefined, '.github/workflows/gates.yml')
const ci = readWorkflow(undefined, '.github/workflows/ci.yml')
const release = readWorkflow(undefined, '.github/workflows/release.yml')

const PUBLISHING = "${{ github.event_name == 'push' && startsWith(github.ref, 'refs/tags/v') }}"
const ONLY_WHEN_PUBLISHING = "needs.tag.outputs.publishing == 'true'"

/** Every step of every job of a workflow, with its job's id. */
const steps = (workflow) => Object.entries(workflow.jobs).flatMap(([job, definition]) => (definition.steps ?? []).map((step) => ({ job, step })))

/** Every string a step hands to the runner: its run, each `with` and each `env` value. */
const handed = (step) => [step.run, ...Object.values(step.with ?? {}), ...Object.values(step.env ?? {})].filter((value) => typeof value === 'string')

/** A package manager on a command line: npm, npx, pnpm or yarn as a word of its own. */
const PACKAGE_MANAGER = /(?:^|[\s;&|(`])(?:npm|npx|pnpm|yarn)(?:\s|$)/m

/**
 * The steps of the publish job that could reach npm, by id: those handed a
 * secret, and those that run a package manager themselves; and the job's
 * own env, when it hands one to every step.
 */
function npmReach(workflow) {
  const publish = workflow.jobs.publish
  const jobEnv = Object.values(publish.env ?? {}).some((value) => String(value).includes('secrets.')) ? ['(the job’s env)'] : []
  const reaching = publish.steps.filter((step) => handed(step).some((value) => value.includes('secrets.')) || PACKAGE_MANAGER.test(String(step.run ?? '')))
  return [...jobEnv, ...reaching.map((step) => step.id ?? step.name)]
}

/** Every job and step of `workflows` (`{ file: parsed }`) that sets continue-on-error, by file, job and step. */
function continuing(workflows) {
  return Object.entries(workflows).flatMap(([file, workflow]) =>
    Object.entries(workflow.jobs ?? {}).flatMap(([id, job]) => [
      ...(job['continue-on-error'] === undefined ? [] : [`${file}: ${id}`]),
      ...(job.steps ?? [])
        .filter((step) => step['continue-on-error'] !== undefined)
        .map((step) => `${file}: ${id}: ${String(step.id ?? step.name ?? step.run ?? step.uses)}`),
    ]),
  )
}

const repo = join(dirname(fileURLToPath(import.meta.url)), '..')

/** What a module imports by name, statically or with a literal `import()`, outside the files of the repository: `node:` built-ins and packages. */
function foreignImports(file, seen = new Set()) {
  if (seen.has(file)) return []
  seen.add(file)
  const text = readFileSync(file, 'utf8')
  const specifiers = [
    ...text.matchAll(/^\s*(?:import|export)\s[^'"]*?from\s+['"]([^'"]+)['"]|^\s*import\s+['"]([^'"]+)['"]|\bimport\(\s*['"]([^'"]+)['"]\s*\)/gm),
  ].map((match) => match[1] ?? match[2] ?? match[3])
  return specifiers.flatMap((specifier) =>
    specifier.startsWith('.')
      ? foreignImports(resolve(dirname(file), specifier), seen)
      : specifier.startsWith('node:')
        ? []
        : [`${file.slice(repo.length + 1).replaceAll('\\', '/')} imports ${specifier}`],
  )
}

/**
 * Whether a step installs the workspace: pnpm's install, or npm's in the
 * checkout. The SBOM's npm install is of the tarballs, in a directory of
 * its own under RUNNER_TEMP that the step changes into first, and installs
 * nothing a script of the checkout resolves.
 */
function installsWorkspace(step) {
  const lines = String(step.run ?? '')
    .split('\n')
    .map((line) => line.trim())
  const away = lines.findIndex((line) => /^cd "\$\{RUNNER_TEMP\}\//.test(line))
  return lines.some((line, at) => /\bpnpm (?:install|i|add)\b|\bnpm ci\b/.test(line) || (/\bnpm install\b/.test(line) && (away === -1 || at < away)))
}

/** How the release installs its tarballs: as a consumer's npm does, with no lifecycle script run and the peers left to the host. */
const AS_A_CONSUMER = '--ignore-scripts --legacy-peer-deps --no-audit --no-fund "${GITHUB_WORKSPACE}"/release-tarballs/*.tgz'

/** The refusal of a report and tarballs that are not what `check` pinned. */
const DOWNLOADS = 'node scripts/release/pins.mjs downloads --release "${RELEASE}" --version "${VERSION}" --report release-report release-tarballs'

/** The lines of a job's step that say something, trimmed. */
const commands = (job, id) =>
  String(job.steps.find((step) => step.id === id).run)
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')

/** What a job runs, in order: each action without its version, and each command. */
const runs = (job) => job.steps.map((step) => String(step.uses ?? step.run).replace(/@.*/, ''))

describe('the scripts that run without an install', () => {
  // The release's jobs after the gates run with Node and the workspace not
  // installed: a script of theirs that imported a package would fail there
  // and nowhere else -- at the first rehearsal or tag. And every gates job
  // collects what it found even when its install failed, so the report says
  // what failed rather than that nothing came. Each such script, and
  // everything it imports from the repository, imports only Node's built-ins.
  test('import nothing but Node’s built-ins', () => {
    const scripts = []
    for (const [id, job] of Object.entries(release.jobs)) {
      if (job.steps === undefined || job.steps.some(installsWorkspace)) continue
      for (const step of job.steps) for (const [, script] of String(step.run ?? '').matchAll(/\bnode (scripts\/\S+\.mjs)/g)) scripts.push({ id, script })
    }
    expect(scripts.map(({ id, script }) => `${id}: ${script}`)).toEqual([
      'npm-identity: scripts/release/trust.mjs',
      'check: scripts/release/pins.mjs',
      'check-sbom: scripts/release/pins.mjs',
      'check-sbom: scripts/release/pins.mjs',
      'sign: scripts/release/pins.mjs',
      'sign: scripts/release/pins.mjs',
      'publish: scripts/release/publish.mjs',
      'github-release: scripts/release/pins.mjs',
    ])
    expect([...scripts.map(({ script }) => script), 'scripts/release-report/collect.mjs'].flatMap((script) => foreignImports(join(repo, script)))).toEqual([])
  })

  // A step is read as installing the workspace by pnpm, or by npm in the
  // checkout; the SBOM's npm install, after its step changes into a
  // directory under RUNNER_TEMP, is not, so the check-sbom job's scripts are
  // held to Node's built-ins and not excused.
  test('reads which steps install the workspace', () => {
    expect(installsWorkspace({ run: 'pnpm install --frozen-lockfile' })).toBe(true)
    expect(installsWorkspace({ run: 'npm ci' })).toBe(true)
    expect(installsWorkspace({ run: 'npm install' })).toBe(true)
    expect(installsWorkspace({ run: 'npm install --ignore-scripts x.tgz\ncd "${RUNNER_TEMP}/sbom"' })).toBe(true)
    expect(installsWorkspace({ run: 'cd "${RUNNER_TEMP}/sbom"\nnpm install --ignore-scripts x.tgz' })).toBe(false)
    expect(installsWorkspace({ run: 'node scripts/release/pins.mjs check' })).toBe(false)
  })
})

describe('the Node each job runs (0107)', () => {
  const cla = readWorkflow(undefined, '.github/workflows/cla.yml')
  const jobs = Object.entries({ 'gates.yml': gates, 'release.yml': release, 'cla.yml': cla }).flatMap(([file, workflow]) =>
    Object.entries(workflow.jobs).map(([id, job]) => ({ name: `${file}: ${id}`, steps: job.steps ?? [] })),
  )
  const file = (path) => readFileSync(join(repo, path), 'utf8').trim()
  const major = (path) => /^\^?(\d+)/.exec(file(path))?.[1]
  const runs = (job, pattern) => job.steps.some((step) => pattern.test(String(step.run ?? '')))
  const nodes = (job) => job.steps.filter((step) => String(step.uses ?? '').startsWith('actions/setup-node@')).map((step) => step.with)

  // The suites on another major than the image's would hold nothing of what
  // is shipped, and a job left behind on a Node its tools no longer run on
  // fails for that and says something else. A job without a setup step runs
  // whatever the runner's image has that week, so it is the jobs with a
  // command of Node's, npm's or pnpm's that are asked, not the steps.
  test('is the image’s major, and in the install gate the lowest a host may run', () => {
    const image = [...file('packages/report-server/Dockerfile').matchAll(/^FROM node:(\d+)\./gm)].map((match) => match[1])
    expect(new Set(image)).toEqual(new Set([major('.github/node-version')]))
    expect(JSON.parse(file('package.json')).engines.node).toMatch(new RegExp(`^>=${file('.node-version')}\\.`))
    const running = jobs.filter((job) => runs(job, /(?:^|[\s;&|(`])(?:node|npm|npx|pnpm)(?:\s|$)/m))
    expect(running.length).toBeGreaterThan(0)
    expect(Object.fromEntries(running.map((job) => [job.name, nodes(job).map((given) => given['node-version-file'] ?? given)]))).toEqual(
      Object.fromEntries(running.map((job) => [job.name, [job.name === 'gates.yml: install' ? '.node-version' : '.github/node-version']])),
    )
  })

  // A bare major is whatever 26 the runner's image has cached, and it had
  // 26.15.0 a week after 26.15.1 mended the critical flaw in JSON.parse
  // (CVE-2026-143945): every job ran it, and the next release's would have
  // (0112). The next flaw's release is written here and in the file.
  test('is no release with a known critical flaw, and a later one of its major by itself', () => {
    const asked = /^\^(\d+)\.(\d+)\.(\d+)$/.exec(file('.github/node-version'))
    expect(asked, 'the file names a lowest release, as ^26.15.1').not.toBeNull()
    const [major, minor, patch] = asked.slice(1).map(Number)
    expect(major * 1e6 + minor * 1e3 + patch).toBeGreaterThanOrEqual(26_015_001)
  })

  // Node 25 and later ship no corepack. A job that took the newest pnpm in
  // its place would install with one the lockfile was not written by.
  test('has pnpm from npm, at the version the root pins, before a command of its own', () => {
    const install = `npm install --global --allow-scripts=pnpm "$(node -p "require('./package.json').packageManager")"`
    const using = jobs.filter((job) => runs(job, /(?:^|[\s;&|(`])pnpm\s/m))
    expect(using.length).toBeGreaterThan(0)
    for (const { name, steps: all } of using) {
      const commands = all.map((step) => String(step.run ?? ''))
      const first = commands.findIndex((run) => /(?:^|[\s;&|(`])(?:pnpm|corepack)\s/m.test(run))
      expect(commands.slice(0, first), name).toContain(install)
    }
  })
})

describe('ci.yml', () => {
  // CI and the release must run the same gates; two copies of them drift.
  // A secret is handed over by name: `secrets: inherit` would give the gates
  // every secret the repository holds.
  test('is one job that runs gates.yml with the coverage token and nothing else', () => {
    expect(Object.keys(ci.jobs)).toEqual(['gates'])
    expect(ci.jobs.gates.uses).toBe('./.github/workflows/gates.yml')
    expect(ci.jobs.gates.secrets).toEqual({ CODECOV_TOKEN: '${{ secrets.CODECOV_TOKEN }}' })
  })
})

describe('release.yml', () => {
  // A job added beside these would run with whatever it is given, outside
  // the order this file is about.
  test('has exactly these jobs, on a version tag and on a dispatch', () => {
    expect(Object.keys(release.jobs)).toEqual(['tag', 'npm-token', 'npm-identity', 'gates', 'check', 'sbom', 'check-sbom', 'sign', 'publish', 'github-release'])
    expect(release.on.push.tags).toEqual(['v*'])
    expect(Object.keys(release.on)).toEqual(['push', 'workflow_dispatch'])
    expect(release.permissions).toEqual({ contents: 'read' })
  })

  // The condition written twice is two conditions, one day different; a
  // dispatch must never satisfy it, and a missing output must not either.
  test('decides once, in the tag job, whether this run publishes', () => {
    const mode = release.jobs.tag.steps.find((step) => step.id === 'mode')
    expect(mode.env.PUBLISHING).toBe(PUBLISHING)
    expect(mode.run).toContain('publishing=$PUBLISHING')
    expect(Object.keys(release.jobs.tag.outputs).sort()).toEqual(['publishing', 'release', 'version'])
    expect(JSON.stringify(release).split('startsWith(github.ref').length - 1).toBe(1)
  })

  // The token is checked beside the gates, and read by no job but the two
  // that run only on a tag's push.
  test('reads NPM_TOKEN only in the npm-token and publish jobs, each behind the one condition', () => {
    expect(release.jobs['npm-token'].if).toBe(ONLY_WHEN_PUBLISHING)
    expect(release.jobs.publish.if).toBe(ONLY_WHEN_PUBLISHING)
    const reading = Object.entries(release.jobs)
      .filter(([, job]) => JSON.stringify(job).includes('secrets.NPM_TOKEN'))
      .map(([id]) => id)
    expect(reading).toEqual(['npm-token', 'publish'])
  })

  // A repository secret is readable by a workflow on any branch a
  // collaborator pushes; one in an environment whose deployment policy
  // admits only `v*` tags is not. The policy is a repository setting no test
  // here can see (REPO-METADATA.md); that the jobs ask for it is held here. npm's
  // trust names the environment too, so a job that signs must not name it.
  test('names the npm environment in the jobs that read the token or show npm an identity, and no other', () => {
    expect(
      Object.entries(release.jobs)
        .filter(([, job]) => job.environment !== undefined)
        .map(([id, job]) => `${id}: ${String(job.environment)}`),
    ).toEqual(['npm-token: npm', 'npm-identity: npm', 'publish: npm'])
  })

  // An identity lets a step sign or publish, and a right to write lets it
  // change the repository. A job that holds more than it needs hands both to
  // every action it runs. The jobs a rehearsal runs hold none. No image yet, so
  // no `packages: write`.
  test('gives each job the permission it needs and no other, and none before the condition', () => {
    const MORE = {
      'npm-identity': { contents: 'read', 'id-token': 'write' },
      sign: { contents: 'read', 'id-token': 'write' },
      publish: { contents: 'read', 'id-token': 'write' },
      'github-release': { contents: 'write' },
    }
    for (const [id, job] of Object.entries(release.jobs)) {
      if (id === 'gates') continue
      expect(job.permissions ?? { contents: 'read' }, id).toEqual(MORE[id] ?? { contents: 'read' })
      if (id in MORE) expect(job.if, id).toBe(ONLY_WHEN_PUBLISHING)
    }
  })

  // npm trusts this workflow in the `npm` environment, so any step of a job
  // that names it and may have an identity can publish, whatever that step is
  // for (0134). The action that installs cosign and the one that makes the
  // GitHub release were such steps. Watched failing with cosign installed in
  // `publish`.
  test('runs nothing but GitHub’s own actions and one script where npm takes the identity', () => {
    const named = Object.entries(release.jobs).filter(([, job]) => job.environment === 'npm' && job.permissions?.['id-token'] === 'write')
    expect(named.map(([id, job]) => [id, runs(job)])).toEqual([
      ['npm-identity', ['actions/checkout', 'actions/setup-node', 'node scripts/release/trust.mjs --token-stands-in']],
      [
        'publish',
        [
          'actions/checkout',
          'actions/setup-node',
          'actions/download-artifact',
          'actions/download-artifact',
          'node scripts/release/publish.mjs --tarballs release-tarballs --report release-report',
        ],
      ],
    ])
  })

  // A no of npm's is a warning while the token is there to go on with, and
  // the release goes out. Once no job reads the token there is nothing to go
  // on with, and a no found out by `npm publish` is a release in part.
  test('lets npm refuse the identity exactly as long as a job reads the token', () => {
    const asks = release.jobs['npm-identity'].steps.find((step) => String(step.run).includes('trust.mjs')).run
    expect(asks.includes('--token-stands-in')).toBe(JSON.stringify(release.jobs.publish).includes('secrets.NPM_TOKEN'))
  })

  // A release passes no secret to the gates, so the coverage upload never
  // runs in one, and its gates are CI's with the release named.
  test('runs the gates with the release named and no secret', () => {
    expect(release.jobs.gates.uses).toBe('./.github/workflows/gates.yml')
    expect(release.jobs.gates.with).toEqual({ release: '${{ needs.tag.outputs.release }}' })
    expect(release.jobs.gates).not.toHaveProperty('secrets')
  })

  // Every check on the content -- the gates, the report, the tarballs, the
  // SBOM, the body -- runs before the first permanent step, and npm, whose
  // versions nothing can delete, comes after the signatures and before only
  // the GitHub release, which can be edited. A step with a condition of its own
  // could be skipped and leave its job green.
  test('signs, publishes and makes the release, in that order and after every check', () => {
    const { sign, publish, 'github-release': made } = release.jobs
    expect(sign.needs).toEqual(['tag', 'npm-token', 'npm-identity', 'gates', 'check', 'check-sbom'])
    expect(publish.needs).toEqual(['tag', 'npm-token', 'npm-identity', 'check', 'sign'])
    expect(made.needs).toEqual(['tag', 'check', 'check-sbom', 'sign', 'publish'])
    const permanent = [sign, publish, made]
    expect(permanent.flatMap((job) => job.steps).filter((step) => step.if !== undefined)).toEqual([])
    expect(permanent.map((job) => job.steps.map((step) => step.id).filter((id) => id !== undefined))).toEqual([
      ['downloads-checked', 'cosign', 'sign-sbom', 'sign-report', 'signatures-pinned'],
      ['npm-publish'],
      ['downloads-checked', 'named', 'github-release'],
    ])
  })

  // npm's versions cannot be taken back, so the token reaches one step.
  // Another step of the publish job holding a secret, or running npm itself,
  // could publish what no check passed; the order of the steps by id alone
  // does not see it.
  test('hands the npm token to the npm step alone, and runs no package manager in publish', () => {
    expect(npmReach(release)).toEqual(['npm-publish'])
    const early = structuredClone(release)
    const first = early.jobs.publish.steps.findIndex((step) => step.id === 'npm-publish')
    early.jobs.publish.steps.splice(first, 0, {
      name: 'early',
      env: { NODE_AUTH_TOKEN: '${{ secrets.NPM_TOKEN }}' },
      run: 'for f in release-tarballs/*.tgz; do npm publish "$f" --access public; done',
    })
    expect(npmReach(early)).toEqual(['early', 'npm-publish'])
    early.jobs.publish.steps[first].env = {}
    expect(npmReach(early)).toEqual(['early', 'npm-publish'])
    early.jobs.publish.steps.splice(first, 1)
    early.jobs.publish.env.NODE_AUTH_TOKEN = '${{ secrets.NPM_TOKEN }}'
    expect(npmReach(early)).toEqual(['(the job’s env)', 'npm-publish'])
  })

  // The installer's fourth major installs Cosign 3 where its third installed
  // 2, unless it is told which. No pull request signs anything, so a new
  // major of what signs would come with a green update of what installs it,
  // and sign for the first time in a release (0124).
  test('signs with a Cosign named by its version, and not whichever the installer takes by default', () => {
    const installs = steps(release).filter(({ step }) => String(step.uses).startsWith('sigstore/cosign-installer@'))
    expect(installs.map(({ job, step }) => [job, step.with?.['cosign-release']])).toEqual([['sign', expect.stringMatching(/^v2\.\d+\.\d+$/)]])
  })

  // cdxgen reading the workspace named vitest and Playwright as required,
  // left out tslib, which the Angular builder installs, and named none of
  // the packages published: the v0.1.0 tag's run was refused for it. The
  // SBOM describes what a consumer installs: the tarballs, installed by npm
  // in a project outside the checkout, with no lifecycle script run and the
  // peers left to the host, under the product's name and the release's
  // version; and the workspace is not installed in any of the three jobs, so
  // nothing can read it by mistake.
  test('makes the SBOM from the tarballs, installed by npm outside the checkout', () => {
    const lines = commands(release.jobs.sbom, 'sbom')
    const at = (pattern) => lines.findIndex((line) => pattern.test(line))
    expect(lines.filter((line) => line.startsWith('npm install'))).toEqual([`npm install ${AS_A_CONSUMER}`])
    expect(at(/^cd "\$\{RUNNER_TEMP\}\//)).toBeGreaterThanOrEqual(0)
    expect(at(/^cd "\$\{RUNNER_TEMP\}\//)).toBeLessThan(at(/^npm install /))
    expect(at(/^npm install /)).toBeLessThan(at(/cdxgen@/))
    expect(lines).toContain('--required-only \\')
    expect(lines).toContain('--output "${GITHUB_WORKSPACE}/release-sbom/formancy-report-${RELEASE}-sbom.cdx.json" \\')
    expect(lines.at(-1)).toBe('.')
    for (const id of ['check', 'sbom', 'check-sbom']) {
      const { steps: all } = release.jobs[id]
      expect(all.filter((step) => /\bpnpm\b/.test(String(step.run))).map((step) => step.id ?? step.name ?? step.run)).toEqual([])
      expect(all.filter(installsWorkspace)).toEqual([])
    }
  })

  // cdxgen could replace anything of the job it runs in: the script that
  // judges its SBOM, npm's lockfile that SBOM is held to, or an output. So it
  // runs in a job that hands on one artefact and no output, and `check-sbom`,
  // a runner of its own, judges that artefact (0116). A step that ran cdxgen,
  // or anything else npx fetches, in another job would bring it all back.
  test('runs cdxgen in a job of its own, on whose word nothing rests', () => {
    const fetching = steps(release).filter(({ step }) => /\bcdxgen\b|\bnpx\b|\b(?:npm|pnpm) (?:exec|dlx|x)\b/.test(String(step.run ?? '')))
    expect(fetching.map(({ job, step }) => `${job}: ${String(step.id)}`)).toEqual(['sbom: sbom'])
    const { sbom } = release.jobs
    expect(sbom.needs).toEqual(['tag', 'check'])
    expect(sbom.outputs).toBeUndefined()
    expect(JSON.stringify(release)).not.toMatch(/needs\.sbom\b|needs\['sbom'\]/)
    expect(
      Object.entries(release.jobs)
        .filter(([, job]) => [job.needs ?? []].flat().includes('sbom'))
        .map(([id]) => id),
    ).toEqual(['check-sbom'])
    expect(sbom.steps.at(-1).with).toMatchObject({ name: 'release-sbom', 'if-no-files-found': 'error' })
  })

  // The SBOM is held to an install of the same tarballs, so a component that
  // install does not hold is refused before the SBOM is pinned. The lockfile
  // of the install cdxgen read is no use for that: cdxgen could have written
  // it again to agree. So `check-sbom` asks npm for one of its own, by the
  // same command, once the tarballs are held to the pin, and unpacks none of
  // the packages.
  test('holds the SBOM to a lockfile cdxgen never had, before pinning it', () => {
    const job = release.jobs['check-sbom']
    expect(job.needs).toEqual(['tag', 'check', 'sbom'])
    expect(job.outputs).toEqual({ checked: '${{ steps.sbom-checked.outputs.checked }}' })
    expect(job.env).toEqual({
      RELEASE: '${{ needs.tag.outputs.release }}',
      VERSION: '${{ needs.tag.outputs.version }}',
      CHECKED: '${{ needs.check.outputs.checked }}',
    })
    const ids = job.steps.map((step) => step.id).filter((id) => id !== undefined)
    expect(ids).toEqual(['downloads-checked', 'installed', 'sbom-checked'])
    expect(job.steps.find((step) => step.id === 'downloads-checked').run).toBe(DOWNLOADS)
    const lines = commands(job, 'installed')
    const project = /^cd "(\$\{RUNNER_TEMP\}\/[^"]+)"$/.exec(lines.find((line) => line.startsWith('cd ')))[1]
    expect(lines.at(-1)).toBe(`npm install --package-lock-only ${AS_A_CONSUMER}`)
    expect(job.steps.find((step) => step.id === 'sbom-checked').run).toBe(
      `node scripts/release/pins.mjs sbom --report release-report --installed "${project}/package-lock.json" release-sbom >> "$GITHUB_OUTPUT"`,
    )
  })

  // Every job of a run can write to its artefacts, and cdxgen has dependencies
  // nothing locks. So `check` holds the report to this run and pins it and
  // the tarballs before cdxgen runs in any job; `check-sbom` pins the SBOM
  // once it is checked against the report and an install; `sign` pins its
  // signatures; and each job after them refuses, before it does anything else,
  // whatever it downloads that is not what was pinned, or a report that is not
  // this run's, green and whole.
  test('pins the report and the tarballs before cdxgen runs, and signs, publishes and attaches nothing else', () => {
    const check = release.jobs.check
    expect(check.needs).toEqual(['tag', 'gates'])
    expect(check.outputs).toEqual({ checked: '${{ steps.report-checked.outputs.checked }}' })
    expect(runs(check)).toEqual([
      'actions/checkout',
      'actions/setup-node',
      'actions/download-artifact',
      'actions/download-artifact',
      'node scripts/release/pins.mjs check --release "${RELEASE}" --version "${VERSION}" --report release-report release-tarballs >> "$GITHUB_OUTPUT"',
    ])
    expect(check.steps.filter((step) => String(step.uses).startsWith('actions/download-artifact')).map((step) => step.with.name)).toEqual([
      'release-report',
      'release-tarballs',
    ])
    const { sign, publish, 'github-release': made } = release.jobs
    expect(sign.outputs).toEqual({ signatures: '${{ steps.signatures-pinned.outputs.checked }}' })
    expect(commands(sign, 'signatures-pinned')).toEqual(['node scripts/release/pins.mjs signatures release-signatures >> "$GITHUB_OUTPUT"'])
    const fetches = (job) => job.steps.filter((step) => String(step.uses).startsWith('actions/download-artifact')).map((step) => step.with.name)
    expect([sign, publish, made].map(fetches)).toEqual([
      ['release-report', 'release-tarballs', 'release-sbom'],
      ['release-report', 'release-tarballs'],
      ['release-report', 'release-tarballs', 'release-sbom', 'release-signatures'],
    ])
    for (const job of [sign, publish, made]) {
      expect(job.env).toMatchObject({
        CHECKED: '${{ needs.check.outputs.checked }}',
        RELEASE: '${{ needs.tag.outputs.release }}',
        VERSION: '${{ needs.tag.outputs.version }}',
      })
      // The first thing a job runs of its own comes right after what it downloads.
      const first = job.steps.findIndex((step) => step.run !== undefined)
      expect(job.steps.findLastIndex((step) => String(step.uses).startsWith('actions/download-artifact'))).toBe(first - 1)
    }
    for (const job of [sign, made]) expect(job.env.CHECKED_SBOM).toBe('${{ needs.check-sbom.outputs.checked }}')
    expect(made.env.CHECKED_SIGNATURES).toBe('${{ needs.sign.outputs.signatures }}')
    const first = (job) => job.steps.find((step) => step.run !== undefined).run
    expect(first(sign)).toBe(`${DOWNLOADS} --sbom release-sbom`)
    expect(first(publish)).toBe('node scripts/release/publish.mjs --tarballs release-tarballs --report release-report')
    expect(first(made)).toBe(`${DOWNLOADS} --sbom release-sbom --signatures release-signatures`)
  })

  // Any job of a run can write any of its artefacts, with any file in it, and
  // cdxgen, whose dependencies nothing locks, runs in the job that uploads the
  // SBOM. One fetched over the checkout can bring its own pins.mjs, and is
  // then judged by it: every check above passes, in the job that holds the npm
  // token (formancy.ai-health 0036). So each goes into a directory of its own
  // name, where nothing is run from.
  test('fetches no artefact over the checkout whose scripts then judge it', () => {
    const fetched = steps(release).filter(({ step }) => String(step.uses).startsWith('actions/download-artifact'))
    expect(fetched.length).toBeGreaterThan(0)
    expect(fetched.map(({ job, step }) => `${job}: ${String(step.with.path)}`)).toEqual(fetched.map(({ job, step }) => `${job}: ${String(step.with.name)}`))
  })

  // The release carries the report it was gated by, signed by the identity
  // that signs the SBOM, beside it; its body is the one the report job built
  // and measured. A file missing is a release without it, so a missing match
  // fails.
  test('signs the report and attaches it and its signatures to the GitHub release', () => {
    const sign = release.jobs.sign.steps.find((entry) => entry.id === 'sign-report')
    expect(sign.run).toContain('for kind in md json')
    expect(sign.run).toContain('release-report/release-report.${kind}')
    expect(sign.run).toContain('cosign sign-blob --yes')
    const step = release.jobs['github-release'].steps.find((entry) => entry.id === 'github-release')
    const files = step.with.files
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
    // Named in full: a pattern would take whatever else stood there.
    const name = 'formancy-report-${{ env.RELEASE }}'
    expect(files).toEqual([
      `release-sbom/${name}-sbom.cdx.json`,
      `${name}-release-report.md`,
      `${name}-release-report.json`,
      `release-signatures/${name}-sbom.cdx.json.sigstore`,
      `release-signatures/${name}-release-report.md.sigstore`,
      `release-signatures/${name}-release-report.json.sigstore`,
    ])
    expect(step.with.fail_on_unmatched_files).toBe(true)
    expect(step.with.body_path).toBe('release-report/RELEASE_NOTES.md')
  })

  // A file named from a ref is a path a dispatch from `feat/x` gives a `/`;
  // every name comes from the tag job's `release` instead.
  test('names nothing from a ref outside the tag job’s mode step', () => {
    const ref = /GITHUB_REF(?:_NAME)?\b|github\.ref(?:_name)?\b/
    const naming = steps(release)
      .filter(({ job, step }) => !(job === 'tag' && step.id === 'mode'))
      .filter(({ step }) => handed(step).some((value) => ref.test(value)))
      .map(({ job, step }) => `${job}: ${step.id ?? step.name ?? step.uses}`)
    expect(naming).toEqual([])
    expect(Object.values(release.jobs).filter((job) => Object.values(job.env ?? {}).some((value) => ref.test(String(value))))).toEqual([])
  })
})

describe('gates.yml', () => {
  // A job whose results the report never waits for is a job whose failure
  // it cannot see; one that is cancelled must still leave the report to run.
  test('ends in a report that waits for every other job and runs unless cancelled', () => {
    expect([...gates.jobs.report.needs].sort()).toEqual(gateJobs(gates).sort())
    expect(gateJobs(gates)).toEqual(expect.arrayContaining(['verify', 'test', 'browser', 'install', 'e-invoice', 'container']))
    expect(gates.jobs.report.if).toContain('!cancelled()')
    expect(gates.on.workflow_call.inputs.release).toMatchObject({ type: 'string', default: '' })
    expect(gates.on.workflow_call.secrets).toEqual({ CODECOV_TOKEN: { required: false } })
    expect(gates.permissions).toEqual({ contents: 'read' })
  })

  // The report fails the run on its problems; a report step that ran with
  // another command, or not on what every job uploaded, would pass a run it
  // never read.
  test('builds the report from every job’s results, with the run’s needs and the release named', () => {
    const report = gates.jobs.report.steps.find((step) => String(step.run).includes('scripts/release-report/report.mjs'))
    expect(report.run).toBe('node scripts/release-report/report.mjs --results release-results --out release-report')
    expect(report.env).toEqual({ NEEDS: '${{ toJSON(needs) }}', RELEASE: '${{ inputs.release }}' })
    expect(gates.jobs.report.steps.find((step) => step.with?.name === 'release-report')?.with).toEqual({
      name: 'release-report',
      path: 'release-report/',
      'if-no-files-found': 'error',
      overwrite: true,
    })
  })

  // A job that collects nothing, or uploads under a name the report cannot
  // match, leaves the report reading nothing for it; and a red job must
  // still say what it found.
  test('has every job collect what it found and upload it under the key collect gives', () => {
    for (const id of gateJobs(gates)) {
      const jobSteps = gates.jobs[id].steps
      const collect = collectStep(gates.jobs[id])
      expect(collect?.run, id).toMatch(new RegExp(`^node scripts/release-report/collect\\.mjs --job ${id}\\b`))
      expect(collect.if, id).toContain('!cancelled()')
      const upload = jobSteps[jobSteps.indexOf(collect) + 1]
      expect(upload.uses, id).toMatch(/^actions\/upload-artifact@/)
      expect(upload.if, id).toContain('!cancelled()')
      expect(upload.with, id).toEqual({
        name: 'release-results-${{ steps.collect.outputs.key }}',
        path: 'release-results/',
        'if-no-files-found': 'error',
        overwrite: true,
      })
    }
  })

  // Every artefact the report expects is derived from this file; the test
  // job gives one per package. No two share a key: the uploads overwrite,
  // so that a job run again replaces its own earlier attempt, and a key two
  // jobs wrote would leave only one of them.
  test('gives the report one key per job and package, and no key twice', () => {
    const keys = expectedKeys(gates, namedPackages()).map((entry) => entry.key)
    expect(new Set(keys).size).toBe(keys.length)
    expect(keys).toEqual(expect.arrayContaining(['verify', 'browser', 'install', 'e-invoice', 'container']))
    expect(keys).not.toContain('test')
    expect(keys.filter((key) => key.startsWith('test-')).sort()).toEqual(
      namedPackages()
        .map((entry) => `test-${entry.id}`)
        .sort(),
    )
  })

  // A job without a collect step, or one that collects under another job's
  // name, is one the report cannot expect, and so cannot miss.
  test('refuses a job the report could not expect', () => {
    const changed = (change) => {
      const workflow = structuredClone(gates)
      change(workflow)
      return () => expectedKeys(workflow, namedPackages())
    }
    expect(changed((workflow) => (workflow.jobs.install.steps = workflow.jobs.install.steps.filter((step) => step.id !== 'collect')))).toThrow(
      '.github/workflows/gates.yml: the install job has no step with id collect, so it leaves nothing for the report',
    )
    expect(changed((workflow) => (collectStep(workflow.jobs.install).run = 'node scripts/release-report/collect.mjs --job verify'))).toThrow(
      '.github/workflows/gates.yml: the install job collects as --job verify, not as itself',
    )
  })

  // The lint rules and the format are held by CI alone (0050): a step
  // dropped from verify, or renamed so that it runs something else, lets a
  // change that breaks either merge green. After the build and the
  // typecheck, since the type-aware rules read the packages' built
  // declarations, and before the guards, so that a guard that fails does
  // not hide them. A step not found is at -1, so the build is found first:
  // renamed, it would leave every order below holding of nothing.
  test('verify runs the linter and the formatter’s check after the typecheck', () => {
    const verify = gates.jobs.verify.steps
    const at = (command) => verify.findIndex((step) => step.run === command)
    const typecheck = at('pnpm typecheck')
    expect(at('pnpm build'), 'pnpm build').toBeGreaterThanOrEqual(0)
    expect(typecheck, 'pnpm typecheck').toBeGreaterThan(at('pnpm build'))
    for (const command of ['pnpm lint', 'pnpm format:check']) {
      expect(at(command), command).toBeGreaterThan(typecheck)
      expect(at(command), command).toBeLessThan(at('pnpm test:repo'))
    }
  })

  // The type-aware rules hold every program in one process, whose live heap
  // reached 3,939 MB on 17 December 2026, at Node's default limit, and two
  // runs stopped out of heap: a lint step given its default again fails
  // pull requests that broke no rule, so it keeps the heap its comment
  // measured.
  test('verify gives the linter the heap it was measured to need', () => {
    const lint = gates.jobs.verify.steps.find((step) => step.run === 'pnpm lint')
    const heap = /--max-old-space-size=(\d+)/.exec(lint?.env?.NODE_OPTIONS ?? '')
    expect(Number(heap?.[1] ?? 0), lint?.env?.NODE_OPTIONS).toBeGreaterThanOrEqual(6144)
  })

  // The browser job's results are the files the Studio's gate, its
  // pictures' check and the pages' gate write, so all three run before the
  // collect step; the pictures and the pages' gate run when the one before
  // failed, so a red gate does not hide their answer, and every app's
  // test:pictures is the check, never a retake. The gates' own files are
  // kept whole beside the results, for whoever reads a red run. A gate CI
  // never runs is a comment, and its file uploaded nowhere is a red run
  // nobody can read.
  test('runs the Studio’s gate, its pictures’ check and the pages’ gate before it collects, and keeps their files', () => {
    const browser = gates.jobs.browser.steps
    const at = (command) => browser.findIndex((step) => step.run === command)
    const gate = at('pnpm exec turbo run test:browser --filter=@formancy/report-studio')
    const pictures = at('pnpm exec turbo run test:pictures --filter=@formancy/report-studio')
    const pages = at('pnpm exec turbo run test:browser --filter=@formancy/report-pages')
    const collect = browser.indexOf(collectStep(gates.jobs.browser))
    expect([gate, pictures, pages].every((index) => index !== -1 && index < collect)).toBe(true)
    expect(browser[pictures].if).toContain('!cancelled()')
    expect(browser[pages].if).toContain('!cancelled()')
    expect(collectStep(gates.jobs.browser).run).toBe('node scripts/release-report/collect.mjs --job browser')
    expect(browser.find((step) => step.with?.name === 'browser-results')?.with).toEqual({
      name: 'browser-results',
      path: 'apps/studio/test-results/\napps/pages/test-results/\n',
      'if-no-files-found': 'error',
      overwrite: true,
    })
    const studio = JSON.parse(readFileSync(join(repo, 'apps', 'studio', 'package.json'), 'utf8'))
    expect(studio.scripts['test:pictures']).toBe('node scripts/pictures.mjs --check')
  })

  // The e-invoice gate judges the corpus the runtime writes as built, so it
  // runs after the build; on the Java its register names, set up by an
  // action pinned to a commit as a third party's is, since a moved tag would
  // change the JDK the gate's verdict rests on; with the tools' cache keyed
  // on the register, so a pin moved is a fresh download; and before it
  // collects. Its own files are kept whole beside the results, for whoever
  // reads a red run.
  test('runs the e-invoice gate after the build, on the register’s Java, and keeps its files', () => {
    const steps = gates.jobs['e-invoice'].steps
    const at = (find) => steps.findIndex(find)
    const build = at((step) => step.run === 'pnpm build')
    const java = at((step) => String(step.uses).startsWith('actions/setup-java@'))
    const gate = at((step) => step.run === 'node scripts/e-invoice.mjs --java "$JAVA_HOME/bin/java"')
    const collect = steps.indexOf(collectStep(gates.jobs['e-invoice']))
    expect([build, java, gate, collect].map((index) => index !== -1)).toEqual([true, true, true, true])
    expect([build < gate, java < gate, gate < collect]).toEqual([true, true, true])
    const { runtime } = JSON.parse(readFileSync(join(repo, 'docs', 'release', 'e-invoice-tools.json'), 'utf8'))
    expect(steps[java].uses).toMatch(/^actions\/setup-java@[0-9a-f]{40}$/)
    expect(steps[java].with).toEqual({ distribution: runtime.distribution, 'java-version': String(runtime.java) })
    expect(steps.find((step) => String(step.uses).startsWith('actions/cache') && step.with?.path === '.e-invoice-cache')?.with.key).toBe(
      "e-invoice-tools-${{ hashFiles('docs/release/e-invoice-tools.json') }}",
    )
    expect(steps.find((step) => step.with?.name === 'e-invoice-results')?.with).toEqual({
      name: 'e-invoice-results',
      path: 'test-results/e-invoice.json\ntest-results/e-invoice/\n',
      'if-no-files-found': 'error',
      overwrite: true,
    })
  })

  // The container gate builds the server's image from this checkout on the
  // runner's own Docker and runs it (scripts/container.mjs, 0046): with
  // Node and nothing installed, since the script and collect.mjs import
  // Node's built-ins alone and the image installs what it needs itself; on
  // no third-party action, since none is needed to build and run an image;
  // and before it collects. Its record is kept whole beside the results,
  // for whoever reads a red run.
  test('runs the container gate on the runner’s Docker, with nothing installed, before it collects, and keeps its record', () => {
    const steps = gates.jobs.container.steps
    const gate = steps.findIndex((step) => step.run === 'node scripts/container.mjs')
    const collect = steps.indexOf(collectStep(gates.jobs.container))
    expect([gate !== -1, gate < collect]).toEqual([true, true])
    expect(steps.filter((step) => /\b(?:pnpm|npm)\b/.test(String(step.run ?? '')))).toEqual([])
    expect(steps.map((step) => step.uses).filter((uses) => typeof uses === 'string' && !/^actions\/(checkout|setup-node|upload-artifact)@/.test(uses))).toEqual(
      [],
    )
    expect(collectStep(gates.jobs.container).run).toBe('node scripts/release-report/collect.mjs --job container')
    expect(steps.find((step) => step.with?.name === 'container-results')?.with).toEqual({
      name: 'container-results',
      path: 'test-results/container.json',
      'if-no-files-found': 'error',
      overwrite: true,
    })
    expect(foreignImports(join(repo, 'scripts', 'container.mjs'))).toEqual([])
  })

  // Without --force a suite's results could be a cached replay of another
  // commit's; without --summarize the report has no wall time for it.
  test('runs each package fresh, with its own timing, the package from the environment', () => {
    const run = gates.jobs.test.steps.find((step) => String(step.run).includes('turbo run test:coverage'))
    expect(run.run).toBe('pnpm exec turbo run test:coverage --filter="$PACKAGE" --force --summarize')
    expect(run.env).toEqual({ PACKAGE: '${{ matrix.package }}' })
  })

  // The renderer's suite launches every engine its lines are measured in
  // (0121). One the leg does not install fails there, late and as a test;
  // installed for every package, twenty jobs would each wait for apt.
  test('installs the browsers the lines are measured in, in the renderer’s leg alone and before its suite', () => {
    const { steps } = gates.jobs.test
    const suite = readFileSync(join(repo, 'packages/report-render-pdf/src/lines-in-browsers.test.ts'), 'utf8')
    const launched = /import \{ ([\w, ]+) \} from 'playwright'/.exec(suite)[1].split(', ')
    const install = steps.findIndex((step) => String(step.run).includes('playwright install '))
    expect(steps[install].run).toBe(`pnpm --filter @formancy/report-render-pdf exec playwright install ${launched.join(' ')}`)
    const run = steps.findIndex((step) => String(step.run).includes('turbo run test:coverage'))
    const libraries = steps.findIndex((step) => String(step.run).includes('playwright install-deps webkit'))
    expect(install).toBeLessThan(run)
    expect(libraries).toBeLessThan(run)
    for (const step of steps.filter((each) => /playwright|webkit|apt/i.test(JSON.stringify(each))))
      expect(step.if, step.name).toContain("matrix.package == '@formancy/report-render-pdf'")
  })

  // continue-on-error turns a failed step green. On a gate, a check the
  // report cannot see -- typecheck, check:pkg, the licences -- fails and
  // the job succeeds; on a signature, npm publishes unsigned and the GitHub
  // release then fails on the missing bundle, after npm holds the version.
  // A job's result is what the report and the release read, so nothing a
  // release runs may set it.
  test('lets no job or step continue on error, here, in CI or in the release', () => {
    expect(continuing({ 'gates.yml': gates, 'ci.yml': ci, 'release.yml': release })).toEqual([])
    const lenient = structuredClone({ 'gates.yml': gates, 'release.yml': release })
    lenient['gates.yml'].jobs.verify.steps.find((step) => step.run === 'pnpm typecheck')['continue-on-error'] = true
    lenient['release.yml'].jobs.sign.steps.find((step) => step.id === 'sign-report')['continue-on-error'] = true
    lenient['release.yml'].jobs.check['continue-on-error'] = true
    expect(continuing(lenient)).toEqual(['gates.yml: verify: pnpm typecheck', 'release.yml: check', 'release.yml: sign: sign-report'])
  })

  // An expression inside a script is text a matrix value or a tag name can
  // write shell into; through `env` it is only ever a value.
  test('puts no expression inside a script, here or in the release', () => {
    for (const workflow of [gates, release]) {
      expect(
        steps(workflow)
          .filter(({ step }) => String(step.run ?? '').includes('${{'))
          .map(({ job, step }) => `${job}: ${step.name ?? step.run}`),
      ).toEqual([])
    }
  })

  // bash -e stops for a command that fails on a line of its own or in an
  // assignment, never for one inside another command's argument: `echo
  // "path=$(pnpm store path)"` succeeds with an empty output when pnpm
  // fails, and a later step fails for a reason that is not the cause. Main's
  // CI on 2026-10-16 said "Input required and not supplied: path" in the
  // cache step where corepack had timed out downloading pnpm.
  test('runs no command inside an echo, here or in the release, where its failure would be lost', () => {
    for (const workflow of [gates, release]) {
      const hidden = steps(workflow).filter(({ step }) => /^\s*echo\b[^\n]*\$\(/m.test(String(step.run ?? '')))
      expect(hidden.map(({ job, step }) => `${job}: ${step.name ?? step.run}`)).toEqual([])
    }
  })

  // actions/checkout leaves its token in the checkout's git configuration for
  // every later step of the job, whatever it runs. No step here pushes or
  // fetches, so none has a use for it.
  test('leaves no token behind a checkout, in any workflow', () => {
    const checkouts = readdirSync(join(repo, '.github', 'workflows')).flatMap((name) =>
      steps(readWorkflow(undefined, `.github/workflows/${name}`))
        .filter(({ step }) => String(step.uses).startsWith('actions/checkout@'))
        .map(({ job, step }) => [`${name} ${job}`, step.with?.['persist-credentials']]),
    )
    expect(checkouts.length).toBeGreaterThan(10)
    expect(checkouts.filter(([, kept]) => kept !== false)).toEqual([])
  })

  // gates.yml is code a release runs with its permissions, and a tag is a
  // pointer whoever owns the action can move.
  test('pins every third-party action to a commit, here and in the release', () => {
    for (const workflow of [gates, release]) {
      const loose = steps(workflow)
        .map(({ step }) => step.uses)
        .filter((uses) => typeof uses === 'string' && !uses.startsWith('actions/') && !uses.startsWith('./'))
        .filter((uses) => !/@[0-9a-f]{40}$/.test(uses))
      expect(loose).toEqual([])
    }
  })

  // A tag's run may restore a cache a main-branch run saved, and a cache is
  // what any code that ran in that job left in the store: a dependency the
  // tests execute could reach the dist/ npm receives through it. CI keeps
  // its caches; a release or a rehearsal installs from the registry against
  // the lockfile.
  test('restores no cache in a release or a rehearsal', () => {
    // A step for one package's leg names it too, and only ever narrows: an `||` could let a release in.
    const outsideRelease = (condition) => /^inputs\.release == ''(?: && [^|]+)?$/.test(String(condition))
    const caches = steps(gates).filter(({ step }) => String(step.uses).startsWith('actions/cache'))
    expect(caches.length).toBeGreaterThan(0)
    expect(caches.filter(({ step }) => !outsideRelease(step.if)).map(({ job, step }) => `${job}: ${step.name ?? step.with?.path}`)).toEqual([])
    expect(
      steps(release)
        .filter(({ step }) => String(step.uses).startsWith('actions/cache'))
        .map(({ job }) => job),
    ).toEqual([])
  })

  // Merged, two jobs that wrote one key would overwrite each other before
  // the report could see there were two.
  test('downloads every job’s results into a directory of its own', () => {
    const download = gates.jobs.report.steps.find((step) => String(step.uses).startsWith('actions/download-artifact'))
    expect(download.with).toEqual({ pattern: 'release-results-*', path: 'release-results' })
  })

  // The tarballs a release publishes are the ones this job installed and ran.
  test('keeps the tarballs the install gate packed, installed and ran', () => {
    const install = gates.jobs.install.steps
    expect(install.map((step) => step.run).filter(Boolean)).toContain('node scripts/install-test.mjs --keep-tarballs release-tarballs')
    expect(install.find((step) => step.with?.name === 'release-tarballs')?.with).toEqual({
      name: 'release-tarballs',
      path: 'release-tarballs/',
      'if-no-files-found': 'error',
      overwrite: true,
    })
  })
})
