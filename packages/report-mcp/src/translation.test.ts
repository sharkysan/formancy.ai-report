import { readdirSync, readFileSync } from 'node:fs'
import {
  briefingDigest,
  checkTranslation,
  MAX_MODEL_REQUEST_BYTES,
  proposeTranslation,
  readAnswer,
  translationBriefing,
  translationRequest,
} from '@formancy/report-ai'
import type { TranslationAnswer, TranslationRequest } from '@formancy/report-ai'
import { addLanguage, languageDiagnostics, MAX_BATCH_COMMANDS, missingWords, translateExpression, translateWord } from '@formancy/report-core'
import { INVOICE, QUOTATION, SALES_REPORT, STARTERS } from '@formancy/report-corpus'
import {
  MAX_INLINES,
  MAX_REPORT_BYTES,
  MAX_TEXT_LENGTH,
  MAX_WORDS,
  reportHash,
  reportIn,
  reportWords,
  validateReport,
  wordExpressionSites,
} from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { applyCommands, bytesOf, MAX_ANSWER_BYTES } from './tools.js'
import type { ToolResult } from './tools.js'
import { missingWordsRequest, translationProposal, withinAnswer } from './translation.js'

/**
 * `missing_words` and `propose_translation` as plain functions (0085,
 * 0088): what an agent is asked held to what report-ai asks a builder's
 * model of the same report, by value, and what an agent answers held to
 * what report-ai's own reader and proposal make of the same answer -- over
 * every starter, and over the answers report-ai's suites record in
 * `packages/report-ai/fixtures/answers/`, each written against the monthly
 * sales report's request into French with nothing written, in the shapes
 * models write them. Every verdict here is report-ai's; a case that held
 * an answer to a verdict written out in this file would hold the MCP to a
 * second reader.
 */

/** The `data` a tool answered with, as the shape the case reads. */
const dataOf = <T>(result: ToolResult): T => result.data as T

/** A recorded answer, as report-ai's suites read it. */
const ANSWERS = new URL('../../report-ai/fixtures/answers/', import.meta.url)
const answerText = (name: string): string => readFileSync(new URL(`${name}.txt`, ANSWERS), 'utf8')
const RECORDED = readdirSync(ANSWERS)
  .filter((file) => file.endsWith('.txt'))
  .map((file) => file.slice(0, -'.txt'.length))
  .toSorted()

/** The first of these a report declares no language in: the one a case adds, as report-ai's suites add one. */
const SPARE_LOCALES = ['fr-CH', 'nl', 'es', 'pl'] as const

/** `report` with a language it does not declare added, nothing written in it, and that language. */
function withLanguage(report: ReportDefinition): { readonly report: ReportDefinition; readonly locale: string } {
  const declared = new Set([report.locale, ...(report.translations ?? []).map(({ locale }) => locale)])
  const locale = SPARE_LOCALES.find((spare) => !declared.has(spare)) as string
  const added = addLanguage(report, locale)
  if (!added.ok) throw new Error(added.message)
  return { report: added.report, locale }
}

/** report-ai's request for `locale` in `report`, as the builders' run makes it. */
function requestOf(report: ReportDefinition, locale: string): TranslationRequest {
  const made = translationRequest(report, locale)
  if (!made.ok) throw new Error(`report-ai refused the request: ${made.code}`)
  return made.request
}

interface Asked {
  readonly locale: string
  readonly hash: string
  readonly briefing: { readonly text: string; readonly digest: string }
  readonly request: {
    readonly from: string
    readonly into: string
    readonly words: readonly { readonly key: string; readonly source: string; readonly places: readonly string[] }[]
    readonly expressions: readonly { readonly key: string; readonly source: string; readonly gives: string; readonly reads: readonly string[] }[]
    readonly translated: readonly { readonly source: string; readonly text: string }[]
  }
  readonly later: number
  readonly noRoom: readonly string[]
  readonly forPerson: readonly { readonly kind: string; readonly source: string; readonly at: string }[]
}

interface Proposed {
  readonly locale: string
  readonly expectedHash: string
  readonly commands: readonly unknown[]
  readonly refused: readonly { readonly key: string; readonly reason: string; readonly message: string }[]
  readonly dropped: readonly { readonly key: string; readonly why: string }[]
  readonly leftEmpty: readonly string[]
  readonly stillMissing: number
  readonly later: number
  readonly noRoom: readonly string[]
  readonly forPerson: readonly { readonly source: string }[]
}

interface Refusal {
  readonly refusal: { readonly code: string; readonly message: string; readonly bytes?: number; readonly max?: number }
}

const sales = withLanguage(SALES_REPORT.report)

describe('missing_words', () => {
  // A request of the MCP's own would ask an agent another thing than the
  // builders' model is asked -- another key, another place, another word
  // left out -- and an answer would be read against keys it was never
  // given. Each starter, with a language added, is asked exactly what
  // report-ai asks, read back from the request's own JSON, with the
  // briefing the builders' model is sent and its digest.
  test('answers report-ai’s request for the language, by value, with its briefing and the report’s hash', () => {
    expect(STARTERS.length).toBeGreaterThan(5)
    for (const { id, report: starter } of STARTERS) {
      const { report, locale } = withLanguage(starter)
      const request = requestOf(report, locale)
      const result = missingWordsRequest(report, locale)
      expect(result.ok, id).toBe(true)
      expect(dataOf<Asked>(result), id).toEqual({
        locale,
        hash: reportHash(report),
        briefing: { text: translationBriefing(), digest: briefingDigest('translation') },
        request: JSON.parse(request.user) as unknown,
        later: request.later,
        noRoom: request.noRoom,
        forPerson: request.forPerson,
      })
    }
  })

  // The recorded answers below are keyed by this request: asked otherwise,
  // each would be read back to other words, and every case after this one
  // would hold something it was not written for.
  test('asks the sales report’s French under the keys the recorded answers were written to', () => {
    expect(sales.locale).toBe('fr-CH')
    const { request } = dataOf<Asked>(missingWordsRequest(sales.report, sales.locale))
    const keyed = new Map([...request.words, ...request.expressions].map(({ key, source }) => [key, source]))
    expect([keyed.get('w1'), keyed.get('w17'), keyed.get('e2')]).toEqual(['Umsatzbericht', 'Beleg', '"Total " + group.key'])
    expect(request.words.find(({ key }) => key === 'w17')?.places).toEqual(["the header of column 'number' in table 'lines', in the body"])
    expect(request.expressions.find(({ key }) => key === 'e2')).toMatchObject({ gives: 'string', reads: ['group.key'] })
  })

  // The QR-bill's message prints on the slip and is encoded in the code a
  // bank reads: an agent asked for it would write French into it, which no
  // proposal may change (0039, 0048). It is never in the request, and is
  // named for the person, by report-core's missingWords, the rule
  // validate_report's forPerson reads.
  test('never asks for a word that stands in the payment part, and names it for the person', () => {
    const { report, locale } = withLanguage(INVOICE.report)
    const result = missingWordsRequest(report, locale)
    const asked = dataOf<Asked>(result)
    const inPart = new Set([
      ...reportWords(report).flatMap(({ path, text }) => (path.startsWith('/paymentPart/') ? [text] : [])),
      ...wordExpressionSites(report).flatMap(({ path, cel }) => (path.startsWith('/paymentPart/') ? [cel] : [])),
    ])
    expect(inPart.size).toBeGreaterThan(0)
    expect([...asked.request.words, ...asked.request.expressions].filter(({ source }) => inPart.has(source))).toEqual([])
    expect(asked.forPerson).toEqual(missingWords(report, locale).paymentPart)
    expect(asked.forPerson.map(({ source }) => source)).toEqual(['Rechnung '])
    expect(result.summary).toContain('"Rechnung "')
    expect(result.summary).toContain('a person writes')
  })

  // A language whose words an agent has written but for the slip's is one
  // with nothing to ask: told to answer an empty request, an agent would
  // spend a turn on nothing, or translate the slip to have something to say.
  test('asks nothing of a language that lacks nothing an agent translates, and still names what a person writes', () => {
    const { report: added, locale } = withLanguage(INVOICE.report)
    let report = added
    for (const { kind, source } of missingWords(added, locale).rest) {
      const outcome = kind === 'word' ? translateWord(report, locale, source, source) : translateExpression(report, locale, source, { cel: source })
      if (!outcome.ok) throw new Error(outcome.message)
      report = outcome.report
    }
    const result = missingWordsRequest(report, locale)
    expect(result.ok).toBe(true)
    expect(dataOf<Asked>(result).request.words).toEqual([])
    expect(result.summary).toContain('Nothing to ask')
    expect(result.summary).toContain('"Rechnung "')
  })

  // report-ai throws a RangeError for a language the report declares no
  // translation into; through the server that would be no answer at all.
  // It is refused, as report-core refuses a word translated into it, with
  // the command that adds it, or, for the report's own, what to do instead.
  test('refuses a language the report does not declare, and its own, by report-core’s code', () => {
    const undeclared = missingWordsRequest(QUOTATION.report, 'fr-CH')
    expect(undeclared.ok).toBe(false)
    expect(dataOf<Refusal>(undeclared).refusal.code).toBe('not-found')
    expect(undeclared.summary).toContain('"addLanguage"')
    const own = missingWordsRequest(QUOTATION.report, QUOTATION.report.locale)
    expect(dataOf<Refusal>(own).refusal.code).toBe('not-found')
    expect(own.summary).toContain("the report's own language")
  })

  // What a request report-ai still sends can bring past the bound an
  // answer is held to is what stands beside it: every place a payment-part
  // word stands, in forPerson, which the request never carries. Measured on
  // 29 November 2026, a request at its own bound left the answer below
  // this one in every shape tried, so the briefing alone does not (0088).
  // At the bound the answer is answered whole, and a byte past it refused
  // whole, the request the same small one both times: never cut, which
  // would drop a place the person is told, and never sent past what a
  // client is told.
  test('answers missing_words at exactly MAX_ANSWER_BYTES and refuses it a byte past, for a request report-ai still sends', () => {
    const bytesAt = (runs: number, pad = 8): number => {
      const { report, locale } = slipWordEverywhere(runs, pad)
      return answerBytes(missingWordsRequest(report, locale))
    }
    // A run's place costs about the same each time, so the runs are counted to land within a word's length of the bound, and the word lands it on it.
    const step = MAX_INLINES * 10
    const per = (bytesAt(2 * step) - bytesAt(step)) / step
    const runs = step + Math.floor((MAX_ANSWER_BYTES - bytesAt(step) - MAX_TEXT_LENGTH / 2) / per)
    const pad = 8 + MAX_ANSWER_BYTES - bytesAt(runs)
    expect(pad).toBeGreaterThan(8)
    expect(pad).toBeLessThanOrEqual(MAX_TEXT_LENGTH)
    const within = slipWordEverywhere(runs, pad)
    const past = slipWordEverywhere(runs, pad + 1)
    for (const { report, locale } of [within, past]) {
      expect(validateReport(report).valid).toBe(true)
      expect(bytesOf(report)).toBeLessThanOrEqual(MAX_REPORT_BYTES)
      const made = translationRequest(report, locale)
      expect(made.ok && made.request.bytes).toBeLessThan(MAX_MODEL_REQUEST_BYTES / 8)
    }
    const answered = missingWordsRequest(within.report, within.locale)
    expect(answered.ok).toBe(true)
    expect(bytesOf(answered.data)).toBe(MAX_ANSWER_BYTES)
    const refused = missingWordsRequest(past.report, past.locale)
    expect(refused.ok).toBe(false)
    expect(dataOf<Refusal>(refused).refusal).toMatchObject({ code: 'answer-too-large', bytes: MAX_ANSWER_BYTES + 1, max: MAX_ANSWER_BYTES })
    expect(refused.summary).toContain('forPerson')
    expect(refused.summary).toContain('validate_report')
  })

  // A language whose list has no room left lacks words all the same: said
  // as one that lacks nothing, an agent would stop, and the person would
  // never learn to make room. And a request holds at most one batch's
  // entries, the rest asked once these land: told nothing of them, an
  // agent applying the first batch would think the language done.
  test('says what is left for a later request, and a list with no room left, never as a language that lacks nothing', () => {
    const { report: added, locale } = withLanguage(manyWords(QUOTATION.report, MAX_BATCH_COMMANDS + 30))
    const first = missingWordsRequest(added, locale)
    expect(dataOf<Asked>(first).later).toBe(requestOf(added, locale).later)
    expect(dataOf<Asked>(first).later).toBeGreaterThanOrEqual(30)
    expect(first.summary).toContain(`and ${String(dataOf<Asked>(first).later)} more are asked once these land`)
    let full = added
    for (const { source } of missingWords(added, locale)
      .rest.filter(({ kind }) => kind === 'word')
      .slice(0, MAX_WORDS)) {
      const outcome = translateWord(full, locale, source, source)
      if (!outcome.ok) throw new Error(outcome.message)
      full = outcome.report
    }
    const roomless = missingWordsRequest(full, locale)
    expect(dataOf<Asked>(roomless).noRoom).toEqual(['word'])
    expect(dataOf<Asked>(roomless).request.words).toEqual([])
    expect(roomless.summary).toContain('no room left under MAX_WORDS for more words')
  })

  // A request is made of a report the validator accepts, as the builders'
  // is; one it refuses is answered with its errors alone.
  test('answers the validator’s errors for a document that is no report', () => {
    const result = missingWordsRequest({ reportSpecVersion: '9' }, 'fr-CH')
    expect(result.ok).toBe(false)
    expect(result.data).toEqual({ valid: false, errors: [expect.objectContaining({ code: 'unsupported-version' })] })
  })

  // One rule bounds what one turn may ask, for a builder's model and an
  // agent alike: a request report-ai refuses before a model is asked is
  // refused here by its code and its numbers, never answered in parts.
  test('refuses a request past MAX_MODEL_REQUEST_BYTES, as report-ai refuses it', () => {
    const { report, locale } = withLanguage(wordsAtHead(QUOTATION.report, 30, MAX_TEXT_LENGTH))
    const made = translationRequest(report, locale)
    expect(made.ok).toBe(false)
    if (made.ok) return
    const result = missingWordsRequest(report, locale)
    expect(result.ok).toBe(false)
    expect(dataOf<Refusal>(result).refusal).toMatchObject({ code: 'request-too-large', bytes: made.bytes, max: made.max })
    expect(result.summary).toContain('apply_commands')
  })
})

/**
 * The invoice in French with its slip's word, "Rechnung ", in `runs` runs
 * of paragraphs in a section of a columns block, `MAX_INLINES` a
 * paragraph, so that each place's pointer is long and its run short, and
 * after them a paragraph of one word of `pad` characters, which the
 * request asks: a report a save takes, whose request report-ai still
 * sends, and whose missing_words lists every place of the slip's word in
 * forPerson, and grows by a byte with each character of `pad`.
 */
function slipWordEverywhere(runs: number, pad: number): { readonly report: ReportDefinition; readonly locale: string } {
  const paragraphs = Array.from({ length: Math.ceil(runs / MAX_INLINES) }, (_, index) => ({
    id: `slip-${String(index)}`,
    kind: 'text' as const,
    content: Array.from({ length: Math.min(MAX_INLINES, runs - index * MAX_INLINES) }, () => ({ kind: 'text' as const, text: 'Rechnung ' })),
  }))
  const block = {
    id: 'slip-words',
    kind: 'columns' as const,
    columns: [
      { width: 'fill' as const, components: [{ id: 'slip-section', kind: 'section' as const, components: paragraphs }] },
      { width: 'fill' as const, components: [{ id: 'slip-gap', kind: 'spacer' as const, height: 4 }] },
    ],
  }
  const padding = { id: 'pad', kind: 'text' as const, content: [{ kind: 'text' as const, text: `Wort ${'a'.repeat(pad - 'Wort '.length)}` }] }
  const { report } = INVOICE
  return withLanguage({ ...report, regions: { ...report.regions, body: [...report.regions.body, block, padding] } } as ReportDefinition)
}

/** `report` with `count` words at the head of its body, each a run of its own, `MAX_INLINES` a paragraph, told apart by their numbers. */
function manyWords(report: ReportDefinition, count: number): ReportDefinition {
  const paragraphs = Array.from({ length: Math.ceil(count / MAX_INLINES) }, (_, index) => ({
    id: `many-${String(index)}`,
    kind: 'text' as const,
    content: Array.from({ length: Math.min(MAX_INLINES, count - index * MAX_INLINES) }, (_, at) => ({
      kind: 'text' as const,
      text: `Wort ${String(index * MAX_INLINES + at).padStart(4, '0')} `,
    })),
  }))
  return { ...report, regions: { ...report.regions, body: [...paragraphs, ...report.regions.body] } }
}

/** The bytes of missing_words' data, answered or refused past the bound, which a refusal names. */
const answerBytes = (result: ToolResult): number => (result.ok ? bytesOf(result.data) : (dataOf<Refusal>(result).refusal.bytes ?? Number.NaN))

/** `report` with `count` paragraphs at the head of its body, each a run of one word `length` characters long or its number alone, told apart by its number. */
function wordsAtHead(report: ReportDefinition, count: number, length = 0): ReportDefinition {
  const words = Array.from({ length: count }, (_, index) => {
    const tag = `Wort ${String(index).padStart(3, '0')}`
    return {
      id: `word-${String(index)}`,
      kind: 'text' as const,
      content: [{ kind: 'text' as const, text: tag + 'a'.repeat(Math.max(0, length - tag.length)) }],
    }
  })
  return { ...report, regions: { ...report.regions, body: [...words, ...report.regions.body] } }
}

describe('propose_translation', () => {
  const { report, locale } = sales
  const hash = reportHash(report)
  const request = requestOf(report, locale)

  /** `text` read as report-ai's run reads a model's answer to `request`: an answer, never a decline or a problem, which a case that needs one refuses. */
  function readBack(text: string): TranslationAnswer {
    const reading = readAnswer(text)
    if (reading?.kind === 'declined') throw new Error('a decline is no answer to propose')
    const verdict = checkTranslation(reading, request)
    if (!verdict.ok) throw new Error(verdict.problem.detail)
    return verdict.value
  }

  // A reader of the MCP's own would hold an agent's text to other rules
  // than a model's, and one of the two would land what the other refuses.
  // Every recorded answer is read here as report-ai reads it for the
  // builders -- readAnswer, checkTranslation against the same request,
  // proposeTranslation on the same report -- and the MCP answers the same:
  // the same commands, the same hash, every entry refused and dropped as
  // report-ai refuses and drops it; an answer report-ai does not read
  // refused with the complaint the builders' model is told; a decline as
  // a decline.
  test('reads every recorded answer as report-ai reads a builder’s model’s: the same batch, the same hash, the same refusals', () => {
    const outcomes = new Set<string>()
    for (const name of RECORDED) {
      const text = answerText(name)
      const result = translationProposal(report, locale, text, hash)
      const reading = readAnswer(text)
      if (reading?.kind === 'declined') {
        outcomes.add('declined')
        expect(result, name).toMatchObject({ ok: true, data: { locale, declined: reading.reason } })
        continue
      }
      const verdict = checkTranslation(reading, request)
      if (!verdict.ok) {
        outcomes.add('unread')
        expect(result.ok, name).toBe(false)
        expect(dataOf<Refusal>(result).refusal, name).toEqual({ code: verdict.problem.kind, message: verdict.problem.detail })
        continue
      }
      const proposal = proposeTranslation(report, verdict.value)
      outcomes.add(proposal.refused.length === 0 ? 'proposed' : 'proposed with refusals')
      // Never an error for a refused entry: the proposal was made, and what it refused is asked again.
      expect(result.ok, name).toBe(true)
      expect(dataOf<Proposed>(result), name).toEqual({
        locale,
        expectedHash: proposal.expectedHash,
        commands: proposal.rows.map(({ step }) => step),
        refused: proposal.refused.map(({ key, kind, source, reason, message }) => ({ key, kind, source, reason, message })),
        dropped: proposal.dropped,
        leftEmpty: verdict.value.leftEmpty,
        stillMissing: proposal.stillMissing.length,
        later: verdict.value.later,
        noRoom: verdict.value.noRoom,
        forPerson: proposal.forPerson,
      })
    }
    // Each way an answer can come out, met by one recorded answer at least, so that the case holds each.
    expect([...outcomes].toSorted()).toEqual(['declined', 'proposed', 'proposed with refusals', 'unread'])
  })

  // The schema takes an answer as any JSON value: one passed as the object
  // a model would have written is read as that text is.
  test('reads an answer passed as a JSON value as the text that holds it', () => {
    const text = answerText('whole')
    expect(translationProposal(report, locale, JSON.parse(text) as unknown, hash)).toEqual(translationProposal(report, locale, text, hash))
  })

  // The batch is the builders' own: applied by apply_commands with the hash
  // it came with, it leaves exactly the report report-ai's proposal says
  // every row leaves, and the language lacks nothing; applied over a later
  // edit, it is refused stale and changes nothing.
  test('gives the batch apply_commands applies as one edit, to report-ai’s candidate, and refuses it stale over a later edit', () => {
    const { commands, expectedHash } = dataOf<Proposed>(translationProposal(report, locale, answerText('whole'), hash))
    const applied = applyCommands(report, commands, expectedHash)
    expect(applied.ok).toBe(true)
    expect(dataOf<{ report: ReportDefinition }>(applied).report).toEqual(proposeTranslation(report, readBack(answerText('whole'))).candidate)
    const translated = dataOf<{ report: ReportDefinition }>(applied).report
    expect(languageDiagnostics(translated, locale).filter(({ code }) => code === 'word-missing')).toEqual([])
    expect(reportIn(translated, locale).title).toBe('Rapport des ventes')
    const edited = dataOf<{ report: ReportDefinition }>(applyCommands(report, [{ command: 'setTitle', args: ['Umsatz'] }])).report
    const stale = applyCommands(edited, commands, expectedHash)
    expect(stale.ok).toBe(false)
    expect(dataOf<Refusal>(stale).refusal.code).toBe('stale-document')
  })

  // A key is a place in the request's own list: an answer read against the
  // request of another report lands each text on another word, and the
  // format and the compiler accept every one. After the partial answer's
  // four words are applied, w1 is another word than the one the answer
  // wrote for it, so the old answer is refused for the report as it is,
  // naming no hash, whose obvious retry would read it against the new
  // request.
  test('refuses an answer to another report’s request, stale, and answers no hash to retry with', () => {
    const { commands, expectedHash } = dataOf<Proposed>(translationProposal(report, locale, answerText('partial'), hash))
    const later = dataOf<{ report: ReportDefinition }>(applyCommands(report, commands, expectedHash)).report
    expect(requestOf(later, locale).asked.find(({ key }) => key === 'w1')?.source).not.toBe(request.asked.find(({ key }) => key === 'w1')?.source)
    const result = translationProposal(later, locale, answerText('whole'), hash)
    expect(result.ok).toBe(false)
    expect(dataOf<Refusal>(result).refusal.code).toBe('stale-document')
    expect(JSON.stringify(result)).not.toContain(reportHash(later))
    expect(result.summary).toContain('missing_words')
  })

  // An agent that answered the slip's message under a key of its own, or
  // under a key the request gave another word, would have it written: a
  // key not asked is dropped, as report-ai drops it, and no command of the
  // batch writes a word of the payment part.
  test('writes no word of the payment part, whatever the answer holds', () => {
    const { report: french, locale: tag } = withLanguage(INVOICE.report)
    const asked = dataOf<Asked>(missingWordsRequest(french, tag))
    const words = Object.fromEntries([...asked.request.words.map(({ key, source }) => [key, source]), ['w99', 'Facture ']])
    const result = translationProposal(french, tag, { into: tag, words }, asked.hash)
    const proposed = dataOf<Proposed>(result)
    expect(proposed.dropped).toEqual([{ key: 'w99', why: 'not-asked' }])
    expect(proposed.commands.length).toBe(asked.request.words.length)
    expect(JSON.stringify(proposed.commands)).not.toContain('"Rechnung "')
    expect(proposed.forPerson.map(({ source }) => source)).toEqual(['Rechnung '])
  })

  // A proposal of long texts, each within the format's own bound, would be
  // answered past the bound a client is told, and twice over, as the text
  // and the structure: refused whole, with what to do, and no command cut.
  // The words are short runs, whose texts the format lets run to
  // MAX_TEXT_LENGTH, where a header or a title stops at MAX_LABEL_LENGTH.
  test('refuses a proposal whose answer is past MAX_ANSWER_BYTES, whole', () => {
    const { report: short, locale: tag } = withLanguage(wordsAtHead(QUOTATION.report, 30))
    const asked = requestOf(short, tag)
    const words = Object.fromEntries(
      asked.asked.flatMap(({ key, source }) => (source.startsWith('Wort ') ? [[key, `${source}${'x'.repeat(MAX_TEXT_LENGTH - source.length)}`]] : [])),
    )
    expect(Object.keys(words)).toHaveLength(30)
    const answer = { into: tag, words }
    const verdict = checkTranslation({ kind: 'object', value: answer }, asked)
    if (!verdict.ok) throw new Error(verdict.problem.detail)
    const rows = proposeTranslation(short, verdict.value).rows
    expect(rows.length).toBe(30)
    expect(bytesOf(rows.map(({ step }) => step))).toBeGreaterThan(MAX_ANSWER_BYTES)
    const result = translationProposal(short, tag, answer, reportHash(short))
    expect(result.ok).toBe(false)
    expect(dataOf<Refusal>(result).refusal).toMatchObject({ code: 'answer-too-large', max: MAX_ANSWER_BYTES })
    expect(result.summary).toContain('fewer keys')
  })

  // An answer that writes nothing proposes nothing: said as a proposal,
  // an agent would apply an empty edit and think the language translated.
  test('says an answer of no entry proposes nothing, and is no error', () => {
    const result = translationProposal(report, locale, { into: locale, words: {} }, hash)
    expect(result.ok).toBe(true)
    expect(dataOf<Proposed>(result).commands).toEqual([])
    expect(dataOf<Proposed>(result).leftEmpty).toEqual(request.asked.map(({ key }) => key))
    expect(result.summary).toContain('Nothing proposed')
  })

  // An answer left out reaches the tool as nothing at all, which JSON writes
  // as no text: read as an answer that is no object, with the complaint a
  // model is told, and never thrown on.
  test('reads an answer left out as no answer, with the complaint a model is told', () => {
    const result = translationProposal(report, locale, undefined, hash)
    expect(result.ok).toBe(false)
    expect(dataOf<Refusal>(result).refusal.code).toBe('not-json')
  })

  // A language is asked for only where the report declares it, as
  // missing_words asks.
  test('refuses a language the report does not declare', () => {
    expect(dataOf<Refusal>(translationProposal(QUOTATION.report, 'fr-CH', answerText('whole'), reportHash(QUOTATION.report))).refusal.code).toBe('not-found')
  })
})

describe('an answer’s bound', () => {
  // At the bound an answer is answered whole, and one byte past it refused
  // whole: an answer cut to fit would drop what an agent then never asks
  // again, and one past it would be sent past what a client is told.
  test('answers data of exactly the bound and refuses one byte past it, nothing cut', () => {
    const answer: ToolResult = { ok: true, summary: 'within', data: { words: ['x'.repeat(100)] } }
    const at = bytesOf(answer.data)
    expect(withinAnswer(answer, 'then', at)).toBe(answer)
    const past = withinAnswer(answer, 'Answer fewer.', at - 1)
    expect(past.ok).toBe(false)
    expect(past.data).toEqual({ refusal: { code: 'answer-too-large', message: expect.any(String), bytes: at, max: at - 1 } })
    expect(past.summary).toContain('Answer fewer.')
  })
})
