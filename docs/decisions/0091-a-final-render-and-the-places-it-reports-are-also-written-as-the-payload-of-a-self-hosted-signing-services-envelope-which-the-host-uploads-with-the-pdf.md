# 0091 — A final render and the places it reports are also written as the payload of a Documenso envelope, the self-hosted signing service's v2 API, by a second pure writer beside 0072's, which the host uploads with the PDF and sends with its own account; a document that prints a placeholder the service would read is refused

- **Status:** proposed. The user asked on 30 November 2026 for a writer
  for a self-hosted signing service as an option beside 0072's, Documenso
  or DocuSeal, and chose Documenso first on 11 December 2026, once their
  APIs were read (*Context*). Two choices are the user's, as in 0072,
  under *Left to the user*: a check that sends to a running service, and
  whether the product pages name it. Built after
  [0072](0072-a-final-render-and-the-places-it-reports-are-written-as-an-envelope-definition-for-a-signing-service-which-the-host-sends-with-its-own-account.md),
  whose package it joins. It extends
  [0071](0071-a-report-marks-where-each-signer-signs-and-dates-and-the-renderer-says-where-each-place-landed-on-the-pdf-it-drew.md),
  whose places now carry their page's size
- **Date:** 2026-12-11
- **Deciders:** Daniel Bacher
- **Verified by:** written at design, before the code. Each test below is
  to be written first and watched failing. This list is then rewritten
  with what was seen, as 0066's is.
  - **The writer.** `@formancy/report-signing`'s
    `envelope-create-payload.test.ts`:
    - Each part is written as this record says, and nothing else.
    - Each position is the place's box as a percentage of its page's
      width or height, rounded to four places, for an A4 page upright
      and turned and an A3 page turned.
    - A place whose box leaves its page is refused, at the edge and one
      hundredth of a point past it.
    - There is one recipient per role, in the order of each role's first
      place, and each role's places are its fields.
    - Each refusal below is tested. Its message names a role and a limit,
      and never a name, an address or an id of the host's.
    - Every length is counted in UTF-16 code units, at the bound and one
      past it, and an astral character counts two.
  - **The placeholder.** `placeholders.test.ts`: a document whose title,
    a paragraph, a table's cell, a page header, a page footer or a chart's
    word prints `{{` is refused, and one that prints `{ {` or `}}` alone
    is written.
  - **The page's size.** 0071's `signing-places.test.ts` holds it: each place
    carries the width and height of the page pdfmake drew it on, A4
    upright and turned, held to the PDF's MediaBox read back by PDF.js.
  - **The API's shapes.** `documenso-shapes.test.ts`: the payload parses,
    and each property, type, enumerated value and bound it writes is one
    of the facts this record lists, typed in that test by hand with the
    address it was read at. No excerpt of the service's files is in the
    repository.
  - **The install gate.** The `signing` host 0072 adds holds this writer
    too, type-checked with neither Node's nor the DOM's types; and the
    Node host writes the handover starter's payload (0073) from a render
    through the packed renderer and parses it.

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
  simpler. But its reference calls a field's area "exact pixel
  coordinates", while its own response examples are fractions of the
  page, such as an `x` of 0.403. It states no origin, and no policy for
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
  `DATE`, "the date the field was completed". `page` is from 1.
  `positionX`, `positionY`, `width` and `height` are numbers from 0 to
  100: "percentage values (0-100) relative to the PDF page", `positionX`
  "from left edge", `positionY` "from top edge". `fieldMeta` is optional.
  A field names its file by `identifier`, which is optional. The fields
  page says a field that names no file goes on the first. No rounding and
  no least size is stated. Answers write each position back as a decimal in
  a string.
- **Placeholders.** "This endpoint automatically scans uploaded PDFs for
  placeholder patterns like `{{signature, r1}}` and creates fields at
  those locations." No switch to turn that off was found.
- **What changes.** API v1, the v2 endpoints for documents and templates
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
  Each has its `page`, and its box as `positionX`, `positionY`, `width`
  and `height`: each the box's side or corner divided by its page's width
  or height, times 100, rounded to four places. On a page up to A3 that
  is within a thousandth of a point. No `fieldMeta` and no `identifier`
  are written, since the envelope holds one file. The field covers the
  box, which a Docusign tab could not (0072).
- **`meta`**: `signingOrder` and `distributionMethod` as the host says,
  each with no default, and `subject` and `message` where it gives them.
  Whether people are mailed is the host's to say each time, as in 0072.
  The date's format and zone are the host's account's: the writer writes
  neither.

**A place's page size comes from 0071.** A percentage needs the page's
size, and the writer reads no PDF. 0071's `renderPdfWithPlaces` therefore
gives each place the width and height of its page, in points, read from
the same page pdfmake drew it on. 0072's writer ignores them.

**It refuses, writing nothing:**

- **What 0072's writer refuses** of a render: a render that reports no
  place, a PDF that is not the one its digest names, and a role and its
  signers out of step.
- **A place off its page**: a box whose right or bottom edge passes its
  page's, which 0071 should never report.
- **A document that prints `{{`** in any run of any block, header,
  footer or chart word: the text the service would scan. `document` is
  the resolved document the render drew. The writer walks its text with
  a walk of its own and refuses any run that holds the two characters
  together, rather than only the pattern documented today, which the
  service may widen.
- **Lengths**, each counted in UTF-16 code units, as 0072 counts them:
  - a title that is empty or past 255;
  - a name that is empty or past 255;
  - an email that is empty or past 254;
  - a subject past 254, and a message past 5,000.
- **Rules chosen here, not the API's**:
  - an email that is not one `@` between two non-empty parts, as in
    0072, rather than the service's own pattern, which is its text;
  - a recipient's `signingOrder` that is not a whole number from 0 to
    100, as 0072 bounds a routing order.

Its messages name a role and a limit, and never a name, an address or an
id.

**Tested without a service.** Four things hold the writer:

- its own tests;
- the facts above, typed by hand in a test with the address each was
  read at;
- the install gate, from a report to the parsed payload;
- 0071's proof that each place, and now its page's size, is what the PDF
  holds.

No file of the service's is copied, so no excerpt is held to a digest as
0072's is. A change to the API shows only in a send (*Left to the user*)
or when the facts are read again, which the record's date says to do
before each release that ships the writer.

**The names.** The function and its files are named by what they write,
"the payload of an envelope's creation", and the service's name is in
none of them, as 0072 keeps Docusign's out. The package's README says the
first time that it writes "the payload of an envelope for the Documenso
API v2". It adds a sentence that Documenso is the name of its owner,
which does not sponsor or endorse Formancy Report, and shows no logo.

**`report-signing` depends on report-runtime** as well as report-spec,
for the resolved document's type that the placeholder walk reads. It
stays with no framework, Node, DOM, network or credential.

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
- **A document refused for `{{`.** A report that must print two braces
  together cannot be sent through this writer, though 0072's sends it.
- **A dependency on report-runtime**, which a host signing through 0072
  alone also installs.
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
   only if the user wants one, as above.
2. **The product pages.** Recommended: the READMEs alone until that
   check has seen one envelope accepted, as 0072 decides for its service.
