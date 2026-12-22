/**
 * What the state says of a model's translation of the language edited
 * (0086): the button that asks, the run while it waits, the review a
 * person accepts rows of, and the sentences a builder draws beside it.
 * Apart from `model.ts` because a model's review changes for reasons of its
 * own. Every word is the editor's catalogue's; a builder decides nothing
 * here, and draws what it finds.
 */
import type { Selection } from './model.js'

/** A button of the part: what it says, and whether pressing it does something now. */
export interface TranslationButton {
  readonly label: string
  /**
   * False where the action would be refused: a builder marks it
   * unavailable and still sends it, so that the editor says why.
   */
  readonly available: boolean
}

/**
 * A model's translation of the language edited, as a builder draws it in
 * the properties pane, whatever is selected, so that a row's focus may
 * select where its word stands and the review stay where it is. Null in
 * the state of an editor given no model.
 */
export interface TranslationState {
  /**
   * The part's name: the group a builder draws it as, at the foot of the
   * properties pane, and its own live region, so that neither is told
   * from the editor's by position alone.
   */
  readonly label: string
  /**
   * Ask a model for the words the language edited lacks: what it says,
   * the language's `word-missing` counted as the switch counts them, and
   * whether a run may start now. Null in the report's own language, whose
   * words are written where they stand, and in a language that lacks
   * nothing. After Apply it asks for the rest.
   */
  readonly ask: TranslationButton | null
  /** A run waits for its model, under this language: a builder draws `stop` beside the status. */
  readonly busy: boolean
  /** Stop's label. */
  readonly stop: string
  /**
   * The turn a person is to carry, for an editor whose model is a relay
   * (0087): while its run waits under this language and the relay holds a
   * turn, after the status; null otherwise.
   */
  readonly relay: TranslationRelay | null
  /**
   * Discard what the part holds: offered with a review held under this
   * language, and with the sentence a language's removal left, under every
   * language, which it dismisses; null otherwise. While a run waits, Stop
   * is drawn, and `discardTranslation` forgets the run all the same.
   */
  readonly discard: TranslationButton | null
  /**
   * An answer is held under this language, in rows or in notes alone
   * (0104): a builder draws `review`, `notes` and Discard above the
   * properties' form, where a row's focus, which swaps the form, moves
   * none of them. While this is false Discard, where it is offered,
   * stands with the status it dismisses, at the pane's foot, as Ask, the
   * status and a turn do either way.
   */
  readonly answered: boolean
  /**
   * The part's one sentence, for a polite live region of its own, in
   * formancy.ai 0161's order: a run waiting, an Apply refused, a run that
   * ended without an answer, then what is ready and what would still be
   * missing. Under another language than the run's, only where it waits
   * or is held; a language removed with its run, under every language.
   * Empty when there is nothing to say.
   */
  readonly status: string
  /** The rows held for review in this language, or null: while a run waits, under another language, and when an answer holds nothing to apply. */
  readonly review: TranslationReview | null
  /**
   * What a person should know of the answer outside its rows, a sentence
   * each, under the table or, with no rows, alone: each entry refused and
   * why, the why in report-ai's English whatever the editor's language;
   * what was dropped and why, what stands in the payment part for a
   * person to write, how many entries were left for another run, a list
   * with no room left, and how many the model left untranslated.
   */
  readonly notes: readonly string[]
  /** The notes' list's name, so that what is said beside the rows is found apart from them. */
  readonly notesLabel: string
}

/** A Copy of a turn: what it says, and the text it writes to the clipboard. */
export interface RelayCopy {
  readonly label: string
  readonly text: string
}

/**
 * A model's turn a person carries (0087): the request to copy into a chat
 * of their own, and the box the answer is pasted back into, which the run
 * reads as it reads any model's. A region named by its heading, inside the
 * part.
 */
export interface TranslationRelay {
  /**
   * Which of this editor's turns it is, from 1: a builder takes the
   * keyboard to Copy for a turn it has not drawn, and leaves it where the
   * person put it for one it found waiting when it was drawn, or drew
   * before another language hid it (formancy.ai 0163), by
   * `relayTurnArrived`.
   */
  readonly turn: number
  /** The region's name, and its live region's. */
  readonly heading: string
  /** Which turn of how many: "Turn 1 of at most 3". What describes Copy, with `guide`. */
  readonly attempt: string
  /** What to do with it: the first turn's sentence, or a retry's. */
  readonly guide: string
  /** What leaves with the request, for its kind: what it carries and what it does not (formancy.ai 0167). */
  readonly leaves: string
  /**
   * The request box, read-only: its label, and what it shows -- what Copy
   * copies, the whole request, briefing first, or on a retry what was
   * wrong; and after a copy the browser refused, what that copy was to
   * write, which a builder selects for the person to copy by hand.
   */
  readonly request: { readonly label: string; readonly value: string }
  /** Copy: the whole request, or on a retry what was wrong, alone. */
  readonly copy: RelayCopy
  /** On a retry, the whole request, for a new chat; null on the first turn. */
  readonly copyAll: RelayCopy | null
  /** The chat the host names, a link opened in a new tab that carries nothing of the request; null where it names none. */
  readonly chat: { readonly label: string; readonly href: string } | null
  /** The answer box: its label, and what was pasted into it. */
  readonly answer: { readonly label: string; readonly value: string }
  /** Check this answer: unavailable while the box is blank, and still sent, so the editor says why. */
  readonly check: TranslationButton
  /** Use it anyway: offered once a paste was found to hold no JSON object, until it is edited; null otherwise. */
  readonly anyway: TranslationButton | null
  /** The relay's own polite live region: a copy made, a copy the browser refused, a paste with no object; empty otherwise. */
  readonly status: string
}

/** The review: a region named by its heading, a table of rows, and its buttons. */
export interface TranslationReview {
  /** The region's heading, and its accessible name: the language, and how many rows. */
  readonly heading: string
  /** The table's column headings: the report's own language, where a word stands, the language edited, and whether a row is accepted. */
  readonly columns: { readonly source: string; readonly where: string; readonly text: string; readonly accepted: string }
  readonly rows: readonly TranslationReviewRow[]
  /** What each row's toggle shows: the word of its name a person sees, which its name, the row's `toggle`, holds (WCAG 2.5.3). */
  readonly accept: string
  readonly acceptAll: TranslationButton
  /** Applies the rows accepted as one undo step, counting them. */
  readonly apply: TranslationButton
  /** Offered once Apply was refused: the held answer read again against the report as it stands, with no new turn. */
  readonly reviewAgain: TranslationButton | null
}

/** One row: a word or an expression, what the model wrote for it, and whether it is accepted. */
export interface TranslationReviewRow {
  /** The request's key, `w1` or `e1`: what `acceptTranslation` takes. */
  readonly key: string
  readonly kind: 'word' | 'expression'
  /** The word in the report's own language, or the expression's source. */
  readonly source: string
  /** What the model wrote: a word's text, or an expression's source. */
  readonly text: string
  /** Where it stands, in the editor's words: each place's outline label, or the title. */
  readonly where: string
  /** What the focus moving into the row selects, so the design view shows where the word prints: the first component or column it stands in, or null for the title. */
  readonly target: Selection | null
  /** Pressed: a builder draws its toggle with `aria-pressed`. */
  readonly accepted: boolean
  /** The toggle's accessible name, naming the text and its source, never the text alone. */
  readonly toggle: string
}
