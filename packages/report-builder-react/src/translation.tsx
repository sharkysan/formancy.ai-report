/**
 * A model's translation of the language edited, asked at the foot of the
 * properties pane and answered above what is selected's own fields (0104)
 * ([0086](../../../docs/decisions/0086-a-person-reviews-a-models-translation-word-by-word-in-either-builder-and-applies-what-they-accepted-as-one-undo-step.md)):
 * a group named by the part's label holding Ask, Stop while a run waits,
 * the part's own live region, the turn a person carries while its run
 * waits on a relay (relay.tsx, 0087); and apart from it, while an answer
 * is held, the review -- a region named by its heading,
 * a table of the rows with a toggle each, Accept all, Apply and Review
 * again -- the notes under it, and Discard.
 *
 * It draws the state's `translation` and decides nothing: when a row may
 * be applied, what a run's ending says and where a run waits are
 * report-builder-core's, so the Angular builder cannot draw them
 * otherwise. A button the state says is unavailable is `aria-disabled` and
 * still pressed through, so the editor says why. Ask calls
 * `editor.askTranslation()`, which takes time and is no action. The focus
 * moving to a row's toggle selects where its word stands, so the design
 * view shows the place; a click on it gives it the focus first, which
 * Safari and Firefox on macOS give no clicked button, so it selects as a
 * focus does and the keyboard stays on it as the selection swaps the
 * form, rather than follow the properties' hand-off into the new one; the
 * answer stands above the
 * fields that selection changes, so nothing above the row moves. The
 * notes beside the rows are a list named by the state. Where the keyboard goes once
 * the button it stood on here is gone is the builder's root's
 * (report-builder.tsx).
 */
import type { ReactElement } from 'react'
import type { EditorAction, EditorState, TranslationButton, TranslationReviewRow, TranslationState } from '@formancy/report-builder-core'
import { Relay } from './relay.js'

export interface TranslationProps {
  readonly state: EditorState
  readonly translation: TranslationState
  readonly act: (action: EditorAction) => void
  /** Ask pressed: `editor.askTranslation()`. */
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

export function Translation({ translation, act, ask }: Omit<TranslationProps, 'state'>): ReactElement {
  return (
    <div role="group" aria-label={translation.label} data-report-part="translation">
      {translation.ask === null ? null : <Press button={translation.ask} part="translation-ask" press={ask} />}
      {translation.busy ? (
        <button type="button" onClick={() => act({ type: 'stopTranslation' })}>
          {translation.stop}
        </button>
      ) : null}
      <p role="status" aria-label={translation.label} data-report-part="translation-status">
        {translation.status}
      </p>
      <Relay relay={translation.relay} act={act} />
      {translation.answered || translation.discard === null ? null : <Press button={translation.discard} press={() => act({ type: 'discardTranslation' })} />}
    </div>
  )
}

/**
 * The translation's answer while one is held, above the properties' form
 * (0104): a toggle's focus selects where its word stands, which swaps the
 * form, and under the form the row would move away from the pointer
 * pressing it.
 */
export function TranslationAnswer({ state, translation, act }: Omit<TranslationProps, 'ask'>): ReactElement {
  const { review } = translation
  // The report's own language, whose words the sources are, and the one the model wrote in, for a screen reader to speak each in.
  const own = state.languages.declared.find((language) => language.own)?.locale
  /** Where the row's word stands selected, so the design view shows it, as the focus moves to its toggle. */
  const select = (row: TranslationReviewRow): void => act(row.target === null ? { type: 'select', id: null } : { type: 'select', ...row.target })
  return (
    <div data-report-part="translation-answer">
      {review === null ? null : (
        <section aria-label={review.heading} data-report-part="translation-review">
          <span aria-hidden="true">{review.heading}</span>
          <table>
            <thead>
              <tr>
                <th scope="col">{review.columns.source}</th>
                <th scope="col">{review.columns.where}</th>
                <th scope="col">{review.columns.text}</th>
                <th scope="col">{review.columns.accepted}</th>
              </tr>
            </thead>
            <tbody>
              {review.rows.map((row) => (
                <tr key={row.key}>
                  <th scope="row" lang={own}>
                    {row.source}
                  </th>
                  <td>{row.where}</td>
                  <td lang={state.languages.edited}>{row.text}</td>
                  <td>
                    <button
                      type="button"
                      aria-label={row.toggle}
                      aria-pressed={row.accepted}
                      onFocus={() => select(row)}
                      onClick={(event) => {
                        // Safari and Firefox on macOS give a clicked button no focus: the toggle takes it, which selects as a focus does and keeps the keyboard here as the selection swaps the form.
                        event.currentTarget.focus()
                        act({ type: 'acceptTranslation', key: row.key, accepted: !row.accepted })
                      }}
                    >
                      {review.accept}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Press button={review.acceptAll} press={() => act({ type: 'acceptAllTranslations' })} />
          <Press button={review.apply} part="translation-apply" press={() => act({ type: 'applyTranslation' })} />
          {review.reviewAgain === null ? null : <Press button={review.reviewAgain} press={() => act({ type: 'reviewTranslationAgain' })} />}
        </section>
      )}
      {translation.notes.length === 0 ? null : (
        <ul aria-label={translation.notesLabel} data-report-part="translation-notes">
          {translation.notes.map((note, at) => (
            // A note is a sentence, and two may say the same: its place is its key.
            <li key={`note-${String(at)}`}>{note}</li>
          ))}
        </ul>
      )}
      {translation.discard === null ? null : <Press button={translation.discard} press={() => act({ type: 'discardTranslation' })} />}
    </div>
  )
}
