# Releasing

Releases are cut by [`.github/workflows/release.yml`](.github/workflows/release.yml)
and nowhere else. A release built on a laptop cannot carry provenance — the
attestation is a statement *by GitHub* about which workflow, at which commit,
produced a tarball, and only the workflow can make it.

The first release, 0.1.0, was cut on 16 October 2026, 0.2.0 on
19 October 2026, 0.3.0 on 23 November 2026, 0.4.0 on 21 December 2026,
0.5.0 on 26 December 2026, 0.6.0 on 29 December 2026, and 0.7.0 on
30 December 2026. The workflow follows
Formancy Data's, release report included
([0014](docs/decisions/0014-a-release-report-is-derived-from-the-run-that-gated-it.md),
[`docs/release/`](docs/release/README.md)), without its server image: the
container gate builds and runs the server's image on every run, and no
release publishes it yet
([0046](docs/decisions/0046-report-has-a-server-of-its-own-over-the-hosts-verified-identity.md)).

## Cutting one

```bash
# 1. Bump every package to the new version (one number across all of them)
node scripts/bump.mjs 0.1.0

# 2. Rename "## Unreleased" in CHANGELOG.md to the version's heading, and say
#    what is knowingly missing. What the release was tested with is the
#    release report's, from the run that gates it; the body carries it.
#    A section too long for the 125,000 characters a GitHub release body
#    may hold opens with a short summary and folds its detail into a
#    block opened by an unindented line `<details>` alone: the body
#    carries the summary and links the whole section at the tag, and
#    `pnpm test:repo` fails until the newest release's body fits (0080).
#    Each page with a status says where it stands, and the pages refuse
#    to render until each one's status names the new version, naming every
#    such page in one error; no test names a version, so the pages' suite
#    passes again once the statuses are written. The start page says what
#    the newest release holds and what Formancy Report does not do yet:
#    say both again, as true of the new release and of main, in
#    `standing`, which the hero says, and `status.format`, that the report
#    format is still a draft, in apps/pages/src/content/product-copy.tsx,
#    `items` in limits-copy.tsx and `limits.items` in totals-copy.tsx, and
#    set START_STATUS in product.tsx beside them, its `asOf` the day they
#    were read (0056). The QR-bill page and the EPC QR code page say where
#    their payment code stands -- since 0.2.0, in the newest release: say
#    whether the release has it in the three sentences of each one's copy
#    that say where it stands -- `standing`, `tryIt.text` and
#    `status.text` -- and set its status beside them: qr-bill-copy.tsx and
#    QR_BILL_STATUS in qr-bill.tsx (0024); epc-qr-code-copy.tsx and
#    EPC_QR_CODE_STATUS in epc-qr-code.tsx (0028). The invoices page, the
#    Word files page and each report designer's page say the same of what
#    they describe, and what it does not do: say both again in the four
#    sentences of each one's copy -- `standing`, `tryIt.text`,
#    `limits.items` and `status.text` -- and set its status beside them:
#    invoices-copy.tsx and INVOICES_STATUS in invoices.tsx, word-copy.tsx
#    and WORD_STATUS in word.tsx, angular-copy.tsx and ANGULAR_STATUS in
#    angular.tsx, react-copy.tsx and REACT_STATUS in react.tsx (0081).
#    The start page links "## Unreleased" from its hero and its status, so
#    open a new, empty "## Unreleased" above the release's heading: the
#    pages' link check refuses the site while CHANGELOG.md has no heading
#    for #unreleased to land on.
#    The heading's date is the day the tag is pushed: the product page
#    reads it from the heading and prints it as the day of the release.
#    If the tag slips past it, date the heading again, with the README's
#    Status and its link to the heading's anchor, in a commit through a
#    pull request, and tag that commit.

# 3. Verify locally — the workflow runs these again, but finding out here is cheaper
pnpm build && pnpm typecheck && pnpm test:coverage && pnpm check:pkg && pnpm test:repo
pnpm lint && pnpm format:check
node scripts/verify-licenses.mjs && node scripts/dependency-licences.mjs
node scripts/e-invoice.mjs --java <path>   # on a Java the register names
pnpm test:e2e:install
#    and, to read the report of what ran on this machine, "The release report"
#    below
#    and, by hand, since no gate opens Word (0068): `pnpm demo`, and at each
#    starter that offers it, Download Word; open each file in Word, and see
#    that it opens with nothing repaired, that a table's header row repeats
#    on its second page, and that the firm's mark, page 1's own header, the
#    footer's page number and count and the report's words are there; and,
#    at the euro invoice, that its code's picture is as large as its PDF's,
#    and that a phone reads the page Word prints of it (0074); and, at
#    the sales report, that each chart is drawn in its box, its bars and
#    its slices where its numbers put them, with its title, its labels
#    and its legend, what its value axis says, and that no word lies over
#    another (0076); and, with Final on at each e-invoice starter, that
#    the label of a copy is the first line at the top of every page, red
#    and bold, page 1 included, and that Word says nothing of links or
#    embedded content when it opens the file (0077). Say
#    what was seen, in which Word and on which day, in record 0068's "Seen,
#    once, by hand", of a code in record 0074's, of a chart in record
#    0076's and of a copy in record 0077's, then
#    node scripts/release-report/limitations.mjs --stamp 0068
#    node scripts/release-report/limitations.mjs --stamp 0074
#    node scripts/release-report/limitations.mjs --stamp 0076
#    node scripts/release-report/limitations.mjs --stamp 0077

# 4. Get the release commit onto main, through a pull request like any other.
#    From the merge on, the pages at formancy.ai/report/ name the release,
#    and the QR-bill and EPC QR code pages send a reader to the guide to
#    install it, while npm still serves the one before (0021, 0024, 0028):
#    rehearse and tag right after the merge.

# 5. Rehearse on it, then read the run, its release report and the body it built.
gh workflow run release.yml --ref main

# 6. Have npm trust the workflow with every package, on the day of the tag:
#    "npm's trust" below. npm drops a trust no release has used within two
#    days. Without it the release goes out with the token, and says so.

# 7. Tag that commit and push the tag, and nothing else.
git tag -a v0.1.0 -m "Formancy Report 0.1.0"
git push origin v0.1.0
```

Pushing the tag is what starts the release. Everything after that is the
workflow's job.

## What the workflow does

In this order, so that every check on what would be published runs before
anything that cannot be taken back:

1. **`tag`: decides once whether this run publishes** — only on the push of a
   `v*` tag — and refuses a tag that disagrees with the manifests. A tag
   saying `v0.2.0` on a tree saying `0.1.0` would publish the wrong version
   under the right name, which cannot be fixed afterwards.
2. **`npm-token`: the token must work, beside the gates.** Set, accepted by
   `npm whoami`, and a warning when the account wants a one-time password on
   writes. A missing or refused token is red while the gates are still
   running, not after them. **`npm-identity`, beside it: whether npm takes the
   workflow's own identity** for each published package, in the token's place
   ([0134](docs/decisions/0134-npm-is-asked-to-take-the-releases-own-identity-and-what-signs-and-publishes-is-a-job-each.md)).
   A package it refuses is named in a warning, with npm's answer, and is
   published with the token.
3. **`gates`: the gates CI runs, from
   [`gates.yml`](.github/workflows/gates.yml)** — build, types, lint rules,
   format, packaging, licences and the repository guards; each package's
   suite on a runner of its own; and the install gate, which packs, installs
   and runs the tarballs and keeps them. Every job collects what it found,
   and the last, `report`, builds the release report of this run and the
   release body -- the version's changelog section, or its summary and a
   link to the whole section where it folds its detail
   ([0080](docs/decisions/0080-a-release-body-carries-its-sections-summary-and-links-the-whole-section-where-the-section-folds-its-detail.md)),
   and the report's summary -- and fails the run on the report's problems, on a tag that is
   not the manifests' version, on a version with no section, and on a body
   over the 125,000 characters GitHub accepts
   ([`docs/release/`](docs/release/README.md)). Unlike CI, a
   release restores no Actions cache: a tag's run may restore one a
   main-branch run saved, and every job installs from the registry against
   the lockfile instead.
4. **`check`, `sbom` and `check-sbom`, one after the other, each a job that
   holds `contents: read` and no secret**
   ([0116](docs/decisions/0116-the-sbom-is-judged-in-another-job-than-the-one-that-makes-it.md)).
   `check`:
   - It refuses a report that is not this run's, green and whole: of another
     commit, run, release or version, partial, local, or with problems; and
     a report directory holding anything but the report and the body.
   - It refuses tarballs that are not, byte for byte, the ones the report
     says the install gate installed and ran, one per published package; that
     are not at the release's version; that declare another licence field;
     or that lack `LICENSE.md` or `NOTICE`. It refuses a body that is missing
     or too long.
   - It pins the sha256 of the report, the body and every tarball as its
     output.

   Only then does `sbom` generate a CycloneDX SBOM, from those tarballs
   installed by npm in a directory outside the checkout, with no lifecycle
   script and no peer, so that it describes what a consumer installs and not
   the workspace
   ([0017](docs/decisions/0017-the-sbom-describes-what-a-consumer-installs.md)).
   cdxgen's own dependencies are not locked, so it has that job to itself, and
   nothing else runs there.

   `check-sbom` first refuses a report or a tarball that is not what `check`
   pinned. It has npm write a lockfile of the same tarballs, and refuses the
   SBOM unless it is one file and an SBOM, names every published package at
   the release's version and every upstream package their install brings, each
   at a version the suites loaded, gives each published package, in its
   dependency graph, each runtime dependency it declares at the version its
   suites loaded, and names what that lockfile holds and nothing else, leaving
   out only what npm calls optional. Then it pins the SBOM.

   None of the three is a job that can write nothing. Every job of a run can
   write to the run's artefacts. The pins are what tie what is published to
   what was checked.
5. **What cannot be taken back, only on a tag, in three jobs one after the
   other**, each with the permission it needs and no other
   ([0134](docs/decisions/0134-npm-is-asked-to-take-the-releases-own-identity-and-what-signs-and-publishes-is-a-job-each.md)).
   Each first refuses any file it downloaded that `check` or `check-sbom` did
   not pin, or pinned otherwise, and a report that is not this run's, green and
   whole. Each artefact goes into a directory of its own: over the checkout,
   one could replace the script that judges it. No step in them carries a
   condition of its own: the job is the boundary.
   1. **`sign`** signs the SBOM, and the report's Markdown and JSON, with the
      cosign `release.yml` names ([0124](docs/decisions/0124-the-release-names-the-cosign-it-signs-with-and-stays-on-2.md)),
      keylessly, and pins the signatures. npm does not take its identity.
   2. **`publish`** publishes the tarballs `check` passed to npm, with
      provenance and in dependency order, each held to the report's record of
      it. It runs GitHub's own actions and one script, and nothing else.
   3. **`github-release`** creates the GitHub release from the body the report
      job built, with the SBOM, the report and the signatures `sign` pinned
      attached. It is the one job that may write to the repository, and has no
      identity.

`--access public` is about the registry's visibility of a scoped package;
`LICENSE.md` is what says what may be done with it.

No container image is published yet. The report server's image is built
from each checkout and run by the gates' `container` job
(`scripts/container.mjs`), and what the release report says of it is the
gate's image, never a published one. The record that publishes it decides
the registry, the tags, the signature by digest and the attestation here,
as Formancy Data's are
([0046](docs/decisions/0046-report-has-a-server-of-its-own-over-the-hosts-verified-identity.md)).
The server's packages are published from 0.3.0 on, like every package
not marked private.

## The release report

Every run of the gates ends in one, a release's included, and a release
attaches it signed ([`docs/release/`](docs/release/README.md) says what it
holds and what fails it). In short:
- which run it is;
- what that run was tested on -- the runtime dependencies as published, as
  the suites loaded them and as a clean install resolved them; each
  builder's React or Angular as declared, as its suites ran it, and as each
  install host resolved it at both ends of its peer range; upstream
  `@formancy/*`; Node, pnpm, TypeScript and PDF.js; the Chromium the browser
  gates launched and the Playwright that pins it;
- each package's results, held to every test file the checkout holds for
  it;
- each app's browser gate, the Studio's and the product pages', held to
  every pass it planned and a check in each, and the Studio's README
  pictures' check, held to every scene
  `scripts/pictures/scenes.json` gives the Studio, each launched as
  `scripts/browsers.mjs` launches the build Playwright pins;
- the install gate host by host, held to the hosts it plans;
- the e-invoice gate's tools, held to the versions and bytes
  [`e-invoice-tools.json`](docs/release/e-invoice-tools.json) pins, and
  each tool's verdict on every file of its corpus;
- each tarball's built files against the `dist/` every job built;
- the release gates from [`gates.json`](docs/release/gates.json);
- the known limitations: the run's, then those the decision records state,
  from [`limitations.json`](docs/release/limitations.json);
- its problems, any one of which fails the run.

To build one on a machine, from that machine's own runs:

```bash
since=$(date -u +%Y-%m-%dT%H:%M:%SZ)
pnpm build && pnpm test:repo
pnpm exec turbo run test:coverage --force --summarize   # every package, fresh, with its wall time
pnpm test:browser && pnpm test:pictures                  # the Studio and the product pages in Chromium, and the Studio's README pictures
node scripts/install-test.mjs
node scripts/e-invoice.mjs --java "$JAVA_HOME/bin/java"   # Mustang and KoSIT over the samples' XML, veraPDF and Mustang over their PDFs
node scripts/release-report/collect.mjs --local --since "$since"
node scripts/release-report/report.mjs --local --allow-missing install
```

It writes `release-report/release-report.md` and `.json`, and exits 1 on any
problem. Every file it reads must be from after `--since` and from the one
run that wrote its suite's results, and every test file of a package must
have run: a report after one file run alone fails, by design. `--allow-missing
install` is for G1, which rests on the install job, and a job's result exists
only in a gates run; the install gate's own record is read whatever it
allows. The browser gates need Chromium once on the machine (`pnpm --filter
@formancy/report-studio exec playwright install chromium`); their files and
the pictures' check's are read as in CI, and G3, which rests on the Studio's,
is judged from them. The root's `pnpm test:browser` runs the two gates
through turbo at once, where CI's `browser` job runs them one after the
other. On a busy machine the Studio's gate can fail with "Failed to fetch":
the Preview may revoke a Download PDF's address between the gate reading
it and fetching it. Such a run is worth repeating with the Studio's gate
alone, `pnpm --filter @formancy/report-studio test:browser`. The e-invoice gate needs a Java at least as new as
each JAR's `java` in `docs/release/e-invoice-tools.json`, and fetches its
tools into `.e-invoice-cache/` the first time. On a machine that did not
run them, `--allow-missing install,browser,e-invoice` (or `verify`)
allows each of those readers' files not found, and what rests on them,
and the banner says so; a file that is there from before `--since` is
refused all the same -- run it again or remove it.
A release refuses a local report.

## Rehearsing

`gh workflow run release.yml --ref <branch>`, or **Run workflow** on the
Actions page, runs `tag`, `gates`, `check`, `sbom` and `check-sbom` on that
branch: every gate, the
release report, the release body, the SBOM and every check on the report and
the tarballs, exactly as a tag would. It skips `npm-token`, `npm-identity`,
`sign`, `publish` and `github-release`, so it needs no secret and cannot
publish or sign; its jobs hold `contents: read` and nothing else. It names
the release `dry-run`. Its body uses the version's changelog section when
there is one and `Unreleased` otherwise, so a rehearsal on the release
commit renders the body that will be released.

0.2.0's first rehearsal stopped in `check`, which refused a correct SBOM:
the install holds `@noble/hashes` twice, report-spec's 2.4.0 and the
1.8.0 pdfkit brings, and the check held every copy of a runtime
dependency's name to one version. The check was fixed on `main` before any
tag ([0017](docs/decisions/0017-the-sbom-describes-what-a-consumer-installs.md)),
and the tag named the commit a second, green rehearsal ran on.

Agents ask before dispatching it, and never tag or publish.

## If the run fails before `sign`

Nothing is signed or published until `sign` runs, so the tag names a
commit no release holds. Fix the cause on `main` through a pull request,
then move the tag to `main` and push it again:

```bash
git fetch origin
git tag -d v0.1.0
git push origin :refs/tags/v0.1.0
git tag -a v0.1.0 origin/main -m "Formancy Report 0.1.0"
git push origin v0.1.0
```

Where `check-sbom` alone is red, and says the SBOM and the install differ in
the version of a package neither this repository nor formancy publishes, a
release of that package came between the two times npm was asked. Run the
`sbom` job again, which runs `check-sbom` after it; `check-sbom` by itself
would judge the same SBOM again.

0.1.0's first tag stopped in `check`, which refused the SBOM, and was moved
to the commit that fixed it
([0017](docs/decisions/0017-the-sbom-describes-what-a-consumer-installs.md)).
Once `sign` has started, a tag is never moved: Rekor and npm may already
hold what it named.

## If a step after npm fails

Only the GitHub release comes after npm. Run the failed `github-release` job
again, and nothing before it is.

If `publish` itself stopped after some of the packages, wait until
`npm view <name>@<version> dist.integrity` answers for each one it published,
which can take minutes, then run the failed `publish` job again:
`scripts/release/publish.mjs` skips every version npm already holds with the
same bytes, and refuses one npm holds with other bytes. Signatures are logged
in Rekor before npm is reached, and those entries stay even when a release
never happens.

| Job and step | What cannot be taken back | Can fail on | Already done when it fails |
|---|---|---|---|
| `sign`: `sign-sbom` | a Rekor log entry | Sigstore | nothing published |
| `sign`: `sign-report` | a Rekor log entry for each of the report's two files | Sigstore | the SBOM's signature |
| `publish`: `npm-publish` | each version number on npm, forever | the registry; any one of the packages | the signatures |
| `github-release` | nothing: a release can be edited or deleted | the GitHub API | npm |

The three were one job, `publish`, for 0.1.0 to 0.5.0, and every step of each
of the five succeeded. 0.6.0 was the first to run them as three, on 29 December
2026, 0.7.0 the second, a day later, and every step of both succeeded too. Neither path above, a `github-release`
run again or a `publish` run again over versions npm already holds, has ever run:
`scripts/workflows.test.mjs` holds the jobs' shape, and
`scripts/release/publish.test.mjs` what it decides about a version the
registry holds.

## The demo on formancy.ai

Cloudflare deploys the Studio at https://formancy.ai/report/ on every push
to `main`, through Workers Builds
([0018](docs/decisions/0018-the-studio-demo-is-served-at-formancy-ai-report.md)).
The Worker `formancy-report-studio` is connected to this repository. It
builds with `pnpm build` and deploys with `node scripts/demo.mjs`, the two
halves of `pnpm demo:deploy`, with the settings in
[REPO-METADATA.md](.github/REPO-METADATA.md#the-demos-worker-on-cloudflare).
So the demo is main's Studio, not the latest release's, and a release
needs nothing more for it. The product's pages ride the same deploy,
beside the Studio
([0021](docs/decisions/0021-the-product-pages-are-static-html-in-four-languages-beside-the-studio.md)).
They name the release the changelog's newest version heading names, so
they name a release from the moment its commit reaches `main`, before step
6 has published it.

`node scripts/demo.mjs` refuses:
- a checkout with changes;
- a Worker config in `apps/studio/wrangler.json` that is not the demo's;
- a missing build, the Studio's or the pages';
- a path both builds hold;
- a built page of either that asks for a file by an absolute path;
- a file of either build that Cloudflare reads as rules, a `_headers` or a
  `_redirects`, and a header `_headers` cannot carry as
  `scripts/demo-headers.mjs` states it.

Then it writes `_headers` from `scripts/demo-headers.mjs`, for
https://formancy.ai/report/: the content security policy and the other
headers every file of the demo is served with
([0051](docs/decisions/0051-the-demo-is-served-under-a-content-security-policy-that-admits-its-own-files-alone.md)).
And it deploys with the pinned Wrangler, with the commit in the
deployment's message. A failed build leaves the last deployment serving.
Its log is on the Worker's page in Cloudflare's dashboard, and nothing in
this repository reads it. After a deploy, open the address and see a
starter print, and open https://formancy.ai/report/en/ and its language
switcher; `curl -sI https://formancy.ai/report/` shows the headers it is
served with.

By hand, from a clean checkout, with a Cloudflare login that can edit
Workers on formancy.ai's zone:

```bash
npx --yes wrangler@4.146.0 login     # once per machine
pnpm demo:deploy
```

`node scripts/demo.mjs --dry-run`, after `pnpm build`, does everything but
the upload, with no login.

## Provenance

`npm publish --provenance` under `id-token: write` makes npm record a
[sigstore](https://www.sigstore.dev/) attestation binding each tarball to the
workflow run, the commit and the repository that built it. Anyone can check it:

```bash
npm audit signatures
```

**Requirements**: the repository is public, every manifest carries a
`repository` field matching it, and publishing happens from GitHub Actions.

## npm's trust

`npm publish` offers npm the `publish` job's GitHub identity before it reads the
token. Where npm has been told that a package trusts a run of `release.yml`, in
this repository, in the `npm` environment, npm takes it for a short-lived
credential of that one package
([npm's documentation](https://docs.npmjs.com/trusted-publishers),
[0134](docs/decisions/0134-npm-is-asked-to-take-the-releases-own-identity-and-what-signs-and-publishes-is-a-job-each.md)).
Renaming any of the three makes the release a stranger to npm. Where npm
refuses, the package is published with the token.

**Set it on the day of the tag.** npm drops a trust whose first publish has not
succeeded within two days; one a release has used stays. It takes an owner's npm
login with two-factor authentication, npm 11.15 or later, and a terminal: npm
prints a link for the second factor, for each package, and waits.

```bash
npm login
for name in report-ai report-builder-angular report-builder-core report-builder-react report-client report-core report-data-provider report-documents report-forms report-mcp report-render-docx report-render-pdf report-runtime report-server report-server-core report-signing report-spec; do
  npm trust github "@formancy/${name}" --file release.yml --repo sharkysan/formancy.ai-report --env npm --allow-publish
  npm trust list "@formancy/${name}"
done
```

npm checks none of it when it is set. The first to ask is `npm-identity`, on the
tag, and it cannot see whether npm lets the workflow publish or only stage a
release for a person to approve: `--allow-publish` is what allows it. A trust
that expired, or names the wrong thing, is not changed but replaced:
`npm trust revoke "@formancy/<name>" --id <the id npm trust list gives>`, then the
command above.

**After a release, read who npm says published it**, for each of the packages:
`npm view @formancy/report-core@<version> _npmUser`. For 0.5.0, 0.6.0 and 0.7.0 that is a
person's account, by the token; for a release npm took from the workflow it is
`GitHub Actions`. Once it is that for every package, the token goes, by a pull
request that takes out the `npm-token` job, the token in `publish` and
`--token-stands-in`. Then delete `NPM_TOKEN` from the `npm` environment, and
revoke it on npm if no other repository publishes with it.

**A new package** is not on npm, and npm trusts a workflow only with a package it
holds. Its first version is published with a token, and its trust set after.

## Secrets

`NPM_TOKEN` must be an Automation or Granular Access token. A classic token on
an account that enforces 2FA on writes demands a one-time password at publish
time, and the `npm-token` job checks for that beside the gates. A rehearsal
does not read it.

It is a secret of the `npm` environment, not of the repository. The two jobs
that read it, `npm-token` and `publish`, name that environment, and its
deployment policy admits only `v*` tags. So a workflow pushed to any other
branch or tag cannot read it, where a repository secret could be read by a
workflow on any branch a collaborator pushes. The environment and its policy
are repository settings ([REPO-METADATA.md](.github/REPO-METADATA.md)).
`scripts/workflows.test.mjs` holds that the jobs name the environment.
Nothing here can check that the policy is set.
