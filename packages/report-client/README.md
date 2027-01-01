# @formancy/report-client

Formancy Report's client for its server: what a host's page, or its own
server, calls to keep a template's draft and the images it declares on
[`@formancy/report-server`](../report-server/README.md). It lists the
tenant's templates, reads a template's draft, saves one from the version
it was opened at, keeps and reads an image by its digest, asks who the
server takes the token's holder to be, and asks the server's model,
through the
routes report-server-core's `ROUTES` names, by their own keys, so a route
renamed there does not compile here. No framework and no Node: the DOM's
globals and no `@types/node`, so a `node:` import does not compile, and
the install gate bundles what it exports for a browser. The server it
talks to is decision
[0046](../../docs/decisions/0046-report-has-a-server-of-its-own-over-the-hosts-verified-identity.md)'s;
the draft it keeps there, and this client, decision
[0049](../../docs/decisions/0049-a-templates-draft-is-kept-by-the-report-server-one-per-tenant-saved-by-compare-and-swap.md)'s;
the model, decision [0084](../../docs/decisions/0084-a-model-is-asked-through-the-host-and-reports-server-asks-the-completer-its-embedder-gives-under-the-briefing-it-writes.md)'s.

## Save and reopen a draft

```ts
import { createReportClient } from '@formancy/report-client'
import { emptyReport } from '@formancy/report-spec'
const reports = createReportClient({ server: at, token: () => token })
const saved = await reports.saveDraft('invoice', emptyReport('invoice', 'Invoice', 'en'), null)
if (!saved.ok) throw new Error(`the first save was refused: ${saved.refusal.code}`)
const opened = await reports.readDraft('invoice')
if (!opened.ok) throw new Error(`the draft could not be read: ${opened.refusal.code}`)
const mine = await reports.saveDraft('invoice', emptyReport('invoice', 'Mine', 'en'), opened.value)
```

The install gate runs these lines from the packed packages, against the
packed server in a host that holds the two and what they declare, and they
are held to it (`scripts/readme-example.test.mjs`). `at` is the server's
base URL and `token` the host's current token; `opened.value`, the `Draft`
as it came, is the version `mine` replaces. Where another author saved
between the read and `mine`, `mine` is refused `draft-changed`, nothing is
written, and `mine.refusal.revision` is the revision that stands.

- **`createReportClient({ server, token, fetch? })`** -- `server` is the
  base URL, `https:`, or `http:` on localhost, 127.0.0.1 or `[::1]`, with
  no credentials, query, fragment or trailing slash, since a route's path
  follows it as written; any other is
  refused when the client is made, by a sentence that never quotes it.
  `token` is asked before every request, a string or a promise of one, and
  sent as a bearer, so a token the host renews is the one the next request
  carries; one that is empty, or holds a character RFC 6750's bearer token
  does not -- a newline, a space -- is thrown before anything is sent.
  `fetch` is the host's, or the global one, and is called as a function, as
  a browser's own fetch must be.
- **`whoami()`** -- who the server takes the token's holder to be: their
  subject, their tenant, the roles the token carries, and the capacities
  and actions the operator's role policy gives those roles, report-server-core's
  `WhoAmI` ([0046](../../docs/decisions/0046-report-has-a-server-of-its-own-over-the-hosts-verified-identity.md)),
  so a wrong tenant claim or role mapping shows before anything is saved;
  report-mcp's `whoami` asks it
  ([0088](../../docs/decisions/0088-an-agent-gets-reports-checks-over-the-model-context-protocol-from-a-server-of-reports-own.md)).
- **`listTemplates()`** and **`readDraft(template)`** -- the tenant's
  templates by id, and a template's newest draft with its version, its
  revision and its digest.
- **`saveDraft(template, report, from)`** -- from `null`, a template not
  yet saved, sent with `If-None-Match: *`; from a draft's version,
  `{ revision, digest }`, the draft it replaces, sent with `If-Match` as
  report-server-core's `draftTag` writes it. The `Draft` a read answered
  and the `DraftSaved` a save answered are each a version as they come, so
  a host passes back what it was given. From anything else -- a bare
  revision, a revision `0`, `1.5` or `NaN`, a digest not written as a
  report names one, `undefined` from JavaScript -- it is thrown before the
  token is asked or anything is sent. The version is read from the
  answer's body; the `ETag` beside it is not needed. A save from a draft
  that is no longer the newest, another revision or its own saved again
  since under another digest, is refused `draft-changed`, with the
  revision that stands.
- **`keepImage(bytes, digest, mediaType)`** and **`readImage(digest)`** --
  `digest` as a report names an asset's, `sha256:` and the hexadecimal
  digits of its bytes; the path carries the digits. A digest that does not
  begin with `sha256:` is thrown before any request; the digits after it
  are sent as they are, one segment of the path, for the server to refuse
  where they are not a SHA-256's. `readImage` answers the bytes and the
  media type they were kept as.

- **`isBearerToken(token)`** -- the rule a token is held to before every
  request, RFC 6750's bearer token, so that a host that reads a token once
  can refuse one at its start by the same rule.
- **`model()`** -- whether the server asks a model: `{ provider, model,
  briefings }`, the first two `null` for none, and the digest of each
  briefing it asks under, by kind.
- **`completeModel(request, turn?)`** -- the `complete` report-ai's
  `askThrough` takes: it sends `{ kind, user, briefing }` as that object's
  JSON and nothing else, so the body is as long as report-ai's
  `requestBytes` says and the server's limit is set in the same bytes, and
  hands a turn's cancellation to fetch. It resolves the model's text or the
  provider's decline, and throws a refusal, below. A property, never a
  method that needs the client, so a host passes `reports.completeModel`
  as it is.

Each but `completeModel` answers an **`Answered<T>`**: `{ ok: true, value }`, the route's
answer as report-server-core's wire types say -- `WhoAmI`,
`TemplateList`, `Draft`, `DraftSaved`, `ImageKept`, `StoredImage` -- or `{ ok: false, status,
refusal }`, a `ServerRefusal`: a code `REFUSALS` holds, its fixed sentence,
and the field one of the four carries. Narrowing on `code` gives the field.
The refusal is rebuilt from its code: the sentence is `REFUSALS`' own and
the field the one that code carries, never the body's own sentence or any
other key it held, which a gateway in front of the server may have filled
with what the request carried, the token among it. The field is read as
what the server writes there: each of `report-invalid`'s errors a code of
report-spec's `REPORT_ERROR_CODES` with its path, its sentence and, where
it is an identifier, its component's id, and nothing else of it;
`asset-not-kept`'s assets identifiers; `image-refused`'s reason one of
report-spec's image and SVG refusal codes or `not-an-image`; anything else
is thrown as no answer of the API. An error's sentence is the validator's
own about the report sent, and is not held further.
This package exports `createReportClient`, `isBearerToken`,
`ReportClientOptions`, `ReportClient`, `Answered` and `ModelTurn`, the
shape of report-ai's `AskTurn` it takes, and no wire type: a host that names one
imports it from `@formancy/report-server-core`, and `ReportDefinition` and
`AssetMediaType` from `@formancy/report-spec`, where each is defined.

## Ask the server's model

```ts
import { askThrough } from '@formancy/report-ai'
const offered = await reports.model()
if (!offered.ok || offered.value.provider === null) throw new Error('this server asks no model')
const ask = askThrough(reports.completeModel) // the AskModel a builder's host gives its editor
```

The install gate runs these lines from the packed packages, against the
packed server made with a scripted completer, in the server's host, and
they are held to it (`scripts/readme-example.test.mjs`). `ask` is the
`AskModel` report-ai's runs take, `translateMissing` among them, and a
builder's host gives its editor; the server writes the briefing by the
kind, compares the digest `askThrough` sends with its own, and asks the
completer its embedder gave, for an author alone. Where `model()` says
none, the host draws nothing that asks.

## What it throws

A refusal the API gives is answered, never thrown -- a stale save, an
expired token, a report the format refuses and an image not kept are each
the host's to show -- but by `completeModel`, whose caller is report-ai's
run: it throws the refusal, its fixed sentence the error's message, which
the run ends unreachable with, and the `Answered` it came in as the error's
`cause`. Thrown:

- **An answer that is not the API's** -- a status outside 2xx whose body is
  no refusal `REFUSALS` holds as its own (a gateway's page, an inherited
  name such as `toString`, one of the four without its field), a 2xx whose
  body is no JSON object, an image under a media type no image asset is, or
  under none, and a model's answer that is neither a text nor a decline.
  The `Error` names the route by its pattern --
  `GET /v1/templates/:template/draft` -- and the status, never the id or
  the digest the request carried.
- **What the host gave that no request could carry as it means it** -- a
  token no bearer header carries, a save from what is no draft's version,
  a digest that does not begin with `sha256:` -- before anything is sent,
  by a fixed sentence that quotes none of it. Handed to fetch, such a
  token would make it reject with an error quoting the header, the token
  in it.
- **A network error**, as fetch gave it, a redirect among them: the client
  follows none, so nothing it sends reaches an address but the server's.
  That holds for a fetch that honours `redirect: 'error'`, as browsers' and
  Node's do, and it refuses a redirect from `http:` to `https:` on the same
  host as well, so `server` names the address the server answers at.
  The token is held to the bearer token's characters before fetch sees it,
  so no error fetch gives can quote it.

## What it does not do

- **Judge a draft or an image.** The server does, through
  report-server-core's use cases; the client sends what the host gives it.
  A template id is escaped into one segment of the path, so an id holding
  a `/` or a `?` reaches no other route, and is not checked here; `.` and
  `..`, which a URL resolves as segments of their own, are not refused
  either, and reach no route the server answers.
- **Check a value's shape.** A 2xx's JSON object is taken for the wire type
  its route answers; the server is what holds it to that.
- **Keep anything.** Every call is a request, and the server answers each
  `no-store`. The images a preview resolves from are the host's to keep.
- **Read configuration, or reach the network** but through the `fetch` it
  is given, at the `server` it is given.

**Licence.** Source-available, not open source: see
[`LICENSE.md`](../../LICENSE.md).
