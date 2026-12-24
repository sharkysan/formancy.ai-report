/**
 * The editor's root: the element every part of the builder stands in, and
 * the one object the parts share.
 *
 * It holds the editor's state as a signal, the editor's words, and the
 * three things only the root can do: route a key press to the action it
 * asks for, dispatch an action, and put focus where the action left the
 * person. The parts inject it, as a form control injects its form. What any
 * of it means is report-builder-core's: which key does what (`actionForKey`),
 * what is selected, where a component may go. This decides only where focus
 * goes in this DOM.
 */
import { afterEveryRender, computed, Directive, ElementRef, inject, input } from '@angular/core'
import { actionForKey, editorText } from '@formancy/report-builder-core'
import type {
  DiagnosticEntry,
  DragSubject,
  DropTarget,
  EditorAction,
  EditorOutcome,
  EditorPanel,
  EditorText,
  HideablePanel,
  KeyScope,
  ReportEditor,
} from '@formancy/report-builder-core'
import { injectEditorState } from './editor-state'

/** Where focus goes once what an action changed has rendered. */
export type FocusAfter =
  /** The selected outline row, which focus follows (the tree pattern); the tree itself when nothing is selected. */
  | { readonly to: 'selection' }
  /** The first place in the place chooser that has just opened, or its Cancel when there is none. */
  | { readonly to: 'places' }
  /** Back to the element that opened the place chooser. */
  | { readonly to: 'element'; readonly element: HTMLElement }
  /** Into a pane a narrow screen has just shown: its tree, its view, its first field or its list. */
  | { readonly to: 'pane'; readonly panel: EditorPanel }
  /** Where a group's button says the keyboard goes once it is done (`then`, 0044): a button of the group with that key, or its first field. */
  | { readonly to: 'group'; readonly group: string; readonly button?: number }
  /** From a model's translation whose button the keyboard stood on is gone: the first of `TRANSLATION_FOCUS`, else the first field (0086). */
  | { readonly to: 'translation' }
  /** From a described change whose button the keyboard stood on is gone: the first of `CHANGE_FOCUS` (0095). */
  | { readonly to: 'change' }
  /** From a problem's Fix that asked: the first of `FIX_FOCUS` (0097). */
  | { readonly to: 'fix' }
  /** Into the insert menu just opened, onto its first item (0109). */
  | { readonly to: 'inserting' }
  /** From the insert menu closed, onto its button (0109). */
  | { readonly to: 'insert' }
  /** Into the first word opened on the page (0108). */
  | { readonly to: 'writing' }
  /** From the words closed on the page: the selection's row, or the design view where a narrow screen shows no outline (0108). */
  | { readonly to: 'written' }

let roots = 0

/** Inputs whose own keys win: typing, and a select's arrows. Ctrl+Z in one undoes typing, not the report. */
function keepsItsKeys(element: Element): boolean {
  if (element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement) return true
  if (element instanceof HTMLInputElement) return !['checkbox', 'radio', 'button', 'submit', 'reset'].includes(element.type)
  return element.closest('[contenteditable="true"]') !== null
}

/**
 * What focus lands on in each pane, the first of these that is there: the
 * selected outline row, else the tree's one tab stop, else the tree itself;
 * the design view, else the host's view standing in its place; the first
 * field; the problems' list.
 */
const PANE_FOCUS: Readonly<Record<EditorPanel, readonly string[]>> = {
  outline: ['[role="treeitem"][aria-selected="true"]', '[role="treeitem"][tabindex="0"]', '[role="tree"]'],
  data: ['[data-report-part="data-field"]'],
  canvas: ['[data-report-part="canvas"]', '[data-report-part="view"]'],
  properties: ['[data-report-part="properties"] :is(input, select, textarea, [role="textbox"])'],
  diagnostics: ['[data-report-part="diagnostics"]'],
}

/**
 * Where the keyboard goes from a model's translation once the button it
 * stood on there is gone -- Apply done, Stop as its run ended, Review
 * again, Discard -- the first of these that is drawn, else the first
 * field: the review's Apply, Ask, which asks for the rest, and the
 * language switch (0086).
 */
const TRANSLATION_FOCUS: readonly string[] = [
  '[data-report-part="translation-apply"]',
  '[data-report-part="translation-ask"]',
  '[data-report-part="language"]',
  ...PANE_FOCUS.properties,
]

/**
 * Where the keyboard goes from a described change once the button it
 * stood on there is gone -- Apply done, Stop as its run ended, Review
 * again, Discard -- the first of these that is drawn: the review's Apply,
 * Ask where it asks -- after Stop or Discard, the description still there
 * -- and the box the change is described in, which Apply clears for the
 * next change (0095).
 */
const CHANGE_FOCUS: readonly string[] = [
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
const FIX_FOCUS: readonly string[] = ['[data-report-part="relay-copy"]', '[data-report-part="change-ask"]']

/** The insert menu's first item, and its button (0109). */
const INSERT_FOCUS = {
  inserting: ['[data-report-part="insert-menu"] [role="menuitem"]'],
  insert: ['[data-report-part="insert"]'],
} as const

/** The first word opened on the page (0108). */
const WRITING_FOCUS: readonly string[] = ['[data-report-part="writing"] :is(input, textarea, [role="textbox"])']

/** Either part's Ask, which the keyboard leaves for an answer that arrives while it stands there (0104). */
const ASK = '[data-report-part="change-ask"], [data-report-part="translation-ask"]'

/**
 * Where focus goes after an action in the outline: the selected row, else
 * the tree itself -- never the first row, which focus would select, so that
 * after an undo that leaves nothing selected the next Delete deletes nothing
 * the person did not choose.
 */
const SELECTION_FOCUS: readonly string[] = ['[role="treeitem"][aria-selected="true"]', '[role="tree"]']

@Directive({
  selector: '[reportEditor]',
  host: {
    role: 'region',
    'data-report-part': 'editor',
    class: 'wb',
    '[attr.aria-label]': 't()("editor.label")',
    '[attr.data-panel]': 'state().panel',
    '[attr.data-hidden]': 'hidden()',
    '(keydown)': 'keydown($event)',
    '(focusin)': 'focused($event)',
  },
})
export class ReportEditorRoot {
  /** The editor this builder renders and acts on. Several builders may share one; each is told of the others' edits. */
  readonly editor = input.required<ReportEditor>({ alias: 'reportEditor' })
  readonly state = injectEditorState(this.editor)
  /** The editor's own words, in the editor's language. */
  readonly t = computed<EditorText>(() => editorText(this.state().locale))
  /** Unique on the page, so the ids tying a label or a description to its control are too. */
  readonly id = `report-editor-${String((roots += 1))}`
  /** The sentence beside an outline with no row, which describes the empty tree. */
  readonly outlineEmpty = `${this.id}-outline-empty`
  /** The panes the person hid, as report-builder.css reads them; no attribute when none is. */
  protected readonly hidden = computed(() => (this.state().hidden.length === 0 ? null : this.state().hidden.join(' ')))

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)
  private focusAfter: FocusAfter | null = null
  /** What opened the place chooser, for focus to go back to when it is cancelled. */
  private opener: HTMLElement | null = null
  /** The element the keyboard last stood on in this builder, for a middle pane swapped from under it to hand the keyboard on. */
  private lastFocused: EventTarget | null = null
  /** Whether that element stood in the properties form, for a row taken from under it to hand the keyboard to the first field. */
  private lastInProperties = false
  /** Whether it stood in a model's translation, for a button taken from under it to hand the keyboard on (0086). */
  private lastInTranslation = false
  /** Whether it stood in a described change, for a button taken from under it to hand the keyboard on (0095). */
  private lastInChange = false
  /** Which part's answer the last render drew, or null. */
  private lastAnswered: 'change' | 'translation' | null = null
  /** What the middle pane showed at the last render: null before the first. */
  private view: 'design' | 'host' | null = null

  constructor() {
    afterEveryRender(() => this.moveFocus())
  }

  /**
   * Sends `action` to the editor, and moves focus as `focus` says once
   * what it changed has rendered. Every action comes from a listener of this
   * builder's, and a listener marks its view for check, so a render follows
   * even an action that changed nothing: the focus never waits for whatever
   * renders next.
   */
  dispatch(action: EditorAction, focus?: FocusAfter): EditorOutcome {
    if (focus !== undefined) this.focusAfter = focus
    return this.editor().dispatch(action)
  }

  /**
   * Sends `action`, and moves focus as `focus` says only when it was done,
   * or where the outcome says, where the action decided it only once done
   * -- a run's button, whose run a split moved (0061): a refused one leaves
   * the keyboard where the person pressed, the live region saying why -- a
   * Remove of an image something draws (0033). The render the action
   * causes comes after this returns, so it finds the focus asked for.
   */
  attempt(action: EditorAction, focus?: FocusAfter): EditorOutcome {
    const outcome = this.editor().dispatch(action)
    if (!outcome.ok) return outcome
    const then: FocusAfter | undefined = outcome.then === undefined ? focus : { to: 'group', ...outcome.then }
    if (then !== undefined) this.focusAfter = then
    return outcome
  }

  /**
   * Asks a model to fix `entry` (0097): `askFix`, which takes time and is
   * no action. A run started takes the keyboard to the change's part once
   * it has rendered, the properties shown for it; a Fix refused leaves it
   * on the Fix, the live region saying why.
   */
  askFix(entry: DiagnosticEntry): void {
    const editor = this.editor()
    const waited = editor.state().change?.busy === true
    void editor.askFix(entry.key)
    if (!waited && editor.state().change?.busy === true) this.focusAfter = { to: 'fix' }
  }

  /**
   * Opens the place chooser for `subject`, remembering `opener` to come back
   * to. It floats over the outline pane, so that is the pane a narrow screen
   * shows while it is open.
   */
  choosePlace(subject: DragSubject, opener: HTMLElement): void {
    this.opener = opener
    const outcome = this.dispatch({ type: 'startDrag', subject, via: 'keyboard' }, { to: 'places' })
    // Refused -- an image with nothing to draw -- and announced; there is no chooser to come back from.
    if (outcome.ok) this.dispatch({ type: 'openPanel', panel: 'outline' })
    else this.opener = null
  }

  /** Puts what the chooser is open for at `target`: an insert or a move, never a second copy of either. */
  place(target: DropTarget): void {
    this.opener = null
    this.dispatch({ type: 'placeAt', index: target.index }, { to: 'selection' })
  }

  /**
   * Starts a pointer's drag of `subject`. One the editor refuses -- a kind
   * the report cannot hold yet -- is announced, and not picked up at all.
   */
  pickUp(event: DragEvent, subject: DragSubject, label: string): void {
    // Firefox starts no drag without data. What is dragged is the editor's to know; this is a name for it.
    event.dataTransfer?.setData('text/plain', label)
    if (!this.dispatch({ type: 'startDrag', subject, via: 'pointer' }).ok) event.preventDefault()
  }

  /** Drops what a pointer drags on the place it is over; focus follows to what was placed, as after the keyboard's choice. */
  putDown(event: DragEvent): void {
    if (this.state().drag?.via !== 'pointer') return
    event.preventDefault()
    this.dispatch({ type: 'drop' }, { to: 'selection' })
  }

  /**
   * Ends a drag without placing anything. A keyboard's goes back to what
   * opened the chooser (the dialog pattern); a pointer's leaves focus where
   * it is, because a pointer never moved it.
   */
  cancelPlacing(): void {
    const keyboard = this.state().drag?.via === 'keyboard'
    // An item of the insert menu went with the menu, closed as it was chosen (0109).
    const opener = this.opener?.isConnected === true ? this.opener : null
    const back = opener ?? (keyboard ? this.placedFrom() : null)
    this.opener = null
    // The chooser floats over the outline; a narrow screen goes back to the data the field was chosen from.
    const subject = this.state().drag?.subject
    if (keyboard && subject !== undefined && 'field' in subject) this.dispatch({ type: 'openPanel', panel: 'data' })
    this.dispatch({ type: 'cancelDrag' }, back === null ? undefined : { to: 'element', element: back })
  }

  /**
   * Where a keyboard's chooser goes back to when this builder did not open
   * it -- the drag is the editor's and outlives a builder, so a Studio that
   * switches frameworks draws it here: Insert, or the field of the
   * data that is being placed, else the selected outline row, else the tree. Never nothing,
   * which would leave the keyboard on the page.
   */
  private placedFrom(): HTMLElement | null {
    const subject = this.state().drag?.subject
    const root = this.host.nativeElement
    const entry =
      subject === undefined || 'id' in subject
        ? null
        : root.querySelector<HTMLElement>(
            'kind' in subject ? '[data-report-part="insert"]' : `[data-report-part="data-field"][data-field="${subject.dataset} ${subject.field}"]`,
          )
    return entry ?? root.querySelector<HTMLElement>(SELECTION_FOCUS.join(', '))
  }

  /** A pointer's drag let go of anywhere but a place: it ends, and nothing changes. After a drop there is none left to end. */
  dragEnded(): void {
    if (this.state().drag?.via === 'pointer') this.cancelPlacing()
  }

  /** Shows `panel` -- on a narrow screen, or hidden -- and takes focus into it, so the pane that appears is where the keyboard is. */
  showPane(panel: EditorPanel): void {
    this.dispatch({ type: 'openPanel', panel }, { to: 'pane', panel })
  }

  /** Hides `panel`; its Hide goes with it, so focus goes to the design view that took its room. */
  hidePane(panel: HideablePanel): void {
    this.dispatch({ type: 'hidePanel', panel }, { to: 'pane', panel: 'canvas' })
  }

  protected focused(event: FocusEvent): void {
    this.lastFocused = event.target
    this.lastInProperties = event.target instanceof Element && event.target.closest('[data-report-part="properties"]') !== null
    this.lastInTranslation =
      event.target instanceof Element && event.target.closest('[data-report-part="translation"], [data-report-part="translation-answer"]') !== null
    this.lastInChange = event.target instanceof Element && event.target.closest('[data-report-part="change"], [data-report-part="change-answer"]') !== null
  }

  protected keydown(event: KeyboardEvent): void {
    // A key press reaches the root from an element inside it.
    const target = event.target as Element
    if (keepsItsKeys(target)) return
    // A key pressed in this builder's host's view is the host's, as a text field's are its own.
    const view = target.closest('[data-report-part="view"]')
    if (view !== null && this.host.nativeElement.contains(view)) return
    const scope: KeyScope = target.closest('[role="tree"]') === null ? 'editor' : 'outline'
    const action = actionForKey(event, scope, this.state().drag !== null)
    if (action === undefined) return
    // Alt+Left is the browser's Back and Ctrl+D its bookmark: the editor's, here.
    event.preventDefault()
    if (action.type === 'cancelDrag') return this.cancelPlacing()
    if (action.type === 'write') this.attempt(action, { to: 'writing' })
    else this.dispatch(action, scope === 'outline' ? { to: 'selection' } : undefined)
  }

  /**
   * The middle pane swapped by the host -- its view placed or shown from
   * outside, as the window crosses a width -- takes the keyboard along
   * rather than drop it on the page: where the element it stood on went
   * with the pane, and nothing has taken it since. So does an undo or a
   * redo that takes away the row it stood on in the properties -- an
   * image's Remove, the add undone or the remove redone: it goes to the
   * first field, as a Remove that worked sends it. And so does the button
   * it stood on in a model's translation, taken away by an action or by a
   * run that ended: it goes to Apply, Ask or the language switch (0086);
   * and in a described change, to Apply, an Ask that asks or the box the
   * change is described in (0095).
   */
  private dropped(): FocusAfter | null {
    const answered = this.answered()
    if (answered !== null) return answered
    const view = this.state().view
    const swapped = this.view !== null && this.view !== view
    this.view = view
    const last = this.lastFocused
    const nowhere = document.activeElement === null || document.activeElement === document.body
    if (!(last instanceof Node) || last.isConnected || !nowhere) return null
    if (swapped) return { to: 'pane', panel: 'canvas' }
    // While the run still waits and the part is drawn -- an answer pasted into a relay and checked, its turn gone
    // and its review not yet drawn -- the keyboard waits for what the run comes to: the review's Apply, or the
    // next turn's Copy (0087).
    const state = this.state()
    if (this.lastInTranslation) return state.translation?.busy === true && !state.hidden.includes('properties') ? null : { to: 'translation' }
    if (this.lastInChange) return state.change?.busy === true && !state.hidden.includes('properties') ? null : { to: 'change' }
    return this.lastInProperties ? { to: 'pane', panel: 'properties' } : null
  }

  /**
   * Where the keyboard goes for an answer that arrived this render, or null.
   * The answer stands above the form, and Ask, which the keyboard may still
   * be on, under it: a person who asked and waited would have to go back
   * over the form to what they asked for, and see nothing of it where the
   * pane is scrolled to its foot. So it goes to the answer's Apply, as from
   * Stop; the keyboard anywhere else -- typing the next change, in a field
   * -- stays where it is (0104).
   */
  private answered(): FocusAfter | null {
    const { change, translation } = this.state()
    const now = change?.answered === true ? 'change' : translation?.answered === true ? 'translation' : null
    const arrived = now !== null && this.lastAnswered === null
    this.lastAnswered = now
    const on = document.activeElement
    return arrived && on !== null && this.host.nativeElement.contains(on) && on.matches(ASK) ? { to: now } : null
  }

  private moveFocus(): void {
    // Asked every render, so that it knows what the middle pane showed at the last.
    const dropped = this.dropped()
    const focus = this.focusAfter ?? dropped
    if (focus === null) return
    this.focusAfter = null
    const root = this.host.nativeElement
    // In the order the selectors are listed, not the order of the page: the selected row before the first one.
    const first = (selectors: readonly string[]): HTMLElement | null =>
      selectors.reduce<HTMLElement | null>((found, selector) => found ?? root.querySelector<HTMLElement>(selector), null)
    const element =
      focus.to === 'element'
        ? focus.element
        : focus.to === 'places'
          ? root.querySelector<HTMLElement>('[data-report-part="places"] button')
          : focus.to === 'group'
            ? this.inGroup(focus.group, focus.button)
            : first(
                focus.to === 'writing'
                  ? WRITING_FOCUS
                  : focus.to === 'inserting' || focus.to === 'insert'
                    ? INSERT_FOCUS[focus.to]
                    : focus.to === 'pane'
                      ? PANE_FOCUS[focus.panel]
                      : focus.to === 'translation'
                        ? TRANSLATION_FOCUS
                        : focus.to === 'change'
                          ? CHANGE_FOCUS
                          : focus.to === 'fix'
                            ? FIX_FOCUS
                            : SELECTION_FOCUS,
              )
    element?.focus()
    if (focus.to === 'written' && element !== document.activeElement) root.querySelector<HTMLElement>('[data-report-part="canvas"]')?.focus()
  }

  /** The button at `button` of the properties' group with the key `key`, or its first field: the groups stand in the form in the order of the state's rows. */
  private inGroup(key: string, button: number | undefined): HTMLElement | null {
    const groups: string[] = []
    for (const row of this.state().properties.rows) if ('group' in row) groups.push(row.group.key)
    const element = this.host.nativeElement.querySelectorAll<HTMLElement>('[data-report-part="property-group"]')[groups.indexOf(key)]
    if (element === undefined) return null
    return button === undefined
      ? element.querySelector<HTMLElement>('input, select, textarea, [role="textbox"]')
      : (element.querySelectorAll<HTMLElement>(':scope > button')[button] ?? null)
  }
}
