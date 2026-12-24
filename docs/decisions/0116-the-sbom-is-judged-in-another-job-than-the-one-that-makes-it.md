# 0116 — The SBOM is judged in another job than the one that makes it, and held to what npm installs

- **Status:** accepted; splits the `check` job of
  [0014](0014-a-release-report-is-derived-from-the-run-that-gated-it.md) in
  three, and holds [0017](0017-the-sbom-describes-what-a-consumer-installs.md)'s
  SBOM to more
- **Date:** 2026-12-24
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **`scripts/workflows.test.mjs`.** cdxgen, and anything else npx fetches,
    runs in `sbom` alone; that job has no output, and only `check-sbom` waits
    for it; what `check-sbom` downloads, that it holds the report and the
    tarballs to `check`'s pin first, and where the lockfile it holds the SBOM
    to comes from.
  - **`scripts/release-report/verify-publish.test.mjs`.** A component the
    install does not hold is refused, and one it holds and the SBOM leaves
    out, but for what npm calls optional.
  - **`scripts/release/pins.test.mjs`.** An artefact of two files or none is
    refused, a tarball written again, an SBOM nobody pinned, and one judged
    without an install.

  Each was watched failing before the change. On 24 December 2026 the scripts
  of `check`, `check-sbom` and `publish`'s first step were run by hand on
  0.4.0's released report, tarballs and SBOM, which passed, and on four of them
  tampered with, which were refused. No runner of GitHub's had run the three
  jobs by then.

## Context

[0014](0014-a-release-report-is-derived-from-the-run-that-gated-it.md)'s
`check` job pinned the report and the tarballs, ran cdxgen, and then checked
the SBOM cdxgen had made. cdxgen comes from npm at an exact version, but
nothing locks what it depends on, so a release takes whatever npm serves that
day. It ran in the same workspace as what judged it, and could have replaced
`scripts/release/pins.mjs` before that script read a line of the SBOM.

It would not even have had to. The check asked what the SBOM must name, and
nothing of what it may not: 0.4.0's SBOM with a package added that nothing
installs passed it, was pinned, and would have been signed. Nothing suggests
that this has happened: 0.4.0's names nothing its install does not hold.

[formancy.ai-health 0037](https://github.com/sharkysan/formancy.ai-health/blob/main/docs/decisions/0037-the-sbom-is-judged-in-another-job-than-the-one-that-makes-it.md)
split the same job there first.

## Decision

**Three jobs take the place of `check`, one after the other**, each with
`contents: read` and no secret.

| Job          | Does                                                         | Runs that nothing locks |
| ------------ | ------------------------------------------------------------ | ----------------------- |
| `check`      | holds the report and the tarballs to this run, and pins them | nothing                 |
| `sbom`       | installs the tarballs, and makes the SBOM                    | cdxgen                  |
| `check-sbom` | holds the SBOM to the report and to an install, and pins it  | nothing                 |

**Nothing rests on `sbom`'s word.** It has no output. It hands on one artefact,
which `check-sbom` reads whole and refuses unless it is one file.

**The SBOM names what npm installs, and nothing else.** `check-sbom` has npm
write a lockfile of the same tarballs, with `--package-lock-only`, which
unpacks no package, and refuses a component that lockfile does not hold.

**It may leave out what npm calls optional, and nothing else.** cdxgen's
`--required-only` leaves those out: of 0.4.0's install, PDF.js's canvas and its
builds for eleven systems, which a machine that has none goes without.

**`check-sbom` trusts what `check` pinned, and nothing the job between them
could have written.** `sbom` can write every artefact of the run again, as any
job can, so the report and the tarballs are held to the pin first.

## Consequences

**What it buys.**

- A cdxgen gone bad can make an SBOM that is refused, and no more: it runs on a
  runner nothing else runs on, after the tarballs are pinned.
- An SBOM that names a package the release does not bring does not reach a
  signature, whoever made it.

**What it costs.**

- **Two more jobs**, and a second question to npm. A dependency published
  within a range between the two makes the lockfile and the SBOM differ, and
  the release stops until `sbom` is run again
  ([RELEASING.md](../../RELEASING.md#if-the-run-fails-before-publish)). Three
  days after 0.4.0, npm resolved five packages of its install to later versions.
- **The SBOM still does not name what npm calls optional.** A consumer whose
  machine installs PDF.js's canvas has a package the SBOM is silent about.
- **What the SBOM says of a package beyond its name, its version and what it
  depends on is still cdxgen's word**: a licence or a hash in it is held to
  nothing.
- **npm itself is taken as it comes with Node**, and what it resolves is the
  registry's answer.

## Alternatives considered

- **cdxgen before `check`, whose one job then checks everything.** One job
  fewer. It could write the report and the tarballs again before anything
  pinned them, and a report agrees with whatever it was written with.
- **cdxgen as a locked dependency of the workspace.** What it depends on would
  be held to the lockfile, and what runs would still share a workspace with its
  judge. It would also bring those dependencies into every install, and into
  Dependabot's pull requests.
- **The lockfile `sbom` wrote, handed on beside the SBOM.** It would agree with
  any SBOM made by whoever could write both.
- **Every package of the install named, the optional ones too,** as Formancy
  Health asks. It would have refused 0.4.0, whose SBOM was right by what
  `--required-only` means.
- **cdxgen without `--required-only`.** The canvas would be named. 0017 chose
  the option for what a consumer gets on every machine, and this record does
  not take that back.
