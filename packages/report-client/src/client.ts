import { draftTag, isRevision, REFUSALS } from '@formancy/report-server-core'
import type {
  Draft,
  DraftSaved,
  ImageKept,
  ModelCompletion,
  ModelRequest,
  Refusal,
  RefusalCode,
  Route,
  ServerModel,
  ServerRefusal,
  StoredImage,
  TemplateList,
  WhoAmI,
} from '@formancy/report-server-core'
import { ASSET_MEDIA_TYPES, IMAGE_REFUSAL_CODES, isDigest, isIdentifier, REPORT_ERROR_CODES, SVG_REFUSAL_CODES } from '@formancy/report-spec'
import type { AssetMediaType, ReportDefinition, ReportError, ReportErrorCode } from '@formancy/report-spec'

/**
 * Report's client (0049): what a host's page, or its own server, calls to
 * keep a template's draft and the images it declares on report-server, and
 * to ask who the server takes the token's holder to be (0046). It
 * asks the routes `ROUTES` names, by their own keys, so a route renamed
 * there fails to compile here; it sends the token the host answers with
 * before every request, and nothing else of the host's. It reaches the
 * network through the `fetch` it is given, at the `server` it is given, and
 * nowhere else: it follows no redirect.
 *
 * A refusal the API gives is an answer, `ok: false` with its status, never
 * thrown: a stale save, an expired token and a report the format refuses
 * are each a host's to show. What is no answer of the API's -- a gateway's
 * page, a body that is no JSON where JSON is due, an image under no image's
 * media type -- is thrown, naming the route by its pattern and the status,
 * and nothing the request carried; a network error propagates as fetch
 * gave it. What the host gave that no request could carry as it means it
 * -- a token no bearer header carries, a save from what is no draft's
 * version, a digest that does not begin with `sha256:` -- is thrown before
 * anything is sent, by a fixed sentence that quotes none of it.
 *
 * `completeModel` is the one call that throws a refusal (0084): it is the
 * `complete` report-ai's `askThrough` takes, whose run ends unreachable
 * with the words of what it throws, and the refusal's fixed sentence is
 * the one to show; the refusal itself rides beside it as the error's
 * `cause`.
 */

export interface ReportClientOptions {
  /** The server's base URL, e.g. https://reports.example; no trailing slash. */
  readonly server: string
  /** The current token; asked before every request. */
  readonly token: () => string | Promise<string>
  readonly fetch?: typeof globalThis.fetch
}

/** What a route answered: its value, or the refusal the API gave, with the status it came under. */
export type Answered<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly status: number; readonly refusal: ServerRefusal }

/** What a turn of report-ai's run tells the request it waits on: its `AskTurn`, by shape, so the client needs no report-ai. */
export interface ModelTurn {
  /** Called at most once, when the person stops the run while the request waits. */
  onCancel(stop: () => void): void
}

export interface ReportClient {
  /**
   * Who the server takes the token's holder to be: their subject and tenant,
   * the roles the token carries, and the capacities and actions the
   * operator's role policy gives those roles (0046), so a wrong tenant claim
   * or role mapping shows before anything is saved.
   */
  whoami(): Promise<Answered<WhoAmI>>
  /** The tenant's templates, by id, each with its newest draft's revision and title. */
  listTemplates(): Promise<Answered<TemplateList>>
  /** The template's newest draft, with the version, its revision and its digest, a save from it names. */
  readDraft(template: string): Promise<Answered<Draft>>
  /**
   * Saves `report` as the template's next draft: from `null`, a template not
   * yet saved; from a draft's version, the draft it is: the `Draft` a read
   * answered or the `DraftSaved` a save did, passed as it came, or its
   * revision and digest alone. A save from a draft no longer the newest --
   * another revision, or the same one saved again since under another
   * digest -- is refused `draft-changed`, with the revision that stands,
   * and writes nothing.
   */
  saveDraft(template: string, report: ReportDefinition, from: { readonly revision: number; readonly digest: string } | null): Promise<Answered<DraftSaved>>
  /** Keeps an image under `digest`, `sha256:` and the hexadecimal digits of its bytes, as a report names it. */
  keepImage(bytes: Uint8Array, digest: string, mediaType: AssetMediaType): Promise<Answered<ImageKept>>
  /** The image kept under `digest`, written as `keepImage` takes it: its bytes and the media type they were kept as. */
  readImage(digest: string): Promise<Answered<StoredImage>>
  /** Whether the server asks a model, which, and the digest of each briefing it asks under; none is `provider` and `model` both null. */
  model(): Promise<Answered<ServerModel>>
  /**
   * Asks the server's model `request`, `{ kind, user, briefing }`, sent as
   * that object's JSON and nothing else, and abandons it where `turn` is
   * cancelled: the `complete` report-ai's `askThrough` takes. Resolves with
   * the model's text or the provider's decline; a refusal of the API's is
   * thrown, its sentence the message and the `Answered` it was beside it as
   * `cause`. A function of its own, never a method that needs the client:
   * a host passes `reports.completeModel` as it is.
   */
  readonly completeModel: (request: ModelRequest, turn?: ModelTurn) => Promise<ModelCompletion>
}

/** The `:name` parameters of a route's path. */
type ParametersOf<Path extends string> = Path extends `${string}:${infer Name}/${infer Rest}`
  ? Name | ParametersOf<Rest>
  : Path extends `${string}:${infer Name}`
    ? Name
    : never

/** What a request sends beside its method, its path and its token. */
interface Sent {
  readonly headers?: Readonly<Record<string, string>>
  readonly body?: BodyInit
  readonly signal?: AbortSignal
}

const SERVER_RULE =
  'server is the report server’s base URL: https:, or http: on localhost, 127.0.0.1 or [::1], with no credentials, query, fragment or trailing slash, so that a route’s path can follow it.'

/** Plain HTTP is accepted on these hosts only, where a developer's server is: never across a network. The CORS list takes the same three (0046). */
const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]'])

/** Whether a route's path can follow `server` as written and reach it: the whole of the rule SERVER_RULE says. */
function isBaseUrl(server: unknown): server is string {
  if (typeof server !== 'string') return false
  let url: URL
  try {
    url = new URL(server)
  } catch {
    return false
  }
  if (url.username !== '' || url.password !== '' || /[?#]/.test(server) || server.endsWith('/')) return false
  if (url.protocol === 'https:') return true
  return url.protocol === 'http:' && LOOPBACK.has(url.hostname)
}

/**
 * A bearer token as RFC 6750 writes one (b64token): the only characters it
 * lets a bearer credential hold. A token with a newline would make fetch
 * reject with an error that quotes the header, and the token with it; one
 * with a space is no one credential.
 */
const BEARER = /^[A-Za-z0-9\-._~+/]+=*$/

/**
 * Whether `token` is a bearer token as RFC 6750 writes one, the rule the
 * client holds the host's token to before every request: exported, so a
 * host that reads a token once can refuse one at its start by the same
 * rule, rather than learn of it at its first request.
 */
export const isBearerToken = (token: unknown): token is string => typeof token === 'string' && BEARER.test(token)

const TOKEN_RULE = 'The token the host answered is no bearer token: letters, digits and - . _ ~ + /, with = only at its end, and nothing else.'

/**
 * The headers a save from `from` sends: the draft's version as the tag the
 * server answered it with, `draftTag`'s, or thrown, before anything is
 * asked or sent, where `from` is neither null nor a draft's version.
 */
function preconditionOf(from: { readonly revision: number; readonly digest: string } | null): Readonly<Record<string, string>> {
  if (from === null) return { 'if-none-match': '*' }
  // From a JavaScript host `from` may be anything, a bare revision or undefined among it, which `?.` reads as no version.
  if (!isRevision(from?.revision) || !isDigest(from?.digest)) {
    throw new Error(
      'A save is from null, for a template not yet saved, or from the version of the draft it replaces, as a read or a save answered it: its revision, a positive safe integer, and its digest, sha256: and 64 lower-case hexadecimal digits.',
    )
  }
  return { 'if-match': draftTag(from) }
}

/** How a report names an image's bytes; a path carries the digits after it. */
const DIGEST_PREFIX = 'sha256:'

/** The part of `digest` a path carries, or thrown where `digest` does not begin with `sha256:`; the digits after it are the server's to judge. */
function digitsOf(digest: string): string {
  if (!digest.startsWith(DIGEST_PREFIX))
    throw new Error(`A digest is given as a report names an image by one: ${DIGEST_PREFIX} and the hexadecimal digits of its bytes.`)
  return digest.slice(DIGEST_PREFIX.length)
}

/** Each member of `ServerRefusal` that carries a field beside its code and its sentence, read from the type itself. */
type FieldedRefusal = ServerRefusal extends infer R
  ? R extends ServerRefusal
    ? [Exclude<keyof R, keyof Refusal>] extends [never]
      ? never
      : R
    : never
  : never

/** The codes that carry a field, and the field each carries, as `ServerRefusal` types them. */
type FieldedCode = FieldedRefusal['code']
type FieldOf<C extends FieldedCode> = Exclude<keyof Extract<FieldedRefusal, { readonly code: C }>, keyof Refusal>

/** What the validator's errors are coded by. */
const ERROR_CODES: ReadonlySet<string> = new Set(REPORT_ERROR_CODES)

/**
 * Why the server keeps no image, as report-server-core's `keepImage` says
 * it: report-spec's codes for a raster's header and an SVG, and
 * `not-an-image` for bytes no sniffer reads, which the server writes as
 * itself and `client.test.ts` holds the server to.
 */
const IMAGE_REASONS: ReadonlySet<string> = new Set(['not-an-image', ...IMAGE_REFUSAL_CODES, ...SVG_REFUSAL_CODES])

/**
 * An error of the validator's as the server lists it: its code one of
 * `REPORT_ERROR_CODES`, its path and its sentence strings, and its
 * component's id where it is one; rebuilt of those alone, or undefined.
 */
function errorOf(entry: unknown): ReportError | undefined {
  if (typeof entry !== 'object' || entry === null) return undefined
  const { code, path, message, componentId } = entry as Readonly<Record<string, unknown>>
  if (typeof code !== 'string' || !ERROR_CODES.has(code) || typeof path !== 'string' || typeof message !== 'string') return undefined
  return { code: code as ReportErrorCode, path, message, ...(isIdentifier(componentId) ? { componentId } : {}) }
}

/**
 * The field each of the four refusals that carry one holds, as
 * `ServerRefusal` types it, read as what the server writes there -- the
 * validator's errors, a revision or none, assets by their ids, an image's
 * reason by its code -- or undefined, so that nothing a gateway put under
 * one of these codes rides in the field; every other code carries none
 * (#116's re-review, N12).
 */
const FIELDS = {
  'report-invalid': [
    'errors',
    (errors) => {
      const read = Array.isArray(errors) ? errors.map(errorOf) : undefined
      return read?.every((error) => error !== undefined) === true ? read : undefined
    },
  ],
  'draft-changed': ['revision', (revision) => (revision === null || isRevision(revision) ? revision : undefined)],
  'asset-not-kept': ['assets', (assets) => (Array.isArray(assets) && assets.every(isIdentifier) ? [...assets] : undefined)],
  'image-refused': ['reason', (reason) => (typeof reason === 'string' && IMAGE_REASONS.has(reason) ? reason : undefined)],
  // Every code `ServerRefusal` gives a field, each by that field's name: a code a release gives one and not read here does not compile, where its field would be dropped.
} satisfies { readonly [C in FieldedCode]: readonly [FieldOf<C>, (field: unknown) => unknown] }

/** The JSON object `text` holds, or undefined where it holds none. */
function objectIn(text: string): Readonly<Record<string, unknown>> | undefined {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    return undefined
  }
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined
}

/**
 * `body` as a refusal the API gives -- a code `REFUSALS` holds as its own,
 * an inherited name such as `toString` being none, a sentence, and the
 * field one of the four carries -- rebuilt from its code: the fixed
 * sentence `REFUSALS` holds for it, and that one field as `FIELDS` reads
 * it, never the body's own sentence or any other key it held, which a
 * gateway in front of the server may have filled with what the request
 * carried. Undefined for anything else.
 */
function refusalIn(body: Readonly<Record<string, unknown>> | undefined): ServerRefusal | undefined {
  const code = body?.['code']
  if (body === undefined || typeof code !== 'string' || !Object.hasOwn(REFUSALS, code) || typeof body['message'] !== 'string') return undefined
  const fixed = REFUSALS[code as RefusalCode]
  if (!Object.hasOwn(FIELDS, code)) return { ...fixed } as ServerRefusal
  const [name, read] = FIELDS[code as keyof typeof FIELDS]
  const field = read(body[name])
  return field === undefined ? undefined : ({ ...fixed, [name]: field } as ServerRefusal)
}

/** An answer that is no answer of the API's: named by the route's pattern and the status, never by a path that holds an id or a digest. */
const unanswered = (route: Route, status: number, how: string) =>
  new Error(`${route} was answered ${String(status)} ${how}, which is no answer of report-server’s API.`)

/** A refusal the API gave, answered; anything else not 2xx, thrown. */
function refused(route: Route, response: Response, body: Readonly<Record<string, unknown>> | undefined): Answered<never> {
  const refusal = refusalIn(body)
  if (refusal === undefined) throw unanswered(route, response.status, 'with no refusal of its own')
  return { ok: false, status: response.status, refusal }
}

/** A route whose answer is JSON: a 2xx's object is its value. */
async function json<T>(route: Route, response: Response): Promise<Answered<T>> {
  const body = objectIn(await response.text())
  if (!response.ok) return refused(route, response, body)
  if (body === undefined) throw unanswered(route, response.status, 'with a body that is no JSON object')
  return { ok: true, value: body as T }
}

/** The model's answer: a 2xx's text or decline, each a string, or thrown as no answer of the API's. */
async function completion(route: Route, response: Response): Promise<Answered<ModelCompletion>> {
  const answered = await json<Record<string, unknown>>(route, response)
  if (!answered.ok) return answered
  const { text, declined } = answered.value
  if (typeof text === 'string') return { ok: true, value: { text } }
  if (typeof declined === 'string') return { ok: true, value: { declined } }
  throw unanswered(route, response.status, 'with neither a text nor a decline')
}

const isImageMediaType = (type: string): type is AssetMediaType => (ASSET_MEDIA_TYPES as readonly string[]).includes(type)

/** An image's route: a 2xx's bytes are the image, under the media type its `Content-Type` names. */
async function image(route: Route, response: Response): Promise<Answered<StoredImage>> {
  if (!response.ok) return refused(route, response, objectIn(await response.text()))
  const bytes = new Uint8Array(await response.arrayBuffer())
  // The type's essence, without its parameters, as the server's keep compares one.
  const mediaType = (response.headers.get('content-type') ?? '')
    .replace(/;[^]*$/, '')
    .trim()
    .toLowerCase()
  if (!isImageMediaType(mediaType)) throw unanswered(route, response.status, 'under a media type no image asset is')
  return { ok: true, value: { mediaType, bytes } }
}

/**
 * A client of the report server at `options.server`, which a host makes
 * once and calls for each request. A `server` it could not put a route's
 * path after is refused here, naming the rule and never the URL.
 */
export function createReportClient(options: ReportClientOptions): ReportClient {
  const { server, token } = options
  if (!isBaseUrl(server)) throw new Error(SERVER_RULE)
  // Called as a function, never as a method of `options`: a browser's own
  // fetch throws when called on anything but the window.
  const fetching = options.fetch ?? ((input: RequestInfo | URL, init?: RequestInit) => globalThis.fetch(input, init))

  /** Asks `route`, each of its parameters one segment of the path, with the host's current token, and reads what it answered with `read`. */
  async function ask<R extends Route, T>(
    route: R,
    parameters: Record<ParametersOf<R>, string>,
    read: (route: Route, response: Response) => Promise<Answered<T>>,
    sent: Sent = {},
  ): Promise<Answered<T>> {
    const [method, pattern] = route.split(' ') as [string, string]
    // ParametersOf makes every `:name` of the route a key of `parameters`.
    const path = pattern.replace(/:([a-z]+)/g, (_, name: string) => encodeURIComponent((parameters as Record<string, string>)[name] as string))
    const bearer: unknown = await token()
    if (!isBearerToken(bearer)) throw new Error(TOKEN_RULE)
    const response = await fetching(`${server}${path}`, { method, redirect: 'error', ...sent, headers: { authorization: `Bearer ${bearer}`, ...sent.headers } })
    return read(route, response)
  }

  return {
    whoami: async () => ask('GET /v1/whoami', {}, json<WhoAmI>),
    listTemplates: async () => ask('GET /v1/templates', {}, json<TemplateList>),
    readDraft: async (template) => ask('GET /v1/templates/:template/draft', { template }, json<Draft>),
    saveDraft: async (template, report, from) =>
      ask('PUT /v1/templates/:template/draft', { template }, json<DraftSaved>, {
        headers: { 'content-type': 'application/json', ...preconditionOf(from) },
        body: JSON.stringify(report),
      }),
    // A copy of the bytes is sent: fetch takes a view of an ArrayBuffer alone, and `bytes` may be a view of a shared one.
    keepImage: async (bytes, digest, mediaType) =>
      ask('PUT /v1/assets/:digest', { digest: digitsOf(digest) }, json<ImageKept>, { headers: { 'content-type': mediaType }, body: new Uint8Array(bytes) }),
    readImage: async (digest) => ask('GET /v1/assets/:digest', { digest: digitsOf(digest) }, image),
    model: async () => ask('GET /v1/model', {}, json<ServerModel>),
    completeModel: async (request, turn) => {
      const stopped = new AbortController()
      turn?.onCancel(() => {
        stopped.abort()
      })
      // The three members, in this order and nothing else: the body
      // report-ai's requestBytes measures, and the server's limit is set in.
      const body = JSON.stringify({ kind: request.kind, user: request.user, briefing: request.briefing })
      const answered = await ask('POST /v1/model/complete', {}, completion, {
        headers: { 'content-type': 'application/json' },
        body,
        signal: stopped.signal,
      })
      // Thrown, not answered: askThrough's run ends unreachable in these words, which quote nothing.
      if (!answered.ok) throw new Error(answered.refusal.message, { cause: answered })
      return answered.value
    },
  }
}
