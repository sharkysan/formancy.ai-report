/**
 * A text's words written on the paper, where they print (0123): the
 * builder's own sentence (0118), set in the face, the size, the colour and
 * the lines of the print, each value as what it prints for the customer
 * whose page it is.
 *
 * It lies over the page's drawing and covers the words it stands for, on
 * the ground they are printed on, so that what is typed is never read
 * through what was. It is written as any sentence is, when the keyboard
 * leaves it, in one undo step; Ctrl+Enter (Cmd on a Mac) writes it and
 * gives the keyboard back to the paper, and Escape leaves what the report
 * holds. Written, it stays until the page is drawn anew, so that the old
 * words never show again.
 */
import { useEffect, useLayoutEffect, useRef } from 'react'
import type { CSSProperties, KeyboardEvent, ReactElement } from 'react'
import type { SentenceSetting } from '@formancy/report-builder-core'
import { Sentence } from '@formancy/report-builder-react'
import type { DrawnText } from '@formancy/report-render-pdf/browser'
import type { Look, SentenceField } from './writable.js'

export interface PaperWritingProps {
  readonly text: DrawnText
  readonly scale: number
  readonly look: Look
  readonly setting: SentenceSetting
  readonly field: SentenceField
  /** What a screen reader calls the words, and the menu of values beside them. */
  readonly names: { readonly words: string; readonly insert: string }
  /** The colour the words are printed on. */
  readonly ground: string
  /** Where on the page the pointer opened them, in points: the caret goes there. */
  readonly at: { readonly x: number; readonly y: number } | null
  /** Whether all of them are chosen as they open, to be typed over. */
  readonly all: boolean
  /** Whether Escape keeps what was typed, as every other way out does; else it leaves what the report holds. */
  readonly keeps: boolean
  /** Where the button that puts a value among them stands. */
  readonly insertAt: 'under' | 'over' | 'none'
  /** Whether they are written, and only wait for the page to be drawn anew. */
  readonly written: boolean
  readonly commit: (value: string) => boolean
  /** The words are left: `kept` where Escape or Ctrl+Enter gives the keyboard back. */
  readonly leave: (kept: boolean) => void
}

/** Puts the caret at a point of the window, where the browser says which character stands there. */
function caretAt({ x, y }: { readonly x: number; readonly y: number }): void {
  const at = (
    document as Document & { caretPositionFromPoint?(x: number, y: number): { readonly offsetNode: Node; readonly offset: number } | null }
  ).caretPositionFromPoint?.(x, y)
  const range = at === undefined ? document.caretRangeFromPoint?.(x, y) : undefined
  if (at != null) document.getSelection()?.collapse(at.offsetNode, at.offset)
  else if (range != null) document.getSelection()?.collapse(range.startContainer, range.startOffset)
}

export function PaperWriting({
  text,
  scale,
  look,
  setting,
  field,
  names,
  ground,
  at,
  all,
  keeps,
  insertAt,
  written,
  commit,
  leave,
}: PaperWritingProps): ReactElement {
  const over = useRef<HTMLDivElement>(null)
  const refused = useRef(false)
  const writingOut = useRef(false)
  const opened = useRef(at)
  const [first] = text.lines
  const words = (): HTMLElement | null => over.current?.querySelector<HTMLElement>('[role="textbox"]') ?? null

  useLayoutEffect(() => {
    words()?.focus()
    const own = words()
    if (all && own !== null) document.getSelection()?.selectAllChildren(own)
    // Where it stands now: the keyboard coming to it scrolled it into sight, and it may have been drawn larger.
    const box = over.current?.getBoundingClientRect()
    const point = opened.current
    if (point === null || box === undefined || first === undefined) return
    caretAt({ x: box.left + (point.x - text.left) * scale, y: box.top + (point.y - first.top) * scale })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, as it opens: the caret is the person's after
  }, [])
  // Written, it is a picture of the words until the page has them.
  useEffect(() => {
    if (over.current !== null) over.current.inert = written
  }, [written])

  /** Writes the words out, and gives the keyboard back once they are taken. */
  function writeOut(event: KeyboardEvent<HTMLElement>): void {
    event.preventDefault()
    refused.current = false
    writingOut.current = true
    words()?.blur()
    writingOut.current = false
    if (refused.current) words()?.focus()
    else leave(true)
  }
  function onKeyDown(event: KeyboardEvent<HTMLElement>): void {
    if (event.key === 'Escape') {
      event.preventDefault()
      leave(true)
    } else if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) writeOut(event)
  }
  // Before the words' own field hears of it, which gives back what the report holds: beside the parts, Undo does that, and it is said.
  function onKeyDownCapture(event: KeyboardEvent<HTMLElement>): void {
    if (!keeps || event.key !== 'Escape' || event.target !== words()) return
    event.stopPropagation()
    writeOut(event)
  }
  const style = {
    left: `${text.left * scale}px`,
    top: `${(first?.top ?? 0) * scale}px`,
    width: `${text.width * scale}px`,
    '--print-family': `"${look.family}"`,
    '--print-size': `${look.size}px`,
    '--print-line': `${look.line}px`,
    '--print-drop': `${look.drop}px`,
    '--print-ground': ground,
    // The builder's own field, in the print's ink on nothing of its own.
    '--wb-ink': look.color,
    '--wb-surface': 'transparent',
  } as CSSProperties
  const error = `paper-writing-error`
  return (
    <div
      ref={over}
      className="paper-writing"
      data-written={written}
      data-insert={insertAt}
      style={style}
      onKeyDown={onKeyDown}
      onKeyDownCapture={onKeyDownCapture}
      // Its own clicks are no click on the page.
      onClick={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      onBlur={(event) => {
        const to = event.relatedTarget
        const left = to instanceof Node ? !event.currentTarget.contains(to) : event.target !== document.activeElement
        if (left && !writingOut.current && !refused.current) leave(false)
      }}
    >
      <Sentence
        field={field}
        id="paper-writing"
        validity={{ 'aria-label': names.words, ...(field.error === undefined ? {} : { 'aria-invalid': true, 'aria-describedby': error }) }}
        insert={names.insert}
        setting={setting}
        commit={(value) => {
          refused.current = !commit(value)
        }}
      />
      {field.error === undefined ? null : (
        <p id={error} role="alert" className="problem-box">
          {field.error}
        </p>
      )}
    </div>
  )
}
