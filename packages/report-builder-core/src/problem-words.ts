/**
 * A problem said in the editor's language (0115): report-core's sentence,
 * which a diagnostic carries as data, written from this language's table.
 *
 * In English it is the diagnostic's own `message`. In the other two each
 * sentence report-core can say has one here, a table over them all, so one
 * it gains does not compile until it is written; what the compiler says of
 * its own is English in every language, and a sentence says so before it.
 */
import { writeSentence } from '@formancy/report-core'
import type { Diagnostic, SentenceId, SentenceLanguage, SentenceWord } from '@formancy/report-core'
import { languageName } from './languages.js'
import { PROBLEMS_DE_CH } from './text-problems-de-ch.js'
import { PROBLEMS_FR_CH } from './text-problems-fr-ch.js'
import type { EditorLocale } from './text.js'

/** One language's words for what a problem says. */
export interface ProblemWords {
  readonly sentences: { readonly [I in SentenceId]: string }
  readonly words: { readonly [W in SentenceWord]: string }
  /** The terms of an e-invoice a problem names, by their number in EN 16931, with no article, since each stands after a colon. */
  readonly terms: Readonly<Record<string, string>>
  /** What any other term is called, before its number. */
  readonly term: string
  readonly quoted: readonly [open: string, close: string]
}

export const PROBLEM_WORDS: { readonly [L in Exclude<EditorLocale, 'en'>]: ProblemWords } = { 'de-CH': PROBLEMS_DE_CH, 'fr-CH': PROBLEMS_FR_CH }

/** The most characters a problem quotes of a name, as report-core's English does. */
const QUOTED = 40

/** How `locale` writes a sentence of report-core's. */
function languageOf(locale: Exclude<EditorLocale, 'en'>): SentenceLanguage {
  const { sentences, words, terms, term, quoted } = PROBLEM_WORDS[locale]
  const [open, close] = quoted
  const list = (type: Intl.ListFormatType) => new Intl.ListFormat(locale, { type })
  return {
    sentences,
    words,
    quote: (text) => `${open}${text.length > QUOTED ? `${text.slice(0, QUOTED)}…` : text}${close}`,
    join: (items, how) => (how === 'commas' ? items.join(', ') : list(how === 'or' ? 'disjunction' : 'conjunction').format(items)),
    language: (tag) => languageName(tag, locale),
    // report-spec ends what it calls a term with its number in brackets.
    term: (what) => {
      const number = /\((B[TG]-\d+)\)$/.exec(what)?.[1]
      return number === undefined ? what : Object.hasOwn(terms, number) ? `${terms[number] as string} (${number})` : `${term} ${number}`
    },
  }
}

/** What `diagnostic` says, in `locale`. */
export const problemSaid = (diagnostic: Pick<Diagnostic, 'message' | 'sentence'>, locale: EditorLocale): string =>
  locale === 'en' ? diagnostic.message : writeSentence(diagnostic.sentence, languageOf(locale))
