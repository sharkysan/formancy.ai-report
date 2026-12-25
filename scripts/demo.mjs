// `pnpm demo:deploy`: the built Studio, and the pages beside it, put on
// formancy.ai at the path the Worker's config, apps/studio/wrangler.json,
// routes to it (0018, 0021).
//
//   pnpm demo:deploy                 build, check, deploy with the Cloudflare login Wrangler holds
//   node scripts/demo.mjs --dry-run  check and let Wrangler check what it would upload, after `pnpm build`; uploads nothing
//
// formancy.ai is one static deployment of its own repository: the site at
// `/`, the playground at `/playground/`, served by a Worker named
// formancy-ai. The Studio is not part of it, and is never copied into it:
// that repository is Apache-2.0 and this one is not (0001). It is served by
// a Worker of its own, with static assets and no code, routed at `/report/`
// of the same zone; a route takes precedence over a Worker on the
// hostname's Custom Domain and a more specific route over a less specific
// one, so formancy.ai's Worker never sees a request under `/report/`, and
// this one never sees any other.
//
// The Studio is built with a relative base, so the one build is right at
// the root of `vite preview` and under `/report/`; the browser gate serves
// it under the path read from here. The pages (apps/pages, 0021) are
// prerendered HTML that links by relative paths too: each under its
// language, `<lang>/` and `<lang>/<slug>/`, beside the Studio's page, with
// their sitemap at the root. This refuses a page of either build that asks
// for a file by an absolute path, which formancy.ai would answer from its
// own site, and a path both builds hold, which would be served from
// whichever was copied last. Static assets are found by the request's
// whole path, so both builds are staged under that path in
// apps/studio/.cloudflare, the directory the config names, and the staging
// is removed afterwards. At the root of that directory, where Cloudflare
// reads it and never serves it, goes `_headers`: the headers
// scripts/demo-headers.mjs decides for the demo's address on formancy.ai
// (0051), the function `vite preview` serves `pnpm demo` with for its own,
// as one rule every file takes. A build that holds a `_headers` or
// `_redirects` of its own is refused: the headers are decided in one place.
//
// Cloudflare's Workers Builds runs this on every push to main, as the
// deploy command after `pnpm build` (.github/REPO-METADATA.md), with the
// API token it generates. By hand it needs a Cloudflare login that can edit
// Workers on formancy.ai's zone, `npx --yes <WRANGLER> login` once. Either
// way it needs a clean checkout: the deployment's message names the commit
// it is, and a change not committed would be deployed under a commit that
// does not hold it. GitHub's workflows hold no Cloudflare token and never
// run it.

import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { FIRM, firmHeadersFor, headersFor } from './demo-headers.mjs'

const repo = join(dirname(fileURLToPath(import.meta.url)), '..')
const app = join(repo, 'apps', 'studio')
const CONFIG = join(app, 'wrangler.json')

/** The site the demo is a path of: formancy.ai's zone. */
const HOST = 'formancy.ai'

/** The directory the config gives Wrangler, where the build is staged under the demo's path. */
const STAGE = './.cloudflare'

/**
 * The builds the demo serves, in the order they are staged: each app's
 * `dist/`, known by a file its build always writes. The Studio's page is
 * the demo's own; the pages stand beside it (0021).
 */
export const BUILDS = [
  { app: 'apps/studio', writes: 'index.html' },
  { app: 'apps/pages', writes: 'sitemap.xml' },
  // In a directory of its own, whose files take headers of their own (0127).
  { app: 'apps/demo', writes: 'index.html', at: FIRM },
]

/**
 * Wrangler, at an exact version older than two weeks when it was chosen
 * (4.146.0, published on 2026-10-01): npx with no version takes whatever
 * the registry calls newest on the day someone deploys.
 */
export const WRANGLER = 'wrangler@4.146.0'

/**
 * What Cloudflare reads of `_headers` (developers.cloudflare.com,
 * workers/static-assets/headers, as formancy.ai-health's deploy read it on
 * 2026-10-18): "Each line in the `_headers` file has a 2,000 character
 * limit", and a name the file's syntax reads otherwise -- `! Name` detaches
 * a header -- is not a header.
 */
const HEADER_LINE_LIMIT = 2000
const HEADER_NAME = /^[A-Za-z0-9-]+$/

/** The files Cloudflare's static assets read rather than serve, which the deploy alone writes. */
const CLOUDFLARE_FILES = new Set(['_headers', '_redirects'])

/** apps/studio/wrangler.json, as Wrangler reads it. */
export function readDemoConfig() {
  return JSON.parse(readFileSync(CONFIG, 'utf8'))
}

/** The route whose pattern ends in `/*`, which every path under the demo's takes. */
function wildcard(config) {
  return (config.routes ?? []).find((route) => typeof route.pattern === 'string' && route.pattern.endsWith('/*'))
}

/** The path the demo is served under, with both its slashes: `/report/`. */
export function demoBase(config) {
  const route = wildcard(config)
  if (route === undefined || !route.pattern.startsWith(`${HOST}/`)) return undefined
  return route.pattern.slice(HOST.length, -1)
}

/** The address a reader opens: formancy.ai, at the demo's path. */
export function demoUrl(config) {
  const base = demoBase(config)
  return base === undefined ? undefined : `https://${HOST}${base}`
}

/**
 * What would put the demo anywhere but one path of formancy.ai, or put more
 * there than the built Studio: one sentence per problem, none when the
 * config is the demo's.
 */
export function configProblems(config) {
  const problems = []
  if (config.main !== undefined) problems.push(`the config names main, ${String(config.main)}: the demo's Worker serves the built Studio and runs no code`)
  if (config.workers_dev !== false) problems.push('workers_dev is not false: the demo would answer on a workers.dev address beside formancy.ai')
  if (config.preview_urls !== false) problems.push('preview_urls is not false: every version would answer on an address of its own')
  const routes = config.routes ?? []
  for (const route of routes) {
    if (route.custom_domain !== undefined)
      problems.push(`the route ${String(route.pattern)} sets custom_domain: a Custom Domain takes a whole hostname, and the demo is one path of ${HOST}`)
    else if (route.zone_name !== HOST) problems.push(`the route ${String(route.pattern)} is on the zone ${String(route.zone_name)}, not ${HOST}`)
  }
  const base = demoBase(config)
  if (base === undefined) problems.push(`no route ${HOST}/<path>/*: nothing says which path of ${HOST} the demo is`)
  else if (!/^\/[a-z][a-z0-9-]*\/$/.test(base))
    problems.push(`the demo's path is ${base}: it is one path of ${HOST}, never its whole site, which is formancy.ai's own Worker's`)
  else {
    const bare = `${HOST}${base.slice(0, -1)}`
    const expected = [`${HOST}${base}*`, bare]
    if (!routes.some((route) => route.pattern === bare))
      problems.push(`no route ${bare}: the path without its slash would be answered by formancy.ai's 404 instead of being sent to ${base}`)
    const others = routes.filter((route) => !expected.includes(route.pattern))
    for (const route of others) problems.push(`the route ${String(route.pattern)} is not the demo's path: it would send the demo more of ${HOST} than ${base}`)
  }
  if (config.assets?.directory !== STAGE)
    problems.push(`assets.directory is ${String(config.assets?.directory)}, not ${STAGE}: the deploy stages the build there, under the demo's path`)
  if (config.assets?.html_handling !== 'auto-trailing-slash')
    problems.push(
      `assets.html_handling is ${String(config.assets?.html_handling)}, not auto-trailing-slash, which sends the path without its slash to the page and its relative files`,
    )
  return problems
}

/**
 * Every `src` or `href` of the built page that names a file by an absolute
 * path. Under the demo's path such a file is formancy.ai's, not the
 * Studio's: the page loads and its script does not.
 */
export function indexProblems(html) {
  return [...html.matchAll(/\b(?:src|href)="\/(?!\/)[^"]*"/g)].map((match) => match[0])
}

/** Every file under `directory`, as a path from it with forward slashes. */
function filesOf(directory) {
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(directory, join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
    .sort()
}

/**
 * The `_headers` file of `headers`: one rule, `/*`, which every file the
 * Worker serves takes, and every header under it in order. One rule,
 * because Cloudflare joins a header two matching rules set into one value
 * with a comma, which for `Cache-Control` or the policy is a value nobody
 * wrote. A header the file cannot carry as it is -- a name its syntax reads
 * otherwise, a line break in a value, a line past Cloudflare's limit -- is
 * refused, rather than served otherwise than `vite preview` and the browser
 * gate serve it.
 *
 * `narrower` is a directory's own headers, `{ path, headers }`: a second rule
 * for its files, which first takes off what `/*` gave them of a header that
 * differs (`! Name`), so that no value is two joined. Cloudflare applies
 * matching rules in the byte order of their patterns, not the file's, and
 * takes a header off only from one that sorts earlier (its documentation of
 * static assets' headers, read on 2026-12-25): `/*` sorts before every path
 * that begins with a letter.
 */
export function headersFile(headers, narrower) {
  const problems = []
  const written = (entries) =>
    entries.map(([name, value]) => {
      const line = `  ${name}: ${String(value)}`
      if (!HEADER_NAME.test(name)) problems.push(`the header name ${JSON.stringify(name)} is not letters, digits and hyphens`)
      if (/[\r\n]/.test(String(value))) problems.push(`${name}'s value breaks a line, which _headers reads as another line`)
      if (line.length > HEADER_LINE_LIMIT)
        problems.push(`${name}'s line is ${String(line.length)} characters, past the ${String(HEADER_LINE_LIMIT)} a line of _headers may hold`)
      return line
    })
  const every = written(Object.entries(headers))
  const differ = Object.entries(narrower?.headers ?? {}).filter(([name, value]) => headers[name] !== value)
  const own = written(differ)
  if (problems.length > 0) throw new Error(`the headers cannot be written as _headers:\n  ${problems.join('\n  ')}`)
  const rules = [`/*\n${every.join('\n')}\n`]
  if (narrower !== undefined) rules.push(`${narrower.path}*\n${differ.map(([name]) => `  ! ${name}`).join('\n')}\n${own.join('\n')}\n`)
  return rules.join('\n')
}

/**
 * `builds`, directories, or `{ directory, at }` for one that stands in a
 * directory of its own, copied into `stage` under the path of `page`, the
 * demo's address, and `_headers` for that address written at the stage's
 * root: after refusing, all at once and before anything is written, a path
 * two of them hold, a page of any of them that asks for a file by an
 * absolute path (indexProblems) and a file of a build's own that
 * Cloudflare would read as its rules.
 */
export function stageDemo(builds, stage, page) {
  const problems = []
  const held = new Set()
  const placed = builds.map((build) => (typeof build === 'string' ? { directory: build, at: '' } : build))
  for (const { directory, at } of placed) {
    for (const own of filesOf(directory)) {
      const file = `${at}${own}`
      if (held.has(file)) problems.push(`${file} is in both builds, and would be served from whichever was staged last`)
      held.add(file)
      if (CLOUDFLARE_FILES.has(basename(file)))
        problems.push(`${file} is a file Cloudflare reads as rules, and the demo's headers are scripts/demo-headers.mjs's alone`)
      if (!file.endsWith('.html')) continue
      const absolute = indexProblems(readFileSync(join(directory, own), 'utf8'))
      if (absolute.length > 0) problems.push(`${file} asks for a file by an absolute path: ${absolute.join(', ')}, which formancy.ai answers from its own site`)
    }
  }
  if (problems.length > 0) throw new Error(`the builds cannot be staged together:\n  ${problems.join('\n  ')}`)
  const firm = `${page}${FIRM}`
  const headers = headersFile(
    headersFor(page),
    placed.some(({ at }) => at === FIRM) ? { path: new URL(firm).pathname, headers: firmHeadersFor(firm) } : undefined,
  )
  const into = join(stage, new URL(page).pathname)
  // Two builds that hold one path were refused above. cpSync is not asked to
  // refuse one as well: since Node 26 errorOnExist refuses a directory that is
  // there too, and the second build goes into the first one's.
  for (const { directory, at } of placed) cpSync(directory, join(into, at), { recursive: true })
  writeFileSync(join(stage, '_headers'), headers)
}

/**
 * A command's output, without its last newline; a command that fails stops
 * the deploy. Wrangler is told not to send Cloudflare its usage telemetry.
 */
function run(command, args, options = {}) {
  const settings = { cwd: repo, encoding: 'utf8', env: { ...process.env, WRANGLER_SEND_METRICS: 'false' }, ...options }
  // npx is a .cmd on Windows, which Node starts only through a shell: one
  // command line, as the install gate's, rather than arguments beside
  // `shell`, which Node would concatenate unescaped all the same (DEP0190).
  const result =
    command === 'npx' && process.platform === 'win32'
      ? spawnSync(['npx.cmd', ...args.map((arg) => (/[\s"]/.test(arg) ? `"${arg.replaceAll('"', '\\"')}"` : arg))].join(' '), { ...settings, shell: true })
      : spawnSync(command, args, settings)
  if (result.status !== 0) throw new Error(`${command} ${args.join(' ')} exited ${String(result.status)}`)
  return (result.stdout ?? '').trimEnd()
}

function main(args) {
  const unknown = args.filter((arg) => arg !== '--dry-run')
  if (unknown.length > 0) throw new Error(`unknown argument ${unknown.join(' ')}; usage: node scripts/demo.mjs [--dry-run]`)
  const dryRun = args.includes('--dry-run')
  const config = readDemoConfig()
  const problems = configProblems(config)
  if (problems.length > 0) throw new Error(`apps/studio/wrangler.json is not the demo's:\n  ${problems.join('\n  ')}`)
  const changed = run('git', ['status', '--porcelain'])
  if (changed !== '' && !dryRun)
    throw new Error(`the checkout has changes, and the deployment would name a commit that does not hold them; commit them first:\n${changed}`)
  for (const { app: built, writes } of BUILDS) {
    if (!existsSync(join(repo, built, 'dist', writes)))
      throw new Error(`${built}/dist/${writes} is not there: run \`pnpm build\` first, or \`pnpm demo:deploy\`, which does`)
  }
  const commit = run('git', ['rev-parse', 'HEAD'])
  const stage = join(app, STAGE)
  rmSync(stage, { recursive: true, force: true })
  try {
    stageDemo(
      BUILDS.map(({ app: built, at = '' }) => ({ directory: join(repo, built, 'dist'), at })),
      stage,
      demoUrl(config),
    )
    const deploy = [
      '--yes',
      WRANGLER,
      'deploy',
      '--config',
      'apps/studio/wrangler.json',
      '--message',
      `formancy.ai-report@${commit}`,
      ...(dryRun ? ['--dry-run'] : []),
    ]
    run('npx', deploy, { stdio: 'inherit' })
  } finally {
    rmSync(stage, { recursive: true, force: true })
  }
  console.log(
    dryRun
      ? `\nchecked, and nothing uploaded: ${commit}${changed === '' ? '' : ', with uncommitted changes'} would be served at ${demoUrl(config)}`
      : `\n${commit} is served at ${demoUrl(config)}`,
  )
}

if (process.argv[1]?.endsWith('demo.mjs')) {
  try {
    main(process.argv.slice(2))
  } catch (error) {
    console.error(`\nthe demo was not deployed: ${error instanceof Error ? error.message : String(error)}`)
    process.exitCode = 1
  }
}
