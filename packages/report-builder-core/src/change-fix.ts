/**
 * A problem's fix
 * ([0097](../../../docs/decisions/0097-a-problem-report-core-finds-is-fixed-by-a-model-as-a-described-change-asked-only-where-its-place-is-shown-and-shown-only-where-its-rows-leave-it-gone-and-nothing-new.md)):
 * a problem report-core finds, asked of a model as a described change --
 * report-ai's `fixRequest`, its description in the change's box and the
 * problem's subject selected -- and its answer reviewed as 0095's is, the
 * status saying whether the accepted rows leave the problem gone. Here
 * are which problems are offered Fix, the problem followed while the
 * report moves under it, the verdict and its words; the run, the review
 * and Apply are change-review.ts's, which holds a fix as it holds a
 * change, so that neither builder decides when a fix is fixed (0012).
 *
 * **An answer that does not fix lands no row.** Its rows together are
 * judged by report-ai's `fixVerdict` against the report as it stands: an
 * answer that leaves the problem there, or gives another, is said, with
 * what reaches and what was refused, and no row is offered; one whose
 * rows together fix it is reviewed row by row, the status saying what
 * the rows accepted so far leave.
 */
import { fixProblemIn, fixRefusal, fixVerdict } from '@formancy/report-ai'
import type { ChangeProposal, FixVerdict } from '@formancy/report-ai'
import type { Diagnostic } from '@formancy/report-core'
import type { ReportDefinition } from '@formancy/report-spec'
import type { Derived } from './state.js'
import type { EditorWords } from './words.js'
import { problemSaid } from './problem-words.js'

/** The problem a fix was asked of, a diagnostic of `report`: the report it was asked over, or the one the review holds it against. */
export interface HeldFix {
  readonly problem: Diagnostic
  readonly report: ReportDefinition
}

/**
 * A fix's answer judged against the review's report: `whole`, the verdict
 * on every row that stands, null where none does; `accepted`, on the rows
 * accepted, null with none.
 */
export interface FixReview extends HeldFix {
  readonly whole: FixVerdict | null
  readonly accepted: FixVerdict | null
}

/** Which problems the state offers Fix, by their place among the derivations' diagnostics, and whether a run may start now. */
export interface FixOffers {
  readonly offered: readonly boolean[]
  readonly available: boolean
}

/**
 * Which of a report's problems are offered Fix: report-ai's `fixRefusal`
 * asked of each once a report, never once a state -- a fix's request is
 * the change's, built whole, which 0097 measured at about 4.3 ms a
 * problem -- and kept while the report is the same, whatever language is
 * edited, since no problem offered names one.
 */
export function fixOffers(): (derived: Pick<Derived, 'report' | 'diagnostics'>) => readonly boolean[] {
  let last: { readonly report: ReportDefinition; readonly offered: readonly boolean[] } | undefined
  return ({ report, diagnostics }) => {
    if (last?.report !== report) last = { report, offered: diagnostics.map((problem) => fixRefusal(report, problem) === undefined) }
    return last.offered
  }
}

/** `fix` followed into `report`, the report as it stands: its problem there, or undefined where the report gives it no more. */
export function fixIn(fix: HeldFix, report: ReportDefinition): HeldFix | undefined {
  if (fix.report === report) return fix
  const problem = fixProblemIn(fix.report, report, fix.problem)
  return problem === undefined ? undefined : { problem, report }
}

/** The verdict on `held`'s rows, held against `fix`'s report: null where it holds none. */
export function fixJudged(fix: HeldFix, held: ChangeProposal): FixVerdict | null {
  return held.rows.length === 0 ? null : fixVerdict(fix.report, held.after, fix.problem)
}

/** What a verdict that is no fix says: the problem still there, or the problem the rows would give, report-core's sentence in the editor's language. */
function notFixed(
  verdict: Extract<FixVerdict, { readonly fixed: false }>,
  there: 'fix.status.there' | 'fix.status.notFixed',
  { t, locale }: EditorWords,
): string {
  if (verdict.why === 'still-there') return t(there)
  return t(there === 'fix.status.there' ? 'fix.status.another' : 'fix.status.notFixedAnother', { problem: problemSaid(verdict.diagnostic, locale) })
}

/**
 * What the status says of a fix's answer after 0095's count of its rows,
 * or in its place: with no row that stands, nothing, 0095's sentence
 * saying so; rows that together do not fix it, why none is offered; and
 * otherwise what the rows accepted leave -- every row's verdict while none
 * is accepted.
 */
export function fixSaid(review: FixReview, words: EditorWords): { readonly instead?: string; readonly after?: string } {
  const { whole, accepted } = review
  if (whole === null) return {}
  if (!whole.fixed) return { instead: notFixed(whole, 'fix.status.notFixed', words) }
  if (accepted === null) return { after: words.t('fix.status.every') }
  return { after: accepted.fixed ? words.t('fix.status.gone') : notFixed(accepted, 'fix.status.there', words) }
}
