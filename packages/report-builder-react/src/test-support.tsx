/**
 * What the tests mount a builder with, audit it with, and drive the shared
 * scenarios through. Only test files import this; the published entry never
 * reaches it.
 *
 * Every element is found by its role and accessible name and nothing else,
 * as the scenarios are written (plan 21): a builder that renders the right
 * thing under the wrong name fails here, as it would fail a person using a
 * screen reader. But one: the file input Add image… opens, hidden and with
 * no role, which an `upload` step finds beside the button in the DOM, to
 * hand it the file a person would choose (0033). And one write: a
 * `selectText` step selects characters with the field's own
 * `setSelectionRange`, since user-event's keyboard extends no selection
 * with Shift and an arrow, and the selection is what a run's button sends
 * (0061). A scenario with a model makes its editor with the model
 * `scenarioModel` gives it, and each step it does waits until no run waits,
 * or one waits on a turn the model holds (0086).
 */
import { createReportEditor } from '@formancy/report-builder-core'
import type {
  AddedImage,
  EditorLocale,
  ImageStore,
  ReportEditor,
  SampleCustomer,
  ScenarioFile,
  ScenarioHost,
  ScenarioQuery,
  ScenarioScript,
  ScenarioStep,
} from '@formancy/report-builder-core'
import { openReportSession } from '@formancy/report-core'
import type { ReportSession } from '@formancy/report-core'
import type { ReportDefinition } from '@formancy/report-spec'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { RenderResult } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import axe from 'axe-core'
import { computeAccessibleDescription } from 'dom-accessibility-api'
import { expect } from 'vitest'
import { ReportBuilder } from './report-builder.js'

/** A session over `report`; fails the test when it does not open. */
export function sessionOver(report: unknown): ReportSession {
  const opening = openReportSession(report)
  if (!opening.ok) throw new Error(`the report did not open: ${opening.errors.map((error) => `${error.code} ${error.path}`).join(', ')}`)
  return opening.session
}

export interface Mounted {
  readonly session: ReportSession
  readonly editor: ReportEditor
  readonly user: ReturnType<typeof userEvent.setup>
  readonly view: RenderResult
  /** The scenario's model, which a step waits for. */
  readonly script?: ScenarioScript
}

/**
 * A builder over a new session of `report`, mounted into the document; with
 * `host`, its editor made with that view of the host's, and the builder
 * given, as the view, the one button the scenario names; with `images`,
 * its editor made with that store; with `script`, with its model.
 */
export function mount(
  report: ReportDefinition,
  locale: EditorLocale = 'en',
  host?: ScenarioHost,
  images?: ImageStore,
  script?: ScenarioScript,
  samples?: readonly SampleCustomer[],
): Mounted {
  const session = sessionOver(report)
  const editor = createReportEditor(session, {
    locale,
    ...(host === undefined ? {} : { hostView: host }),
    ...(images === undefined ? {} : { images }),
    ...(script === undefined ? {} : { model: script.model }),
    ...(samples === undefined ? {} : { samples }),
  })
  const user = userEvent.setup()
  const view = render(
    host === undefined ? <ReportBuilder editor={editor} /> : <ReportBuilder editor={editor} hostView={<button type="button">{host.control}</button>} />,
  )
  return { session, editor, user, view, ...(script === undefined ? {} : { script }) }
}

/**
 * The standard the audit holds the builder to: WCAG 2.2 AA and what it
 * subsumes, by axe's tags. `best-practice` is left out, as formancy.ai's
 * builders leave it out: good advice, not the standard, and a suite that
 * failed on it would be the first one somebody turned off.
 */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

/**
 * Rules jsdom cannot decide, each with why. Not "does not apply": "cannot be
 * measured here". jsdom has no layout and no computed colour, so these would
 * report nothing either way; a browser gate decides them, and the README's
 * pictures are no such gate.
 */
const UNMEASURABLE_IN_JSDOM: Readonly<Record<string, string>> = {
  'color-contrast': 'jsdom computes no colour: the contrast of the workbench’s variables is for a browser to measure.',
  'target-size': 'WCAG 2.2 SC 2.5.8 is a size in CSS pixels, and jsdom lays nothing out, so every target is 0 by 0.',
}

/** axe's violations in the document as it stands: the rule, and the markup of each node. */
export async function violations(): Promise<{ readonly id: string; readonly nodes: readonly string[] }[]> {
  const rules = Object.fromEntries(Object.keys(UNMEASURABLE_IN_JSDOM).map((id) => [id, { enabled: false }]))
  const results = await axe.run(document.body, { runOnly: { type: 'tag', values: WCAG }, rules, resultTypes: ['violations'] })
  return results.violations.map((violation) => ({ id: violation.id, nodes: violation.nodes.map((node) => node.html) }))
}

/** What Testing Library finds an element by: its name, and the selected and pressed states where the query names them. */
function options(query: ScenarioQuery): { readonly name: string; readonly selected?: boolean; readonly pressed?: boolean } {
  return {
    name: query.name,
    ...(query.selected === undefined ? {} : { selected: query.selected }),
    ...(query.pressed === undefined ? {} : { pressed: query.pressed }),
  }
}

/** The one element with this role and name, in the states the query names. */
function find(query: ScenarioQuery): HTMLElement {
  return screen.getByRole(query.role, options(query))
}

function query(step: ScenarioQuery): HTMLElement | null {
  return screen.queryByRole(step.role, options(step))
}

/** The texts and the values in a sentence, in their order (0118): read from the DOM, since the tree gives a value its label and not that it is one. */
function unitsOf(node: Node): (Text | HTMLElement)[] {
  return [...node.childNodes].flatMap((child) => {
    if (child instanceof Text) return [child]
    return child instanceof HTMLElement && child.dataset['reportPart'] === 'sentence-value' ? [child] : unitsOf(child)
  })
}

/** Selects from `start` to `end` in a sentence, a value one unit, with the document's selection, as Shift with the arrows leaves it. */
export function selectInSentence(element: HTMLElement, start: number, end: number): void {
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

/** What a control holds: an input's, a textarea's or a select's value; a sentence's, its words with each value's label in brackets. */
export function valueOf(element: HTMLElement): string {
  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement) return element.value
  if (element.dataset['reportPart'] === 'sentence-text')
    return unitsOf(element)
      .map((unit) => (unit instanceof Text ? unit.data : `[${unit.textContent}]`))
      .join('')
  throw new Error(`a ${element.tagName} has no value`)
}

/** user-event's keyboard text for a key held with modifiers: `{Alt>}{ArrowDown}{/Alt}`. */
function keys(key: string, modifiers: readonly string[] = []): string {
  return `${modifiers.map((modifier) => `{${modifier}>}`).join('')}{${key}}${[...modifiers]
    .reverse()
    .map((modifier) => `{/${modifier}}`)
    .join('')}`
}

/** The insert menu's item named `name`, the menu opened first where it is closed (0109). */
export function inserting(name: string): HTMLElement {
  if (screen.queryByRole('menu') === null) fireEvent.click(screen.getByRole('button', { name: 'Insert' }))
  return screen.getByRole('menuitem', { name })
}

/**
 * The file input Add image… opens: the one element found by reading the
 * DOM, beside the menu, since a hidden input has no role (0033).
 */
export function fileInputOf(button: HTMLElement): HTMLInputElement {
  const input = button.closest('[data-report-part="palette"]')?.querySelector('input[type="file"]')
  if (!(input instanceof HTMLInputElement)) throw new Error(`no file input beside ${button.textContent ?? 'the button'}`)
  return input
}

/**
 * The file `file` chosen in the chooser `input` opened: its files, then its
 * input and change events, as a browser fires them once the chooser
 * closes, and no filter of `accept` on the way -- user-event's upload
 * would drop a file `accept` does not name, and click the input itself.
 */
export function choose(input: HTMLInputElement, file: ScenarioFile | File): void {
  const chosen = file instanceof File ? file : new File([Uint8Array.from(file.bytes)], file.name, { type: file.type })
  fireEvent.input(input, { target: { files: [chosen] } })
  fireEvent.change(input, { target: { files: [chosen] } })
}

/**
 * Add image… clicked, and `file` handed to the input it opened. Done once
 * the editor has said what became of the file: it says it is adding it,
 * then how that ended. A click that opened no chooser, or a file the
 * editor never took, fails the step.
 */
async function upload(user: Mounted['user'], editor: ReportEditor, button: HTMLElement, file: ScenarioFile): Promise<void> {
  const input = fileInputOf(button)
  let opened = 0
  const open = (): void => {
    opened += 1
  }
  input.addEventListener('click', open)
  try {
    await user.click(button)
  } finally {
    input.removeEventListener('click', open)
  }
  expect(opened, `${button.textContent ?? ''} opened no file chooser`).toBe(1)
  const before = editor.state().status.sequence
  choose(input, file)
  await waitFor(() => {
    const now = editor.state()
    expect(now.images.adding === null && now.status.sequence >= before + 2, `the editor never took ${file.name}, or is adding it still`).toBe(true)
  })
}

/**
 * Does one scenario step against the mounted builder, as the scenario's
 * comment in report-builder-core describes; `kept`, what the scenario's
 * store kept.
 */
export async function runStep(step: ScenarioStep, mounted: Mounted, kept: readonly AddedImage[] = []): Promise<void> {
  await stepOnce(step, mounted, kept)
  // The model's run, where the step started or ended one: what it came to is drawn, and the keyboard moved after it, before the next step looks.
  const { script, editor } = mounted
  if ('do' in step && script !== undefined) {
    await waitFor(() => expect(script.settled(editor.state()), 'the model’s run is still on its way').toBe(true))
    await act(async () => undefined)
  }
}

async function stepOnce(step: ScenarioStep, { user, session, editor }: Mounted, kept: readonly AddedImage[]): Promise<void> {
  if ('do' in step) {
    switch (step.do) {
      case 'click':
        return user.click(find(step))
      case 'focus': {
        const element = find(step)
        act(() => element.focus())
        return
      }
      case 'press':
        return user.keyboard(keys(step.key, step.modifiers))
      case 'fill': {
        const element = find(step)
        await user.clear(element)
        // Filling a field with nothing is clearing it: user-event has no keys to type for an empty text, and refuses one.
        // A brace or a bracket opens a key's name to user-event, and typed twice is one of itself: a model's answer is JSON (0087).
        if (step.text !== '')
          await user.type(
            element,
            step.text.replace(/[{[]/g, (opening) => opening.repeat(2)),
          )
        await user.tab()
        // A sentence's menu of values is part of it: the keyboard leaves both, and what was typed is written (0118).
        if (element.parentElement?.dataset['reportPart'] === 'sentence' && element.parentElement.contains(document.activeElement)) await user.tab()
        return
      }
      case 'selectText': {
        const element = find(step)
        if (element.dataset['reportPart'] === 'sentence-text') return act(() => selectInSentence(element, step.start, step.end))
        if (!(element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement)) throw new Error(`a ${element.tagName} holds no text to select`)
        act(() => {
          element.focus()
          element.setSelectionRange(step.start, step.end)
        })
        return
      }
      case 'choose': {
        // The option by its label, as a person reads it: user-event compares its markup, where a no-break space is `&nbsp;`.
        const select = find(step) as HTMLSelectElement
        const option = [...select.options].find((candidate) => candidate.text === step.option)
        expect(option, `an option ${step.option} in ${step.name}`).toBeDefined()
        return void (await user.selectOptions(select, option as HTMLOptionElement))
      }
      case 'host':
        // What the host's own control does -- the Studio's Preview, in its bar -- through the editor.
        return void act(() => {
          editor.dispatch(step.action)
        })
      case 'upload':
        return upload(user, editor, find(step), step.file)
    }
  }
  switch (step.expect) {
    case 'present':
      return void expect(find(step)).toBeTruthy()
    case 'absent':
      return void expect(query(step), `${step.role} ${step.name}`).toBeNull()
    case 'focused':
      return void expect(document.activeElement, `focus on ${step.role} ${step.name}`).toBe(find(step))
    case 'value':
      return void expect(valueOf(find(step))).toBe(step.value)
    case 'text':
      return void expect(find(step).textContent).toContain(step.text)
    case 'invalid': {
      const element = find(step)
      expect(element.getAttribute('aria-invalid')).toBe('true')
      return void expect(computeAccessibleDescription(element)).not.toBe('')
    }
    case 'described':
      return void expect(computeAccessibleDescription(find(step))).toContain(step.text)
    case 'document':
      return void expect(step.check(session.document()), step.says).toBe(true)
    case 'kept':
      return void expect(step.check(kept), step.says).toBe(true)
  }
}
