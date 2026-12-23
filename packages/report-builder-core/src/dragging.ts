/**
 * A drag, by a pointer or by the keyboard through the place chooser
 * (formancy.ai 0046): what it carries, a component the report has, a
 * palette entry or a field of the report's data (0106); the places it may drop, report-core's `validLocations`
 * for it, kept while the document, the subject and the zoom stay the same;
 * the place it is over; and the drop, which is the editor's move or insert
 * at that place. A drag is the editor's own: nothing reaches the report
 * until it drops.
 */
import type { Location } from '@formancy/report-core'
import { componentAt } from '@formancy/report-spec'
import type { ComponentKind } from '@formancy/report-spec'
import { fieldEdit, fieldLabel, goesIntoTable, isColumnPlace } from './data-fields.js'
import type { Edit } from './edits.js'
import { DONE } from './model-actions.js'
import type { DragSubject, DropTarget } from './model.js'
import type { FieldSubject } from './model-data.js'
import type { EditorOutcome, EditorRefusalCode } from './model-actions.js'
import { dragged, subjectName } from './state.js'
import type { Derived, Local } from './state.js'
import { columnTargets, dropTargets } from './targets.js'
import type { EditorText } from './text.js'

/** What the editor lends its drag: its document and its own state, its words for a component, and the move and the insert a drop ends in. */
export interface DragEditing {
  current(): Derived
  local(): Local
  readonly setLocal: (next: Partial<Local>) => void
  readonly announce: (text: string) => Partial<Local>
  readonly refuse: (code: EditorRefusalCode, text: string) => EditorOutcome
  /** What the outline calls the component or row keyed `key`. */
  labelOf(key: string): string
  applyEdit(edit: Edit, name: () => string): EditorOutcome
  insert(kind: ComponentKind, target: Location): EditorOutcome
  move(id: string, target: Location): EditorOutcome
}

/** The editor's drag over `editing`, in the words of `t`: its actions, and the places the drag in progress may drop, which the state lists. */
export function dragActions(editing: DragEditing, t: EditorText) {
  const { setLocal, announce, refuse } = editing
  let targetsCache: { readonly derived: Derived; readonly subject: string; readonly zoom: number; readonly targets: readonly DropTarget[] } | undefined

  function targets(): readonly DropTarget[] {
    const { drag, zoom } = editing.local()
    if (drag === null) return []
    const now = editing.current()
    const subject = JSON.stringify(drag.subject)
    if (targetsCache?.derived === now && targetsCache.subject === subject && targetsCache.zoom === zoom) return targetsCache.targets
    const inputs = { labels: now.labels, layout: now.layout, zoom }
    const component = dragged(now, drag.subject)
    const inTable = 'field' in drag.subject && goesIntoTable(now.report, drag.subject)
    const found = inTable ? columnTargets(now.report, inputs, t) : component === null ? [] : dropTargets(now.report, component, inputs, t)
    targetsCache = { derived: now, subject, zoom, targets: found }
    return found
  }

  function startDrag(subject: DragSubject, via: 'pointer' | 'keyboard'): EditorOutcome {
    const now = editing.current()
    if ('id' in subject) {
      if (componentAt(now.report, subject.id) === undefined) return refuse('not-found', t('status.notFound', { name: subject.id }))
    } else if ('field' in subject) {
      const field = now.data.groups
        .flatMap((group) => group.fields)
        .find((candidate) => candidate.dataset === subject.dataset && candidate.field === subject.field)
      if (field === undefined) return refuse('not-found', t('status.notFound', { name: subject.field }))
      if (field.unavailable !== null) return refuse('unavailable', field.unavailable)
    } else {
      const entry = now.palette.find((candidate) => candidate.kind === subject.kind)
      if (entry === undefined || entry.component === null) return refuse('unavailable', entry?.unavailable ?? t('status.notFound', { name: subject.kind }))
    }
    const name = subjectName(now, subject, t)
    // The place chooser stands where the insert menu does. A pointer's drag keeps the menu, out of its way: a browser ends a drag whose source is gone.
    setLocal({ drag: { subject, via, over: null }, ...(via === 'keyboard' ? { inserting: false } : {}), ...announce(t('status.choosePlace', { name })) })
    return DONE
  }

  function updateDrag(over: number | null): EditorOutcome {
    const { drag } = editing.local()
    if (drag === null) return refuse('not-dragging', t('status.notMoved'))
    if (over !== null && targets()[over] === undefined) return refuse('not-found', t('status.notFound', { name: String(over) }))
    if (over !== drag.over) setLocal({ drag: { ...drag, over } })
    return DONE
  }

  function drop(): EditorOutcome {
    const { drag } = editing.local()
    if (drag === null) return refuse('not-dragging', t('status.notMoved'))
    const target = drag.over === null ? undefined : targets()[drag.over]
    if (target === undefined) {
      setLocal({ drag: null, inserting: false })
      return refuse('no-target', t('status.notMoved'))
    }
    // What was dragged out of the insert menu is where it goes: the menu has done its work (0109).
    setLocal({ inserting: false })
    if ('field' in drag.subject) return putField(drag.subject, target.location)
    // Only a field read once per row is offered a place among a table's columns.
    if (isColumnPlace(target.location)) return refuse('no-target', t('status.notMoved'))
    return 'id' in drag.subject ? editing.move(drag.subject.id, target.location) : editing.insert(drag.subject.kind, target.location)
  }

  /** Puts a field of the data where it was dropped, and selects what it is there: a text, an image, a table or a column (0106). */
  function putField(subject: FieldSubject, place: DropTarget['location']): EditorOutcome {
    const { report, layout } = editing.current()
    const name = fieldLabel(report, subject)
    const made = fieldEdit(report, subject, place, (table) => layout.parts.find((part) => part.key === table)?.box.width ?? 0)
    if (made === null) return refuse('no-target', t('status.notMoved'))
    return editing.applyEdit(made.edit, () => editing.current().labels.get(made.key) ?? name)
  }

  /** Drops at the place with this index at once. */
  function placeAt(index: number): EditorOutcome {
    const over = updateDrag(index)
    return over.ok ? drop() : over
  }

  function cancelDrag(): EditorOutcome {
    if (editing.local().drag === null) return refuse('not-dragging', t('status.notMoved'))
    setLocal({ drag: null, inserting: false, ...announce(t('status.notMoved')) })
    return DONE
  }

  return { targets, startDrag, updateDrag, drop, placeAt, cancelDrag }
}
