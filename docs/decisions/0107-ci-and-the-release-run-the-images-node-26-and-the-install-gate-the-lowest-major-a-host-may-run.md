# 0107 — CI and the release run the image's Node 26, and the install gate the lowest major a host may run

- **Status:** accepted; what `.github/node-version` holds is narrowed by
  [0112](0112-ci-names-the-lowest-node-26-it-may-run-and-not-the-major-alone.md)
- **Date:** 2026-12-22
- **Deciders:** Daniel Bacher
- **Verified by:**
  - `scripts/workflows.test.mjs`, "the Node each job runs (0107)":
    `.github/node-version` names the major of the server's image in both
    stages of its Dockerfile, and `.node-version` the lowest major the root's
    `engines` admits; every job of the gates, the release and the CLA check
    that runs Node, npm or pnpm sets Node up from the first, and the install
    gate from the second; and every job that runs pnpm installs it before, by
    the one line that reads its version from the root `package.json`.
  - `scripts/demo.test.mjs`: Cloudflare builds the demo on the Node the
    install gate builds on.
  - That each job passes on its Node is the job's own run, on every pull
    request. The release's own jobs are not run by one.

## Context

CI tested and released Formancy Report on Node 22, and the server's image has
run Node 26 since
[0046](0046-report-has-a-server-of-its-own-over-the-hosts-verified-identity.md).
Node 22 ends on 30 April 2027, and tools leave its older releases behind:
Angular 22's build asks for 22.22.3. formancy.ai moved the same day
(formancy.ai 0285), and Formancy Data follows once its 0.7.1 is out.

Of the packages the lockfile names, 605 declare a Node, and none refuses
26.15.1; read on 22 December 2026.

## Decision

- **`.github/node-version` holds 26, and every job that runs Node reads it,**
  but one. It is not at the root, where a hosting service takes a
  `.node-version` for its own.
- **The install gate runs `.node-version`, 22.** What a host installs is
  packed, installed, typechecked and run there, in Node, in both builders'
  hosts and in the guide, so what 26 has and 22 has not fails a pull request.
  Cloudflare's Workers Builds reads the same file to build the demo
  ([0018](0018-the-studio-demo-is-served-at-formancy-ai-report.md)), so the
  demo is built on a Node a gate builds everything on.
- **npm installs pnpm, at the version the root `package.json` pins.** Node 25
  and later ship no corepack. Its install script is let run, by name: it puts
  pnpm's program where npm put a script, which Turborepo cannot start.
- **The floor stays `>=22.13.0`.** A host on 22 or 24 loses nothing.

The release's `tag` job set up no Node and read the version with whichever
the runner's image had; the guard found it, and it reads the file now.

Two things failed on Node 26 and were mended:

- **The demo's deploy.** `cpSync` with `errorOnExist` refuses a directory that
  is there already, which Node 22 and 24 took, and the pages' build goes into
  the Studio's. Two builds that hold one file are refused before anything is
  copied, as they were.
- **A test of the narrow no-break space**
  ([0092](0092-every-narrow-no-break-space-intl-writes-into-a-formatted-value-prints-as-a-no-break-space.md)).
  It stood `formatToParts` in for an engine that leaves U+202F in a date, and
  Node 26's no longer does. The stand-in now writes the character itself.
  What a report prints did not change.

## Consequences

**What it buys.**
- **The suites run on what the image ships,** and on a Node maintained until
  30 April 2029.

**What it costs.**
- **The packages' suites run on 26 alone.** On 22 their packed code is
  compiled against its types and run by the install gate, which reaches what
  its consumers call and not every branch a suite does.
- **Two files name a Node,** and a third, the Dockerfile, the image's exact
  one. The guard fails until they agree.
- **The first release on 26 is the first time its own jobs run there:** the
  token's check, the SBOM and the publish. A rehearsal runs the SBOM's alone.
- **npm checks pnpm by the integrity the registry states,** where corepack
  compared a signature with keys it carried, and failed when npm changed them.

## Alternatives considered

- **Every job on 26, the install gate too.** Nothing would then run on the
  floor the README promises.
- **Every suite on 22 and 26.** Twice the runners, which four repositories
  share, for packages TypeScript already holds to ES2023.
- **The floor raised to 26.** A host on 22 or 24 would lose packages that run
  there, and both lines are maintained.
- **corepack from npm in each job.** A second tool, at whatever release the
  registry serves that day, to install the first; in the release too.
