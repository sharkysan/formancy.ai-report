# 0150 — A stored draft's digest covers who saved it and its report; a record of format 1 is still read

- **Status:** accepted; extends [0049](0049-a-templates-draft-is-kept-by-the-report-server-one-per-tenant-saved-by-compare-and-swap.md) and [0149](0149-the-trust-boundaries-the-security-review-named-are-held-in-code.md)
- **Date:** 2027-01-01
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **The store,** `packages/report-server/src/file-store.test.ts`: a save of format 2 writes the digest of who saved it and the report's text; a record whose `savedBy` alone was edited by hand is refused; a record of format 1, whose digest covers the report alone, is still served.

## Context

0049 stored a draft as `{ format, digest, savedBy, report }` and took the digest of the report's JSON text alone. A `savedBy` edited by hand on the volume was served as edited. 0149 landed the same change on main as format 2: a save writes that format, and a record of format 1 is still read.

## Decision

**A save writes format 2, whose digest is the SHA-256 of `savedBy`, a newline, and the report's JSON text.** A read of format 2 accepts that digest alone. A read of format 1 accepts the digest of the report alone, so a volume saved by an earlier release stays readable. A `savedBy` edited on a record of format 2 fails the digest and is not served.

The `ETag` a save names is still the revision and the digest the store holds. A draft saved again after this release has a new digest even where the report is the same, because `savedBy` is in it.

## Consequences

An operator who restores a volume of records of format 1 still reads them. A record of format 1 can still have `savedBy` edited by hand until it is saved again.
