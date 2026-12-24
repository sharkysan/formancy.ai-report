/**
 * The builder scenarios of a value that may be missing (0113): the warning
 * that a text prints a gap, opened from the problems; the question it
 * stands on answered with another text, typed there; the answer changed,
 * and undone and redone from the toolbar; and the question not asked of a
 * text that reads no value.
 *
 * Their own report: an offer whose date until it is valid may be missing.
 */
import { diagnose } from '@formancy/report-core'
import { componentAt } from '@formancy/report-spec'
import type { ReportDefinition, WhenMissing } from '@formancy/report-spec'
import { MISSING_WORDS } from './missing-fields.js'
import { PROPERTY_ROLES } from './model-properties.js'
import { scenarioReport } from './scenario-report.js'
import type { BuilderScenario, ScenarioQuery, ScenarioStep } from './scenario-steps.js'
import { editorText } from './text.js'
import type { EditorLocale } from './text.js'

/** An offer: a heading, and a sentence that reads a date the data may not hold. */
export function offerReport(): ReportDefinition {
  const report = scenarioReport()
  return {
    ...report,
    datasets: { header: { id: 'offer', fields: [{ id: 'until', type: 'date', label: 'Valid until', nullable: true }] } },
    regions: {
      ...report.regions,
      body: [
        { id: 'title', kind: 'text', style: 'heading', content: [{ kind: 'text', text: 'Offer' }] },
        {
          id: 'valid',
          kind: 'text',
          content: [
            { kind: 'text', text: 'This offer is valid until ' },
            { kind: 'field', field: { dataset: 'header', field: 'until' } },
            { kind: 'text', text: '.' },
          ],
        },
      ],
    },
  }
}

/** Whether the offer's sentence says exactly `answer`, or nothing. */
const answers = (report: ReportDefinition, answer: WhenMissing | undefined): boolean => {
  const found = componentAt(report, 'valid')?.component
  return found?.kind === 'text' && JSON.stringify(found.whenMissing) === JSON.stringify(answer)
}

export function missingScenarios(locale: EditorLocale): readonly BuilderScenario[] {
  const t = editorText(locale)
  const tree = (name: string): ScenarioQuery => ({ role: 'treeitem', name })
  const question: ScenarioQuery = { role: PROPERTY_ROLES.select, name: t('field.whenMissing') }
  const other: ScenarioQuery = { role: PROPERTY_ROLES.multiline, name: t('field.otherText') }
  const sentence = 'This offer is valid until [Valid until].'
  const said = (says: string, answer: WhenMissing | undefined): ScenarioStep => ({ expect: 'document', says, check: (report) => answers(report, answer) })
  const replaced: WhenMissing = { kind: 'replace', content: [{ kind: 'text', text: 'This offer is valid on request.' }] }
  return [
    {
      name: 'say what prints when a value is missing, change the answer, and take the change back',
      locale,
      report: offerReport,
      steps: [
        { do: 'click', ...tree(sentence) },
        { expect: 'value', ...question, value: '' },
        { do: 'choose', ...question, option: t(MISSING_WORDS.replace) },
        { do: 'fill', ...other, text: 'This offer is valid on request.' },
        said('another text prints where the date is missing', replaced),
        { expect: 'document', says: 'nothing is left to warn of', check: (report) => diagnose(report).length === 0 },
        { do: 'choose', ...question, option: t(MISSING_WORDS.omit) },
        said('the text is left out where the date is missing', { kind: 'omit' }),
        { expect: 'absent', ...other },
        { do: 'click', role: 'button', name: t('action.undo') },
        said('the other text is back, with its words', replaced),
        { do: 'click', role: 'button', name: t('action.redo') },
        said('the text is left out again', { kind: 'omit' }),
        { do: 'click', ...tree('Offer') },
        { expect: 'absent', ...question },
      ],
    },
  ]
}
