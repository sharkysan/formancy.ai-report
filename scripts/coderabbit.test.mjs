import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, matchesGlob, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, test } from 'vitest'
import { parse } from 'yaml'
import { SAMPLES } from './samples.mjs'

/**
 * CodeRabbit reviews a pull request here and decides nothing (0101), by
 * formancy.ai's settings and for its reasons (formancy.ai 0276).
 *
 * Its defaults go further than a reviewer's comments. It writes a summary
 * into the pull request's description, under its author's name. It offers
 * to commit to the branch: tests it wrote, fixes for its own comments, for a
 * failing build and for a merge conflict. And it would lint the code by
 * rules of its own, which are not the ones the four formancy repositories
 * share. Each is a setting in `.coderabbit.yaml`, and CodeRabbit reads that
 * file from the pull request's own branch, so the edit that brings one back
 * is a line in a pull request. That line looks like configuration. These
 * cases make it fail.
 *
 * A file CodeRabbit cannot read brings every default back at once: by its
 * documentation, a file that fails to parse or holds a value of the wrong
 * type is dropped for that review. So the first case holds the whole file to
 * the settings and values that were read against CodeRabbit's schema. What
 * this cannot check is that CodeRabbit still spells them this way. No copy
 * of its schema is held here, and a check that fetched it would answer from
 * the network, differently in CI than locally. formancy.ai's file was read
 * against `schema.v2.json` on 2026-12-21 (formancy.ai 0276), and this one
 * holds the same settings under the same keys; the schema was not read
 * again for it, which 0101 says.
 */
const repo = join(dirname(fileURLToPath(import.meta.url)), '..')

const text = () => readFileSync(join(repo, '.coderabbit.yaml'), 'utf8')
const settings = () => parse(text())

const boolean = (value) => typeof value === 'boolean'
const strings = (value) => Array.isArray(value) && value.every((each) => typeof each === 'string')

/**
 * Every setting the file may hold, each read against CodeRabbit's
 * `schema.v2.json` on 2026-12-21 for formancy.ai's file, with a test of the
 * values that schema accepts for it. The list is formancy.ai's guard's, key
 * for key: a setting added to the file is added here once somebody has read
 * it there.
 */
const read = {
  language: (value) => value === 'en-GB',
  'reviews.high_level_summary': boolean,
  'reviews.auto_approvals.enabled': boolean,
  'reviews.auto_approvals.allow_author_approval': boolean,
  'reviews.finishing_touches.unit_tests.enabled': boolean,
  'reviews.finishing_touches.autofix.enabled': boolean,
  'reviews.finishing_touches.fix_ci.enabled': boolean,
  'reviews.finishing_touches.resolve_merge_conflict.enabled': boolean,
  'reviews.pre_merge_checks.title.mode': (value) => value === 'off' || value === 'warning' || value === 'error',
  'reviews.in_progress_fortune': boolean,
  'reviews.sequence_diagrams': boolean,
  'reviews.path_filters': strings,
  'reviews.tools.eslint.enabled': boolean,
  'reviews.tools.biome.enabled': boolean,
  'reviews.tools.oxc.enabled': boolean,
  'knowledge_base.code_guidelines.enabled': (value) => value === true,
  'knowledge_base.code_guidelines.filePatterns': strings,
}

/** Each setting in a parsed document by its dotted path, `[path, value]`; a list is one setting. */
const leaves = (node, path = []) =>
  node !== null && typeof node === 'object' && !Array.isArray(node)
    ? Object.entries(node).flatMap(([key, value]) => leaves(value, [...path, key]))
    : [[path.join('.'), node]]

/** The finishing touches that commit to the branch, each enabled by CodeRabbit's default. */
const committing = ['unit_tests', 'autofix', 'fix_ci', 'resolve_merge_conflict']

/** Every file git holds, as a path from the repository's root. */
const tracked = () =>
  execFileSync('git', ['ls-files'], { cwd: repo, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
    .split('\n')
    .filter(Boolean)

/** The folder scripts/samples.mjs writes, as a path from the repository's root. */
const samples = relative(repo, SAMPLES).split(sep).join('/')

/**
 * The files a generator writes whole. Most are found by what each says of
 * itself: a first line naming the generator, as codecov.yml's does, or, for
 * a page, the bold note the renderer trial's opens with, naming the file
 * that writes it, which git holds. The samples are found by the code that
 * writes them, since a PDF, a Word file and an XML carry no note: every file
 * in the folder scripts/samples.mjs exports as `SAMPLES`, whose `--write`
 * removes any file there it did not write, and on which samples.test.mjs
 * fails. A generated region inside a file written by hand, such as the
 * README's table of the starters, is no file a filter could leave out.
 */
const generated = () => {
  const files = tracked()
  return files.filter((path) => {
    if (path.startsWith(`${samples}/`)) return true
    if (!/\.(md|ts|js|mjs|yml|yaml|json)$/.test(path) || !existsSync(join(repo, path))) return false
    const content = readFileSync(join(repo, path), 'utf8')
    if ((content.split('\n', 1)[0] ?? '').includes('GENERATED by')) return true
    const note = /^\*\*Generated by `([^`]+)`/m.exec(content)
    return path.endsWith('.md') && note !== null && files.includes(note[1])
  })
}

describe('the CodeRabbit configuration', () => {
  test("holds only settings read against CodeRabbit's schema, each with a value it accepts", () => {
    /*
     * A misspelt key, a value of the wrong type or a setting nobody read --
     * `inheritance`, which takes settings from elsewhere -- leaves every case
     * below passing on the keys they read, while CodeRabbit drops the file
     * and writes its summary into the description again. `enabled: "false"`
     * is a string here, and fails as one.
     */
    for (const [path, value] of leaves(parse(text()))) {
      const accepts = read[path]

      expect(accepts, `${path} was not read against CodeRabbit's schema`).toBeDefined()
      expect(accepts?.(value), `${path}: ${JSON.stringify(value)} is not a value the schema was read to accept`).toBe(true)
    }
  })

  test('writes no summary into the description of a pull request', () => {
    /*
     * With its default, CodeRabbit appends "Summary by CodeRabbit" to a pull
     * request's description, as it did to one of formancy.ai's, where the
     * summary was taken out by hand before the merge (formancy.ai 0276). A
     * description is what its author says the change does, and a reviewer
     * reads it as that. Text nobody wrote, under the author's name, claims
     * what nobody checked, where CLAUDE.md asks that nothing claim more than
     * a test shows.
     */
    expect(settings()?.reviews?.high_level_summary, 'the summary would be written into the description').toBe(false)
  })

  test('turns off every finishing touch that commits to the branch, and adds none', () => {
    /*
     * Each of these, on, puts a commit or a pull request on a contributor's
     * branch that a person did not write: tests nobody watched fail first,
     * where CLAUDE.md asks for a test watched failing, and fixes to a build or a
     * conflict that nobody reasoned about. A missing entry is CodeRabbit's
     * default, which is on, so absence fails here as well.
     */
    const touches = settings()?.reviews?.finishing_touches ?? {}

    for (const touch of committing) {
      expect(touches[touch]?.enabled, `finishing_touches.${touch} is not turned off`).toBe(false)
    }

    // Any other touch, `simplify` or one added under `custom`, commits the same way.
    const others = Object.entries(touches).filter(([name]) => !committing.includes(name))
    for (const [name, value] of others) {
      const on = Array.isArray(value) ? value.length > 0 : value?.enabled !== false
      expect(on, `finishing_touches.${name} is on`).toBe(false)
    }
  })

  test('runs no action after a merge', () => {
    // A post-merge action is a prompt CodeRabbit carries out on `main` after
    // the merge, past the last point at which anybody reviewed anything.
    expect(settings()?.reviews?.post_merge_actions ?? []).toEqual([])
  })

  test('approves nothing, and lets no author have it approve their own pull request', () => {
    /*
     * Whether a pull request merges is the maintainer's to decide, by
     * reading it and its checks, since no check here is required
     * (GOVERNANCE.md). `auto_approvals.enabled` is off by CodeRabbit's
     * default and stated anyway, so that turning it on is an edit to a line
     * here rather than a line nobody sees added. `request_changes_workflow`
     * is its legacy spelling, which turns the same thing on. Whether
     * `@coderabbitai approve` approves with it off, CodeRabbit's command
     * reference and its schema disagree, so an author is refused the command
     * as well.
     */
    const reviews = settings()?.reviews

    expect(reviews?.auto_approvals?.enabled, 'auto_approvals.enabled is not stated as off').toBe(false)
    expect(reviews?.auto_approvals?.allow_author_approval, 'an author could have it approve their own').toBe(false)
    expect(reviews?.request_changes_workflow ?? false, 'the legacy spelling turns approvals back on').toBe(false)
  })

  test('leaves linting to the rules this repository lints by', () => {
    /*
     * The four formancy repositories lint by one set of rules,
     * `@formancy/code-style`'s (0050), and `verify` runs them with every
     * rule, the type-aware ones included. Biome and Oxlint run rules of their
     * own, so their findings argue with rules already decided. CodeRabbit's
     * ESLint, by its documentation, runs without type information, so at
     * best it repeats part of a gate that has already run.
     */
    const tools = settings()?.reviews?.tools ?? {}

    for (const linter of ['eslint', 'biome', 'oxc']) {
      expect(tools[linter]?.enabled, `tools.${linter} would lint by other rules`).toBe(false)
    }
  })

  test('leaves every generated file out of a review, and nothing else', () => {
    /*
     * A suggestion against a generated file is undone by the next run of its
     * generator, and for codecov.yml and the samples `pnpm test:repo` fails
     * on a hand edit before then (codecov-config.test.mjs,
     * samples.test.mjs). So each one is left out, found as `generated` finds
     * it rather than listed here. A filter is matched against the files git
     * holds: one that matches none, such as a path that moved or a directory
     * without its `/**`, filters nothing and still reads as though it did,
     * and one that matches a file nobody generates hides it from review.
     */
    const files = tracked()
    const made = generated()
    const filters = settings()?.reviews?.path_filters ?? []
    const excluded = (path) => filters.some((filter) => matchesGlob(path, filter.slice(1)))

    expect(made, 'the generated files are no longer found').toEqual(expect.arrayContaining(['codecov.yml', 'docs/renderer-trial.md', 'samples/README.md']))
    for (const filter of filters) {
      expect(filter.startsWith('!'), `${filter} would narrow the review to itself`).toBe(true)
      const matched = files.filter((path) => matchesGlob(path, filter.slice(1)))
      expect(matched, `${filter} matches no file`).not.toEqual([])
      expect(
        matched.filter((path) => !made.includes(path)),
        `${filter} leaves out a file nobody generates`,
      ).toEqual([])
    }
    expect(
      made.filter((path) => !excluded(path)),
      'a generated file is reviewed',
    ).toEqual([])
  })

  test('reads its review guidelines from files that are there', () => {
    // A guideline file that was renamed, or guidelines turned off, is a
    // review against nothing, which nobody notices, because the review still
    // arrives.
    const guidelines = settings()?.knowledge_base?.code_guidelines
    const patterns = guidelines?.filePatterns ?? []

    expect(guidelines?.enabled ?? true, 'the guidelines are turned off').toBe(true)
    expect(patterns).toContain('CLAUDE.md')
    for (const pattern of patterns) {
      expect(existsSync(join(repo, pattern)), `${pattern} names nothing`).toBe(true)
    }
  })
})
