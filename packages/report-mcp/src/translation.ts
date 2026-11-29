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
 */
import { briefingDigest, checkTranslation, proposeTranslation, readAnswer, translationRequest } from '@formancy/report-ai'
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
  /** A report that is not the one whose request the answer answers: report-core's code for an edit made against another report. */
  'stale-document',
  /** An answer whose data is past `MAX_ANSWER_BYTES`. */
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
  return refusedHere('answer-too-large', `the answer is ${String(bytes)} bytes as JSON, past the ${String(max)} an answer may have`, then, { bytes, max })
}

/** A report the validator accepts, and the request report-ai makes of it for a language; or the answer that refuses them. */
type Requested = { readonly report: ReportDefinition; readonly request: TranslationRequest } | { readonly refused: ToolResult }

/** What to do where a language is too much for one request or one answer: what a builder's person does, a few words by hand. */
const BY_HAND = (language: string): string => `Translate some of the word-missing validate_report lists under ${language} with apply_commands, and ask again.`

/**
 * `report` judged by the validator, held to `expectedHash` where one is
 * given, and asked for `language` by report-ai's `translationRequest`, the
 * builders' own; a language the report declares no translation into, and a
 * request past report-ai's bound, refused, since no model is asked for
 * either.
 */
function requested(report: unknown, language: string, expectedHash?: string): Requested {
  const validation = validateReport(report)
  if (!validation.valid) return { refused: invalid(validation.errors, 'The document') }
  const valid = validation.report
  // The hash of the report as given is not answered: the obvious retry with it would disarm the check, as apply_commands' stale refusal says (0088).
  if (expectedHash !== undefined && reportHash(valid) !== expectedHash) {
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

/** `entries`' sources, each quoted as JSON, in a list a sentence reads. */
const quoted = (entries: readonly { readonly source: string }[]): string => entries.map(({ source }) => JSON.stringify(source)).join(', ')

/** What a request or a proposal leaves out, in sentences: the payment part's words, which a person writes, and the lists with no room left. */
function leftOutSaid({ forPerson, noRoom }: Pick<TranslationRequest, 'forPerson' | 'noRoom'>): string {
  const person =
    forPerson.length === 0
      ? ''
      : ` Never asked: the payment part's ${quoted(forPerson)}, listed in forPerson, which a person writes: name them to the person, and never translate them.`
  const lists = noRoom.map((kind) => `${kind}s`).join(' and ')
  const room = noRoom.length === 0 ? '' : ` The language has no room left under MAX_WORDS for more ${lists}: none is asked until a person makes room.`
  return `${person}${room}`
}

/**
 * The request report-ai makes for the words `language` lacks in `report`,
 * as a builder's model is asked it: the request itself, keyed, with each
 * entry's places and an expression's type and reads, and the language's
 * words so far; the briefing that says how to answer, with its digest; how
 * many entries a later request asks once these land; the lists with no
 * room left; and the payment part's words, a person's, never asked. With
 * the report's hash, which `propose_translation` takes.
 */
export function missingWordsRequest(report: unknown, language: string): ToolResult {
  const made = requested(report, language)
  if ('refused' in made) return made.refused
  const { request } = made
  const hash = reportHash(made.report)
  const data = {
    locale: request.locale,
    hash,
    briefing: { text: request.system, digest: briefingDigest('translation') },
    // The very request a builder's model reads, report-ai's JSON read back, so that an agent reads it as structure.
    request: JSON.parse(request.user) as unknown,
    later: request.later,
    noRoom: request.noRoom,
    forPerson: request.forPerson,
  }
  const words = request.asked.filter(({ kind }) => kind === 'word').length
  const later = request.later === 0 ? '' : `, and ${String(request.later)} more are asked once these land`
  const summary =
    request.asked.length === 0
      ? `Nothing to ask: ${language} lacks no word an agent is asked for.${leftOutSaid(request)}`
      : `${language} lacks ${plural(words, 'word')} and ${plural(request.asked.length - words, 'expression')} this request asks for, each under its key in data.request${later}. ` +
        'Answer as data.briefing.text says -- one JSON object, a text for each key, "" for one you are unsure of -- and pass it to ' +
        `propose_translation with this report, ${language} and the hash ${hash}.${leftOutSaid(request)}`
  // What a request report-ai still sends a model can bring past this bound is what stands beside it here: every place a
  // payment-part word stands, in forPerson, which the request never carries -- a slip word in 4,000 runs of a report
  // of 149,854 bytes asks 3,923 and answers 287,454 -- and the briefing, which at the request's own bound left the
  // answer below this one in every shape measured (0088, 29 November 2026).
  return withinAnswer(
    { ok: true, summary, data },
    `Nothing is asked: beside a request report-ai would send, the briefing and every place the payment part's words stand, in forPerson, are too long for one answer. Translate the word-missing validate_report lists under ${language} with apply_commands instead.`,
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
    forPerson,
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
  const still =
    rest === 0
      ? ` With them applied, ${locale} lacks nothing an agent translates.`
      : ` With them applied, ${locale} still lacks ${String(rest)} of the words and expressions an agent translates: once apply_commands has applied these, call missing_words on the report it answers.`
  return withinAnswer(
    { ok: true, summary: `${standing}${notes}${still}${leftOutSaid(answer)}`, data },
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
 * answered -- read as report-ai reads a builder's model's: `readAnswer`
 * finds the object in what was written, or the decline the briefing allows;
 * `checkTranslation` reads it by the request's keys; `proposeTranslation`
 * holds each entry to the format and the compiler against the report as
 * given. Answered as the batch `apply_commands` takes and its hash, with
 * every entry refused, dropped or left; or why the answer was not read.
 * A proposal is never `ok: false` for a refused entry: the proposal was
 * made, and an entry refused is asked again, as an edit applied is not for
 * a diagnostic its report still gives (0088). Nothing is applied here.
 */
export function translationProposal(report: unknown, language: string, answer: unknown, expectedHash: string): ToolResult {
  const made = requested(report, language, expectedHash)
  if ('refused' in made) return made.refused
  const reading = readAnswer(asText(answer))
  if (reading?.kind === 'declined') {
    return {
      ok: true,
      summary: `The answer declines to translate into ${language}: nothing is proposed. Tell the person why, as the answer gives it.`,
      data: { locale: language, declined: reading.reason },
    }
  }
  const verdict = checkTranslation(reading, made.request)
  if (!verdict.ok) return unread(verdict.problem)
  return proposed(proposeTranslation(made.report, verdict.value), verdict.value)
}
