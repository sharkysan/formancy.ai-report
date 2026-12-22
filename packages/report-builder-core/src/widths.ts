/**
 * The widths a person draws in the design view: which edges of what is
 * selected can be taken hold of, and the drag that moves one (0108).
 *
 * An edge is drawn where it goes with the hand. Of a row of columns, one
 * before the column that fills the rest is its own column's right edge, and
 * one after it the next column's left, whose width falls as the edge goes
 * right. Where several fill, the first of them is given a width by its right
 * edge, the others filling what is left; between it and the last, an edge
 * would move by less than the hand, so there is none. A drag lays the report out as it would be, and commits
 * nothing until it ends: then the width's own field is written, as if
 * typed, in one undo step.
 */
import type { ReportDefinition } from '@formancy/report-spec'
import { componentAt, ptToMm } from '@formancy/report-spec'
import { listKey, PX_PER_PT, toPx } from './geometry.js'
import type { Layout } from './geometry.js'
import { columnKey } from './labels.js'
import { DONE } from './model-actions.js'
import type { EditorOutcome, EditorRefusalCode } from './model-actions.js'
import type { Box, CanvasEdge } from './model-canvas.js'
import type { ComponentSelection, Selection } from './model.js'
import { fieldLabel, fieldsOf, propertyTarget } from './properties.js'
import type { PropertyTarget } from './properties.js'
import type { Derived, Local } from './state.js'
import type { EditorLocale, EditorText } from './text.js'

/** What a drawn width moves in, in millimetres: fine enough for a column, and what a person can hit at 100 %, where it is two pixels. */
const STEP_MM = 0.5

/** An edge that can be drawn: whose width it is, by which field, and which way that grows. */
export interface WidthEdge {
  readonly key: string
  /** What the width is a property of: the column it moves, which need not be the one selected. */
  readonly owner: Selection
  /** The width's field, by its key. */
  readonly field: string
  /** The width in points. */
  readonly width: number
  /** 1 where the width grows as the edge goes right, -1 where it falls. */
  readonly grows: 1 | -1
  /** Where the edge stands, in points: a box without width. */
  readonly at: Box
}

interface Moved {
  /** The place of the column whose right edge it is. */
  readonly after: number
  /** The place of the column whose width it is. */
  readonly moves: number
  readonly grows: 1 | -1
}

/** The edges between and after `widths`, each by the place of the width it moves. */
function between(widths: readonly (number | 'fill')[]): Moved[] {
  const first = widths.indexOf('fill')
  const last = widths.lastIndexOf('fill')
  return widths.flatMap((_, after): Moved[] => {
    if (first === -1 || after < first || (after === first && first < last)) return [{ after, moves: after, grows: 1 }]
    return after >= last && after + 1 < widths.length ? [{ after, moves: after + 1, grows: -1 }] : []
  })
}

const rightOf = (box: Box): Box => ({ x: box.x + box.width, y: box.y, width: 0, height: box.height })

/** The edges of what is selected, in `report` as `layout` lays it out. */
export function widthEdges(report: ReportDefinition, selection: Selection | null, layout: Layout): WidthEdge[] {
  if (selection === null || !('id' in selection)) return []
  const component = componentAt(report, selection.id)?.component
  if (component === undefined) return []
  const boxOf = (key: string): Box | undefined => layout.parts.find((part) => part.key === key)?.box
  // A column that fills the rest is as wide as it is laid out, and its edge its own.
  const edge = (owner: ComponentSelection, field: string, width: number | 'fill' | undefined, grows: 1 | -1, box: Box | undefined): WidthEdge[] =>
    box === undefined || width === undefined
      ? []
      : [
          {
            key: `${owner.column === undefined ? owner.id : columnKey(owner.id, owner.column)}${field}`,
            owner,
            field,
            width: width === 'fill' ? box.width : width,
            grows,
            at: rightOf(box),
          },
        ]
  switch (component.kind) {
    case 'table':
      return between(component.columns.map((column) => column.width)).flatMap(({ after, moves, grows }) => {
        const [left, moved] = [component.columns[after], component.columns[moves]]
        return left === undefined || moved === undefined
          ? []
          : edge({ id: component.id, column: moved.id }, '/width', moved.width, grows, boxOf(columnKey(component.id, left.id)))
      })
    case 'columns':
      return between(component.columns.map((column) => column.width)).flatMap(({ after, moves, grows }) =>
        edge(
          { id: component.id },
          `/columns/${moves}/width`,
          component.columns[moves]?.width,
          grows,
          layout.lists.get(listKey({ region: 'body', parent: component.id, column: after })),
        ),
      )
    case 'image':
    case 'chart':
    case 'rectangle':
    case 'signingPlace':
      return edge({ id: component.id }, '/width', component.width, 1, boxOf(component.id))
    case 'qrCode':
    case 'epcQrCode':
      return edge({ id: component.id }, '/size', component.size, 1, boxOf(component.id))
    default:
      return []
  }
}

/** A width being drawn: its edge, the width it would have, and the report as it would be, null while it is as it was. */
export interface Resizing {
  readonly edge: string
  readonly mm: number
  readonly report: ReportDefinition | null
}

/** What the editor lends the drag of a width. */
export interface WidthEditing {
  current(): Derived
  local(): Local
  readonly setLocal: (next: Partial<Local>) => void
  readonly refuse: (code: EditorRefusalCode, text: string) => EditorOutcome
  readonly write: (target: PropertyTarget, key: string, value: string) => EditorOutcome
  readonly preview: (target: PropertyTarget, key: string, value: string) => ReportDefinition | null
}

const edgesNow = (editing: WidthEditing): readonly WidthEdge[] => {
  const { written, layout } = editing.current()
  return widthEdges(written, editing.local().selection, layout)
}

/** The drag of a width over `editing`. */
export function widthActions(editing: WidthEditing, t: EditorText) {
  const { setLocal, refuse } = editing

  /** The edge keyed `key` drawn `by` CSS pixels to the right of where it stands: the width it would have, or the last the report would take. */
  function resize(key: string, by: number): EditorOutcome {
    const edge = edgesNow(editing).find((candidate) => candidate.key === key)
    const target = edge === undefined ? undefined : propertyTarget(editing.current().report, edge.owner)
    if (edge === undefined || target === undefined || !Number.isFinite(by)) return refuse('not-found', t('status.notFound', { name: key }))
    const stored = ptToMm(edge.width)
    // Not moved, it keeps the width it has, which need not be on a step.
    const drawn = Math.round((stored + edge.grows * ptToMm(by / (editing.local().zoom * PX_PER_PT))) / STEP_MM) * STEP_MM
    if (Math.abs(by) < 1 || drawn === stored) {
      setLocal({ resizing: { edge: key, mm: stored, report: null } })
      return DONE
    }
    const report = editing.preview(target, edge.field, String(drawn))
    const held = editing.local().resizing
    if (report !== null) setLocal({ resizing: { edge: key, mm: drawn, report } })
    else if (held?.edge !== key) setLocal({ resizing: { edge: key, mm: stored, report: null } })
    return DONE
  }

  /** Writes the width drawn, as if typed in its field, or lets go of one that is as it was. */
  function endResize(): EditorOutcome {
    const { resizing } = editing.local()
    const edge = edgesNow(editing).find((candidate) => candidate.key === resizing?.edge)
    const target = edge === undefined ? undefined : propertyTarget(editing.current().report, edge.owner)
    setLocal({ resizing: null })
    return resizing === null || resizing.report === null || edge === undefined || target === undefined
      ? DONE
      : editing.write(target, edge.field, String(resizing.mm))
  }

  function cancelResize(): EditorOutcome {
    setLocal({ resizing: null })
    return DONE
  }

  return { resize, endResize, cancelResize }
}

/** The edges the design view draws, over `layout`, the report as it is or as the width being drawn would leave it. */
export function canvasEdges(derived: Derived, local: Local, report: ReportDefinition, layout: Layout, t: EditorText, locale: EditorLocale): CanvasEdge[] {
  const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 })
  return widthEdges(report, local.selection, layout).map((edge) => {
    const target = propertyTarget(derived.report, edge.owner)
    const spec = target === undefined ? undefined : fieldsOf(target, derived.report, t, locale, derived.edited).find(({ key }) => key === edge.field)
    const name = 'id' in edge.owner && edge.owner.column !== undefined ? derived.labels.get(columnKey(edge.owner.id, edge.owner.column)) : undefined
    const drawn = local.resizing?.edge === edge.key ? local.resizing : null
    const field = spec === undefined ? edge.field : fieldLabel(spec, t)
    return {
      key: edge.key,
      label: name === undefined ? field : t('canvas.of', { name, field }),
      ...(drawn === null ? {} : { drawn: t('canvas.width', { mm: format.format(drawn.mm) }) }),
      px: toPx(edge.at, local.zoom),
    }
  })
}
