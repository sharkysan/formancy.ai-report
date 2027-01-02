/**
 * A part put on a report keeps each language it declares whole (0063, 0154).
 * Its own words are the report's language (`contentLocale`); each other
 * language gets the same default in its words, or the own-language word
 * where that default has none, so a Preview of the language a person is
 * looking at still prints.
 */
import { translateWord } from '@formancy/report-core'
import type { Command } from '@formancy/report-core'
import { reportWords, walkComponents } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import { contentLocale, editorText } from './text.js'
import type { MessageId } from './text.js'

/** The defaults a new part begins with, each a word of its own and none interpolated. */
const DEFAULTS: readonly MessageId[] = [
  'default.text',
  'default.qrCode',
  'default.epcBeneficiary',
  'default.emptyText',
  'default.chartEmpty',
  'default.chartCount',
  'default.chartSum',
  'default.chartNoCategory',
  'default.signingCaption',
  'default.signingDateCaption',
]

/** Whether `word` is one of the defaults a new part, or a mark, begins with. */
function isDefault(word: string, own: string): boolean {
  const from = editorText(contentLocale(own))
  return DEFAULTS.some((id) => from(id) === word)
}

/** `word` of the report's language, as `locale` says that default, or as it stands. */
function spoken(word: string, own: string, locale: string): string {
  const from = editorText(contentLocale(own))
  const into = editorText(contentLocale(locale))
  for (const id of DEFAULTS) if (from(id) === word) return into(id)
  return word
}

const idsOf = (report: ReportDefinition): Set<string> => {
  const ids = new Set<string>()
  for (const { component } of walkComponents(report)) {
    ids.add(component.id)
    if (component.kind === 'table') for (const column of component.columns) ids.add(`${component.id}/${column.id}`)
  }
  return ids
}

/**
 * `after`, an edit of `before`, with each new word written into every
 * language the report declares that did not have it. Where a part or a
 * column was put on, and where a mark brought the other default caption:
 * a line rewritten for an account is that edit's.
 */
export function wordsKept(before: ReportDefinition, after: ReportDefinition): ReportDefinition {
  const translations = after.translations
  if (translations === undefined || translations.length === 0) return after
  const hadIds = idsOf(before)
  const had = new Set(reportWords(before).map(({ text }) => text))
  const added = [...new Set(reportWords(after).map(({ text }) => text))].filter((word) => !had.has(word))
  if (added.length === 0) return after
  if (![...idsOf(after)].some((id) => !hadIds.has(id)) && !added.some((word) => isDefault(word, after.locale))) return after
  let next = after
  for (const { locale, words } of translations) {
    const held = new Set(words.map(({ word }) => word))
    for (const word of added) {
      if (held.has(word)) continue
      const outcome = translateWord(next, locale, word, spoken(word, after.locale, locale))
      if (outcome.ok) next = outcome.report
    }
  }
  return next
}

/** A command whose successful edit keeps each language the report declares whole. */
export function keepingWords<E extends object>(command: Command<E>): Command<E> {
  return (report) => {
    const made = command(report)
    return made.ok ? { ...made, report: wordsKept(report, made.report) } : made
  }
}
