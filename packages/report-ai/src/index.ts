// The model's turn, in formancy's shapes and names until formancy releases one
// other products may brief (0083): ask, read, ask again, stop, decline.
export { askChecked, createStop, declinedAnswer, ModelBusyError, readAnswer } from './turn/ask.js'
export type { AskModel, AskOptions, Asked, AskTurn, Checkable, ModelPrompt, Reading, Stop, Verdict } from './turn/ask.js'

// A person carrying the turn: the request copied out, the answer pasted back.
export { createRelay, relayMessage } from './turn/relay.js'
export type { Relay, RelayAnswer, RelayTurn } from './turn/relay.js'

// The requests Report makes of a model, the briefing each is asked under, and
// the bound a turn's request is held to; a host's server asked through its
// own `complete` (0085).
export { briefingDigest, isRequestKind, modelBriefing, REQUEST_KINDS } from './kinds.js'
export type { RequestKind } from './kinds.js'
export { MAX_CHANGE_STEPS, MAX_MODEL_REQUEST_BYTES, requestBytes } from './limits.js'
export { askThrough } from './ask-through.js'
export type { Complete, ModelCompletion, ModelRequest } from './ask-through.js'
export { heldModelUser } from './held-user.js'
export type { HeldUser } from './held-user.js'

// A language's missing words: asked for, read back by key, and held to the
// format and the compiler as one batch before a person sees it (0085).
export { MAX_PLACES, translationRequest } from './translation/request.js'
export type { AskedEntry, EntryKind, TranslationRequest, TranslationRequesting } from './translation/request.js'
export { TRANSLATION_COMPLAINTS, translationBriefing } from './translation/briefing.js'
export type { TranslationProblem, TranslationProblemKind } from './translation/briefing.js'
export { checkTranslation, translateMissing } from './translation/reader.js'
export type { NotAsked, TranslationAnswer, TranslationResult, WrittenEntry } from './translation/reader.js'
export { proposeTranslation } from './translation/proposal.js'
export type { DroppedEntry, DropReason, RefusalReason, RefusedEntry, TranslationProposal, TranslationRow } from './translation/proposal.js'

// A change a person describes in words: asked for as report-core commands
// over the report's layout, every account its words hold withheld, and each
// step held in order -- offered, its command, the validator, whom it
// reaches, its characters, its diagnostics -- and refused alone (0095).
export { CHANGE_COMMANDS, NOT_OFFERED } from './change/commands.js'
export type { NotOffered, OfferedCommand } from './change/commands.js'
export { ACCOUNT_MARKER, MAX_REQUEST_READINGS } from './change/withheld.js'
export { changeRequest } from './change/request.js'
export type { ChangeRefusal, ChangeRequest, ChangeRequesting, ChangeSelection } from './change/request.js'
export { CHANGE_COMPLAINTS, changeBriefing } from './change/briefing.js'
export type { ChangeProblem, ChangeProblemKind } from './change/briefing.js'
export { askForChange, checkChange } from './change/reader.js'
export type { ChangeAnswer, ChangeResult, ChangeStep } from './change/reader.js'
export { holdChange, proposeChange } from './change/proposal.js'
export type { ChangeProposal, ChangeRefusalReason, ChangeRow, LanguageLack, RefusedStep, StepRefusal } from './change/proposal.js'

// A problem report-core finds, fixed by a model as such a change: offered by
// its code and where the request shows its place as the report holds it,
// asked with report-core's own sentence, and judged by diagnosing the report
// its rows leave (0097).
export { FIX_CODES, fixDescription, fixProblemIn, fixRefusal, fixRequest, fixVerdict, NOT_FIXABLE } from './change/fix.js'
export type { FixRefusal, FixRequesting, FixVerdict, NotFixable } from './change/fix.js'
