import { reportFacts } from '@formancy/report-core'
import type { StepDescriptor } from '@formancy/report-core'
import { DECLINE_KEY } from '@formancy/spec'
import { MAX_CHANGE_STEPS } from '../limits.js'
import { offeredCommands } from './commands.js'
import { ACCOUNT_MARKER } from './withheld.js'

/**
 * What a model is told when it is asked for a change a person described,
 * and what it is told was wrong with an answer
 * ([0095](../../../../docs/decisions/0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md)).
 *
 * Model-facing English, as the translation's briefing is (0085): the
 * answer is read against it, and what was wrong with one is told the
 * model in it; a person is told what happened in a builder's catalogue.
 * The same for every report and every language, so that a host's server
 * holds it by its kind and pins it by its digest, and
 * `briefing.test.ts` pins its text beside that digest. The commands are
 * report-core's `describeCommands()` narrowed to those `CHANGE_COMMANDS`
 * offers, and the format its `reportFacts()` whole, each as JSON: an
 * agent's model (0088) and the builder's are told the same format and
 * the same commands, read from the registry and never typed twice.
 */

/** The step the example answer shows: a real command, typed by its arguments, so that the shape a model copies is one the proposal holds. */
export const EXAMPLE_STEP = { command: 'updateComponent', args: ['title', 'text', { style: 'heading' }] } as const satisfies StepDescriptor

/** The answer's example, built rather than typed, so that the shape a model copies is the shape `reader.ts` reads. */
export const EXAMPLE_ANSWER = { steps: [EXAMPLE_STEP] } as const

/** The decline's example, by `@formancy/spec`'s key, as formancy's briefings build theirs. */
export const EXAMPLE_DECLINE = { [DECLINE_KEY]: '<why, for the person who asked>' } as const

/** The briefing a change is asked under: what the request holds, the rules, the one shape to answer in, the commands and the format. */
export function changeBriefing(): string {
  return [
    'You change the layout of a report for a report designer, which checks every step of your answer and shows each to a person before anything is used.',
    '',
    `You are given a request: JSON with "change", what the person asks for, in their words; "selected", where present, what they have selected in the designer, a component by "component" and a column of a table by "column" beside it, which "this" in their words refers to; "report", the report as you may change it: its "title", its "locale", the language its words are written in, its "page", "styles", "aggregates" and "regions", each region a list of components, every component and column whole with its words, its expressions and its conditions, but a QR code and an EPC QR code, shown only by what places them; its "datasets", the fields it reads, "header" one row and "detail" a row each, each field by "id", "type", "label", "nullable" and "scale"; its "parameters", the values a person supplies when it prints, each by "id", "type", "label" and "required"; and its "assets", each by "id" and "mediaType"; and "held", what the report carries that you are not shown and never change: "paymentPart", whether it carries a Swiss QR-bill, "eInvoice", the kind of its e-invoice or null, and "languages", the languages it is written in besides its own. Wherever a string is shown as ${JSON.stringify(ACCOUNT_MARKER)}, the report holds a bank account there that you are not shown: leave that string, and what holds it, as it is.`,
    '',
    'Rules:',
    '- Write commands in order. Each is applied to the report the ones before it left, and each must leave a report the format accepts on its own, as every edit a person makes in the designer does.',
    '- Name everything by the id the report holds it by, and give a new component or column an id nothing in the report holds.',
    '- Change only what "change" asks for.',
    '- Never add a field or a parameter. Where the change needs data the report does not read, decline, saying why.',
    "- Never change what \"held\" names, an EPC QR code's payment terms, a QR code's content or a signing place's signer.",
    `- Answer with one JSON object and nothing else, no commentary and no code fence: "steps", a list of at most ${String(MAX_CHANGE_STEPS)} steps, each "command", one of the commands below, and "args", its arguments after the report, in order. For example: ${JSON.stringify(EXAMPLE_ANSWER)}`,
    `- If you cannot make the change, answer ${JSON.stringify(EXAMPLE_DECLINE)} instead, the reason written in the language "change" is written in.`,
    '',
    `The commands you may use, each with its arguments after the report: ${JSON.stringify(offeredCommands())}`,
    '',
    `The format: ${JSON.stringify(reportFacts())}`,
  ].join('\n')
}

/** What was wrong with an answer, by kind. */
export type ChangeProblemKind = 'not-json' | 'no-steps' | 'no-step' | 'too-many-steps' | 'unexplained-decline'

/**
 * What was wrong with an answer, as the model is told it: each worded
 * from the request alone and never quoting what the model wrote, since a
 * turn's request is bounded (`MAX_MODEL_REQUEST_BYTES`) before the first
 * is asked. What a step holds is never a complaint: each step is held by
 * the proposal, and refused alone, in report-core's words.
 */
export const CHANGE_COMPLAINTS = {
  notJson: 'That was not a JSON object. Answer with the object alone: no commentary, no code fence.',
  noSteps: '"steps" is missing, or is not a list. Answer with "steps", a list of steps, each "command" and "args".',
  noStep: 'That answer holds no step. If you cannot make the change, decline, saying why; if you can, answer with its steps.',
  tooManySteps: `That answer holds more than ${String(MAX_CHANGE_STEPS)} steps. Make the change in at most ${String(MAX_CHANGE_STEPS)}, or decline, saying why.`,
  unexplainedDecline: `A decline needs a reason, written for the person who asked. If you cannot make the change, answer ${JSON.stringify(EXAMPLE_DECLINE)}; if you can, answer with its steps.`,
} as const

/** What was wrong with an answer, and what the model is told of it. */
export interface ChangeProblem {
  readonly kind: ChangeProblemKind
  readonly detail: string
}

/** Every problem an answer can have, each with what the model is told: the closed set a turn's request is measured with. */
export function changeProblems(): readonly ChangeProblem[] {
  return [
    { kind: 'not-json', detail: CHANGE_COMPLAINTS.notJson },
    { kind: 'no-steps', detail: CHANGE_COMPLAINTS.noSteps },
    { kind: 'no-step', detail: CHANGE_COMPLAINTS.noStep },
    { kind: 'too-many-steps', detail: CHANGE_COMPLAINTS.tooManySteps },
    { kind: 'unexplained-decline', detail: CHANGE_COMPLAINTS.unexplainedDecline },
  ]
}

/**
 * What one turn sends besides the briefing: the request, and from the
 * second turn the complaint about the last answer after it, for a host
 * that keeps no conversation, and alone as the follow-up, for one that
 * does (formancy.ai 0056), as the translation's turn is.
 */
export function changeTurn(user: string, latest: ChangeProblem | undefined): { readonly user: string; readonly followUp?: string } {
  if (latest === undefined) return { user }
  const complaint = `Your previous answer was rejected. Fix exactly this and answer again:\n${latest.detail}`
  return { user: `${user}\n\n${complaint}`, followUp: complaint }
}
