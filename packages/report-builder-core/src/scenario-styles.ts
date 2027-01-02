/**
 * The scenarios of a report's styles (0156): the list after the languages,
 * the places that use a style shown first, the style made smaller and one
 * undo, a used style deleted only after a replacement, an unused one
 * without a question, and a name changed in one step.
 */
import type { ReportDefinition } from '@formancy/report-spec'
import { PROPERTY_ROLES } from './model-properties.js'
import { scenarioReport } from './scenario-report.js'
import type { BuilderScenario, ScenarioQuery } from './scenario-steps.js'
import { editorText } from './text.js'
import type { EditorLocale } from './text.js'

const header = (field: string) => ({ dataset: 'header' as const, field })

/** The invoice's address on three texts, in the editor's English labels. */
export function addressedReport(): ReportDefinition {
  return {
    ...scenarioReport(),
    id: 'addressed',
    title: 'Invoice',
    styles: [
      { id: 'heading', size: 14, bold: true },
      { id: 'address', size: 10 },
      { id: 'spare', size: 7 },
    ],
    datasets: {
      header: {
        id: 'invoice',
        fields: [
          { id: 'customer', type: 'string', label: 'Customer', nullable: false },
          { id: 'street', type: 'string', label: 'Street', nullable: false },
          { id: 'city', type: 'string', label: 'Town', nullable: false },
        ],
      },
    },
    regions: {
      reportHeader: [
        { id: 'customer', kind: 'text', style: 'address', content: [{ kind: 'field', field: header('customer') }] },
        { id: 'street', kind: 'text', style: 'address', content: [{ kind: 'field', field: header('street') }] },
        { id: 'city', kind: 'text', style: 'address', content: [{ kind: 'field', field: header('city') }] },
        { id: 'title', kind: 'text', style: 'heading', content: [{ kind: 'text', text: 'Invoice' }] },
      ],
      pageHeader: [],
      body: scenarioReport().regions.body,
      pageFooter: [],
      summary: [],
    },
  }
}

/** The scenarios, their names in `locale`. */
export function styleScenarios(locale: EditorLocale): readonly BuilderScenario[] {
  const t = editorText(locale)
  const change: ScenarioQuery = { role: 'button', name: t('action.changeStyle', { name: 'address' }) }
  const size: ScenarioQuery = { role: PROPERTY_ROLES.number, name: t('field.withUnit', { label: t('field.size'), unit: t('unit.pt') }) }
  const undo: ScenarioQuery = { role: 'button', name: t('action.undo') }
  return [
    {
      name: 'make the address style smaller after seeing its three places, and undo it in one step',
      locale,
      report: addressedReport,
      steps: [
        { expect: 'present', role: 'group', name: t('styles.heading') },
        { expect: 'present', role: 'group', name: t('styles.item', { name: 'address', count: 3 }) },
        { expect: 'present', role: 'button', name: '[Customer]' },
        { expect: 'present', role: 'button', name: '[Street]' },
        { expect: 'present', role: 'button', name: '[Town]' },
        { do: 'click', ...change },
        { do: 'choose', role: PROPERTY_ROLES.select, name: t('field.styleFont'), option: t('option.noFont') },
        { do: 'choose', role: PROPERTY_ROLES.select, name: t('field.align'), option: t('option.noAlign') },
        { expect: 'value', ...size, value: '10' },
        { do: 'fill', ...size, text: '8' },
        {
          expect: 'document',
          says: 'the address style is 8 points, and the three texts still wear it',
          check: (report) =>
            report.styles.find(({ id }) => id === 'address')?.size === 8 &&
            ['customer', 'street', 'city'].every((id) => report.regions.reportHeader.some((component) => component.id === id && component.style === 'address')),
        },
        { do: 'click', ...undo },
        {
          expect: 'document',
          says: 'the address style is 10 points again',
          check: (report) => report.styles.find(({ id }) => id === 'address')?.size === 10,
        },
      ],
    },
    {
      name: 'delete an unused style without a question, and a used one only after a replacement',
      locale,
      report: addressedReport,
      steps: [
        { do: 'click', role: 'button', name: t('action.removeStyle', { name: 'spare' }) },
        {
          expect: 'document',
          says: 'the unused style is gone',
          check: (report) => report.styles.every(({ id }) => id !== 'spare'),
        },
        { do: 'click', role: 'button', name: t('action.removeStyle', { name: 'address' }) },
        { expect: 'present', role: PROPERTY_ROLES.select, name: t('field.styleReplacement') },
        { do: 'choose', role: PROPERTY_ROLES.select, name: t('field.styleReplacement'), option: t('option.none') },
        { do: 'click', role: 'button', name: t('action.replaceStyle') },
        {
          expect: 'document',
          says: 'the address style is gone and the three texts wear none',
          check: (report) =>
            report.styles.every(({ id }) => id !== 'address') &&
            ['customer', 'street', 'city'].every((id) => report.regions.reportHeader.some((component) => component.id === id && component.style === undefined)),
        },
        { do: 'click', ...undo },
        {
          expect: 'document',
          says: 'the address style is back on the three texts',
          check: (report) => report.regions.reportHeader.filter((component) => component.style === 'address').length === 3,
        },
      ],
    },
    {
      name: 'rename a style, every user with it, in one undo step',
      locale,
      report: addressedReport,
      steps: [
        { do: 'click', ...change },
        { do: 'fill', role: PROPERTY_ROLES.text, name: t('field.styleName'), text: 'postal' },
        {
          expect: 'document',
          says: 'the style is postal, and the three texts wear it',
          check: (report) =>
            report.styles.some(({ id }) => id === 'postal') &&
            report.styles.every(({ id }) => id !== 'address') &&
            report.regions.reportHeader.filter((component) => component.style === 'postal').length === 3,
        },
        { do: 'click', ...undo },
        {
          expect: 'document',
          says: 'the style is address again',
          check: (report) =>
            report.styles.some(({ id }) => id === 'address') && report.regions.reportHeader.filter((component) => component.style === 'address').length === 3,
        },
      ],
    },
  ]
}
