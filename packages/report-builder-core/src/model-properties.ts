/**
 * What the editor's state says of the properties pane: the kinds a field
 * is edited as and the role each one's control has, the fields, the groups
 * and their buttons, and the panel a builder draws. A part of `model.ts`'s
 * state (`EditorState`), apart because the pane changes for reasons of its
 * own.
 */
import type { EditorAction, GroupFocus } from './model-actions.js'
import type { SampleReading } from './samples.js'
import type { Sentence } from './sentence.js'

export const PROPERTY_KINDS = ['text', 'multiline', 'sentence', 'number', 'length', 'select', 'boolean', 'color', 'expression', 'binding', 'style'] as const
/**
 * How a property is edited. A `length` is stored in points and edited in
 * millimetres; a `number` is edited as it is stored. `select`, `binding`
 * and `style` choose one of their options. A `sentence` is a text's words
 * with the values it prints in them, each one character (0118).
 */
export type PropertyKind = (typeof PROPERTY_KINDS)[number]

/**
 * The role the native control for each kind has: what a builder renders,
 * and what a test finds it by. A select, a binding and a style are a
 * `<select>`; a boolean a checkbox; a sentence an element its reader writes
 * in, since no native control holds a value among words; the rest text
 * inputs or a textarea. A length and a number are text inputs too, with
 * `inputmode="decimal"` for a phone's keys, and never `<input
 * type="number">`: some browsers take a decimal comma out of one as it is
 * typed, and 7,5 is 75 (0142).
 */
export const PROPERTY_ROLES = {
  text: 'textbox',
  multiline: 'textbox',
  sentence: 'textbox',
  number: 'textbox',
  length: 'textbox',
  select: 'combobox',
  boolean: 'checkbox',
  color: 'textbox',
  expression: 'textbox',
  binding: 'combobox',
  style: 'combobox',
} as const satisfies { readonly [K in PropertyKind]: string }

export interface PropertyOption {
  /** What `setProperty` takes for this option. */
  readonly value: string
  readonly label: string
}

/** A value a sentence holds, or may: the one character it is in the field's text, and what it is drawn as. */
export interface SentenceLetter {
  readonly letter: string
  readonly label: string
}

/** What a field of the kind `sentence` holds besides its text (0118). */
export interface SentenceParts {
  /** Each value that stands in it, by its letter, with the label a builder draws in the letter's place. */
  readonly values: readonly SentenceLetter[]
  /** The values that may be put in where the caret is, each by a letter of its own: the menu beside the sentence, its name and what its button shows; null where there are none. */
  readonly insert: { readonly label: string; readonly text: string; readonly offered: readonly SentenceLetter[] } | null
  /** The sentence as the report holds it, by which `sentencePieces` says what a text typed over it is. */
  readonly held: Sentence
}

/** One property of the selection, as an editor shows it. */
export interface PropertyField {
  /** A JSON Pointer from the selection -- the component, the column or the report -- to the property. */
  readonly key: string
  /** The accessible name, with its unit where it has one: "Height (mm)". */
  readonly label: string
  readonly kind: PropertyKind
  /**
   * What the control shows: a string for every kind but `boolean`. A number
   * or length is written with a point, and taken with a point or a comma.
   * After a refused edit, what the person typed.
   */
  readonly value: string | boolean
  readonly options?: readonly PropertyOption[]
  /** For a `sentence`: what each letter in its value is. */
  readonly sentence?: SentenceParts
  /** What an empty field means, where it means something: "Empty: fills the rest". */
  readonly placeholder?: string
  /** Whether the property must have a value; an optional one is removed by emptying it. */
  readonly required: boolean
  /** Why the last value given was refused, or the diagnostic about what is there now. */
  readonly error?: string
  /**
   * In a language besides the report's own, at a word (0063): the sentence
   * that says which language the field writes, and in how many places its
   * word stands, which a builder draws under the field and describes it by.
   */
  readonly note?: string
  /** The word is not written yet in that language: the field is empty, its placeholder the report's own word. */
  readonly missing?: boolean
}

/**
 * A button the properties draw: what it says, the action it dispatches,
 * and whether it has somewhere to go. One with nowhere -- the first of a
 * list moved up -- is drawn `aria-disabled` and still sent, as a tool is,
 * so the editor says why nothing happened.
 */
export interface PropertyAction {
  /** Its accessible name: "Remove VAT category 2", "Part 2: Text, subscript". */
  readonly label: string
  /** What it shows, where that is less than its name says: "Subscript", named "Part 2: Text, subscript" (0061). Absent, it shows its name. */
  readonly text?: string
  readonly action: EditorAction
  readonly available: boolean
  /** For a button that is on or off -- a run's Subscript, while the run is set below the line (0061) -- whether it is on: `aria-pressed`. */
  readonly pressed?: boolean
  /**
   * Where the keyboard goes once the action is done and drawn, where it
   * goes elsewhere than the button it is on: the button at `button` of the
   * group whose key is `group`, or, without `button`, that group's first
   * field. An item of a list moved takes it to the same button of the
   * group the item stands in now, one removed to the list's Add, and one
   * added to the new item's first field. Absent, it stays on the button,
   * whatever the button says now. Decided here, so that neither builder
   * works it out (0044). Where the action itself decides it -- a run's
   * button, whose run a split or a join moved (0061) -- the outcome's
   * `then` says, and wins.
   */
  readonly then?: GroupFocus
}

/**
 * Fields drawn together under one name -- a party of a QR-bill or of an
 * e-invoice, one of an e-invoice's VAT categories, a run of a paragraph --
 * and the buttons the group has, in order: Add where an optional group is
 * absent, and has no fields, and Remove where it is there; Move up, Move
 * down and Remove for an item of a list, and Add for the list (0044);
 * Subscript and Superscript for a run, each named after it and pressed
 * while the run is set so (0061).
 */
export interface PropertyGroup {
  /** A JSON Pointer from the selection to what the group edits: "/debtor", "/vat/1", "/vat". */
  readonly key: string
  /** Its accessible name: "Debtor". */
  readonly label: string
  readonly fields: readonly PropertyField[]
  readonly actions: readonly PropertyAction[]
  /** A sentence under the group, where changing it reaches a payment (0158). */
  readonly note?: string
}

/** What the form draws, in order: a field by itself, or a group. */
export type PropertyRow = { readonly field: PropertyField } | { readonly group: PropertyGroup }

/** What one of a host's sample customers reads of the text selected (0119). */
export interface SampleLine {
  /** The customer, by the host's name for them. */
  readonly name: string
  /** What became of the text for them, or that it could not be read. */
  readonly kind: SampleReading['kind'] | 'unread'
  /** What prints of it; empty where nothing does. */
  readonly text: string
  /** What there is to say beside it: a value missing and what that does, or a condition; null where it prints whole. */
  readonly note: string | null
}

/** A value typed by hand: what there is to say, and the button that puts the value in its place. */
export interface TypedValue {
  readonly says: string
  readonly use: PropertyAction
}

export interface SampleLines {
  /** The list's name, "What your sample customers read". */
  readonly label: string
  /** How many of the panel's rows stand before it. */
  readonly after: number
  readonly lines: readonly SampleLine[]
  /** What was typed in the text and is a value of one of theirs, so that every customer reads it (0120). */
  readonly typed: readonly TypedValue[]
  /** In the lines' place where no customer's could be read: why. */
  readonly unread: string | null
}

export interface PropertyPanel {
  /** "Text: Introduction", or "Report" when nothing is selected. */
  readonly heading: string
  /** Every field, in the order shown, those in a group among them: what a field is found by. */
  readonly fields: readonly PropertyField[]
  /** The same fields as the form draws them, each by itself or in its group, in the same order. */
  readonly rows: readonly PropertyRow[]
  /** What the host's sample customers read of the text selected; absent where it gave none, and where what is selected is no text. */
  readonly samples?: SampleLines
}
