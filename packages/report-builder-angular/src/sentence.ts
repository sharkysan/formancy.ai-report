/**
 * A sentence: a text's words and the values it prints among them, typed in
 * one field (0118), and the menu of the values that may be put in.
 *
 * No native control holds a value among words, so the field is an element
 * the browser edits, `contenteditable` with the role of a text box, each
 * value in it a chip the browser takes for one character: the caret goes
 * past it in one press and Backspace takes it whole. What it holds is a
 * string, a value one letter of it, and what a key, a paste or a value put
 * in makes of that string is report-builder-core's (`sentence-draft.ts`);
 * this file reads the string from the DOM after every input, draws it back
 * where the browser left anything else there -- never while an input
 * method composes -- and says where the caret is. It is written when the
 * keyboard leaves it and its menu, as every typed field is; Escape gives
 * back what the report holds.
 *
 * The React builder's `sentence.tsx` is the same half of the same
 * behaviour, and `BUILDER_SCENARIOS` holds both.
 */
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core'
import {
  copiedSentence,
  heldIn,
  madeAgain,
  menuStep,
  pastValue,
  pastedSentence,
  putInto,
  selectedIn,
  sentenceDraft,
  sentencePieces,
  takenBack,
  typedInto,
} from '@formancy/report-builder-core'
import type { FieldSelection, PropertyField, SentenceCopy, SentenceDraft, SentenceParts, SentencePiece, SentenceRange } from '@formancy/report-builder-core'
import { ReportEditorRoot } from './root'

const SET = { subscript: 'sub', superscript: 'sup' } as const

function nodeOf(piece: SentencePiece): Node {
  let node: Node
  if ('text' in piece) node = document.createTextNode(piece.text)
  else {
    const chip = document.createElement('span')
    chip.setAttribute('contenteditable', 'false')
    chip.setAttribute('data-report-part', 'sentence-value')
    chip.setAttribute('data-letter', piece.letter)
    chip.textContent = piece.label
    node = chip
  }
  if (piece.baseline === undefined) return node
  const set = document.createElement(SET[piece.baseline])
  set.append(node)
  return set
}

/** `text` drawn in `box`, unless it stands there so: whether anything was. */
function draw(box: HTMLElement, text: string, parts: SentenceParts): boolean {
  const next = document.createElement('div')
  next.append(...sentencePieces(text, parts).map(nodeOf))
  // A browser gives a line with nothing on it no room unless a break follows.
  if (text.endsWith('\n')) next.append(document.createElement('br'))
  if (next.innerHTML === box.innerHTML) return false
  box.replaceChildren(...next.childNodes)
  return true
}

const letterOf = (node: Node): string | undefined => (node instanceof HTMLElement ? node.dataset['letter'] : undefined)

/** The string `node` holds, whatever the browser made of it: a chip is its letter, a break or a block a line, but for the last break, which only gives a line room. */
function textIn(node: Node): string {
  let text = ''
  for (const child of node.childNodes) {
    if (child instanceof Text) text += child.data
    else if (child.nodeName === 'BR') text += child.nextSibling === null ? '' : '\n'
    else if (letterOf(child) !== undefined) text += String(letterOf(child))
    else text += (/^(?:DIV|P)$/.test(child.nodeName) && text !== '' && !text.endsWith('\n') ? '\n' : '') + textIn(child)
  }
  return text
}

const indexOf = (node: Node): number => [...(node.parentNode as Node).childNodes].indexOf(node as ChildNode)

/** The chip a selection's end stands in, where a browser put it in one. */
const chipAt = (node: Node): HTMLElement | null => (node instanceof HTMLElement ? node : node.parentElement)?.closest<HTMLElement>('[data-letter]') ?? null

/** How far into `box`'s string a selection's end at `offset` in `node` stands, a value one unit. */
function offsetIn(box: HTMLElement, node: Node, offset: number): number {
  const before = document.createRange()
  before.selectNodeContents(box)
  const chip = chipAt(node)
  if (chip === null) before.setEnd(node, offset)
  else before.setEnd(chip.parentNode as Node, indexOf(chip) + (offset === 0 ? 0 : 1))
  return textIn(before.cloneContents()).length
}

/** What is selected in `box`, from where to where a person selected it, or null while the selection is elsewhere. */
function endsIn(box: HTMLElement): { readonly anchor: number; readonly focus: number } | null {
  const { anchorNode, anchorOffset, focusNode, focusOffset } = document.getSelection() ?? { anchorNode: null, anchorOffset: 0, focusNode: null, focusOffset: 0 }
  if (anchorNode === null || focusNode === null || !box.contains(anchorNode) || !box.contains(focusNode)) return null
  return { anchor: offsetIn(box, anchorNode, anchorOffset), focus: offsetIn(box, focusNode, focusOffset) }
}

/** What is selected in `box`, in its order, or null while the selection is elsewhere. */
function selectionIn(box: HTMLElement): SentenceRange | null {
  const ends = endsIn(box)
  return ends === null ? null : { start: Math.min(ends.anchor, ends.focus), end: Math.max(ends.anchor, ends.focus) }
}

/** The texts and the chips in `node`, in their order: what an offset counts. */
function leaves(node: Node, found: Node[] = []): Node[] {
  for (const child of node.childNodes) {
    if (child instanceof Text || letterOf(child) !== undefined) found.push(child)
    else leaves(child, found)
  }
  return found
}

/** Selects from `start` to `end` in `box`, which has the keyboard; the other way round, from its end. */
function select(box: HTMLElement, { start, end }: SentenceRange): void {
  const at = (offset: number): readonly [Node, number] => {
    let left = offset
    for (const leaf of leaves(box)) {
      if (leaf instanceof Text) {
        if (left <= leaf.data.length) return [leaf, left]
        left -= leaf.data.length
      } else if (left === 0) return [leaf.parentNode as Node, indexOf(leaf)]
      else left -= 1
    }
    return [box, box.childNodes.length - (box.lastChild?.nodeName === 'BR' ? 1 : 0)]
  }
  document.getSelection()?.setBaseAndExtent(...at(start), ...at(end))
}

/** What was last copied out of a sentence in this page, for a paste to know the values in it again. */
let copied: SentenceCopy | null = null

/** What each sentence drawn has selected, and the text it is of. */
const selections = new WeakMap<Element, () => FieldSelection>()

/** What the sentence in `group` has selected, for the group's button to act on (0061); undefined where the group has none. */
export function sentenceSelection(group: Element | null): FieldSelection | undefined {
  const box = group?.querySelector('[data-report-part="sentence-text"]')
  return box === null || box === undefined ? undefined : selections.get(box)?.()
}

@Component({
  selector: 'div[reportSentence]',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'data-report-part': 'sentence',
    '(focusout)': 'left($event)',
  },
  template: `
    <div
      #box
      role="textbox"
      data-report-part="sentence-text"
      contenteditable="true"
      tabindex="0"
      aria-multiline="true"
      [id]="controlId()"
      [attr.aria-label]="label()"
      [attr.aria-required]="field().required"
      [attr.aria-invalid]="field().error === undefined ? null : 'true'"
      [attr.aria-describedby]="describedBy()"
      (input)="typedIn()"
      (compositionstart)="composing = true"
      (compositionend)="composing = false; typedIn()"
      (keydown)="keydown($event)"
      (copy)="copy()"
      (cut)="copy()"
      (paste)="paste($event)"
      (dragstart)="$event.preventDefault()"
      (drop)="$event.preventDefault()"
      (focus)="reached()"
      (blur)="now()"
    ></div>
    @if (parts().insert; as insert) {
      <!-- Pressed, it leaves the keyboard in the words until the menu takes it: Safari gives a pressed button none, and the words would be written. -->
      <button
        type="button"
        data-report-part="sentence-insert"
        aria-haspopup="menu"
        [attr.aria-label]="menuName()"
        [attr.aria-expanded]="open()"
        [attr.aria-controls]="open() ? menuId() : null"
        (mousedown)="$event.preventDefault()"
        (click)="open.set(!open())"
        (keydown.arrowdown)="$event.preventDefault(); open.set(true)"
      >{{ insert.text }}</button>
      @if (open()) {
        <div role="menu" data-report-part="sentence-menu" [id]="menuId()" [attr.aria-label]="menuName()" (mousedown)="$event.preventDefault()" (keydown)="menuKey($event)">
          @for (value of insert.offered; track value.letter) {
            <button type="button" role="menuitem" tabindex="-1" data-report-part="sentence-item" (click)="put(value.letter)">{{ value.label }}</button>
          }
        </div>
      }
    }
  `,
})
export class ReportSentence {
  private readonly root = inject(ReportEditorRoot)
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)
  readonly field = input.required<PropertyField>({ alias: 'reportSentence' })
  readonly controlId = input.required<string>()
  /** Its name; and its menu's, where it is not the field's own: on the page (0108). */
  readonly label = input.required<string>()
  readonly insert = input<string>()
  readonly describedBy = input<string | null>(null)
  /** What was typed, once the keyboard leaves the field and its menu. */
  readonly written = output<string>()
  private readonly box = viewChild.required<ElementRef<HTMLElement>>('box')
  protected readonly parts = computed(() => this.field().sentence as SentenceParts)
  protected readonly menuName = computed(() => this.insert() ?? this.parts().insert?.label)
  protected readonly menuId = computed(() => `${this.controlId()}-values`)
  protected readonly open = signal(false)
  /** Whether an input method composes, whose text is the browser's until it is done. */
  protected composing = false
  private typed: SentenceDraft = sentenceDraft('')
  /** What the report held when it was last drawn. */
  private was = ''

  constructor() {
    afterRenderEffect(() => {
      const held = String(this.field().value)
      const next = heldIn(this.typed, this.was, held)
      this.was = held
      this.show(next)
    })
    afterRenderEffect(() => {
      if (this.open()) this.host.nativeElement.querySelector<HTMLElement>('[role="menuitem"]')?.focus()
    })
    const destroyed = inject(DestroyRef)
    afterNextRender(() => {
      const box = this.box().nativeElement
      // Asked by a button as it is pressed, which left the field and so wrote it, before Angular has drawn that: by what the report holds now.
      selections.set(box, () => {
        const now = this.root.state().properties.fields.find((candidate) => candidate.key === this.field().key)
        const { start, end, text } = heldIn(this.typed, this.was, String(now?.value ?? this.was))
        return { start, end, text }
      })
      // A caret moved is known before anything else takes the keyboard, which in Safari takes the selection with it.
      const moved = (): void => {
        const ends = box === document.activeElement ? endsIn(box) : null
        if (ends === null) return
        this.now()
        // Firefox's Home goes into a value a text starts with, where nothing typed lands.
        const { anchorNode, focusNode } = document.getSelection() as Selection
        if ([anchorNode, focusNode].some((node) => node !== null && chipAt(node) !== null)) select(box, { start: ends.anchor, end: ends.focus })
      }
      document.addEventListener('selectionchange', moved)
      destroyed.onDestroy(() => document.removeEventListener('selectionchange', moved))
    })
  }

  /** Draws what is typed, the caret where it belongs while the keyboard is here. */
  private show(next: SentenceDraft): void {
    this.typed = next
    const box = this.box().nativeElement
    if (!this.composing && draw(box, next.text, this.parts()) && box === document.activeElement) select(box, next)
  }

  /** What is typed, with what is selected in it now. */
  protected now(): SentenceDraft {
    this.typed = selectedIn(this.typed, selectionIn(this.box().nativeElement) ?? this.typed)
    return this.typed
  }

  /** Draws `next`, the keyboard in the field. */
  private write(next: SentenceDraft): void {
    const box = this.box().nativeElement
    box.focus()
    this.show(next)
    select(box, next)
  }

  protected typedIn(): void {
    const box = this.box().nativeElement
    const text = textIn(box)
    this.show(typedInto(this.typed, text, selectionIn(box)?.end ?? text.length))
  }

  /** An arrow, Backspace or Delete beside a value: past it, or with it, in one press. Whether it was. */
  private besideValue({ key, shiftKey }: KeyboardEvent): boolean {
    const box = this.box().nativeElement
    const ends = endsIn(box)
    if (ends === null || (ends.anchor !== ends.focus && (!shiftKey || !key.startsWith('Arrow')))) return false
    const to = pastValue(this.typed.text, ends.focus, key, this.parts())
    if (to === undefined) return false
    if (key.startsWith('Arrow')) select(box, { start: shiftKey ? ends.anchor : to, end: to })
    else this.show(putInto(selectedIn(this.typed, { start: Math.min(ends.focus, to), end: Math.max(ends.focus, to) }), ''))
    return true
  }

  protected keydown(event: KeyboardEvent): void {
    if (event.isComposing || event.altKey) return
    const command = event.ctrlKey || event.metaKey
    if (!command && this.besideValue(event)) return event.preventDefault()
    const key = event.key.toLowerCase()
    if (key === 'escape') this.show(sentenceDraft(this.was))
    else if (key === 'enter' && !command) {
      event.preventDefault()
      this.show(putInto(this.now(), '\n'))
    } else if (command && (key === 'z' || key === 'y')) {
      event.preventDefault()
      this.write(key === 'y' || event.shiftKey ? madeAgain(this.now()) : takenBack(this.now()))
    }
  }

  protected copy(): void {
    const { text, start, end } = this.now()
    if (start !== end) copied = copiedSentence(text.slice(start, end), document.getSelection()?.toString() ?? '', this.parts())
  }

  protected paste(event: ClipboardEvent): void {
    event.preventDefault()
    this.show(putInto(this.now(), pastedSentence(event.clipboardData?.getData('text/plain') ?? '', copied, this.parts())))
  }

  /** Reached from the keyboard, the caret is where it was last; a pointer puts it where it pressed. */
  protected reached(): void {
    const box = this.box().nativeElement
    if (!box.matches(':active')) select(box, this.typed)
  }

  protected left(event: FocusEvent): void {
    if (event.relatedTarget instanceof Node && this.host.nativeElement.contains(event.relatedTarget)) return
    this.open.set(false)
    if (this.typed.text !== this.was) this.written.emit(this.typed.text)
  }

  protected put(letter: string): void {
    this.write(putInto(this.typed, letter))
    this.open.set(false)
  }

  protected menuKey(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (event.key === 'Escape') {
      // The menu's alone: on the page, Escape in the words closes them too.
      event.preventDefault()
      event.stopPropagation()
      this.write(this.typed)
      this.open.set(false)
      return
    }
    const items = [...this.host.nativeElement.querySelectorAll<HTMLElement>('[role="menuitem"]')]
    const to = menuStep(event.key, items.indexOf(event.target as HTMLElement), items.length)
    if (to === undefined) return
    event.preventDefault()
    items[to]?.focus()
  }
}
