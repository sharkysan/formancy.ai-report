/**
 * A person's input, fired as a browser fires it. Only test files import
 * this; the published entry never reaches it.
 *
 * The scenarios name user-event, which formancy.ai's builder-angular tests
 * with, and which this package's devDependencies do not have yet. Until they
 * do, these fire the events user-event fires for the steps the scenarios
 * take, through Testing Library's `fireEvent`, and no more:
 *
 * - a click is pointer and mouse down, focus moving to what was pressed or
 *   the nearest thing around it that takes focus, pointer and mouse up, and
 *   the click;
 * - a key goes to whatever has focus, with its modifiers. Enter on a button
 *   that nothing prevented clicks it, as browsers do;
 * - filling a field focuses it, replaces its value with an input event, and
 *   leaves it, which fires the change event a commit listens for;
 * - choosing an option sets the select and fires its change;
 * - selecting characters of a text field focuses it and selects them with
 *   its own `setSelectionRange`, which is what a person's Shift and arrows
 *   leave behind and what a run's button reads (0061); of a sentence, with
 *   the document's selection, a value one unit (0118).
 *
 * - a file chosen in the chooser a file input opened sets the input's
 *   files and fires its input and change events, as a browser does once
 *   the chooser closes, with no filter of `accept` on the way.
 *
 * What they leave out -- keystroke by keystroke typing, a pointer's path,
 * Space's activation on key up -- no scenario relies on. Space on Add
 * image… is held in a browser, by the Studio's gate (gate-images.mjs).
 */
import { fireEvent, screen } from '@testing-library/angular'
import { expect } from 'vitest'

/** What a press holds down around its key. */
export type Modifier = 'Alt' | 'Control' | 'Meta' | 'Shift'

/** What has focus: the body when nothing else does, as in a browser. */
const focused = (): HTMLElement => document.activeElement as HTMLElement

/** The texts and the values in a sentence, in their order (0118): read from the DOM, since the tree gives a value its label and not that it is one. */
function unitsOf(node: Node): (Text | HTMLElement)[] {
  return [...node.childNodes].flatMap((child) => {
    if (child instanceof Text) return [child]
    return child instanceof HTMLElement && child.dataset['reportPart'] === 'sentence-value' ? [child] : unitsOf(child)
  })
}

/** Selects from `start` to `end` in a sentence, a value one unit, with the document's selection, as Shift with the arrows leaves it. */
function selectInSentence(element: HTMLElement, start: number, end: number): void {
  const at = (offset: number): readonly [Node, number] => {
    let left = offset
    for (const unit of unitsOf(element)) {
      const length = unit instanceof Text ? unit.data.length : 1
      if (unit instanceof Text && left <= length) return [unit, left]
      if (left === 0) return [unit.parentNode as Node, [...(unit.parentNode as Node).childNodes].indexOf(unit)]
      left -= length
    }
    return [element, element.childNodes.length]
  }
  element.focus()
  document.getSelection()?.setBaseAndExtent(...at(start), ...at(end))
}

/** What a control holds: its value, or a sentence's words with each value's label in brackets. */
export function valueOf(element: HTMLElement): string {
  if (element.dataset['reportPart'] !== 'sentence-text') return (element as HTMLInputElement).value
  return unitsOf(element)
    .map((unit) => (unit instanceof Text ? unit.data : `[${unit.textContent}]`))
    .join('')
}

export function click(element: Element): void {
  fireEvent.pointerDown(element)
  fireEvent.mouseDown(element)
  element.closest<HTMLElement>('button, input, select, textarea, [tabindex]')?.focus()
  fireEvent.pointerUp(element)
  fireEvent.mouseUp(element)
  fireEvent.click(element)
}

export function press(key: string, modifiers: readonly Modifier[] = []): void {
  const target = focused()
  const held = {
    altKey: modifiers.includes('Alt'),
    ctrlKey: modifiers.includes('Control'),
    metaKey: modifiers.includes('Meta'),
    shiftKey: modifiers.includes('Shift'),
  }
  const unprevented = fireEvent.keyDown(target, { key, ...held })
  if (unprevented && key === 'Enter' && target instanceof HTMLButtonElement) fireEvent.click(target)
  fireEvent.keyUp(focused(), { key, ...held })
}

/** Types `text` over what `field` holds -- a new value, which is all a scenario types -- and leaves it, which fires its change. */
export function fill(field: HTMLElement, text: string): void {
  if (field.dataset['reportPart'] === 'sentence-text') {
    field.focus()
    field.textContent = text
    // Where typing leaves the caret.
    document.getSelection()?.selectAllChildren(field)
    document.getSelection()?.collapseToEnd()
    fireEvent.input(field)
    field.blur()
    return
  }
  const input = field as HTMLInputElement
  input.focus()
  fireEvent.input(input, { target: { value: text } })
  fireEvent.change(input)
  input.blur()
}

/** The insert menu's item named `name`, the menu opened first where it is closed (0109). */
export function inserting(name: string): HTMLElement {
  if (screen.queryByRole('menu') === null) click(screen.getByRole('button', { name: 'Insert' }))
  return screen.getByRole('menuitem', { name })
}

/** The file input beside Add image…: the one element found by reading the DOM, since a hidden input has no role (0033). */
export function fileInputOf(button: HTMLElement): HTMLInputElement {
  const input = button.closest('[data-report-part="palette"]')?.querySelector('input[type="file"]')
  if (!(input instanceof HTMLInputElement)) throw new Error(`no file input beside ${button.textContent ?? 'the button'}`)
  return input
}

/** `file` chosen in the chooser `input` opened. */
export function pick(input: HTMLInputElement, file: File): void {
  fireEvent.input(input, { target: { files: [file] } })
  fireEvent.change(input, { target: { files: [file] } })
}

/** The characters from `start` to `end` of `field`'s text selected, the field focused, as Shift with the arrows leaves it. */
export function selectText(field: HTMLElement, start: number, end: number): void {
  if (field.dataset['reportPart'] === 'sentence-text') return selectInSentence(field, start, end)
  if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) throw new Error(`a ${field.tagName} holds no text to select`)
  field.focus()
  field.setSelectionRange(start, end)
}

export function choose(field: HTMLElement, label: string): void {
  const select = field as HTMLSelectElement
  const option = [...select.options].find((candidate) => candidate.text === label)
  expect(option, `an option ${label}`).toBeDefined()
  select.focus()
  fireEvent.change(select, { target: { value: (option as HTMLOptionElement).value } })
}
