import { describe, expect, test } from 'vitest'
import { COMPONENT_KINDS } from './components.js'
import { reportHash } from './hash.js'
import { MAX_LABEL_LENGTH } from './limits.js'
import { edited, getAt, refusals, richReport, setAt } from './test-support.js'
import { reportWords } from './translation.js'
import { validateReport } from './validate.js'
import { walkComponents } from './walk.js'

/**
 * What a person calls a part of the report (0126): a name on a component,
 * for whoever edits it, which prints nowhere. A component without one is
 * called by its words, as every report's was before the format had it.
 */

const TEXT = '/regions/body/0'

/** The fixture with `name` on its body's first text. */
const named = (name: unknown) => edited((report) => setAt(report, `${TEXT}/name`, name))

describe('what a person calls a component', () => {
  // A name the validator dropped, or refused on a kind nobody thought of,
  // would leave the part a list of parts cannot name.
  test('is read back on every kind of component, and is part of the report', () => {
    const report = edited((each) => {
      for (const { component, path } of walkComponents(richReport())) setAt(each, `${path}/name`, `Part ${component.id}`)
    })
    const outcome = validateReport(report)
    if (!outcome.valid) throw new Error(JSON.stringify(outcome.errors))
    const read = walkComponents(outcome.report).map(({ component }) => component)
    expect(read.map(({ id, name }) => [id, name])).toEqual(read.map(({ id }) => [id, `Part ${id}`]))
    expect(new Set(read.map(({ kind }) => kind))).toEqual(new Set(COMPONENT_KINDS))
    expect(reportHash(outcome.report)).not.toBe(reportHash(richReport()))
  })

  // A report saved before the format had the property opens, and hashes, as
  // it did: a key written into it would change every stored report.
  test('is absent where nobody named it', () => {
    const outcome = validateReport(richReport())
    expect(outcome.valid && Object.hasOwn(getAt(outcome.report, TEXT) as object, 'name')).toBe(false)
  })

  // A row of a list with nothing on it cannot be told from a fault of the
  // list; and a name is a line, not a paragraph.
  test('is refused where it says nothing, is no text or is no line', () => {
    expect(refusals(named(''))).toEqual([`blank-name ${TEXT}/name`])
    expect(refusals(named(' \u200b\n'))).toEqual([`blank-name ${TEXT}/name`])
    expect(refusals(named(7))).toEqual([`wrong-type ${TEXT}/name`])
    expect(refusals(named('x'.repeat(MAX_LABEL_LENGTH)))).toEqual([])
    expect(refusals(named('x'.repeat(MAX_LABEL_LENGTH + 1)))).toEqual([`too-long ${TEXT}/name`])
  })

  // It prints nowhere, so no language owes a word for it: counted as one, a
  // named report would be refused in every language it declares.
  test('is no word a translation owes', () => {
    const words = reportWords(named('Validity') as never).map(({ text }) => text)
    expect(words.length).toBeGreaterThan(0)
    expect(words).not.toContain('Validity')
  })
})
