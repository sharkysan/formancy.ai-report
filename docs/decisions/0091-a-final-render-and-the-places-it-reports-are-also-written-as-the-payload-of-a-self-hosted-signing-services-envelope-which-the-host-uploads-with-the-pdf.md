# 0091 — A final render and the places it reports are also written as the payload of a Documenso envelope, the self-hosted signing service's v2 API, by a second pure writer beside 0072's, which the host uploads with the PDF and sends with its own account; a document that prints a placeholder the service would read is refused

- **Status:** accepted. The user accepted it, with every recommendation
  under *Left to the user*, on 12 December 2026 ("yes"): one check by
  hand that sends to a running service, the user's, before the release
  that ships the writer, and the product pages naming the service only
  after that check has seen one envelope accepted. Built on 12 December
  2026, before it was accepted. The user asked
  on 30 November 2026 for a writer for a self-hosted signing service as an
  option beside 0072's, Documenso or DocuSeal, and chose Documenso first
  on 11 December 2026, once their APIs were read (*Context*). To writing
  this record as a draft the user said "ok" on 11 December 2026, and to
  going on with the plan that ends in building it, "resume" on 12
  December 2026; the build followed the recommendations before they were
  accepted: no CI gate runs the service, and no product page names it.
  Built after
  [0072](0072-a-final-render-and-the-places-it-reports-are-written-as-an-envelope-definition-for-a-signing-service-which-the-host-sends-with-its-own-account.md),
  whose package it joins, whose checks on a render, its places and its
  signers it moves into modules both writers share, word for word, and to
  whose package it adds report-runtime, on the places
  [0071](0071-a-report-marks-where-each-signer-signs-and-dates-and-the-renderer-says-where-each-place-landed-on-the-pdf-it-drew.md)
  reports, each of which already carries its page's size. Built on 12
  December 2026: what the build read where this record was silent, and
  the details it read otherwise, are under *What the build read*, at the
  end of the decision. The check by hand was made on 21 December 2026,
  before the release that ships the writer, and saw the envelope
  accepted, each field on its place: *The check by hand*, after *What
  the build read*. No product page names the service yet.
- **Date:** 2026-12-11
- **Deciders:** Daniel Bacher
- **Verified by:** each test below was written before the code it holds
  and watched failing on 12 December 2026, under Node 24 on Windows 11.
  Against a writer that threw, every case of the three new suites failed
  but the one that holds the bounds' constants, which were there.
  - **The writer.** `@formancy/report-signing`'s
    `src/envelope-create-payload.test.ts`: each part of a lease's payload
    exactly, three places of two roles on two pages, its keys in their
    order, and the PDF handed back the very bytes drawn, with no base64 in
    the payload; the subject and the message left out where not given;
    each field's edges in percent of its page, rounded to four places, on
    A4 upright and turned and A3 turned, an odd box on A3, at the
    origin, and each edge within six ten-thousandths of a point of its
    box's; a field whose box ends at the edge of a page 200 points square
    ending at 100, and a box a hundredth of a point past the right edge or
    the foot refused; a box on a page too large to write in percent
    refused, and a box of no size written;
    one recipient per role in the order of its first place; the title, a
    name, an email, the subject and the message written at the bound and
    refused one past it, counted in UTF-16 code units, an astral character
    counting two; a signing order of 0 and 100 written and -1, 101, 1.5,
    `NaN`, `Infinity`, `"1"`, `undefined` and `null` refused; and every
    refusal below by its code, its message naming a role and a limit and
    quoting none of the host's names, addresses, ids or texts. Each was
    then broken on purpose and watched failing: a field's side rounded in
    place of its far edge failed the positions and the edge at 100; a
    position measured from the foot, or truncated, failed the parts and
    the positions; no `identifier` failed the parts, the positions and the
    facts; lengths counted in code points failed the five bounds.
  - **The placeholder.** `src/placeholders.test.ts`: two opening braces
    together refused wherever the runtime's document holds them -- the
    title, a paragraph, a table's cell and header, the page header and
    footer, page 1's own header, a chart's title, category, tick, value
    and legend, a signing place's caption, a paragraph in a section in a
    column in a block kept together, and a QR-bill's slip -- naming the
    part and quoting nothing; any two braces together, not only the
    pattern documented today; an opening brace that ends a text or a line
    of it, white space aside, refused wherever it stands, before a line
    feed, a carriage return and a line feed, a line separator, a paragraph
    separator, a tab and a no-break space; a placeholder split across a
    literal run and a field's value refused both ways round, and across a
    line break inside a field's value, through the runtime's own
    `resolveReport`; `{ {` on one line, `}}`, a brace with something after
    it on its line and braces apart written; a block of a kind the walk was never told of read; no
    bytes read; what is no plain data, and a document that is none,
    refused as `invalid-document`; a document that refers to itself, and
    one nested 100,000 sections deep, walked to the end; and what reading
    every text costs pinned, a QR code's text, an EPC QR code's payload, a
    QR-bill's payload, a table's empty text, a bar's value with its labels
    off and a pie's slice's value among it. Broken on purpose: a text ending with a brace
    written failed its three cases; the documented pattern alone refused
    failed the wider one and the pin; the body alone walked failed the
    six other parts; known kinds alone walked failed the table's cell and
    the unknown kind; a call a level failed the deep document; bytes read
    as data failed theirs; what is no plain data passed over failed
    `invalid-document`; a message quoting the text failed all fifteen
    places; a part the document has not got named by its key failed its
    case. After a review, the same day: a brace before a line feed, a
    carriage return and a line feed or a line separator in a field's value,
    and a brace before white space at a value's end that a paragraph
    beginning with a brace follows, were written, and failed their two
    cases; the pin of what reading every text costs failed with the walk
    passing over a code's payload, a slice, an empty text and a code's
    text, and again with it passing over a series whose labels are off.
  - **A mark the writer has no field for.** `src/marks.test.ts` runs both
    writers against a report-spec whose `SIGNING_MARKS` has a third mark:
    a place checked against report-spec's list and written as a date
    failed the payload's case as it fails 0072's.
  - **0072's words and codes kept.** `src/envelope-definition.test.ts`
    pins each of the eleven messages 0072's writer refuses a place with,
    word for word, and failed against the shared check, which had
    reworded three of them;
    and pins `SIGNING_REFUSAL_CODES`, 0072's first in their order and
    0091's after them, and failed with 0091's among 0072's.
    `src/runtime-types.test.ts` reads every module of the source and holds
    each statement that names report-runtime to importing types alone; it
    failed with a value import, and with a type written inline in braces,
    added to `placeholders.ts`.
  - **The page's size.** 0071's `signing-places.test.ts` holds it, as it
    did before this record: each place carries the width and height of
    the page pdfmake drew it on, A4 upright and turned, held to the PDF's
    MediaBox read back by PDF.js.
  - **The API's shapes.** `src/documenso-shapes.test.ts`: every property
    the writer writes is one of the facts read, of its type, among its
    values and within its bounds, and every fact is reached; each bound
    and list the writer exports is the fact's; each fact names the
    address it was read at, among three; and a payload of the wrong
    shapes is found. A title's bound one higher failed the bounds, the
    facts and the bounds' own case. No excerpt of the service's files is
    in the repository.
  - **The install gate.** `scripts/install-hosts.test.mjs` holds the
    `signing` host to the writers and what they declare, report-spec and
    the runtime with what it declares, and failed on the manifest as it
    was; the host type-checks the payload's writer with ES2023's library
    alone (`signing.ts`). The Node host resolves the flat handover starter
    (0073) final, draws it through the packed `renderPdfWithPlaces` and
    writes its payload, each field where its place landed, and refuses
    the handover whose remarks print a placeholder
    (`envelope-create-payload.ts`); run against the built packages under
    Node, it failed with a position measured from the foot and with the
    placeholder's refusal taken out. report-render-pdf's
    `install-fixture.test.ts` holds the gate's copy of the starter
    (`handover.ts`) to the corpus's, and failed on a defect's number
    changed in the copy. The gate itself, `pnpm test:e2e:install`, was not
    run in the build: it installs every host at once, past the memory the
    machine had free. The two new consumers were type-checked against the
    built declarations with `skipLibCheck` off, and CI's `install` job
    runs the gate.

## Context

The request, 30 November 2026: a writer for Documenso or DocuSeal, "as an
option next to 0072". Both are signing services a host may run itself.
Both servers are AGPL-3.0, so Report links no code of either and copies
no text of either. It reads facts and writes its own code.

**Which first.** Read on 11 December 2026:

- **Documenso** places a field in percent of the page, from its top-left
  corner, with page numbers from 1. A box in points maps exactly. Its API
  is versioned in the path, and it says what it removes and when.
- **DocuSeal** takes one JSON body with the PDF inside it, which is
  simpler. But its reference calls a field's area exact coordinates in
  pixels, while its own response examples are fractions of the page,
  such as an `x` of 0.403. It states no origin, and no policy for
  versions was found.

A writer that has to place a field exactly cannot be written from a
reference that contradicts itself. So Documenso is first, and DocuSeal is
left until its units are measured on a running instance (*Alternatives*).

**What the service takes** was read on 11 December 2026 in its
[OpenAPI file](https://app.documenso.com/api/v2/openapi.json) (`info`
"Documenso v2 API", version 1.0.0, SHA-256 `d8341907…cd88e7` of the file
as served), and in its pages on
[documents](https://docs.documenso.com/docs/developers/api/documents),
[fields](https://docs.documenso.com/docs/developers/api/fields),
[versioning](https://docs.documenso.com/docs/developers/api/versioning),
[authentication](https://docs.documenso.com/docs/developers/getting-started/authentication)
and
[the move to envelopes](https://docs.documenso.com/docs/developers/api/migrate-to-envelopes).

- **Two calls.** `POST /envelope/create` takes `multipart/form-data`: a
  part `payload`, JSON, and a part `files`, the PDFs. A PDF inside the
  JSON is not documented. `POST /envelope/distribute`, given the id the
  first call answered, sends it. Both are under `/api/v2`, on the service
  or on the host's own address, with the key in the `Authorization` header
  and no scheme before it.
- **The payload.**
  - It requires `title`, 1 to 255 characters, and `type`, `DOCUMENT` or
    `TEMPLATE`.
  - Its `recipients` each have an `email`, at most 254 characters, a
    `name`, at most 255, a `role` (`SIGNER` among five), an optional
    `signingOrder`, a whole number from 0, and their `fields`.
  - Its `meta` holds, among others, `subject` (at most 254), `message`
    (at most 5,000), `signingOrder` (`PARALLEL` or `SEQUENTIAL`) and
    `distributionMethod` (`EMAIL` or `NONE`).
  - No bound is stated on how many recipients or fields there are, or on
    a file's size.
- **A field.** `type` is one of eleven, among them `SIGNATURE` and
  `DATE`, which records the day a signer completes it. `page` is from
  1. `positionX`, `positionY`, `width` and `height` are numbers from 0 to
  100, each a percentage of the page: `positionX` from its left edge,
  `positionY` from its top edge. `fieldMeta` is optional. A field names
  its file by `identifier`, which is optional. The fields page was read
  to say that a field that names no file goes on the first, which the
  build read otherwise on 12 December 2026 (*What the build read*). No
  rounding and no least size is stated. Answers write each position back as a decimal in
  a string.
- **Placeholders.** The create route scans the PDFs it is given for
  placeholders, two opening braces, a field's type, a recipient's number
  and two closing braces, and creates a field where it finds one. No
  switch to turn that off was found.
- **What changes.** API v1, v2's document and template endpoints
  and `/api/v2-beta` are removed on 1 March 2027. Envelopes replace
  them. This writer writes for `/envelope/create` alone.
- **The licences.** The repository is AGPL-3.0
  ([LICENSE](https://raw.githubusercontent.com/documenso/documenso/main/LICENSE)),
  but for `packages/ee`, under the Documenso Commercial License of
  Documenso, Inc. The documentation is built in the same repository. The
  OpenAPI file, which the server generates, states no licence. Read at
  commit `d95266f5` of 11 December 2026.
- **The name.** No trademark or brand guidelines were found.

**The placeholder is a hole.** A report prints its data. A customer's
name, a note or a defect's description reaching the PDF as
`{{signature, r1}}` would give a signer a field the report never placed,
wherever that text stands. 0072's service finds text only where a tab
names it, which is why it had no such hole.

## Decision

**A second writer in `@formancy/report-signing`.** It is 0072's package,
which this writer joins. Its function is
`envelopeCreatePayload({ render, document, signers, title, signingOrder,
distribution, subject?, message? })`. It returns `{ payload, pdf }`:

- `payload` is the JSON text of the part `payload`;
- `pdf` is the render's very bytes, for the part `files`.

The host builds the multipart body, posts it with its own key and
address, and calls `distribute` with the id it is answered. The writer
sends nothing and reads no answer.

**It writes:**

- **`title`** as the host gives it, and **`type`** `DOCUMENT`.
- **`recipients`**: one for each role a place names, in the order of each
  role's first place. Each has `role` `SIGNER` and the `name`, the
  `email` and the `signingOrder` the host gives.
- **Each recipient's `fields`**: a `SIGNATURE` field for each of its
  places of mark `signature`, and a `DATE` field for each of mark `date`.
  Each has its `page`, `identifier` 0, the first file, and its box as
  `positionX`, `positionY`, `width` and `height`: each edge of the box
  divided by its page's width or height, times 100, rounded to four
  places, and each side the difference of two rounded edges. On a page
  up to A3 each edge is within six ten-thousandths of a point. No
  `fieldMeta` is written. The field covers the box, which a Docusign tab
  could not (0072).
- **`meta`**: `signingOrder` and `distributionMethod` as the host says,
  each with no default, and `subject` and `message` where it gives them.
  Whether people are mailed is the host's to say each time, as in 0072.
  The date's format and zone are the host's account's: the writer writes
  neither.

**A place's page size comes from 0071.** A percentage needs the page's
size, and the writer reads no PDF. 0071's `renderPdfWithPlaces` already
gives each place the width and height of its page, in points, read from
the same page pdfmake drew it on, and 0072's writer holds a box to its
page by them; nothing in 0071 changes.

**It refuses, writing nothing:**

- **What 0072's writer refuses** of a render, by the same checks, moved
  out of it and shared: a render that is none or reports no place, a
  place no final render reports, a box off its page, a PDF that is not
  the one its digest names, and a role and its signers out of step.
- **A document that prints `{{`** in any string of the resolved
  document, block, header, footer, chart word or slip, or a string in
  which `{` ends the string or a line of it, white space aside, after
  which what prints next may begin with one: the text the service would
  scan. `document` is the resolved document the render
  drew. The writer walks it with a walk of its own and refuses any
  string that holds the two characters together, rather than only the
  pattern documented today, which the service may widen; a document that
  is not one the runtime resolves is refused as such.
- **Lengths**, each counted in UTF-16 code units, as 0072 counts them:
  - a title that is empty or past 255;
  - a name past 255;
  - an email past 254;
  - a subject past 254, and a message past 5,000.
- **Rules chosen here, not the API's**:
  - a name that is empty, which the API admits;
  - an email that is empty, which the API admits, or that is not one `@`
    between two non-empty parts, as in 0072, rather than the service's
    own pattern, which is its text; so a recipient who signs by a link
    alone, under `distribution` `NONE`, with no email, cannot be written;
  - a recipient's `signingOrder` that is not a whole number from 0 to
    100, as 0072 bounds a routing order.

Its messages name a role, a part of the document and a limit, and never
a name, an address, an id or a text of the host's.

**Tested without a service.** Four things hold the writer:

- its own tests;
- the facts above, typed by hand in a test with the address each was
  read at;
- the install gate, from a report to the parsed payload;
- 0071's proof that each place, and its page's size, is what the PDF
  holds.

No file of the service's is copied, so no excerpt is held to a digest as
0072's is. A change to the API shows only in a send (*Left to the user*)
or when the facts are read again, which the record's date says to do
before each release that ships the writer.

**The names.** The function and its modules are named by what they
write, "the payload of an envelope's creation", and the service's name is
in none of them, as 0072 keeps Docusign's out. The package's README says the
first time that it writes "the payload of an envelope for the Documenso
API v2". It adds a sentence that Documenso is the name of its owner,
which does not sponsor or endorse Formancy Report, and shows no logo.

**`report-signing` depends on report-runtime** as well as report-spec,
for the resolved document's type that the placeholder walk reads. It
stays with no framework, Node, DOM, network or credential. Its code
imports nothing of the runtime; its declarations name the runtime's
document, so a host installs the runtime, and what it declares, for its
types.

**What the build read.** Where this record was silent the build took the
reading that refuses. Where it read a detail otherwise than the record, it
says why. The writer's details are held by `envelope-create-payload.test.ts`,
`placeholders.test.ts` and `marks.test.ts`, the facts by
`documenso-shapes.test.ts` and the starter's payload by the install gate;
the names and the sentence on the owner are held by review.

- **The walk reads every string of the document.** `placeholders.ts`
  walks the resolved document as data: every list and every plain
  object, by a stack and a set of what it has seen, so a document that
  refers to itself or nests a hundred thousand sections deep ends, and
  every string in it is a text it holds. There is no case for any kind of
  block: a kind the runtime adds is walked as it stands. The walk is typed
  by the runtime's `ResolvedDocument` through one table, `PARTS`, keyed by
  each of its parts, which a refusal names, so a part the runtime adds
  fails to compile until it is named. A byte array -- an image's, a
  font's -- is passed over; anything else -- a `Map`, a `Date`, a
  function, a class's instance -- is no document the runtime resolves,
  and is refused as `invalid-document`, as is a document that is no
  object or lacks its body, its page header and footer or its title.
- **What the PDF prints is in the document.** The build read the
  renderer for words of its own. A page field prints digits. The place's
  mark, `PLACE_MARK`, is a key on pdfmake's content, never text. A
  QR-bill's slip prints its headings and values from the document's
  payment part. A chart's words are its block's. The one word the
  renderer prints of its own is the EPC caption, "Zahlen mit Code", which
  holds no brace. So every text the PDF prints is a string the walk reads.
- **What the walk refuses that the PDF does not print as text.** A string
  the walk reads may be printed only as a code's modules or not at all:
  a QR code's or an EPC QR code's payload, a QR-bill's payload, a
  table's empty text where it has rows, a bar's or a line's value where
  its labels are off, a pie's slice's value, which prints only inside its
  legend entry, and the document's title, which is the PDF's metadata. A report whose data puts two braces together in any of them
  is refused, though the service would find nothing; the over-refusal is
  pinned in `placeholders.test.ts`. What the walk cannot see is an
  image's pixels, and whether the service's reading joins two braces
  across a space or a character that prints nothing on one line: `{ {`
  is written.
- **A placeholder split across two strings.** The record refused `{{` in
  a run. The runtime keeps a literal run and a field's value as two runs,
  so `Bemerkung: {` and a value that begins with `{` print `{{` together
  and neither run holds it. The build refuses, beside a string that holds
  two opening braces together, a string in which an opening brace ends
  the string or a line of it, white space after it aside, wherever it
  stands: what prints after it, the next run, the next cell or the next
  line, may begin with one. A line of a text is what JavaScript breaks
  it at: a line feed, a carriage return, a line separator and a paragraph
  separator. A line the renderer wraps inside a text is not seen: whether
  pdfmake ever ends a wrapped line just after a brace, and what the
  service then reads, were not read. It is tested through the runtime's
  own `resolveReport`, the literal run first, the field first and a
  line break inside the field's value. A brace anywhere else, braces
  apart and closing braces alone are written.
- **The document is not bound to the render.** The writer reads the
  document it is handed, and nothing shows that it is the one the render
  was drawn from: a host that hands over another document -- an earlier
  draft, another customer's -- has its text read in place of the PDF's,
  and a placeholder the PDF prints is not seen. That is pinned in
  `envelope-create-payload.test.ts`. The README says to hand over the
  document `resolveReport` resolved and the render `renderPdfWithPlaces`
  drew of it, as plainly as it says what 0072's digest does not show.
- **Each edge is rounded, not each side.** The record rounded a field's
  corner and its side. The build rounds its four edges, each in whole
  millionths of the page, and writes its side as the difference, so a
  box that ends at its page's edge ends at 100 and two boxes that meet
  meet. Each edge is within half a millionth of its page, six
  ten-thousandths of a point on a side up to A3's long one, 1,190.55
  points, rather than the record's thousandth.
- **The first file is named.** On 11 December 2026 the record read that
  a field that names no file goes on the first. Read again on 12
  December 2026, that default belongs to the call that adds fields to an
  envelope that exists, where another property names a field's file; for `/envelope/create`, the OpenAPI file states none, and the
  documents page gives `identifier` as a file's index from 0 or its name.
  The writer follows what the service serves today and writes
  `identifier` 0 on every field.
- **What else was read again on 12 December 2026.** The OpenAPI file was
  served with the SHA-256 the record names, and every other fact it
  lists was as recorded, with two details: a recipient's `name` has no
  least length, so an empty one is refused by a rule chosen here; and a
  field's `page` is typed a number from 1, not a whole number, where the
  writer writes a whole one. The record's proposal quoted a few phrases
  of the service's pages; the record says them in its own words.
- **Shared, not copied.** What both writers refuse of a render, its
  places and its signers moved out of 0072's writer, which kept its tests
  unchanged and its messages word for word: `places.ts` holds the
  render's shape, the places by role with each mark mapped through a
  writer's own table typed by every `SigningMark` and refused in the
  writer's own words, `PlaceWords`, a tab's or a field's, a box held to
  its page, and the digest; `signers.ts`
  the signers given, the signer for a role, a signer given for no role,
  never quoted, and an email; `texts.ts`'s `heldText` a text's
  well-formedness and its bound.
- **The shapes the record left open.** `signers` is keyed by role, each
  `{ name, email, signingOrder }`. The new codes are `invalid-signing-order`,
  the envelope's order or a recipient's, `invalid-distribution`,
  `invalid-document` and `placeholder`, after 0072's in
  `SIGNING_REFUSAL_CODES`, so a host whose switch over
  `SigningRefusalCode` is exhaustive handles four more. A box on a page so
  large that its edges in millionths pass the largest number is
  `invalid-place`, rather than a position JSON would write as `null`. The bounds are exported, the
  API's five and `MAX_PAYLOAD_SIGNING_ORDER` and
  `PAYLOAD_POSITION_PLACES`, chosen here. An empty subject or message is
  written, since the API bounds them and does not require them.
- **The order of the checks.** The order and the distribution, the
  texts, the render's shape, the document's, the signers' presence, the
  places and the recipients, a signer given for no role, the document's
  texts, and only then the PDF's digest, so a document refused is never
  hashed.
- **No size is bounded.** The service states no bound on a file or a
  request, and the writer keeps none, so a PDF of any size is handed back
  for the part `files`; a limit of the service, of the host's own server
  or of a proxy before it refuses it after the upload, and the host
  learns it from the answer.
- **The facts' test names the service.** The function and the writer's
  modules are named by what they write. `documenso-shapes.test.ts` names
  the service, since the facts it holds are that service's; it is in no
  tarball, which holds the manifest, the README, the licence files and
  `dist/` alone.
- **The install gate's starter is a copy.** The corpus is never
  published, so the Node host carries the flat handover as it carries
  the quotation, in `scripts/install-fixture/handover.ts`, held to the
  starter by report-render-pdf's `install-fixture.test.ts`. The `signing`
  host installs the runtime and what it declares beside report-spec. The
  writer's code imports nothing of the runtime, which
  `runtime-types.test.ts` holds; its declarations name the runtime's
  document.

**The check by hand.** Made on 21 December 2026, as *Left to the user*
recommends, on the user's machine, by a coding agent the user directed
and asked to make it ("can you do it"):

- **The service.** Its own image, `documenso/documenso:v2.23.1`, pulled
  by its digest,
  `sha256:0a3221a7075fd88f029bfb132c1bf863f70cc8b2c2302535b983b6b47eca52c2`,
  which names commit `24f58417` of 14 December 2026, run beside
  PostgreSQL 15 and a mail catcher, its telemetry off, under a compose
  file written for the check. Nothing of the service's is in this
  repository. A throwaway account and its API token were made for the
  check, and removed with the containers and their volumes after it.
- **What was sent.** The flat handover (0073), resolved final by the
  runtime and drawn by `renderPdfWithPlaces`, both built from the branch
  that prepared 0.4.0, and written by `envelopeCreatePayload`: one
  `SIGNER` for the owner's role, a `SIGNATURE` and a `DATE` field on
  page 2, signing order `SEQUENTIAL`, distribution `NONE`. It went as
  one multipart request to `POST /api/v2/envelope/create`, the payload
  as the part `payload` and the render's PDF as the part `files`.
- **What came back.** HTTP 200 and `{"id":"envelope_…"}`. Read back by
  `GET /api/v2/envelope/{id}`, the envelope was a `DRAFT`, its one
  recipient `NOT_SENT`, and each field on page 2 at the edges and the
  size the payload gave, stored as floating point: 9.5232 came back as
  9.523199999999999. With `NONE`, nothing was mailed: the mail catcher
  held the throwaway account's confirmation and nothing else.
- **Where the fields stood.** The service's own editor drew the
  signature field above "Unterschrift Eigentümerin oder Eigentümer" and
  the date field above "Datum", each on the rule of its place.
- **The facts read again.** The OpenAPI file was served on 20 and 21
  December 2026 with the SHA-256 the record names, so the facts
  `documenso-shapes.test.ts` holds were read again against the same
  file; the service still says that `/api/v1` and `/api/v2-beta` are
  removed on 1 March 2027.

What the check shows is one envelope, of one starter, accepted by one
version of the service and drawn by its editor where its places are. It
does not show what a signed document looks like, since nobody signed.
No test sends one, and nothing fails when the service changes.

## Consequences

**What it buys.**

- **A host that runs its own signing service** sends a report to be signed
  where the report says, with nothing leaving its network but what it
  sends there.
- **A field the size of its place.** The service takes a width and a
  height, so the signature fills the box the report drew.
- **A report's data cannot add a field.** A placeholder printed from data
  is refused before anything is sent.

**What it costs.**

- **Two calls, and a multipart body the host builds.** The writer cannot
  give one body to post, as 0072's does.
- **Facts typed by hand.** With no excerpt, a test holds the writer to
  what was read, not to the service's file. A changed API is found by a
  send or by reading again, not by CI.
- **A document refused for `{{`, or for a `{` that ends a line.** A
  report that must print two braces together, or a brace at the end of a
  text or of a line of it, cannot be sent through this writer, though
  0072's sends it; nor one whose code, empty text, unlabelled value or
  metadata holds them, which the PDF does not print as text.
- **The document is not bound to the render.** The writer reads the
  text of the document it is handed. A host that hands over a document
  other than the one the render was drawn from has the wrong text read,
  and a placeholder the PDF prints goes unseen. Hand over the document
  `resolveReport` resolved and the render `renderPdfWithPlaces` drew of
  it, and change neither.
- **No size bound.** The service states none and the writer keeps none,
  so a PDF too large for the service, the host's server or a proxy is
  refused only after it is uploaded.
- **A dependency on report-runtime**, and through it report-core,
  `@formancy/expressions` and uqr, which a host signing through 0072
  alone also installs, for the types alone.
- **Four codes more.** `SigningRefusalCode` gains four codes, after
  0072's: a host with an exhaustive switch over it handles them.
- **Four places.** A position rounded to four places is not the place's
  own digits. What the service stores of them was not read.
- **Licence and trademark** were read for facts, not judged by a lawyer,
  as 0072's were not.
- **1 March 2027.** The writer writes only for envelopes. A host that
  runs an older service, one without `/envelope/create`, cannot use it.

**What it forecloses.**

- Placing a field by a placeholder, which the writer refuses rather than
  writes.

## Alternatives considered

**DocuSeal first.** Not chosen. It needs one call, and its body holds the
PDF. But its reference says a field's area is in pixels while its examples
are fractions of the page, and it names no origin, so a writer would
guess. It stays the next writer, once a running instance has shown its
units.

**Writing the multipart body.** Rejected. Building a multipart body needs
a boundary and the platform's `FormData` or hand-written bytes. The host
has its own HTTP client, and the two parts are all the writer decides.

**Placing fields by placeholders the writer prints.** Rejected. It would
ask the renderer to print text the reader is not meant to see. The
service would then find it by its own reading, and no test of ours could
show where the field landed.

**Leaving the placeholder to the host.** Rejected. It fails open: a host
that does not know of the scan sends a customer's text that adds a
field.

**Refusing only the documented pattern.** Rejected. It is the service's
to widen, and a refusal of `{{` holds whatever it widens to within two
braces.

**Reading the text from the PDF.** Rejected for now. report-documents
reads pages, images and annotations, not text. A text reader is a
larger decision than this writer, and the resolved document holds every
word the PDF prints (0003).

**An excerpt of the OpenAPI file, as 0072 has.** Rejected. The file is
the AGPL server's output and states no licence, and Report copies no
AGPL text into a repository whose packages are not under it.

**Binding the document to the render.** Not chosen. The renderer could
return, beside the PDF's digest, a digest of the document it drew, and
the writer hash the document it is handed and compare. It would catch a
document handed over by mistake. It asks 0071's result for one more
part, and a canonical hash of a resolved document, bytes and all, that
nothing here defines; and, like the PDF's digest, it shows nothing of a
host that builds both by hand. It is the next step if a host is seen to
mix them up.

**A package of its own.** Rejected. Two writers of one input share their
refusals and their tests. A host installs one package for either service.

**A gate that runs the service in Docker.** Not now. It would show that a
payload is accepted and where a field lands. It also costs an image of
an AGPL server, a database and a mail catcher in CI for one writer. It
is the natural form of choice 1 below, if the user wants it in CI.

## Left to the user

1. **A check that sends.** Recommended: once, by hand, before the release
   that ships the writer. Run the service's own image locally, create an
   envelope from the handover starter (0073), and see each field where
   its place is. Record it with its date, as 0072's check is. A CI gate
   only if the user wants one, as above. Made on 21 December 2026 (*The
   check by hand*).
2. **The product pages.** Recommended: the READMEs alone until that
   check has seen one envelope accepted, as 0072 decides for its service.
