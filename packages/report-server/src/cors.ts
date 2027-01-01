/**
 * Across origins, by formancy.ai-data 0060's rule: the API answers a page on
 * another origin when the operator lists that origin exactly, and nothing
 * else does. Report has one API and no administrator's plane apart from it,
 * so every route `ROUTES` names is offered to a listed origin, and `/health`
 * to none.
 *
 * - `FORMANCY_REPORT_CORS_ORIGINS`, read by the composition root and parsed
 *   here, and `origins`, which createReportServer holds to the same rule.
 * - `crossOrigin`, which createReportServer calls on every server: with a
 *   list, an `OPTIONS` route at each API path granting a preflight for the
 *   methods that path answers and the headers the routes read,
 *   `CROSS_ORIGIN_REQUEST_HEADERS`, and the listed origin carried back on
 *   every answer of the API, refusals included, with the `ETag` a save
 *   names exposed to it (`CROSS_ORIGIN_RESPONSE_HEADERS`, 0049); with or
 *   without one, a token-bearing request that names an Origin refused
 *   before its token or its body is read, unless that is the server's own
 *   (0150) or is listed.
 *
 * Never a wildcard, a pattern, `null` or credentials.
 */
import { CROSS_ORIGIN_REQUEST_HEADERS, CROSS_ORIGIN_RESPONSE_HEADERS, REFUSALS, ROUTES } from '@formancy/report-server-core'
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify'
import { PREFLIGHT_RATE_FACTOR } from './rate-limit.js'
import type { RateLimit } from './rate-limit.js'
import { carriesBody, closingUnread } from './unread.js'

/**
 * How long a browser may keep a granted preflight, in seconds: 600, the
 * longest every engine honours as written, WebKit's cap, which Formancy
 * Data read in each engine's source on 2026-10-13 (formancy.ai-data 0060).
 * Derived, not measured here; it is also the longest a browser that cached
 * a grant keeps sending without asking after its origin leaves the list,
 * which the refusal below closes for every browser that sends Origin.
 */
export const PREFLIGHT_MAX_AGE_SECONDS = 600

const SETTING = 'FORMANCY_REPORT_CORS_ORIGINS'

/** Plain HTTP is accepted on these hosts only, where a developer's page is: never across a network. */
const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]'])

/** One label of a host name as a browser's URL parser leaves it. Anchored, one class, so linear. */
const LABEL = /^[a-z0-9_-]+$/

/**
 * Why `entry` is not an origin this server lists, as the end of a sentence
 * that never repeats it, or `undefined`: accepted only when the URL parser
 * gives it back unchanged as its origin, over `https:`, or `http:` on
 * loopback, with a host that is a DNS name or an IP address.
 */
function originProblem(entry: unknown): string | undefined {
  if (typeof entry !== 'string') return 'is not a string'
  if (entry === '*' || entry === 'null') return 'is a wildcard or the opaque origin, which is never listed: each origin is named exactly'
  let url: URL
  try {
    url = new URL(entry)
  } catch {
    return 'is not an origin: a scheme, a host and, where it is not the default, a port'
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return 'is not an https: origin'
  if (url.origin !== entry)
    return 'is not written as a browser sends Origin: lower case, a punycode name, no path or trailing slash, no default port and no user information'
  const host = url.hostname
  if (!(host.startsWith('[') || host.split('.').every((label) => LABEL.test(label)))) return 'names a pattern or a host that is no DNS name or IP address'
  if (url.protocol === 'http:' && !LOOPBACK.has(host))
    return 'is plain HTTP on a host other than localhost, 127.0.0.1 or [::1]: anything else is listed as https:'
  return undefined
}

export type CorsOriginsSetting = { ok: true; origins: string[] } | { ok: false; problem: string }

/**
 * `FORMANCY_REPORT_CORS_ORIGINS` as written: origins separated by commas,
 * space around each ignored, each kept once. Unset, empty or nothing but
 * commas and space is no origin. Any entry that is not an origin refuses
 * the whole setting, named by its place and never quoted.
 */
export function corsOriginsSetting(text: string | undefined): CorsOriginsSetting {
  const entries = (text ?? '')
    .split(',')
    .map((entry) => entry.trim())
    .filter((entry) => entry !== '')
  for (const [index, entry] of entries.entries()) {
    const problem = originProblem(entry)
    if (problem !== undefined) return { ok: false, problem: `${SETTING}: entry ${String(index + 1)} ${problem}.` }
  }
  return { ok: true, origins: [...new Set(entries)] }
}

/** What is wrong with `origins` as an embedder passed it, by place, or `undefined`: the setting's rule, without trimming. */
export function originsProblem(origins: unknown): string | undefined {
  if (!Array.isArray(origins)) return 'origins is not a list of origins.'
  for (const [index, entry] of origins.entries()) {
    const problem = originProblem(entry)
    if (problem !== undefined) return `origins[${String(index)}] ${problem}.`
  }
  return undefined
}

/**
 * `existing` Vary with `name` added once, by its token case-insensitively;
 * `*` stays `*`. No API route sets Vary of its own today; one that does --
 * Accept-Encoding, once a route compresses -- keeps it.
 */
export function varyWith(existing: number | string | string[] | undefined, name: string): string {
  const tokens = [existing ?? []]
    .flat()
    .flatMap((value) => String(value).split(','))
    .map((token) => token.trim())
    .filter((token) => token !== '')
  if (tokens.includes('*')) return '*'
  return tokens.some((token) => token.toLowerCase() === name.toLowerCase()) ? tokens.join(', ') : [...tokens, name].join(', ')
}

/**
 * The origin as a log line may name it: only one the URL parser gives back
 * unchanged, no longer than an origin can be, so nothing a caller pasted
 * into a URL rides into the log with it.
 */
function loggable(origin: unknown): { origin?: string } {
  if (typeof origin !== 'string' || origin.length > 267) return {}
  try {
    return new URL(origin).origin === origin ? { origin } : {}
  } catch {
    return {}
  }
}

/** `METHOD url` as ROUTES keys it. */
const routeKey = (request: FastifyRequest) => `${request.method} ${request.routeOptions.url ?? ''}`

const OFFERED = new Set<string>(Object.keys(ROUTES))

/** The methods ROUTES answers at each path. */
const METHODS = new Map<string, Set<string>>()
for (const key of OFFERED) {
  const [method = '', path = ''] = key.split(' ')
  METHODS.set(path, (METHODS.get(path) ?? new Set()).add(method))
}

const VARY_PREFLIGHT = 'Origin, Access-Control-Request-Method, Access-Control-Request-Headers'

/**
 * Whether the page that sent `request` is on the server's own origin, which
 * no list names: a host that serves both at one address (0150). The browser
 * says so in Sec-Fetch-Site, which no page can write, and its word counts
 * whatever a proxy made of Host. One that says nothing is told by Host, and
 * held to the list's own rule: https:, or plain HTTP on loopback.
 */
function fromOwnOrigin(request: FastifyRequest, origin: string): boolean {
  const site = request.headers['sec-fetch-site']
  if (site !== undefined) return site === 'same-origin'
  return originProblem(origin) === undefined && new URL(origin).host === request.headers.host?.toLowerCase()
}

/**
 * Called by createReportServer on every server, before any route, so its
 * hooks cover every route registered after it.
 */
export function crossOrigin(app: FastifyInstance, options: { origins: readonly string[]; rateLimit: RateLimit }): void {
  const listed = new Set(options.origins)

  // A browser that cached a grant keeps sending without asking for up to
  // Max-Age; after its origin left the list its requests would run and only
  // their answers go unread. So a token-bearing request that names another
  // origin than the server's own is refused here unless it is listed:
  // after the limiter's onRequest, so it is counted, and before the API's
  // own preParsing hook, which reads the token, and before the body is
  // parsed, so no token or body is read and no work is done; a body it
  // carried closes its connection, unread. The API's own hooks still write
  // its one event. With no route, the 404 is left as it is.
  app.addHook('preParsing', async (request, reply) => {
    if (request.routeOptions.url === undefined || request.headers.authorization === undefined) return undefined
    const origin = request.headers.origin
    // Held whether or not the browser sent Sec-Fetch-Site: a client that
    // omits the fetch metadata is no reason to skip the check (0149). A
    // request with no Origin is a non-browser's, or a browser's read of its
    // own origin, and is left to the token.
    if (typeof origin !== 'string' || fromOwnOrigin(request, origin)) return undefined
    const fromListed = listed.has(origin)
    if (fromListed && OFFERED.has(routeKey(request))) return undefined
    request.log.info({ reason: fromListed ? 'route not offered across origins' : 'origin not listed', ...loggable(origin) }, 'cross-origin request refused')
    return closingUnread(request, reply).code(403).send(REFUSALS['cross-origin-refused'])
  })

  if (listed.size === 0) return

  // Every answer of the API, refusals included, so a page on a listed
  // origin reads the server's sentence, and the ETag, the version its next
  // save names; Vary on all of them, since the same route answers another
  // origin without the grant.
  app.addHook('onSend', async (request, reply, payload) => {
    if (!OFFERED.has(routeKey(request))) return payload
    reply.header('vary', varyWith(reply.getHeader('vary'), 'Origin'))
    const origin = request.headers.origin
    if (typeof origin === 'string' && listed.has(origin))
      reply.header('access-control-allow-origin', origin).header('access-control-expose-headers', CROSS_ORIGIN_RESPONSE_HEADERS.join(', '))
    return payload
  })

  // One OPTIONS route per API path: a preflight reads no token and does no
  // work, so it is no audit event. It is counted, so a flood of OPTIONS is
  // bounded (0149), and apart from what it asks for, at a limit of its own
  // (0150). The reason a preflight is refused is the log's, not the answer's.
  // A preflight carries no body; one that does is no browser's, and is
  // refused before it is read, its connection closed.
  const bodiless = async (request: FastifyRequest, reply: FastifyReply) => {
    if (!carriesBody(request)) return undefined
    request.log.info({ reason: 'a preflight carries no body' }, 'preflight refused')
    return closingUnread(request, reply).code(400).send(REFUSALS['bad-request'])
  }
  const { max, timeWindowMs } = options.rateLimit
  const preflights = { max: max * PREFLIGHT_RATE_FACTOR, timeWindow: timeWindowMs }
  for (const [path, methods] of METHODS) {
    app.options(path, { config: { rateLimit: preflights }, onRequest: bodiless }, async (request, reply) => {
      const origin = request.headers.origin
      const method = request.headers['access-control-request-method']
      const asked = String(request.headers['access-control-request-headers'] ?? '')
        .split(',')
        .map((name) => name.trim().toLowerCase())
        .filter((name) => name !== '')
      const reason =
        typeof origin !== 'string' || typeof method !== 'string'
          ? 'not a preflight'
          : !listed.has(origin)
            ? 'origin not listed'
            : !methods.has(method)
              ? 'method not offered on this route'
              : !asked.every((name) => (CROSS_ORIGIN_REQUEST_HEADERS as readonly string[]).includes(name))
                ? 'header not allowed'
                : undefined
      if (reason !== undefined) {
        request.log.info({ reason, ...loggable(origin) }, 'preflight refused')
        return reply.code(403).header('vary', VARY_PREFLIGHT).send(REFUSALS['cross-origin-refused'])
      }
      return reply
        .code(204)
        .headers({
          'access-control-allow-origin': String(origin),
          'access-control-allow-methods': String(method),
          'access-control-allow-headers': CROSS_ORIGIN_REQUEST_HEADERS.join(', '),
          'access-control-max-age': String(PREFLIGHT_MAX_AGE_SECONDS),
          vary: VARY_PREFLIGHT,
        })
        .send()
    })
  }
}
