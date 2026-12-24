/**
 * The scenarios of a text's words and values written as one sentence
 * (0118): a value put in where the caret is, from the keyboard, taken back
 * before the field is left and written in one step once it is, another put
 * in its place, and the menu closed with nothing chosen. What only typing
 * in an element the browser edits can show -- a value past the caret in
 * one press, cut and pasted -- each builder's own suite and the Studio's
 * browser gate hold.
 */
import type { Inline, ReportDefinition } from '@formancy/report-spec'
import { componentAt } from '@formancy/report-spec'
import { PROPERTY_ROLES } from './model-properties.js'
import { scenarioReport } from './scenario-report.js'
import type { BuilderScenario, ScenarioQuery } from './scenario-steps.js'
import { editorText } from './text.js'
import type { EditorLocale } from './text.js'

/** The scenario report with two values its introduction may print. */
function addressedReport(): ReportDefinition {
  return {
    ...scenarioReport(),
    datasets: { header: { id: 'visit', fields: [{ id: 'customer', type: 'string', label: 'Customer', nullable: false }] } },
    parameters: [{ id: 'visitor', type: 'string', label: 'Visitor', required: true }],
  }
}

const customer: Inline = { kind: 'field', field: { dataset: 'header', field: 'customer' } }
const visitor: Inline = { kind: 'parameter', parameter: 'visitor' }
const text = (words: string): Inline => ({ kind: 'text', text: words })

/** Whether the introduction is exactly `runs`. */
const reads = (report: ReportDefinition, ...runs: readonly Inline[]): boolean => {
  const found = componentAt(report, 'intro')?.component
  return found?.kind === 'text' && JSON.stringify(found.content) === JSON.stringify(runs)
}

export function sentenceScenarios(locale: EditorLocale): readonly BuilderScenario[] {
  const t = editorText(locale)
  const tree = (name: string): ScenarioQuery => ({ role: 'treeitem', name })
  const name = t('field.text')
  const sentence: ScenarioQuery = { role: PROPERTY_ROLES.sentence, name }
  const insert: ScenarioQuery = { role: 'button', name: t('field.insertValue', { name }) }
  const item = (label: string): ScenarioQuery => ({ role: 'menuitem', name: label })
  const byVisitor = t('option.parameter', { label: 'Visitor' })
  const dear = 'Dear , welcome'
  return [
    {
      name: 'put a value into a text where the caret is, take it back, and put it in again',
      locale,
      report: addressedReport,
      steps: [
        { do: 'click', ...tree('Introduction') },
        { do: 'fill', ...sentence, text: dear },
        { do: 'selectText', ...sentence, start: 5, end: 5 },
        { do: 'focus', ...insert },
        { do: 'press', key: 'Enter' },
        { expect: 'focused', ...item('Customer') },
        { do: 'press', key: 'Enter' },
        { expect: 'absent', ...item('Customer') },
        { expect: 'focused', ...sentence },
        { expect: 'value', ...sentence, value: 'Dear [Customer], welcome' },
        { do: 'press', key: 'z', modifiers: ['Control'] },
        { expect: 'value', ...sentence, value: dear },
        { do: 'click', ...insert },
        { do: 'click', ...item('Customer') },
        { do: 'click', ...tree('Findings') },
        {
          expect: 'document',
          says: 'the text prints the customer between its words',
          check: (report) => reads(report, text('Dear '), customer, text(', welcome')),
        },
        { do: 'click', ...tree('Dear [Customer], welcome') },
        { expect: 'value', ...sentence, value: 'Dear [Customer], welcome' },
        { do: 'click', role: 'button', name: t('action.undo') },
        { expect: 'document', says: 'one undo takes the value out again', check: (report) => reads(report, text(dear)) },
      ],
    },
    {
      name: 'put another value in the place of one, and close the menu with nothing chosen',
      locale,
      report: () => {
        const report = addressedReport()
        const body = report.regions.body.map((component) =>
          component.id === 'intro' && component.kind === 'text' ? { ...component, content: [text('For '), customer] } : component,
        )
        return { ...report, regions: { ...report.regions, body } }
      },
      steps: [
        { do: 'click', ...tree('For [Customer]') },
        { do: 'selectText', ...sentence, start: 4, end: 5 },
        { do: 'click', ...insert },
        { do: 'press', key: 'Escape' },
        { expect: 'absent', ...item(byVisitor) },
        { expect: 'focused', ...sentence },
        { expect: 'value', ...sentence, value: 'For [Customer]' },
        { do: 'click', ...insert },
        { do: 'focus', ...item(byVisitor) },
        { do: 'press', key: 'Enter' },
        { do: 'focus', role: 'button', name: t('action.undo') },
        { expect: 'document', says: 'the text prints the visitor in the customer’s place', check: (report) => reads(report, text('For '), visitor) },
        { expect: 'value', role: PROPERTY_ROLES.binding, name: t('field.part', { n: 2, kind: t('run.parameter') }), value: 'parameter:visitor' },
      ],
    },
  ]
}
