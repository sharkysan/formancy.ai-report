/**
 * The data the report reads (0106): its fields, by the dataset that gives
 * them, each a button that says the field's label and what it holds, dragged
 * onto the page or into a table as a palette's entry is. A click or Enter
 * opens the place dialog for the field, the keyboard path every drag has.
 *
 * What a field becomes where it is put, and which places take it, are
 * report-builder-core's. A field that can be placed nowhere stays listed,
 * `aria-disabled` and described by why, and is still pressed through, so the
 * editor says it.
 */
import type { ReactElement, Ref } from 'react'
import type { EditorState, FieldSubject } from '@formancy/report-builder-core'
import type { PointerDrag } from './pointer-drag.js'

export interface DataProps {
  readonly state: EditorState
  /** Prefix for the element ids this pane mints, unique to its builder. */
  readonly ids: string
  readonly list: Ref<HTMLDivElement>
  readonly drag: PointerDrag
  /** Opens the place dialog for `subject`, focus to return to `from`. */
  readonly place: (subject: FieldSubject, from: HTMLElement) => void
}

export function Data({ state, ids, list, drag, place }: DataProps): ReactElement {
  const { groups, empty } = state.data
  return (
    <div ref={list} data-report-part="data">
      {groups.map((group) => (
        <div key={group.dataset} role="group" aria-label={group.label} data-report-part="data-group">
          <span aria-hidden="true">{group.label}</span>
          {group.fields.map(({ key, dataset, field, label, type, unavailable }) => {
            const why = `${ids}-field-${key.replace(' ', '-')}`
            return (
              <button
                key={key}
                type="button"
                data-report-part="data-field"
                data-field={key}
                aria-disabled={unavailable === null ? undefined : true}
                aria-describedby={unavailable === null ? undefined : why}
                onPointerDown={(event) => drag.press(event, { dataset, field })}
                onClick={(event) => {
                  if (!drag.swallowClick()) place({ dataset, field }, event.currentTarget)
                }}
              >
                {label} <span>{type}</span>
                {unavailable === null ? null : (
                  <span id={why} hidden>
                    {unavailable}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      ))}
      {empty === null ? null : <p>{empty}</p>}
    </div>
  )
}
