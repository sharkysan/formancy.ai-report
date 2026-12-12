# @formancy/report-signing

The Formancy Report envelope writer: it writes a final render, and the
signing places that render reports, as an envelope definition for the
Docusign™ eSignature REST API v2.1 -- the JSON body your application
posts, with its own account, to create an envelope in which each signer
signs and dates where the report says. It takes the result of
`@formancy/report-render-pdf`'s `renderPdfWithPlaces` and the person your
application names for each role, and gives text. It sends nothing, and
holds no account id, no token and no address. Why it is a package of its
own, what it writes part by part, and what it refuses and why, is decision
[0072](../../docs/decisions/0072-a-final-render-and-the-places-it-reports-are-written-as-an-envelope-definition-for-a-signing-service-which-the-host-sends-with-its-own-account.md);
where a report marks its places, and how the renderer says where each
landed, is
[0071](../../docs/decisions/0071-a-report-marks-where-each-signer-signs-and-dates-and-the-renderer-says-where-each-place-landed-on-the-pdf-it-drew.md).
No framework, no Node, no DOM and no network: ES2023's library and
`@formancy/report-spec`, and no `@types/node`.

Docusign is a trademark of Docusign, Inc., which does not sponsor or
endorse Formancy Report.

**Nothing here has sent an envelope.** The body is held by the writer's
tests, by an excerpt of the service's own OpenAPI file, which every
property it writes is a property of, of the type it states, and by the
install gate, which writes the envelope of a render the packed renderer
drew and decodes its document to the very bytes. Whether the eSignature
REST API accepts it, where the service draws each tab within its place,
and what it does to the PDF are not tested: that is a check by hand with
an account, which 0072 leaves to the owner before the release that ships
this package.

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
It cannot see a PDF changed and its digest computed again -- a cover page
added moves every page, and each tab would land where the old pages put
it -- nor a place on a page the PDF does not have, since it reads no PDF. [The guide's section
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

Nothing is written of what it refuses. Each refusal is a `SigningRefusal`
whose `code` is one of `SIGNING_REFUSAL_CODES`, and whose message names a
role and a limit and never a name, an address or an id of yours:

| Code | What it refuses |
| --- | --- |
| `no-place` | A render that reports no place: a preview, or a report that holds none |
| `other-pdf` | A PDF whose SHA-256 is not the digest the render names: one swapped or changed after the render, its digest kept |
| `invalid-render` | A render that is no render: no object, a PDF that is no `Uint8Array`, places that are no array, or a digest that is no string |
| `unmatched-role` | A role a place names that no signer is given for, a signer given for no role, and no signers at all |
| `invalid-place` | A place no final render reports: no object, a signer that is no role, an id that is no identifier or another place's, a mark this writer has no tab for, a page that is no whole number from 1, a page of no width or height, or a box that is no numbers from 0 or reaches past its page's right edge or its foot |
| `invalid-text` | A name, an email or a `clientUserId` that is empty or past `MAX_SIGNER_TEXT`, a document name that is empty, a subject that is empty or past `MAX_EMAIL_SUBJECT`, a message past `MAX_EMAIL_BLURB`, and any of them that is no string or holds a lone surrogate |
| `invalid-email` | An email that is not one `@` between two parts that are not empty |
| `invalid-routing-order` | A `routingOrder` that is not a whole number from 1 to `MAX_ROUTING_ORDER`, written in digits without a leading zero |
| `invalid-status` | A status that is neither `created` nor `sent` |
| `too-many-signers` | More roles than `MAX_SIGNERS`, the most recipients an envelope holds |
| `too-large` | A body past `MAX_ENVELOPE_BYTES` of UTF-8, which a PDF of about 26 MB reaches |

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

## What it costs

- **Time and memory.** Writing the body of a PDF of about 26 MB, the
  largest the bound admits beside a document name of 9 characters, a
  subject of 11 and two signers of short texts, took about 0.5 s, of which
  hashing the PDF about 0.18 s, and held about 100 MiB more on the heap
  while it ran (Node 24.21, Windows 11, an x64 desktop, 12 December 2026,
  three runs).
- **The digest is no seal.** It shows that the PDF is the one the render
  named, not that the places were read from it: a host that changes both
  is not seen.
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

It depends on `@formancy/report-spec` alone, for the PDF's digest, the
rules a place's role and id are held to, and the type of its mark.

**Licence.** Source-available, not open source: see
[`LICENSE.md`](../../LICENSE.md).
