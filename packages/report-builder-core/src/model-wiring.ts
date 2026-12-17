/**
 * The editor's model, wired once for every kind of request it asks
 * (0086, 0087, 0095, 0097): the model a host gave, checked as the editor
 * is made; a model's translation of the language edited and a change a
 * person describes in words, a problem's fix among them, each lent the
 * other's refusal, so that an
 * editor holds one run and one held review, whatever their kind (0095's
 * decision 7); a relay's turn, followed for whichever run waits on it; and
 * the actions, the views and the two runs the editor hands on. Apart from
 * `editor.ts` because a model's wiring changes for reasons of its own.
 *
 * What the editor's listeners throw as a relay's turn arrives, which no
 * action of the editor's calls, is kept for the run in flight, which
 * throws it once it ends, or thrown at once with none in flight.
 */
import type { AskModel, Relay, RequestKind } from '@formancy/report-ai'
import type { Command, CommandOutcome, Refusal } from '@formancy/report-core'
import { fixOffers } from './change-fix.js'
import type { FixOffers } from './change-fix.js'
import { changeActions } from './change-review.js'
import type { Selection } from './model.js'
import type { EditorAction, EditorOutcome, EditorRefusalCode } from './model-actions.js'
import type { ChangeState } from './model-change.js'
import type { TranslationState } from './model-translation.js'
import { chatOf, relayActions, relayOf, relayView } from './relay-turn.js'
import type { RelayChat } from './relay-turn.js'
import type { Derived, Local } from './state.js'
import { translationActions } from './translation-review.js'
import type { HeldTranslation } from './translation-review.js'
import type { TranslationWords } from './translation-words.js'

/**
 * A model the editor may ask for the words a language lacks (0086), and
 * for a change a person describes in words (0095): the host's own `ask` --
 * report-ai's `askThrough` over the host's server, or any other -- or a
 * relay, report-ai's `createRelay`, whose turn a person carries to a chat
 * of their own, the editor showing the turn, and the chat the host names,
 * if any (0087).
 */
export type EditorModel = { readonly ask: AskModel<RequestKind> } | { readonly relay: Relay<RequestKind>; readonly chat?: RelayChat }

/** The model as the editor holds it: what a run asks, and, for a relay, the relay and its chat. */
export interface HeldModel {
  readonly ask: AskModel<RequestKind>
  readonly relay?: Relay<RequestKind>
  readonly chat?: RelayChat
}

/**
 * The model a host gave, checked when the editor is made: one with no
 * `ask`, a relay that is not report-ai's shape, a chat that is no link, or
 * both an `ask` and a relay, is the host's mistake, refused rather than
 * met by a person later.
 */
export function modelOf(model: EditorModel | undefined): HeldModel | undefined {
  if (model === undefined) return undefined
  if (typeof model === 'object' && model !== null && 'relay' in model) {
    if ('ask' in model) throw new RangeError('A model is an ask or a relay, not both: the editor asks the one it is given.')
    const relay = relayOf(model.relay)
    const chat = chatOf(model.chat)
    return { ask: relay.ask, relay, ...(chat === undefined ? {} : { chat }) }
  }
  if (typeof model?.ask !== 'function')
    throw new RangeError('A model needs an ask function: the editor asks it for the words a language lacks, and for a change described in words.')
  return { ask: model.ask }
}

/** Why Ask takes no run now: the sentence, and whether it is busy with a run or a review or unavailable altogether. */
export interface Refused {
  readonly code: Extract<EditorRefusalCode, 'unavailable' | 'busy'>
  readonly message: string
}

/** What the editor lends a model's actions: its document and its own state, and its one way each of acting, committing and refusing. */
export interface EditorLent {
  current(): Derived
  local(): Local
  setLocal(next: Partial<Local>): void
  announce(text: string): Partial<Local>
  refuse(code: EditorRefusalCode, text: string, refusal?: Refusal): EditorOutcome
  /** Applies `command` as one step labelled `label`, refused as `stale-document` where the report's hash is not `expectedHash`. */
  commit(command: Command<object>, label: string, expectedHash: string): CommandOutcome
  /** The session's `reportHash` of the report as it stands: what a proposal is bound to. */
  hash(): string
  /** Runs `run` as one action, listeners told once when it is done; what was thrown on the way is added to `errors`. */
  act<T>(run: () => T, errors: unknown[]): T | undefined
  raise(errors: readonly unknown[]): void
  disposed(): boolean
  /** Selects `selection` and shows the properties, where a model's parts stand: what a problem's Fix does before it asks (0097). */
  show(selection: Selection | null): void
}

/** What each kind's actions are lent: the editor's, the other kind's refusal, and where its run keeps what a turn's arrival throws. */
export interface ModelLent extends EditorLent {
  /** Why the other kind keeps this one's Ask from a run now: its run waiting or its review held. */
  busy(): Refused | undefined
  /** The run in flight keeps in `errors` what the editor's listeners throw as its turn arrives, until `heard`. */
  hear(errors: unknown[]): void
  heard(errors: unknown[]): void
}

/** A model's action, by its type. */
type ModelActionType =
  | 'stopTranslation'
  | 'acceptTranslation'
  | 'acceptAllTranslations'
  | 'applyTranslation'
  | 'discardTranslation'
  | 'reviewTranslationAgain'
  | 'editChangeDescription'
  | 'stopChange'
  | 'acceptChange'
  | 'acceptAllChanges'
  | 'applyChange'
  | 'discardChange'
  | 'reviewChangeAgain'
  | 'editRelayAnswer'
  | 'answerRelay'
  | 'copyRelay'

/** The handlers of a model's actions, one for each, as the editor's `dispatch` runs them. */
export type ModelHandlers = { readonly [T in ModelActionType]: (action: Extract<EditorAction, { readonly type: T }>) => EditorOutcome }

/** The editor's model over `editor`, from what the host gave, `given`, in `words`. */
export function modelActions(given: EditorModel | undefined, editor: EditorLent, words: TranslationWords) {
  const model = modelOf(given)
  /** Where what the editor's listeners throw as the run in flight's turn arrives is kept, for it to throw once it ends. */
  let hearing: unknown[] | undefined
  const lent = (busy: () => Refused | undefined): ModelLent => ({
    ...editor,
    busy,
    hear(errors) {
      hearing = errors
    },
    heard(errors) {
      if (hearing === errors) hearing = undefined
    },
  })
  const translating = translationActions(
    model,
    lent(() => changing.busy()),
    words,
  )
  const changing = changeActions(
    model,
    lent(() => translating.busy()),
    words,
  )
  /** Which problems are offered Fix, asked once a report (0097). */
  const offers = fixOffers()
  /** A relay's turns, followed for the run waiting: the change's, or the translation's under the language edited (0087). */
  const relaying = relayActions(
    model?.relay === undefined ? undefined : { relay: model.relay },
    {
      local: () => editor.local(),
      setLocal: (next) => editor.setLocal(next),
      refuse: (code, text) => editor.refuse(code, text),
      asking: () => (changing.asking() ? undefined : translating.asking()),
      heard(run) {
        const errors = hearing ?? []
        editor.act(run, errors)
        if (hearing === undefined) editor.raise(errors)
      },
    },
    words.t,
  )

  const handlers: ModelHandlers = {
    stopTranslation: () => translating.stop(),
    acceptTranslation: (action) => translating.accept(action.key, action.accepted),
    acceptAllTranslations: () => translating.acceptAll(),
    applyTranslation: () => translating.apply(),
    discardTranslation: () => translating.discard(),
    reviewTranslationAgain: () => translating.reviewAgain(),
    editChangeDescription: (action) => changing.describe(action.text),
    stopChange: () => changing.stop(),
    acceptChange: (action) => changing.accept(action.key, action.accepted),
    acceptAllChanges: () => changing.acceptAll(),
    applyChange: () => changing.apply(),
    discardChange: () => changing.discard(),
    reviewChangeAgain: () => changing.reviewAgain(),
    editRelayAnswer: (action) => relaying.edit(action.text),
    answerRelay: (action) => relaying.answer(action.anyway === true),
    copyRelay: (action) => relaying.copied(action.text, action.copied),
  }

  return {
    handlers,
    askTranslation: () => translating.ask(),
    askChange: () => changing.ask(),
    askFix: (key: string) => changing.fix(key),

    /**
     * What the state shows of each kind, the turn a person carries in the
     * part whose run waits on it, and which problems are offered Fix --
     * none without a model -- available while neither kind's run waits or
     * review is held.
     */
    view(derived: Derived): { readonly translation: TranslationState | null; readonly change: ChangeState | null; readonly fixes: FixOffers | null } {
      const { translation, relay } = editor.local()
      const turn = relay === null || !changing.asking() ? null : relayView(relay, model?.chat, derived.edited.name, words.t)
      const fixes = model === undefined ? null : { offered: offers(derived), available: changing.busy() === undefined && translating.busy() === undefined }
      return { translation: translating.view(derived, translation, relay), change: changing.view(derived, turn), fixes }
    },

    /** What a translation held comes to once the session changed (`translationActions`' `followed`). */
    followed: (held: HeldTranslation | null, declared: (tag: string) => boolean) => translating.followed(held, declared),

    /** The run in flight forgotten for a language removed, once the state no longer holds it. */
    removed: () => translating.removed(),

    /** The editor disposed: each kind's run in flight forgotten, its model told, and the relay no longer followed. */
    dispose() {
      try {
        translating.dispose()
        changing.dispose()
      } finally {
        relaying.dispose()
      }
    },
  }
}
