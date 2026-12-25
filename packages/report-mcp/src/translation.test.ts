import { readdirSync, readFileSync } from 'node:fs'
import { serializeMessage, STDIO_DEFAULT_MAX_BUFFER_SIZE } from '@modelcontextprotocol/sdk/shared/stdio.js'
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
import type { TranslationAnswer, TranslationRequest } from '@formancy/report-ai'
import { addLanguage, languageDiagnostics, MAX_BATCH_COMMANDS, missingWords, translateExpression, translateWord } from '@formancy/report-core'
import { INVOICE, QUOTATION, SALES_REPORT, STARTERS } from '@formancy/report-corpus'
import {
  emptyReport,
  isLocale,
  MAX_CHART_SERIES,
  MAX_COLUMNS,
  MAX_EXPRESSION_LENGTH,
  MAX_FOOTER_ROWS,
  MAX_INLINES,
  MAX_NESTING_DEPTH,
  MAX_REGION_COMPONENTS,
  MAX_TABLE_COLUMNS,
  MAX_TEXT_LENGTH,
  MAX_WORDS,
  QR_BILL_MESSAGE_RULE,
  REGION_NAMES,
  reportHash,
  reportIn,
  reportWords,
  validateReport,
  walkComponents,
  wordExpressionSites,
} from '@formancy/report-spec'
import type { Component, ComponentKind, Inline, ReportDefinition, TableFooterRow } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { applyCommands, asSent, bytesOf, MAX_ANSWER_BYTES } from './tools.js'
import type { ToolResult } from './tools.js'
import { missingWordsRequest, translationProposal, withinAnswer, wordsAnswer } from './translation.js'
import type { PersonsWord } from './translation.js'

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

/**
 * A payment-part word as missing_words and propose_translation name it:
 * its kind, its source, the first MAX_PLACES of the places report-core
 * finds it at, and how many more -- every place being validate_report's,
 * which lists them all (#120's review, N1).
 */
const named = ({ kind, source, paths }: { readonly kind: string; readonly source: string; readonly paths: readonly string[] }) => {
  // The payment part's place first, where the person writes the word, and then the others in document order (#120's re-review, N4).
  const ordered = [...paths.filter((path) => path.startsWith('/paymentPart/')), ...paths.filter((path) => !path.startsWith('/paymentPart/'))]
  return { kind, source, places: ordered.slice(0, MAX_PLACES), otherPlaces: Math.max(0, paths.length - MAX_PLACES) }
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
  readonly forPerson: readonly { readonly kind: string; readonly source: string; readonly places: readonly string[]; readonly otherPlaces: number }[]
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
        forPerson: request.forPerson.map(named),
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
    expect(asked.forPerson).toEqual(missingWords(report, locale).forPerson.map(named))
    expect(asked.forPerson.map(({ source }) => source)).toEqual(['Rechnung '])
    expect(result.summary).toContain('forPerson')
    expect(result.summary).toContain('a person writes')
  })

  // A language whose words an agent has written but for the slip's is one
  // with nothing to ask: told to answer an empty request, an agent would
  // spend a turn on nothing, or translate the slip to have something to say.
  // So no request is answered, and no briefing to answer it under (#120's review, N3).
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
    expect(result.data).not.toHaveProperty('request')
    expect(result.data).not.toHaveProperty('briefing')
    expect(result.summary).toContain('Nothing to ask')
    expect(result.summary).toContain('forPerson')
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

  // The largest request report-ai sends a model -- a plain report of 26
  // runs, its longest body exactly MAX_MODEL_REQUEST_BYTES, the reviewer's
  // shape in #120's review -- is answered whole: held to MAX_ANSWER_BYTES, the bound
  // of a render check's data, its answer was refused, though report-ai
  // would ask a model the very request (F1). No bound refuses it now, and
  // its line is within the one every answer the format allows fits.
  test('answers the largest request report-ai sends whole, in a line no longer than the proof’s', () => {
    const { report, locale } = atTheRequestBound()
    expect(requestOf(report, locale).bytes).toBe(MAX_MODEL_REQUEST_BYTES)
    const result = missingWordsRequest(report, locale)
    expect(result.ok).toBe(true)
    expect(bytesOf(result.data)).toBeGreaterThan(MAX_ANSWER_BYTES)
    expect(lineOf(result)).toBeLessThanOrEqual(longestLine())
    // A few requests of a quarter of a megabyte, each read for an account at up to a second (25 December 2026, Intel i9-10900K under load).
  }, 30_000)

  // No bound refuses missing_words, so what holds it is this: the request
  // report-ai sends, at most MAX_MODEL_REQUEST_BYTES, is in the line twice,
  // as the structure and inside the text, each no longer than the body
  // report-ai measures; and everything beside it, built by wordsAnswer
  // itself at the largest the format allows, fits with it in the line the
  // client's stdio transport reads, so that no answer ends a client's
  // session. The worst payment part the format admits is answered within
  // it (#120's re-review, F2, F3, N6).
  test('fits every answer the format allows in the line the client’s stdio transport reads', () => {
    expect(longestLine()).toBeLessThanOrEqual(STDIO_DEFAULT_MAX_BUFFER_SIZE)
    // The slack the proof leaves, which a place it does not foresee could take: a new optional key on a kind (0088).
    expect(STDIO_DEFAULT_MAX_BUFFER_SIZE - longestLine()).toBeGreaterThan(1024 * 1024)
    const { report, locale } = worstPaymentPart()
    expect(validateReport(report).valid).toBe(true)
    const result = missingWordsRequest(report, locale)
    expect(result.ok).toBe(true)
    expect(dataOf<Asked>(result).forPerson).toHaveLength(MAX_INLINES)
    expect(lineOf(result)).toBeLessThanOrEqual(longestLine())
  })

  // The proof writes every character of a source as JSON writes the worst
  // of them, six bytes in the structure and seven in the text, which
  // escapes the structure's backslash again: a character costing more
  // would take an answer past it. Each kind JSON writes otherwise -- a
  // quote, a backslash, a line break, another control, a lone surrogate,
  // U+FFFF, U+2028 -- costs no more, and the longest locale is one LOCALE
  // admits.
  test('counts every character of a source at the most it costs in the line, and the longest locale LOCALE admits', () => {
    const cost = (code: number): number => lineOf(sourced(`x${String.fromCharCode(code)}`)) - lineOf(sourced('x'))
    expect(cost(0)).toBe(13)
    for (const code of [0x22, 0x5c, 0x0a, 0x0b, 0xd800, 0xffff, 0x2028]) expect(cost(code), code.toString(16)).toBeLessThanOrEqual(cost(0))
    expect(isLocale(LONGEST_LOCALE)).toBe(true)
    expect(isLocale(`${LONGEST_LOCALE}x`)).toBe(false)
  })

  // The proof counts each place at LONGEST_PLACE, derived from the
  // format's bounds and report-spec's walk of a report's words: a place it
  // did not foresee would go uncounted. Every kind, typed over the
  // format's kinds so that a kind added does not compile here until it has
  // a fixture, holds a word at every place it can at its last index, nested
  // as deep as the format nests, at the last column, in the longest
  // region; and every place's own part, after its component, is no longer
  // than LONGEST_PLACE's, the longest of them exactly as long. What it
  // misses is a new optional key on a kind it has (#120's re-review, F4).
  test('holds every place a word can stand at, of every kind, to LONGEST_PLACE', () => {
    let longest = 0
    for (const [kind, component] of Object.entries(DEEPEST)) {
      const report = nestedDeepest(component)
      const at = walkComponents(report).find((location) => location.component === component)?.path ?? ''
      expect(at.length, kind).toBeGreaterThan(0)
      expect(at.length, kind).toBeLessThanOrEqual(LONGEST_PREFIX.length)
      for (const { path } of [...reportWords(report), ...wordExpressionSites(report)]) {
        if (path === '/title') continue
        expect(path.startsWith(at), `${kind} ${path}`).toBe(true)
        const own = path.slice(at.length)
        longest = Math.max(longest, own.length)
        expect(own.length, `${kind} ${own}`).toBeLessThanOrEqual(LONGEST_TAIL.length)
      }
    }
    expect(longest).toBe(LONGEST_TAIL.length)
    // The payment part's places stand outside every region: the deepest of them is no longer.
    const paid = worstPaymentPart().report
    expect(Math.max(...[...reportWords(paid), ...wordExpressionSites(paid)].map(({ path }) => path.length))).toBeLessThanOrEqual(LONGEST_PLACE.length)
  })

  // A payment-part word that stands in thousands of places was answered
  // with every place, which the request never carries, and took the answer
  // past its bound for a report a save takes (#120's review, N1): it is named by its first
  // MAX_PLACES places, the payment part's first, where the person writes
  // it, though the walk meets it last (#120's re-review, N4), and a count of the rest;
  // validate_report lists every one.
  test('names a payment-part word by its first MAX_PLACES places and a count of the rest, however often it stands', () => {
    const { report, locale } = slipWordEverywhere(4_000)
    const [slip] = missingWords(report, locale).forPerson
    expect(slip?.paths).toHaveLength(4_001)
    const result = missingWordsRequest(report, locale)
    expect(result.ok).toBe(true)
    expect(slip?.paths.at(-1)).toBe('/paymentPart/message/0/text')
    expect(dataOf<Asked>(result).forPerson).toEqual([
      {
        kind: 'word',
        source: 'Rechnung ',
        places: ['/paymentPart/message/0/text', ...(slip?.paths.slice(0, MAX_PLACES - 1) ?? [])],
        otherPlaces: 4_001 - MAX_PLACES,
      },
    ])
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
    const lacking = missingWords(added, locale).rest
    for (const { kind, source } of [
      ...lacking.filter(({ kind }) => kind === 'word').slice(0, MAX_WORDS),
      ...lacking.filter(({ kind }) => kind === 'expression'),
    ]) {
      const outcome = kind === 'word' ? translateWord(full, locale, source, source) : translateExpression(full, locale, source, { cel: source })
      if (!outcome.ok) throw new Error(outcome.message)
      full = outcome.report
    }
    // Nothing can be asked, and the language lacks words all the same: how many is said, and that none of them can be asked (#120's review, N3).
    const roomless = missingWordsRequest(full, locale)
    const left = requestOf(full, locale).later
    expect(left).toBeGreaterThan(0)
    expect(roomless.data).toMatchObject({ noRoom: ['word'], later: left })
    expect(roomless.data).not.toHaveProperty('request')
    expect(roomless.data).not.toHaveProperty('briefing')
    expect(roomless.summary).toContain(`${locale} lacks ${String(left)} words and expressions, none of which can be asked`)
    expect(roomless.summary).toContain('no room left under MAX_WORDS for more words')
    expect(roomless.summary).not.toMatch(/Nothing to ask|lacks nothing|lacks no word/)
  })

  // Entries a list has no room for wait for a person to make room, not for
  // the next batch: said as asked once these land, an agent would answer,
  // apply and ask again for words no request can ask (N2).
  test('says what a list with no room leaves until there is room, beside what is asked', () => {
    const { report: added, locale } = withLanguage(manyWords(SALES_REPORT.report, MAX_BATCH_COMMANDS + 30))
    let full = added
    for (const { source } of missingWords(added, locale)
      .rest.filter(({ kind }) => kind === 'word')
      .slice(0, MAX_WORDS)) {
      const outcome = translateWord(full, locale, source, source)
      if (!outcome.ok) throw new Error(outcome.message)
      full = outcome.report
    }
    const result = missingWordsRequest(full, locale)
    const { later, noRoom, request } = dataOf<Asked>(result)
    expect(noRoom).toEqual(['word'])
    expect(request.expressions.length).toBeGreaterThan(0)
    expect(later).toBeGreaterThan(0)
    expect(result.summary).toContain(`and ${String(later)} more are left until there is room for them, or until these land`)
    expect(result.summary).not.toContain('more are asked once these land')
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
 * paragraph, so that each place's pointer is long and its run short: a
 * report a save takes, whose request report-ai sends, and whose slip's
 * word stands in every one of those places.
 */
function slipWordEverywhere(runs: number): { readonly report: ReportDefinition; readonly locale: string } {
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
  const { report } = INVOICE
  return withLanguage({ ...report, regions: { ...report.regions, body: [...report.regions.body, block] } })
}

/** The bytes of the line the client's stdio transport reads for an answer: the JSON-RPC response with the longest id, as the SDK's `serializeMessage` writes it, which its `ReadBuffer` holds whole before it reads it. */
function lineOf(result: ToolResult): number {
  return Buffer.byteLength(serializeMessage({ jsonrpc: '2.0', id: Number.MAX_SAFE_INTEGER, result: asSent(result) }))
}

/** The longest locale report-spec's `LOCALE` admits: a language of three letters, a script, and a region of three digits. */
const LONGEST_LOCALE = 'abc-Defg-123'

/** Where the deepest component the format allows stands: the foot of the longest region's list, inside `MAX_NESTING_DEPTH` columns blocks, each at its last column and its list's foot. */
const LONGEST_PREFIX =
  `/regions/${REGION_NAMES.reduce((most, name) => (name.length > most.length ? name : most))}/${String(MAX_REGION_COMPONENTS - 1)}` +
  `/columns/${String(MAX_COLUMNS - 1)}/components/${String(MAX_REGION_COMPONENTS - 1)}`.repeat(MAX_NESTING_DEPTH)

/** The longest place report-spec's walk names inside a component: an expression run in a group footer's last row, at its last cell. */
const LONGEST_TAIL = `/group/footer/${String(MAX_FOOTER_ROWS - 1)}/cells/${String(MAX_TABLE_COLUMNS - 1)}/value/expression/cel`

/** The longest pointer a word can stand at, which `DEEPEST` holds every kind to. */
const LONGEST_PLACE = LONGEST_PREFIX + LONGEST_TAIL

/** The longest source a payment-part word can have, the longer of a text's and an expression's bound. */
const LONGEST_SOURCE = Math.max(MAX_TEXT_LENGTH, MAX_EXPRESSION_LENGTH)

/** missing_words' answer, by wordsAnswer itself, whose one payment-part word is `source`: what one more character of a source costs. */
const sourced = (source: string): ToolResult =>
  wordsAnswer({
    locale: 'fr-CH',
    hash: reportHash(QUOTATION.report),
    left: { later: 0, noRoom: [], forPerson: [{ kind: 'word', source, places: [], otherPlaces: 0 }] },
    asked: { words: 0, expressions: 0 },
  })

/**
 * The longest line any missing_words answer can be, by wordsAnswer itself:
 * the request report-ai sends twice, each no longer than
 * `MAX_MODEL_REQUEST_BYTES`, and beside it -- in the longer of an answer
 * that asks and one that asks nothing -- the longest locale, the briefing,
 * every count at the largest JSON writes exactly, both lists with no room,
 * and `MAX_INLINES` payment-part words, as many as the message has runs,
 * each a source of `LONGEST_SOURCE` characters JSON writes at six bytes,
 * `MAX_PLACES` places at `LONGEST_PLACE` and a count. Built once.
 */
const longestLine = (() => {
  let line: number | undefined
  return (): number => {
    if (line !== undefined) return line
    const word: PersonsWord = {
      kind: 'expression',
      source: String.fromCharCode(0).repeat(LONGEST_SOURCE),
      places: Array.from({ length: MAX_PLACES }, () => LONGEST_PLACE),
      otherPlaces: Number.MAX_SAFE_INTEGER,
    }
    const most = Number.MAX_SAFE_INTEGER
    const left = { later: most, noRoom: ['word', 'expression'] as const, forPerson: Array.from({ length: MAX_INLINES }, () => word) }
    const hash = `sha256:${'f'.repeat(64)}`
    const asking = wordsAnswer({
      locale: LONGEST_LOCALE,
      hash,
      request: { system: translationBriefing(), user: 'null' },
      left,
      asked: { words: most, expressions: most },
    })
    const nothing = wordsAnswer({ locale: LONGEST_LOCALE, hash, left, asked: { words: 0, expressions: 0 } })
    line = 2 * MAX_MODEL_REQUEST_BYTES + Math.max(lineOf(asking), lineOf(nothing))
    return line
  }
})()

/**
 * The invoice in French, its payment part's message the worst the format
 * admits: `MAX_INLINES` runs, each a word of its own. Its literal runs hold
 * SIX's 140 characters together and no more, counted without the blanks
 * around them, whatever runs read beside them (0096): so the first and the
 * last are each a letter and its number and then characters JSON writes at
 * six bytes, half of the 140, beside `MAX_TEXT_LENGTH` less that of
 * no-break spaces, which the code never holds, the first's before its
 * characters and the last's after them; and every run between them is an
 * expression of `MAX_EXPRESSION_LENGTH`, a string of those characters,
 * which what its literal runs hold does not count.
 */
function worstPaymentPart(): { readonly report: ReportDefinition; readonly locale: string } {
  const { report } = INVOICE
  const part = report.paymentPart
  if (part === undefined || part.billingInformation !== undefined)
    throw new Error('the invoice holds no payment part, or one whose billing information shares the message’s 140')
  const costly = (index: number, length: number): string => {
    const tag = `w${String(index).padStart(2, '0')}`
    return tag + String.fromCharCode(1).repeat(length - tag.length)
  }
  const half = QR_BILL_MESSAGE_RULE.max / 2
  const blanks = '\u00a0'.repeat(MAX_TEXT_LENGTH - half)
  const expression = (index: number): Inline => ({ kind: 'expression', expression: { cel: `"${costly(index, MAX_EXPRESSION_LENGTH - 2)}"` } })
  const message: readonly Inline[] = [
    { kind: 'text', text: blanks + costly(0, half) },
    ...Array.from({ length: MAX_INLINES - 2 }, (_, index) => expression(index + 1)),
    { kind: 'text', text: costly(MAX_INLINES - 1, half) + blanks },
  ]
  return withLanguage({ ...report, paymentPart: { ...part, message } })
}

/** A run that prints words, an expression of a string. */
const WORDS_RUN: Inline = { kind: 'expression', expression: { cel: '"Wort"' } }

/** `count` runs of a paragraph, every one a word, the last an expression run, so that its place is the longest a run has. */
const runsOf = (count: number): readonly Inline[] => [...Array.from({ length: count - 1 }, (): Inline => ({ kind: 'text', text: 'Wort' })), WORDS_RUN]

/** A table's footer rows, `MAX_FOOTER_ROWS` of them, each a cell of every column, an expression run. */
const footerRows = (): readonly TableFooterRow[] =>
  Array.from({ length: MAX_FOOTER_ROWS }, () => ({
    cells: Array.from({ length: MAX_TABLE_COLUMNS }, (_, cell) => ({ column: `c${String(cell)}`, value: WORDS_RUN })),
  }))

/** The first component of `kind` the corpus's starters hold: one with no word of its own, taken as it is written. */
function ofTheCorpus<K extends ComponentKind>(kind: K): Extract<Component, { readonly kind: K }> {
  for (const { report } of STARTERS)
    for (const { component } of walkComponents(report)) if (component.kind === kind) return component as Extract<Component, { readonly kind: K }>
  throw new Error(`no starter holds a component of kind ${kind}`)
}

/**
 * A component of every kind, every place report-spec's walk finds a word
 * at filled, each at its last index: a paragraph's every run, a table's
 * every column header and value, its group's header runs and every cell of
 * every footer row and of its totals, a chart's every series label and
 * every title. Typed over the format's kinds, so that a kind added does not
 * compile here until somebody says where its words are; a kind with none
 * is any of its kind, a container empty.
 */
const DEEPEST: { readonly [K in ComponentKind]: Extract<Component, { readonly kind: K }> } = {
  text: { id: 'deep', kind: 'text', content: runsOf(MAX_INLINES) },
  image: ofTheCorpus('image'),
  qrCode: { id: 'deep', kind: 'qrCode', content: [{ kind: 'text', text: 'code' }], size: 100, errorCorrection: 'M' },
  epcQrCode: ofTheCorpus('epcQrCode'),
  line: { id: 'deep', kind: 'line', thickness: 1 },
  rectangle: { id: 'deep', kind: 'rectangle', width: 10, height: 10 },
  spacer: { id: 'deep', kind: 'spacer', height: 4 },
  columns: { id: 'deep', kind: 'columns', columns: Array.from({ length: MAX_COLUMNS }, () => ({ width: 'fill' as const, components: [] })) },
  section: { id: 'deep', kind: 'section', components: [] },
  table: {
    id: 'deep',
    kind: 'table',
    dataset: 'detail',
    columns: Array.from({ length: MAX_TABLE_COLUMNS }, (_, index) => ({
      id: `c${String(index)}`,
      header: 'Kopf',
      width: 'fill' as const,
      align: 'left' as const,
      value: WORDS_RUN,
    })),
    group: { by: { dataset: 'detail', field: 'f' }, direction: 'asc', header: runsOf(MAX_INLINES), footer: footerRows() },
    totals: footerRows(),
    emptyText: 'Leer',
    repeatHeader: true,
  },
  chart: {
    id: 'deep',
    kind: 'chart',
    chart: 'bar',
    dataset: 'detail',
    width: 300,
    height: 200,
    category: { field: { dataset: 'detail', field: 'f' }, order: 'data', nullLabel: 'Keine' },
    series: Array.from({ length: MAX_CHART_SERIES }, (_, index) => ({ id: `s${String(index)}`, label: 'Reihe', fn: 'count' as const })),
    valueFormat: { kind: 'number', scale: 0, grouping: false },
    emptyText: 'Leer',
    title: 'Titel',
    categoryTitle: 'Kategorie',
    valueTitle: 'Wert',
  },
  pageBreak: { id: 'deep', kind: 'pageBreak' },
  keepTogether: { id: 'deep', kind: 'keepTogether', components: [] },
  // A caption's words are its text runs alone (0071): every run one, the last at its last index.
  signingPlace: {
    id: 'deep',
    kind: 'signingPlace',
    signer: 'signer',
    mark: 'signature',
    width: 100,
    height: 36,
    caption: Array.from({ length: MAX_INLINES }, (): Inline => ({ kind: 'text', text: 'Wort' })),
  },
}

/** A report whose longest region holds `component` inside `MAX_NESTING_DEPTH` columns blocks, each at its last column. */
function nestedDeepest(component: Component): ReportDefinition {
  let inner = component
  for (let level = 0; level < MAX_NESTING_DEPTH; level += 1) {
    const empty = Array.from({ length: MAX_COLUMNS - 1 }, () => ({ width: 'fill' as const, components: [] }))
    inner = { id: `level-${String(level)}`, kind: 'columns', columns: [...empty, { width: 'fill', components: [inner] }] }
  }
  const region = REGION_NAMES.reduce((most, name) => (name.length > most.length ? name : most))
  const base = emptyReport('deep', 'T', 'de-CH')
  return { ...base, regions: { ...base.regions, [region]: [inner] } }
}

/** `report` with `count` words at the head of its body, each a run of its own, `MAX_INLINES` a paragraph, told apart by their numbers, a letter for each digit: hundreds of digits in one text would read as an account somewhere, and its words as a person's (0131). */
function manyWords(report: ReportDefinition, count: number): ReportDefinition {
  const paragraphs = Array.from({ length: Math.ceil(count / MAX_INLINES) }, (_, index) => ({
    id: `many-${String(index)}`,
    kind: 'text' as const,
    content: Array.from({ length: Math.min(MAX_INLINES, count - index * MAX_INLINES) }, (_, at) => ({
      kind: 'text' as const,
      text: `Wort ${String(index * MAX_INLINES + at)
        .padStart(4, '0')
        .replace(/\d/g, (digit) => 'abcdefghij'.charAt(Number(digit)))} `,
    })),
  }))
  return { ...report, regions: { ...report.regions, body: [...paragraphs, ...report.regions.body] } }
}

/**
 * The reviewer's shape in #120's review, a plain report whose request report-ai
 * still sends at its largest: 26 runs of one paragraph, every one
 * `MAX_TEXT_LENGTH` characters but the last, whose length is the longest
 * that keeps the request's longest body within `MAX_MODEL_REQUEST_BYTES`,
 * found by how far the longest is past it, and the title written in French.
 */
function atTheRequestBound(): { readonly report: ReportDefinition; readonly locale: string } {
  const base = emptyReport('plain', 'T', 'de-CH')
  const built = (last: number): ReportDefinition => {
    const words = Array.from({ length: 26 }, (_, index) => {
      const tag = `W${String(index).padStart(2, '0')}`
      return tag + 'a'.repeat((index === 25 ? last : MAX_TEXT_LENGTH) - tag.length)
    })
    const report = {
      ...base,
      regions: { ...base.regions, body: [{ id: 'p', kind: 'text' as const, content: words.map((text) => ({ kind: 'text' as const, text })) }] },
    }
    const added = addLanguage(report, 'fr-CH')
    if (!added.ok) throw new Error(added.message)
    const titled = translateWord(added.report, 'fr-CH', 'T', 'T')
    if (!titled.ok) throw new Error(titled.message)
    return titled.report
  }
  const longest = translationRequest(built(MAX_TEXT_LENGTH), 'fr-CH')
  if (longest.ok) throw new Error('the longest is within the bound')
  // Each character of the last run is one byte of the body.
  return { report: built(MAX_TEXT_LENGTH - (longest.bytes - MAX_MODEL_REQUEST_BYTES)), locale: 'fr-CH' }
}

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
        expect(result, name).toEqual(expect.objectContaining({ ok: true, data: { locale, declined: true } }))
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
        forPerson: proposal.forPerson.map(named),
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

  // A decline's reason is the agent's own, which it holds: echoed, a
  // reason of any length would go out twice, as the text and the
  // structure, past every bound an answer has, as a refused text would
  // (#120's review, F2).
  test('answers a decline as one, and echoes none of its reason, however long', () => {
    const key = Object.keys(JSON.parse(answerText('decline')) as object)[0] as string
    const reason = 'I do not write this language well enough. '.repeat(7_200)
    expect(bytesOf(reason)).toBeGreaterThan(300_000)
    const result = translationProposal(report, locale, { [key]: reason }, hash)
    expect(result).toEqual({ ok: true, summary: expect.any(String), data: { locale, declined: true } })
    expect(bytesOf(asSent(result))).toBeLessThan(1_000)
  })

  // The exported function is a library's as well as the tool's: called
  // with no hash, it would read the answer against the request of whatever
  // report it is given, which the tool's schema alone kept from happening
  // (#120's review, N6). A hash that is no string is refused, as a stale one.
  test('refuses an answer whose hash is no string, as stale', () => {
    for (const given of [undefined, null, 42]) {
      expect(dataOf<Refusal>(translationProposal(report, locale, answerText('whole'), given)).refusal.code, String(given)).toBe('stale-document')
    }
  })

  // An agent told to ask again for whatever is left would ask, round after
  // round, for the words it left empty, which the briefing tells it to
  // leave when unsure (#120's review, F3): the summary says where asking
  // again stops.
  test('says to ask again for the rest, but not for what the agent left empty or saw refused twice', () => {
    const result = translationProposal(report, locale, answerText('partial'), hash)
    expect(result.summary).toContain(
      'call missing_words on the report it answers for the rest, unless all it asks is what you left empty or saw refused the same way twice: name those to the person',
    )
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
