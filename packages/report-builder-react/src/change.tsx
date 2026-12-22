/**
 * A change a person describes in words, asked at the foot of the
 * properties pane, under a model's translation, and answered above the
 * form (0104)
 * ([0095](../../../docs/decisions/0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md)):
 * a group named by the part's label holding the box the change is
 * described in, Ask, Stop while a run waits, the part's own live region,
 * the turn a person carries while its run waits on a relay (relay.tsx,
 * 0087); and apart from it, while an answer is held, what a proposal never
 * changes, a list named by the state, said
 * before the rows, the review -- a region named by its heading, a list of
 * the rows, each its step, its summary, what it changes, its new warnings,
 * a toggle and why the toggle was refused, then Accept all, Apply and
 * Review again -- the notes under it, and Discard.
 *
 * It draws the state's `change` and decides nothing: what a row says, when
 * a toggle is refused, what a run's ending says and where a run waits are
 * report-builder-core's, so the Angular builder cannot draw them
 * otherwise. Where it differs from the translation's part
 * (translation.tsx): its rows are a list, not a table, since a step has
 * no columns in common with another, only lines of its own, and the list
 * draws no number, since each row's step names it as every sentence about
 * it does; a refused toggle is described by why, in the row; the focus
 * moving to a toggle selects the row's subject only where the state names
 * one, since a subject a row puts in is not in the report yet; and the
 * description is a box the part holds, typed into as it is written. A
 * button the state says is unavailable is `aria-disabled` and still
 * pressed through, so the editor says why. Ask calls `editor.askChange()`,
 * which takes time and is no action. A click on a toggle gives it the
 * focus first, as the translation's does. Where the keyboard goes once the
 * button it stood on here is gone is the builder's root's
 * (report-builder.tsx).
 */
import { useId } from 'react'
import type { ReactElement } from 'react'
import type { ChangeReviewRow, ChangeState, EditorAction, TranslationButton } from '@formancy/report-builder-core'
import { Relay } from './relay.js'

export interface ChangeProps {
  readonly change: ChangeState
  readonly act: (action: EditorAction) => void
  /** Ask pressed: `editor.askChange()`. */
  readonly ask: () => void
}

/** A button of the part: what it says, unavailable where the state says so and still pressed through. */
function Press({ button, part, press }: { readonly button: TranslationButton; readonly part?: string; readonly press: () => void }): ReactElement {
  return (
    <button type="button" data-report-part={part} aria-disabled={button.available ? undefined : true} onClick={press}>
      {button.label}
    </button>
  )
}

/** A list named by the state, a sentence an item, drawn while it holds any: what never changes, or the notes. */
function Sentences({ label, part, items }: { readonly label: string; readonly part: string; readonly items: readonly string[] }): ReactElement | null {
  if (items.length === 0) return null
  return (
    <ul aria-label={label} data-report-part={part}>
      {items.map((item, at) => (
        // A sentence of a list may say what another says: its place is its key.
        <li key={`${part}-${String(at)}`}>{item}</li>
      ))}
    </ul>
  )
}

export function Change({ change, act, ask }: ChangeProps): ReactElement {
  const id = useId()
  return (
    <div role="group" aria-label={change.label} data-report-part="change">
      <label htmlFor={`${id}-describe`}>{change.description.label}</label>
      <textarea
        id={`${id}-describe`}
        data-report-part="change-describe"
        rows={2}
        value={change.description.value}
        onChange={(event) => act({ type: 'editChangeDescription', text: event.target.value })}
      />
      <Press button={change.ask} part="change-ask" press={ask} />
      {change.busy ? (
        <button type="button" onClick={() => act({ type: 'stopChange' })}>
          {change.stop}
        </button>
      ) : null}
      <p role="status" aria-label={change.label} data-report-part="change-status">
        {change.status}
      </p>
      <Relay relay={change.relay} act={act} />
    </div>
  )
}

/**
 * The change's answer while one is held, above the properties' form
 * (0104): a toggle's focus selects its row's subject, which swaps the
 * form, and under the form the row would move away from the pointer
 * pressing it.
 */
export function ChangeAnswer({ change, act }: Omit<ChangeProps, 'ask'>): ReactElement {
  const id = useId()
  const { review } = change
  /** The row's subject selected, where it has one in the report as it stands, so the design view shows it, as the focus moves to its toggle. */
  const select = (row: ChangeReviewRow): void => {
    if (row.select !== null) act(row.select)
  }
  return (
    <div data-report-part="change-answer">
      <Sentences label={change.reachingLabel} part="change-reaching" items={change.reaching} />
      {review === null ? null : (
        <section aria-label={review.heading} data-report-part="change-review">
          <span aria-hidden="true">{review.heading}</span>
          <ol>
            {review.rows.map((row) => (
              <li key={row.key}>
                <span>{row.step}</span>
                <p>{row.summary}</p>
                {row.changes.length === 0 ? null : (
                  <ul>
                    {row.changes.map((line, at) => (
                      // A line's label names what it changes, once a row: its place beside it keeps two that read alike apart.
                      <li key={`${String(at)}-${line.label}`}>{line.text}</li>
                    ))}
                  </ul>
                )}
                {row.warnings.length === 0 ? null : (
                  <ul>
                    {row.warnings.map((warning, at) => (
                      // Two warnings may say the same: a warning's place is its key.
                      <li key={`warning-${String(at)}`}>{warning}</li>
                    ))}
                  </ul>
                )}
                <button
                  type="button"
                  aria-label={row.toggle}
                  aria-pressed={row.accepted}
                  aria-describedby={row.refused === null ? undefined : `${id}-${row.key}-refused`}
                  onFocus={() => select(row)}
                  onClick={(event) => {
                    // Safari and Firefox on macOS give a clicked button no focus: the toggle takes it, which selects as a focus does and keeps the keyboard here as the selection swaps the form.
                    event.currentTarget.focus()
                    act({ type: 'acceptChange', key: row.key, accepted: !row.accepted })
                  }}
                >
                  {review.accept}
                </button>
                {row.refused === null ? null : (
                  <p id={`${id}-${row.key}-refused`} data-report-part="change-refused">
                    {row.refused}
                  </p>
                )}
              </li>
            ))}
          </ol>
          <Press button={review.acceptAll} press={() => act({ type: 'acceptAllChanges' })} />
          <Press button={review.apply} part="change-apply" press={() => act({ type: 'applyChange' })} />
          {review.reviewAgain === null ? null : <Press button={review.reviewAgain} press={() => act({ type: 'reviewChangeAgain' })} />}
        </section>
      )}
      <Sentences label={change.notesLabel} part="change-notes" items={change.notes} />
      {change.discard === null ? null : <Press button={change.discard} press={() => act({ type: 'discardChange' })} />}
    </div>
  )
}
