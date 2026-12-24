/**
 * What a person edits on the page itself (0108): the edges of the selection
 * drawn to another width, and its words typed where they stand.
 *
 * Which edges there are, whose width each moves, how the page is laid out
 * while one is drawn and what may be written are report-builder-core's; this
 * file turns a pointer into pixels and a field into a control. An edge is no
 * tab stop: the width's field in the properties is the keyboard's way to
 * it. The words are the properties' own fields, so what is typed here is
 * refused, translated and undone as it is there.
 */
import { useEffect, useRef } from 'react'
import type { KeyboardEvent, PointerEvent as ReactPointerEvent, ReactElement } from 'react'
import type { CanvasEdge, CanvasWriting, EditorAction, EditorOutcome, PropertyField, ReportEditor } from '@formancy/report-builder-core'
import type { FocusAfter } from './focus-after.js'
import { Typed } from './properties.js'

export interface EdgesProps {
  readonly editor: ReportEditor
  readonly edges: readonly CanvasEdge[]
}

/** Follows a pointer that took hold of an edge until it lets go, or Escape does. Mouse and pen draw; a touch scrolls. */
function useEdgeDrag(editor: ReportEditor): (event: ReactPointerEvent, edge: string) => void {
  const held = useRef<{ readonly edge: string; readonly x: number } | null>(null)
  useEffect(() => {
    const move = (event: PointerEvent): void => {
      if (held.current !== null) editor.dispatch({ type: 'resize', edge: held.current.edge, by: event.clientX - held.current.x })
    }
    const release = (type: 'endResize' | 'cancelResize') => (): void => {
      if (held.current === null) return
      held.current = null
      editor.dispatch({ type })
    }
    const end = release('endResize')
    const cancel = release('cancelResize')
    const key = (event: globalThis.KeyboardEvent): void => {
      if (event.key === 'Escape') cancel()
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', cancel)
    window.addEventListener('keydown', key, true)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', cancel)
      window.removeEventListener('keydown', key, true)
      cancel()
    }
  }, [editor])
  return (event, edge) => {
    if (event.button !== 0 || event.pointerType === 'touch') return
    // Not a selection of the page's text, and not a drag of the box under it.
    event.preventDefault()
    held.current = { edge, x: event.clientX }
    editor.dispatch({ type: 'resize', edge, by: 0 })
  }
}

export function Edges({ editor, edges }: EdgesProps): ReactElement {
  const take = useEdgeDrag(editor)
  return (
    <>
      {edges.map((edge) => (
        <div
          key={edge.key}
          role="separator"
          aria-orientation="vertical"
          aria-label={edge.label}
          title={edge.label}
          data-report-part="edge"
          data-drawn={edge.drawn === undefined ? undefined : 'true'}
          style={{ left: edge.px.x, top: edge.px.y, height: edge.px.height }}
          onPointerDown={(event) => take(event, edge.key)}
        >
          {edge.drawn === undefined ? null : <span data-report-part="edge-width">{edge.drawn}</span>}
        </div>
      ))}
    </>
  )
}

export interface WritingProps {
  readonly writing: CanvasWriting
  readonly ids: string
  readonly act: (action: EditorAction, then?: FocusAfter) => EditorOutcome
}

/** One word's control: named by whose word it is, invalid and described by why while what was typed is refused. */
function Word({
  field,
  label,
  insert,
  id,
  commit,
}: {
  readonly field: PropertyField
  readonly label: string
  readonly insert: string | undefined
  readonly id: string
  readonly commit: (value: string | boolean) => void
}): ReactElement {
  const error = `${id}-error`
  return (
    <>
      <Typed
        field={field}
        id={id}
        validity={{ 'aria-label': label, ...(field.error === undefined ? {} : { 'aria-invalid': true, 'aria-describedby': error }) }}
        commit={commit}
        {...(insert === undefined ? {} : { insert })}
      />
      {field.error === undefined ? null : (
        <p id={error} data-report-part="property-error">
          {field.error}
        </p>
      )}
    </>
  )
}

/**
 * The selection's words over its box. Enter in a single line, or Ctrl+Enter
 * (Cmd on a Mac) anywhere, writes and closes; Escape gives back what the
 * report holds and closes; leaving it for another control writes and
 * closes, the keyboard staying where it went. What is refused stays open.
 */
export function Writing({ writing, ids, act }: WritingProps): ReactElement {
  const refused = useRef(false)
  /** While Enter takes the keyboard off a field to write it, which closes nothing by itself. */
  const writingOut = useRef(false)
  const commit =
    (key: string) =>
    (value: string | boolean): void => {
      refused.current = !act({ type: 'setProperty', key, value }).ok
    }
  const onKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
    const field = event.target
    if (!(field instanceof HTMLElement)) return
    if (event.key === 'Escape') {
      event.preventDefault()
      act({ type: 'stopWriting' }, 'written')
    } else if (event.key === 'Enter' && (event.ctrlKey || event.metaKey || field.tagName === 'INPUT')) {
      event.preventDefault()
      refused.current = false
      // Leaving a field is what writes it.
      writingOut.current = true
      field.blur()
      writingOut.current = false
      if (refused.current) field.focus()
      else act({ type: 'stopWriting' }, 'written')
    }
  }
  return (
    <div
      role="group"
      aria-label={writing.label}
      data-report-part="writing"
      style={{ left: writing.px.x, top: writing.px.y, minWidth: writing.px.width, minHeight: writing.px.height }}
      onKeyDown={onKeyDown}
      onBlur={(event) => {
        const to = event.relatedTarget
        // To nothing -- the bare page pressed -- it is left too; another window taking the keyboard leaves it where it is.
        const left = to instanceof Node ? !event.currentTarget.contains(to) : event.target !== document.activeElement
        if (left && !writingOut.current) act({ type: 'stopWriting' })
      }}
    >
      {writing.parts.map((part, index) =>
        'field' in part ? (
          <Word key={part.field.key} field={part.field} label={part.label} insert={part.insert} id={`${ids}-word-${index}`} commit={commit(part.field.key)} />
        ) : (
          <span key={index} data-report-part="writing-text">
            {part.text}
          </span>
        ),
      )}
    </div>
  )
}
