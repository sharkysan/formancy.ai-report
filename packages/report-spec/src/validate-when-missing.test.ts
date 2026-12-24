import { describe, expect, test } from 'vitest'
import type { ReportDefinition } from './definition.js'
import { reportHash } from './hash.js'
import { writtenIn } from './report-in.js'
import { editable, edited, getAt, refusals, richReport, setAt } from './test-support.js'
import { reportWords, wordExpressionSites } from './translation.js'
import { validateReport } from './validate.js'
import { MISSING_KINDS } from './when-missing.js'

/**
 * What a text says prints when a value it reads is missing (0113): the
 * render waits, the text is left out, another text prints in its place, or
 * the value's place stays empty. A text that says none of them is one
 * written before the format had it, and is read as it was.
 */

const TEXT = '/regions/body/0'

/** The other text, reading a header field, a parameter and an expression, as a text's own runs may. */
const OTHER = [
  { kind: 'text', text: 'Ordered by ' },
  { kind: 'field', field: { dataset: 'header', field: 'customer' } },
  { kind: 'expression', expression: { cel: 'header.customer' } },
]

const ANSWERS = [{ kind: 'refuse' }, { kind: 'omit' }, { kind: 'replace', content: OTHER }, { kind: 'blank' }]

/** The fixture with `whenMissing` on its body's first text. */
const saying = (whenMissing: unknown) => edited((report) => setAt(report, `${TEXT}/whenMissing`, whenMissing))

/** The fixture saying it, as the validator hands it back; a refusal fails the test that asked. */
function accepted(whenMissing: unknown): ReportDefinition {
  const outcome = validateReport(saying(whenMissing))
  if (!outcome.valid) throw new Error(JSON.stringify(outcome.errors))
  return outcome.report
}

describe('what a text says prints when a value is missing', () => {
  // An answer the validator dropped would print the gap the author had
  // just said should never print, and nothing would say so.
  test('is read back whole, each answer, and is part of the report', () => {
    expect(ANSWERS.map(({ kind }) => kind)).toEqual(MISSING_KINDS)
    const hashes = new Set([reportHash(richReport())])
    for (const answer of ANSWERS) {
      const report = accepted(answer)
      expect(getAt(report, `${TEXT}/whenMissing`)).toEqual(answer)
      hashes.add(reportHash(report))
    }
    expect(hashes.size).toBe(1 + ANSWERS.length)
  })

  // A report saved before the format had the property must open, and hash,
  // as it did: a key written into it would change every stored report.
  test('is absent where a text says nothing', () => {
    const outcome = validateReport(richReport())
    expect(outcome.valid && Object.hasOwn(getAt(outcome.report, TEXT) as object, 'whenMissing')).toBe(false)
  })

  // An unknown answer is refused, never read as the nearest: "skip" taken
  // for no answer would print the gap.
  test('is refused in any other form, at what is wrong with it', () => {
    expect(refusals(saying({ kind: 'skip' }))).toEqual([`unknown-kind ${TEXT}/whenMissing/kind`])
    expect(refusals(saying('omit'))).toEqual([`wrong-type ${TEXT}/whenMissing`])
    expect(refusals(saying({}))).toEqual([`missing-property ${TEXT}/whenMissing/kind`])
    expect(refusals(saying({ kind: 'omit', content: OTHER }))).toEqual([`unknown-property ${TEXT}/whenMissing/content`])
    expect(refusals(saying({ kind: 'replace' }))).toEqual([`missing-property ${TEXT}/whenMissing/content`])
    expect(refusals(saying({ kind: 'replace', content: [] }))).toEqual([`too-few ${TEXT}/whenMissing/content`])
  })

  // The other text stands where the text does, so what its place forbids
  // is forbidden in it: a detail field has no row there to read, and a
  // page number no page in the body.
  test('holds another text to what the text itself is held to', () => {
    const replacing = (run: object) => refusals(saying({ kind: 'replace', content: [run] }))
    const at = `${TEXT}/whenMissing/content/0`
    expect(replacing({ kind: 'field', field: { dataset: 'detail', field: 'sku' } })).toEqual([`misplaced-detail-field ${at}/field`])
    expect(replacing({ kind: 'pageNumber' })).toEqual([`misplaced-page-counter ${at}`])
    expect(replacing({ kind: 'field', field: { dataset: 'header', field: 'nobody' } })).toEqual([`unknown-field ${at}/field/field`])
    expect(replacing({ kind: 'text', text: 'm', baseline: 'superscript' })).toEqual([])
  })

  // A signing place's caption, a code's content and a cell are no text:
  // the property there would look like an answer nobody reads.
  test('is a text’s alone', () => {
    expect(refusals(edited((report) => setAt(report, '/regions/body/1/whenMissing', { kind: 'omit' })))).toEqual([
      'unknown-property /regions/body/1/whenMissing',
    ])
  })

  // The other text is printed, so its words are words: left out of the
  // walk, a French render would print the German sentence.
  test('holds words a language translates, after the text’s own', () => {
    const report = accepted({ kind: 'replace', content: OTHER })
    const at = reportWords(report).map(({ path }) => path)
    expect(at.indexOf(`${TEXT}/whenMissing/content/0/text`)).toBe(at.indexOf(`${TEXT}/content/0/text`) + 1)
    expect(wordExpressionSites(report).map(({ path }) => path)).toContain(`${TEXT}/whenMissing/content/2/expression/cel`)
    const inFrench = editable(report)
    setAt(inFrench, '/translations', [{ locale: 'fr-CH', words: [{ word: 'Ordered by ', text: 'Commandé par ' }], expressions: [] }])
    const written = writtenIn(inFrench as unknown as ReportDefinition, 'fr-CH')
    expect(getAt(written, `${TEXT}/whenMissing/content/0/text`)).toBe('Commandé par ')
  })
})
