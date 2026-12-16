/**
 * A model's turn carried by a person
 * ([0087](../../../docs/decisions/0087-in-the-studio-a-person-carries-the-models-turn-and-the-same-reader-reads-the-pasted-answer.md)):
 * for a host whose page may not call a model, the editor's model is a
 * relay, report-ai's `createRelay`, and what a turn shows is decided here
 * -- the request as one text, on a retry what was wrong with the whole
 * request as the second choice, which turn of how many, what leaves with
 * it, and the answer pasted back -- so that both builders draw the same
 * turn and neither decides when a paste counts (0012). The relay decides
 * that, by the reader the run reads every answer with (formancy.ai 0160),
 * and nothing after the paste differs from a host's model.
 *
 * **What leaves, said for each kind.** The sentence is the catalogue's,
 * one for each of report-ai's `REQUEST_KINDS`, chosen here by the kind the
 * run set on the prompt (formancy.ai 0167): `relay-turn.test.ts` checks
 * the request a run builds against a list of what it claims, and pins it
 * beside that list in every language.
 *
 * **A chat is the host's to name**: a link a person opens in a new tab,
 * which the editor never puts a word of the request in. A host that names
 * none gets no link, and the request is copied all the same.
 *
 * What the editor holds of a turn -- what was pasted, what was said, what
 * a refused copy was to write -- is held for that turn alone, so the next
 * starts clean: an answer pasted for one is never offered to the next.
 * Only report-ai's types are taken from it here, so that what
 * report-builder-core calls of report-ai stays the run, its proposal and a
 * stop (`apps/pages/src/limits.test.ts`); the relay is the host's object,
 * and the editor calls its methods.
 */
import type { Relay, RelayTurn, RequestKind } from '@formancy/report-ai'
import { DONE } from './model-actions.js'
import type { EditorOutcome, EditorRefusalCode } from './model-actions.js'
import type { TranslationRelay } from './model-translation.js'
import type { Local } from './state.js'
import type { EditorText, MessageId } from './text.js'

/**
 * Where a person can take the request: a chat the host names, drawn as a
 * link that opens in a new tab. Neither builder names a service, and the
 * link carries nothing of the request: a prompt in an address is a prompt
 * in a history, a log and a referrer (formancy.ai 0160).
 */
export interface RelayChat {
  /** What the link calls the service, set into its words: "Open {name} in a new tab". */
  readonly name: string
  /** Where it opens: an http or https address. */
  readonly href: string
}

/** A model a person carries: the relay a run asks, and the chat it names, if any. */
export interface EditorRelay {
  readonly relay: Relay<RequestKind>
  readonly chat?: RelayChat
}

/** What the editor holds of the turn waiting, for that turn alone. */
export interface HeldRelay {
  readonly turn: RelayTurn<RequestKind>
  /** Which of this editor's turns it is, from 1. */
  readonly id: number
  /** What was typed or pasted into the answer box. */
  readonly answer: string
  /** What the relay's live region says of this turn. */
  readonly said: 'copied' | 'copy-refused' | 'no-object' | null
  /** What a copy the browser refused was to write: the request box shows it, for the person to copy by hand. */
  readonly toCopy: string | null
}

/** Each kind's sentence about what leaves with it: a kind added to `REQUEST_KINDS` does not compile until it has one. */
const LEAVES: { readonly [K in RequestKind]: MessageId } = { translation: 'relay.leaves.translation', change: 'relay.leaves.change' }

const SAID: { readonly [S in NonNullable<HeldRelay['said']>]: MessageId } = {
  copied: 'relay.copied',
  'copy-refused': 'relay.copyRefused',
  'no-object': 'relay.noObject',
}

/**
 * Whether the turn `now` the state shows is one arriving, for a builder
 * that last drew `last`, so that it takes the keyboard to Copy (0087): a
 * number it has not drawn. A builder keeps `last` as the last turn it drew
 * -- the one found waiting when its part was drawn, then each that arrived
 * -- and forgets nothing for a gap with none, another language looked at
 * and back, so that a turn found again is no news and the keyboard stays
 * on the control the person used (formancy.ai 0163). Decided here, so that
 * the two builders cannot move it apart.
 */
export function relayTurnArrived(last: number | undefined, now: number | undefined): boolean {
  return now !== undefined && now !== last
}

/** What leaves with a request of `kind` into `language`, the language's name in the editor's words. */
export function relayLeaves(kind: RequestKind, t: EditorText, language: string): string {
  return t(LEAVES[kind], { language })
}

/** A relay as the host hands it, checked when the editor is made: one that is not report-ai's shape is the host's mistake, refused rather than met by a person later. */
export function relayOf(relay: unknown): Relay<RequestKind> {
  const methods = ['ask', 'waiting', 'subscribe', 'answer'] as const
  if (typeof relay !== 'object' || relay === null || methods.some((name) => typeof (relay as Record<string, unknown>)[name] !== 'function'))
    throw new RangeError('A relay needs ask, waiting, subscribe and answer: report-ai’s createRelay gives one.')
  return relay as Relay<RequestKind>
}

/** An address a link may open: http or https, and nothing a space or a control character would cut. */
const OPENS = /^https?:\/\/[^\s\p{Cc}]+$/iu

/** The chat a host names, checked when the editor is made, or nothing where it names none. */
export function chatOf(chat: unknown): RelayChat | undefined {
  if (chat === undefined) return undefined
  const { name, href } = (typeof chat === 'object' && chat !== null ? chat : {}) as Record<string, unknown>
  if (typeof name !== 'string' || name.trim() === '' || typeof href !== 'string' || !OPENS.test(href))
    throw new RangeError('A chat is a name and an http or https address: the link a person opens in a new tab.')
  return Object.freeze({ name, href })
}

/** The turn as the state shows it, under the language edited, `language` its name in the editor's words. */
export function relayView(held: HeldRelay, chat: RelayChat | undefined, language: string, t: EditorText): TranslationRelay {
  const { turn } = held
  // On a retry the chat holds the briefing and the last answer already: what is copied first is what was wrong, alone.
  const followUp = turn.followUp
  const copied = followUp ?? turn.message
  return {
    turn: held.id,
    heading: t('relay.title'),
    attempt: t('relay.turn', { attempt: turn.prompt.attempt, limit: turn.prompt.limit }),
    guide: t(followUp === undefined ? 'relay.first' : 'relay.retry'),
    leaves: relayLeaves(turn.prompt.kind, t, language),
    request: { label: t('relay.request'), value: held.toCopy ?? copied },
    copy: { label: t(followUp === undefined ? 'relay.copy' : 'relay.copyFollowUp'), text: copied },
    copyAll: followUp === undefined ? null : { label: t('relay.copyAll'), text: turn.message },
    chat: chat === undefined ? null : { label: t('relay.open', { name: chat.name }), href: chat.href },
    answer: { label: t('relay.answer'), value: held.answer },
    check: { label: t('relay.check'), available: held.answer.trim() !== '' },
    anyway: held.said === 'no-object' ? { label: t('relay.anyway'), available: true } : null,
    status: held.said === null ? '' : t(SAID[held.said]),
  }
}

/** What the editor lends a relay's actions: its own state, its one way each of refusing, and what is asked of a run waiting. */
export interface RelayLent {
  local(): Local
  setLocal(next: Partial<Local>): void
  refuse(code: EditorRefusalCode, text: string): EditorOutcome
  /** Nothing where a run waits under the language edited; else the refusal, said as the part says it there. */
  asking(): EditorOutcome | undefined
  /** Runs `run` as one action, what its listeners throw handed to the run in flight, which throws it once it ends, or else thrown at once. */
  heard(run: () => void): void
}

/**
 * The relay's actions over `lent`, for an editor whose model is `held`'s
 * relay, and the subscription that follows its turn: a new turn starts
 * clean, and a turn gone takes what was held of it.
 */
export function relayActions(held: EditorRelay | undefined, lent: RelayLent, t: EditorText) {
  const relay = held?.relay
  let turns = 0
  // The relay tells of each change of its turn: one arriving from the run, one answered, one stopped.
  const unfollow =
    relay === undefined
      ? () => undefined
      : relay.subscribe(() => {
          const turn = relay.waiting()
          if (lent.local().relay?.turn === turn) return
          lent.heard(() => lent.setLocal({ relay: turn === undefined ? null : { turn, id: (turns += 1), answer: '', said: null, toCopy: null } }))
        })

  /** The turn waiting under the language edited, or the refusal. */
  function waiting(): HeldRelay | EditorOutcome {
    const refused = lent.asking()
    if (refused !== undefined) return refused
    const now = lent.local().relay
    return relay === undefined || now === null ? lent.refuse('unavailable', t('relay.nothingWaiting')) : now
  }

  return {
    /** The editor disposed: it no longer follows the relay. */
    dispose: unfollow,

    /** `editRelayAnswer`: what is in the answer box, for the turn waiting; edited, a paste said to hold no object is said no longer. */
    edit(text: string): EditorOutcome {
      const now = waiting()
      if ('ok' in now) return now
      const answer = String(text)
      if (answer === now.answer) return DONE
      lent.setLocal({ relay: { ...now, answer, said: now.said === 'no-object' ? null : now.said } })
      return DONE
    },

    /** `answerRelay`: the answer box handed to the run, which reads it as any model's; `anyway` only once it was found to hold no object. */
    answer(anyway: boolean): EditorOutcome {
      const now = waiting()
      if ('ok' in now) return now
      if (now.answer.trim() === '') return lent.refuse('unavailable', t('relay.noAnswer'))
      if (anyway && now.said !== 'no-object') return lent.refuse('unavailable', t('relay.checkFirst'))
      // A turn the relay no longer holds -- one a host answered from elsewhere and the relay did not say
      // so -- is no turn to answer: the paste would go to whatever it holds now.
      const live = relay as Relay<RequestKind>
      if (live.waiting() !== now.turn) return lent.refuse('unavailable', t('relay.nothingWaiting'))
      // The relay decides whether it counts, by the reader the run reads it with: a paste that caught a
      // chat's sentence and not its code block costs a paste, not an attempt (formancy.ai 0160).
      const answered = live.answer(now.answer, anyway ? { anyway: true } : {})
      if (answered === 'nothing-waiting') return lent.refuse('unavailable', t('relay.nothingWaiting'))
      if (answered === 'no-object') {
        // Said by the relay's own live region, beside Use it anyway, and not again by the editor's.
        lent.setLocal({ relay: { ...now, said: 'no-object' } })
        return { ok: false, code: 'no-object', message: t('relay.noObject') }
      }
      return DONE
    },

    /**
     * `copyRelay`: what Copy wrote, and whether the browser let it. Refused,
     * the request box shows what it was to write, for the person to copy by
     * hand. A text no turn waiting copies -- a clipboard that answered after
     * its turn went -- changes nothing and is said nowhere: the person has
     * moved on from it.
     */
    copied(text: string, copied: boolean): EditorOutcome {
      const now = lent.local().relay
      if (now === null || (text !== now.turn.message && text !== now.turn.followUp)) return { ok: false, code: 'not-found', message: t('relay.notThisTurn') }
      const shown = waiting()
      if ('ok' in shown) return shown
      lent.setLocal({ relay: { ...shown, said: copied === true ? 'copied' : 'copy-refused', toCopy: copied === true ? null : text } })
      return DONE
    },
  }
}
