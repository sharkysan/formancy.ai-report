/**
 * The scenario of a host's sample customers (0119): what each reads of the
 * text selected stands under its words, and follows an edit -- a value put
 * in, which one customer lacks, and the answer to what prints then. The
 * reader is the scenario's own few lines, as a host's is report-runtime's
 * `readTexts`, which this package does not depend on.
 */
import type { Inline, ReportDefinition } from '@formancy/report-spec'
import { componentAt, walkComponents } from '@formancy/report-spec'
import { PROPERTY_ROLES } from './model-properties.js'
import type { SampleCustomer, SampleReading } from './samples.js'
import { scenarioReport } from './scenario-report.js'
import type { BuilderScenario, ScenarioQuery, ScenarioStep } from './scenario-steps.js'
import { editorText } from './text.js'
import type { EditorLocale } from './text.js'

/** The scenario report with the value a sentence may print, which a customer may lack. */
function lettersReport(): ReportDefinition {
  return {
    ...scenarioReport(),
    datasets: { header: { id: 'visit', fields: [{ id: 'customer', type: 'string', label: 'Customer', nullable: true }] } },
  }
}

const CUSTOMER: Inline = { kind: 'field', field: { dataset: 'header', field: 'customer' } }

/** The text `content` for a customer whose name in the data is `named`, or who has none there. */
const printed = (content: readonly Inline[], named: string | null): string => content.map((run) => (run.kind === 'text' ? run.text : (named ?? ''))).join('')

/** A customer whose name in the data is `named`: what each text of a report of words and that name reads for them. */
const customer = (name: string, named: string | null): SampleCustomer => ({
  name,
  read: (report) => {
    const texts = walkComponents(report).flatMap(({ component }): [string, SampleReading][] => {
      if (component.kind !== 'text') return []
      const lacks = named === null && component.content.some((run) => run.kind === 'field')
      if (!lacks) return [[component.id, { kind: 'printed', text: printed(component.content, named), missing: [] }]]
      const omitted = component.whenMissing?.kind === 'omit'
      return [[component.id, { kind: omitted ? 'omitted' : 'gap', text: omitted ? '' : printed(component.content, named), missing: ['Customer'] }]]
    })
    return { ok: true, texts: new Map(texts), values: named === null ? [] : [{ run: CUSTOMER, text: named }] }
  },
})

export function sampleScenarios(locale: EditorLocale): readonly BuilderScenario[] {
  const t = editorText(locale)
  const tree = (name: string): ScenarioQuery => ({ role: 'treeitem', name })
  const name = t('field.text')
  const sentence: ScenarioQuery = { role: PROPERTY_ROLES.sentence, name }
  const read: ScenarioQuery = { role: 'group', name: t('samples.label') }
  const says = (text: string): ScenarioStep => ({ expect: 'text', ...read, text })
  const missing = { missing: 'Customer' }
  return [
    {
      name: 'see what each sample customer reads of a sentence, and what the one who lacks a value reads then',
      locale,
      report: lettersReport,
      samples: [customer('Ada', 'Ada Keller'), customer('Bo', null)],
      steps: [
        { expect: 'absent', ...read },
        { do: 'click', ...tree('Introduction') },
        says('Introduction'),
        { do: 'fill', ...sentence, text: 'Dear ' },
        { do: 'selectText', ...sentence, start: 5, end: 5 },
        { do: 'click', role: 'button', name: t('field.insertValue', { name }) },
        { do: 'click', role: 'menuitem', name: 'Customer' },
        { do: 'focus', role: 'button', name: t('action.undo') },
        says('Dear Ada Keller'),
        says(t('sample.gap', missing)),
        { do: 'choose', role: PROPERTY_ROLES.select, name: t('field.whenMissing'), option: t('option.missingOmit') },
        says(t('sample.omitted', missing)),
        { do: 'click', role: 'button', name: t('action.undo') },
        says(t('sample.gap', missing)),
        { do: 'click', ...tree(t('kind.spacer')) },
        { expect: 'absent', ...read },
      ],
    },
    {
      name: 'type a customer’s name by hand, be told, and put the value in its place',
      locale,
      report: lettersReport,
      samples: [customer('Ada', 'Ada Keller'), customer('Bo', 'Bo Lang')],
      steps: [
        { do: 'click', ...tree('Introduction') },
        { do: 'fill', ...sentence, text: 'Dear Ada Keller, welcome' },
        says(t('typed.says', { text: 'Ada Keller' })),
        { do: 'click', role: 'button', name: t('typed.use', { label: 'Customer' }) },
        { expect: 'focused', ...sentence },
        { expect: 'value', ...sentence, value: 'Dear [Customer], welcome' },
        {
          expect: 'document',
          says: 'the value stands where the name was typed',
          check: (report) => {
            const intro = componentAt(report, 'intro')?.component
            const [before, value, after] = intro?.kind === 'text' ? intro.content : []
            return (
              before?.kind === 'text' &&
              before.text === 'Dear ' &&
              JSON.stringify(value) === JSON.stringify(CUSTOMER) &&
              after?.kind === 'text' &&
              after.text === ', welcome'
            )
          },
        },
        says('Dear Bo Lang, welcome'),
        { expect: 'absent', role: 'button', name: t('typed.use', { label: 'Customer' }) },
        { do: 'click', role: 'button', name: t('action.undo') },
        { expect: 'value', ...sentence, value: 'Dear Ada Keller, welcome' },
      ],
    },
  ]
}
