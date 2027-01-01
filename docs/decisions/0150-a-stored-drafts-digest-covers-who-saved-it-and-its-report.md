# 0150 — A stored draft's digest covers who saved it and its report; a record written before that is still read

- **Status:** accepted; extends [0049](0049-a-templates-draft-is-kept-by-the-report-server-one-per-tenant-saved-by-compare-and-swap.md)
- **Date:** 2027-01-01
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **The store,** `packages/report-server/src/file-store.test.ts`: a save writes the digest of `savedBy` and the report's text; a record whose `savedBy` alone was edited by hand is not served; a record whose digest covers the report alone, as a save before this record wrote it, is still served.

## Context

0049 stored a draft as `{ format, digest, savedBy, report }` and took the digest of the report's JSON text alone. A `savedBy` edited by hand on the volume was served as edited. The record's format stays 1: the fields are the same, and only what the digest covers changes.

## Decision

**A save writes the SHA-256 of `JSON.stringify(savedBy)`, a newline, and the report's JSON text.** A read accepts that digest, or the digest of the report alone, so a volume saved by an earlier release stays readable. A `savedBy` edited on a record this release wrote fails the digest and is not served.

The `ETag` a save names is still the revision and the digest the store holds. A draft saved again after this release has a new digest even where the report is the same, because `savedBy` is in it.

## Consequences

An operator who restores a volume of records written before this release still reads them. A record whose digest covers the report alone can still have `savedBy` edited by hand until it is saved again.
