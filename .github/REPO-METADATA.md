# Repository metadata

Kept here because GitHub's description, topics and settings live in the
repository's settings, not in the tree. This file is the reviewable source for
what should be set there. Nothing in the repository can read those settings,
so nothing fails when they drift from this file; it is held by review.

## Description

> Design paginated PDF reports from formancy forms, Formancy Data datasets or
> your own JSON, in native Angular and React editors. Source-available; free
> to evaluate and develop, paid in production.

## Topics

```
reporting
report-designer
pdf
pdf-generation
angular
react
typescript
self-hosted
source-available
formancy
```

## Apply

```bash
gh repo edit sharkysan/formancy.ai-report \
  --description "Design paginated PDF reports from formancy forms, Formancy Data datasets or your own JSON, in native Angular and React editors. Source-available; free to evaluate and develop, paid in production." \
  --add-topic reporting --add-topic report-designer --add-topic pdf \
  --add-topic pdf-generation --add-topic angular --add-topic react \
  --add-topic typescript --add-topic self-hosted --add-topic source-available \
  --add-topic formancy \
  --delete-branch-on-merge
```

## Settings

As formancy.ai-data's, set on 2026-10-14:

| Setting | Value | Why |
|---|---|---|
| Delete branch on merge | on | A merged branch is deleted by the merge, never by hand (formancy.ai-data 0036) |
| Ruleset *Protect* | on the default branch: no deletion, no force-push, no bypass, no required check | `main`'s history cannot be rewritten or removed; GOVERNANCE.md says what it does not do |
| Secret scanning and push protection | on | A credential pushed by mistake is refused or reported |
| Dependabot alerts, and with them the dependency graph | on | `security.yml`'s dependency review refuses to run without the graph ("Dependency review is not supported on this repository") |
| Dependabot security updates | on | A vulnerable dependency becomes a pull request at once; `.github/dependabot.yml` says what else it opens ([0105](../docs/decisions/0105-dependabot-opens-the-pull-request-for-a-dependencys-advisory-and-merges-nothing.md)) |
| Private vulnerability reporting | on | `SECURITY.md` sends reporters to "Report a vulnerability", which exists only when this is on |
| Label `accessibility` | present | As in formancy.ai and formancy.ai-data |
| Environment `npm` | deployment policy: tags `v*` only | The only place `NPM_TOKEN` lives (below) |

## Website

https://formancy.ai/report/, the Studio's demo
([0018](../docs/decisions/0018-the-studio-demo-is-served-at-formancy-ai-report.md)), once it answers there:

```bash
gh repo edit sharkysan/formancy.ai-report --homepage https://formancy.ai/report/
```

## The demo's Worker on Cloudflare

The demo is a Cloudflare Worker connected to this repository by Workers
Builds, as formancy.ai's site is connected to its own (0018). Its settings
are in Cloudflare's dashboard, under the Worker's *Settings › Build*, where
nothing here can read them. `scripts/demo.test.mjs` holds the Worker, the
root directory, the branch and the two commands below to
`apps/studio/wrangler.json` and `pnpm demo:deploy`. Review holds the rest.

| Setting | Value | Why |
|---|---|---|
| Worker | `formancy-report-studio` | The name `apps/studio/wrangler.json` gives it |
| Git repository | `sharkysan/formancy.ai-report` | |
| Production branch | `main` | The demo is main's Studio |
| Builds for non-production branches | off | A branch's build would upload a version of the Worker from code no review has merged |
| Root directory | `/` | The workspace's root, where its lockfile is and `pnpm build` builds every package the Studio imports, and the product's pages |
| Build command | `pnpm build` | |
| Deploy command | `node scripts/demo.mjs` | It stages the Studio's build and the pages' build under `/report/` and runs the pinned Wrangler with `apps/studio/wrangler.json` (0021) |
| Build variables | none | Node from `.node-version`, the lowest major a host may run, which the install gate builds on too (0107); pnpm the version `packageManager` names, which the image's pnpm switches to |
| API token | the one Workers Builds generates | No Cloudflare token is held in GitHub |

## Search engines

The product's pages, served beside the Studio
([0021](../docs/decisions/0021-the-product-pages-are-static-html-in-four-languages-beside-the-studio.md)),
list themselves in https://formancy.ai/report/sitemap.xml. A search engine
learns of a sitemap from the site's robots.txt or from its owner, and
formancy.ai's robots.txt is formancy.ai's repository's, not this one's. So
one of these is done by hand, once, by whoever holds formancy.ai's Google
Search Console property:

- **Google Search Console**, property formancy.ai: *Sitemaps*, add
  `https://formancy.ai/report/sitemap.xml`, submit, and read back that it
  was fetched.
- **Or formancy.ai's robots.txt**, in that repository: a line
  `Sitemap: https://formancy.ai/report/sitemap.xml`, and no `Disallow`
  that covers `/report/`.

Nothing in this repository can do either, or check that a search engine
has read the sitemap or indexed a page. The Studio itself, at
`/report/`, says `noindex` and stays out of the sitemap.

## Secrets the workflows expect

| Secret | Used by | Without it |
|---|---|---|
| `CODECOV_TOKEN` | `gates.yml`'s coverage upload, passed by `ci.yml` and never by `release.yml`. A repository secret | The upload step is skipped, visibly; with the token set, a failed upload fails that package's `test` job |
| `NPM_TOKEN` | `release.yml`'s `npm-token` and `publish` jobs, on a tag only. A secret of the **`npm` environment**, not of the repository, so a workflow pushed to any other branch or tag cannot read it | A tag push is red in `npm-token`, which runs beside the gates rather than after them, and nothing is published; a rehearsal does not need it |

Both jobs that read `NPM_TOKEN` name the `npm` environment, and so does
`npm-identity`, which reads no secret: npm's trust in the release, set on npm
for each package and read by no test here, names that environment
([RELEASING.md](../RELEASING.md#npms-trust)). `scripts/workflows.test.mjs` holds
that those three name it and no other job does. The environment's deployment policy is a
setting of the repository, which no test here can read.
