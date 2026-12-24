/**
 * Where the keyboard goes after an action in the builder, by what each place
 * is found by: apart from the builder's root, which moves it there once the
 * action's result is drawn, because where it goes changes with what the
 * panes hold and not with how they are laid out.
 */
import type { DragSubject, EditorPanel, PropertyAction } from '@formancy/report-builder-core'

/**
 * Where focus goes once the result of an action is drawn: the selection's
 * outline row, the place dialog this builder has just opened, the element
 * that opened it, the insert menu's first item or its button (0109), a pane, where a group's button says (`then`): a button
 * of the group with that key, or its first field; or, from a model's
 * translation whose button it stood on went, the first of `TRANSLATION_FOCUS`,
 * from a described change, the first of `CHANGE_FOCUS`, and from a
 * problem's Fix that asked, the first of `FIX_FOCUS`; the first word opened
 * on the page, and once it closes the selection's row, or the design view
 * where a narrow screen shows no outline (0108).
 */
export type FocusAfter =
  | 'selection'
  | 'insert'
  | 'inserting'
  | 'writing'
  | 'written'
  | 'places'
  | 'opener'
  | 'translation'
  | 'change'
  | 'fix'
  | EditorPanel
  | NonNullable<PropertyAction['then']>

/**
 * Where the keyboard goes from a model's translation once the button it
 * stood on there is gone, the first of these that is drawn, else the first
 * field: the review's Apply, Ask, which asks for the rest, and the language
 * switch (0086).
 */
export const TRANSLATION_FOCUS = ['[data-report-part="translation-apply"]', '[data-report-part="translation-ask"]', '[data-report-part="language"]']

/**
 * Where the keyboard goes from a described change once the button it
 * stood on there is gone, the first of these that is drawn: the review's
 * Apply, Ask where it asks -- after Stop or Discard, the description still
 * there -- and the box the change is described in, which Apply clears for
 * the next change (0095).
 */
export const CHANGE_FOCUS = [
  '[data-report-part="change-apply"]',
  '[data-report-part="change-ask"]:not([aria-disabled="true"])',
  '[data-report-part="change-describe"]',
]

/**
 * Where the keyboard goes once a problem's Fix asked (0097), the first of
 * these that is drawn: where 0095's Ask leaves it, Copy where a turn
 * waits already, else the change's Ask, which a turn arriving moves it on
 * from to Copy.
 */
export const FIX_FOCUS = ['[data-report-part="relay-copy"]', '[data-report-part="change-ask"]']

/** Either part's Ask, which the keyboard leaves for an answer that arrives while it stands there (0104). */
export const ASK = '[data-report-part="change-ask"], [data-report-part="translation-ask"]'

/**
 * The properties' first field: of their form, never a box of a model's
 * turn a person carries, which stands in the pane above it (0087).
 */
export const FIRST_FIELD = '[data-report-part="properties"] :is(input, select, textarea, [role="textbox"])'

/** The button a drag of `subject` starts from, where one does: Insert, whose menu closed as the kind was chosen (0109), or a field of the data. */
export function sourceOf(subject: DragSubject): string {
  if ('field' in subject) return `[data-report-part="data-field"][data-field="${subject.dataset} ${subject.field}"]`
  return 'kind' in subject ? '[data-report-part="insert"]' : '[aria-selected="true"]'
}
