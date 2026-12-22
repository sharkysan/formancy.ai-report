/**
 * A change a person describes in words, asked of a model, and its answer
 * reviewed row by row
 * ([0095](../../../docs/decisions/0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md)):
 * the description, the run, report-ai's proposal and the rows a person
 * accepted, held again by report-ai's holder, and the actions that ask,
 * stop, accept, apply, discard and review again. Decided here once, so
 * that both builders draw the same review and neither decides when a row
 * may be applied (0012).
 *
 * **One request a description** (0095's decision 4): a run asks again
 * only for an answer of the wrong shape, which is report-ai's; a refused
 * row is said, never asked again, and a further change is a new
 * description over the report as it stands.
 *
 * **What is accepted is what report-ai's holder keeps.** Accepting a row,
 * leaving one out and accepting every row hold the rows wanted again with
 * `holdChange` against the report the proposal was held against, and the
 * rows it keeps are what is accepted and what Apply applies: a row left
 * out takes with it every accepted row that no longer stands, and the
 * status says which; a row that cannot stand without one left out is
 * refused its toggle, in report-core's sentence (0095's decision 6). So
 * no row that stands on a refused or unaccepted one ever lands.
 *
 * **Apply is one undo step** of the rows the holder kept, one report-core
 * `batch` against the proposal's hash, labelled with the count. A report
 * that moved since refuses it as `stale-document` and changes nothing;
 * Review again proposes the held answer again against the report as it
 * stands, with no new turn, and holds again what was accepted.
 *
 * **One run at a time, and only it lands**, as a translation's (0086): a
 * run gets a stop of its own, and what it comes to is taken only while it
 * is still the run in flight. **One run and one held review in an editor,
 * whatever their kind** (0095's decision 7) is `model-wiring.ts`'s, which
 * lends each kind the other's refusal.
 *
 * **A problem's fix is such a change** (0097): `askFix` writes report-ai's
 * description of the problem into the box, selects its subject and runs
 * the change held with the problem, which change-fix.ts judges the answer
 * by; Review again, of a report that moved, follows the problem into it,
 * and ends the review where it is gone.
 *
 * Lent what it needs of the editor, as `translation-review.ts` is, and
 * run through the editor's one `dispatch`, but for `askChange` and
 * `askFix`, which take time and are no actions.
 */
import { askForChange, createStop, fixRequest, holdChange, proposeChange } from '@formancy/report-ai'
import type { ChangeAnswer, ChangeProposal, ChangeResult, ChangeSelection, Stop } from '@formancy/report-ai'
import { batch } from '@formancy/report-core'
import type { ReportDefinition } from '@formancy/report-spec'
import { fixIn, fixJudged, fixSaid } from './change-fix.js'
import type { FixReview, HeldFix } from './change-fix.js'
import { changeRowsOf, stepNumber } from './change-rows.js'
import { changeAnswered, changeEnded, changeNotes, changeReaching } from './change-words.js'
import { stepLabel } from './history.js'
import { languageName } from './languages.js'
import type { Selection } from './model.js'
import { DONE } from './model-actions.js'
import type { EditorOutcome } from './model-actions.js'
import type { ChangeReviewRow, ChangeState } from './model-change.js'
import type { TranslationRelay } from './model-translation.js'
import type { HeldModel, ModelLent, Refused } from './model-wiring.js'
import { refusalMessage } from './properties.js'
import { diagnosticKeys, targetOf } from './state.js'
import type { Derived } from './state.js'
import type { MessageId } from './text.js'
import type { TranslationWords } from './translation-words.js'

/** A run that ended without an answer, as report-ai ends one. */
type Ended = Extract<ChangeResult, { readonly ok: false }>

/** An answer held, its proposal against one version of the report, and the rows accepted, as the holder keeps them. */
export interface AnsweredChange {
  readonly state: 'answered'
  readonly answer: ChangeAnswer
  /** The report the proposal was held against: what the accepted rows are held against too, so that their hash is the proposal's. */
  readonly base: ReportDefinition
  readonly proposal: ChangeProposal
  /** The rows accepted, held again by report-ai's `holdChange`: its rows are what is accepted, and what Apply applies. */
  readonly held: ChangeProposal
  /** Each row whose toggle was refused since what is accepted last changed, with report-core's reason. */
  readonly unstood: ReadonlyMap<string, string>
  /** The accepted rows the last toggle left out with the one it changed, by key: the status says which. */
  readonly fell: readonly string[]
  /** Why Apply was refused other than for a report that moved, which the review says while it differs, in the editor's words: Review again is offered beside it. */
  readonly refusal?: string
  /** For a problem's fix, its problem as `base` gives it and the verdicts on the rows (0097). */
  readonly fix?: FixReview
}

/** What the editor holds of a model's change: a run waiting, a fix's with its problem; how one ended without an answer, until another is asked; or an answer and its review. */
export type HeldChange = { readonly state: 'asking'; readonly fix?: HeldFix } | { readonly state: 'ended'; readonly result: Ended } | AnsweredChange

/** Whether `held` holds rows to review: an answer none of whose steps stands has nothing to apply, and Ask is offered again. */
export function changeReviewable(held: HeldChange | null): held is AnsweredChange {
  return held?.state === 'answered' && held.proposal.rows.length > 0
}

const NONE: ReadonlyMap<string, string> = new Map()

/** Why a run was forgotten before it answered: what `askChange` says of it. */
type Forgotten = 'discarded' | 'disposed'

/** What the selection says "this" in a description is: a component, or a table's column; nothing for a part of the report's own level. */
function referent(selection: Selection | null): ChangeSelection | undefined {
  if (selection === null || 'part' in selection) return undefined
  return selection.column === undefined ? { component: selection.id } : { component: selection.id, column: selection.column }
}

/** The editor's change actions over `lent`, asking `model`. */
export function changeActions(model: HeldModel | undefined, lent: ModelLent, words: TranslationWords) {
  const { t } = words
  /** The stop of the run in flight: a run that finds another here, or none, was forgotten, and lands nothing. */
  let running: Stop | undefined
  /** Why each run no longer in flight was forgotten, by its stop. */
  const forgotten = new WeakMap<Stop, Forgotten>()
  /** The rows last shown, kept while the derivations and the review are the same. */
  let shown: { readonly derived: Derived; readonly held: AnsweredChange; readonly rows: readonly ChangeReviewRow[] } | undefined

  /** Whether a run waits or a review is held: what makes Ask busy, of either kind, in the sentence that says which. */
  function busy(): Refused | undefined {
    const held = lent.local().change
    if (held?.state === 'asking') return { code: 'busy', message: t('change.waiting') }
    return changeReviewable(held) ? { code: 'busy', message: t('change.held') } : undefined
  }

  /**
   * Why Ask takes no run now, or undefined where it does: no model; a
   * blank description; a run waiting or a review held; then a translation
   * waiting or held, for any language, the other kind's (0095's decision
   * 7). One rule, read by the state and the action.
   */
  function askRefusal(): Refused | undefined {
    if (model === undefined) return { code: 'unavailable', message: t('change.noModel') }
    if (lent.local().description.trim() === '') return { code: 'unavailable', message: t('change.describeFirst') }
    return busy() ?? lent.busy()
  }

  /** What is held, for an action that needs it in one of the states `want`, or the refusal `absent` says. */
  function heldAs<S extends HeldChange['state']>(want: readonly S[], absent: MessageId): Extract<HeldChange, { readonly state: S }> | EditorOutcome {
    const held = lent.local().change
    return held !== null && (want as readonly string[]).includes(held.state)
      ? (held as Extract<HeldChange, { readonly state: S }>)
      : lent.refuse('unavailable', t(absent))
  }

  /** Forgets the run in flight, and tells its model, once the state no longer holds it. */
  function forget(why: Forgotten): void {
    const stop = running
    running = undefined
    if (stop === undefined) return
    forgotten.set(stop, why)
    stop.stop()
  }

  /** A fix's verdict on the rows `held` holds, beside its verdict on them all: nothing for a change. */
  const judged = (fix: FixReview | undefined, held: ChangeProposal): Pick<AnsweredChange, 'fix'> =>
    fix === undefined ? {} : { fix: { ...fix, accepted: fixJudged(fix, held) } }

  /** `held` with the rows `want` names held again against its report: what the holder keeps is what is accepted, and what it no longer keeps of what was accepted fell with the toggle. */
  function holding(held: AnsweredChange, want: ReadonlySet<string>): Pick<AnsweredChange, 'held' | 'fell' | 'fix'> {
    const next = holdChange(
      held.base,
      held.proposal.rows.flatMap(({ key, step }) => (want.has(key) ? [{ key, step }] : [])),
    )
    const kept = new Set(next.rows.map(({ key }) => key))
    return { held: next, fell: held.held.rows.flatMap(({ key }) => (want.has(key) && !kept.has(key) ? [key] : [])), ...judged(held.fix, next) }
  }

  /**
   * The answer as the report as it stands proposes it, and `accepted` held
   * again against that report: what lands and what Review again leaves.
   * A fix's problem is followed into that report, and undefined is what
   * comes of a fix whose problem it gives no more; a fix whose rows
   * together do not fix it holds none of them (0097).
   */
  function proposed(answer: ChangeAnswer, accepted: ReadonlySet<string>, previously: readonly string[], asked?: HeldFix): AnsweredChange | undefined {
    const base = lent.current().report
    const fix = asked === undefined ? undefined : fixIn(asked, base)
    if (asked !== undefined && fix === undefined) return undefined
    const all = proposeChange(base, answer)
    const whole = fix === undefined ? null : fixJudged(fix, all)
    const proposal = whole === null || whole.fixed ? all : { ...all, rows: [] }
    const held = holdChange(
      base,
      proposal.rows.flatMap(({ key, step }) => (accepted.has(key) ? [{ key, step }] : [])),
    )
    const kept = new Set(held.rows.map(({ key }) => key))
    const reviewed = fix === undefined ? undefined : { ...fix, whole, accepted: null }
    return { state: 'answered', answer, base, proposal, held, unstood: NONE, fell: previously.filter((key) => !kept.has(key)), ...judged(reviewed, held) }
  }

  /** A fix whose problem the report gives no more, ended: nothing held, and why said. */
  function gone(): string {
    const message = t('fix.gone')
    lent.setLocal({ change: null, ...lent.announce(message) })
    return message
  }

  /** What the run of `stop` came to, held while it is still the run in flight; an answer proposed against the report as it stands now. */
  function land(stop: Stop, result: ChangeResult): EditorOutcome {
    if (running !== stop) {
      // Every run no longer in flight was forgotten, and why kept.
      if (forgotten.get(stop) === 'disposed') return { ok: false, code: 'disposed', message: t('status.disposed') }
      return { ok: false, code: 'not-answered', message: t('change.forgotten') }
    }
    if (!result.ok) {
      running = undefined
      lent.setLocal({ change: { state: 'ended', result } })
      return { ok: false, code: 'not-answered', message: changeEnded(result, words) }
    }
    // The run in flight is held as asking, a fix's with its problem.
    const asking = lent.local().change as Extract<HeldChange, { readonly state: 'asking' }>
    let answered: AnsweredChange | undefined
    try {
      answered = proposed(result.answer, new Set(), [], asking.fix)
    } catch (error) {
      running = undefined
      lent.setLocal({ change: null })
      throw error
    }
    running = undefined
    if (answered === undefined) return { ok: false, code: 'not-answered', message: gone() }
    lent.setLocal({ change: answered })
    return DONE
  }

  /** What a run asks over, and its stop. */
  type Started = { readonly stop: Stop; readonly report: ReportDefinition; readonly description: string; readonly selected?: ChangeSelection }

  /** Starts a run, or refuses: a fix's held with its problem, asked with what its request selects. */
  function start(fix?: { readonly held: HeldFix; readonly selected?: ChangeSelection }): Started | EditorOutcome {
    const why = askRefusal()
    if (why !== undefined) return lent.refuse(why.code, why.message)
    const { report } = lent.current()
    const { description, selection } = lent.local()
    const stop = createStop()
    running = stop
    lent.setLocal({ change: fix === undefined ? { state: 'asking' } : { state: 'asking', fix: fix.held } })
    const selected = fix === undefined ? referent(selection) : fix.selected
    return { stop, report, description, ...(selected === undefined ? {} : { selected }) }
  }

  /**
   * Starts a fix of the problem keyed `key`, as the state keys it, or
   * refuses: report-ai's request for it asked again of the report as it
   * stands, its description written into the box, the problem's subject
   * selected and the properties shown, where the part stands, and the
   * change run held with the problem (0097).
   */
  function startFix(key: string): Started | EditorOutcome {
    if (model === undefined) return lent.refuse('unavailable', t('change.noModel'))
    const why = busy() ?? lent.busy()
    if (why !== undefined) return lent.refuse(why.code, why.message)
    const { report, diagnostics } = lent.current()
    const problem = diagnostics[diagnosticKeys(diagnostics).indexOf(String(key))]
    if (problem === undefined) return lent.refuse('not-found', t('status.notFound', { name: String(key) }))
    const made = fixRequest(report, problem)
    if (!made.ok) return lent.refuse('unavailable', t('fix.unavailable'))
    lent.show(targetOf(problem))
    lent.setLocal({ description: made.request.description })
    const { selected } = made.request
    return start({ held: { problem, report }, ...(selected === undefined ? {} : { selected }) })
  }

  /** Runs the change `starting` starts: one action to start it, its turn heard, and one to land what it comes to. */
  async function run(starting: () => Started | EditorOutcome): Promise<EditorOutcome> {
    if (lent.disposed()) return { ok: false, code: 'disposed', message: t('status.disposed') }
    const errors: unknown[] = []
    const started = lent.act(starting, errors)
    if (started === undefined || 'ok' in started) {
      lent.raise(errors)
      return started as EditorOutcome
    }
    const { stop, report, description, selected } = started
    lent.hear(errors)
    // The model, the report, the words and the selection as they were
    // when Ask was pressed, whatever a listener did since. askForChange
    // resolves on every ending; a run that throws all the same lets go
    // of the run, and of the state that says it waits, before the throw
    // is handed on, as `land` does of a proposal.
    let result: ChangeResult | undefined
    try {
      result = await askForChange((model as HeldModel).ask, report, description, selected, { stop })
    } catch (error) {
      if (running === stop) {
        running = undefined
        lent.act(() => lent.setLocal({ change: null }), errors)
      }
      errors.push(error)
    }
    const landed = result
    const outcome = landed === undefined ? undefined : lent.act(() => land(stop, landed), errors)
    lent.heard(errors)
    lent.raise(errors)
    return outcome as EditorOutcome
  }

  /** The review's rows, kept while nothing they are made of changed. */
  function rowsOf(derived: Derived, held: AnsweredChange): readonly ChangeReviewRow[] {
    if (shown?.derived !== derived || shown.held !== held) {
      const accepted = new Set(held.held.rows.map(({ key }) => key))
      shown = { derived, held, rows: changeRowsOf(held.proposal.rows, accepted, held.unstood, derived, words) }
    }
    return shown.rows
  }

  return {
    /** Whether a run waits or a review is held: what makes a translation's Ask busy. */
    busy,

    /** The editor disposed: the run in flight forgotten, and its model told. */
    dispose: () => forget('disposed'),

    /** Whether the run in flight is the change's: a relay's turn waits for it. */
    asking: (): boolean => lent.local().change?.state === 'asking',

    /** What the state shows of what is held, and the turn `relay` a person is to carry while the run waits. */
    view(derived: Derived, relay: TranslationRelay | null): ChangeState | null {
      if (model === undefined) return null
      const { change: held, description } = lent.local()
      const idle: ChangeState = {
        label: t('change.label'),
        description: { label: t('change.describe'), value: description },
        ask: { label: t('change.ask'), available: askRefusal() === undefined },
        busy: false,
        stop: t('change.stop'),
        relay: null,
        discard: null,
        answered: false,
        status: '',
        reaching: [],
        reachingLabel: t('change.reachingLabel'),
        review: null,
        notes: [],
        notesLabel: t('change.notes'),
      }
      if (held === null) return idle
      if (held.state === 'asking') return { ...idle, busy: true, status: t(held.fix === undefined ? 'change.status.asking' : 'fix.status.asking'), relay }
      if (held.state === 'ended') return { ...idle, status: changeEnded(held.result, words) }
      const reaching = changeReaching(held.proposal.refused, (id) => derived.labels.get(id), words)
      const notes = changeNotes(held.proposal, held.held, words)
      // The report the rows were held against, and Apply's hash, against the report as it stands, an undo back to it among it.
      const stale = lent.hash() !== held.held.expectedHash
      const fixed = held.fix === undefined ? {} : fixSaid(held.fix, words)
      const answered = fixed.instead ?? [changeAnswered(held.proposal, held.fell, words), ...(fixed.after === undefined ? [] : [fixed.after])].join(' ')
      const status = held.refusal ?? (stale ? t('change.status.stale') : answered)
      if (held.proposal.rows.length === 0) return { ...idle, status, reaching, notes }
      const rows = rowsOf(derived, held)
      const count = held.held.rows.length
      const review = {
        heading: t('change.heading', { count: rows.length }),
        rows,
        accept: t('change.acceptRow'),
        acceptAll: { label: t('change.acceptAll'), available: count < rows.length },
        apply: { label: t(held.fix === undefined ? 'change.apply' : 'fix.apply', { count }), available: count > 0 && !stale },
        reviewAgain: held.refusal === undefined && !stale ? null : { label: t('change.reviewAgain'), available: true },
        stale,
        after: count === 0 ? null : held.held.after,
      }
      return { ...idle, discard: { label: t('change.discard'), available: true }, answered: true, status, reaching, review, notes }
    },

    /** `editChangeDescription`: what is typed in the box, held by the editor. */
    describe(text: string): EditorOutcome {
      lent.setLocal({ description: String(text) })
      return DONE
    },

    /** `ReportEditor.askChange`. */
    ask: (): Promise<EditorOutcome> => run(() => start()),

    /** `ReportEditor.askFix`. */
    fix: (key: string): Promise<EditorOutcome> => run(() => startFix(key)),

    stop(): EditorOutcome {
      const held = heldAs(['asking'], 'change.notWaiting')
      if ('ok' in held) return held
      // The run ends as stopped, and lands as one, once its turn has heard.
      running?.stop()
      return DONE
    },

    accept(key: string, accepted: boolean): EditorOutcome {
      const held = heldAs(['answered'], 'change.nothingHeld')
      if ('ok' in held) return held
      // A key a caller tsc never saw sends may be none at all.
      if (!held.proposal.rows.some((row) => row.key === key)) return lent.refuse('not-found', t('status.notFound', { name: String(key) }))
      const keys = new Set(held.held.rows.map((row) => row.key))
      if (keys.has(key) === (accepted === true)) return DONE
      if (accepted === true) keys.add(key)
      else keys.delete(key)
      const next = holding(held, keys)
      const refused = accepted === true ? next.held.refused.find((step) => step.key === key) : undefined
      if (refused !== undefined) {
        // Said in the editor's live region, as every refusal of the editor's is: the toggle stays as it was, and the row's sentence is no news.
        const message = t('change.cannotStand', { step: t('change.step', { n: stepNumber(key) }), reason: refused.message })
        lent.setLocal({ change: { ...held, unstood: new Map([...held.unstood, [key, refused.message]]) }, ...lent.announce(message) })
        return { ok: false, code: 'refused', message }
      }
      lent.setLocal({ change: { ...held, ...next, unstood: NONE } })
      return DONE
    },

    acceptAll(): EditorOutcome {
      const held = heldAs(['answered'], 'change.nothingHeld')
      if ('ok' in held) return held
      if (held.held.rows.length === held.proposal.rows.length) return DONE
      // Held again like any toggle, though every row of a proposal stood on
      // the rows before it against the same report, so the holder keeps
      // them all and none falls or is refused.
      lent.setLocal({ change: { ...held, ...holding(held, new Set(held.proposal.rows.map(({ key }) => key))), unstood: NONE } })
      return DONE
    },

    apply(): EditorOutcome {
      const held = heldAs(['answered'], 'change.nothingHeld')
      if ('ok' in held) return held
      const steps = held.held.rows.map(({ step }) => step)
      if (steps.length === 0) return lent.refuse('unavailable', t('change.nothingAccepted'))
      const step = { do: held.fix === undefined ? 'describe' : 'fix', count: steps.length } as const
      const outcome = lent.commit((report) => batch(report, steps), stepLabel(step), held.held.expectedHash)
      if (!outcome.ok) {
        // Said by the part's own status, beside Review again, and not again by the editor's: a report that moved is said by the
        // review itself while it differs, and no longer once an undo takes it back to the one the model answered.
        if (outcome.code === 'stale-document') return { ok: false, code: 'refused', message: t('change.status.stale'), refusal: outcome }
        const message = t('change.status.notApplied', { reason: refusalMessage(outcome, '') })
        lent.setLocal({ change: { ...held, refusal: message } })
        return { ok: false, code: 'refused', message, refusal: outcome }
      }
      const lacks = held.held.languages.map(({ locale: tag, missing }) => {
        const count = missing.paymentPart.length + missing.rest.length
        return t(count === 0 ? 'change.appliedLacksNothing' : 'change.appliedLacks', { language: languageName(tag, words.locale), count })
      })
      // A fix says what the rows it applied left of the problem, as the review said it.
      const left = held.fix === undefined ? undefined : fixSaid(held.fix, words).after
      const done = t(held.fix === undefined ? 'change.applied' : 'fix.applied', { count: steps.length })
      const said = [done, ...(left === undefined ? [] : [left]), ...lacks].join(' ')
      lent.setLocal({ change: null, description: '', ...lent.announce(said) })
      return DONE
    },

    discard(): EditorOutcome {
      const held = heldAs(['asking', 'ended', 'answered'], 'change.nothingHeld')
      if ('ok' in held) return held
      lent.setLocal({ change: null, ...lent.announce(t('change.discarded')) })
      forget('discarded')
      return DONE
    },

    reviewAgain(): EditorOutcome {
      const held = heldAs(['answered'], 'change.nothingHeld')
      if ('ok' in held) return held
      const accepted = held.held.rows.map(({ key }) => key)
      const again = proposed(held.answer, new Set(accepted), accepted, held.fix)
      if (again === undefined) gone()
      else lent.setLocal({ change: again })
      return DONE
    },
  }
}
