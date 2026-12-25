/**
 * The builder scenario of a part's name (0126): a sentence called what a
 * person calls it, found by that name in the outline, and called by its
 * words again when the name is taken back or emptied.
 */
import { componentAt } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import { PROPERTY_ROLES } from './model-properties.js'
import { offerReport } from './scenario-missing.js'
import type { BuilderScenario, ScenarioQuery, ScenarioStep } from './scenario-steps.js'
import { editorText } from './text.js'
import type { EditorLocale } from './text.js'

export function nameScenarios(locale: EditorLocale): readonly BuilderScenario[] {
  const t = editorText(locale)
  const row = (name: string): ScenarioQuery => ({ role: 'treeitem', name })
  const field: ScenarioQuery = { role: PROPERTY_ROLES.text, name: t('field.partName') }
  const words = 'This offer is valid until [Valid until].'
  const called = (says: string, name: string | undefined): ScenarioStep => ({
    expect: 'document',
    says,
    check: (report: ReportDefinition) => componentAt(report, 'valid')?.component.name === name,
  })
  return [
    {
      name: 'call a part by a name, find it by that, and take the name back',
      locale,
      report: offerReport,
      steps: [
        { do: 'click', ...row(words) },
        { expect: 'value', ...field, value: '' },
        { do: 'fill', ...field, text: 'Validity' },
        called('the sentence has the name', 'Validity'),
        { expect: 'present', ...row('Validity') },
        { expect: 'absent', ...row(words) },
        { do: 'click', role: 'button', name: t('action.undo') },
        called('the name is taken back', undefined),
        { expect: 'present', ...row(words) },
        { do: 'click', role: 'button', name: t('action.redo') },
        { do: 'click', ...row('Validity') },
        { do: 'fill', ...field, text: '' },
        called('a name emptied is no name', undefined),
        { expect: 'present', ...row(words) },
      ],
    },
  ]
}
