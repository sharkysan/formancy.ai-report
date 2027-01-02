/**
 * What a builder asks of the editor, and what it is told back: every
 * action, the stable codes a refusal gives, and the outcome. Apart from
 * `model.ts`'s state because actions change for reasons of their own.
 */
import type { Location, Refusal } from '@formancy/report-core'
import type { AccountAnswer } from './payment-question.js'
import type { ChartAnswers, ChartSplit } from './chart-question.js'
import type { FontChange } from './page-font.js'
import type { ColumnNeeds, PageFaces, PageLetters } from './page-letters.js'
import type { PageKind } from './page-kinds.js'
import type { FirstPageTop, RunningRegion } from './page-running.js'
import type { Printed } from './page-room.js'
import type { Alignment, BaselineShift, ComponentKind, EnvelopeWindow, Inline } from '@formancy/report-spec'
import type { DragSubject, EditorPanel, HideablePanel, HostViewPlace, ReportLevelPart } from './model.js'
import type { EditorLocale } from './text.js'

/** What a builder asks of the editor. Every pointer gesture has one a keyboard reaches too. */
export type EditorAction =
  | { readonly type: 'select'; readonly id: string | null; readonly column?: string }
  /** Selects a part of the report's own level: its outline row, or its band on the canvas. */
  | { readonly type: 'select'; readonly part: ReportLevelPart }
  | { readonly type: 'selectNext' }
  | { readonly type: 'selectPrevious' }
  | { readonly type: 'selectFirst' }
  | { readonly type: 'selectLast' }
  /** The container the selection stands in, or a column's table: ArrowLeft in the outline. */
  | { readonly type: 'selectParent' }
  /** The first thing the selection holds: ArrowRight in the outline. */
  | { readonly type: 'selectChild' }
  | { readonly type: 'moveUp' }
  | { readonly type: 'moveDown' }
  | { readonly type: 'indent' }
  | { readonly type: 'outdent' }
  | { readonly type: 'delete' }
  | { readonly type: 'duplicate' }
  | { readonly type: 'insert'; readonly kind: ComponentKind; readonly target: Location }
  | { readonly type: 'move'; readonly id: string; readonly target: Location }
  | { readonly type: 'setProperty'; readonly key: string; readonly value: string | boolean }
  /** Shows or hides a column of the table `id`, whatever is selected (0132). */
  | { readonly type: 'showColumn'; readonly id: string; readonly column: string; readonly shown: boolean }
  /** Writes a new account into the payment that is selected, and into all that names the same one: the codes, the e-invoice and the lines that print it (0135). */
  | ({ readonly type: 'setAccount' } & AccountAnswer)
  /** Puts something new on the page at one of its places (0136), a chart split as `chartFits` says it prints for a host's customers (0139). */
  | { readonly type: 'insertOnPage'; readonly kind: PageKind; readonly place: number; readonly chart?: ChartSplit }
  /** Moves the part `key` to one of the page's places: one that stands beside others by itself, out of their row (0138), and else its block with the white over it (0136). A row goes whole by its own key. */
  | { readonly type: 'moveOnPage'; readonly key: string; readonly place: number }
  /** Makes the white over the component `key` so many millimetres, all of it between that and what stands over it, none among them (0137). */
  | { readonly type: 'setWhite'; readonly key: string; readonly millimetres: number }
  /** Puts the part `key` to the left or the right of the part `beside`, in a row of the two or in the one that is there, each as wide as `printed` says it is on one line (0138). */
  | { readonly type: 'putBeside'; readonly key: string; readonly beside: string; readonly side: 'left' | 'right'; readonly printed?: Printed }
  /** Makes the left of the two parts at an edge of a row so many millimetres wide, and the right one as much narrower (0138). */
  | { readonly type: 'setEdge'; readonly row: string; readonly after: number; readonly millimetres: number }
  /** Puts the part `key` at the left, in the middle or at the right of the room it has (0138). */
  | { readonly type: 'alignOnPage'; readonly key: string; readonly align: Alignment }
  /** Changes how the one text `id` is written: its size, bold, italic or its colour (0145). */
  | { readonly type: 'setFont'; readonly id: string; readonly change: FontChange }
  /** Writes the texts `to` as the text `id` is written, one undo step (0145). */
  | { readonly type: 'copyFont'; readonly id: string; readonly to: readonly string[] }
  /** Writes the text `id` in `faces`, or in the page's family where `faces` is null (0152). */
  | { readonly type: 'setBlockFont'; readonly id: string; readonly faces: PageFaces | null; readonly name: string }
  /** Writes the whole page in another family, its `name` said, or in another size, and has each table's columns hold what they `need` then (0148). */
  | { readonly type: 'setPageLetters'; readonly asked: PageLetters; readonly name: string; readonly needs?: ColumnNeeds }
  /** Puts the address `key` where an envelope's window at the left or at the right shows it, or in none (0141). */
  | { readonly type: 'setWindow'; readonly key: string; readonly side: EnvelopeWindow | null }
  /** Takes the part `key` off the page, with the white over it (0136). */
  | { readonly type: 'removeFromPage'; readonly key: string }
  /** Puts something new at the head or the foot of every page (0153). */
  | { readonly type: 'insertOnRunning'; readonly region: RunningRegion; readonly kind: string; readonly place: number }
  /** Moves the part `key` of every page to a place among the parts of the same head or foot (0153). */
  | { readonly type: 'moveOnRunning'; readonly key: string; readonly place: number }
  /** Takes the part `key` off the head or the foot of every page (0153). */
  | { readonly type: 'removeFromRunning'; readonly key: string }
  /** Takes the part `key`, which prints once, onto every page: into the head where it stood at the top, else into the foot (0153). */
  | { readonly type: 'takeOnEveryPage'; readonly key: string }
  /** Chooses what page 1 prints at its top: the page header, a header of its own, or none (0153). */
  | { readonly type: 'setFirstPageTop'; readonly choice: FirstPageTop }
  /** Gives answers to what a chart is asked (0139): each a value of `chartChoices`. */
  | ({ readonly type: 'showChart'; readonly id: string } & ChartAnswers)
  /** Makes an image, a chart or a QR code a step larger or smaller, its proportions kept (0135, 0139). */
  | { readonly type: 'resizeImage'; readonly id: string; readonly larger: boolean }
  /** Opens the words of the component or column on the page, where they stand, and selects it; without an id, of what is selected: F2 in the outline (0108). */
  | { readonly type: 'write'; readonly id?: string; readonly column?: string }
  | { readonly type: 'stopWriting' }
  /** An edge of the selection drawn `by` CSS pixels to the right of where it stands: laid out so, and nothing committed (0108). */
  | { readonly type: 'resize'; readonly edge: string; readonly by: number }
  /** Commits the width drawn, in one undo step. */
  | { readonly type: 'endResize' }
  | { readonly type: 'cancelResize' }
  | { readonly type: 'undo' }
  | { readonly type: 'redo' }
  | { readonly type: 'setZoom'; readonly zoom: number }
  | { readonly type: 'zoomIn' }
  | { readonly type: 'zoomOut' }
  /** Opens the insert menu, or closes it with nothing chosen (0109). */
  | { readonly type: 'openInsert' }
  | { readonly type: 'closeInsert' }
  | { readonly type: 'startDrag'; readonly subject: DragSubject; readonly via?: 'pointer' | 'keyboard' }
  | { readonly type: 'updateDrag'; readonly over: number | null }
  | { readonly type: 'drop' }
  /** Drops at the place with this index at once: a place chosen from the list a keyboard's drag offers (0106). */
  | { readonly type: 'placeAt'; readonly index: number }
  | { readonly type: 'cancelDrag' }
  /**
   * Shows the pane: the one a narrow layout shows, and one that was hidden
   * drawn again. The design view's takes its place back from a host's view
   * shown there.
   */
  | { readonly type: 'openPanel'; readonly panel: EditorPanel }
  | { readonly type: 'hidePanel'; readonly panel: HideablePanel }
  /** Shows the host's view: in the middle it takes the design view's place, and is the pane a narrow layout shows. */
  | { readonly type: 'showHostView' }
  | { readonly type: 'hideHostView' }
  /** Where the host's view stands: the host's to say, from the room it has. */
  | { readonly type: 'placeHostView'; readonly place: HostViewPlace }
  /**
   * Sent by Add image… before a builder opens its file chooser, in the same
   * activation: refused, and said why, when the editor would take no file
   * now. The file chosen goes to `addImage`, which is no action, because
   * reading it and the host keeping it take time.
   */
  | { readonly type: 'chooseImage' }
  /** Removes an image the report declares and nothing draws, in one undo step. */
  | { readonly type: 'removeImage'; readonly asset: string }
  /** Adds a part of the report's own level that it lacks, from example values, in one undo step, and selects it: a QR-bill, SIX's example (0039). */
  | { readonly type: 'addPart'; readonly part: ReportLevelPart }
  /** Adds the optional group of fields at `key` of what is selected, from example values, in one undo step: a bill's debtor. */
  | { readonly type: 'addGroup'; readonly key: string }
  /** Removes the optional group at `key` of what is selected, in one undo step. */
  | { readonly type: 'removeGroup'; readonly key: string }
  /** Adds an item to the end of the list at `key` of what is selected, from example values, in one undo step: an e-invoice's VAT category (0044). */
  | { readonly type: 'addItem'; readonly key: string }
  /** Removes the item at `key` -- the list's pointer and its index, "/vat/1" -- in one undo step. */
  | { readonly type: 'removeItem'; readonly key: string }
  /** Moves the item at `key` to the position `to` of its list, in one undo step. */
  | { readonly type: 'moveItem'; readonly key: string; readonly to: number }
  /** Shows and edits the report's words in `locale`, its own or one a translation declares: the editor's own, never the report's (0063). */
  | { readonly type: 'setLanguage'; readonly locale: string }
  /** Changes the language the editor itself speaks, its labels, its messages and its numbers (0114): never the report's, and no undo step. */
  | { readonly type: 'setEditorLocale'; readonly locale: EditorLocale }
  /** Removes the report's translation into `locale`, with its words, in one undo step. A language is added by typing its tag into the report's Add language. */
  | { readonly type: 'removeLanguage'; readonly locale: string }
  /** Adds a style the report does not have, in one undo step, and opens it (0156). */
  | { readonly type: 'addStyle' }
  /** Opens the style `id` in the report's properties, its look shown as fields (0156). */
  | { readonly type: 'openStyle'; readonly id: string }
  /** Closes the style `id` again (0156). */
  | { readonly type: 'closeStyle'; readonly id: string }
  /** Takes an unused style away, or asks what should stand where a used one does (0156). */
  | { readonly type: 'askRemoveStyle'; readonly id: string }
  /** Takes the used style away, every user written as the replacement chosen, or as none (0156). */
  | { readonly type: 'replaceStyle' }
  /** Leaves a used style where it is (0156). */
  | { readonly type: 'cancelRemoveStyle' }
  /** Adds a total the report does not have, in one undo step, and opens it (0158). */
  | { readonly type: 'addTotal' }
  | { readonly type: 'openTotal'; readonly id: string }
  | { readonly type: 'closeTotal'; readonly id: string }
  /** Takes an unused total away, or asks what should stand where a used one does (0158). */
  | { readonly type: 'askRemoveTotal'; readonly id: string }
  | { readonly type: 'replaceTotal' }
  | { readonly type: 'cancelRemoveTotal' }
  /** Adds a parameter the report does not have, with a default, in one undo step, and opens it (0158). */
  | { readonly type: 'addParameter' }
  | { readonly type: 'openParameter'; readonly id: string }
  | { readonly type: 'closeParameter'; readonly id: string }
  | { readonly type: 'moveParameter'; readonly id: string; readonly to: number }
  | { readonly type: 'askRemoveParameter'; readonly id: string }
  | { readonly type: 'replaceParameter' }
  | { readonly type: 'cancelRemoveParameter' }
  /**
   * Puts `value` in the place of what was typed from `start` to `end` of
   * the selected text's `sentence`, its words with a character for each
   * value (0118), in one undo step (0120). The state gives each such
   * action whole, where a typed text is a sample customer's value.
   */
  | { readonly type: 'useValue'; readonly sentence: string; readonly start: number; readonly end: number; readonly value: Inline }
  /**
   * Sets what stands at `key` of the selected text below or above the
   * line, in one undo step (0061): of its sentence, "/content", the
   * characters `selected` in it, else all of it, and back on the line where
   * they stand so already (0118); or, at "/content/1", a value, or a run in
   * another language, whole, and back on the line with `null`.
   */
  | { readonly type: 'setBaseline'; readonly key: string; readonly baseline: BaselineShift | null; readonly selected?: FieldSelection }
  /**
   * A model's translation of the language edited (0086), each refused
   * under another language than the run's: Stop the run waiting, which
   * ends as stopped; accept a row by its key, or take it back; accept
   * every row; apply the rows accepted as one undo step, against the
   * proposal's hash; discard what is held, a run waiting forgotten and its
   * later answer never held; and review the held answer again against the
   * report as it stands. A run is asked by `askTranslation`, which takes
   * time and is no action.
   */
  | { readonly type: 'stopTranslation' }
  | { readonly type: 'acceptTranslation'; readonly key: string; readonly accepted: boolean }
  | { readonly type: 'acceptAllTranslations' }
  | { readonly type: 'applyTranslation' }
  | { readonly type: 'discardTranslation' }
  | { readonly type: 'reviewTranslationAgain' }
  /**
   * A change a person describes in words (0095): what is typed in its
   * box; Stop the run waiting, which ends as stopped; accept a row by its
   * key, or take it back, or accept every row, each held again by
   * report-ai's holder, a row that cannot stand without one left out
   * refused and one left out taking with it what stood on it; apply what
   * the holder kept as one undo step, against the proposal's hash; discard
   * what is held, a run waiting forgotten and its later answer never held;
   * and review the held answer again against the report as it stands. A
   * run is asked by `askChange`, which takes time and is no action.
   */
  | { readonly type: 'editChangeDescription'; readonly text: string }
  | { readonly type: 'stopChange' }
  | { readonly type: 'acceptChange'; readonly key: string; readonly accepted: boolean }
  | { readonly type: 'acceptAllChanges' }
  | { readonly type: 'applyChange' }
  | { readonly type: 'discardChange' }
  | { readonly type: 'reviewChangeAgain' }
  /**
   * A model's turn a person carries through a relay (0087), each refused
   * where no turn waits under the language edited: what was typed or
   * pasted into the answer box, held for the turn waiting; the answer
   * handed to the run, Check this answer, or, with `anyway`, Use it anyway,
   * which a paste with no JSON object in it offers; and what Copy did --
   * the text it wrote and whether the browser let it -- which only the
   * builder that wrote the clipboard knows.
   */
  | { readonly type: 'editRelayAnswer'; readonly text: string }
  | { readonly type: 'answerRelay'; readonly anyway?: boolean }
  | { readonly type: 'copyRelay'; readonly text: string; readonly copied: boolean }

/**
 * What a builder reads from a group's field when its Subscript or
 * Superscript is pressed, the one thing the DOM knows and the editor does
 * not: the selection's start and end, in UTF-16 code units as a text field
 * counts them, a value in a sentence one of them (0118), and the text the
 * field showed, which the selection is of (0061).
 */
export interface FieldSelection {
  readonly start: number
  readonly end: number
  readonly text: string
}

/**
 * Where the keyboard goes once an action is done and drawn: the button at
 * `button` of the properties' group whose key is `group`, or, without
 * `button`, that group's first field.
 */
export interface GroupFocus {
  readonly group: string
  readonly button?: number
}

export type EditorActionType = EditorAction['type']

/** Why an action did nothing, as stable codes; the message, in the editor's language, is for a person. */
export const EDITOR_REFUSAL_CODES = [
  /** The editor was disposed. */
  'disposed',
  /** The action is about the selection, and nothing is selected. */
  'nothing-selected',
  /** The component, column, target or language the action names is not there. */
  'not-found',
  /** First or last already: a move up, a move down, an indent or an outdent with nowhere to go, or a step out of a top-level row or into one that holds nothing; any move or copy of a part of the report's own level, which has one place; and an item of a list moved past either end. */
  'at-edge',
  /** A value the property cannot take, refused before the report was touched: a number that is not one. */
  'invalid-value',
  /**
   * report-core refused the edit; `refusal` is its reason, the validator's
   * errors included. Also a model's change's row accepted that cannot
   * stand without one left out, in report-core's sentence (0095).
   */
  'refused',
  /** A drag action while nothing is being dragged. */
  'not-dragging',
  /** A drop with no target under the pointer. */
  'no-target',
  /**
   * What the state marks unavailable, sent anyway: a kind whose default
   * component the report cannot hold yet, an image with no image to draw; a
   * host's view, asked of an editor made without one; the zoom, while a
   * host's view stands in the design view's place; an image to add, with no
   * store to keep it or no room in the report for it; Remove, for an
   * image something draws; a part the report has already, added, and an
   * e-invoice, which is edited and never made from nothing (0044); a
   * group's Add or Remove with nothing to do; a model's translation
   * asked of no model, in the report's own language, in one that lacks
   * nothing, or acted on where it is not held (0086); and a change asked
   * of no model or with no description, or acted on where none is held
   * (0095).
   */
  'unavailable',
  /** Undo or redo with no step to take. */
  'no-history',
  /** An image to add while another is being added; a model's translation or change asked while a run of either waits or a review of either is held (0086, 0095). */
  'busy',
  /** A file that is not an image the report prints, or past a limit, or of a kind the host does not keep: the report unchanged. */
  'not-an-image',
  /** The host refused to keep the image, or failed to: the report unchanged. */
  'not-kept',
  /** While the host kept the image, the report came to declare another under its id, which an add never replaces. */
  'changed',
  /** A model's run ended with no answer to hold: stopped, given up, unreachable, busy, declined, past its bound, or discarded before it answered; the state's status says which. */
  'not-answered',
  /** An answer pasted into a relay with no JSON object in it: the turn still waits, and the state offers Use it anyway (0087). */
  'no-object',
] as const

export type EditorRefusalCode = (typeof EDITOR_REFUSAL_CODES)[number]

/**
 * What became of an action: done, and, where it decided where the keyboard
 * goes only once it was done, there (`then`) -- a run's button after a
 * join moved the run it set (0061); or refused, and why.
 */
export type EditorOutcome =
  | { readonly ok: true; readonly then?: GroupFocus }
  | { readonly ok: false; readonly code: EditorRefusalCode; readonly message: string; readonly refusal?: Refusal }

/** The outcome of an action that did what it was asked: one frozen object, the editor's and each of its parts'. */
export const DONE: EditorOutcome = Object.freeze({ ok: true })
