import { createHmac } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { createServer } from 'node:http'
import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { askThrough, briefingDigest, declinedAnswer, modelBriefing, REQUEST_KINDS, requestBytes } from '@formancy/report-ai'
import type { ModelPrompt } from '@formancy/report-ai'
import { createReportServer, createReportVerifier, openFileTemplateStore } from '@formancy/report-server'
import type { ReportServerModel } from '@formancy/report-server'
import { REFUSALS } from '@formancy/report-server-core'
import type { Completer, Completion, ModelRequest } from '@formancy/report-server-core'
import { assetDigest, emptyReport } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { createReportClient, isBearerToken } from './client.js'
import type { Answered, ReportClientOptions } from './client.js'

/**
 * The client against report-server itself (0049): a server made in this
 * process over the file store, on a directory made for each case, listening
 * on a socket and asked through Node's own fetch with tokens this suite
 * signs as a host -- so what the client sends is what the routes read, and
 * what it answers is what they sent, never a stub's idea of either. A stub
 * fetch stands in only where no server of this release answers as a case
 * needs: a gateway's 502, a body that is no JSON, a refusal the API never
 * gives.
 */
const HOST = { secret: 'the-client-suites-own-secret-of-at-least-32-bytes', issuer: 'https://login.example', audience: 'formancy-report' } as const
const SUBJECT = 'author-only-this-suite-names'

const base64url = (text: string) => Buffer.from(text).toString('base64url')
/** An HS256 token as the host signs one, with node:crypto alone: an author of acme for five minutes, unless `claims` say otherwise. */
function signed(claims: Record<string, unknown> = {}): string {
  const now = Math.floor(Date.now() / 1000)
  const body = `${base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))}.${base64url(JSON.stringify({ iss: HOST.issuer, aud: HOST.audience, sub: SUBJECT, tid: 'acme', roles: ['report-authors'], iat: now, exp: now + 300, ...claims }))}`
  return `${body}.${createHmac('sha256', HOST.secret).update(body).digest('base64url')}`
}

const report = (id = 'invoice', title = 'Invoice'): ReportDefinition => emptyReport(id, title, 'en')
/** A 1 by 1 PNG, which report-spec's sniffer and header reader take for one; its bytes are not text. */
const PNG = new Uint8Array(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64'))

/** The value of an answer the case expects to be one; a refusal fails the case, naming it. */
function valueOf<T>(answered: Answered<T>): T {
  if (!answered.ok) throw new Error(`refused ${String(answered.status)} ${answered.refusal.code}`)
  return answered.value
}

/** Listens on a port of its own on 127.0.0.1, and answers its base URL. */
async function listening(server: Server): Promise<string> {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  return `http://127.0.0.1:${String((server.address() as AddressInfo).port)}`
}

describe('against report-server', () => {
  let directory: string
  let server: Awaited<ReturnType<typeof createReportServer>>
  let at: string
  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'formancy-report-client-'))
    const opened = await openFileTemplateStore(directory)
    if (!opened.ok) throw new Error(opened.problem)
    const verifyIdentity = await createReportVerifier({
      key: { kind: 'secret', secret: HOST.secret },
      issuer: HOST.issuer,
      audience: HOST.audience,
      tenantClaim: 'tid',
    })
    server = await createReportServer({
      verifyIdentity,
      roles: { author: ['report-authors'], publisher: ['report-publishers'], admin: ['report-admins'] },
      store: opened.store,
    })
    await server.listen({ host: '127.0.0.1', port: 0 })
    at = `http://127.0.0.1:${String((server.server.address() as AddressInfo).port)}`
  })
  // The server is closed before its directory is removed: removed first, a
  // server still answering would write into a directory that is going.
  afterEach(async () => {
    await server.close()
    await rm(directory, { recursive: true, force: true })
  })

  /** A client of this case's server, with the host's token, asked for as a promise, unless `options` say otherwise. */
  const client = (options: Partial<ReportClientOptions> = {}) => createReportClient({ server: at, token: async () => signed(), ...options })

  // A host's Save is a create the first time and a replace from the
  // version it opened after. A client that sent no precondition would be
  // refused every save, and one that sent the wrong one would overwrite
  // another author's work or never save twice. The version the next save
  // names is the one the read or the last save answered, in its body: a
  // host passes the `Draft` or the `DraftSaved` as it came, and the two
  // name one draft by one digest.
  test('creates a draft, reads it back, and replaces it from the draft it read, then from the save it was answered', async () => {
    const reports = client()
    expect(await reports.listTemplates()).toEqual({ ok: true, value: { templates: [] } })
    const created = valueOf(await reports.saveDraft('invoice', report(), null))
    expect(created).toEqual({ template: 'invoice', revision: 1, digest: expect.stringMatching(/^sha256:[0-9a-f]{64}$/) as unknown })
    const opened = valueOf(await reports.readDraft('invoice'))
    expect(opened).toEqual({ format: 2, template: 'invoice', revision: 1, digest: created.digest, savedBy: SUBJECT, report: report() })
    const changed = valueOf(await reports.saveDraft('invoice', report('invoice', 'Changed'), opened))
    expect(changed).toMatchObject({ template: 'invoice', revision: 2 })
    expect(changed.digest).not.toBe(created.digest)
    expect(valueOf(await reports.saveDraft('invoice', report('invoice', 'Again'), changed))).toMatchObject({ template: 'invoice', revision: 3 })
    expect(valueOf(await reports.readDraft('invoice')).report).toEqual(report('invoice', 'Again'))
    expect(await reports.listTemplates()).toEqual({ ok: true, value: { templates: [{ template: 'invoice', revision: 3, title: 'Again' }] } })
  })

  // Two authors open revision 1 and both save. The second must hear that
  // someone saved since, with the revision that stands, so that its host
  // can offer the newest; a client that threw, or answered without the
  // revision, would leave the host nothing to offer. A create of a
  // template that exists is the same refusal.
  test('answers a save from a draft no longer the newest draft-changed, with the revision that stands, and writes nothing', async () => {
    const reports = client()
    const first = valueOf(await reports.saveDraft('invoice', report(), null))
    valueOf(await reports.saveDraft('invoice', report('invoice', 'Theirs'), first))
    const changed = { ok: false, status: 412, refusal: { ...REFUSALS['draft-changed'], revision: 2 } }
    expect(await reports.saveDraft('invoice', report('invoice', 'Mine'), first)).toEqual(changed)
    expect(await reports.saveDraft('invoice', report('invoice', 'Mine'), null)).toEqual(changed)
    expect(valueOf(await reports.readDraft('invoice')).report).toEqual(report('invoice', 'Theirs'))
  })

  // A builder keeps the image a person adds before the draft that declares
  // it can save, and reads it back by the digest the report names it by.
  // Read as text, or sent as anything but its own media type, the bytes
  // would come back other than they went, or never be kept. An image not
  // kept yet is the API's refusal, which a host opening a draft answers
  // for that image alone, and never a throw that fails the whole draft.
  test('keeps an image and reads back its bytes and media type by the digest a report names it by', async () => {
    const reports = client()
    const declaring = { ...report(), assets: [{ id: 'logo', mediaType: 'image/png' as const, digest: assetDigest(PNG) }] }
    expect(await reports.readImage(assetDigest(PNG))).toEqual({ ok: false, status: 404, refusal: REFUSALS['no-asset'] })
    expect(await reports.saveDraft('invoice', declaring, null)).toEqual({
      ok: false,
      status: 422,
      refusal: { ...REFUSALS['asset-not-kept'], assets: ['logo'] },
    })
    expect(await reports.keepImage(PNG, assetDigest(PNG), 'image/png')).toEqual({ ok: true, value: { digest: assetDigest(PNG) } })
    expect(await reports.readImage(assetDigest(PNG))).toEqual({ ok: true, value: { mediaType: 'image/png', bytes: PNG } })
    expect(valueOf(await reports.saveDraft('invoice', declaring, null))).toMatchObject({ template: 'invoice', revision: 1 })
  })

  // Before a host or an agent saves anything, it asks who the server takes
  // the token's holder to be: a wrong tenant claim, issuer or role mapping
  // shows there, before a save is refused for it (0046). A client without
  // the route would leave a host asking it by hand, outside the token and
  // the redirect rule every other request keeps; and a holder whose roles
  // give no capacity is answered, as the server answers them, never
  // refused.
  test('asks who the token’s holder is, with the tenant, the roles, and the capacities and actions their roles give', async () => {
    expect(await client().whoami()).toEqual({
      ok: true,
      value: {
        subject: SUBJECT,
        tenant: 'acme',
        roles: ['report-authors'],
        capacities: ['author'],
        actions: ['template.list', 'draft.read', 'draft.save', 'asset.keep', 'asset.read', 'version.read', 'version.restore', 'model.read', 'model.ask'],
      },
    })
    expect(await client({ token: () => signed({ roles: ['readers'] }) }).whoami()).toEqual({
      ok: true,
      value: { subject: SUBJECT, tenant: 'acme', roles: ['readers'], capacities: [], actions: [] },
    })
    expect(await client({ token: () => signed({ exp: Math.floor(Date.now() / 1000) - 60 }) }).whoami()).toEqual({
      ok: false,
      status: 401,
      refusal: REFUSALS.unauthenticated,
    })
  })

  // The reason the server gives an image it does not keep is one the client
  // takes, so a host is answered the refusal and is not thrown at: held to
  // report-spec's codes and the server's own 'not-an-image', a reason the
  // server writes that the client did not know would be thrown (N12).
  test('answers an image the server does not keep image-refused, with the reason it gives', async () => {
    const text = new TextEncoder().encode('no image at all')
    expect(await client().keepImage(text, assetDigest(text), 'image/png')).toEqual({
      ok: false,
      status: 422,
      refusal: { ...REFUSALS['image-refused'], reason: 'not-an-image' },
    })
  })

  // A token expires while a person edits. The host's next token must be
  // the one the next request carries: a client that asked once would send
  // the expired one for good, and every save after it would be refused.
  test('answers an expired token unauthenticated, and asks the host for the token again before the next request', async () => {
    let asked = 0
    let current = signed({ exp: Math.floor(Date.now() / 1000) - 60 })
    const reports = client({ token: () => ((asked += 1), current) })
    expect(await reports.listTemplates()).toEqual({ ok: false, status: 401, refusal: REFUSALS.unauthenticated })
    current = signed()
    expect(await reports.listTemplates()).toEqual({ ok: true, value: { templates: [] } })
    expect(asked).toBe(2)
  })

  // A template id is one segment of the path, whatever a host passes.
  // Written into the path as it is, `invoice/draft#` would end the path at
  // its `#` and read the invoice's draft; escaped, it is a path the server
  // refuses, and no other template is read.
  test('puts a template id into the path as one segment, never as a path of its own', async () => {
    const reports = client()
    valueOf(await reports.saveDraft('invoice', report(), null))
    expect(await reports.readDraft('invoice/draft#')).toEqual({ ok: false, status: 400, refusal: REFUSALS['path-not-plain'] })
  })

  // Nothing the client sends goes anywhere but the server it was given. A
  // redirect followed would carry the request -- a template, an image --
  // to wherever a proxy or a server that was not Report's pointed it.
  // Refused as fetch refuses it, with a network error, and nothing reaches
  // the other address.
  test('follows no redirect, and nothing reaches the address a redirect names', async () => {
    const reached: string[] = []
    const elsewhere = createServer((request, response) => void (reached.push(request.url ?? ''), response.end('{"templates":[]}')))
    const there = await listening(elsewhere)
    const redirecting = createServer((request, response) => void response.writeHead(307, { location: `${there}${request.url ?? ''}` }).end())
    try {
      const reports = createReportClient({ server: await listening(redirecting), token: () => signed() })
      await expect(reports.listTemplates()).rejects.toThrow(TypeError)
      await expect(reports.saveDraft('invoice', report(), null)).rejects.toThrow(TypeError)
      expect(reached).toEqual([])
    } finally {
      await Promise.all([elsewhere, redirecting].map((each) => new Promise((resolve) => each.close(resolve))))
    }
  })
})

describe('the model, against report-server', () => {
  let directory: string
  const servers: Awaited<ReturnType<typeof createReportServer>>[] = []
  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'formancy-report-client-model-'))
  })
  afterEach(async () => {
    for (const server of servers.splice(0)) await server.close()
    await rm(directory, { recursive: true, force: true })
  })

  /** A server of this case's, given `model` or none, listening, and a client of it with an author's token. */
  async function served(model?: ReportServerModel) {
    const opened = await openFileTemplateStore(directory)
    if (!opened.ok) throw new Error(opened.problem)
    const verifyIdentity = await createReportVerifier({
      key: { kind: 'secret', secret: HOST.secret },
      issuer: HOST.issuer,
      audience: HOST.audience,
      tenantClaim: 'tid',
    })
    const server = await createReportServer({
      verifyIdentity,
      roles: { author: ['report-authors'], publisher: ['report-publishers'], admin: ['report-admins'] },
      store: opened.store,
      ...(model === undefined ? {} : { model }),
    })
    servers.push(server)
    await server.listen({ host: '127.0.0.1', port: 0 })
    return createReportClient({ server: `http://127.0.0.1:${String((server.server.address() as AddressInfo).port)}`, token: () => signed() })
  }
  const model = (complete: Completer['complete']): ReportServerModel => ({ provider: 'anthropic', model: 'a-model', completer: { complete } })

  /** A translation request as a page of this release sends it. */
  const TRANSLATION_USER = JSON.stringify({ from: 'de-CH', into: 'fr-CH', words: [], expressions: [], translated: [] })
  /** A prompt as report-ai's run builds one for a translation. */
  const prompt = (user = TRANSLATION_USER): ModelPrompt<'translation'> => ({
    kind: 'translation',
    system: modelBriefing('translation'),
    user,
    attempt: 1,
    limit: 3,
  })
  const idle = { onCancel: () => undefined }

  // A builder's host reads this before it draws anything that asks a
  // model: which model, or none, which is an answer, and the digest of
  // each briefing the server asks under, report-ai's.
  test('says whether the server has a model, which, and the digest of each briefing it asks under', async () => {
    const briefings = Object.fromEntries(REQUEST_KINDS.map((kind) => [kind, briefingDigest(kind)]))
    expect(await (await served()).model()).toEqual({ ok: true, value: { provider: null, model: null, briefings } })
    expect(await (await served(model(async () => ({ ok: true, text: '{}' })))).model()).toEqual({
      ok: true,
      value: { provider: 'anthropic', model: 'a-model', briefings },
    })
  })

  // The host's AskModel is report-ai's askThrough over this client's
  // completeModel (0084): what the server's model answers is the run's
  // answer, a provider's refusal a decline the run ends on, and a
  // refusal of the server's the error the run ends unreachable with, in
  // the server's own sentence, which quotes nothing.
  test('is asked through report-ai’s askThrough as a host asks it: a text, a decline, and a refusal in the server’s sentence', async () => {
    const answered = await served(model(async (asked) => ({ ok: true, text: asked.system === modelBriefing('translation') ? asked.user : 'another briefing' })))
    expect(await askThrough(answered.completeModel)(prompt(), idle)).toBe(TRANSLATION_USER)
    const declining = await served(model(async () => ({ ok: false, failure: 'refused', reason: 'The provider declined.' })))
    expect(await askThrough(declining.completeModel)(prompt(), idle)).toBe(declinedAnswer('The provider declined.'))
    await expect(askThrough((await served()).completeModel)(prompt(), idle)).rejects.toThrow(REFUSALS['model-not-configured'].message)
  })

  // A page of another release reads the answer against another briefing:
  // the server compares the digest it is sent with its own and refuses it
  // before its model is asked, and the client throws its sentence, the
  // refusal as it came beside it (0085).
  test('throws the server’s refusal of a digest that is not its briefing’s, and nothing is asked', async () => {
    let asked = 0
    const client = await served(
      model(async () => {
        asked += 1
        return { ok: true, text: '{}' }
      }),
    )
    const thrown = await client.completeModel({ kind: 'translation', user: TRANSLATION_USER, briefing: `sha256:${'00'.repeat(32)}` }, idle).then(
      () => undefined,
      (error: unknown) => error,
    )
    expect((thrown as Error).message).toBe(REFUSALS['briefing-differs'].message)
    expect((thrown as Error).cause).toEqual({ ok: false, status: 409, refusal: REFUSALS['briefing-differs'] })
    expect(asked).toBe(0)
  })

  // A person who pressed Stop has walked away: the request is abandoned,
  // and the server, seeing its client go, tells the provider's adapter,
  // so nobody pays for an answer nobody reads.
  test('abandons the request when the turn is cancelled, and the server tells its completer', async () => {
    let cancelled = false
    let started: () => void = () => undefined
    const asking = new Promise<void>((resolve) => (started = resolve))
    const client = await served(
      model(
        (_prompt, cancellation) =>
          new Promise<Completion>((resolve) => {
            cancellation.onCancel(() => {
              cancelled = true
              resolve({ ok: false, failure: 'cancelled' })
            })
            started()
          }),
      ),
    )
    let stop: () => void = () => undefined
    const pending = client.completeModel(
      { kind: 'translation', user: TRANSLATION_USER, briefing: briefingDigest('translation') },
      {
        onCancel: (listener) => {
          stop = listener
        },
      },
    )
    await asking
    stop()
    await expect(pending).rejects.toThrow()
    await expect.poll(() => cancelled, { timeout: 2_000 }).toBe(true)
  })
})

describe('against what is not report-server', () => {
  /** A fetch that answers `response` to every request, and records each URL and init it was given. */
  const answering = (response: () => Response) => {
    const asked: { url: string; init: RequestInit | undefined }[] = []
    const fetch = async (url: string | URL | Request, init?: RequestInit) => (
      asked.push({ url: typeof url === 'string' ? url : url instanceof URL ? url.href : url.url, init }),
      response()
    )
    return { fetch, asked }
  }
  const client = (fetch: ReportClientOptions['fetch']) =>
    createReportClient({ server: 'https://reports.example', token: () => 'a-token', ...(fetch === undefined ? {} : { fetch }) })

  // A gateway in front of the server answers when the server cannot: a
  // 502 page, a body cut off. None is the API's answer, and none may be
  // taken for a value or a refusal. Each throws, naming the status and the
  // route by its pattern -- never the id or the digest the request carried,
  // which an error report would otherwise carry off.
  test('throws on an answer that is not the API’s, naming the status and the route, and nothing the request carried', async () => {
    const template = 'ledger-only-this-test-names'
    const cases: [number, string, RegExp][] = [
      [502, '<html>Bad gateway</html>', /502/],
      [200, '{"templates": [', /200/],
      [200, 'null', /200/],
      [200, '[]', /200/],
      [503, '{"code": "unavailable", "message": "Not this API’s."}', /503/],
      [500, '{"code": "toString", "message": "An inherited name is no refusal."}', /500/],
      [404, '{"code": "not-found"}', /404/],
    ]
    for (const [status, body, named] of cases) {
      const { fetch } = answering(() => new Response(body, { status }))
      const thrown = await client(fetch)
        .readDraft(template)
        .then(
          () => undefined,
          (error: unknown) => error,
        )
      expect(thrown, `${String(status)} ${body}`).toBeInstanceOf(Error)
      expect((thrown as Error).message).toMatch(named)
      expect((thrown as Error).message).toContain('GET /v1/templates/:template/draft')
      expect((thrown as Error).message).not.toContain(template)
    }
  })

  // A gateway in front of the server can answer with a body that takes a
  // refusal's code and quotes what the request carried: the token in its
  // sentence, or in a key of its own. Handed on as it came, the host would
  // show or log the token with the refusal. Rebuilt from its code -- the
  // fixed sentence, and the one field that code carries -- nothing else of
  // the body leaves the client.
  test('answers a refusal by its code’s own sentence and field, and nothing else the body held', async () => {
    const token = 'eyJ-a-token-planted-in-the-client-suite'
    const { fetch } = answering(() =>
      Response.json({ code: 'unauthenticated', message: `invalid token ${token}`, request: { authorization: `Bearer ${token}` } }, { status: 401 }),
    )
    const refused = await client(fetch).listTemplates()
    expect(refused).toEqual({ ok: false, status: 401, refusal: REFUSALS.unauthenticated })
    expect(JSON.stringify(refused)).not.toContain(token)
    const { fetch: stale } = answering(() => Response.json({ code: 'draft-changed', message: token, revision: 2, echo: token }, { status: 412 }))
    const lost = await client(stale).saveDraft('invoice', report(), null)
    expect(lost).toEqual({ ok: false, status: 412, refusal: { ...REFUSALS['draft-changed'], revision: 2 } })
    expect(JSON.stringify(lost)).not.toContain(token)
  })

  // A gateway that answered under one of the four fielded codes could put
  // the token in the field itself. Each field is held to what the server
  // writes there -- an error of report-spec's, its code one of
  // REPORT_ERROR_CODES and nothing beside its code, path, message and
  // component's id; an asset by an id; an image's reason one of
  // report-spec's refusal codes -- and what is none is thrown as no answer
  // of the API, quoting nothing (#116's re-review, N12).
  test('holds each field a refusal carries to what the server writes there, so no token rides in it', async () => {
    const token = 'eyJ-a-token-planted-in-a-field'
    const thrown: readonly Record<string, unknown>[] = [
      { ...REFUSALS['report-invalid'], errors: [{ code: token, path: '', message: 'm' }] },
      { ...REFUSALS['report-invalid'], errors: [{ code: 'not-a-report', path: 7, message: 'm' }] },
      { ...REFUSALS['report-invalid'], errors: [token] },
      { ...REFUSALS['asset-not-kept'], assets: ['logo', token] },
      { ...REFUSALS['image-refused'], reason: token },
    ]
    for (const body of thrown) {
      const { fetch } = answering(() => Response.json(body, { status: 422 }))
      const answer = await client(fetch)
        .saveDraft('invoice', report(), null)
        .then(
          (answered) => answered,
          (error: unknown) => error,
        )
      expect(answer, JSON.stringify(body)).toBeInstanceOf(Error)
      expect((answer as Error).message, JSON.stringify(body)).not.toContain(token)
    }
    // An error held to its four members, the rest of it dropped.
    const error = { code: 'not-a-report', path: '', message: 'This is no report.', componentId: 'intro' }
    const { fetch } = answering(() =>
      Response.json(
        {
          ...REFUSALS['report-invalid'],
          errors: [
            { ...error, echo: token },
            { ...error, componentId: token },
          ],
        },
        { status: 422 },
      ),
    )
    const answered = await client(fetch).saveDraft('invoice', report(), null)
    const { componentId: _componentId, ...withoutComponent } = error
    expect(answered).toEqual({ ok: false, status: 422, refusal: { ...REFUSALS['report-invalid'], errors: [error, withoutComponent] } })
    expect(JSON.stringify(answered)).not.toContain(token)
  })

  // Every code REFUSALS holds comes through the rebuild: answered as its
  // fixed sentence, or, for a code that carries a field and was sent
  // none, thrown -- never as the body sent it. A code a later release adds
  // is read by the same rule; one that carries a field is read by FIELDS,
  // which does not compile without it, and is listed here.
  test('rebuilds every code REFUSALS holds, and quotes nothing else of the body', async () => {
    const token = 'eyJ-a-token-planted-under-every-code'
    const thrown: string[] = []
    for (const code of Object.keys(REFUSALS) as (keyof typeof REFUSALS)[]) {
      const { fetch } = answering(() => Response.json({ code, message: token, echo: token }, { status: 400 }))
      const answer = await client(fetch)
        .listTemplates()
        .then(
          (answered) => answered,
          (error: unknown) => error,
        )
      if (answer instanceof Error) {
        thrown.push(code)
        expect(answer.message, code).not.toContain(token)
      } else expect(answer, code).toEqual({ ok: false, status: 400, refusal: REFUSALS[code] })
    }
    expect(thrown.sort()).toEqual(['asset-not-kept', 'draft-changed', 'image-refused', 'report-invalid'])
  })

  // completeModel throws what the API refused, and its message is the
  // run's reason a builder shows the person (0084): it is the sentence the
  // rebuild gives the code, never the body's, which a gateway may have
  // filled with what the request carried. Every code REFUSALS holds is sent
  // as completeModel's answer, so a code a later release adds is held too:
  // one that carries no field is thrown in its own sentence, the refusal as
  // its cause, and one that carries a field, sent without it, is no answer
  // of the API's, thrown naming the route -- the four FIELDS reads.
  test('throws every refusal REFUSALS holds in the sentence the rebuild gives its code, and nothing else of the body', async () => {
    const token = 'eyJ-a-token-planted-under-every-code'
    const unanswered: string[] = []
    for (const code of Object.keys(REFUSALS) as (keyof typeof REFUSALS)[]) {
      const { fetch } = answering(() => Response.json({ code, message: token, echo: token }, { status: 502 }))
      const thrown = await client(fetch)
        .completeModel({ kind: 'translation', user: '{}', briefing: 'x' })
        .then(
          () => undefined,
          (error: unknown) => error,
        )
      expect(thrown, code).toBeInstanceOf(Error)
      expect((thrown as Error).message, code).not.toContain(token)
      if ((thrown as Error).cause === undefined) {
        unanswered.push(code)
        expect((thrown as Error).message, code).toContain('POST /v1/model/complete')
      } else {
        expect((thrown as Error).message, code).toBe(REFUSALS[code].message)
        expect((thrown as Error).cause, code).toEqual({ ok: false, status: 502, refusal: REFUSALS[code] })
        expect(JSON.stringify((thrown as Error).cause), code).not.toContain(token)
      }
    }
    expect(unanswered.sort()).toEqual(['asset-not-kept', 'draft-changed', 'image-refused', 'report-invalid'])
  })

  // The rule a bearer token is held to before anything is sent, exported
  // so that a host that reads a token once can refuse one at its start
  // by the same rule, rather than learn of it at its first request.
  test('says what is a bearer token by the rule it sends one by', () => {
    for (const token of ['eyJ-a.b_c~d+e/f', 'abc==']) expect(isBearerToken(token), token).toBe(true)
    for (const token of ['eyJ secret', 'eyJ-secret' + String.fromCharCode(10), 'a=b', '', undefined, 7])
      expect(isBearerToken(token), JSON.stringify(token)).toBe(false)
  })

  // The four refusals that carry a field are typed with it, and a host
  // branching on the code reads it: `draft-changed`'s revision is what its
  // reload offers. A body naming one of the four without its field is not
  // the API's answer, and is thrown rather than answered as one the type
  // says it is.
  test('throws on a refusal that names one of the four fielded codes without its field', async () => {
    const without = [
      { ...REFUSALS['report-invalid'] },
      { ...REFUSALS['report-invalid'], errors: 'not a list' },
      { ...REFUSALS['draft-changed'] },
      { ...REFUSALS['draft-changed'], revision: 0 },
      { ...REFUSALS['asset-not-kept'], assets: [1] },
      { ...REFUSALS['image-refused'] },
      { ...REFUSALS['forbidden'], message: 7 },
    ]
    for (const body of without) {
      const { fetch } = answering(() => Response.json(body, { status: 422 }))
      await expect(client(fetch).saveDraft('invoice', report(), null), JSON.stringify(body)).rejects.toThrow(/422/)
    }
    const { fetch } = answering(() => Response.json({ ...REFUSALS['draft-changed'], revision: null }, { status: 412 }))
    expect(await client(fetch).saveDraft('invoice', report(), { revision: 3, digest: assetDigest(PNG) })).toEqual({
      ok: false,
      status: 412,
      refusal: { ...REFUSALS['draft-changed'], revision: null },
    })
  })

  // An image's answer is its bytes under its media type. One under any
  // type an asset may not be -- a gateway's HTML page, a JSON body -- or
  // under none is not an image, and is thrown rather than handed to a
  // renderer as one.
  test('throws on an image answered under a media type no image asset is, or none', async () => {
    for (const type of ['text/html', 'application/json', 'font/ttf']) {
      const { fetch } = answering(() => new Response(PNG, { status: 200, headers: { 'content-type': type } }))
      await expect(client(fetch).readImage(assetDigest(PNG)), type).rejects.toThrow(/200/)
    }
    const { fetch: untyped } = answering(() => new Response(PNG, { status: 200 }))
    await expect(client(untyped).readImage(assetDigest(PNG))).rejects.toThrow(/200/)
    const { fetch } = answering(() => new Response(PNG, { status: 200, headers: { 'content-type': 'Image/SVG+XML; charset=utf-8' } }))
    expect(valueOf(await client(fetch).readImage(assetDigest(PNG))).mediaType).toBe('image/svg+xml')
  })

  // The body is report-ai's request as JSON, as it is, and nothing else:
  // its length is `requestBytes`, the measure the server's limit and the
  // request builder are set in (0085), so a request the page let through is
  // never one the server refuses for its size.
  test('sends a model’s request as its JSON alone, as long as report-ai measures it, under its own media type', async () => {
    const { fetch, asked } = answering(() => Response.json({ text: '{}' }))
    const request = { kind: 'translation' as const, user: 'a "quoted" word\nand a line', briefing: briefingDigest('translation') }
    expect(await client(fetch).completeModel({ ...request, extra: 'never sent' } as ModelRequest)).toEqual({ text: '{}' })
    const [sent] = asked
    expect(sent?.url).toBe('https://reports.example/v1/model/complete')
    expect(sent?.init?.method).toBe('POST')
    expect(sent?.init?.headers).toMatchObject({ 'content-type': 'application/json' })
    expect(sent?.init?.body).toBe(JSON.stringify(request))
    expect(Buffer.byteLength(sent?.init?.body as string)).toBe(requestBytes(request))
  })

  // A 200 that is neither a text nor a decline is no answer of the API's,
  // and handed to the run it would be read as a model's answer of neither
  // shape; it is thrown, naming the route.
  test('throws on a model’s answer that is neither a text nor a decline', async () => {
    for (const body of [{}, { text: 7 }, { declined: null }, { answer: 'x' }]) {
      const { fetch } = answering(() => Response.json(body))
      await expect(client(fetch).completeModel({ kind: 'translation', user: '{}', briefing: 'x' }), JSON.stringify(body)).rejects.toThrow(
        'POST /v1/model/complete was answered 200 with neither a text nor a decline',
      )
    }
  })

  // A network that fails is the host's to retry or to report, as fetch
  // gave it; the client neither swallows it nor dresses it as a refusal.
  test('lets a network error through as fetch gave it', async () => {
    const failure = new TypeError('fetch failed')
    await expect(client(() => Promise.reject(failure)).listTemplates()).rejects.toBe(failure)
  })

  // A report names an image by `sha256:` and its hexadecimal digits, and
  // the path carries the digits alone. A digest in any other form is
  // nothing the client can put in the path as the report means it; sent
  // as it is, a bare hexadecimal digest would be kept under a name the
  // host never gave it.
  test('refuses a digest not written as a report names one, before any request', async () => {
    const { fetch, asked } = answering(() => Response.json({}))
    const hex = assetDigest(PNG).slice('sha256:'.length)
    await expect(client(fetch).keepImage(PNG, hex, 'image/png')).rejects.toThrow(/sha256:/)
    await expect(client(fetch).readImage(`SHA256:${hex}`)).rejects.toThrow(/sha256:/)
    expect(asked).toEqual([])
  })

  // What the routes read: the token as a bearer, a save's precondition in
  // the header the server names -- the draft's version as the tag the
  // server answered it with, the revision and the digest's 64 digits --
  // a body under its own media type, a digest's digits in the path, and
  // the method the route is answered by, whoami's a GET with no body. A
  // tag that left the digest out is one the server refuses as malformed.
  test('sends each route its method, its path under the base URL, the token as a bearer and a save’s precondition', async () => {
    const { fetch, asked } = answering(() => Response.json({}))
    const reports = client(fetch)
    await reports.whoami()
    await reports.saveDraft('invoice', report(), null)
    await reports.saveDraft('invoice', report(), { revision: 12, digest: assetDigest(PNG) })
    await reports.keepImage(PNG, assetDigest(PNG), 'image/png')
    const sent = asked.map(({ url, init }) => ({ url, method: init?.method, headers: init?.headers, redirect: init?.redirect }))
    const hex = assetDigest(PNG).slice('sha256:'.length)
    expect(sent).toEqual([
      { url: 'https://reports.example/v1/whoami', method: 'GET', headers: { authorization: 'Bearer a-token' }, redirect: 'error' },
      {
        url: 'https://reports.example/v1/templates/invoice/draft',
        method: 'PUT',
        headers: { authorization: 'Bearer a-token', 'content-type': 'application/json', 'if-none-match': '*' },
        redirect: 'error',
      },
      {
        url: 'https://reports.example/v1/templates/invoice/draft',
        method: 'PUT',
        headers: { authorization: 'Bearer a-token', 'content-type': 'application/json', 'if-match': `"12-${hex}"` },
        redirect: 'error',
      },
      {
        url: `https://reports.example/v1/assets/${hex}`,
        method: 'PUT',
        headers: { authorization: 'Bearer a-token', 'content-type': 'image/png' },
        redirect: 'error',
      },
    ])
    expect(asked[0]?.init?.body).toBeUndefined()
    const saved = asked[1]?.init?.body
    expect(typeof saved).toBe('string')
    expect(JSON.parse(saved as string)).toEqual(report())
    expect(asked[3]?.init?.body).toEqual(PNG)
  })

  // A token that holds a character no bearer token carries never reaches
  // fetch: there, a newline makes fetch reject with an error that quotes
  // the whole header, the token in it, and the host would log or show that
  // error as it got it. Refused before anything is sent, by a sentence that
  // quotes nothing of the token. One that is empty, or no string at all
  // from a JavaScript host, is no token either.
  test('refuses a token no bearer header carries before anything is sent, quoting nothing of it', async () => {
    const quoted = (error: unknown) => ['secret', 'wrapped'].some((part) => (error as Error).message.includes(part))
    const leaked = await createReportClient({ server: 'https://reports.example', token: () => 'eyJ-secret\nwrapped' })
      .listTemplates()
      .then(
        () => undefined,
        (error: unknown) => error,
      )
    expect(leaked).toBeInstanceOf(Error)
    expect(quoted(leaked)).toBe(false)
    const { fetch, asked } = answering(() => Response.json({ templates: [] }))
    for (const token of ['eyJ-secret\nwrapped', 'eyJ secret wrapped', 'eyJ-secret=wrapped', '', undefined as unknown as string]) {
      const thrown = await createReportClient({ server: 'https://reports.example', token: () => token, fetch })
        .listTemplates()
        .then(
          () => undefined,
          (error: unknown) => error,
        )
      expect(thrown, JSON.stringify(token)).toBeInstanceOf(Error)
      expect((thrown as Error).message).toMatch(/bearer/)
      expect(quoted(thrown)).toBe(false)
    }
    expect(asked).toEqual([])
  })

  // A save names the draft it replaces by its version, or null for a
  // template not yet saved. Anything else from a JavaScript host -- a
  // revision 0, 1.5 or NaN, a digest that is none or upper-case, the bare
  // revision a host kept before a version carried its digest, undefined --
  // sent as it is would carry the token and the whole report to a server
  // that answers bad-request, which the host could not tell from a request
  // the server could not read. Refused here, as a digest in the wrong form
  // is, before the token is asked or anything is sent, by a sentence that
  // quotes nothing of it.
  test('refuses a save from a value that is no draft’s version before the token is asked or anything is sent', async () => {
    let tokens = 0
    const { fetch, asked } = answering(() => Response.json({}))
    const reports = createReportClient({ server: 'https://reports.example', token: () => ((tokens += 1), 'a-token'), fetch })
    const digest = assetDigest(PNG)
    const refused = [
      ...[0, -1, 1.5, Number.NaN, Number.MAX_SAFE_INTEGER + 1, '3', undefined].map((revision) => ({ revision, digest })),
      ...['', digest.slice('sha256:'.length), digest.toUpperCase(), `${digest}0`, undefined].map((other) => ({ revision: 3, digest: other })),
      3,
      '"3"',
      undefined,
    ]
    for (const from of refused) {
      const thrown = await reports.saveDraft('invoice', report(), from as unknown as { revision: number; digest: string }).then(
        () => undefined,
        (error: unknown) => error,
      )
      expect(thrown, JSON.stringify(from)).toBeInstanceOf(Error)
      expect((thrown as Error).message).toMatch(/revision.*digest/)
      expect((thrown as Error).message).not.toContain(digest.slice('sha256:'.length, 'sha256:'.length + 16))
    }
    expect(tokens).toBe(0)
    expect(asked).toEqual([])
  })

  // A browser's own fetch refuses to be called as a method of anything but
  // the window ("Illegal invocation"). Called as a method of the options it
  // came in, every request a page made would throw.
  test('calls the fetch it is given as a function, as a browser’s own fetch must be called', async () => {
    function strict(this: unknown): Promise<Response> {
      if (this !== undefined && this !== globalThis) return Promise.reject(new TypeError('Illegal invocation'))
      return Promise.resolve(Response.json({ templates: [] }))
    }
    expect(await client(strict).listTemplates()).toEqual({ ok: true, value: { templates: [] } })
  })

  // Every path is the base URL followed by the route's own. A base with a
  // query or a fragment would swallow the path into it and send every
  // request to the base itself; one with a trailing slash would double
  // the slash, which the server refuses; credentials in it would travel
  // in every URL. A URL object, which a JavaScript host may pass, is
  // written with a trailing slash. Each is refused when the client is
  // made, naming the rule and never the URL, which may hold a password.
  test('refuses a base URL it could not put a route’s path after', () => {
    const object = new URL('https://reports.example') as unknown as string
    for (const server of [
      'https://reports.example/',
      'https://example.com/reports/',
      'https://reports.example?',
      'https://reports.example?tenant=a',
      'https://reports.example#top',
      'https://user:a-password@reports.example',
      'ftp://reports.example',
      'http://reports.example',
      'http://example.com/reports',
      'reports.example',
      '',
      object,
    ]) {
      expect(() => createReportClient({ server, token: () => 'a-token' }), server).toThrow(/base URL/)
      try {
        createReportClient({ server, token: () => 'a-token' })
      } catch (error) {
        expect((error as Error).message).not.toContain('a-password')
      }
    }
    for (const server of ['https://reports.example', 'https://example.com/reports', 'http://127.0.0.1:4392', 'http://localhost:4392', 'http://[::1]:4392'])
      expect(() => createReportClient({ server, token: () => 'a-token' }), server).not.toThrow()
  })
})
