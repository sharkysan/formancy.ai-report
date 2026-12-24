/**
 * The builder scenario of a host that changes the language the editor
 * speaks while a person works (0114): every label is in the new one, with
 * what was selected and what was typed as it stood, the edit before the
 * change undone after it, and the live region saying so in the new
 * language; and back again.
 */
import { scenarioReport } from './scenario-report.js'
import type { BuilderScenario, ScenarioQuery, ScenarioStep } from './scenario-steps.js'
import { PROPERTY_ROLES } from './model-properties.js'
import { EDITOR_LOCALES, editorText } from './text.js'
import type { EditorLocale } from './text.js'

export function editorLocaleScenarios(locale: EditorLocale): readonly BuilderScenario[] {
  const other = EDITOR_LOCALES[(EDITOR_LOCALES.indexOf(locale) + 1) % EDITOR_LOCALES.length] as EditorLocale
  const t = editorText(locale)
  const u = editorText(other)
  /** The live region: the one status with no name. */
  const said: ScenarioQuery = { role: 'status', name: '' }
  const field = (name: string): ScenarioQuery => ({ role: PROPERTY_ROLES.multiline, name })
  const speaks = (tag: EditorLocale): ScenarioStep => ({ do: 'host', action: { type: 'setEditorLocale', locale: tag } })
  return [
    {
      name: 'a host changes the language the editor speaks, and what a person has open stays',
      locale,
      report: scenarioReport,
      steps: [
        { do: 'click', role: 'treeitem', name: 'Introduction' },
        { do: 'fill', ...field(t('field.text')), text: 'Welcome' },
        speaks(other),
        { expect: 'text', ...said, text: u('status.editorLocale') },
        { expect: 'present', role: 'treeitem', name: 'Welcome', selected: true },
        { expect: 'value', ...field(u('field.text')), value: 'Welcome' },
        { expect: 'present', role: 'tree', name: u('pane.outline') },
        { expect: 'absent', role: 'button', name: t('action.undo') },
        { do: 'click', role: 'button', name: u('action.undo') },
        { expect: 'present', role: 'treeitem', name: 'Introduction', selected: true },
        speaks(locale),
        { expect: 'text', ...said, text: t('status.editorLocale') },
        { do: 'click', role: 'button', name: t('action.redo') },
        { expect: 'value', ...field(t('field.text')), value: 'Welcome' },
      ],
    },
  ]
}
