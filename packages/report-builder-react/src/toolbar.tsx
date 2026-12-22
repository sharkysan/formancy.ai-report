/**
 * The toolbar: the core's groups of tools (`toolGroups`, 0103) -- the
 * history, the selection's, the zoom and the switch between the views --
 * drawn, and what each sends sent.
 *
 * One tab stop for the whole bar, the arrow keys moving within it across
 * the groups, as the ARIA toolbar pattern has it. A tool with nothing to act
 * on is `aria-disabled` rather than `disabled`: it stays where focus is, so
 * the person who just pressed Redo for the last time keeps their place, and
 * pressing it again says why nothing happened instead of doing nothing.
 */
import { Fragment, useRef, useState } from 'react'
import type { KeyboardEvent, ReactElement } from 'react'
import { toolGroups } from '@formancy/report-builder-core'
import type { DragSubject, EditorAction, EditorPanel, EditorState, EditorText, Tool } from '@formancy/report-builder-core'
import { useOnePane } from './use-one-pane.js'

export interface ToolbarProps {
  readonly state: EditorState
  readonly t: EditorText
  readonly act: (action: EditorAction) => void
  /** Opens the place dialog for `subject`, focus to return to `from`. */
  readonly choosePlace: (subject: DragSubject, from: HTMLElement) => void
  readonly showPane: (pane: EditorPanel) => void
}

/**
 * Which way the arrow keys step: the reading direction the page declares, so
 * → is "next" in a left-to-right page and "previous" in a right-to-left one.
 * A key held with a modifier is the browser's or the screen reader's, never
 * the toolbar's.
 */
function step(event: KeyboardEvent<HTMLElement>, at: number, count: number): number | undefined {
  if (event.altKey || event.ctrlKey || event.metaKey) return undefined
  const forwards = event.currentTarget.closest('[dir]')?.getAttribute('dir') === 'rtl' ? -1 : 1
  switch (event.key) {
    case 'ArrowRight':
      return (at + forwards + count) % count
    case 'ArrowLeft':
      return (at - forwards + count) % count
    case 'Home':
      return 0
    case 'End':
      return count - 1
    default:
      return undefined
  }
}

export function Toolbar({ state, t, act, choosePlace, showPane }: ToolbarProps): ReactElement {
  const groups = toolGroups(state, useOnePane())
  const all = groups.flatMap((group) => group.tools)
  /** The tool Tab lands on: the one last focused, Undo at first. */
  const [stop, setStop] = useState('undo')
  const buttons = useRef(new Map<string, HTMLButtonElement>())

  function use({ use }: Tool, from: HTMLElement): void {
    if ('pane' in use) return showPane(use.pane)
    // Every other unavailable tool still asks, and the editor says why not;
    // Move to… has no component to place, only a table's column, or nothing.
    if ('place' in use) return use.place === null ? undefined : choosePlace(use.place, from)
    act(use.action)
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>): void {
    const next = step(
      event,
      all.findIndex((tool) => tool.key === stop),
      all.length,
    )
    if (next === undefined) return
    event.preventDefault()
    buttons.current.get(all[next]?.key ?? '')?.focus()
  }

  const button = (tool: Tool): ReactElement => (
    <button
      ref={(element) => {
        if (element !== null) buttons.current.set(tool.key, element)
      }}
      type="button"
      tabIndex={tool.key === stop ? 0 : -1}
      aria-disabled={tool.available ? undefined : true}
      aria-label={tool.ariaLabel ?? undefined}
      aria-pressed={tool.pressed ?? undefined}
      title={tool.title ?? undefined}
      onFocus={() => setStop(tool.key)}
      onClick={(event) => use(tool, event.currentTarget)}
    >
      {tool.icon === null ? (
        <>
          {tool.label}
          {tool.count === null ? null : (
            <span aria-hidden="true" data-report-part="badge" data-severity={tool.count.severity}>
              {tool.count.text}
            </span>
          )}
        </>
      ) : (
        <svg
          aria-hidden="true"
          data-report-part="tool-icon"
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d={tool.icon} />
        </svg>
      )}
    </button>
  )

  return (
    <div role="toolbar" aria-label={t('toolbar.label')} data-report-part="toolbar" className="wb-tools" onKeyDown={onKeyDown}>
      {groups.map((group) => (
        <div key={group.key} role="group" aria-label={group.label} data-report-part="tool-group" data-tools={group.key}>
          {group.tools.map((tool, at) => (
            <Fragment key={tool.key}>
              {button(tool)}
              {/* The zoom as a value, named, between its two steps. Off as a
                  live region: the editor's own status line already says
                  "Zoom 125%." once, and an <output> is a live region of its
                  own that would say it twice. */}
              {at === 0 && group.readout !== null ? (
                <output aria-label={t('zoom.label')} aria-live="off" data-report-part="zoom">
                  {group.readout}
                </output>
              ) : null}
            </Fragment>
          ))}
        </div>
      ))}
    </div>
  )
}
