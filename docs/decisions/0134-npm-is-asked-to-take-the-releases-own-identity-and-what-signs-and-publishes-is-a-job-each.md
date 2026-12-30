# 0134 — npm is asked to take the release's own identity, and what signs and publishes is a job each

- **Status:** accepted; splits the `publish` job of [0014](0014-a-release-report-is-derived-from-the-run-that-gated-it.md) in three
- **Date:** 2026-12-26
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **`scripts/workflows.test.mjs`.** What each job may do; that the two whose identity
    npm takes run nothing but GitHub's own actions and one script; the order of the
    three, what each downloads and refuses before it does anything else; and that npm's
    no is a warning exactly as long as a job reads the token.
  - **`scripts/release/trust.test.mjs`.** What is asked of GitHub and npm, that every
    package refused is named and no credential is, and that the command in RELEASING.md
    names every published package, the workflow and the environment.
  - **`scripts/release/pins.test.mjs`.** A signature written again between the jobs is
    refused, one missing and one added.

  The workflow's cases were watched failing on the workflow as it was, and eighteen
  faults planted one at a time in it, the scripts and the command were each caught.
  What no test holds is that npm agrees: only a tag's run can ask. The first release to run these
  jobs was 0.6.0, on 29 December 2026: every step succeeded. npm took the workflow's identity for
  none of the seventeen packages, answering 404 to each, and all went out with the token, by a
  person's account. So did 0.7.0's seventeen, the day after.

## Context

Every release so far was published with `NPM_TOKEN`, a stored token that skips
two-factor authentication. npm targets 28 February 2027 to end direct publishing with
such tokens
([GitHub's changelog, 14 December 2026](https://github.blog/changelog/2026-12-14-npm-ending-bypass-2fa-direct-publishing-feb-28-2027-whats-next-ga/)).
In their place npm takes the identity GitHub gives a job, where a package on npm is set
to trust this workflow in the `npm` environment.

Two things were known of it on 26 December 2026. formancy.ai-health published 0.3.0 that
way that day, on its first attempt, its trust set the same day
([its 0035](https://github.com/sharkysan/formancy.ai-health/blob/main/docs/decisions/0035-a-release-publishes-to-npm-by-its-own-identity-and-stores-no-token.md)).
formancy.ai's 0.13.0, four days after its own was set, was refused for every package and
went out with the token. npm drops a trust no release has used within two days, which is
the likely reason and not a proved one.

`npm publish` offers the identity by itself, before it reads a token. So setting the trust
on npm is all it takes, and two things about that were wrong here. It says nothing when
npm refuses, and goes on with the token. And GitHub gives an identity to a job, so every
step of `publish` could have asked for the one npm takes: the action that installs cosign
and the one that makes the GitHub release among them.

## Decision

**npm is asked beside the gates, for every package it would publish.** `npm-identity`
makes the exchange `npm publish` will make and drops what it gets. Where npm refuses, it
says for which package and in what words, as a warning.

**The token stays until one release has gone without it.** The `npm-token` job still
stops a release whose token does not work. Once npm names `GitHub Actions` as the
publisher of every package of a release, the token, that job and the word
`--token-stands-in` go together, and a no of npm's stops the release.

**Three jobs take the place of `publish`, one after the other.**

| Job | May | Runs of somebody else's |
|---|---|---|
| `sign` | ask for an identity, in no environment | cosign and the action that installs it |
| `publish` | ask for an identity, in the `npm` environment, and read the token | nothing: GitHub's own actions and `publish.mjs` |
| `github-release` | write to the repository, with no identity | the action that makes the release |

npm trusts this workflow in the `npm` environment alone, so it refuses the identity `sign`
can ask for. The signatures cross from `sign` to `github-release` pinned, as what `check`
passes on is.

## Consequences

**What it buys.**
- The next release says whether it still needs the token, before anything is signed.
- No action of somebody else's runs in a job whose identity npm takes, or holds an
  identity and the right to write to the repository.
- A step that fails is run again by itself. Until now a GitHub release that failed meant
  signing again and asking npm about every package again.

**What it costs.**
- **A path no rehearsal runs has changed.** The next release is the first to run these
  three jobs.
- **The trust is set by hand on the day of the tag**, for each of seventeen packages, with
  a second factor each time, and nothing here can read whether it was.
- **A yes from npm is not the whole answer.** A trust that allows staging alone passes
  `npm-identity` and is refused at the publish, with the packages before it published.
  The command in RELEASING.md allows publishing.
- **Three jobs fetch the same files** and hold them to the pins.
- **GitHub's own actions are taken by tag**, in `publish` too, as they are everywhere here.

## Alternatives considered

- **The trust set on npm, and nothing changed here.** The two actions named above could
  then have published, and nobody would have known whether a release still used the token.
- **No token from the next release on**, as formancy.ai-health did with four packages.
  Here one of seventeen left out, or a link not confirmed in time, would stop a release
  for a reason only npm knows.
- **The GitHub release in the job that signs, after npm or before it.** After it, npm
  would hold versions whose report nobody signed; before it, the release would name
  packages npm does not have yet.
