import { diagnoseByLanguage } from '@formancy/report-core'
import type { Diagnostic, DiagnosticCode } from '@formancy/report-core'
import { holdsAccount } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import { identity, newDiagnostics } from './proposal.js'
import { changeRequest } from './request.js'
import type { ChangeRefusal, ChangeRequest, ChangeSelection } from './request.js'

/**
 * A problem report-core finds in a report, fixed by a model as a change
 * a person describes
 * ([0097](../../../../docs/decisions/0097-a-problem-report-core-finds-is-fixed-by-a-model-as-a-described-change-asked-only-where-its-place-is-shown-and-shown-only-where-its-rows-leave-it-gone-and-nothing-new.md)):
 * 0095's request, its description the problem's own sentence, its answer
 * held by 0095's proposal, and its rows judged by report-core diagnosing
 * the report they leave.
 *
 * **Offered by its code and by its place.** `FIX_CODES` decides each code
 * report-core has; a problem whose code is offered is refused where it
 * names a language; where a string of its own that its description
 * carries -- report-core's sentence, which may quote more than its place,
 * the compiler's hint, its component's id and its column's -- holds an
 * account, each read alone by report-spec's `holdsAccount`, as the
 * request reads each of its strings, since the description is sent as
 * written and read whole the detector finds an account across a pointer
 * and the words beside it; where the report's change request is refused;
 * and where the value at its pointer
 * in the request's `report` is not the value the report holds there --
 * one comparison, read from the request itself, which covers the payment
 * part and the e-invoice's terms, a code's content, a string withheld
 * for an account and an expression that computes. The request copies
 * what it shows member by member in the report's order, so the two are
 * compared as JSON: a value it showed otherwise reads as not shown.
 *
 * **Judged by diagnosing again.** `fixVerdict` holds the rows' report to
 * give the problem no more -- none of the identity 0095 holds a step by,
 * its code, its component and column and its sentence, or, about no
 * component, none of its code at its aggregate, found by id, since the
 * rows may move it among the aggregates -- and to nothing new by
 * that identity, but a language's missing or unused word, which the
 * change offers no command to write and which is said. Report-core gives
 * every expression of a component, and of a column, one subject, so a
 * count of the problem's code there would read a mend of another
 * expression as its fix; and where one subject gives the same sentence
 * twice, nothing tells the two apart, so a fix of one is still there.
 */

/** Why a problem is not offered a fix: the group its code belongs to, each with one reason. */
export type NotFixable = 'e-invoice' | 'payment' | 'language' | 'assets' | 'data' | 'choice'

/** Each code report-core diagnoses, offered a model's fix or not, and why not. */
export const FIX_CODES = Object.freeze({
  'expression-syntax': 'offered',
  'expression-limit': 'offered',
  'expression-type': 'offered',
  'expression-policy': 'offered',
  'expression-unknown-name': 'offered',
  'expression-out-of-scope': 'offered',
  'expression-unreadable-field': 'offered',
  'expression-not-reproducible': 'offered',
  'expression-inexact': 'offered',
  'expression-unbounded': 'offered',
  'expression-dynamic-read': 'offered',
  'expression-aggregate-type': 'offered',
  'aggregate-cycle': 'offered',
  'format-rounds-again': 'offered',
  'rounding-not-decimal': 'offered',
  'e-invoice-total-unprinted': 'e-invoice',
  'e-invoice-format-differs': 'e-invoice',
  'word-missing': 'language',
  'translation-differs': 'language',
  'unused-style': 'choice',
  'unused-asset': 'assets',
  'unused-parameter': 'data',
  'unused-field': 'data',
  'unused-aggregate': 'choice',
  'empty-body': 'choice',
  'empty-text': 'choice',
  'gap-in-text': 'choice',
  'unused-translation': 'language',
  'example-payment-part': 'payment',
  'total-of-every-row': 'offered',
} as const satisfies { readonly [C in DiagnosticCode]: 'offered' | NotFixable })

/** Why each group is not offered a fix. */
export const NOT_FIXABLE: { readonly [G in NotFixable]: string } = {
  'e-invoice': "what an e-invoice's page prints of its totals is a person's to change, and a change that reaches it is refused",
  payment: "a QR-bill's terms are never shown to a model, and are changed in their own fields, by a person",
  language: "a language's words are a person's, or a translation's, and a change writes none",
  assets: 'an image or a font is bytes a host approved, which a change never declares or removes',
  data: "a report's fields and parameters are the contract a host's data and values are held to, which a change never declares or removes",
  choice: "whether to use it or remove it, and what to write, is the person's, and removing one needs no model",
}

/** Why a problem is offered no fix: its code or its language, an account a string of its own holds, the change request refused, or its place not shown as the report holds it. */
export type FixRefusal =
  | { readonly reason: 'not-offered'; readonly group: NotFixable }
  | { readonly reason: 'account' }
  | { readonly reason: 'request'; readonly refusal: ChangeRefusal }
  | { readonly reason: 'not-shown' }

/** The change request that asks a fix, or why none is asked. */
export type FixRequesting = { readonly ok: true; readonly request: ChangeRequest } | { readonly ok: false; readonly refusal: FixRefusal }

/**
 * The description a fix of `problem` is asked with, in model-facing
 * English, as every briefing is: what to do, report-core's sentence, the
 * compiler's hint where it gives one, and where the problem stands in
 * the request's `report` -- its pointer, its component and column, and
 * its expression's characters.
 */
export function fixDescription(problem: Diagnostic): string {
  const { message, hint, path, componentId, columnId, position } = problem
  const where = [
    `Where: the value at ${JSON.stringify(path)} in "report"`,
    componentId === undefined ? '' : `, in the component ${JSON.stringify(componentId)}`,
    columnId === undefined ? '' : `, its column ${JSON.stringify(columnId)}`,
    position === undefined
      ? ''
      : position.start === position.end
        ? `, just before its character ${String(position.start)}, counted from 0`
        : `, its characters ${String(position.start)} to ${String(position.end - 1)}, counted from 0`,
    '.',
  ].join('')
  return [
    'Fix this problem the designer found in the report, and change nothing else.',
    `The problem: ${message}`,
    ...(hint === undefined ? [] : [`The designer suggests: ${hint}`]),
    where,
  ].join('\n')
}

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> => typeof value === 'object' && value !== null && !Array.isArray(value)

/** The value at the JSON Pointer `pointer` in `value`, or undefined where it leads nowhere. */
function valueAt(value: unknown, pointer: string): unknown {
  if (pointer === '') return value
  if (!pointer.startsWith('/')) return undefined
  let at = value
  for (const token of pointer.slice(1).split('/')) {
    const key = token.replaceAll('~1', '/').replaceAll('~0', '~')
    if (Array.isArray(at) && /^(?:0|[1-9][0-9]*)$/.test(key)) at = (at as readonly unknown[])[Number(key)]
    else if (isRecord(at) && Object.hasOwn(at, key)) at = at[key]
    else return undefined
  }
  return at
}

/** What a person would select to point at `problem`: its component, and its column beside it. */
const selectionOf = ({ componentId, columnId }: Diagnostic): ChangeSelection | undefined =>
  componentId === undefined ? undefined : { component: componentId, ...(columnId === undefined ? {} : { column: columnId }) }

const refused = (refusal: FixRefusal): FixRequesting => ({ ok: false, refusal })

/**
 * The change request that asks a model to fix `problem` in `report`, a
 * diagnostic `diagnoseByLanguage` gives of it, or why none is asked: its
 * code not offered, or a language named; a string of its own that its
 * description carries holding an account; the change request refused;
 * or its place shown otherwise than
 * the report holds it. A RangeError, as `changeRequest` throws one, where
 * it names a component the report does not hold.
 */
export function fixRequest(report: ReportDefinition, problem: Diagnostic): FixRequesting {
  const decided = FIX_CODES[problem.code]
  if (decided !== 'offered') return refused({ reason: 'not-offered', group: decided })
  if (problem.language !== undefined) return refused({ reason: 'not-offered', group: 'language' })
  const { message, hint, componentId, columnId } = problem
  if ([message, hint, componentId, columnId].some((text) => text !== undefined && holdsAccount(text))) return refused({ reason: 'account' })
  const made = changeRequest(report, fixDescription(problem), selectionOf(problem))
  if (!made.ok) return refused({ reason: 'request', refusal: made.refusal })
  const held = valueAt(report, problem.path)
  const shown = valueAt((JSON.parse(made.request.user) as { readonly report: unknown }).report, problem.path)
  if (held === undefined || JSON.stringify(shown) !== JSON.stringify(held)) return refused({ reason: 'not-shown' })
  return { ok: true, request: made.request }
}

/** Why `problem` is offered no fix in `report`, or undefined where it is: `fixRequest`'s refusal. */
export function fixRefusal(report: ReportDefinition, problem: Diagnostic): FixRefusal | undefined {
  const made = fixRequest(report, problem)
  return made.ok ? undefined : made.refusal
}

/** Whether a fix's rows fixed its problem: and if so what they leave each language lacking, and if not why. */
export type FixVerdict =
  | { readonly fixed: true; readonly languages: readonly Diagnostic[] }
  | { readonly fixed: false; readonly why: 'still-there' }
  | { readonly fixed: false; readonly why: 'gives-another'; readonly diagnostic: Diagnostic }

/** An aggregate's pointer: its place among the report's aggregates, and the rest of the pointer inside it. */
const AGGREGATE_POINTER = /^\/aggregates\/(0|[1-9][0-9]*)(\/.*)?$/

/**
 * Where `pointer`, of `before`, points in `after`: an aggregate's place
 * is its aggregate's, by its id, which a removal before it or a removal
 * and a put of it again moves; undefined where `after` holds that
 * aggregate no more. Every other pointer a problem about no component
 * has -- the payment part's, the e-invoice's -- is into no list a step
 * reorders by id, and stands.
 */
function pointerIn(pointer: string, before: ReportDefinition, after: ReportDefinition): string | undefined {
  const at = AGGREGATE_POINTER.exec(pointer)
  const id = at === null ? undefined : before.aggregates[Number(at[1])]?.id
  if (at === null || id === undefined) return pointer
  const index = after.aggregates.findIndex((aggregate) => aggregate.id === id)
  return index < 0 ? undefined : `/aggregates/${String(index)}${at[2] ?? ''}`
}

/**
 * Whether `each`, a diagnostic of `after`, is `problem`, of `before`,
 * again: of its identity, the one 0095 holds a step by, its sentence
 * among it; or, about no component, where every aggregate's problem
 * would be one identity, of its code where its pointer points in
 * `after` -- at its aggregate, by id, and nowhere once that is gone.
 */
function again(problem: Diagnostic, before: ReportDefinition, after: ReportDefinition): (each: Diagnostic) => boolean {
  if (problem.componentId === undefined) {
    const pointer = pointerIn(problem.path, before, after)
    return (each) => pointer !== undefined && each.componentId === undefined && each.code === problem.code && each.path === pointer
  }
  const known = identity(problem)
  return (each) => identity(each) === known
}

/**
 * `problem`, a diagnostic of `before`, as `after` gives it, found again
 * as the verdict finds it, or undefined where `after` gives it no more:
 * the problem a fix was asked of, followed while the report moves under
 * it -- edited, undone or redone before its answer is read -- so that the
 * verdict is asked of the report as it stands, and of the problem's
 * pointer there.
 */
export function fixProblemIn(before: ReportDefinition, after: ReportDefinition, problem: Diagnostic): Diagnostic | undefined {
  return diagnoseByLanguage(after).diagnostics.find(again(problem, before, after))
}

/** A language's missing or unused word: what a fix of a word leaves a translated report, which a change writes no word of. */
const lacking = ({ code, language }: Diagnostic): boolean => language !== undefined && (code === 'word-missing' || code === 'unused-translation')

/**
 * Whether `after`, the report a fix's rows leave, fixed `problem`, a
 * diagnostic of `before`: fixed where it gives the problem no more and
 * nothing new, by the identity 0095 holds a step by, but a language's
 * missing or unused word, which are said; else still there, or another
 * it gives.
 */
export function fixVerdict(before: ReportDefinition, after: ReportDefinition, problem: Diagnostic): FixVerdict {
  const was = diagnoseByLanguage(before)
  const is = diagnoseByLanguage(after)
  if (is.diagnostics.some(again(problem, before, after))) return { fixed: false, why: 'still-there' }
  const given = newDiagnostics(was, is)
  const another = given.find((each) => !lacking(each))
  return another === undefined ? { fixed: true, languages: given } : { fixed: false, why: 'gives-another', diagnostic: another }
}
