/**
 * `missing_words` and `propose_translation`: a coding agent asked for the
 * words a report's language lacks as report-ai asks a builder's model, and
 * its answer read by report-ai's own reader into the batch `apply_commands`
 * takes (0085, 0088).
 *
 * The agent and the builders' model are asked the same thing and read the
 * same way. report-ai's `translationRequest` makes the request -- what
 * report-core says the language lacks, under keys of the request's own,
 * each where it stands and an expression with the type it gives and what
 * it reads, and the language's words so far -- and refuses one past
 * `MAX_MODEL_REQUEST_BYTES`, the rule the builders meet; its briefing is
 * answered beside it with its digest, as the builders' model is sent it on
 * every turn. An answer is read by report-ai's `readAnswer` and
 * `checkTranslation` against that request, and held by its
 * `proposeTranslation` to the characters a report prints, the validator and
 * the compiler, into one batch against the report's hash. Nothing here
 * asks a model, judges an entry a second way or writes a sentence of the
 * briefing's: the agent is the model, its turns are its client's, and
 * every verdict is report-ai's.
 *
 * **The request is made again, never kept.** A key is a place in the
 * request's own list, so an answer read against the request of another
 * report would land each text on another word, and the format and the
 * compiler would accept every one. So `propose_translation` takes the hash
 * `missing_words` answered, and refuses a report that is not that one, as
 * `apply_commands` refuses a stale edit: what a builder holds in memory
 * between the request and the answer, a call holds by the hash.
 *
 * **missing_words answers every request report-ai sends a model whole.**
 * No bound refuses it: what it answers is report-ai's request, which
 * report-ai holds to `MAX_MODEL_REQUEST_BYTES`, and beside it only what the
 * format bounds -- a payment-part word named by its first `MAX_PLACES`
 * places and a count of the others -- all of it made by one builder,
 * `wordsAnswer`, so that `translation.test.ts` can prove that every answer
 * the format allows fits the line the client's stdio transport reads.
 */
import { briefingDigest, checkTranslation, MAX_PLACES, proposeTranslation, readAnswer, translationRequest } from '@formancy/report-ai'
import type { TranslationAnswer, TranslationProblem, TranslationProposal, TranslationRequest } from '@formancy/report-ai'
import { reportHash, validateReport } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import { bytesOf, invalid, MAX_ANSWER_BYTES, plural } from './tools.js'
import type { ToolResult } from './tools.js'

/** What the translation's tools refuse of the call itself; an answer report-ai's reader does not read is refused by its `TranslationProblemKind`. */
export const TRANSLATION_REFUSALS = [
  /** A language the report's translations do not declare, its own among them: report-core's code for a translation that is not there. */
  'not-found',
  /** A request whose longest turn is past `MAX_MODEL_REQUEST_BYTES`: report-ai's code, which a builder's model is never asked past either. */
  'request-too-large',
  /** A report that is not the one whose request the answer answers, or a hash that is no string: report-core's code for an edit made against another report. */
  'stale-document',
  /** A proposal whose data is past `MAX_ANSWER_BYTES`: its texts are the agent's, which no request bounds. */
  'answer-too-large',
] as const
export type TranslationRefusal = (typeof TRANSLATION_REFUSALS)[number]

/** A refusal of the call's own, as an answer: its code, its sentence, what to do, and what it names. */
function refusedHere(code: TranslationRefusal, message: string, then: string, more: Record<string, unknown> = {}): ToolResult {
  return { ok: false, summary: `Refused, ${code}: ${message}. ${then}`, data: { refusal: { code, message, ...more } } }
}

/**
 * `result`, where its data is within `max` bytes as JSON; past it, refused
 * whole, `then` saying what to do, and nothing of it cut. Exported for its
 * tests, which hold it at the bound and one byte past it.
 */
export function withinAnswer(result: ToolResult, then: string, max = MAX_ANSWER_BYTES): ToolResult {
  const bytes = bytesOf(result.data)
  if (bytes <= max) return result
  return refusedHere('answer-too-large', `the answer is ${String(bytes)} bytes as JSON, past the ${String(max)} it may have`, then, { bytes, max })
}

/** A report the validator accepts, and the request report-ai makes of it for a language; or the answer that refuses them. */
type Requested = { readonly report: ReportDefinition; readonly request: TranslationRequest } | { readonly refused: ToolResult }

/** What to do where a language is too much for one request or one answer: what a builder's person does, a few words by hand. */
const BY_HAND = (language: string): string => `Translate some of the word-missing validate_report lists under ${language} with apply_commands, and ask again.`

/**
 * `report` judged by the validator, held to the hash `held` names where a
 * proposal gives one -- any value, since a library's caller is held to it
 * as the tool's schema holds an agent, and one that is no string names no
 * report -- and asked for `language` by report-ai's `translationRequest`,
 * the builders' own; a language the report declares no translation into,
 * and a request past report-ai's bound, refused, since no model is asked
 * for either.
 */
function requested(report: unknown, language: string, held?: { readonly expectedHash: unknown }): Requested {
  const validation = validateReport(report)
  if (!validation.valid) return { refused: invalid(validation.errors, 'The document') }
  const valid = validation.report
  // The hash of the report as given is not answered: the obvious retry with it would disarm the check, as apply_commands' stale refusal says (0088).
  if (held !== undefined && (typeof held.expectedHash !== 'string' || reportHash(valid) !== held.expectedHash)) {
    const then =
      'Nothing was proposed: a key names an entry of that request alone. Call missing_words on the report you mean to translate, and answer the request it gives.'
    return { refused: refusedHere('stale-document', 'the report given is not the one whose request the hash names', then) }
  }
  if (!(valid.translations ?? []).some(({ locale }) => locale === language)) {
    const own = language === valid.locale
    const message = `the report declares no translation into ${JSON.stringify(language)}${own ? ": it is the report's own language, whose words are edited where they stand" : ''}`
    const then = own
      ? 'Nothing is asked.'
      : `Nothing is asked: add the language first, with apply_commands and { "command": "addLanguage", "args": [${JSON.stringify(language)}] }.`
    return { refused: refusedHere('not-found', message, then) }
  }
  const made = translationRequest(valid, language)
  if (!made.ok) {
    const { bytes, max } = made
    const message = `the request for what ${language} lacks is ${String(bytes)} bytes as JSON in its longest turn, past MAX_MODEL_REQUEST_BYTES, ${String(max)}, as report-ai measures a builder's model's`
    const then = `Nothing is asked: its words, or the ids of the places they stand in, are too long for one turn. ${BY_HAND(language)}`
    return { refused: refusedHere('request-too-large', message, then, { bytes, max }) }
  }
  return { report: valid, request: made.request }
}

/** A payment-part word as report-core lists it, every place it stands at. */
type MissingWord = TranslationRequest['forPerson'][number]

/**
 * A payment-part word as an answer names it: its kind and its source,
 * `MAX_PLACES` of the places report-core finds it at, report-ai's bound on
 * the places a request tells, the payment part's first, and how many
 * others. A word that stands in thousands of places was answered with
 * every one, which the request never carries (#120's review, N1);
 * validate_report lists them all.
 */
export interface PersonsWord {
  readonly kind: MissingWord['kind']
  readonly source: string
  readonly places: readonly string[]
  readonly otherPlaces: number
}

/** Where the payment part stands in a report's JSON, under the definition's own key. */
const PAYMENT_PART = `/${'paymentPart' satisfies keyof ReportDefinition}/`

/** `word` as an answer names it: the payment part's place first, where a person writes the word, though report-spec's walk meets it last (#120's re-review, N4); then the others, in document order. */
function named({ kind, source, paths }: MissingWord): PersonsWord {
  const ordered = [...paths.filter((path) => path.startsWith(PAYMENT_PART)), ...paths.filter((path) => !path.startsWith(PAYMENT_PART))]
  return { kind, source, places: ordered.slice(0, MAX_PLACES), otherPlaces: Math.max(0, paths.length - MAX_PLACES) }
}

/** What a request or a proposal leaves out, in sentences: the words of the payment part and beside an account, which a person writes, and the lists with no room left. */
function leftOutSaid({ forPerson, noRoom }: { readonly forPerson: readonly unknown[]; readonly noRoom: readonly string[] }): string {
  const person =
    forPerson.length === 0
      ? ''
      : ` Never asked: ${plural(forPerson.length, 'word')} of the payment part or beside an account, each in forPerson with its source and where it stands, which a person writes: name them to the person, and never translate them.`
  const lists = noRoom.map((kind) => `${kind}s`).join(' and ')
  const room = noRoom.length === 0 ? '' : ` The language has no room left under MAX_WORDS for more ${lists}: none is asked until a person makes room.`
  return `${person}${room}`
}

/** What a request leaves beside what it asks: what a later request asks, the lists with no room left, and the payment part's words, each as an answer names it. */
export interface WordsLeft {
  readonly later: number
  readonly noRoom: TranslationRequest['noRoom']
  readonly forPerson: readonly PersonsWord[]
}

/** What missing_words says, from the counts alone: `asked` words and expressions asked, and what `left` leaves. */
function askedSaid(language: string, hash: string, asked: { readonly words: number; readonly expressions: number }, left: WordsLeft): string {
  const leftOut = leftOutSaid(left)
  if (asked.words + asked.expressions === 0) {
    // Nothing can be asked and something is lacking only where a list has no room left: said as a language that lacks nothing, an agent would stop (#120's review, N3).
    return left.later === 0
      ? `Nothing to ask: ${language} lacks no word an agent is asked for.${leftOut}`
      : `${language} lacks ${String(left.later)} words and expressions, none of which can be asked.${leftOut}`
  }
  // What a list has no room for waits for a person to make room, not for the next batch (#120's re-review, N2).
  const until = left.noRoom.length === 0 ? 'asked once these land' : 'left until there is room for them, or until these land'
  const later = left.later === 0 ? '' : `, and ${String(left.later)} more are ${until}`
  return (
    `${language} lacks ${plural(asked.words, 'word')} and ${plural(asked.expressions, 'expression')} this request asks for, each under its key in data.request${later}. ` +
    'Answer as data.briefing.text says -- one JSON object, a text for each key, "" for one you are unsure of -- and pass it to ' +
    `propose_translation with this report, ${language} and the hash ${hash}.${leftOut}`
  )
}

/** What missing_words answers is made of: the language and the report's hash, the request report-ai makes where it asks anything -- its briefing and its JSON -- what is left, and how many words and expressions it asks. */
export interface WordsAnswerParts {
  readonly locale: string
  readonly hash: string
  readonly request?: { readonly system: string; readonly user: string }
  readonly left: WordsLeft
  readonly asked: { readonly words: number; readonly expressions: number }
}

/**
 * missing_words' answer, made of its parts and nothing else: the one place
 * it is built, so that the proof in `translation.test.ts` -- every answer
 * the format allows fits the line the client's stdio transport reads --
 * builds it the same way, and a member added here is a member it measures
 * (#120's re-review, F3). The request's JSON is read back, so that an agent
 * reads it as structure, and with its briefing and the briefing's digest;
 * where nothing is asked, neither (#120's review, N3).
 */
export function wordsAnswer({ locale, hash, request, left, asked }: WordsAnswerParts): ToolResult {
  const data = {
    locale,
    hash,
    ...(request === undefined
      ? {}
      : { briefing: { text: request.system, digest: briefingDigest('translation') }, request: JSON.parse(request.user) as unknown }),
    ...left,
  }
  return { ok: true, summary: askedSaid(locale, hash, asked, left), data }
}

/**
 * The request report-ai makes for the words `language` lacks in `report`,
 * as a builder's model is asked it: the request itself, keyed, with each
 * entry's places and an expression's type and reads, and the language's
 * words so far; the briefing that says how to answer, with its digest; how
 * many entries a later request asks once these land; the lists with no
 * room left; and the payment part's words, a person's, never asked. With
 * the report's hash, which `propose_translation` takes. Never refused for
 * its size: report-ai has held the request to its bound already.
 */
export function missingWordsRequest(report: unknown, language: string): ToolResult {
  const made = requested(report, language)
  if ('refused' in made) return made.refused
  const { request } = made
  const words = request.asked.filter(({ kind }) => kind === 'word').length
  return wordsAnswer({
    locale: request.locale,
    hash: reportHash(made.report),
    ...(request.asked.length === 0 ? {} : { request: { system: request.system, user: request.user } }),
    left: { later: request.later, noRoom: request.noRoom, forPerson: request.forPerson.map(named) },
    asked: { words, expressions: request.asked.length - words },
  })
}

/** An answer report-ai's reader did not read, by its problem: what a builder's model is told before it is asked again, and nothing proposed. */
function unread({ kind, detail }: TranslationProblem): ToolResult {
  return {
    ok: false,
    summary: `The answer was not read, ${kind}: ${detail} Nothing was proposed; answer the request again, as data.briefing.text of missing_words says.`,
    data: { refusal: { code: kind, message: detail } },
  }
}

/**
 * What the proposal comes to, for an agent: the commands that stand, which
 * `apply_commands` takes as they are, as one edit, with the proposal's
 * hash; every entry refused, with its reason and its sentence; every entry
 * dropped, with why; the keys left empty; how many words the language
 * would still lack with every command applied; and what a later request
 * asks, what has no room, and the payment part's words, a person's. A
 * refused entry is named by its key and its source and not by its text,
 * which the agent wrote and holds, and which may be long.
 */
function proposed(proposal: TranslationProposal, answer: TranslationAnswer): ToolResult {
  const { locale, expectedHash, rows, refused, dropped, stillMissing, forPerson } = proposal
  const data = {
    locale,
    expectedHash,
    commands: rows.map(({ step }) => step),
    refused: refused.map(({ key, kind, source, reason, message }) => ({ key, kind, source, reason, message })),
    dropped,
    leftEmpty: answer.leftEmpty,
    stillMissing: stillMissing.length,
    later: answer.later,
    noRoom: answer.noRoom,
    forPerson: forPerson.map(named),
  }
  const standing =
    rows.length === 0
      ? `Nothing proposed for ${locale}: no entry of the answer stands.`
      : `${plural(rows.length, 'translation')} proposed for ${locale}, each held to the characters a report prints, the validator and the compiler: ` +
        `pass data.commands to apply_commands as they are, as one edit, with expectedHash ${expectedHash}, and show the person what they write.`
  const notes = [
    refused.length === 0
      ? ''
      : ` Refused, each with its reason and its sentence in data.refused: ${refused.map(({ key, reason }) => `${key} (${reason})`).join(', ')}.`,
    dropped.length === 0 ? '' : ` Dropped, each with why in data.dropped: ${dropped.map(({ key, why }) => `${key} (${why})`).join(', ')}.`,
    answer.leftEmpty.length === 0 ? '' : ` Left empty: ${answer.leftEmpty.join(', ')}.`,
  ].join('')
  // Every word-missing names one source, and the payment part's stay missing whatever is applied, so the rest is what an agent translates.
  const rest = stillMissing.length - forPerson.length
  // The briefing has the agent leave "" for a word it is unsure of, which the next request asks again: asking stops there (#120's review, F3).
  const still =
    rest === 0
      ? ` With them applied, ${locale} lacks nothing an agent translates.`
      : ` With them applied, ${locale} still lacks ${String(rest)} of the words and expressions an agent translates: once apply_commands has applied these, call missing_words on the report it answers for the rest, unless all it asks is what you left empty or saw refused the same way twice: name those to the person.`
  return withinAnswer(
    { ok: true, summary: `${standing}${notes}${still}${leftOutSaid(data)}`, data },
    'Nothing was proposed: answer fewer keys at a time -- a key left out is asked again by the next missing_words -- and propose again.',
  )
}

/**
 * An answer as the text report-ai's reader reads: as a model writes it, a
 * text, or as an agent passes it, a JSON value written as one -- nothing
 * given being no text, which JSON writes as nothing at all.
 */
function asText(answer: unknown): string {
  if (typeof answer === 'string') return answer
  // JSON writes undefined, a function or a symbol as nothing at all, whatever its declared type says.
  const written: unknown = JSON.stringify(answer)
  return typeof written === 'string' ? written : ''
}

/**
 * An agent's answer to the request `missing_words` made of `report` for
 * `language` -- the request named by `expectedHash`, the hash that tool
 * answered, refused as stale where it is none -- read as report-ai reads a
 * builder's model's: `readAnswer` finds the object in what was written, or
 * the decline the briefing allows; `checkTranslation` reads it by the
 * request's keys; `proposeTranslation` holds each entry to the format and
 * the compiler against the report as given. Answered as the batch
 * `apply_commands` takes and its hash, with every entry refused, dropped or
 * left; a decline as one, whose reason, the agent's own, is not echoed (#120's review, F2);
 * or why the answer was not read. A proposal is never `ok: false` for a
 * refused entry: the proposal was made, and an entry refused is asked
 * again, as an edit applied is not for a diagnostic its report still gives
 * (0088). Nothing is applied here.
 */
export function translationProposal(report: unknown, language: string, answer: unknown, expectedHash: unknown): ToolResult {
  const made = requested(report, language, { expectedHash })
  if ('refused' in made) return made.refused
  const reading = readAnswer(asText(answer))
  if (reading?.kind === 'declined') {
    return {
      ok: true,
      summary: `The answer declines to translate into ${language}: nothing is proposed. Tell the person why, in your own words, as your answer gave it.`,
      data: { locale: language, declined: true },
    }
  }
  const verdict = checkTranslation(reading, made.request)
  if (!verdict.ok) return unread(verdict.problem)
  return proposed(proposeTranslation(made.report, verdict.value), verdict.value)
}
