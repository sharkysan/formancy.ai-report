import { diagnoseByLanguage, reachChanges, tryEdit } from '@formancy/report-core'
import type { Diagnostic, DiagnosisByLanguage, MissingWords, Reach, RefusalCode, StepDescriptor } from '@formancy/report-core'
import { reportHash, reportWords, wordExpressionSites } from '@formancy/report-spec'
import type { ReportDefinition, ReportError } from '@formancy/report-spec'
import { characterRefusal } from '../translation/texts.js'
import { NOT_OFFERED, notOffered } from './commands.js'
import type { NotOffered } from './commands.js'
import type { ChangeAnswer, ChangeStep } from './reader.js'

/**
 * A model's change, held step by step before a person sees any of it
 * ([0095](../../../../docs/decisions/0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md)).
 *
 * **Every step is held as a person's would be**: one command, one report
 * the validator accepts, as each edit in a builder is one step validated
 * (0008). Each, in the answer's order, on the report the steps kept
 * before it left, is refused, alone, where it is:
 *
 * 1. a command `CHANGE_COMMANDS` does not offer, with its group's reason;
 * 2. refused by its command, in report-core's words;
 * 3. one that leaves a report the validator refuses, in its sentence;
 * 4. one that, with every step kept before it, reaches a payment or a
 *    signature, by report-core's `reachChanges`, named by its part, its
 *    id or its role and never by a value: the report it is held against
 *    compared with the report the step leaves, since the rows are one
 *    change of that report and none of it may reach. Compared with the
 *    report the step before left, a step is refused alike wherever
 *    report-core's comparison adds up, two that find nothing to one
 *    that finds nothing; they part where the one budget of parameters'
 *    defaults it spends over both reports runs out against the report
 *    held and not against the step before;
 * 5. one that writes a word, or an expression that prints words, in a
 *    character a report does not print, by `texts.ts`, the rule the
 *    translation's entries are held by;
 * 6. one that gives an error the report or a language did not give
 *    before, by report-core's `diagnoseByLanguage`, but a language's
 *    `word-missing`, in report-core's sentence; a new warning is kept on
 *    its row.
 *
 * A step that stands becomes a row, and the next step runs on the report
 * it leaves; a refused one is taken out, and the next runs without it, so
 * that a step that stood on it is refused in its own words. The rows in
 * order are one valid batch against the report's hash.
 */

/** A step that stands: one command of the batch, the report it found and the one it leaves, and the warnings it gives that the report did not. */
export interface ChangeRow {
  readonly key: string
  readonly step: StepDescriptor
  readonly before: ReportDefinition
  readonly after: ReportDefinition
  readonly warnings: readonly Diagnostic[]
}

/** Why a step is no row, in the order a step is held. */
export type ChangeRefusalReason = 'not-offered' | 'command' | 'invalid' | 'reaching' | 'character' | 'diagnostic'

/** What refused a step, with the sentence that refused it, for a person. */
export type StepRefusal =
  | { readonly reason: 'not-offered'; readonly group: NotOffered; readonly message: string }
  | { readonly reason: 'command'; readonly code: RefusalCode; readonly message: string }
  | { readonly reason: 'invalid'; readonly errors: readonly ReportError[]; readonly message: string }
  | { readonly reason: 'reaching'; readonly reaches: readonly Reach[]; readonly message: string }
  | { readonly reason: 'character'; readonly message: string }
  | { readonly reason: 'diagnostic'; readonly diagnostic: Diagnostic; readonly message: string }

/** A step refused, as the model wrote it, and why. */
export type RefusedStep = { readonly key: string; readonly step: unknown } & StepRefusal

/** What each language the report declares would lack with every row applied, as report-core says it. */
export interface LanguageLack {
  readonly locale: string
  readonly missing: MissingWords
}

/** A model's change, held still against one version of the report. */
export interface ChangeProposal {
  /** `reportHash` of the report it was held against: a batch of its rows applied with it is refused `stale-document` once the report moved. */
  readonly expectedHash: string
  /** Every step that stands, in the answer's order: a valid batch. */
  readonly rows: readonly ChangeRow[]
  readonly refused: readonly RefusedStep[]
  /** The report every row leaves: what a preview of the change renders. */
  readonly after: ReportDefinition
  readonly languages: readonly LanguageLack[]
}

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> => typeof value === 'object' && value !== null && !Array.isArray(value)

/** What a reach is, named by its part, its id or its role. */
function reachSaid(reach: Reach): string {
  switch (reach.reaches) {
    case 'paymentPart':
      return 'the QR-bill'
    case 'eInvoice':
      return 'the e-invoice'
    case 'printedAccount':
      return `${JSON.stringify(reach.id)}, whose words hold an account`
    case 'epcQrCode':
      return `the EPC QR code ${JSON.stringify(reach.id)}`
    case 'qrCode':
      return `the QR code ${JSON.stringify(reach.id)}`
    case 'signingPlace':
      return `whom the signing place ${JSON.stringify(reach.id)} asks to sign`
    case 'signers':
      return `when the role ${JSON.stringify(reach.role)} is asked to sign or date, or how its places print`
  }
}

/**
 * A diagnostic's identity, where it stands by what it is about rather than
 * by its pointer, which a step that inserts or moves a component moves.
 * Shared with `fix.ts`, whose verdict finds a problem again by it, and
 * exported within the package alone.
 */
export const identity = ({ language, code, componentId, columnId, message }: Diagnostic): string =>
  JSON.stringify([language ?? null, code, componentId ?? null, columnId ?? null, message])

/** Every diagnostic `diagnosis` gives, the report's own and each language's. */
const allOf = (diagnosis: DiagnosisByLanguage): readonly Diagnostic[] => [
  ...diagnosis.diagnostics,
  ...diagnosis.languages.flatMap(({ diagnostics }) => diagnostics),
]

/**
 * What `next` gives that `previous` did not, each counted: a diagnostic
 * given once more than before is new. Shared with `fix.ts`, whose verdict
 * says what a fix gives by the identity a step is held by, and exported
 * within the package alone.
 */
export function newDiagnostics(previous: DiagnosisByLanguage, next: DiagnosisByLanguage): readonly Diagnostic[] {
  const counts = new Map<string, number>()
  for (const each of allOf(previous)) counts.set(identity(each), (counts.get(identity(each)) ?? 0) + 1)
  return allOf(next).filter((each) => {
    const left = counts.get(identity(each)) ?? 0
    counts.set(identity(each), left - 1)
    return left <= 0
  })
}

/** Each word and word expression `after` holds that `before` does not, by its text: what a step adds or changes. */
function wordsWritten(before: ReportDefinition, after: ReportDefinition): readonly { readonly text: string; readonly expression: boolean }[] {
  const words = new Set(reportWords(before).map(({ text }) => text))
  const expressions = new Set(wordExpressionSites(before).map(({ cel }) => cel))
  return [
    ...reportWords(after).flatMap(({ text }) => (words.has(text) ? [] : [{ text, expression: false }])),
    ...wordExpressionSites(after).flatMap(({ cel }) => (expressions.has(cel) ? [] : [{ text: cel, expression: true }])),
  ]
}

/** A step held: the row it makes and the diagnosis of the report it leaves, or what refused it. */
type Held =
  | {
      readonly ok: true
      readonly step: StepDescriptor
      readonly after: ReportDefinition
      readonly warnings: readonly Diagnostic[]
      readonly diagnosis: DiagnosisByLanguage
    }
  | { readonly ok: false; readonly refusal: StepRefusal }

const refused = (refusal: StepRefusal): Held => ({ ok: false, refusal })

/** `step` held on `working`, whose diagnosis is `diagnosis`, as the steps kept so far left `base`. */
function holdStep(base: ReportDefinition, working: ReportDefinition, diagnosis: DiagnosisByLanguage, step: unknown): Held {
  if (!isRecord(step)) return refused({ reason: 'command', code: 'invalid-arguments', message: 'it is not a command: an object naming one, and its arguments' })
  const group = notOffered(step.command)
  if (group !== undefined) return refused({ reason: 'not-offered', group, message: `${JSON.stringify(step.command)} is not offered: ${NOT_OFFERED[group]}` })
  const descriptor = step as StepDescriptor
  const outcome = tryEdit(working, (draft) => draft.apply(descriptor))
  if (!outcome.ok) {
    return outcome.code === 'invalid-document'
      ? refused({ reason: 'invalid', errors: outcome.errors ?? [], message: outcome.message })
      : refused({ reason: 'command', code: outcome.code, message: outcome.message })
  }
  const after = outcome.report
  const reaches = reachChanges(base, after)
  if (reaches.length > 0) {
    const said = reaches.map(reachSaid).join('; ')
    return refused({ reason: 'reaching', reaches, message: `it would change ${said}: a proposal never does, and a person changes it in its own fields` })
  }
  for (const { text, expression } of wordsWritten(working, after)) {
    const character = characterRefusal(text, expression)
    if (character !== undefined) return refused({ reason: 'character', message: character.message })
  }
  const next = diagnoseByLanguage(after)
  const given = newDiagnostics(diagnosis, next)
  const error = given.find(({ severity, code, language }) => severity === 'error' && !(code === 'word-missing' && language !== undefined))
  if (error !== undefined) return refused({ reason: 'diagnostic', diagnostic: error, message: error.message })
  return { ok: true, step: descriptor, after, warnings: given.filter(({ severity }) => severity === 'warning'), diagnosis: next }
}

/**
 * `steps` held in order against `report`, each on the report the steps
 * kept before it left: the rows that stand, what refused each other step,
 * the report the rows leave and what each language would lack there. The
 * rule `proposeChange` holds an answer by, exported so that a subset of
 * rows -- those a person accepted -- is held by the rule that made them.
 */
export function holdChange(report: ReportDefinition, steps: readonly ChangeStep[]): ChangeProposal {
  const rows: ChangeRow[] = []
  const refusals: RefusedStep[] = []
  let working = report
  let diagnosis = diagnoseByLanguage(report)
  for (const { key, step } of steps) {
    const held = holdStep(report, working, diagnosis, step)
    if (!held.ok) {
      refusals.push({ key, step, ...held.refusal })
      continue
    }
    rows.push({ key, step: held.step, before: working, after: held.after, warnings: held.warnings })
    working = held.after
    diagnosis = held.diagnosis
  }
  return {
    expectedHash: reportHash(report),
    rows,
    refused: refusals,
    after: working,
    languages: diagnosis.languages.map(({ locale, missing }) => ({ locale, missing })),
  }
}

/**
 * The proposal `answer` makes for `report` as it stands when it runs, so
 * that the same answer is read again after the report moved, with no new
 * turn: its steps held by `holdChange`, one batch against the report's
 * hash.
 */
export function proposeChange(report: ReportDefinition, answer: ChangeAnswer): ChangeProposal {
  return holdChange(report, answer.steps)
}
