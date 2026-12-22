/**
 * What the state says of a change a person describes in words (0095): the
 * box the words are typed into, the button that asks, the run while it
 * waits, what the model proposed that a proposal never changes, the
 * review a person accepts rows of, and the sentences a builder draws
 * beside it. Apart from `model-translation.ts` because a change's review
 * changes for reasons of its own. Every word is the editor's catalogue's;
 * a builder decides nothing here, and draws what it finds.
 */
import type { ReportDefinition } from '@formancy/report-spec'
import type { EditorAction } from './model-actions.js'
import type { TranslationButton, TranslationRelay } from './model-translation.js'

/**
 * A change described in words, as a builder draws it: the box at the foot
 * of the properties pane, under a model's translation, and the answer above
 * the form, whatever is selected, so that a row's focus may select its
 * subject and nothing above it reflow (0104).
 * Null in the state of an editor given no model.
 */
export interface ChangeState {
  /** The part's name: the group a builder draws it as, and its own live region's. */
  readonly label: string
  /** The box a person describes the change in: its label, and what is typed in it, held by the editor (`editChangeDescription`). */
  readonly description: { readonly label: string; readonly value: string }
  /** Ask a model: unavailable while the box is blank, and while a run waits or a review is held, of either kind. */
  readonly ask: TranslationButton
  /** A run waits for its model: a builder draws `stop` beside the status. */
  readonly busy: boolean
  /** Stop's label. */
  readonly stop: string
  /** The turn a person is to carry, for an editor whose model is a relay (0087), while the change's run waits on it; null otherwise. */
  readonly relay: TranslationRelay | null
  /** Discard what is held: offered with a review held; null otherwise. While a run waits, Stop is drawn, and `discardChange` forgets the run all the same. */
  readonly discard: TranslationButton | null
  /**
   * An answer is held, in rows or in sentences alone (0104): a builder
   * draws `reaching`, `review`, `notes` and Discard above the properties'
   * form, where a row's focus, which swaps the form, moves none of them,
   * and none of them while this is false. The box, Ask, the status and a
   * turn stand at the pane's foot either way.
   */
  readonly answered: boolean
  /**
   * The part's one sentence, for its own polite live region: a run
   * waiting, an Apply refused, a run that ended without an answer, then
   * how many rows are ready and which rows the last toggle left out with
   * it. Empty when there is nothing to say.
   */
  readonly status: string
  /**
   * What the model proposed that a proposal never changes, a sentence
   * each, drawn first, above the rows: each step that would change the
   * QR-bill, the e-invoice, an account, a code or whom a signature is
   * asked of, by its outline label or its role, and that a person
   * changes it in its own fields.
   */
  readonly reaching: readonly string[]
  /** That list's name. */
  readonly reachingLabel: string
  /** The rows held for review, or null: while a run waits, and when an answer holds no row to apply. */
  readonly review: ChangeReview | null
  /**
   * What a person should know of the answer outside its rows, a sentence
   * each, under them or, with no rows, alone: each step refused for
   * another reason than what it reaches, with its sentence, report-core's
   * English in every editor language; then what each language the report
   * declares would lack with the accepted rows applied.
   */
  readonly notes: readonly string[]
  /** The notes' list's name. */
  readonly notesLabel: string
}

/** The review: a region named by its heading, its rows and its buttons. */
export interface ChangeReview {
  /** The region's heading, and its accessible name: how many rows. */
  readonly heading: string
  readonly rows: readonly ChangeReviewRow[]
  /** What each row's toggle shows: the word of its name a person sees, which its name, the row's `toggle`, holds (WCAG 2.5.3). */
  readonly accept: string
  readonly acceptAll: TranslationButton
  /** Applies the rows accepted as one undo step, counting them: unavailable while `stale`. */
  readonly apply: TranslationButton
  /** Offered while `stale`, and once Apply was refused: the held answer read again against the report as it stands, with no new turn. */
  readonly reviewAgain: TranslationButton | null
  /**
   * Whether the report differs from the one the model answered, which the
   * rows, `after` and Apply are of: the status says so, Apply is
   * unavailable and Review again offered. The report that one again, by
   * an undo or an edit undone, makes the review current again.
   */
  readonly stale: boolean
  /**
   * The report the accepted rows leave, held by report-ai's `holdChange`,
   * or null with none accepted: what a host previews as the report with
   * the accepted changes, never applied. Of the report the model
   * answered, so without an edit made since while `stale`.
   */
  readonly after: ReportDefinition | null
}

/** A property a row changes on its subject: its name, and what it holds before and after, each as its field shows it. */
export interface ChangeLine {
  /** The field's label where the builder has a field for it, its unit among it, and its key where it has none. */
  readonly label: string
  readonly before: string
  readonly after: string
  /** The three in one sentence, for a person: "Height (mm): 4.23 → 8.47". */
  readonly text: string
}

/** One row: a step the model proposed that stands, what it changes, and whether it is accepted. */
export interface ChangeReviewRow {
  /** The answer's key, `s1` the first: what `acceptChange` takes. */
  readonly key: string
  /** Which step of the answer it is, "Step 1": what a refused step's sentence and the status name it by. */
  readonly step: string
  /** The catalogue's sentence for its command, naming its subject by its outline label or a place as the place chooser names it. */
  readonly summary: string
  /** Each property the step changes on its subject, which stands before and after it; none for a subject put in, taken away or moved whole. */
  readonly changes: readonly ChangeLine[]
  /** The warnings the step gives that the report did not, report-core's English. */
  readonly warnings: readonly string[]
  /**
   * What the focus moving into the row dispatches, so the design view and
   * the properties show its subject: the selection of what the report as
   * it stands holds, the report itself for a change of its own, and null
   * where its subject is one this row or a row before it puts in.
   */
  readonly select: Extract<EditorAction, { readonly type: 'select' }> | null
  /** Pressed: a builder draws its toggle with `aria-pressed`. */
  readonly accepted: boolean
  /** The toggle's accessible name, naming the step and its summary. */
  readonly toggle: string
  /**
   * Why its toggle was refused, report-core's sentence naming what it
   * lacks: a row pressed that cannot stand without one left out, said
   * until what is accepted changes; null otherwise.
   */
  readonly refused: string | null
}
