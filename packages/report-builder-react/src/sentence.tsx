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
 * The Angular builder's `sentence.ts` is the same half of the same
 * behaviour, and `BUILDER_SCENARIOS` holds both. What it has besides is a
 * `setting` (0123): given one, the words stand in the lines and at the
 * places they print, a value as what it prints, for a page a person writes
 * on. No builder gives one: a host does, over the paper it draws.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { AriaAttributes, ClipboardEvent, FocusEvent, FormEvent, KeyboardEvent, ReactElement } from 'react'
import {
  copiedSentence,
  heldIn,
  madeAgain,
  menuStep,
  pastBreak,
  pastValue,
  pastedSentence,
  putInto,
  selectedIn,
  sentenceDraft,
  sentenceLines,
  sentencePieces,
  takenBack,
  typedInto,
} from '@formancy/report-builder-core'
import type {
  FieldSelection,
  PropertyField,
  SentenceCopy,
  SentenceDraft,
  SentenceParts,
  SentencePiece,
  SentenceRange,
  SentenceSetting,
  SetLine,
  SetPiece,
} from '@formancy/report-builder-core'

const SET = { subscript: 'sub', superscript: 'sup' } as const

/** `node` as it stands against the line. */
function against(node: Node, baseline: SentencePiece['baseline']): Node {
  if (baseline === undefined) return node
  const set = document.createElement(SET[baseline])
  set.append(node)
  return set
}

function element(part: string, text = ''): HTMLElement {
  const made = document.createElement('span')
  made.setAttribute('data-report-part', part)
  made.textContent = text
  return made
}

/** A value drawn as `text`, whole to the browser: the letter it is, or none where it only goes on from a line before. */
function chipOf(letter: string | undefined, text: string): HTMLElement {
  const chip = element('sentence-value', text)
  chip.setAttribute('contenteditable', 'false')
  if (letter !== undefined) chip.setAttribute('data-letter', letter)
  return chip
}

const nodeOf = (piece: SentencePiece): Node =>
  against('text' in piece ? document.createTextNode(piece.text) : chipOf(piece.letter, piece.label), piece.baseline)

/** A piece as wide as it prints: `spaced` gives it what the browser's own width of it lacks. */
function placedOf(piece: SetPiece): Node {
  if ('break' in piece) return document.createTextNode('\n')
  const word = 'letter' in piece ? chipOf(piece.goesOn ? undefined : piece.letter, piece.text) : element('sentence-word', piece.text)
  word.dataset['width'] = String(piece.width)
  return against(word, piece.baseline)
}

function lineOf({ x, height, pieces }: SetLine): HTMLElement {
  const line = element('sentence-line')
  line.style.display = 'block'
  line.style.height = `${height}px`
  // No padding, of which WebKit drops what is less than a pixel.
  line.style.marginLeft = `${x}px`
  line.append(...pieces.map(placedOf))
  // A browser gives a line with nothing on it no room unless a break follows.
  if (pieces.length === 0) line.append(document.createElement('br'))
  return line
}

/** What was last drawn in lines in each sentence, and how it stood then: what is there still is not drawn again. */
const setAs = new WeakMap<HTMLElement, { readonly lines: string; readonly html: string }>()

/** `lines` drawn in `box`, each word where it prints, unless they stand there so: whether anything was. */
function drawLines(box: HTMLElement, lines: readonly SetLine[]): boolean {
  const next = JSON.stringify(lines)
  const last = setAs.get(box)
  if (last?.lines === next && last.html === box.innerHTML) return false
  box.replaceChildren(...lines.map(lineOf))
  // The browser kerns across a space and rounds a width as the print does not: each word is given what it lacks, so that the next starts where it prints.
  const words = [...box.querySelectorAll<HTMLElement>('[data-width]')]
  const lacks = words.map((word) => Number(word.dataset['width']) - word.getBoundingClientRect().width)
  for (const [index, word] of words.entries()) word.style.marginRight = `${lacks[index]}px`
  setAs.set(box, { lines: next, html: box.innerHTML })
  return true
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

/** Whether `node` is a value's chip: one that goes on from the line before is of no letter, and nothing of the text. */
const isChip = (node: Node): boolean => node instanceof HTMLElement && node.dataset['reportPart'] === 'sentence-value'

/** The string `node` holds, whatever the browser made of it: a chip is its letter, a break or a block a line, but for the last break, which only gives a line room. */
function textIn(node: Node): string {
  let text = ''
  for (const child of node.childNodes) {
    if (child instanceof Text) text += child.data
    else if (child.nodeName === 'BR') text += child.nextSibling === null ? '' : '\n'
    else if (isChip(child)) text += letterOf(child) ?? ''
    else text += (/^(?:DIV|P)$/.test(child.nodeName) && text !== '' && !text.endsWith('\n') ? '\n' : '') + textIn(child)
  }
  return text
}

const indexOf = (node: Node): number => [...(node.parentNode as Node).childNodes].indexOf(node as ChildNode)

/** The chip a selection's end stands in, where a browser put it in one. */
const chipAt = (node: Node): HTMLElement | null =>
  (node instanceof HTMLElement ? node : node.parentElement)?.closest<HTMLElement>('[data-report-part="sentence-value"]') ?? null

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
    else if (!isChip(child)) leaves(child, found)
  }
  return found
}

/** Selects from `start` to `end` in `box`, which has the keyboard; the other way round, from its end. */
function select(box: HTMLElement, { start, end }: SentenceRange): void {
  const lastLine = box.lastElementChild
  // Where the words stand in lines, the end of one is the start of the next in the text, and what is typed there goes to the next.
  const inLines = lastLine instanceof HTMLElement && lastLine.dataset['reportPart'] === 'sentence-line'
  const at = (offset: number): readonly [Node, number] => {
    let left = offset
    const all = leaves(box)
    for (const [index, leaf] of all.entries()) {
      if (leaf instanceof Text) {
        if (left < leaf.data.length || (left === leaf.data.length && (!inLines || (index === all.length - 1 && !leaf.data.endsWith('\n'))))) return [leaf, left]
        left -= leaf.data.length
      } else if (left === 0) return [leaf.parentNode as Node, indexOf(leaf)]
      else left -= 1
    }
    const end = inLines ? lastLine : box
    return [end, end.childNodes.length - (end.lastChild?.nodeName === 'BR' ? 1 : 0)]
  }
  document.getSelection()?.setBaseAndExtent(...at(start), ...at(end))
}

/** How long typing rests before a live field takes it, in milliseconds. Chosen, not measured: longer than a person looks for a key, shorter than they wonder. */
export const TYPING_PAUSE = 600

/** What was last copied out of a sentence in this page, for a paste to know the values in it again. */
let copied: SentenceCopy | null = null

/** What each sentence drawn has selected, and the text it is of. */
const selections = new WeakMap<Element, () => FieldSelection>()

/** What the sentence in `group` has selected, for the group's button to act on (0061); undefined where the group has none. */
export function sentenceSelection(group: Element | null): FieldSelection | undefined {
  const box = group?.querySelector('[data-report-part="sentence-text"]')
  return box === null || box === undefined ? undefined : selections.get(box)?.()
}

export interface SentenceProps {
  readonly field: PropertyField & { readonly sentence: SentenceParts }
  readonly id: string
  /** Its name, and why it is invalid. */
  readonly validity: Pick<AriaAttributes, 'aria-label' | 'aria-invalid' | 'aria-describedby'>
  /** The menu's name, where it is not the field's own: on the page (0108). */
  readonly insert?: string
  /** The lines and the places its words print at, where it is drawn over the print (0123). */
  readonly setting?: SentenceSetting
  readonly commit: (value: string) => void
  /** Whether what is typed is taken after a pause too, and not on leaving alone (0133). */
  readonly live?: boolean
}

export function Sentence({ field, id, validity, insert, setting, commit, live = false }: SentenceProps): ReactElement {
  const { sentence: parts } = field
  const held = String(field.value)
  const menu = useId()
  const box = useRef<HTMLDivElement>(null)
  const items = useRef<HTMLDivElement>(null)
  const typed = useRef<SentenceDraft>(sentenceDraft(held))
  /** What the report held when it was last drawn. */
  const was = useRef(held)
  /** Whether an input method composes, whose text is the browser's until it is done. */
  const composing = useRef(false)
  /** The lines it stands in, where it is set in any. */
  const set = useRef<readonly SetLine[]>([])
  const [open, setOpen] = useState(false)

  /** Draws `text`, in the lines it prints in where it is set in them: whether anything was drawn. */
  function drawn(element: HTMLElement, text: string): boolean {
    if (setting === undefined) return draw(element, text, parts)
    set.current = sentenceLines(text, parts, setting)
    return drawLines(element, set.current)
  }
  /** Draws what is typed, the caret where it belongs while the keyboard is here. */
  function show(next: SentenceDraft): void {
    typed.current = next
    const element = box.current
    if (element !== null && !composing.current && drawn(element, next.text) && element === document.activeElement) select(element, next)
  }
  /** What is typed, with what is selected in it now. */
  function now(): SentenceDraft {
    typed.current = selectedIn(typed.current, (box.current === null ? null : selectionIn(box.current)) ?? typed.current)
    return typed.current
  }
  const paused = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  /** Takes what is typed once a pause follows it; nothing while it is empty, which is how a text is begun anew, or while a letter is composed. */
  function takeSoon(): void {
    if (!live) return
    clearTimeout(paused.current)
    paused.current = setTimeout(() => {
      const { text } = typed.current
      if (!composing.current && text.trim() !== '' && text !== was.current) commit(text)
    }, TYPING_PAUSE)
  }
  useEffect(() => () => clearTimeout(paused.current), [])
  /** Draws `next`, the keyboard in the field. */
  function write(next: SentenceDraft): void {
    box.current?.focus()
    show(next)
    if (box.current !== null) select(box.current, next)
  }

  useLayoutEffect(() => {
    const next = heldIn(typed.current, was.current, held)
    was.current = held
    show(next)
  })
  useLayoutEffect(() => {
    if (open) items.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus()
  }, [open])
  useLayoutEffect(() => {
    const element = box.current
    if (element === null) return undefined
    selections.set(element, () => ({ start: typed.current.start, end: typed.current.end, text: typed.current.text }))
    // A caret moved is known before anything else takes the keyboard, which in Safari takes the selection with it.
    const moved = (): void => {
      const ends = element === document.activeElement ? endsIn(element) : null
      if (ends === null) return
      now()
      // Firefox's Home goes into a value a text starts with, where nothing typed lands.
      const { anchorNode, focusNode } = document.getSelection() as Selection
      if ([anchorNode, focusNode].some((node) => node !== null && chipAt(node) !== null)) select(element, { start: ends.anchor, end: ends.focus })
    }
    document.addEventListener('selectionchange', moved)
    return () => document.removeEventListener('selectionchange', moved)
  }, [])

  function onInput(event: FormEvent<HTMLElement>): void {
    const text = textIn(event.currentTarget)
    show(typedInto(typed.current, text, selectionIn(event.currentTarget)?.end ?? text.length))
    takeSoon()
  }
  /** An arrow, Backspace or Delete beside a value, or where one line ends and the next begins: past it, or with it, in one press. Whether it was. */
  function stepped(element: HTMLElement, { key, shiftKey }: KeyboardEvent): boolean {
    const ends = endsIn(element)
    if (ends === null || (ends.anchor !== ends.focus && (!shiftKey || !key.startsWith('Arrow')))) return false
    const to = pastValue(typed.current.text, ends.focus, key, parts) ?? pastBreak(typed.current.text, ends.focus, key, set.current)
    if (to === undefined) return false
    if (key.startsWith('Arrow')) select(element, { start: shiftKey ? ends.anchor : to, end: to })
    else {
      show(putInto(selectedIn(typed.current, { start: Math.min(ends.focus, to), end: Math.max(ends.focus, to) }), ''))
      takeSoon()
    }
    return true
  }
  function onKeyDown(event: KeyboardEvent<HTMLElement>): void {
    if (event.nativeEvent.isComposing || event.altKey) return
    const command = event.ctrlKey || event.metaKey
    if (!command && stepped(event.currentTarget, event)) return event.preventDefault()
    const key = event.key.toLowerCase()
    if (key === 'escape') show(sentenceDraft(held))
    else if (key === 'enter' && !command) {
      event.preventDefault()
      show(putInto(now(), '\n'))
      takeSoon()
    } else if (command && (key === 'z' || key === 'y')) {
      event.preventDefault()
      write(key === 'y' || event.shiftKey ? madeAgain(now()) : takenBack(now()))
    }
  }
  function onCopy(): void {
    const { text, start, end } = now()
    if (start !== end) copied = copiedSentence(text.slice(start, end), document.getSelection()?.toString() ?? '', parts)
  }
  function onPaste(event: ClipboardEvent<HTMLElement>): void {
    event.preventDefault()
    show(putInto(now(), pastedSentence(event.clipboardData.getData('text/plain'), copied, parts)))
    takeSoon()
  }
  function onBlur(event: FocusEvent<HTMLElement>): void {
    if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return
    setOpen(false)
    if (typed.current.text !== held) commit(typed.current.text)
  }
  function onMenuKey(event: KeyboardEvent<HTMLElement>): void {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (event.key === 'Escape') {
      // The menu's alone: on the page, Escape in the words closes them too.
      event.preventDefault()
      event.stopPropagation()
      write(typed.current)
      setOpen(false)
      return
    }
    const all = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]')]
    const to = menuStep(event.key, all.indexOf(event.target as HTMLElement), all.length)
    if (to === undefined) return
    event.preventDefault()
    all[to]?.focus()
  }

  const name = insert ?? parts.insert?.label
  return (
    <div data-report-part="sentence" onBlur={onBlur}>
      <div
        ref={box}
        id={id}
        role="textbox"
        data-report-part="sentence-text"
        aria-multiline="true"
        aria-required={field.required}
        {...validity}
        contentEditable
        suppressContentEditableWarning
        tabIndex={0}
        onInput={onInput}
        onCompositionStart={() => (composing.current = true)}
        onCompositionEnd={(event) => {
          composing.current = false
          onInput(event)
        }}
        onKeyDown={onKeyDown}
        onCopy={onCopy}
        onCut={onCopy}
        onPaste={onPaste}
        // A chip dragged is a chip no more: the browser drops its words.
        onDragStart={(event) => event.preventDefault()}
        onDrop={(event) => event.preventDefault()}
        onBlur={() => void now()}
        onFocus={(event) => {
          // Reached from the keyboard, the caret is where it was last; a pointer puts it where it pressed.
          if (!event.currentTarget.matches(':active')) select(event.currentTarget, typed.current)
        }}
      />
      {parts.insert === null ? null : (
        <button
          type="button"
          data-report-part="sentence-insert"
          aria-label={name}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menu : undefined}
          // Pressed, it leaves the keyboard in the words until the menu takes it: Safari gives a pressed button none, and the words would be written.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setOpen(!open)}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowDown' || event.altKey) return
            event.preventDefault()
            setOpen(true)
          }}
        >
          {parts.insert.text}
        </button>
      )}
      {parts.insert === null || !open ? null : (
        <div
          ref={items}
          id={menu}
          role="menu"
          aria-label={name}
          data-report-part="sentence-menu"
          onMouseDown={(event) => event.preventDefault()}
          onKeyDown={onMenuKey}
        >
          {parts.insert.offered.map(({ letter, label }) => (
            <button
              key={letter}
              type="button"
              role="menuitem"
              tabIndex={-1}
              data-report-part="sentence-item"
              onClick={() => {
                write(putInto(typed.current, letter))
                setOpen(false)
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
