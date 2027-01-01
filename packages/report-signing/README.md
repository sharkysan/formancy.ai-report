# @formancy/report-signing

The Formancy Report envelope writers: each writes a final render, and the
signing places that render reports, as what a signing service takes to
create an envelope in which each signer signs and dates where the report
says. `envelopeDefinition` writes an envelope definition for the
Docusign™ eSignature REST API v2.1 -- the JSON body your application
posts, with its own account. `envelopeCreatePayload` writes the payload
of an envelope for the Documenso API v2, a signing service you may run
yourself -- the JSON part your application uploads beside the PDF, with
its own key. Each takes the result of `@formancy/report-render-pdf`'s
`renderPdfWithPlaces` and the person your application names for each
role: the first gives the body as text, the second `{ payload, pdf }`,
the payload as text and the render's very bytes. They send nothing, and hold no account id, no key,
no token and no address. Why the first is a package of its own, what it
writes part by part, and what it refuses and why, is decision
[0072](../../docs/decisions/0072-a-final-render-and-the-places-it-reports-are-written-as-an-envelope-definition-for-a-signing-service-which-the-host-sends-with-its-own-account.md);
the second, beside it, is
[0091](../../docs/decisions/0091-a-final-render-and-the-places-it-reports-are-also-written-as-the-payload-of-a-self-hosted-signing-services-envelope-which-the-host-uploads-with-the-pdf.md);
where a report marks its places, and how the renderer says where each
landed, is
[0071](../../docs/decisions/0071-a-report-marks-where-each-signer-signs-and-dates-and-the-renderer-says-where-each-place-landed-on-the-pdf-it-drew.md).
No framework, no Node, no DOM and no network: ES2023's library,
`@formancy/report-spec`, and `@formancy/report-runtime` for the type of
the document the second reads, and no `@types/node`.

Docusign is a trademark of Docusign, Inc., which does not sponsor or
endorse Formancy Report. Documenso is the name of its owner, which does
not sponsor or endorse Formancy Report.

**No test here sends an envelope**, to either service. The body is
held by the writer's tests, by an excerpt of the service's own OpenAPI file, which every
property it writes is a property of, of the type it states, and by the
install gate, which writes the envelope of a render the packed renderer
drew and decodes its document to the very bytes. Whether the eSignature
REST API accepts it, where the service draws each tab within its place,
and what it does to the PDF are not known: no envelope has been sent to
it, the check by hand with an account, which 0072 placed before this
release, having been put off. The payload is held by its writer's tests,
by the facts read of the service's OpenAPI file and documentation, typed
by hand in a test with the address each was read at, and by the install
gate, which writes the payload of a render the packed renderer drew. One
was sent by hand on 21 December 2026, as 0091 asks, to the service's
own image, v2.23.1, run locally, which accepted a starter's payload as a
draft and drew each field on its place; another version of the service
is known only once a person sends one again.

## Write an envelope

```ts
import { renderPdfWithPlaces } from '@formancy/report-render-pdf'
import { envelopeDefinition, SigningRefusal } from '@formancy/report-signing'

const signable = await renderPdfWithPlaces(resolution.document, { maxPages: 50 })
const body: string = envelopeDefinition({
  render: signable,
  signers: {
    supplier: { name: 'Anna Muster', email: 'anna.muster@example.com', routingOrder: '1' },
    customer: { name: 'Beat Kunde', email: 'beat.kunde@example.com', routingOrder: '2', clientUserId: 'customer-0042' },
  },
  documentName: 'Quotation Q-2026-0042.pdf',
  emailSubject: 'Please sign quotation Q-2026-0042',
  status: 'created',
})
```

Your application posts `body` as it is to
`/restapi/v2.1/accounts/{accountId}/envelopes`, on the base URI of its
account, under its own token. Hand the render over as
`renderPdfWithPlaces` returned it: never change its PDF, and never compute
its digest. The writer refuses a PDF whose SHA-256 is not the render's
digest, which shows that the bytes are the ones the render named, so a PDF
swapped or changed after the render while its digest is kept is refused.
It then refuses a PDF that does not hold the binding of the places the
render reports ([0151](../../docs/decisions/0151-a-final-render-of-named-signing-places-writes-their-binding-into-the-pdf.md)):
places swapped while the PDF and its digest were kept are refused
`unbound-places`. It cannot see a PDF rewritten with its marks and its
digest computed again -- a cover page added moves every page, and each
tab would land where the old pages put it -- nor a place on a page the
PDF does not have, since it reads no PDF. [The guide's section
8](../../docs/getting-started.md#8-write-the-quotations-envelope-for-signing)
renders a quotation with three places and writes its envelope, and the
install gate runs it.

What the body holds:

- **One document**: the PDF in base64, `documentId` `"1"`, the name you
  give and `fileExtension` `"pdf"`.
- **One signer for each role** a place names, `recipientId` `"1"`
  onwards in the order of the role's first place, with the `name`, the
  `email`, the `routingOrder` and, where you give one, the `clientUserId`
  you give for that role. A `clientUserId` makes the signer embedded, and
  knowing who they are is then your application's.
- **A tab for each place**: a Sign Here tab where the place's mark is
  `signature`, a Date Signed tab where it is `date`, on the place's page
  at its box's top-left corner rounded to the nearest whole point, as
  text, labelled with the place's id. No scale, no size, no font and none
  of the adjustments the API's reference recommends: a Sign Here tab's
  size is not stated, and a Date Signed tab's is in pixels.
- **The subject**, **the message** where you give one (`emailBlurb`), and
  **the status**, `created`, a draft, or `sent`, sent once it is created,
  which you say every time.

## What it refuses

Nothing is written of what either writer refuses. Each refusal is a
`SigningRefusal` whose `code` is one of `SIGNING_REFUSAL_CODES`, and whose
message names a role, a part of the document and a limit and never a
name, an address, an id or a text of yours. Both writers refuse a render,
its places and its signers by the same checks; the codes below the
envelope's are the payload's alone, and the payload's texts are bounded
by `MAX_PAYLOAD_TITLE`, `MAX_PAYLOAD_NAME`, `MAX_PAYLOAD_EMAIL`,
`MAX_PAYLOAD_SUBJECT` and `MAX_PAYLOAD_MESSAGE`, as `invalid-text`:

| Code | What it refuses |
| --- | --- |
| `no-place` | A render that reports no place: a preview, or a report that holds none |
| `other-pdf` | A PDF whose SHA-256 is not the digest the render names: one swapped or changed after the render, its digest kept |
| `unbound-places` | A PDF that does not hold the binding of the places the render reports: the places were not read from those bytes |
| `unbound-document` | The payload's: a PDF that does not hold the binding of the document the writer was given |
| `invalid-render` | A render that is no render: no object, a PDF that is no `Uint8Array`, places that are no array, or a digest that is no string |
| `unmatched-role` | A role a place names that no signer is given for, a signer given for no role, and no signers at all |
| `invalid-place` | A place no final render reports: no object, a signer that is no role, an id that is no identifier or another place's, a mark the writer has no tab or field for, a page that is no whole number from 1, a page of no width or height, or a box that is no numbers from 0 or reaches past its page's right edge or its foot; and the payload's, a box on a page so large that its edges in percent are no numbers |
| `invalid-text` | A name, an email or a `clientUserId` that is empty or past `MAX_SIGNER_TEXT`, a document name that is empty, a subject that is empty or past `MAX_EMAIL_SUBJECT`, a message past `MAX_EMAIL_BLURB`, and any of them that is no string or holds a lone surrogate |
| `invalid-email` | An email that is not one `@` between two parts that are not empty |
| `invalid-routing-order` | A `routingOrder` that is not a whole number from 1 to `MAX_ROUTING_ORDER`, written in digits without a leading zero |
| `invalid-status` | A status that is neither `created` nor `sent` |
| `too-many-signers` | More roles than `MAX_SIGNERS`, the most recipients an envelope holds |
| `too-large` | A body past `MAX_ENVELOPE_BYTES` of UTF-8, which a PDF of about 26 MB reaches |
| `invalid-signing-order` | The payload's: an envelope's order that is neither `PARALLEL` nor `SEQUENTIAL`, or a signer's `signingOrder` that is not a whole number from 0 to `MAX_PAYLOAD_SIGNING_ORDER` |
| `invalid-distribution` | The payload's: a distribution that is neither `EMAIL` nor `NONE` |
| `invalid-document` | The payload's: a document that is not one the runtime resolves -- no object, no body, page header, page footer or title, or holding what is no plain data |
| `placeholder` | The payload's: a document any of whose texts holds two opening braces together, or one that ends the text or a line of it, white space aside, which the service would read as a placeholder |
| `other-places` | Places whose SHA-256 is not the places digest the render names: a place moved after the render, its PDF digest kept |

`MAX_ENVELOPE_BYTES` is `MAX_REQUEST_BYTES`, the most the API takes in one
request, headers and all, less `HEADER_HEADROOM_BYTES`, 64 KiB kept for
the request's headers, your token among them, which the writer never
sees: a room chosen here, not measured against any request.

Every length is counted in UTF-16 code units, an astral character two:
the API does not say what it counts, and a string within 100 code units is
within 100 in code units or in code points. The email rule, the routing
order's bound and the refusal of a lone surrogate are this package's, not
the API's.

A mark is mapped to its tab by a table typed by every mark report-spec
has, so a mark report-spec adds does not compile here until it is given a
tab, and a mark the table lacks at run time is refused rather than
written as another's tab.

## Write the payload of an envelope's creation

```ts
import { resolveReport } from '@formancy/report-runtime'
import { renderPdfWithPlaces } from '@formancy/report-render-pdf'
import { envelopeCreatePayload } from '@formancy/report-signing'

const resolution = resolveReport(handover, data, { mode: 'final', parameters: {}, creationDate: new Date().toISOString(), images })
if (!resolution.ok) throw new Error('the handover was refused')
const signable = await renderPdfWithPlaces(resolution.document, { maxPages: 10 })
const { payload, pdf } = envelopeCreatePayload({
  render: signable,
  document: resolution.document,
  signers: { owner: { name: 'Erika Eigentümerin', email: 'erika@owner.example', signingOrder: 1 } },
  title: 'Wohnungsübergabe Beispielweg 14',
  signingOrder: 'SEQUENTIAL',
  distribution: 'EMAIL',
})
```

Your application posts `payload`, as the part `payload`, and `pdf`, as the
part `files`, as one `multipart/form-data` request to `/envelope/create`
under `/api/v2` on the service's address or your own, its key in the
`Authorization` header, and asks the service to distribute the envelope by
the id it is answered. The writer builds no multipart body: your HTTP
client does.

**Hand over the document the render was drawn from.** The service scans
the PDFs it is given for placeholders and places a field at each, so a
customer's text that printed two braces would give a signer a field the
report never placed. The writer reads every text of `document` and
refuses one that holds two opening braces together, or one that ends the
text or a line of it, white space aside, after which what prints next
may begin with one. It
reads the document you hand it, and nothing shows that it is the one the
render was drawn from: hand over the document `resolveReport` resolved
and the render `renderPdfWithPlaces` drew of it, and change neither, or a
placeholder the PDF prints goes unseen. It refuses too a text the PDF
does not print as text -- a code's payload, a table's empty text where it
has rows, a value whose labels are off, a pie's value, the document's
title -- and cannot see an image's pixels, nor whether the service joins
two braces across a space on one line, or where the renderer wraps a
line.

What the payload holds:

- **The title** you give, and the type `DOCUMENT`.
- **One recipient for each role** a place names, in the order of the
  role's first place, a `SIGNER` with the `email`, the `name` and the
  `signingOrder` you give for that role.
- **A field for each place**: a `SIGNATURE` field where the place's mark
  is `signature`, a `DATE` field where it is `date`, on the place's page
  of the first file, `identifier` 0, covering its box: each edge in
  percent of its page from the top-left corner, rounded to four places.
- **The envelope's signing order and distribution**, which you say every
  time, and the subject and the message where you give them.

No size is bounded: the service states none, so a PDF too large for it,
for your server or for a proxy before it is refused only after it is
uploaded.

## What it costs

- **Time and memory.** Writing the body of a PDF of about 26 MB, the
  largest the bound admits beside a document name of 9 characters, a
  subject of 11 and two signers of short texts, took about 0.5 s, of which
  hashing the PDF about 0.18 s, and held about 100 MiB more on the heap
  while it ran (Node 24.21, Windows 11, an x64 desktop, 12 December 2026,
  three runs).
- **The digest is no seal.** It shows that the PDF is the one the render
  named. The places and, for the payload, the document are bound to those
  bytes by marks the renderer wrote (0151); a host that rewrites the PDF,
  the marks and the digest is not seen.
- **A brace refused.** A report whose texts put two opening braces
  together, or end a text or a line of it with a brace, has no payload,
  though it has an envelope.
- **Four codes more.** `SigningRefusalCode` holds the payload's four
  codes after the envelope definition's: a switch over it that is
  exhaustive handles them.
- **An email for every signer.** The payload's writer refuses an empty
  name or email, which the API admits, so a recipient who signs by a
  link alone, under `NONE`, with no email, cannot be written.
- **The whole PDF goes to the service**, every name it prints among it,
  to be kept where your account's data centre is.
- **A completed document is signed under the service's certificate**, not
  yours.

## What it does not do

It sends nothing and reads no answer. It writes no anchor tab, no
recipient view, no template, no webhook and no other version of the API
than v2.1 as read at one commit of its OpenAPI file, which 0072 names. A
PDF of more than about 26 MB is sent another way, which it does not
write.

The payload's writer writes no multipart body, no call to distribute, no
field's options, no template and no placeholder, and writes for
`/envelope/create` alone, as its facts were read on 11 and 12 December
2026, which 0091 names.

It depends on `@formancy/report-spec`, for the PDF's digest, the rules a
place's role and id are held to, and the type of its mark, and on
`@formancy/report-runtime`, for the type of the document the payload's
writer reads, whose code it imports nothing of.

**Licence.** Source-available, not open source: see
[`LICENSE.md`](../../LICENSE.md).
