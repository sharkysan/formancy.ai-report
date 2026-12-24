# 0124 — The release names the Cosign it signs with, and stays on 2

- **Status:** accepted
- **Date:** 2026-12-24
- **Deciders:** Daniel Bacher
- **Verified by:** `scripts/workflows.test.mjs`, "signs with a Cosign named by
  its version, and not whichever the installer takes by default": the one step
  that installs Cosign names a version of its second major. Watched failing
  with the version left out and with v3.1.7. That the release then signs is
  seen at a release alone.

## Context

The release signs its SBOM and its report with Cosign, by the workflow's own
identity, before anything reaches npm. `sigstore/cosign-installer` fetches it:
its v3.9.1 installed Cosign 2 unless told otherwise, and its v4 installs
Cosign 3. Dependabot offered the newer installer as one line, and every check
of that pull request was green, since no pull request signs anything and nor
does the rehearsal.

formancy.ai and Formancy Data met the same line and named the version
([formancy.ai 0286](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0286-the-release-signs-with-a-cosign-it-names-and-stays-on-2-until-3-has-signed-without-a-key.md),
[formancy.ai-data 0207](https://github.com/sharkysan/formancy.ai-data/blob/main/docs/decisions/0207-the-release-names-the-cosign-it-signs-with-and-stays-on-2.md)).

## Decision

**The installer moves to v4.1.4 and is told which Cosign to install: 2.6.6,**
the version those two name, the newest of the major every release here was
signed with. It moves to 3 by a change of its own.

## Consequences

**What it buys.** What signs changes when somebody decides it, not with the
tool that fetches it; and who checked 0.4.0's signatures checks the next
release's the same way.

**What it costs.**
- **Dependabot does not see this version.** It moves the installer, not what
  the installer is told to fetch, so a Cosign 2.6.7 is somebody's to notice.
- **Cosign 2 ends some day,** and the move then has less choice of when.
- **The next release is this installer's first run here.** One that fails stops
  before npm, with nothing published.

## Alternatives considered

- **Cosign 3 now,** as Formancy Health took it. Report publishes no image
  either, and a signature that fails costs it nothing on npm; but signing
  without a key was not tried with 3 in formancy.ai, and three of the four
  repositories then read alike.
- **The old installer.** It keeps Cosign 2.5.2.
