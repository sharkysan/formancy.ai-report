/**
 * The toolbar: which tools stand in it, in which groups, what each is
 * called and drawn as, what it sends, and which of the views the switch
 * says are shown (0103).
 *
 * Decided here once and drawn by each builder, so that a tool cannot stand
 * in one builder's bar and not in the other's. Four groups, by what a tool
 * acts on: the report's history, the component selected, the design view's
 * zoom, and the panes. Every group holds all its tools whatever is
 * selected: one that came and went with the selection would move the tools
 * after it under the pointer, and take away the button the keyboard stands
 * on.
 *
 * A tool is drawn as an icon where a picture says it plainly, its name
 * then its `title`; Move to… and the views keep their words. An icon is one
 * path of strokes in a 16 by 16 box, 1.5 wide with round ends, drawn for
 * this bar: data, so no builder draws its own.
 */
import type { DragSubject, EditorPanel, EditorState } from './model.js'
import type { EditorAction } from './model-actions.js'
import { editorText } from './text.js'
import type { EditorText, MessageId } from './text.js'

/**
 * The window in which report-builder.css shows one pane at a time: a
 * builder asks it of the window for `toolGroups`, and css.test.ts holds it
 * to the stylesheet's own query.
 */
export const ONE_PANE = '(max-width: 48rem)'

/**
 * What activating a tool does: sends an action; opens the place chooser
 * for the component selected, or does nothing where there is none to
 * place; or shows a pane and takes the keyboard into it.
 */
export type ToolUse = { readonly action: EditorAction } | { readonly place: DragSubject | null } | { readonly pane: EditorPanel }

export interface Tool {
  /** Which tool it is, the same in every language: a builder keeps its tab stop by it. */
  readonly key: string
  /** Its name, drawn as its text where it has no icon. */
  readonly label: string
  /** The path its icon is drawn from, in a 16 by 16 box, or null for a tool drawn as its name. */
  readonly icon: string | null
  /** What a pointer is told: what undo or redo would do, or an icon's name. */
  readonly title: string | null
  /**
   * Its `aria-label`: its name where its title says more than that, the
   * title then its description. Null where its text or its title names it
   * already: a title beside an `aria-label` that says the same is a
   * description, and a screen reader said "Undo, Undo".
   */
  readonly ariaLabel: string | null
  /** False where it has nothing to act on: it stays focusable, and is still sent, so the live region says why. */
  readonly available: boolean
  /** Whether the pane it shows is shown, as `aria-pressed` says; null for a tool that is neither on nor off. */
  readonly pressed: boolean | null
  /**
   * How many things its pane holds that a person should see to, drawn after
   * its name and hidden from the tree, its title saying it: the problems'
   * count (0104). Null where there are none, and for every other tool.
   */
  readonly count: ToolCount | null
  readonly use: ToolUse
}

export interface ToolCount {
  readonly text: string
  /** The worst of what is counted: what colour the count is drawn in. */
  readonly severity: 'error' | 'warning'
}

export interface ToolGroup {
  readonly key: 'history' | 'selection' | 'zoom' | 'views'
  /** The group's name, which a builder gives it as its `aria-label`. */
  readonly label: string
  readonly tools: readonly Tool[]
  /** The zoom, drawn after the group's first tool, between its two steps; null in every other group. */
  readonly readout: string | null
}

/** Each icon's strokes, by its tool's key. */
const ICONS: Readonly<Record<string, string>> = {
  undo: 'M5.5 3.5 2.5 6.5l3 3M2.5 6.5h7.25a3.25 3.25 0 0 1 0 6.5H6',
  redo: 'm10.5 3.5 3 3-3 3M13.5 6.5H6.25a3.25 3.25 0 0 0 0 6.5H10',
  moveUp: 'M8 13V3M4 7l4-4 4 4',
  moveDown: 'M8 3v10M4 9l4 4 4-4',
  outdent: 'M2.5 3h11M8 6.33h5.5M8 9.67h5.5M2.5 13h11M5 6 3 8l2 2',
  indent: 'M2.5 3h11M8 6.33h5.5M8 9.67h5.5M2.5 13h11M3 6l2 2-2 2',
  duplicate: 'M6 6h7.5v7.5H6zM3.5 10h-1V2.5H10v1M9.75 8v3.5M8 9.75h3.5',
  delete: 'M2.5 4.5h11M6 4.5v-2h4v2M4 4.5l.6 9h6.8l.6-9M6.75 7.25v3.5M9.25 7.25v3.5',
  zoomOut: 'M3.5 8h9',
  zoomIn: 'M3.5 8h9M8 3.5v9',
  // 1:1, the page at its own size.
  zoomReset: 'm2.5 5.5 2-1.5v8M8 6.5h.01M8 9.5h.01m2.49-4 2-1.5v8',
}

/** The panes in the order they stand in, each by the message that names it. */
const VIEWS: readonly (readonly [EditorPanel, MessageId])[] = [
  ['outline', 'pane.outline'],
  ['data', 'pane.data'],
  ['canvas', 'pane.canvas'],
  ['properties', 'pane.properties'],
  ['diagnostics', 'pane.problems'],
]

/** Whether the pane is drawn, in a window that shows one pane at a time or in one that shows them beside each other. */
function shown(state: EditorState, pane: EditorPanel, onePane: boolean): boolean {
  // The host's view stands in the design view's place, wherever that is drawn.
  if (pane === 'canvas' && state.view === 'host') return false
  return onePane ? state.panel === pane : pane === 'canvas' || !state.hidden.includes(pane)
}

/** The problems counted, or null where there are none: said in the bar, the pane hidden or, on a phone, out of sight. */
function problems({ diagnostics }: EditorState): ToolCount | null {
  if (diagnostics.length === 0) return null
  return { text: String(diagnostics.length), severity: diagnostics.some((entry) => entry.severity === 'error') ? 'error' : 'warning' }
}

function history(state: EditorState, t: EditorText): readonly Tool[] {
  const { canUndo, canRedo, undoLabel, redoLabel } = state.history
  return [
    tool('undo', t('action.undo'), { action: { type: 'undo' } }, canUndo, undoLabel === null ? undefined : t('action.undoWhat', { label: undoLabel })),
    tool('redo', t('action.redo'), { action: { type: 'redo' } }, canRedo, redoLabel === null ? undefined : t('action.redoWhat', { label: redoLabel })),
  ]
}

function selection(state: EditorState, t: EditorText): readonly Tool[] {
  const { can, selection } = state
  const subject = can.moveTo && selection !== null && 'id' in selection ? { id: selection.id } : null
  return [
    tool('moveUp', t('action.moveUp'), { action: { type: 'moveUp' } }, can.moveUp),
    tool('moveDown', t('action.moveDown'), { action: { type: 'moveDown' } }, can.moveDown),
    // Out before in, so that each arrow points the way its tool stands.
    tool('outdent', t('action.outdent'), { action: { type: 'outdent' } }, can.outdent),
    tool('indent', t('action.indent'), { action: { type: 'indent' } }, can.indent),
    tool('moveTo', t('action.moveTo'), { place: subject }, can.moveTo),
    tool('duplicate', t('action.duplicate'), { action: { type: 'duplicate' } }, can.duplicate),
    tool('delete', t('action.delete'), { action: { type: 'delete' } }, can.delete),
  ]
}

function zoom({ can }: EditorState, t: EditorText): readonly Tool[] {
  return [
    tool('zoomOut', t('action.zoomOut'), { action: { type: 'zoomOut' } }, can.zoomOut),
    tool('zoomIn', t('action.zoomIn'), { action: { type: 'zoomIn' } }, can.zoomIn),
    tool('zoomReset', t('action.zoomReset'), { action: { type: 'setZoom', zoom: 1 } }, can.zoomReset),
  ]
}

/** A tool that is neither on nor off, drawn as its icon where it has one. */
function tool(key: string, label: string, use: ToolUse, available: boolean, says?: string): Tool {
  const icon = ICONS[key] ?? null
  return {
    key,
    label,
    icon,
    title: says ?? (icon === null ? null : label),
    ariaLabel: says === undefined ? null : label,
    available,
    pressed: null,
    count: null,
    use,
  }
}

/**
 * The toolbar's groups for `state`, in the order they stand in. `onePane`
 * is the window's answer to `ONE_PANE`, which decides what the views'
 * switch says is shown.
 */
export function toolGroups(state: EditorState, onePane: boolean): readonly ToolGroup[] {
  const t = editorText(state.locale)
  const group = (key: ToolGroup['key'], label: string, tools: readonly Tool[], readout: string | null = null): ToolGroup => ({ key, label, tools, readout })
  return [
    group('history', t('toolbar.history'), history(state, t)),
    group('selection', t('toolbar.selection'), selection(state, t)),
    group('zoom', t('zoom.label'), zoom(state, t), state.zoomLabel),
    group(
      'views',
      t('toolbar.views'),
      VIEWS.map(([pane, name]) => {
        const count = pane === 'diagnostics' ? problems(state) : null
        const title = count === null ? null : t('outline.problems', { count: count.text })
        return { ...tool(pane, t(name), { pane }, true), title, pressed: shown(state, pane, onePane), count }
      }),
    ),
  ]
}
