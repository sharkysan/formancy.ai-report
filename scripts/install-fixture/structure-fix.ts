/*
 * What both builders draw of a problem's Fix (0097), checked once, as
 * structure.ts checks the rest of what report-builder-core's README sets
 * out: the editors a Fix is offered in and asked from, and what of them
 * the markup a server renderer wrote must hold. Apart from structure.ts,
 * and from a described change, whose part a fix's run and review are
 * drawn in, because a Fix stands in the problems' list.
 */
import { BUILDER_SCENARIOS, createReportEditor, FIX_REPORT_ID, scenarioModel } from '@formancy/report-builder-core'
import type { EditorState, ReportEditor } from '@formancy/report-builder-core'
import { openReportSession } from '@formancy/report-core'
import { elementsIn, spokenText } from './markup.js'
import type { MarkupElement } from './markup.js'

/**
 * A Swiss German editor over the report of the shared scenario that
 * carries a fix's turn by hand, its introduction's condition naming no
 * parameter, given that scenario's relay: an error offered Fix, available,
 * beside a warning offered none.
 */
export function editorWithFix(): ReportEditor {
  const scenario = BUILDER_SCENARIOS.find((candidate) => candidate.model !== undefined && 'relay' in candidate.model && candidate.report().id === FIX_REPORT_ID)
  const script = scenario === undefined ? undefined : scenarioModel(scenario)
  if (scenario === undefined || script === undefined) throw new Error('no shared scenario carries a fix’s turn by hand')
  const opening = openReportSession(scenario.report())
  if (!opening.ok) throw new Error('the report a fix is asked of did not open a session')
  const editor = createReportEditor(opening.session, { locale: 'de-CH', model: script.model })
  const offered = editor.state().diagnostics.map(({ fix }) => fix !== null)
  if (!offered.includes(true) || !offered.includes(false))
    throw new Error('the report lists no problem with a Fix beside one without, so there is neither to see drawn')
  return editor
}

/**
 * The same editor with its Fix pressed and the fix's turn waiting on a
 * person: every Fix unavailable, the change's part asking, its box holding
 * the problem's sentence and the turn inside it. The run ends as the host
 * disposes of the editor.
 */
export async function editorAskingFix(): Promise<ReportEditor> {
  const editor = editorWithFix()
  const problem = editor.state().diagnostics.find(({ fix }) => fix !== null)
  if (problem === undefined) throw new Error('no problem is offered Fix')
  // Never answered: the run waits until the editor is disposed, which ends it as disposed.
  void editor.askFix(problem.key)
  // The run hands the relay its turn on its way, a few promises after Fix.
  for (let tick = 0; editor.state().change?.relay == null; tick += 1) {
    if (tick === 1000) throw new Error('the relay was handed no turn, so there is none to see drawn')
    await Promise.resolve()
  }
  if (editor.state().diagnostics.some(({ fix }) => fix?.available === true)) throw new Error('a Fix is available while the fix’s run waits')
  return editor
}

/**
 * Everything about a problem's Fix in `root` that is not as
 * report-builder-core's README says (0097): beside each problem whose
 * entry has one, after the problem's own button, one button by its part,
 * showing the state's word, named for the problem as the state says,
 * described by the problem's sentence, as the problem's button is, and
 * unavailable where the state says; and none beside a problem with none.
 */
export function fixProblems(root: MarkupElement, state: EditorState): string[] {
  const wrong: string[] = []
  const attribute = (element: MarkupElement | undefined, name: string): string | undefined => element?.attributes.get(name)
  const entries = elementsIn(root).filter((element) => attribute(element, 'data-report-part') === 'diagnostic')
  for (const [at, entry] of state.diagnostics.entries()) {
    const item = entries[at]
    if (item === undefined) continue
    const buttons = elementsIn(item).filter((element) => element.tag === 'button')
    const fixes = buttons.filter((button) => attribute(button, 'data-report-part') === 'diagnostic-fix')
    const { fix } = entry
    if (fix === null) {
      if (fixes.length > 0) wrong.push(`${entry.label} has a Fix the state does not offer`)
      continue
    }
    const [drawn] = fixes
    const described = attribute(drawn, 'aria-describedby')
    const message = described === undefined ? undefined : elementsIn(root).find((element) => attribute(element, 'id') === described)
    if (
      fixes.length !== 1 ||
      buttons.indexOf(drawn as MarkupElement) !== 1 ||
      attribute(drawn, 'aria-label') !== fix.label ||
      spokenText(drawn as MarkupElement) !== fix.text ||
      described !== attribute(buttons[0], 'aria-describedby') ||
      message === undefined ||
      spokenText(message) !== entry.message ||
      (attribute(drawn, 'aria-disabled') === 'true') === fix.available
    )
      wrong.push(
        `${entry.label} has not one Fix after it, named ${fix.label}, showing ${fix.text}, described by its sentence and ${fix.available ? 'available' : 'unavailable'}`,
      )
  }
  return wrong
}
