import { diagnose, SENTENCES } from '@formancy/report-core'
import type { Diagnostic, SentenceId } from '@formancy/report-core'
import type { ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { createReportEditor } from './editor.js'
import { PROBLEM_WORDS, problemSaid } from './problem-words.js'
import { offerReport } from './scenario-missing.js'
import { sessionOver, richReport } from './test-support.js'
import { editorText } from './text.js'

/**
 * A problem in the language of the person who edits the report (0115):
 * every sentence report-core can say, in German and in French, with the
 * values it names in their places.
 */

const LOCALES = ['de-CH', 'fr-CH'] as const
const IDS = Object.keys(SENTENCES) as SentenceId[]

/** The values a template names. */
const names = (template: string): string[] => [...template.matchAll(/\{(\w+)!?\}/g)].map(([, name]) => name as string)

/** `report` with `edit` applied to a copy of it. */
function broken(edit: (report: { -readonly [K in keyof ReportDefinition]: ReportDefinition[K] }) => void): Diagnostic[] {
  const report = JSON.parse(JSON.stringify(richReport())) as ReportDefinition
  edit(report)
  return [...diagnose(report)]
}

describe.each(LOCALES)('a problem in %s', (locale) => {
  const { sentences } = PROBLEM_WORDS[locale]

  // A name the English sentence has no value for would stand on the screen
  // in its braces; one left out on purpose, as an id beside the name of
  // what it is, is the translation's to say.
  test('names only values its sentence has', () => {
    for (const id of IDS) for (const name of names(sentences[id])) expect(names(SENTENCES[id]), `${id} {${name}}`).toContain(name)
  })

  // One left in English, or without its end, is a translation half done.
  test('is a whole sentence, and none is the English', () => {
    for (const id of IDS) {
      expect(sentences[id], id).toMatch(/^[A-ZÀ-Ý/{]/)
      expect(sentences[id], id).toMatch(/[.}]$/)
      expect(sentences[id], id).not.toBe(SENTENCES[id])
    }
  })

  // The gap's sentence sends a person to a question by its name: named
  // otherwise than the field is, it sends them nowhere.
  test('sends a person to the question that answers a gap by the name it has', () => {
    const [gap] = diagnose(offerReport())
    expect(gap?.code).toBe('gap-in-text')
    expect(problemSaid(gap as Diagnostic, locale)).toContain(editorText(locale)('field.whenMissing'))
    expect(problemSaid(gap as Diagnostic, locale)).toContain('Valid until')
  })

  // Said in the list, on the field and in the live region from one place,
  // and in English where the editor is.
  test('is said so in the list of problems and on its field', () => {
    const editor = createReportEditor(sessionOver(offerReport()), { locale })
    editor.dispatch({ type: 'select', id: 'valid' })
    const [entry] = editor.state().diagnostics
    const [gap] = diagnose(offerReport())
    expect(entry?.message).toBe(problemSaid(gap as Diagnostic, locale))
    expect(editor.state().properties.fields.find(({ key }) => key === '/whenMissing')?.error).toBe(entry?.message)
    editor.dispatch({ type: 'setEditorLocale', locale: 'en' })
    expect(editor.state().diagnostics[0]?.message).toBe(gap?.message)
  })

  // Every way the sample breaks, written: a value of a kind the language
  // cannot write, a list or a term, would leave its braces or "[object
  // Object]" on the screen.
  test('writes what each break of a report names, and leaves no brace', () => {
    const found = [
      ...broken((report) => {
        report.regions = { ...report.regions, body: [] }
      }),
      ...broken((report) => {
        report.regions = {
          ...report.regions,
          body: [
            { id: 'a', kind: 'text', content: [{ kind: 'expression', expression: { cel: 'header.nope + row.amount + foo + string(1.5)' } }] },
            { id: 'b', kind: 'text', content: [{ kind: 'expression', expression: { cel: 'string(now())' } }] },
            { id: 'c', kind: 'text', content: [{ kind: 'expression', expression: { cel: 'string(3 / 2)' } }] },
            { id: 'd', kind: 'text', content: [{ kind: 'expression', expression: { cel: 'string(size(params))' } }] },
            { id: 'e', kind: 'text', content: [{ kind: 'expression', expression: { cel: '"half' } }] },
          ],
        }
      }),
    ]
    expect(new Set(found.map(({ sentence }) => sentence.id)).size).toBeGreaterThan(8)
    for (const diagnostic of found) {
      const said = problemSaid(diagnostic, locale)
      expect(said).not.toMatch(/[{}]|\[object|undefined/)
      expect(said).not.toBe(diagnostic.message)
    }
  })
})

describe('what a problem names', () => {
  const total = (what: string): Pick<Diagnostic, 'message' | 'sentence'> => ({
    message: 'English',
    sentence: { id: 'totalUnprinted', values: { what: { term: what }, reads: { items: ['invoice.taxBasisTotal', 'invoice.lineTotal'], join: 'or' } } },
  })

  // A term of an e-invoice is known by its number wherever invoices are
  // read; one of the many the editor has no short name for keeps it.
  test('is a term of an e-invoice by its name and its number, or by its number', () => {
    expect(problemSaid(total('the invoice total amount without VAT (BT-109)'), 'de-CH')).toBe(
      'Auf der Seite fehlt, was im XML der E-Rechnung steht: Rechnungsbetrag ohne Umsatzsteuer (BT-109). Drucken Sie es mit invoice.taxBasisTotal oder invoice.lineTotal.',
    )
    expect(problemSaid(total("the buyer's reference (BT-10)"), 'fr-CH')).toContain('indication BT-10')
    expect(problemSaid(total('the total'), 'en')).toBe('English')
  })

  // A language by its tag is a code to whoever is asked to write in it.
  test('is a language by its name, and a long name cut as in English', () => {
    const missing = { message: 'English', sentence: { id: 'wordMissing', values: { word: 'x'.repeat(60), language: { language: 'fr-CH' } } } } as const
    expect(problemSaid(missing, 'de-CH')).toBe(
      `«${'x'.repeat(40)}…» ist noch nicht auf Französisch (Schweiz) geschrieben. Bis dahin wird auf Französisch (Schweiz) nichts gedruckt.`,
    )
  })
})
