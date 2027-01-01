# 0150 — A page on the server's own origin is no other site, and what a second reading of the review left is held

- **Status:** accepted; amends [0149](0149-the-trust-boundaries-the-security-review-named-are-held-in-code.md),
  which held every token-bearing request that names an Origin to the operator's list, and extends
  [0046](0046-report-has-a-server-of-its-own-over-the-hosts-verified-identity.md),
  [0049](0049-a-templates-draft-is-kept-by-the-report-server-one-per-tenant-saved-by-compare-and-swap.md),
  [0088](0088-an-agent-gets-reports-checks-over-the-model-context-protocol-from-a-server-of-reports-own.md)
  and [0089](0089-the-mcps-render-check-reads-the-pdf-back-with-pdfjs-at-the-corpuss-pin-the-first-published-package-that-carries-it.md)
- **Date:** 2027-01-01
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **The origin and the preflights,** `packages/report-server/src/cors.test.ts`: a save from a page at the
    server's own address is answered, another site's and a neighbour's are refused; preflights are counted
    apart from what they ask for, and bounded.
  - **The store,** `packages/report-server/src/file-store.test.ts`: a link in the place of the tenants', a
    tenant's, the templates' or a draft's directory, or of a draft, is followed by no read, no list and no save; the root
    may be one.
  - **The agent's server,** `packages/report-mcp/src/render.test.ts` and `main.test.ts`: too many assets, or
    one too large, refused before any is decoded; a token's file that others can read sends nothing.
  - Each was watched failing without its change, but the two a Windows machine skips, a draft's own link and
    the token's file, which CI runs.

## Context

The security review of 1 January 2027 was worked through twice, and two changes came of it. One was merged
(0149). Compared with the other, it lacked four bounds, and it had brought a fault.

The fault: since 0149, a request that carries a token and names an Origin is answered only where the
operator lists that origin. A browser names the Origin of every `PUT` and `POST`, also of a page at the very
address it asks. Seen in Chromium: a page's `GET` of its own origin names none, its `PUT` and `POST` do. So a
host that serves its pages and this server at one address, behind one proxy, could read its drafts and save
none. No release has it.

## Decision

**A page on the server's own origin is answered, listed or not.** The browser says so itself: `Sec-Fetch-Site:
same-origin`, a header no page can write, whatever a proxy made of `Host`. Where a browser sends no such
header, the Origin is compared with `Host`, under the list's own rule: `https:`, or plain HTTP on loopback.
Every other Origin is held to the list, as 0149 has it.

**Preflights are counted apart from what they ask for,** at ten times the limit, each path for itself. Counted with the rest, a
page's questions spent what it may ask, and the one refused is an answer no page can read.

**The store follows no symbolic link under its root.** The root is the operator's to name, and may be one.

**The agent's render check counts its assets, and measures each, before it decodes any.** The bounds are the
format's, `MAX_ASSETS` and `MAX_ASSET_BYTES`.

**A token's file that others than its owner can read is not used,** and the agent is told so by the setting's
name. Its mode and its text are read from one opened file.

## Consequences

**What it costs.**

- A token file written with a usual umask, `0644`, is refused on Linux and macOS until its mode is `0600`.
  On Windows nothing is asked.
- A client that is no browser may write `Sec-Fetch-Site` itself. It may leave out Origin as well, which is
  left to the token, so nothing is opened by it.
- The store asks of each directory on a path whether it is a link, a few more questions to the file system
  a request. A link put in place between that question and the read is not seen.
- Over stdio, a call is at most 10 MiB, so an asset past `MAX_ASSET_BYTES` does not reach the check there.

**Not taken from the second change:**

- marks in the PDF of a final render with signing places, which would bind the resolved document as well as
  the places. 0149 binds the places alone, by `placesDigest`, and a PDF's bytes stay as they are;
- another text under a draft's digest, where 0149's covers who saved it already;
- a limit on `/health`, which an orchestrator polls and 0046 leaves out on purpose.

## Alternatives considered

- **The operator lists the server's own address.** It works today. Nobody who serves both at one address
  would look for it, and the refusal speaks of another origin.
- **Origin compared with `Host` alone,** as the second change had it. A proxy that forwards to another name
  rewrites `Host`, and the page is refused again.
- **The check left to `Sec-Fetch-Site` alone,** as before 0149. A browser too old to send it was held to
  nothing.
