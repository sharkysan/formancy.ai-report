import type { ReportDefinition } from '@formancy/report-spec'
import { MAX_CHANGE_STEPS } from '../limits.js'
import { askChecked } from '../turn/ask.js'
import type { AskModel, Asked, AskOptions, Checkable, Verdict } from '../turn/ask.js'
import { CHANGE_COMPLAINTS, changeTurn } from './briefing.js'
import type { ChangeProblem } from './briefing.js'
import { changeRequest } from './request.js'
import type { ChangeRefusal, ChangeRequest, ChangeSelection } from './request.js'

/**
 * Asking a model for a change a person described, and reading what it
 * answers (0095), on the turn every request runs on: `askChecked` asks,
 * checks, and asks again with the latest problem alone, three turns at
 * the most (formancy.ai 0056); a decline ends the run on its turn
 * (formancy.ai 0158), a stop at once (formancy.ai 0157).
 *
 * **An answer is an object whose `steps` is a list** of at most
 * `MAX_CHANGE_STEPS` entries, and that is all the reader reads: asked
 * again, with that problem alone, are an answer that is no object, one
 * with no list of steps, one with none in it, one with too many, and a
 * decline with no reason. What a step holds is not the reader's: each is
 * held by the proposal, in report-core's words, and refused alone, so
 * that one step a model wrote wrongly costs its own row, never the turn.
 */

/** A step of an answer, under a key of the reader's own -- `s1` the first -- that every row and refusal names it by. */
export interface ChangeStep {
  readonly key: string
  /** The step as the model wrote it, unread: the proposal reads it. */
  readonly step: unknown
}

/** What a model answered, kept, beside what it was asked. */
export interface ChangeAnswer {
  readonly description: string
  readonly selected?: ChangeSelection
  /** The steps, in the answer's order. */
  readonly steps: readonly ChangeStep[]
}

const problem = (kind: ChangeProblem['kind'], detail: string) => ({ ok: false, problem: { kind, detail } }) as const

/** Whether `answer` -- what `readAnswer` found in a model's text -- is an answer to `request`, and its steps, keyed, if it is. */
export function checkChange(answer: Checkable, request: ChangeRequest): Verdict<ChangeAnswer, ChangeProblem> {
  if (answer === undefined) return problem('not-json', CHANGE_COMPLAINTS.notJson)
  if (answer.kind === 'unexplained-decline') return problem('unexplained-decline', CHANGE_COMPLAINTS.unexplainedDecline)
  const { steps } = answer.value as { readonly steps?: unknown }
  if (!Array.isArray(steps)) return problem('no-steps', CHANGE_COMPLAINTS.noSteps)
  if (steps.length === 0) return problem('no-step', CHANGE_COMPLAINTS.noStep)
  if (steps.length > MAX_CHANGE_STEPS) return problem('too-many-steps', CHANGE_COMPLAINTS.tooManySteps)
  return {
    ok: true,
    value: {
      description: request.description,
      ...(request.selected === undefined ? {} : { selected: request.selected }),
      steps: steps.map((step: unknown, index) => ({ key: `s${String(index + 1)}`, step })),
    },
  }
}

/** How a change's run ended: an answer kept, the ways a run of turns ends without one, or a request never asked, and why. */
export type ChangeResult =
  | { readonly ok: true; readonly answer: ChangeAnswer; readonly attempts: number }
  | Extract<Asked<ChangeAnswer, ChangeProblem>, { readonly ok: false }>
  | { readonly ok: false; readonly ended: 'not-asked'; readonly attempts: 0; readonly refusal: ChangeRefusal }

/**
 * Ask `ask` for the change `description` asks of `report`, with what the
 * person selected, and keep what it answers. A request refused before
 * anything is asked -- a blank description, one too long, a request past
 * its bound or one whose accounts could not be read within theirs --
 * ends the run before any turn. Resolves however the run ends, as
 * `askChecked` does; a RangeError where `selected` names what the report
 * does not hold.
 */
export async function askForChange(
  ask: AskModel<'change'>,
  report: ReportDefinition,
  description: string,
  selected?: ChangeSelection,
  options: AskOptions = {},
): Promise<ChangeResult> {
  const made = changeRequest(report, description, selected)
  if (!made.ok) return { ok: false, ended: 'not-asked', attempts: 0, refusal: made.refusal }
  const { request } = made
  const asked = await askChecked(
    ask,
    (latest: ChangeProblem | undefined) => ({ kind: 'change' as const, system: request.system, ...changeTurn(request.user, latest) }),
    (answer) => checkChange(answer, request),
    options,
  )
  return asked.ok ? { ok: true, answer: asked.value, attempts: asked.attempts } : asked
}
