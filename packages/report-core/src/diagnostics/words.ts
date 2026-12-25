/**
 * What the diagnostics say of a report in a language its translations
 * declare (0063), each diagnostic naming that language.
 *
 * - **`word-missing`.** Each word the language does not translate, and
 *   each expression that prints words it does not, once, at the first
 *   place it stands. An expression run where a word stands prints words
 *   where it gives text -- a string, or a value the compiler cannot tell,
 *   which may be one -- its run prints it as text, and its source holds a
 *   quote: CEL writes every string literal between quotes, so the test
 *   can call too many expressions words and never too few, without a
 *   parser of its own.
 * - **`translation-differs`.** A translated expression that would print
 *   another thing than its source: another type, a member read that its
 *   source does not read or one it does not read that its source does, or
 *   a translation of an expression that prints no words -- a number is no
 *   language's.
 * - **Every diagnostic the report written in the language gives that its
 *   own does not**, through the same `diagnosis`: so a translation is held
 *   to every rule the report is, by the compilation that holds the
 *   report's own -- an expression's errors at each place its source
 *   stands, an e-invoice's total its page prints -- and what is decided
 *   once is not decided again here.
 * - **`unused-translation`.** A translation of a word, or of an
 *   expression, the report no longer prints: a warning, and never printed.
 *
 * A word missing leaves the report valid, so that a session, a builder and
 * a server can hold a report being translated; it is never printed in
 * another language, and the runtime refuses a render in a language whose
 * errors are not all answered.
 */
import { celPrinting, holdsAccount, reportWords, wordExpressionSites, writtenIn } from '@formancy/report-spec'
import type { ReportDefinition, Translation, WordExpressionSite } from '@formancy/report-spec'
import type { CompiledExpression } from '../expressions/compile-site.js'
import { accountHolders } from '../reach-accounts.js'
import { diagnostic } from './codes.js'
import { sentence } from './sentences.js'
import type { SentenceValue } from './sentences.js'
import type { Diagnostic, Where } from './codes.js'
import { diagnosis } from './diagnosis.js'
import type { Diagnosis } from './diagnosis.js'

/** The types an expression gives that may print as text: a string, or a value the compiler cannot tell. */
const TEXT: ReadonlySet<string> = new Set(['string', 'dyn'])

/** A quote of either kind CEL writes a string literal between. */
const QUOTE = /["']/

/** What an expression run where a word stands prints, as its own language's compilation tells: words, a value that is none, or what an error keeps from being known. */
type Verdict =
  { readonly kind: 'words'; readonly compiled: CompiledExpression } | { readonly kind: 'value'; readonly type: string } | { readonly kind: 'unknown' }

function verdict(site: WordExpressionSite, own: Diagnosis): Verdict {
  const compiled = own.compiled.expressions.get(site.path)
  // A source the compiler refuses has its own error, which refuses every render.
  if (compiled === undefined) return { kind: 'unknown' }
  const type = compiled.program.resultType
  const format = compiled.site.format?.kind
  if (TEXT.has(type) && (format === undefined || format === 'text') && QUOTE.test(site.cel)) return { kind: 'words', compiled }
  return { kind: 'value', type: format === undefined || format === 'text' ? type : `${type}, printed as a ${format}` }
}

/** Every member an expression reads, as `name.member`, sorted. */
function readsOf(compiled: CompiledExpression): readonly string[] {
  return compiled.reads.map(({ name, member }) => `${name}.${member}`).sort()
}

/** A diagnostic's identity, to tell one the written report gives from one the report's own gives. */
const keyOf = ({ code, path, message, position }: Diagnostic): string => `${code} ${path} ${message} ${position?.start ?? ''} ${position?.end ?? ''}`

/** What an expression reads, listed, or that it reads nothing. */
const orNothing = (reads: readonly string[]): SentenceValue => (reads.length === 0 ? { word: 'nothing' } : { items: reads, join: 'commas' })

/** Where a diagnostic about a site points, in `language`, at `path`. */
const atSite = (site: WordExpressionSite, path: string, language: string): Where => ({
  path,
  componentId: site.componentId,
  columnId: site.columnId,
  language,
})

/** The diagnostics of the translated expression at `entry`, standing at `sites`: one that prints no words, or one whose translation would print another thing. */
function expressionDifferences(sites: readonly WordExpressionSite[], entry: string, own: Diagnosis, written: Diagnosis, language: string): Diagnostic[] {
  return sites.flatMap((site): Diagnostic[] => {
    const said = verdict(site, own)
    if (said.kind === 'unknown') return []
    if (said.kind === 'value') {
      return [diagnostic('translation-differs', sentence('translatesNoWords', { type: said.type, language: { language } }), atSite(site, entry, language))]
    }
    const translation = written.compiled.expressions.get(site.path)
    // A translation the compiler refuses has the compiler's errors, given with the written report's.
    if (translation === undefined) return []
    const [source, theirs] = [said.compiled.program.resultType, translation.program.resultType]
    if (source !== theirs) {
      return [diagnostic('translation-differs', sentence('translatesType', { language: { language }, theirs, source }), atSite(site, entry, language))]
    }
    const [reads, translated] = [readsOf(said.compiled), readsOf(translation)]
    if (reads.join(' ') === translated.join(' ')) return []
    const differs = sentence('translatesReads', { language: { language }, theirs: orNothing(translated), source: orNothing(reads) })
    return [diagnostic('translation-differs', differs, atSite(site, entry, language))]
  })
}

/** Each word, and each expression that prints words, that `translation` does not translate: once, at the first place it stands. */
function missing(report: ReportDefinition, translation: Translation, sites: readonly WordExpressionSite[], own: Diagnosis): Diagnostic[] {
  const language = translation.locale
  const words = new Set(translation.words.map(({ word }) => word))
  const expressions = new Set(translation.expressions.map(({ cel }) => cel))
  const said = new Set<string>()
  const literal = reportWords(report).flatMap((place): Diagnostic[] => {
    if (words.has(place.text) || said.has(place.text)) return []
    said.add(place.text)
    return [diagnostic('word-missing', sentence('wordMissing', { word: place.text, language: { language } }), { ...place, language })]
  })
  const computed = sites.flatMap((site): Diagnostic[] => {
    if (expressions.has(site.cel) || said.has(site.cel) || verdict(site, own).kind !== 'words') return []
    said.add(site.cel)
    return [diagnostic('word-missing', sentence('expressionMissing', { language: { language } }), atSite(site, site.path, language))]
  })
  return [...literal, ...computed]
}

/**
 * The diagnostics of `report` in `locale`, a language its translations
 * declare, `own` its diagnosis in its own: none for its own language, or
 * one it does not declare.
 */
export function inLanguage(report: ReportDefinition, locale: string, own: Diagnosis): Diagnostic[] {
  const index = (report.translations ?? []).findIndex((translation) => translation.locale === locale)
  const translation = report.translations?.[index]
  if (translation === undefined) return []
  const base = `/translations/${index}`
  const sites = wordExpressionSites(report)
  const written = diagnosis(writtenIn(report, locale))
  const entries = new Map(translation.expressions.map(({ cel }, entry) => [cel, `${base}/expressions/${entry}/expression/cel`]))
  // Where a translated expression stands, the written report's diagnostic is the translation's, and points at it.
  const translatedAt = new Map(sites.flatMap((site) => (entries.has(site.cel) ? [[site.path, entries.get(site.cel) as string] as const] : [])))
  const differences = translation.expressions.flatMap(({ cel }, entry) =>
    expressionDifferences(
      sites.filter((site) => site.cel === cel),
      `${base}/expressions/${entry}/expression/cel`,
      own,
      written,
      locale,
    ),
  )
  const ownKeys = new Set(own.diagnostics.map(keyOf))
  const added = written.diagnostics
    .filter((found) => !ownKeys.has(keyOf(found)))
    .map(({ code, path, ...found }): Diagnostic =>
      diagnostic(code, sentence('inLanguage', { language: { language: locale }, sentence: { sentence: found.sentence } }), {
        ...found,
        path: translatedAt.get(path) ?? path,
        language: locale,
      }),
    )
  const printed = new Set(reportWords(report).map(({ text }) => text))
  const placed = new Set(sites.map(({ cel }) => cel))
  const unused = [
    ...translation.words.flatMap(({ word }, entry) =>
      printed.has(word)
        ? []
        : [
            diagnostic('unused-translation', sentence('unusedWord', { word }), {
              path: `${base}/words/${entry}`,
              language: locale,
            }),
          ],
    ),
    ...translation.expressions.flatMap(({ cel }, entry) =>
      placed.has(cel)
        ? []
        : [
            diagnostic('unused-translation', sentence('unusedExpression', {}), {
              path: `${base}/expressions/${entry}`,
              language: locale,
            }),
          ],
    ),
  ]
  return [...missing(report, translation, sites, own), ...differences, ...added, ...unused]
}

/** Where the payment part stands in a report's JSON, by the definition's own key. */
const PAYMENT_PART = `/${'paymentPart' satisfies keyof ReportDefinition}/`

/**
 * Whether the place `path`, a JSON Pointer into a report, stands in its
 * payment part: what the QR-bill's slip prints and its code encodes, which
 * no proposal changes (0039, 0048), so that a word standing there is a
 * person's to write in every language (0085, 0088).
 */
export const inPaymentPart = (path: string): boolean => path.startsWith(PAYMENT_PART)

/** A word or an expression a language lacks, by its source, and every place it stands. */
export interface MissingWord {
  readonly kind: 'word' | 'expression'
  /** A word's exact text in the report's own language, or an expression's exact source: what a translation keys it by (0063). */
  readonly source: string
  /** The JSON Pointer to each place it stands, in document order: an expression's every site, whether or not it prints words there. */
  readonly paths: readonly [string, ...string[]]
  /** Where `word-missing` stands: a word's first place, and an expression's first site that prints words, which need not be its first. */
  readonly at: string
}

/** What a language lacks, by who writes it. */
export interface MissingWords {
  /** Each that is a person's to write, by `wordsForPerson`, and no model's or agent's to translate. */
  readonly forPerson: readonly MissingWord[]
  /** Every other. */
  readonly rest: readonly MissingWord[]
}

/** Each source in `places`, with every place it stands, in the order of its first. */
function bySource(places: readonly { readonly path: string; readonly source: string }[]): Map<string, [string, ...string[]]> {
  const found = new Map<string, [string, ...string[]]>()
  for (const { path, source } of places) {
    const known = found.get(source)
    if (known === undefined) found.set(source, [path])
    else known.push(path)
  }
  return found
}

/**
 * Every word and expression `locale` lacks in `report` -- a report the
 * validator accepts -- as `word-missing` names each, in document order,
 * words first: by its source, with every place it stands, read back
 * through report-spec's one walk of a report's words, and matched at any
 * of them, since an expression's diagnostic stands at its first site that
 * prints words; a person's apart (`wordsForPerson`). The one rule
 * report-ai's request and report-mcp's verdict leave those to a person by
 * (0085, 0088, 0131). Nothing for the report's own language, or one it
 * does not declare.
 */
export function missingWords(report: ReportDefinition, locale: string): MissingWords {
  const translation = report.translations?.find((held) => held.locale === locale)
  if (translation === undefined) return { forPerson: [], rest: [] }
  return lackedIn(report, translation, wordExpressionSites(report), diagnosis(report), wordsForPerson(report))
}

/**
 * The source of every word and word expression of `report` that a person
 * writes in each language, and no model or agent translates:
 *
 * - one that stands anywhere in the payment part, which prints on the slip
 *   and is encoded in the code a bank reads (0085);
 * - one that stands in a component that holds an account (`accountHolders`),
 *   the account itself among them: a line that says where to pay sends
 *   whoever pays from the page, and a word beside the account says whose it
 *   is as much as its digits do (0131). The title stands in no component,
 *   and is read alone, in its own words and as each language says it;
 * - an expression whose literals hold an account, or that computes with a
 *   call what it prints (`celPrinting`), wherever it stands: what a
 *   translation of it prints could not be told. One that merely chooses, a
 *   plural by a number, is a model's: its translation is held to its digits.
 *
 * A word is translated once, wherever it stands, so one of either kind is a
 * person's everywhere.
 */
export function wordsForPerson(report: ReportDefinition): ReadonlySet<string> {
  const places = [
    ...reportWords(report).map(({ path, text, componentId }) => ({ kind: 'word' as const, path, source: text, componentId })),
    ...wordExpressionSites(report).map(({ path, cel, componentId }) => ({ kind: 'expression' as const, path, source: cel, componentId })),
  ]
  const holding = accountHolders(report)
  const alone = (source: string): boolean =>
    [source, ...(report.translations ?? []).flatMap(({ words }) => words.flatMap(({ word, text }) => (word === source ? [text] : [])))].some(holdsAccount)
  const personal = places.filter(
    ({ kind, path, source, componentId }) =>
      inPaymentPart(path) ||
      // A component's texts are read whole, each word of it and each expression's literals among them.
      (componentId === undefined ? alone(source) : holding.has(componentId)) ||
      (kind === 'expression' && celPrinting(source) === 'computed'),
  )
  return new Set(personal.map(({ source }) => source))
}

/**
 * What `translation` lacks of `report`, as `missingWords` says it, from
 * `own`, the report's diagnosis in its own language, `sites`, its word
 * expressions' sites, and `personal`, its `wordsForPerson`: so that every
 * declared language's is read from one diagnosis (`diagnoseByLanguage`).
 */
export function lackedIn(
  report: ReportDefinition,
  translation: Translation,
  sites: readonly WordExpressionSite[],
  own: Diagnosis,
  personal: ReadonlySet<string>,
): MissingWords {
  const missingAt = new Set(missing(report, translation, sites, own).map(({ path }) => path))
  const of = (kind: MissingWord['kind'], places: readonly { readonly path: string; readonly source: string }[]): MissingWord[] =>
    [...bySource(places)].flatMap(([source, paths]) => {
      const at = paths.find((path) => missingAt.has(path))
      return at === undefined ? [] : [{ kind, source, paths, at }]
    })
  const all = [
    ...of(
      'word',
      reportWords(report).map(({ path, text }) => ({ path, source: text })),
    ),
    ...of(
      'expression',
      sites.map(({ path, cel }) => ({ path, source: cel })),
    ),
  ]
  return { forPerson: all.filter(({ source }) => personal.has(source)), rest: all.filter(({ source }) => !personal.has(source)) }
}

/**
 * Every expression run of `report` -- a report the validator accepts --
 * where a word stands that prints words, in document order: what a
 * language translates, as `word-missing` says of each, and what the
 * builders mark and edit as a word (0063). The one verdict the diagnostics
 * give, so that the two never disagree.
 */
export function wordExpressions(report: ReportDefinition): readonly WordExpressionSite[] {
  const own = diagnosis(report)
  return wordExpressionSites(report).filter((site) => verdict(site, own).kind === 'words')
}

/**
 * Every diagnostic of `report` -- a report the validator accepts -- in
 * `locale`, a language its translations declare, each naming it: what a
 * render in that language is refused for, beside the report's own errors,
 * which refuse every render. None for the report's own language, whose
 * are `diagnose`'s, or for one it does not declare.
 */
export function languageDiagnostics(report: ReportDefinition, locale: string): Diagnostic[] {
  return inLanguage(report, locale, diagnosis(report))
}
