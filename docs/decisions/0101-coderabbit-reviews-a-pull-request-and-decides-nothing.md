# 0101 — CodeRabbit reviews a pull request and decides nothing, by formancy.ai's settings: no summary in the description, no commit to the branch, no approval, no linter of its own, and no generated file reviewed

- **Status:** reversed on 2026-12-22: the repository is taken out of the CodeRabbit GitHub App, the alternative this record turned down, because CodeRabbit was not reviewing here; `.coderabbit.yaml` and its guard are removed with it, and what follows is what was true while it was installed; numbered while 0100 was held by a branch not
  yet merged; takes formancy.ai's settings and its reasons,
  [formancy.ai 0276](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0276-coderabbit-reviews-a-pull-request-and-decides-nothing.md),
  which decides formancy.ai alone
- **Date:** 2026-12-21
- **Deciders:** Daniel Bacher
- **Verified by:** nothing since it was reversed. Until then:
  - **`scripts/coderabbit.test.mjs`**, in `pnpm test:repo`, which parses
    `.coderabbit.yaml` and fails when:
    - the file holds a setting nobody read against CodeRabbit's schema, or
      a value of a type or spelling the schema was not read to accept: a
      misspelt key, `language: 42`, `inheritance`, `enabled: "false"` as
      a string;
    - the summary is written into a pull request's description;
    - a finishing touch that commits to the branch is left on, by being
      named as on or by not being named at all: tests, fixes for its own
      comments, for a failing build and for a merge conflict;
    - another finishing touch or a post-merge action is added;
    - automatic approval is not stated as off, an author may have it
      approve their own pull request, or approval is turned on by its
      legacy spelling `request_changes_workflow`;
    - ESLint, Biome or Oxlint is left on;
    - a generated file is reviewed, or a path filter matches no file git
      holds, matches one nobody generates, or narrows the review to
      itself;
    - a guideline file names nothing, `CLAUDE.md` is not among them, or
      the guidelines are turned off.

    Its cases are formancy.ai's guard's, every one, in this repository's
    JavaScript and with this repository's generated files. Watched failing
    on 21 December 2026, each fault planted alone in `.coderabbit.yaml`
    and put back, both files' SHA-256 the same afterwards, with the case
    for it naming the fault: `high_level_summary: true`;
    `high_level_sumary` misspelt, which fails the first case and the
    summary's; `language: 42`; `inheritance: true`; `autofix`'s
    `enabled: "false"` as a string; `autofix` on; `unit_tests` left out;
    a `simplify` touch and a post-merge action added; automatic approval,
    an author's approval and `request_changes_workflow` each on; ESLint
    on; `!samples/**` removed, which leaves the samples reviewed, and
    written `!samples`, which matches no file; `!README.md` added, a file
    nobody generates; `codecov.yml` without its `!`; a guideline file
    that is not there, `CLAUDE.md` dropped and the guidelines turned off.
    And three faults planted in the guard, one for each way it finds a
    generated file below, each failing the case that says the generated
    files are no longer found.

  **Not mechanically enforced:** that CodeRabbit still spells each setting
  as it is written here. formancy.ai's file was read against CodeRabbit's
  `schema.v2.json` on 21 December 2026, which refuses a key it does not
  know (formancy.ai 0276); this file holds the same keys, and the same
  values but its path filters, which are strings as formancy.ai's are,
  and the schema was not read again for it. Nothing re-checks it when
  CodeRabbit changes its schema, and no review here had yet run under
  the file when this was written. That nothing requires CodeRabbit's
  check is GitHub's configuration: `main`'s ruleset *Protect* holds
  deletion and non-fast-forward alone, read from the API on 21 December
  2026, as [`.github/REPO-METADATA.md`](../../.github/REPO-METADATA.md)
  and [`GOVERNANCE.md`](../../GOVERNANCE.md) say, which no test here can
  read.

## Context

CodeRabbit, a hosted reviewer, is installed as a GitHub App on all four
formancy repositories. On formancy.ai it reviews a pull request
unasked, and formancy.ai configured it there after it wrote "Summary by
CodeRabbit" into a pull request's description, which was taken out by hand
before the merge
([formancy.ai 0276](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0276-coderabbit-reviews-a-pull-request-and-decides-nothing.md)).
That record decides formancy.ai alone, and says so.

Here it reviews only when somebody asks. Its comment on #152, #153 and
#154, on 21 December 2026, says this repository does not receive automatic
reviews "because it has fewer than 10 stars", offers a *Trigger review*
checkbox, and names its configuration: "No configuration file from this
repository applied", its layers "defaults". So the first review anybody
asks for here would run on CodeRabbit's defaults, which go further than a
reviewer's comments:

- **A summary** written into the pull request's description, under its
  author's name. A description is what its author says the change does,
  and a reviewer reads it as that; text nobody wrote there claims what
  nobody checked.
- **Finishing touches** that commit to the branch: unit tests it wrote,
  fixes for its own comments, for a failing build and for a merge
  conflict. CLAUDE.md asks for a test watched failing first, and a fix
  nobody reasoned about is not one somebody can defend in review.
- **Automatic approval**, off by default and one setting away. Whether a
  pull request merges is the maintainer's to decide, by reading it and
  its checks, since `main`'s ruleset requires none
  ([`GOVERNANCE.md`](../../GOVERNANCE.md)).
- **Its linters**: Biome and Oxlint, which lint by rules of their own, and
  ESLint, which by CodeRabbit's documentation runs without type
  information. This repository lints every TypeScript and JavaScript file
  by `@formancy/code-style`'s rules, type-aware ones included, and
  `verify` runs them
  ([0050](0050-every-typescript-and-javascript-file-is-linted-and-formatted-by-the-rules-the-four-repositories-share.md)).
- **A title check** that asks for a concise title, where a title here is a
  sentence saying what is true after the change.

CodeRabbit reads `.coderabbit.yaml` from the pull request's own branch, so
a pull request can change how it is itself reviewed, and the edit that
brings a default back is one line in a diff. By CodeRabbit's
documentation, a file that fails to parse or holds a value of the wrong
type is dropped for that review, and every default comes back with it.

Three of the files here are written whole by a generator: `codecov.yml`,
by `scripts/codecov-config.mjs`; the renderer trial's page,
`docs/renderer-trial.md`, by the corpus's trial run; and every file in
`samples/`, by `scripts/samples.mjs`
([0079](0079-every-starters-pdf-and-word-file-are-committed-as-samples-held-to-the-build-and-the-readme-draws-every-package-in-a-sketch.md)). A suggestion against any of
them is undone by the next run, and `pnpm test:repo` fails on a hand edit
to `codecov.yml` or a sample before then.

## Decision

CodeRabbit comments and decides nothing here, by formancy.ai's settings.
`.coderabbit.yaml` is formancy.ai's file at `74ca53f5` with this
repository's paths: the same settings under the same keys, turning off
what its defaults would have it do beyond commenting, unasked -- write a
summary into a description, commit to a branch, approve -- and ESLint,
Biome and Oxlint, whose findings repeat or argue with the rules `verify`
runs. The documents here are written in British English, so the language
stays `en-GB`, and the guidelines it reads are `CLAUDE.md` and
`CONTRIBUTING.md`, both here.

Its path filters leave out this repository's generated files and nothing
else, each found by the guard rather than listed by hand: a file whose
first line names its generator, `GENERATED by`, as `codecov.yml`'s does; a
Markdown page whose bold note opens with "Generated by" and names, in
code, a file git holds that writes it, as the renderer trial's does; and
every file in the folder `scripts/samples.mjs` exports as `SAMPLES`, whose
`--write` removes any file there it did not write, since a PDF, a Word
file and an XML carry no note of their own.

Nothing requires its check, and its comments are advice: not a gate and
not evidence that a change was read. This record decides Formancy Report
alone.

## Consequences

A pull request somebody asks CodeRabbit about gets comments from a reader
who is not its author, at no cost but reading time. Its description stays
what its author wrote, and nothing lands on its branch that a person did
not ask for.

What it costs:

- **A fix it would offer is typed by a person.** That is slower, and it
  is the point.
- **A review happens only when somebody asks for one.** A pull request
  nobody asked about carries no review, so CodeRabbit's silence here is
  evidence of nothing, and nor is a review that stopped at its rate
  limit, which formancy.ai met (formancy.ai 0276).
- **Its comment's own checkbox can still commit.** On 21 December 2026
  the comment that offers *Trigger review* also offered *Autofix*: "Keep
  fixing CodeRabbit findings and required CI, and resolving merge
  conflicts". Ticking it is a person's request, made where anybody can
  read it, as a command is. Whether the finishing touches turned off here
  take the box away is not known: no comment here had been made under
  this file when this was written.
- **What Biome, Oxlint and CodeRabbit's ESLint would have found** beyond
  `@formancy/code-style`'s rules is not reported. A rule worth having is
  added there, by 0050. Its other tools stay on: markdownlint and the rest
  lint what the shared rules do not reach, and only comment.
- **The file is held to CodeRabbit's names as of one day, read in another
  repository.** A setting CodeRabbit renames is no longer read, and
  nothing here notices, since the guard reads this file and the checkout,
  never CodeRabbit. And
  this is a copy: a change formancy.ai makes to its file reaches this one
  only through a pull request here, and nothing compares the two.
- **A file a script writes but that says nothing of itself is reviewed**:
  the README pictures' `docs/images/readme/captured.json` and the
  e-invoice gate's recordings in `scripts/e-invoice/recorded/`, each
  written by a script, never by hand, so a suggestion there is undone by
  the next recording. So is a generated region inside a file written by
  hand, such as the README's table of the starters, since a filter leaves
  out a file or nothing.
- **The file turns off features, not permissions.** Whatever the GitHub
  App was granted at install is GitHub's setting. A command from somebody
  with write access can still have CodeRabbit commit to a branch or open
  a pull request; that is that person's request, made in a comment
  anybody can read. Two placeholders still act by CodeRabbit's own rules:
  a description that contains `@coderabbitai summary` gets the summary
  written into it, and a title that contains `@coderabbitai` is
  rewritten.

## Alternatives considered

- **Citing formancy.ai 0276 alone, with the file and no record here.**
  That record decides formancy.ai and says that the other repositories are
  configured in their own. A reader here would meet a file whose reasons
  are in another repository, and whose costs that are this repository's
  own -- a review only when asked, the samples among the generated files
  -- are written nowhere.
- **No configuration, CodeRabbit's defaults.** It reviews only when asked
  here, so the defaults would bite only then, and every time: the
  summary written into the description and taken out by hand, as it was
  on formancy.ai, and commits offered on the branch. Taking text out by
  hand is a step somebody forgets.
- **Turning it off here**, by taking this repository out of the App's
  installation. That would lose a free reader that costs nothing until
  somebody asks it for a review, and then only the time spent reading its
  comments.
- **Settings held in one place for the four repositories**, CodeRabbit's
  web settings or a configuration this file inherits. No reviewer of this
  repository sees the web settings and no test can read them, and a
  `.coderabbit.yaml` on a branch would override them; `inheritance` is a
  setting nobody read against the schema, which the guard refuses.
- **Making its check required.** No check is required here
  ([`GOVERNANCE.md`](../../GOVERNANCE.md)), and by formancy.ai 0276 a
  required check that ends *neutral* at the rate limit would stop no
  merge for anything it found; it would only make a merge wait for a
  third party's service.
