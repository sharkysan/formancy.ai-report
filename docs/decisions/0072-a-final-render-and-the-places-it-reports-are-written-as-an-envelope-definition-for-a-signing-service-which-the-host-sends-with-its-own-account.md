# 0072 — A final render and the places it reports are written as an envelope definition for the Docusign™ eSignature REST API v2.1, by a pure writer of its own, which the host sends with its own account

- **Status:** accepted. The user accepted every recommendation under
  *Left to the user* on 17 November 2026 ("do it, word first"): one check
  by hand in the service's developer environment, the user's, before the
  release that ships the writer, and the product pages naming the service
  only after that check has seen one envelope accepted. Numbered while
  0067, 0068 and 0069 were held by branches not yet merged; 0069 is held
  still, for a workbook's export. It writes what
  [0071](0071-a-report-marks-where-each-signer-signs-and-dates-and-the-renderer-says-where-each-place-landed-on-the-pdf-it-drew.md)
  reports, and stands beside the roadmap's signed PDF, which it leaves
  where it is. Built on 12 December 2026: what the build read where this
  record was silent, and the details it read otherwise, are under *What
  the build read*, at the end of the decision. Extended by
  [0091](0091-a-final-render-and-the-places-it-reports-are-also-written-as-the-payload-of-a-self-hosted-signing-services-envelope-which-the-host-uploads-with-the-pdf.md),
  proposed and built on 12 December 2026, which writes the same render's
  places as a self-hosted service's envelope payload in this package,
  moves this writer's checks on a render, its places and its signers into
  modules both writers share, its messages word for word, adds four codes
  after its own to `SIGNING_REFUSAL_CODES`, and adds report-runtime to
  the package's dependencies, for its types. The check by hand was put
  off by the user on 21 December 2026 ("docusign not work atm, assume
  that it is working"), the developer environment not working for the
  user that day, and the release that ships the writer went ahead
  without it: no envelope has been sent to the service, the check stays
  open, and no product page names the service until it is made (*The
  check by hand, put off*, after *What the build read*).
- **Date:** 2026-11-17
- **Deciders:** Daniel Bacher
- **Verified by:** each test below was written before the code it holds
  and watched failing on 12 December 2026, under Node 24 on Windows 11.
  - **The writer.** The new package's `src/envelope-definition.test.ts`:
    each part of a lease's envelope exactly, three places of two roles on
    two pages, and the message and the `clientUserId` left out where not
    given; every corner rounded to the nearest whole point, half a point
    up and just under it down, at the page's origin and its far corner;
    one recipient per role numbered from 1 in the order of the role's
    first place, a later role's place before an earlier role's second
    among them, and a role that only dates given no Sign Here list; the body JSON text whose one document decodes to the very
    bytes, at each length modulo three and at 100,003 bytes; each bound,
    a name, an email, a `clientUserId`, a subject and a message, written
    at itself and refused one past it, counted in UTF-16 code units, an
    astral character counting two; a `routingOrder` of `"1"`, `"37"` and
    `"100"` written and `"0"`, `"01"`, `"101"`, `" 1"`, `"1 "`, `"1.0"`,
    `"-1"`, `"+1"`, `""`, `"1e2"` and an Arabic-Indic one refused; every
    refusal below by its code, its message naming a role and a limit and
    quoting none of the host's names, addresses, ids, texts, places' ids
    or keys of `signers` no place names; and a body of exactly 35,651,584
    less 65,536 bytes written and one byte more refused, its subject
    holding a character of each UTF-8 length past one byte. Against a
    writer that threw, 45 of its 46 cases failed, all but the excerpt's
    source. Each was then broken on purpose and
    watched failing: positions truncated rather than rounded failed the
    parts and the rounding; lengths counted in code points failed the
    five bounds; a bound one byte higher failed the body's; a piece of
    base64 one byte off a multiple of three failed the very bytes and the
    body; a message quoting the value failed the five bounds; an astral
    character counted as three bytes of UTF-8 failed the body's; and an
    empty Sign Here list written failed the recipients'.
  - **After a review, 12 December 2026.** Fourteen cases were added and
    one changed, a signer given for no role now under a key of the host's
    own, and the fifteen watched failing against the writer as first
    built, each for its own reason: a box past its page's right edge, past
    its foot, at a thousand million million points, on a page of no width,
    and a box of a width of no number were written; a place with no box, a place that is
    `null`, `signers: null`, a PDF that is a plain array and places that
    are no array threw a `TypeError`, not a `SigningRefusal`; a digest
    that is no string was refused as `other-pdf` rather than
    `invalid-render`; a key of `signers` no place names was quoted; the
    `other-pdf` message said the places were read from other bytes; the
    bound's constants were not there. The case that holds that message
    pins as well what the digest cannot see, a PDF changed with its digest
    computed again and a place on page 99,999, both written, before the
    change as after. `src/marks.test.ts` runs the writer against a report-spec
    whose `SIGNING_MARKS` has a third mark, `initials`: the writer as
    first built wrote it as a Date Signed tab, and the case failed; the
    writer's table typed by every mark is what refuses it now. With
    `initials` written into report-spec's built declarations, the writer
    failed to compile, the table lacking it. A place whose mark is
    `toString` is refused as `invalid-place`, and threw a `TypeError` with
    the table read without asking for its own key. Each case passed after
    the change, as did every case before it. A render that is `null`, added for
    the one branch coverage found unreached, is refused as
    `invalid-render`, and threw a `TypeError` with that check taken out.
  - **The API's shapes.** `src/openapi.test.ts` holds the excerpt's
    recorded source, the repository, the commit, the file and its SHA-256
    the excerpt's own `source` names, which are those under *What the
    service takes*, its Swagger version, its `info.version`, its host and
    its base path, and the create route's body being an
    `envelopeDefinition`; every property the writer writes, walked from
    the lease's envelope through the excerpt's `$ref`s, a property of its
    definition of the type the excerpt states, the excerpt holding those
    properties and no other; and a body of five wrong shapes found, each
    at its path. It failed on a recorded digest changed by one character.
    It holds the MIT notice beside the excerpt, `fixtures/openapi/LICENSE`,
    by its SHA-256, and failed with the file taken away. That the
    excerpt's properties are the file's is held by review, not by a test:
    on 12 December 2026 a reviewer fetched the file and its LICENSE at
    commit `22a381c4e956b7cd18fb61a98590e859225df717`, matched both
    SHA-256s, found no difference between every property of the excerpt
    and the file's once descriptions were left out, and matched the route,
    its `operationId` and its body parameter.
  - **The install gate.**
    - **A host of its own**, `signing`, holding the packed writer and
      report-spec and nothing else, type-checked with ES2023's library
      alone, neither Node's types nor the DOM's, `skipLibCheck` off,
      everything it exports bundled for a browser
      (`scripts/install-fixture/signing.ts`); `scripts/install-hosts.test.mjs`
      holds its plan, and four of its cases failed before the host was
      planned.
    - **The Node host, end to end**, `scripts/install-fixture/envelope-definition.ts`:
      0071's lease of two signers drawn through the packed
      `renderPdfWithPlaces`, its result passed as the writer's
      `RenderWithPlaces` with `skipLibCheck` off, its envelope written by
      the packed writer and parsed, its one document decoded to the very
      bytes and each tab at its place's page and rounded corner under the
      signer given for its role, and its preview refused as `no-place`,
      quoting no signer.
    - **The tarball.** The `signing` host's last step,
      `scripts/install-fixture/packed-files.mjs`, fails a tarball holding
      any file beside its manifest, its README, its licence files and its
      `dist/`. It was watched failing on the gate's first run, when the
      licence files had not been copied in, and on the package packed
      with `fixtures` added to its `files`, naming both files of the
      excerpt.
    - **The guide's section 8**, the quotation accepted by two signers
      and its envelope written, is compiled with section 2's program and
      run, its three lines held, as 0015 holds the guide.

## Context

The request: "add the option for a digital signature using docu sign".
0071 says where each place landed on the PDF. A host that signs through
the service needs that said in the service's terms.

**What the service takes** was read on 17 November 2026 in its public
documentation:

- its reference for
  [Envelopes:create](https://developers.docusign.com/docs/esign-rest-api/reference/envelopes/envelopes/create/);
- its pages on [tabs](https://developers.docusign.com/docs/esign-rest-api/esign101/concepts/tabs/)
  and on [fixed positioning](https://developers.docusign.com/docs/esign-rest-api/esign101/concepts/tabs/fixed/);
- its [rules and limits](https://developers.docusign.com/docs/esign-rest-api/esign101/rules-and-limits/);
- [going live](https://developers.docusign.com/docs/esign-rest-api/go-live/);
- its OpenAPI file, MIT-licensed,
  [`esignature.rest.swagger-v2.1.json`](https://github.com/docusign/OpenAPI-Specifications),
  at commit `22a381c4e956b7cd18fb61a98590e859225df717`. Its last change
  was on 24 June 2026, its `info.version` is "v2.1", and its SHA-256 is
  `77f1998c313d69701eca52cb80e860c2a4b7e97bdceea11fd0427f9405f06c2e`.

What those say:

- **An envelope** is created by `POST /restapi/v2.1/accounts/{accountId}/envelopes`,
  on the account's base URI.
  - **Where the account is kept.** The base URI is the account's data
    centre, "for example, CA, NA2, or EU". It is read from "the
    `base_uri` in the response of a call to the `/oauth/userinfo`
    endpoint".
  - **Its definition** holds `emailSubject`, `documents`, `recipients`
    and `status`. The subject is "limited to 100 characters ... It is an
    error if the text is longer". The status is `created`, "a draft. It
    can be modified and sent later", or `sent`, sent "after the envelope
    is created".
- **A document** is `documentBase64`, `documentId` ("used by tabs to
  determine which document they appear in"), `name`, and `fileExtension`,
  which is required for a document that is not a PDF.
- **A signer** has:
  - `name`: "The full legal name", at most 100 characters, always set;
  - `email`: at most 100;
  - `recipientId`: "either an integer or a GUID", unique in the envelope;
  - `routingOrder`: a string, with no bound stated;
  - `clientUserId`: this makes the signer embedded, and "Authenticating
    the user is the responsibility of your app";
  - `tabs`.
  The file does not say what a character is counted in.
- **A Sign Here tab** (`signHereTabs`) and **a Date Signed tab**
  (`dateSignedTabs`):
  - **Where.** Each names `documentId`, `pageNumber`, `xPosition` and
    `yPosition`, all strings: "Docusign uses 72 DPI when determining
    position. Required. Must be an integer. May be zero."
  - **The units and the origin.** The fixed positioning page says
    positions are "measured in units of points. A point is 1/72nd inch",
    "from the left side of the document" and "from the top of the
    document". It says "Round ... to the nearest whole integer", and that
    "you cannot specify a negative `xPosition` or `yPosition`".
  - **The sizes.** A Sign Here tab's `height` and `width` are "Not
    applicable to Sign Here tab", and it may be scaled by `scaleValue`,
    0.5 to 2.0. A Date Signed tab's `width` and `height` are "in pixels",
    integers. Its `font` and `fontSize` come from the service's own lists.
  - **The recommended adjustments.** The reference recommends "adjusting
    `xPosition` and `yPosition` coordinates by (+1, -7)" for a Sign Here
    tab, and "(-3, -2)" for a Date Signed one, "to improve the tab's
    position".
- **A tab may instead be anchored** to a string the service finds in the
  document's text.
- **Limits.** "32 MB per upload when using the API". "The maximum request
  size for an incoming HTTP request is between 35 and 36 MB (35651584
  bytes)". "A maximum of 100 recipients". 3,000 calls an hour by default.
- **Going live.** "Each integration key in the production environment must
  belong to a paid or partner production Docusign account". An
  integration may be promoted automatically, or held for the service's
  review, which it may fail.

**What a completed document carries.** This was read in the service's
[community](https://community.docusign.com/esignature-171/signature-verification-5269)
and its [developer blog](https://www.docusign.com/blog/developers/how-to-certify-your-documents-using-docusign-electronic-seal-api),
not in its API reference, and not seen on a document here. A document
completed through the service carries the platform's own seal, a
certificate in its signature properties. Signatures under a signer's own
certificate need the service's standards-based signatures, a module on
the account.

**The name**, read the same day.

- **The general usage guidelines**
  ([trademark-general](https://www.docusign.com/en-gb/IP/trademark-general)):
  - **What may be done.** "Use Docusign's Word Marks to refer to (e.g.
    identify) an associated Docusign product or service". "Use the
    appropriate trademark symbol (™ or ℠ or ®) the first time Docusign's
    Word Marks appear in text", with a generic term after the word mark.
  - **What may not.** Never "Incorporate" a word mark "into any other
    trademark, logo, company name, product name" or domain. Never use one
    in "a way that suggests or implies partnership, sponsorship or
    endorsement". Never use one "as a noun, as a verb or in the
    possessive".
  - **No legend** is required.
  - **Integrations.** A party that does what the page calls
    "develop/support an integration with Docusign services" is referred
    to the Developer Terms and Conditions
    and to the Brand Asset License, which a logo needs. The rest of that
    paragraph was read only as a summary of the page, not word for word.
- **The partner marketing guidelines**
  ([partner-marketing-guidelines](https://www.docusign.com/legal/partner-marketing-guidelines)),
  read whole, govern a partner. They open "As a DocuSign Partner, you may
  wish to advertise our joint product offerings". The approval they ask
  for, "Any partner marketing material that relates to DocuSign must be
  approved by `partnermarketing@docusign.com`", is a partner's. Formancy
  Report is no partner.
- **The registration.** The company's
  [intellectual property page](https://www.docusign.com/IP) lists no
  marks. The word mark DOCUSIGN was seen registered in the United States
  only in third-party copies of the USPTO's record that a search returned
  (Registration No. 2939871), not in the USPTO's own. "Docusign
  eSignature" was found registered nowhere that was searched.

**What Report has.** Nothing in a package reaches the network or holds a
credential: a host sends. The roadmap's "signed PDF" is not built: a
final render signed (PAdES) with a key the host holds.
[formancy.ai 0003](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0003-open-core-line.md)
names e-signature among what is sold.

## Decision

**The writer is a package of its own, `@formancy/report-signing`.** It has
no framework, no Node, no DOM, no network and no credential. It depends on
report-spec alone, for `assetDigest`. It declares the render it takes as a
type of its own, `{ pdf, places, digest }`, which the result of 0071's
`renderPdfWithPlaces` fits. The install gate holds the two together with
`skipLibCheck` off.

Its one function, `envelopeDefinition({ render, signers, documentName,
emailSubject, emailBlurb?, status })`, returns the request body as JSON
text, which a host posts as it is:

- **`documents`**: one document. `documentId` is `"1"`, the name is the
  one the host gives, `fileExtension` is `"pdf"`, and `documentBase64` is
  the PDF.
- **`recipients.signers`**: one for each role a place names. Each has a
  `recipientId` from `"1"` onwards, in the order of each role's first
  place. The host gives its `name`, its `email`, its `routingOrder` and,
  where it gives one, its `clientUserId`.
- **Each signer's `tabs`**:
  - a `signHereTabs` entry for each of its places of mark `signature`;
  - a `dateSignedTabs` entry for each of mark `date`.
  Each entry has `documentId` `"1"` and its `pageNumber`. Its `xPosition`
  and `yPosition` are the box's top-left corner, rounded to the nearest
  whole point, as strings. Its `tabLabel` is the place's id. The writer
  writes no `scaleValue`, no font, no size, no `width` and no `height`,
  and none of the recommended adjustments. A Date Signed tab's size is
  "in pixels", and what a pixel is on a PDF's page is not said in what
  was read.
- **`emailSubject`**, **`emailBlurb`** where it is given, and **`status`**:
  `created` or `sent` as the host says, with no default. Whether people
  are mailed is the host's to say each time.

**It refuses, writing nothing:**

- **A render that reports no place**: a preview, or a report that holds
  none.
- **Another render's PDF**: a PDF whose SHA-256 is not the digest the
  render names.
- **A role and its signers out of step**: a role a place names that no
  signer is given for, and a signer given for no role.
- **Lengths**, each counted in UTF-16 code units. The API does not say
  what it counts. Code units are never fewer than code points, so a
  string the writer admits is within 100 by either count.
  - a name, an email or a `clientUserId` that is empty or past 100;
  - a subject that is empty or past 100, and a blurb past 10,000.
- **Rules chosen here, not the API's**:
  - An email that is not one `@` between two non-empty parts.
  - A `routingOrder` that is not a whole number from 1 to 100 written
    without a leading zero. The API states no bound, and 100 is the most
    recipients an envelope holds.
- **The API's limits**: more than 100 signers, and a body past 35,651,584
  bytes of UTF-8.

Its messages name a role and a limit, and never a name, an address or an
id. It sends nothing. It holds no account id, no token and no base
address, and it reads no answer.

**Tested without an account.** Four things hold the writer:

- its own tests;
- a test that holds every property it writes to its definition in an
  excerpt of the service's OpenAPI file;
- the install gate's hosts, end to end from a report to the decoded
  envelope;
- 0071's proof on the PDF that each place is where the envelope says.

The excerpt holds the definitions the writer writes and nothing else. It
is cut from the commit above, with the MIT notice beside it and the
digest of the file it was cut from. It lives in the package's test
fixtures, outside its manifest's `files`, so that no tarball carries it.
As code no package ships, it is held by review (0006).

What a send would show is not tested: that the service accepts the
envelope, where it draws its tab in the place, and what it does to the
PDF.

**The name and the words.**

- **In the code.** The package, its function, its files and its types
  are named by what they do. The service's mark is in none of them.
- **First use.** The package's README and Report's say, the first time,
  that it writes "an envelope definition for the Docusign® eSignature
  REST API v2.1". "eSignature REST API" is the API's own name, and "REST
  API" the generic term. The ® is written once the word mark's
  registration is checked in the USPTO's own records. ™ is written
  until then, and where the check finds none, as in this record's title.
- **After that**, the mark comes only before its generic term, never as
  a noun, a verb or a possessive.
- **The legend.** A sentence says that Docusign is a trademark of
  Docusign, Inc., which does not sponsor or endorse Formancy Report. It
  names no other mark.
- **No logo**: that needs the Brand Asset License.

**The Studio** offers no envelope, and sends nothing. Its policy refuses
every connection (0051).

**Beside the roadmap's signed PDF.** Both are kept: the signed PDF later,
and unchanged.

- A render sent through the service is signed there, under the service's
  certificate.
- A render signed with the host's own key is the roadmap's item. That
  needs a key the host hands over, and a PDF written again around the
  signature.

Whether one render may be both is that record's to decide.

**What the build read.** Where this record was silent the build took the
reading that refuses. Where it read a detail otherwise than the record
-- the excerpt's notice above all -- it says why. The writer's details
are held by `envelope-definition.test.ts` and `marks.test.ts`, the excerpt's by
`openapi.test.ts`, the tarball's by `packed-files.mjs` and the guide's by
the install gate; the notice and the mark are held by review.

- **Refusals the record did not list.** A document name that is empty,
  and any text the host gives that is no string or holds a lone
  surrogate, are `invalid-text`: a lone surrogate has no UTF-8, so the
  body's bytes could not be counted. The render is a type a host may
  build by hand, so each part of it is held before anything is read from
  it. A render that is no object, or whose PDF is no `Uint8Array`, whose
  places are no array or whose digest is no string, is `invalid-render`. A place no final render
  reports is `invalid-place`: no object, a signer that is no field key,
  an id that is no identifier or another place's, a mark the writer has
  no tab for, a page that is no whole number from 1, a page of no width
  or height, or a box that is no numbers from 0 or reaches past its
  page's right edge or its foot, so that a corner of a thousand million
  million points is refused. No `signers` at all is `unmatched-role`. A
  key of `signers` that no place names is `unmatched-role` too, and its
  message quotes it in neither case, a field key or not: the key is the
  host's, and may be a person's name or a customer's number.
- **report-spec for more than `assetDigest`.** The place's role and id
  are held by report-spec's own `isFieldKey` and `isIdentifier`, the rules
  the format holds them to, not copies. Its mark is mapped to its list of
  tabs by a table typed `Record<SigningMark, ...>`, report-spec's type,
  so a mark report-spec adds fails to compile here until it is given a
  tab, and a mark the table lacks at run time -- a writer built against
  one release of report-spec and run against a later one -- is refused as
  `invalid-place`, never written as another mark's tab.
- **The render carries its pages' and boxes' sizes.** A place is typed
  with its page's `pageWidth` and `pageHeight` and its box's `width` and
  `height`, which 0071's result carries, so that its box is held to its
  page. Its page is not held to the PDF's pages, which the writer does
  not read: a place on page 99,999 of a PDF of one page is written.
- **The shapes the record left open.** `signers` is keyed by role, each
  `{ name, email, routingOrder, clientUserId? }`. A refusal is a
  `SigningRefusal`, its `code` one of `SIGNING_REFUSAL_CODES`: `no-place`,
  `other-pdf`, `invalid-render`, `invalid-place`, `unmatched-role`,
  `invalid-text`, `invalid-email`, `invalid-routing-order`,
  `invalid-status`, `too-many-signers` and `too-large`. The bounds are
  exported, `MAX_ROUTING_ORDER` among them as the rule chosen here. A role
  with no place of one mark has no list of that mark's tabs, rather than
  an empty one; an empty message is written, since the API bounds it and
  does not require it.
- **The body's bound leaves room for the headers.** The service's
  35,651,584 bytes are a request's, headers and all, and the bearer token
  among them is the host's, which the writer never sees. It keeps
  `HEADER_HEADROOM_BYTES`, 65,536, for them, a room chosen here and not
  measured against any request, and refuses a body past
  `MAX_ENVELOPE_BYTES`, `MAX_REQUEST_BYTES` less that room, derived and
  not typed.
- **What the digest shows.** The record calls the PDF it refuses another
  render's. The digest shows less: that the PDF's bytes are the ones the
  render's digest names, so a PDF swapped or changed after the render
  while its digest is kept is refused. Both come from one object a host
  may build, so a host that changes the PDF and computes its digest again
  is not seen, and the places are not shown to have been read from the
  bytes sent. The READMEs and the guide say to hand the render over as
  `renderPdfWithPlaces` returned it, never to change its PDF and never to
  compute its digest.
- **The order of the checks.** The status, the texts, the render's
  shape, the signers' presence, the places, the signers, then the body's
  size, reckoned from the PDF's length, then the PDF's digest, and only
  then the base64. A PDF too large is refused without being hashed or
  encoded, so one that is also changed is said to be `too-large`.
- **The excerpt keeps no description.** It holds the create route's
  operation and body parameter and, of each definition the writer
  writes, the schema of each property it writes, without the
  description, which `openapi.test.ts` does not read.
- **The MIT notice was fetched apart.** The build fetched the one file
  this record names, at its commit, over HTTPS, and checked its SHA-256;
  the file states no licence of its own. The repository's licence file,
  the MIT licence, was fetched after it from the same commit, on 12
  December 2026, and lies beside the excerpt as `fixtures/openapi/LICENSE`,
  word for word. `openapi.test.ts` holds it by its SHA-256, and
  `fixtures/openapi/NOTICE` says where both were cut from.
- **The mark is written with ™**, in both READMEs, the guide, the
  changelog and CLAUDE.md, each once with its generic term and the
  legend beside the READMEs' and the guide's: the registration was not
  checked in the USPTO's own records, since the build sent nothing but
  the one request. The product pages do not name the service, as *Left
  to the user* recommends, and the architecture names it nowhere.
- **The tarball is held by a list of what it may hold**, its manifest,
  its README, its licence files and its `dist/`, rather than by the
  excerpt's names, so that a file of the excerpt moved or renamed fails
  too.
- **The guide prints who signs where, not where.** Section 8's lines are
  each recipient's turn and its tabs' labels; a tab's position follows
  the quotation's layout, which the Node host holds to the places
  instead.

**The check by hand, put off.** Its files were made on 20 December 2026
from the branch that prepared 0.4.0: the flat handover (0073), resolved
final and drawn by `renderPdfWithPlaces`, written by
`envelopeDefinition` as a draft, `status` `created`, for one signer, a
Sign Here and a Date Signed tab on page 2, and a script to post it to
the developer environment's
`/restapi/v2.1/accounts/{accountId}/envelopes` with the user's token
and read each tab back. On 21 December 2026 the user put the check off,
the developer environment not working for the user that day, and the
release went ahead. Nothing was sent. What the release says of this
writer is what its tests and the excerpt show: whether the service
accepts the body, where it draws each tab within its place and what it
does to the PDF are still not known. The same render's payload was
accepted that day by 0091's service, each field on its place, which
shows nothing of this one.

## Consequences

**What it buys.**
- **A host sends a report to be signed where the report says**, with its
  own account. Report holds no key, no token and no address.
- **A preview is never sent.**
- **A PDF swapped or changed after the render, its digest kept, is never
  sent.**
- **The service's units, origin and limits are written once.** The writer
  and its tests hold them, not each host's code.

**What it costs.**
- **Signed under the service's certificate, not the host's.** A completed
  document carries the platform's seal, as read above and not seen here. A
  host that needs its own certificate, or a qualified one, needs the
  service's standards-based signatures, or the roadmap's signed PDF.
- **A paid account, and a review.** A host's integration key in
  production must belong to "a paid or partner production" account, and
  may wait on the service's review before it goes live.
- **The host authenticates an embedded signer.** A `clientUserId` makes
  the signer embedded. The writer writes no recipient view, so presenting
  the signing to the signer, and knowing who they are, is the host's.
- **The whole PDF goes to the service**: every name it prints, a drawn
  mark, and the photos.
  - **The photos.** 0070 drops a form photo's metadata. An image a person
    added keeps its own (0033).
  - **A processor.** The transfer is to a processor the host must cover,
    under its own agreements.
  - **Where it is kept** is where the account's data centre is, its base
    URI: the host's choice, not Report's.
- **Where the service draws its tab is not seen.** A Sign Here tab has no
  width or height, and its size at scale 1 is not in what was read. The
  recommended adjustments are not applied. So the tab's corner is the
  box's, and the room the box keeps is chosen, not measured.
- **The date is the service's.** It prints in the service's face, size
  and date format, not the report's (0043, 0063), and at the service's own
  size.
- **Whole points.** A position is rounded to the nearest point, so a tab
  may stand up to half a point, 0.18 mm, from the box's corner.
- **What the service does to the PDF is not known.** A PDF/A-2b sent may
  come back as something else, and nothing here reads it again.
- **One version of the API.** The writer writes v2.1 as read at one
  commit. A change to the service is noticed only when a person reads it
  again and moves the excerpt.
- **The digest is no seal.** It shows that the PDF is the one the
  render named, not that the places were read from it. A host that
  changes the PDF -- a cover page added, a page taken out -- and computes
  its digest again sends tabs that land where the old pages put them, and
  a place on a page the PDF does not have is written, since the writer
  reads no PDF. That rests on the host handing the render over as it
  was returned, which nothing here can hold.
- **A PDF of about 26 MB at most.** Base64 inside JSON reaches the
  request's bound there, less the 64 KiB kept for its headers, a room
  chosen and not measured. A host with a larger document sends it another
  way, which the writer does not write.
- **Time and memory, measured.** Writing the body of a PDF of about
  26 MB, the largest the bound admits beside a document name of 9
  characters, a subject of 11 and two signers of short texts, took about
  0.5 s, of which hashing it about 0.18 s, and held about 100 MiB more on
  the heap while it ran: Node 24.21 on Windows 11, an x64 desktop, three
  runs of `envelopeDefinition` from the built package on 12 December
  2026, `process.memoryUsage()` around each after a forced collection.
  The encoder was measured the same day on 26,738,262 bytes, the second
  of two runs each: one that spread each piece's codes into
  `String.fromCharCode` took 1.11 s, and one that built a piece's text a
  pair of characters at a time 1.06 s, where the one built hands the
  codes over as they are and took 0.23 to 0.27 s. A browser was not
  measured.
- **Character counts are Report's.** They are in UTF-16 code units, which
  may refuse a name the service would take.
- **A new published package.** It needs its install host, its row in the
  building blocks, its suite in the `test` job, its licence files and its
  line in the release report's README.
- **Names and addresses pass through the writer.** It keeps nothing, and
  its messages quote none.

**What it forecloses.**
- a credential or an address in a package;
- a package that sends;
- a tab anchored to text.

## Alternatives considered

**Anchor tabs, placed by a string the service finds in the text.**
Rejected. The string must print, so it is invisible text drawn into the
page, which every text extraction and screen reader reads. It is found by
the service's own reading, where nothing here can see it. A position read
from what pdfmake drew is exact (0071).

**A guide section instead of a package.** Rejected: each host would copy
the code. A mistake in the units, the origin or the limits would then be
each host's to find, where one writer's tests and the excerpt hold one
copy.

**The writer in report-render-pdf.** Rejected: the one engine's adapter
would change for a service's reasons. A host that writes envelopes would
install pdfmake, PDFKit and ECharts to do it.

**The writer in the report server.** Rejected for now: the server renders
nothing yet, and a host without it would have no writer. Sending from the
server is a later decision, and would hold a host's integration key.

**The service's own SDK.** Rejected: it sends and holds the credentials.
It would be a production dependency that reaches the network.

**Fit the tab to the box by `scaleValue`.** Rejected: the tab's size is
not known here, so a scale would be a guess.

**A Date Signed tab given the box's size as its pixels.** Rejected: the
file says pixels, and a point written as a pixel is an assumption nothing
here can test.

**The signed PDF first.** Not chosen. It needs the host's key, a CMS
signature and a PDF written again around it, and the request named the
service.

**A package named for the service.** Rejected: the guidelines refuse a
word mark in a product name.

## Left to the user

1. **An account with the service, for a check that sends.**
   - **What it means.** Opening a developer account, accepting the
     service's Developer Terms and Conditions, and holding its
     integration key and user id as secrets.
   - **What it would check**, which this record leaves untested: that the
     envelope is accepted, where each tab lands in its place, and what
     comes back.
   - **The terms.** Once accepted, they bind, and their clauses on the
     marks are read then.
   - **Recommended.** One check by hand in the developer environment
     before the release that ships the writer, recorded with its date,
     sending 0073's starter. A CI gate only once a host asks for one,
     since a gate on a third party's account fails for reasons that are
     not Report's.
   - **Put off** on 21 December 2026, and still open (*The check by
     hand, put off*).
2. **The product pages.** Whether they name the service. They may, under
   the general usage guidelines, worded as the README is: nominatively,
   with its symbol and a generic term, and no logo. The partner marketing
   guidelines bind a partner, which Report is not. Seeking partnership is
   a further choice. Recommended: the READMEs alone until the check of
   choice 1 has seen one envelope accepted, then one card worded as the
   README, resting on the writer's tests. A page that names the service
   invites the reading that Report works with it, which only a send shows.
