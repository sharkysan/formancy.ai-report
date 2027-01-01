# 0149 — The trust boundaries the security review named are held in code

- **Status:** accepted; amended by [0150](0150-a-page-on-the-servers-own-origin-is-no-other-site-and-what-a-second-reading-of-the-review-left-is-held.md),
  which answers a page on the server's own origin; extends [0084](0084-a-model-is-asked-through-the-host-and-reports-server-asks-the-completer-its-embedder-gives-under-the-briefing-it-writes.md),
  [0095](0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md),
  [0049](0049-a-templates-draft-is-kept-by-the-report-server-one-per-tenant-saved-by-compare-and-swap.md),
  [0010](0010-the-runtime-resolves-a-report-into-a-renderer-neutral-document.md),
  [0033](0033-a-person-adds-an-image-in-either-builder-and-the-host-keeps-its-bytes.md),
  [0071](0071-a-report-marks-where-each-signer-signs-and-dates-and-the-renderer-says-where-each-place-landed-on-the-pdf-it-drew.md)
- **Date:** 2027-01-01
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **The user part,** `packages/report-ai/src/held-user.test.ts` and
    `packages/report-server/src/model-route.test.ts`: a request the builder
    wrote is asked as written; a crafted part that is not that form is
    refused; an account in a crafted part is withheld.
  - **Accounts,** `packages/report-ai/src/change/withheld.test.ts` and
    `packages/report-ai/src/change/request.test.ts`: an IBAN split across
    two strings is withheld; a description that holds an account is
    withheld.
  - **A PNG,** `packages/report-spec/src/png-data.test.ts`,
    `packages/report-server-core/src/images.test.ts` and
    `packages/report-builder-core/src/images.test.ts`.
  - **A digest,** `packages/report-runtime/src/lower.test.ts`.
  - **A draft,** `packages/report-server/src/file-store.test.ts`: format 2
    refuses a `savedBy` edited by hand; format 1 is still read.
  - **Places,** `packages/report-signing/src/envelope-definition.test.ts`.

## Context

A security review of this repository on 1 January 2027 found no critical
or high exploitable finding. It named residual risks at trust boundaries:
the model's user part came from the author; the account detector missed
split IBANs; the client allowed `http:` on any host; `maxPages` had no
upper bound; the runtime trusted a host's asset bytes; a draft's digest
did not cover who saved it; a signing digest named the PDF and not the
places; an SVG GET had no sandbox; a keep read the body before 403; a
PNG's image data was not inflated at keep; CORS skipped a request without
Sec-Fetch-Site; OPTIONS were uncounted; SIGHUP did not recompare the audit
key; an unexpected error logged the error object; a tenant directory was
an unkeyed hash.

Two findings stay operational, as the review left them: a token is good
until `exp`, and the file store's compare-and-swap needs a local file
system and one instance. Both are already said in the limitations.

## Decision

**The server holds the user part.** report-ai's `heldModelUser` parses
the JSON of that kind, withholds accounts again, and refuses anything
else. The route asks under the held text. The request is not rebuilt from
a stored draft: the wire still carries the user part the page built.

**Accounts the detector misses on the model path are withheld there.**
`holdsAccount` is unchanged. The model path also withholds a country
prefix with a digit run, and, where the request's strings joined hold an
account, each string that may be a piece of one. A change's description
is withheld as the report is.

**A PNG is inflated at keep and add.** report-spec's `pngScanlinesHold`,
on pako at exactly 3.0.2, holds the image data to the scanlines the
header promises. A JPEG's scan is still print's. A page that adds an
image loads pako with it; the Word writer still loads as its own chunk.

**The runtime checks asset digests.** Images and fonts, after the size
limit.

**A draft of format 2 covers who saved it.** Format 1 is still read.

**A render names its places.** `placesDigest` is the SHA-256 of the
places as JSON. A writer checks it when it is present.

**The rest of the named bounds.** `http:` on loopback alone; `maxPages`
from 1 to 1000; an asset GET sandboxed, an SVG an attachment; a keep
refused before its body; CORS held whenever a token-bearing request names
an Origin; OPTIONS counted; SIGHUP recompared with the audit key; an
unexpected error logged by code and route; an optional store key names a
tenant's directory by HMAC, unset keeping the unkeyed hash so a volume
already written is still found.

## Consequences

A page of this release still asks as it did. A crafted user part is
refused. A host that handed over bytes other than those a digest named
is refused at resolve. A volume of format 1 drafts is still served. A
deployment that sets `FORMANCY_REPORT_STORE_KEY` must move or rewrite
tenant directories. Token lifetime and a single-instance store remain
the operator's.

**What it costs.** Holding the user part refuses a host that sent free
text under this briefing; that host now writes the form report-ai writes.
A PNG is inflated at keep and add, work print already did. A draft of
format 2 is not read by 0.7.0. An optional store key, once set, names
directories the unkeyed hash does not. A JPEG's scan is still print's.
An account in an image, and a non-IBAN with no country prefix, still
reach the model where the join does not hold one.

## Alternatives considered

- **Rebuild the user part from the stored draft.** The wire would have
  to carry the report's hash, the selection and the description, and a
  page of this release would stop asking. Holding the form is what a
  crafted part cannot skip without that change.
- **Widen `holdsAccount` itself.** Reach, diagnostics and every reader
  of an account would change with it. The model path is where a missed
  account leaves the office.
- **Require the store key.** A volume already written would not be
  found. The key is optional, and setting it is a move of every tenant.
- **Decode a JPEG's scan at keep.** Nothing here is a JPEG decoder; print
  already refuses a scan it cannot draw.
