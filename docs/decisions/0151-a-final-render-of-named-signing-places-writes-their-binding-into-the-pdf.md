# 0151 — A final render of named signing places writes their binding into the PDF, and a signing writer refuses places or a document those bytes do not hold

- **Status:** accepted; extends [0071](0071-a-report-marks-where-each-signer-signs-and-dates-and-the-renderer-says-where-each-place-landed-on-the-pdf-it-drew.md), [0072](0072-a-final-render-and-the-places-it-reports-are-written-as-an-envelope-definition-for-a-signing-service-which-the-host-sends-with-its-own-account.md) and [0091](0091-a-final-render-and-the-places-it-reports-are-also-written-as-the-payload-of-a-self-hosted-signing-services-envelope-which-the-host-uploads-with-the-pdf.md), and [0149](0149-the-trust-boundaries-the-security-review-named-are-held-in-code.md)
- **Date:** 2027-01-01
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **The binding,** `packages/report-spec/src/binding.test.ts`: the same places give the same digest, a moved box another, a document's keys in another order the same, and the mark found in bytes it was written into.
  - **The renderer,** `packages/report-render-pdf/src/signing-places.test.ts`: `renderPdf` and `renderPdfWithPlaces` still draw the same bytes; a final render of named places holds `FormancyPlaces:` and `FormancyDocument:` in the PDF; a preview, which names no signer, writes none, so its PDF is no longer the final render's.
  - **The writers,** `packages/report-signing/src/envelope-definition.test.ts` and `envelope-create-payload.test.ts`: a render whose places or document were swapped, the PDF and its digest kept, is refused `unbound-places` or `unbound-document`; the digest check stays.

## Context

The signing writers took a render as `{ pdf, places, digest }`. The digest showed the PDF was the one the render named. It did not show that the places were read from those bytes, or that the document the payload writer scanned was the one drawn. A host that swapped the places and kept the PDF could put a tab where no signature line stood. Signing holds no PDF engine, by 0072, so it cannot read the places from the pages as the renderer does.

A MAC would need a key the host and the writers share. The writers hold no credential.

## Decision

**A final render of named places writes two marks into the PDF:** `FormancyPlaces:` followed by the SHA-256 of the places as a writer holds them, and `FormancyDocument:` followed by the SHA-256 of the resolved document as plain data. `renderPdf` and `renderPdfWithBoxes` write the same marks, so their PDF stays the one `renderPdfWithPlaces` gives. To write the binding of the places as they landed, every entry reads them. A preview names no signer and writes none, and `renderPdf` of a preview still reads no place.

**The writers keep the digest check,** then refuse a PDF that does not hold the binding of the places they were given, `unbound-places`, and the payload writer one that does not hold the document's, `unbound-document`. The marks are ASCII a reader of the bytes can find without parsing the PDF. report-spec holds the canonical form, so the renderer and the writers share it; the runtime re-exports it, since the renderer depends on the runtime alone.

A host that rewrites the PDF, the marks and the digest is still not seen, as a host that recomputes the digest was not. A host hands the render over as `renderPdfWithPlaces` returned it.

## Consequences

A preview of a signed report is no longer the same bytes as its final render. Samples of such a starter change and are written again. A test whose PDF is not a render's writes the marks after the bytes.
