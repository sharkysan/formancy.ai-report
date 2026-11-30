/**
 * A model's turn a person carries, inside the part while its run waits on
 * a relay
 * ([0087](../../../docs/decisions/0087-in-the-studio-a-person-carries-the-models-turn-and-the-same-reader-reads-the-pasted-answer.md)):
 * a region named by its heading, which turn of how many, what to do, what
 * leaves with the request, the request in a box that cannot be edited,
 * Copy -- on a retry what was wrong, with the whole request beside it --
 * the chat the host names, the answer box, Check this answer, Use it
 * anyway once a paste held no object, and its own live region.
 *
 * It draws the state's `relay` and decides nothing: what a turn shows,
 * when a paste counts and what is said are report-builder-core's and the
 * relay's, so the Angular builder cannot draw them otherwise
 * (formancy.ai 0160). This is the markup, the clipboard, the focus and
 * the text selected. Copy writes the clipboard and tells the editor what
 * it wrote and whether the browser let it; refused, the request box shows
 * what was to be copied, and the text is selected there once it is drawn,
 * for the person to copy by hand. A turn the part has not drawn takes the
 * keyboard to Copy, described by which turn it is; one found waiting when
 * the part was drawn -- a builder switched, a pane shown again -- or drawn
 * before another language hid it leaves the keyboard where the person put
 * it (formancy.ai 0163), by report-builder-core's `relayTurnArrived`. It
 * sends nothing anywhere: the link to the chat is the person's to follow,
 * opened in a new tab, carrying nothing of the request.
 */
import { useEffect, useId, useRef, useState } from 'react'
import type { ReactElement } from 'react'
import { relayTurnArrived } from '@formancy/report-builder-core'
import type { EditorAction, TranslationRelay } from '@formancy/report-builder-core'

export interface RelayProps {
  /** The turn waiting, or null while none does: the part draws this whether or not one waits, so that it knows a turn found from one arriving. */
  readonly relay: TranslationRelay | null
  readonly act: (action: EditorAction) => void
}

/** Whether the browser let the page write `text` to the clipboard: over plain http there is no clipboard, and the call throws. */
async function written(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export function Relay({ relay, act }: RelayProps): ReactElement | null {
  const attemptId = useId()
  const guideId = useId()
  const requestId = useId()
  const answerId = useId()
  const copyButton = useRef<HTMLButtonElement>(null)
  const requestBox = useRef<HTMLTextAreaElement>(null)
  /** The last turn the part drew: the one found waiting when it was drawn, then each that arrived, kept while another language hides it. */
  const last = useRef(relay?.turn)
  const turn = relay?.turn
  useEffect(() => {
    if (!relayTurnArrived(last.current, turn)) return
    last.current = turn
    copyButton.current?.focus()
  }, [turn])
  /**
   * How many copies the browser refused: each draws the builder again, so
   * that the text is selected once the box shows it, a second refusal of
   * the same text among them, which changes nothing of the state.
   */
  const [refusals, setRefusals] = useState(0)
  useEffect(() => {
    if (refusals === 0) return
    requestBox.current?.focus()
    requestBox.current?.select()
  }, [refusals])

  if (relay === null) return null
  const copy = async (text: string): Promise<void> => {
    const copied = await written(text)
    act({ type: 'copyRelay', text, copied })
    if (!copied) setRefusals((count) => count + 1)
  }
  const { copyAll } = relay
  return (
    <section aria-label={relay.heading} data-report-part="relay">
      <span aria-hidden="true">{relay.heading}</span>
      <p id={attemptId}>{relay.attempt}</p>
      <p id={guideId}>{relay.guide}</p>
      <p>{relay.leaves}</p>
      <label htmlFor={requestId}>{relay.request.label}</label>
      <textarea ref={requestBox} id={requestId} data-report-part="relay-request" readOnly rows={6} value={relay.request.value} />
      <button
        ref={copyButton}
        type="button"
        data-report-part="relay-copy"
        aria-describedby={`${attemptId} ${guideId}`}
        onClick={() => void copy(relay.copy.text)}
      >
        {relay.copy.label}
      </button>
      {copyAll === null ? null : (
        <button type="button" onClick={() => void copy(copyAll.text)}>
          {copyAll.label}
        </button>
      )}
      {relay.chat === null ? null : (
        <a href={relay.chat.href} target="_blank" rel="noopener noreferrer">
          {relay.chat.label}
        </a>
      )}
      <label htmlFor={answerId}>{relay.answer.label}</label>
      <textarea
        id={answerId}
        data-report-part="relay-answer"
        rows={6}
        value={relay.answer.value}
        onChange={(event) => act({ type: 'editRelayAnswer', text: event.target.value })}
      />
      <button type="button" aria-disabled={relay.check.available ? undefined : true} onClick={() => act({ type: 'answerRelay' })}>
        {relay.check.label}
      </button>
      {relay.anyway === null ? null : (
        <button type="button" onClick={() => act({ type: 'answerRelay', anyway: true })}>
          {relay.anyway.label}
        </button>
      )}
      <p role="status" aria-label={relay.heading} data-report-part="relay-status">
        {relay.status}
      </p>
    </section>
  )
}
