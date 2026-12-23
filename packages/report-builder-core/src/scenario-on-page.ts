/**
 * The builder scenarios about the page edited on itself (0108): a text's
 * words opened from the outline with F2 and written where they stand, and a
 * component with no words of its own, which says so. A double click opens
 * the same words and a pointer draws a width, which each builder's own
 * suite and the Studio's browser gate drive: a scenario has no such step.
 */
import type { ReportDefinition } from '@formancy/report-spec'
import { componentAt } from '@formancy/report-spec'
import { scenarioReport } from './scenario-report.js'
import type { BuilderScenario, ScenarioQuery, ScenarioStep } from './scenario-steps.js'
import { editorText } from './text.js'
import type { EditorLocale } from './text.js'

/** The literal words of the text `id`. */
const wordsOf = (report: ReportDefinition, id: string): string => {
  const component = componentAt(report, id)?.component
  return component?.kind === 'text' ? component.content.map((run) => (run.kind === 'text' ? run.text : `[${run.kind}]`)).join('') : ''
}

/** The scenarios about words written on the page, in the editor's words for `locale`. */
export function onPageScenarios(locale: EditorLocale): readonly BuilderScenario[] {
  const t = editorText(locale)
  const row = (name: string): ScenarioQuery => ({ role: 'treeitem', name })
  const open = (name: string): ScenarioQuery => ({ role: 'group', name: t('canvas.writing', { name }) })
  const word = (name: string): ScenarioQuery => ({ role: 'textbox', name: t('canvas.of', { name, field: t('field.text') }) })
  const said: ScenarioQuery = { role: 'status', name: '' }
  const spacer = t('kind.spacer')
  const scenario = (name: string, steps: readonly ScenarioStep[]): BuilderScenario => ({ name, locale, report: scenarioReport, steps })

  return [
    scenario('write a text where it stands from the keyboard, and undo it', [
      { do: 'click', ...row('Introduction') },
      { do: 'focus', ...row('Introduction') },
      { do: 'press', key: 'F2' },
      { expect: 'present', ...open('Introduction') },
      { expect: 'focused', ...word('Introduction') },
      { expect: 'value', ...word('Introduction'), value: 'Introduction' },
      { do: 'press', key: 'Enter', modifiers: ['Control'] },
      { expect: 'absent', ...open('Introduction') },
      { expect: 'focused', ...row('Introduction') },
      { do: 'press', key: 'F2' },
      { do: 'fill', ...word('Introduction'), text: 'Welcome' },
      { do: 'focus', ...row('Welcome') },
      { expect: 'document', says: 'the text says what was typed on the page', check: (report) => wordsOf(report, 'intro') === 'Welcome' },
      { expect: 'absent', ...open('Welcome') },
      { do: 'click', role: 'button', name: t('action.undo') },
      { expect: 'document', says: 'one undo gives the words back', check: (report) => wordsOf(report, 'intro') === 'Introduction' },
    ]),
    scenario('ask to write in a component with no words of its own, and be told', [
      { do: 'click', ...row(spacer) },
      { do: 'focus', ...row(spacer) },
      { do: 'press', key: 'F2' },
      { expect: 'text', ...said, text: t('status.noWords', { name: spacer }) },
      { expect: 'absent', ...open(spacer) },
      { expect: 'focused', ...row(spacer) },
    ]),
  ]
}
