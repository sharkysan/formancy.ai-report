# @formancy/report-ai

Formancy Report's requests of a model, and the turn they run on. A model
is asked for two things. **The words a report's language lacks**, whose
answer becomes one batch of report-core commands, every entry of which the
format and the compiler have accepted before a person sees it
([0085](../../docs/decisions/0085-a-model-is-asked-only-for-the-words-a-language-lacks-and-its-answer-is-one-batch-held-to-the-format-and-the-compiler-before-a-person-sees-it.md)):
report-builder-core holds it for a person to review word by word and
apply as one undo step
([0086](../../docs/decisions/0086-a-person-reviews-a-models-translation-word-by-word-in-either-builder-and-applies-what-they-accepted-as-one-undo-step.md)),
which both builders draw. And **the commands of a change a person
describes in words**, each held in order to the registry, the validator
and the compiler, none that changes whom a payment reaches or a signature
is asked of
([0095](../../docs/decisions/0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md)),
which report-builder-core holds for a person to review row by row and
both builders draw. Such a change is also **the fix of a problem
report-core finds**, asked with report-core's own sentence and judged by
report-core diagnosing again
([0097](../../docs/decisions/0097-a-problem-report-core-finds-is-fixed-by-a-model-as-a-described-change-asked-only-where-its-place-is-shown-and-shown-only-where-its-rows-leave-it-gone-and-nothing-new.md)),
which no builder asks for yet. The turn underneath -- ask, read the JSON object
the answer holds, ask again with the latest complaint, let a person stop
the run, let the model decline, and let a person carry the turn by hand --
is formancy's own, which `@formancy/builder-core` does not export and types
with formancy's three requests, held here in formancy's shapes and names
until formancy releases one other products may brief
([0083](../../docs/decisions/0083-the-models-turn-is-held-in-report-ai-in-formancys-shapes-until-formancy-releases-one-other-products-may-brief.md)).
No framework, no Node, no DOM and no network: ES2023's library and no
`@types/node`.

## Translate a language's missing words

The model is the host's, asked through the host's server, here
`myServer`: `askThrough` sends it the request's kind, its user part and
the digest of the briefing the page reads the answer against, never the
briefing itself, which the server writes from `modelBriefing` by the kind.

```ts
import { askThrough, proposeTranslation, translateMissing } from '@formancy/report-ai'
import type { TranslationProposal, TranslationResult } from '@formancy/report-ai'

const ask = askThrough(myServer) // complete sends { kind, user, briefing } to the host's server
const run: TranslationResult = await translateMissing(ask, session.document(), 'fr-CH')
if (!run.ok) throw new Error(`the run ended ${run.ended}`)
const proposal: TranslationProposal = proposeTranslation(session.document(), run.answer)
const batch = { command: 'batch', args: [proposal.rows.map((row) => row.step)] } as const
const applied = session.apply(batch, { expectedHash: proposal.expectedHash, label: 'Translate into French' })
```

- **Only what the language lacks is asked**: exactly what report-core's
  `languageDiagnostics` names `word-missing`, each under a key of the
  request's own (`w1`, `e1`), with up to three places it stands in, and an
  expression with the type it gives and the members it reads; beside them
  the language's words so far that the report still holds. At most
  `MAX_BATCH_COMMANDS` entries a turn, and no more than the language has
  room for under `MAX_WORDS`; the rest is `later`, and a list with no room
  left is named in `noRoom`, in the request and in the answer. `translationRequest` takes a report and a locale, so no data,
  parameter value, asset or font can reach it.
- **What says where to pay is never sent.** A word or an expression standing
  in the payment part, or beside an account the page prints, is `forPerson`,
  for a person to write, and none of the language's words so far that stand
  there is sent either; and an account a translation writes is refused
  ([0131](../../docs/decisions/0131-a-word-beside-an-account-is-a-persons-in-every-language-and-no-translation-writes-an-account.md)). The rule is
  report-core's `missingWords`, which report-mcp's verdict for an agent's
  own model reads too, so its translate prompt leaves the same words to a
  person. Nor is any
  string report-spec's `NOT_WORDS` names but the ids and kinds a place is
  told by: no condition, no parameter's value, no dataset's label, no QR
  code's content, no e-invoice.
- **The answer is `{ into, words: { key: text }, expressions: { key:
  source } }`**, read back by key to the source the request held. Asked
  again, with that problem alone, are an answer that holds no object, one
  for another language or that names none, a member that is no object of
  strings, and a decline with no reason. A key nobody asked is dropped and
  listed; a text left blank is still missing.
- **`proposeTranslation` holds the answer before anything is shown**,
  against the report as it stands: an entry is kept only where its word is
  still missing, so a word a person translated meanwhile is never
  overwritten and a word whose text changed is dropped, and what the
  language has no room for is dropped too; each text is held to report-spec's
  `refusedCharacter`, an expression's escapes as CEL decodes them, and a
  word to its source's white space at either end, then the batch's report
  to the validator through `tryEdit`, then to `languageDiagnostics`, and an
  entry an error or a new diagnostic stands at is refused with that
  sentence, the rest kept. Its `rows` are one batch, and so is any subset of them,
  applied with `expectedHash`, which the session refuses as
  `stale-document` once the report moved; read again on the report as it
  stands, the same answer is a proposal again, with no new turn.
- **Bounds.** `MAX_MODEL_REQUEST_BYTES` bounds a turn's body,
  `{ kind, user, briefing }` as JSON, as `askThrough` hands it to
  `complete`: a request whose longest turn is past it is refused before
  anything is asked, and `askThrough` refuses a body past it, a prompt not
  briefed as report-ai briefs its kind, and a kind `REQUEST_KINDS` does
  not hold, before `complete` is called. A host that sends the object as
  JSON, as it is, sends a body no longer than the bound.
- **What a host's server owes.** It writes the system part from
  `modelBriefing` by the kind, reads none a page sent, and refuses a
  digest that is not `briefingDigest` of its own briefing. Report's own
  server does
  ([0084](../../docs/decisions/0084-a-model-is-asked-through-the-host-and-reports-server-asks-the-completer-its-embedder-gives-under-the-briefing-it-writes.md)),
  and `@formancy/report-client`'s `completeModel` is a `complete` that
  asks it: `askThrough(reports.completeModel)`. A host's own server owes
  the same, and nothing in this package holds it to that.

The install gate runs the example's lines from the packed package
(`scripts/install-fixture/translation.ts`).

## Ask for a change described in words

The same host, the same server and the same route, under a briefing of
the change's own: the person's words, what they selected, and the report
as the model may change it.

```ts
import { askForChange, askThrough, proposeChange } from '@formancy/report-ai'
import type { ChangeProposal, ChangeResult } from '@formancy/report-ai'

const ask = askThrough(myServer)
const run: ChangeResult = await askForChange(ask, session.document(), 'Make the title larger and the amounts wider.', {
  component: 'positions',
  column: 'amount',
})
if (!run.ok) throw new Error(`the run ended ${run.ended}`)
const proposal: ChangeProposal = proposeChange(session.document(), run.answer)
const batch = { command: 'batch', args: [proposal.rows.map((row) => row.step)] } as const
const applied = session.apply(batch, { expectedHash: proposal.expectedHash, label: 'Change the report as described' })
```

- **What is asked is the report's layout.** `changeRequest` takes the
  report, the description and what is selected, and nothing else: its
  title, its language, its page, styles, aggregates and every component
  and column whole, but an EPC QR code and a QR code, each shown by what
  places it alone; each field and parameter by id, type and label, each
  asset by id and media type; and, by their presence alone, the payment
  part, the e-invoice's kind and the languages it declares. No data, no
  parameter's default, no digest, no translation's word, no payment
  term. A description that is blank or longer than `MAX_TEXT_LENGTH` is
  refused before anything is asked.
- **Every string in which report-spec's detector finds an account is
  withheld whole**, replaced by `ACCOUNT_MARKER`: a string as it is, a
  list of runs as its literal runs and its expressions' literals print
  together, and an expression by its literals. The detector reads through
  spaces and look-alikes, so the string as written has no place to cut a
  token at. Each string is read within report-spec's
  `MAX_ACCOUNT_READINGS`, and past it withheld unread; a request whose
  strings together are past `MAX_REQUEST_READINGS` is refused as
  `accounts-unread`. What prints otherwise than its literals read -- an
  expression that computes, or that chooses among literals that hold a
  digit, and every run of a list that prints one -- is withheld unread
  by report-core's `printedText`, the rule its reach reads a component
  by; a condition, which prints nothing, is read by its literals. An
  account the detector misses of a string alone is still withheld where
  the request's strings that may be pieces of one, joined, hold it, or
  where a string holds a country prefix and a digit run (0149). An
  account in an image, and a non-IBAN with no country prefix, still
  reach the model where that join holds none.
- **The answer is `{ steps: [ { command, args } ] }`**, at most
  `MAX_CHANGE_STEPS` steps. Asked again, with that problem alone, are an
  answer that holds no object, no list of steps, an empty one, one too
  long, and a decline with no reason; what a step holds is the proposal's
  to hold.
- **`proposeChange` holds each step in order** on the report the steps
  kept before it left, and refuses one alone, where it is: a command
  `CHANGE_COMMANDS` does not offer, with its group's reason -- the data a
  host hands over, assets, the payment part's and the e-invoice's
  commands, the languages, a whole document and a batch inside the
  batch; one its command refuses, in report-core's words; one that leaves
  a report the validator refuses, in its sentence; one that, with every
  step kept before it, changes whom a payment reaches or a signature is
  asked of, by report-core's `reachChanges`; one that writes a character
  a report does not print, by the translation's rule; and one that gives
  an error the report did not, but a declared language's missing word,
  which is counted in `languages`. A new warning is kept on its row. A
  step that stood on a refused one is refused in its own words. The
  `rows` are one batch against `expectedHash`; held again by
  `holdChange` without a row, a row that stood on it falls, said.

The install gate runs a change from the packed package
(`scripts/install-fixture/change.ts`).

## Fix a problem the designer found

A problem report-core diagnoses is fixed as such a change: its
description is report-core's own sentence and where the problem stands,
and what it selects is the problem's component and column
([0097](../../docs/decisions/0097-a-problem-report-core-finds-is-fixed-by-a-model-as-a-described-change-asked-only-where-its-place-is-shown-and-shown-only-where-its-rows-leave-it-gone-and-nothing-new.md)).

```ts
import { askForChange, askThrough, fixRequest, fixVerdict, proposeChange } from '@formancy/report-ai'
import type { ChangeProposal, ChangeResult, FixRequesting, FixVerdict } from '@formancy/report-ai'

const made: FixRequesting = fixRequest(session.document(), problem)
if (!made.ok) throw new Error(`no fix is offered: ${made.refusal.reason}`)
const ask = askThrough(myServer)
const run: ChangeResult = await askForChange(ask, session.document(), made.request.description, made.request.selected)
if (!run.ok) throw new Error(`the run ended ${run.ended}`)
const proposal: ChangeProposal = proposeChange(session.document(), run.answer)
const verdict: FixVerdict = fixVerdict(session.document(), proposal.after, problem)
if (!verdict.fixed) throw new Error(`the answer does not fix the problem: ${verdict.why}`)
const batch = { command: 'batch', args: [proposal.rows.map((row) => row.step)] } as const
const applied = session.apply(batch, { expectedHash: proposal.expectedHash, label: 'Fix the problem' })
```

- **A fix is offered by its code and its place.** `FIX_CODES` decides
  every code report-core has: an expression the compiler refuses, a cycle
  among aggregates, a total rounded twice, a rounding with no places and
  a total over every row are offered; an e-invoice's, the QR-bill's, a
  language's, an asset's, the data's and a person's choice -- a style or
  an aggregate unused, a text or a body empty -- are not, each group with
  its reason in `NOT_FIXABLE`. An offered problem is refused, by
  `fixRefusal`, where it names a language; where report-core's sentence,
  the compiler's hint or its component's or column's id holds an account,
  each read alone as the request reads each of its strings, since the
  description is sent as written; where the change request is refused;
  and where the value at its pointer in the request's `report` is not the
  value the report holds there, which is what keeps the payment part, the
  e-invoice's terms, a code's content, a string withheld for an account
  and an expression that computes from a fix.
- **The description is report-core's**, in model-facing English:
  `fixDescription` writes what to do, the sentence, the compiler's hint
  where it gives one, and where -- the pointer, the component and column,
  and the expression's characters. Asked under the change's briefing,
  through the change's route, a fix is a change to the host's server; no
  model's words explain it.
- **`fixVerdict` diagnoses the report the rows leave**: fixed where it
  gives the problem no more -- none of the identity `proposeChange` holds
  a step by, its code, its component and column and its sentence, or
  none of its code at its aggregate, by id, where it has no component,
  since the rows may move an aggregate among the rest -- and nothing new
  by that identity, but a language's missing or unused word, which it
  lists; otherwise still there, or the diagnostic it gives.
  report-core gives every expression of a component one subject, so the
  sentence tells the problem from another of its code there; where one
  subject gives the same sentence twice, a fix of one is still there. A
  fix may remove what the problem was in, and is then fixed.
- **`fixProblemIn` follows the problem** into a report that moved under
  it -- edited, undone or redone while the model answered -- found again
  as the verdict finds it, at its pointer there, or undefined where the
  report gives it no more: what a builder holds a fix by, so that the
  verdict is asked of the report as it stands. Both builders offer Fix
  beside a problem in their Problems list, through report-builder-core.

The install gate runs a fix from the packed package
(`scripts/install-fixture/fix.ts`).

## Ask a model

A request can be the host's own too: what it is called, the briefing, the
request, and the check its answer is held to. The model is the host's: its
backend and its key, here `myBackend`.

```ts
import { askChecked, createStop } from '@formancy/report-ai'
import type { AskModel, Checkable, Verdict } from '@formancy/report-ai'

const ask: AskModel = (prompt, turn) => {
  const controller = new AbortController()
  turn.onCancel(() => controller.abort())
  return myBackend(prompt.system, prompt.user, controller.signal)
}
const check = (answer: Checkable): Verdict<object, string> =>
  answer?.kind === 'object' ? { ok: true, value: answer.value } : { ok: false, problem: 'Answer with one JSON object.' }
const build = (latest: string | undefined) => ({
  kind: 'example',
  system: 'the briefing',
  user: latest === undefined ? 'the request' : `the request\n\n${latest}`,
})

const stop = createStop() // a Stop button calls stop.stop()
const asked = await askChecked(ask, build, check, { stop })
if (!asked.ok) throw new Error(`the run ended ${asked.ended}: ${asked.reason ?? 'no reason'}`)
```

- **A run ends one of six ways**, and only the first is a success: an
  answer passed; every attempt was used, three by default; the person
  stopped it; the host could not ask its model, its error's words the
  reason; the model was answering another request (`ModelBusyError`); or
  the model declined, `{"declined": "<why>"}` by `@formancy/spec`'s
  `DECLINE_KEY`, which ends the run on its turn. It resolves on every
  ending, a host's error included, and never rejects for anything the
  host's model does; a `build` or a `check` that throws rejects it.
- **Only the latest complaint** is handed to `build`; a prompt says which
  turn it is, `attempt`, of how many, `limit`.
- **A stop ends the run at once**, whether or not the host listens to
  `turn.onCancel`, and an answer that arrives after it is never held.
- **`readAnswer`** finds the object in a code fence, in the text, or
  between the outermost braces, and nothing looser; `declinedAnswer(reason)`
  is the text a host answers with when its model's service refuses a
  request.
- **`createRelay()`** is an `AskModel` a person carries: `waiting()` holds
  the turn and `relayMessage(prompt)` the text to copy, and `answer(text)`
  takes the paste, keeping the turn waiting where it holds no object unless
  sent `{ anyway: true }`. One turn at a time; a stop clears it. Given to
  report-builder-core's editor as its model, `{ relay, chat? }`, both
  builders draw the turn and the Studio gives one to each starter's editor
  ([0087](../../docs/decisions/0087-in-the-studio-a-person-carries-the-models-turn-and-the-same-reader-reads-the-pasted-answer.md)).

Every name and shape of the turn is formancy 0.21.0's, its
`AuthoringPrompt` named `ModelPrompt` and generic over the kind, and
`src/turn/against-formancy.test.ts` holds them to that release. The install
gate runs the example's lines from the packed package
(`scripts/install-fixture/model-turn.ts`). It depends on `@formancy/spec`
at exactly 0.21.0, on report-spec and report-core, and on `@noble/hashes`
at exactly 2.4.0, for a briefing's digest and a request's bytes. The
package declares the source-available licence, in `LICENSE.md`.
