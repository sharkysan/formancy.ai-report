/**
 * The scenarios of a report's totals and parameters (0158): the lists after
 * the styles, a total added and put into a sentence, an unused one deleted
 * without a question, a used one only after a replacement, and a parameter
 * moved.
 */
import type { ReportDefinition } from '@formancy/report-spec'
import { PROPERTY_ROLES } from './model-properties.js'
import { scenarioReport } from './scenario-report.js'
import type { BuilderScenario } from './scenario-steps.js'
import { editorText } from './text.js'
import type { EditorLocale } from './text.js'

/** A report with amounts, a total the payment does not pay, and two parameters. */
export function declaredReport(): ReportDefinition {
  return {
    ...scenarioReport(),
    id: 'declared',
    datasets: {
      header: { id: 'visit', fields: [{ id: 'customer', type: 'string', label: 'Customer', nullable: false }] },
      detail: { id: 'lines', fields: [{ id: 'amount', type: 'decimal', label: 'Amount', nullable: false, scale: 2 }] },
    },
    aggregates: [{ id: 'lines', fn: 'count' }],
    parameters: [
      { id: 'from', type: 'date', label: 'From', required: false, default: '2026-01-01' },
      { id: 'until', type: 'date', label: 'Until', required: false, default: '2026-01-31' },
    ],
  }
}

/** The scenarios, their names in `locale`. */
export function declarationScenarios(locale: EditorLocale): readonly BuilderScenario[] {
  const t = editorText(locale)
  return [
    {
      name: 'add a total, put it in a sentence, and undo the sentence in one step',
      locale,
      report: declaredReport,
      steps: [
        { do: 'click', role: 'button', name: t('action.addTotal') },
        { expect: 'present', role: 'group', name: t('totals.heading') },
        { expect: 'present', role: 'group', name: t('totals.item', { name: 'summe1', count: 0 }) },
        {
          expect: 'document',
          says: 'the new total sums the amount',
          check: (report) =>
            report.aggregates.some((item) => item.id === 'summe1' && item.fn === 'sum' && item.of?.kind === 'field' && item.of.field.field === 'amount'),
        },
        { do: 'click', role: 'treeitem', name: 'Introduction' },
        { do: 'click', role: 'button', name: t('field.insertValue', { name: t('field.text') }) },
        { do: 'click', role: 'menuitem', name: t('option.total', { name: 'summe1' }) },
        { do: 'click', role: 'treeitem', name: 'Findings' },
        {
          expect: 'document',
          says: 'the introduction prints the new total',
          check: (report) =>
            report.regions.body.some(
              (component) =>
                component.id === 'intro' &&
                component.kind === 'text' &&
                component.content.some((run) => run.kind === 'aggregate' && run.aggregate === 'summe1'),
            ),
        },
        { do: 'click', role: 'button', name: t('action.undo') },
        {
          expect: 'document',
          says: 'the introduction no longer prints the new total',
          check: (report) =>
            report.regions.body.some(
              (component) => component.id === 'intro' && component.kind === 'text' && component.content.every((run) => run.kind !== 'aggregate'),
            ),
        },
      ],
    },
    {
      name: 'delete an unused total without a question, and a used one only after a replacement',
      locale,
      report: declaredReport,
      steps: [
        { do: 'click', role: 'button', name: t('action.addTotal') },
        {
          expect: 'document',
          says: 'the unused total is there',
          check: (report) => report.aggregates.some((item) => item.id === 'summe1'),
        },
        { do: 'click', role: 'button', name: t('action.removeTotal', { name: 'summe1' }) },
        {
          expect: 'document',
          says: 'the unused total is gone',
          check: (report) => report.aggregates.every((item) => item.id !== 'summe1') && report.aggregates.some((item) => item.id === 'lines'),
        },
        { do: 'click', role: 'treeitem', name: 'Introduction' },
        { do: 'click', role: 'button', name: t('field.insertValue', { name: t('field.text') }) },
        { do: 'click', role: 'menuitem', name: t('option.total', { name: 'lines' }) },
        { do: 'click', role: 'button', name: t('properties.report') },
        { do: 'click', role: 'button', name: t('action.removeTotal', { name: 'lines' }) },
        { expect: 'present', role: PROPERTY_ROLES.select, name: t('field.styleReplacement') },
        { do: 'click', role: 'button', name: t('action.cancelTotal', { name: 'lines' }) },
        {
          expect: 'document',
          says: 'the used total is still there',
          check: (report) => report.aggregates.some((item) => item.id === 'lines'),
        },
      ],
    },
    {
      name: 'add a parameter with a default, and move it up',
      locale,
      report: declaredReport,
      steps: [
        { do: 'click', role: 'button', name: t('action.addParameter') },
        {
          expect: 'document',
          says: 'the new parameter has a default and is not required',
          check: (report) => report.parameters.some((item) => item.id === 'parameter1' && item.default === '' && item.required === false),
        },
        { do: 'click', role: 'button', name: t('action.moveParameterUp', { name: 'Parameter' }) },
        {
          expect: 'document',
          says: 'the new parameter stands before Until',
          check: (report) => report.parameters.map((item) => item.id).join(',') === 'from,parameter1,until',
        },
      ],
    },
  ]
}
