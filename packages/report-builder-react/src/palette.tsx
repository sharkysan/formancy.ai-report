/**
 * Insert: a button in the outline pane's header, and the menu it opens
 * (0109), a group per reason a person inserts something and an item per
 * kind of component the format has.
 *
 * Activating an item -- a click, Enter or Space -- opens the place dialog
 * for that kind, the keyboard path every drag has. Pressing one and moving
 * is the pointer path to the same places; while it lasts the menu stays, for
 * it holds what is dragged, and lets the pointer through to the rows under
 * it. An item the report cannot hold yet (an image with nothing to draw)
 * stays in the menu, `aria-disabled` and described by what to declare
 * first, so it is found rather than missed. Where the host keeps images,
 * Add image… stands after the first group's items (0033).
 *
 * The menu takes the keyboard as it opens and is one stop: the arrows walk
 * it, Home and End reach its ends, Escape closes it onto the button, and
 * leaving it closes it. Which items there are, in which groups, whether it is open and
 * where a key goes are report-builder-core's.
 */
import { useLayoutEffect, useRef } from 'react'
import type { FocusEvent, KeyboardEvent, ReactElement } from 'react'
import { menuStep } from '@formancy/report-builder-core'
import type { EditorAction, EditorOutcome, EditorState, EditorText, PaletteEntry } from '@formancy/report-builder-core'
import type { ComponentKind } from '@formancy/report-spec'
import type { FocusAfter } from './focus-after.js'
import { Icon } from './icon.js'
import { AddImage, ImageInput } from './image-chooser.js'
import type { PointerDrag } from './pointer-drag.js'

export interface PaletteProps {
  readonly state: EditorState
  readonly t: EditorText
  /** Prefix for the element ids this pane mints, unique to its builder. */
  readonly ids: string
  readonly drag: PointerDrag
  readonly act: (action: EditorAction, then?: FocusAfter) => EditorOutcome
  /** Opens the place dialog for a new component of `kind`, focus to return to `from`. */
  readonly place: (kind: ComponentKind, from: HTMLElement) => void
  /** Hands the editor an image file a person chose. */
  readonly add: (file: File) => void
}

function Item({ entry, ids, drag, place }: { readonly entry: PaletteEntry } & Pick<PaletteProps, 'ids' | 'drag' | 'place'>): ReactElement {
  const why = `${ids}-unavailable-${entry.kind}`
  return (
    <button
      type="button"
      role="menuitem"
      tabIndex={-1}
      data-report-part="palette-item"
      data-kind={entry.kind}
      aria-disabled={entry.component === null ? true : undefined}
      aria-describedby={entry.unavailable === undefined ? undefined : why}
      onPointerDown={(event) => drag.press(event, { kind: entry.kind })}
      onClick={(event) => {
        if (!drag.swallowClick()) place(entry.kind, event.currentTarget)
      }}
    >
      <Icon path={entry.icon} />
      {entry.label}
      {entry.unavailable === undefined ? null : (
        <span id={why} hidden>
          {entry.unavailable}
        </span>
      )}
    </button>
  )
}

export function Palette({ state, t, ids, drag, act, place, add }: PaletteProps): ReactElement {
  const { insert, images } = state
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const menu = `${ids}-insert`
  /** Whether the menu was drawn last, for its going away to hand the keyboard on. */
  const was = useRef(insert.open)
  /** Whether the keyboard was in the menu, or on its button, last. */
  const held = useRef(false)

  // Closed under the keyboard -- a drag let go of -- the menu hands it to its
  // button rather than drop it on the page; whoever asked for it elsewhere, a
  // drop its new row, takes it after this; and one that left the menu for a
  // button that then went away is not the menu's to place.
  useLayoutEffect(() => {
    const closed = was.current && !insert.open
    was.current = insert.open
    if (closed && held.current && (document.activeElement === null || document.activeElement === document.body)) button.current?.focus()
  }, [insert.open])

  function onKeyDown(event: KeyboardEvent<HTMLElement>): void {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    // Escape while a pointer drags out of the menu is the drag's.
    if (event.key === 'Escape' && state.drag === null) {
      event.preventDefault()
      act({ type: 'closeInsert' }, 'insert')
      return
    }
    const items = [...(root.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])]
    const to = menuStep(event.key, items.indexOf(event.target as HTMLElement), items.length)
    if (to === undefined) return
    event.preventDefault()
    items[to]?.focus()
  }

  function onBlur(event: FocusEvent<HTMLElement>): void {
    const to = event.relatedTarget
    // To nothing -- the bare page pressed -- it is left too; another window, the file chooser among them, leaves it where it is.
    const left = to instanceof Node ? !event.currentTarget.contains(to) : event.target !== document.activeElement
    // The menu taken away under the keyboard is not left.
    if (!left || !insert.open || !event.target.isConnected) return
    held.current = false
    act({ type: 'closeInsert' })
  }

  return (
    <div ref={root} data-report-part="palette" onFocus={() => (held.current = true)} onBlur={onBlur}>
      <button
        ref={button}
        type="button"
        data-report-part="insert"
        aria-haspopup="menu"
        aria-expanded={insert.open}
        aria-controls={insert.open ? menu : undefined}
        onClick={() => (insert.open ? act({ type: 'closeInsert' }) : act({ type: 'openInsert' }, 'inserting'))}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowDown' || event.altKey) return
          event.preventDefault()
          act({ type: 'openInsert' }, 'inserting')
        }}
      >
        {insert.label}
      </button>
      {insert.open ? (
        <div
          id={menu}
          role="menu"
          aria-label={insert.label}
          data-report-part="insert-menu"
          data-dragging={state.drag?.via === 'pointer' ? 'true' : undefined}
          onKeyDown={onKeyDown}
        >
          {insert.groups.map((group) => (
            <div key={group.key} role="group" aria-label={group.label} data-report-part="insert-group">
              <span data-report-part="insert-label" aria-hidden="true">
                {group.label}
              </span>
              {group.entries.map((entry) => (
                <Item key={entry.kind} entry={entry} ids={ids} drag={drag} place={place} />
              ))}
              {group.addsImage ? (
                <AddImage
                  state={state}
                  t={t}
                  ids={ids}
                  open={() => {
                    // At once, in the same activation: awaiting anything first, the browser would open nothing.
                    if (act({ type: 'chooseImage' }).ok) input.current?.click()
                  }}
                />
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
      {images.store ? <ImageInput input={input} accept={images.accept} add={add} /> : null}
    </div>
  )
}
