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
 * **What missing_words answers is report-ai's bound, and what stands beside
 * it.** Every request report-ai sends a model is answered whole: the bound
 * an answer is held to is derived from `MAX_MODEL_REQUEST_BYTES` and from
 * the most the rest of the answer can hold, as the SDK sends it
 * (`MAX_WORDS_ANSWER_BYTES`), and the rest is bounded by the format -- a
 * payment-part word named by its first `MAX_PLACES` places and a count of
 * the others, as the request names an entry.
 */
import {
  briefingDigest,
  checkTranslation,
  MAX_MODEL_REQUEST_BYTES,
  MAX_PLACES,
  proposeTranslation,
  readAnswer,
  translationBriefing,
  translationRequest,
} from '@formancy/report-ai'
import type { TranslationAnswer, TranslationProblem, TranslationProposal, TranslationRequest } from '@formancy/report-ai'
import {
  MAX_COLUMNS,
  MAX_EXPRESSION_LENGTH,
  MAX_FOOTER_ROWS,
  MAX_INLINES,
  MAX_NESTING_DEPTH,
  MAX_REGION_COMPONENTS,
  MAX_TABLE_COLUMNS,
  MAX_TEXT_LENGTH,
  REGION_NAMES,
  reportHash,
  validateReport,
} from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import { asSent, bytesOf, invalid, MAX_ANSWER_BYTES, plural } from './tools.js'
import type { ToolResult } from './tools.js'

/** What the translation's tools refuse of the call itself; an answer report-ai's reader does not read is refused by its `TranslationProblemKind`. */
export const TRANSLATION_REFUSALS = [
  /** A language the report's translations do not declare, its own among them: report-core's code for a translation that is not there. */
  'not-found',
  /** A request whose longest turn is past `MAX_MODEL_REQUEST_BYTES`: report-ai's code, which a builder's model is never asked past either. */
  'request-too-large',
  /** A report that is not the one whose request the answer answers, or a hash that is no string: report-core's code for an edit made against another report. */
  'stale-document',
  /** An answer past the bound it is held to: a proposal's data past `MAX_ANSWER_BYTES`, or missing_words' answer past `MAX_WORDS_ANSWER_BYTES`. */
  'answer-too-large',
] as const
export type TranslationRefusal = (typeof TRANSLATION_REFUSALS)[number]

/** A refusal of the call's own, as an answer: its code, its sentence, what to do, and what it names. */
function refusedHere(code: TranslationRefusal, message: string, then: string, more: Record<string, unknown> = {}): ToolResult {
  return { ok: false, summary: `Refused, ${code}: ${message}. ${then}`, data: { refusal: { code, message, ...more } } }
}

/** How an answer is measured against its bound: its data as JSON, or the whole of it as the protocol sends it, text and structure. */
interface Measure {
  readonly as: string
  readonly bytes: (result: ToolResult) => number
}
const AS_DATA: Measure = { as: 'its data as JSON', bytes: (result) => bytesOf(result.data) }
const AS_SENT: Measure = { as: 'the protocol sends it, its text and its structure', bytes: (result) => bytesOf(asSent(result)) }

/**
 * `result`, where it is within `max` bytes by `measure`; past it, refused
 * whole, `then` saying what to do, and nothing of it cut. Exported for its
 * tests, which hold it at the bound and one byte past it.
 */
export function withinAnswer(result: ToolResult, then: string, max = MAX_ANSWER_BYTES, measure: Measure = AS_DATA): ToolResult {
  const bytes = measure.bytes(result)
  if (bytes <= max) return result
  return refusedHere('answer-too-large', `the answer is ${String(bytes)} bytes as ${measure.as}, past the ${String(max)} it may have`, then, { bytes, max })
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
 * A payment-part word as an answer names it: its kind and its source, the
 * first `MAX_PLACES` places report-core finds it at -- as the request names
 * an entry, by report-ai's own bound -- and how many others. A word that
 * stands in thousands of places was answered with every one, which the
 * request never carries (#117's review, N1); validate_report lists them all.
 */
export interface PersonsWord {
  readonly kind: MissingWord['kind']
  readonly source: string
  readonly places: readonly string[]
  readonly otherPlaces: number
}

const named = ({ kind, source, paths }: MissingWord): PersonsWord => ({
  kind,
  source,
  places: paths.slice(0, MAX_PLACES),
  otherPlaces: Math.max(0, paths.length - MAX_PLACES),
})

/** What a request or a proposal leaves out, in sentences: the payment part's words, which a person writes, and the lists with no room left. */
function leftOutSaid({ forPerson, noRoom }: { readonly forPerson: readonly unknown[]; readonly noRoom: readonly string[] }): string {
  const person =
    forPerson.length === 0
      ? ''
      : ` Never asked: ${plural(forPerson.length, 'word')} of the payment part, each in forPerson with its source and where it stands, which a person writes: name them to the person, and never translate them.`
  const lists = noRoom.map((kind) => `${kind}s`).join(' and ')
  const room = noRoom.length === 0 ? '' : ` The language has no room left under MAX_WORDS for more ${lists}: none is asked until a person makes room.`
  return `${person}${room}`
}

/** What missing_words says, from the counts alone, so that its longest is known: `asked` words and expressions asked, `later` more left. */
function askedSaid(
  language: string,
  hash: string,
  asked: { readonly words: number; readonly expressions: number },
  left: Parameters<typeof leftOutSaid>[0] & { readonly later: number },
): string {
  const leftOut = leftOutSaid(left)
  if (asked.words + asked.expressions === 0) {
    // Nothing can be asked and something is lacking only where a list has no room left: said as a language that lacks nothing, an agent would stop (N3).
    return left.later === 0
      ? `Nothing to ask: ${language} lacks no word an agent is asked for.${leftOut}`
      : `${language} lacks ${String(left.later)} words and expressions, none of which can be asked.${leftOut}`
  }
  const later = left.later === 0 ? '' : `, and ${String(left.later)} more are asked once these land`
  return (
    `${language} lacks ${plural(asked.words, 'word')} and ${plural(asked.expressions, 'expression')} this request asks for, each under its key in data.request${later}. ` +
    'Answer as data.briefing.text says -- one JSON object, a text for each key, "" for one you are unsure of -- and pass it to ' +
    `propose_translation with this report, ${language} and the hash ${hash}.${leftOut}`
  )
}

/**
 * The longest JSON Pointer a word can stand at, by the format's bounds and
 * report-spec's walk of a report's words: a component at the foot of the
 * longest region's list, inside `MAX_NESTING_DEPTH` columns blocks, each at
 * its last column and its list's foot, and the longest place the walk names
 * inside a component, an expression run of a group footer's last cell. An
 * index is never past its list's bound, and no id is part of a pointer.
 * Exported for the guard that holds it to every place the corpus holds.
 */
export const LONGEST_PLACE =
  `/regions/${REGION_NAMES.reduce((longest, name) => (name.length > longest.length ? name : longest))}/${String(MAX_REGION_COMPONENTS - 1)}` +
  `/columns/${String(MAX_COLUMNS - 1)}/components/${String(MAX_REGION_COMPONENTS - 1)}`.repeat(MAX_NESTING_DEPTH) +
  `/group/footer/${String(MAX_FOOTER_ROWS - 1)}/cells/${String(MAX_TABLE_COLUMNS - 1)}/value/expression/cel`

/** The longest source a payment-part word can have: the longer of a text's and an expression's. */
const LONGEST_SOURCE = Math.max(MAX_TEXT_LENGTH, MAX_EXPRESSION_LENGTH)

/**
 * What missing_words' answer at the largest the format allows comes to, as
 * the protocol sends it, text and structure, with its request left out and
 * each payment-part word's source `units` characters long: the longest
 * locale report-spec's `LOCALE` admits, a language of three letters, a
 * script and a region of three digits; the briefing; every count at the
 * largest JSON writes exactly; both lists with no room; `MAX_INLINES`
 * payment-part words, as many as the payment part's message has runs, each
 * of characters JSON writes at six bytes each, with `MAX_PLACES` places at
 * `LONGEST_PLACE` and a count; and the longest of what it says. Exported for
 * the guard that holds `WORDS_ENVELOPE_BYTES` to it built whole.
 */
export function wordsEnvelope(units: number): number {
  const largest: PersonsWord = {
    kind: 'expression',
    source: '\u0000'.repeat(units),
    places: Array.from({ length: MAX_PLACES }, () => LONGEST_PLACE),
    otherPlaces: Number.MAX_SAFE_INTEGER,
  }
  const most = Number.MAX_SAFE_INTEGER
  const left = { forPerson: Array.from({ length: MAX_INLINES }, () => largest), noRoom: ['word', 'expression'], later: most }
  const locale = 'abc-Defg-123'
  const hash = `sha256:${'f'.repeat(64)}`
  const said = [askedSaid(locale, hash, { words: most, expressions: most }, left), askedSaid(locale, hash, { words: 0, expressions: 0 }, left)]
  const summary = said.reduce((longest, each) => (each.length > longest.length ? each : longest))
  const data = { locale, hash, briefing: { text: translationBriefing(), digest: briefingDigest('translation') }, request: null, ...left }
  return bytesOf(asSent({ ok: true, summary, data }))
}

/**
 * The most bytes missing_words' answer may have but its request, as the
 * protocol sends it: `wordsEnvelope` at `LONGEST_SOURCE`, worked out from
 * two answers of a character and of two a source, since each character more
 * of every source costs the same -- six bytes in the structure and seven in
 * the text, which writes the structure's escape again -- so that the bin
 * does not build an answer of megabytes as it starts. Derived as the module
 * loads, never typed, so that it moves with the briefing and the format.
 */
export const WORDS_ENVELOPE_BYTES = wordsEnvelope(1) + (LONGEST_SOURCE - 1) * (wordsEnvelope(2) - wordsEnvelope(1))

/**
 * The most bytes missing_words' answer may have as the protocol sends it,
 * derived from report-ai's bound: the request twice -- in the structure,
 * and inside the text, written as JSON again -- each no longer than the body
 * report-ai holds to `MAX_MODEL_REQUEST_BYTES`, which holds the request as
 * a JSON string of its indented JSON; and everything beside it at its
 * largest, `WORDS_ENVELOPE_BYTES`. So every request report-ai would send a
 * model is answered whole, and an answer is never larger than this.
 */
export const MAX_WORDS_ANSWER_BYTES = 2 * MAX_MODEL_REQUEST_BYTES + WORDS_ENVELOPE_BYTES

/**
 * The request report-ai makes for the words `language` lacks in `report`,
 * as a builder's model is asked it: the request itself, keyed, with each
 * entry's places and an expression's type and reads, and the language's
 * words so far; the briefing that says how to answer, with its digest; how
 * many entries a later request asks once these land; the lists with no
 * room left; and the payment part's words, a person's, never asked. With
 * the report's hash, which `propose_translation` takes. Where nothing is
 * asked, neither the request nor its briefing is answered (N3).
 */
export function missingWordsRequest(report: unknown, language: string): ToolResult {
  const made = requested(report, language)
  if ('refused' in made) return made.refused
  const { request } = made
  const hash = reportHash(made.report)
  const asking = request.asked.length > 0
  const left = { later: request.later, noRoom: request.noRoom, forPerson: request.forPerson.map(named) }
  const data = {
    locale: request.locale,
    hash,
    ...(asking
      ? {
          briefing: { text: request.system, digest: briefingDigest('translation') },
          // The very request a builder's model reads, report-ai's JSON read back, so that an agent reads it as structure.
          request: JSON.parse(request.user) as unknown,
        }
      : {}),
    ...left,
  }
  const words = request.asked.filter(({ kind }) => kind === 'word').length
  const summary = askedSaid(language, hash, { words, expressions: request.asked.length - words }, left)
  return withinAnswer(
    { ok: true, summary, data },
    `Nothing is asked: the answer is past the bound derived from report-ai's. Translate the word-missing validate_report lists under ${language} with apply_commands instead.`,
    MAX_WORDS_ANSWER_BYTES,
    AS_SENT,
  )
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
  // The briefing has the agent leave "" for a word it is unsure of, which the next request asks again: asking stops there (#117's review, F3).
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
 * left; a decline as one, whose reason, the agent's own, is not echoed (F2);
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
