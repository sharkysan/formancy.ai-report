/**
 * What a builder scenario is: a report, a language and steps that find
 * every element by its role and its accessible name, and what a runner
 * does for each kind of step. Every runner implements every kind, since
 * the scenarios use every kind (`scenarios.ts`).
 *
 * A runner opens a session over `report()`, mounts its builder over it in
 * `locale`, and does each step in order. A scenario with a `host` makes the
 * editor with that view of the host's (`hostView`), and gives the builder,
 * as the host's view, one button named `control`. A scenario with a
 * `store` makes it with the store `scenarioStore` gives it, which keeps
 * every image a person adds, or refuses each, and records what it kept.
 * A scenario with a `model` makes it with the model `scenarioModel` gives
 * it, which answers each turn it is asked with the next of its answers and
 * holds a turn asked past them unanswered, and after each `do` waits until
 * no run waits, of a translation or a described change, or one waits on a
 * turn the model holds, so that Stop can be pressed (0086, 0095); or, where the scenario's model is a relay, until no run
 * waits, or one waits on a turn a person is to carry, which the steps
 * carry by hand: the request read from its box, the answer pasted with
 * `fill` (0087). The clipboard is the browser gate's. A scenario with
 * `samples` makes it with those sample customers (0119).
 * - `click`: user-event's click on the element.
 * - `focus`: moves focus to the element, as tabbing to it would. In the
 *   outline that selects the row: focus and selection are one; on a
 *   review's toggle it selects where the row's word stands (0086). A click
 *   on the toggle gives it the focus, which Safari and Firefox on macOS give
 *   no clicked button, and so selects too.
 * - `press`: user-event's keyboard, the modifiers held around the key.
 * - `fill`: clears the field, types the text, and tabs away, which commits.
 * - `selectText`: focuses the text field and selects the characters from
 *   `start` to `end`, in UTF-16 code units, with the field's own
 *   `setSelectionRange`: a DOM write, since jsdom's keyboard selects
 *   nothing with Shift and an arrow, and what a builder reads from the
 *   field when a run's button is pressed is that selection (0061). In a
 *   sentence, which is an element the browser edits, with the document's
 *   selection, a value one unit (0118).
 * - `choose`: selects the option with that label in the combobox.
 * - `host`: dispatches the action to the editor, as the host's own control
 *   for its view does -- the Studio's Preview, in its bar.
 * - `upload`: clicks the button, Add image…, and hands `file` to the file
 *   input beside it, as a person choosing it in the chooser does; no filter
 *   of the input's `accept` drops it on the way. The step ends once the
 *   editor has said what became of the file, and fails when the editor
 *   never took it -- a chooser that never reached the editor.
 * - `present`, `absent`, `focused`: the element is there, is not, has focus.
 *   A query that says `pressed` finds a button only in that state.
 * - `value`: the control's value; a sentence's, its words with the label of
 *   each value in brackets where it stands (0118). `text`: the element's text content holds
 *   it. The live region is the status with no name; the problems' count is
 *   the status named by the problems pane.
 * - `invalid`: `aria-invalid="true"`, and an accessible description saying why.
 * - `described`: the element's accessible description holds the text: a
 *   box's that a word it prints is missing in the language edited, a
 *   field's note on the language it writes (0063).
 * - `document`: `check` holds of the session's document.
 * - `kept`: `check` holds of what the scenario's store kept.
 */
import type { ReportDefinition } from '@formancy/report-spec'
import type { AddedImage } from './image-store.js'
import type { EditorAction } from './model-actions.js'
import type { RelayChat } from './relay-turn.js'
import type { SampleCustomer } from './samples.js'
import type { EditorLocale } from './text.js'
import type { HostViewOptions } from './views.js'

/** An element, by its role and its accessible name, and the ARIA states it must have. */
export interface ScenarioQuery {
  readonly role: string
  readonly name: string
  readonly selected?: boolean
  /** A toggle button's `aria-pressed`: a run's Subscript while the run is set below the line (0061). */
  readonly pressed?: boolean
}

export const SCENARIO_ACTIONS = ['click', 'focus', 'press', 'fill', 'selectText', 'choose', 'host', 'upload'] as const
export const SCENARIO_EXPECTATIONS = ['present', 'absent', 'focused', 'value', 'text', 'invalid', 'described', 'document', 'kept'] as const

/** A file an `upload` step hands the file input: what a runner makes a `File` of. */
export interface ScenarioFile {
  readonly name: string
  /** The type a browser gives a file of this name: what the input's `accept` compares. */
  readonly type: string
  readonly bytes: Uint8Array
}

export type KeyModifier = 'Alt' | 'Control' | 'Meta' | 'Shift'

/** What a host does to its view through the editor, and to the language the editor speaks (0114): what a `host` step may dispatch. */
export type HostViewAction = Extract<EditorAction, { readonly type: 'showHostView' | 'hideHostView' | 'placeHostView' | 'setEditorLocale' }>

/** The host's view a scenario's editor is made with, and the one button the runner gives the builder as that view. */
export interface ScenarioHost extends HostViewOptions {
  readonly name: string
  readonly control: string
}

export type ScenarioStep =
  | ({ readonly do: 'click' | 'focus' } & ScenarioQuery)
  | { readonly do: 'press'; readonly key: string; readonly modifiers?: readonly KeyModifier[] }
  | ({ readonly do: 'fill'; readonly text: string } & ScenarioQuery)
  | ({ readonly do: 'selectText'; readonly start: number; readonly end: number } & ScenarioQuery)
  | ({ readonly do: 'choose'; readonly option: string } & ScenarioQuery)
  | { readonly do: 'host'; readonly action: HostViewAction }
  | ({ readonly do: 'upload'; readonly file: ScenarioFile } & ScenarioQuery)
  | ({ readonly expect: 'present' | 'absent' | 'focused' | 'invalid' } & ScenarioQuery)
  | ({ readonly expect: 'value'; readonly value: string } & ScenarioQuery)
  | ({ readonly expect: 'text' | 'described'; readonly text: string } & ScenarioQuery)
  | {
      readonly expect: 'document'
      /** What is checked, for the failure message. */
      readonly says: string
      readonly check: (report: ReportDefinition) => boolean
      /** The check is that something stayed as it was, so it holds of the starting report too. */
      readonly unchanged?: true
    }
  | { readonly expect: 'kept'; readonly says: string; readonly check: (kept: readonly AddedImage[]) => boolean }

/**
 * A model scripted turn by turn (0086): the first turn it is asked answers
 * the first text, the next the next, across every run of the scenario, and
 * a turn asked past the list is never answered, so that a run waits and
 * Stop can be pressed. Each text is what a model writes, read by
 * report-ai as any model's answer is. Or a relay, report-ai's, whose turn
 * the scenario's steps carry, with the chat it names (0087).
 */
export type ScenarioModel = { readonly answers: readonly string[] } | { readonly relay: true; readonly chat: RelayChat }

export interface BuilderScenario {
  readonly name: string
  readonly locale: EditorLocale
  /** The report the session opens: a fresh copy each call. */
  readonly report: () => ReportDefinition
  readonly steps: readonly ScenarioStep[]
  /** A view of the host's own, for the scenarios about one. */
  readonly host?: ScenarioHost
  /** Where the scenario's editor keeps images a person adds: a store that keeps each, or one that refuses each; none when absent. */
  readonly store?: 'keeps' | 'refuses'
  /** The model the scenario's editor asks for a language's missing words and a described change; none, and nothing of either drawn, when absent. */
  readonly model?: ScenarioModel
  /** The host's sample customers the scenario's editor is made with; none, and nothing of what they read drawn, when absent (0119). */
  readonly samples?: readonly SampleCustomer[]
}
