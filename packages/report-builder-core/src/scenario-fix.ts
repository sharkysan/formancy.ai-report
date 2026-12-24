/**
 * The builder scenarios about a problem's fix (0097): a condition typed
 * broken listed with Fix beside its problem, and a warning report-ai
 * offers none for listed without; Fix asking the change with the
 * problem's sentence in the box, its subject selected and the keyboard
 * where 0095's Ask leaves it; the mend's row accepted, the status saying
 * the problem is gone, applied as one step, and one undo bringing the
 * problem back; an answer that does not fix the problem said, with no
 * row; the QR-bill's example account offered no Fix; Fix pressed while a
 * translation waits refused in the translation's sentence; and a fix's
 * turn carried by hand through a relay, the keyboard on Copy and the
 * request holding the problem's sentence. A runner makes a scenario's
 * editor with the model `scenarioModel` gives it.
 *
 * The answers are what a model writes, each step a command of
 * report-core's registry with its arguments, written out here; the
 * description is report-ai's `fixDescription` of the problem report-core
 * diagnoses in the report the steps leave, so that a box that held
 * anything else fails in the core's run of the scenarios, before either
 * builder's.
 */
import { changeRequest, fixDescription } from '@formancy/report-ai'
import { diagnose, openReportSession } from '@formancy/report-core'
import type { Diagnostic } from '@formancy/report-core'
import { componentAt } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import { languageName } from './languages.js'
import { PROPERTY_ROLES } from './model-properties.js'
import { billedReport } from './scenario-payments.js'
import { scenarioReport } from './scenario-report.js'
import type { BuilderScenario, ScenarioQuery, ScenarioStep } from './scenario-steps.js'
import { editorText } from './text.js'
import type { EditorLocale } from './text.js'
import { problemSaid } from './problem-words.js'

/** The id of the report the fix's scenarios open: what a test finds them by. */
export const FIX_REPORT_ID = 'site-visit-fix'

/** The introduction's condition, and the typo a person makes of it. */
const CONDITION = 'params.draft'
const TYPO = 'params.draf'

/** The scenario report, its introduction shown only for a draft: a boolean parameter the condition reads. */
function draftReport(): ReportDefinition {
  const report = scenarioReport()
  return {
    ...report,
    id: FIX_REPORT_ID,
    parameters: [{ id: 'draft', type: 'boolean', label: 'Draft', required: false, default: false }],
    regions: {
      ...report.regions,
      body: report.regions.body.map((component) => (component.id === 'intro' ? { ...component, visibleWhen: { cel: CONDITION } } : component)),
    },
  }
}

/** The report with the typo in the introduction's condition, as a person leaves it. */
function typoReport(): ReportDefinition {
  const report = draftReport()
  return {
    ...report,
    regions: {
      ...report.regions,
      body: report.regions.body.map((component) => (component.id === 'intro' ? { ...component, visibleWhen: { cel: TYPO } } : component)),
    },
  }
}

/** The problem report-core finds in the typo: a name no parameter has. */
function typoProblem(): Diagnostic {
  const problem = diagnose(typoReport()).find(({ code, componentId }) => code === 'expression-unknown-name' && componentId === 'intro')
  if (problem === undefined) throw new Error('the typo made no problem')
  return problem
}

/**
 * The request a relay shows for a fix of the typo, as a session holds
 * the report, the introduction selected, as one text: the briefing, a
 * blank line and what the run asks, verbatim.
 */
function fixRequestText(): string {
  const opened = openReportSession(typoReport())
  if (!opened.ok) throw new Error('the scenario report did not open a session')
  const made = changeRequest(opened.session.document(), fixDescription(typoProblem()), { component: 'intro' })
  if (!made.ok) throw new Error(`the fix was not asked: ${made.refusal.code}`)
  return [made.request.system, '', made.request.user].join('\n')
}

/** What the introduction's condition is in `report`. */
const conditionOf = (report: ReportDefinition): unknown =>
  (componentAt(report, 'intro')?.component as { readonly visibleWhen?: { readonly cel?: unknown } }).visibleWhen?.cel

/** What a model writes for `steps`, as report-ai reads an answer. */
const answer = (...steps: readonly { readonly command: string; readonly args: readonly unknown[] }[]): string => JSON.stringify({ steps })

/** The mend: the condition written again. */
const MEND = answer({ command: 'updateComponent', args: ['intro', 'text', { visibleWhen: { cel: CONDITION } }] })

/** An answer that is no fix: the introduction restyled, its condition left as it is. */
const RESTYLE = answer({ command: 'updateComponent', args: ['intro', 'text', { style: 'heading' }] })

/** The chat the relay's scenario names, at an address of the reserved `example` domain (RFC 2606). */
const CHAT = { name: 'Example Chat', href: 'https://chat.example/new' } as const

/** The scenarios, their names in `locale`. */
export function fixScenarios(locale: EditorLocale): readonly BuilderScenario[] {
  const t = editorText(locale)
  const button = (name: string, pressed?: boolean): ScenarioQuery => ({ role: 'button', name, ...(pressed === undefined ? {} : { pressed }) })
  const error = (where: string): string => t('problem.item', { severity: t('severity.error'), where })
  const warning = (where: string): string => t('problem.item', { severity: t('severity.warning'), where })
  const fix = (problem: string): ScenarioQuery => button(t('fix.askOne', { problem }))
  const fixIntro = fix(error('Introduction'))
  const condition: ScenarioQuery = { role: PROPERTY_ROLES.expression, name: t('field.visibleWhen') }
  const describe: ScenarioQuery = { role: 'textbox', name: t('change.describe') }
  const review: ScenarioQuery = { role: 'region', name: t('change.heading', { count: 1 }) }
  const toggle = (pressed?: boolean): ScenarioQuery =>
    button(t('change.acceptOne', { step: t('change.step', { n: 1 }), summary: t('change.do.updateComponent', { name: 'Introduction' }) }), pressed)
  const said: ScenarioQuery = { role: 'status', name: t('change.label') }
  /** The editor's own live region, the one status with no name. */
  const editorSaid: ScenarioQuery = { role: 'status', name: '' }
  const intro: ScenarioQuery = { role: 'treeitem', name: 'Introduction' }
  const findings: ScenarioQuery = { role: 'treeitem', name: 'Findings' }
  const typed: readonly ScenarioStep[] = [
    { do: 'click', ...intro },
    { do: 'fill', ...condition, text: TYPO },
    { expect: 'document', says: 'the introduction’s condition holds the typo', check: (report) => conditionOf(report) === TYPO },
  ]
  const scenario = (name: string, report: () => ReportDefinition, answers: readonly string[], steps: readonly ScenarioStep[]): BuilderScenario => ({
    name,
    locale,
    report,
    steps,
    model: { answers },
  })

  return [
    scenario(
      'a condition typed broken is listed with Fix, asked with the problem’s sentence, applied as one step, and undone',
      draftReport,
      [MEND],
      [
        ...typed,
        { expect: 'present', ...fixIntro },
        // A parameter no longer read is the data's, a problem report-ai offers no fix: listed without one.
        { expect: 'present', ...button(warning(t('problem.report'))) },
        { expect: 'absent', ...fix(warning(t('problem.report'))) },
        { expect: 'described', ...fixIntro, text: problemSaid(typoProblem(), locale) },
        { do: 'click', ...findings },
        { do: 'click', ...fixIntro },
        // The problem's sentence and place in the box, its subject selected, and the keyboard, which the Fix put on Ask, on the answer's Apply once it came (0104).
        { expect: 'value', ...describe, value: fixDescription(typoProblem()) },
        { expect: 'present', ...intro, selected: true },
        { expect: 'present', ...review },
        { expect: 'focused', ...button(t('fix.apply', { count: 0 })) },
        { expect: 'text', ...said, text: t('fix.status.every') },
        { do: 'click', ...toggle() },
        { expect: 'present', ...toggle(true) },
        { expect: 'text', ...said, text: t('fix.status.gone') },
        { do: 'click', ...button(t('fix.apply', { count: 1 })) },
        { expect: 'document', says: 'the condition is written again', check: (report) => conditionOf(report) === CONDITION },
        { expect: 'absent', ...fixIntro },
        { expect: 'text', ...editorSaid, text: t('fix.applied', { count: 1 }) },
        { do: 'click', ...button(t('action.undo')) },
        { expect: 'document', says: 'one undo brings the typo back', check: (report) => conditionOf(report) === TYPO },
        { expect: 'present', ...fixIntro },
      ],
    ),
    scenario(
      'an answer that leaves the problem there is said, with no row to apply',
      typoReport,
      [RESTYLE],
      [
        { do: 'click', ...fixIntro },
        { expect: 'text', ...said, text: t('fix.status.notFixed') },
        { expect: 'absent', ...review },
        // Asked once: the part waits for nothing more, and Ask and Fix are offered again.
        { expect: 'absent', ...button(t('change.stop')) },
        { expect: 'present', ...fixIntro },
        { expect: 'document', says: 'nothing of the model’s is written', unchanged: true, check: (report) => conditionOf(report) === TYPO },
      ],
    ),
    scenario(
      'a QR-bill that pays SIX’s example account is offered no Fix',
      billedReport,
      [],
      [
        { expect: 'present', ...button(warning(t('canvas.paymentPart'))) },
        { expect: 'absent', ...fix(warning(t('canvas.paymentPart'))) },
        { do: 'click', ...button(warning(t('canvas.paymentPart'))) },
        { expect: 'present', role: 'treeitem', name: t('canvas.paymentPart'), selected: true },
      ],
    ),
    scenario(
      'Fix pressed while a translation waits is refused in its sentence, and nothing is asked',
      () => ({ ...typoReport(), translations: [{ locale: 'fr-CH', words: [], expressions: [] }] }),
      [],
      [
        { do: 'choose', role: 'combobox', name: t('language.label'), option: t('language.missing', { name: languageName('fr-CH', locale), count: 4 }) },
        { do: 'click', ...button(t('translation.ask', { count: 4 })) },
        { do: 'click', ...fixIntro },
        { expect: 'text', ...editorSaid, text: t('translation.waiting', { language: languageName('fr-CH', locale) }) },
        // Refused, the keyboard stays on the Fix, the box as the person left it.
        { expect: 'focused', ...fixIntro },
        { expect: 'value', ...describe, value: '' },
      ],
    ),
    {
      name: 'carry a fix’s turn by hand: Fix takes the keyboard to Copy, and the request holds the problem’s sentence',
      locale,
      report: typoReport,
      model: { relay: true, chat: CHAT },
      steps: [
        { do: 'click', ...fixIntro },
        { expect: 'focused', ...button(t('relay.copy')) },
        { expect: 'value', role: 'textbox', name: t('relay.request'), value: fixRequestText() },
        { do: 'fill', role: 'textbox', name: t('relay.answer'), text: MEND },
        { do: 'click', ...button(t('relay.check')) },
        { expect: 'present', ...review },
        { do: 'click', ...toggle() },
        { do: 'click', ...button(t('fix.apply', { count: 1 })) },
        { expect: 'document', says: 'the condition the pasted answer wrote is applied', check: (report) => conditionOf(report) === CONDITION },
      ],
    },
  ]
}
