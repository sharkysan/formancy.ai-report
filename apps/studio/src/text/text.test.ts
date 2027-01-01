import { EDITOR_LOCALES } from '@formancy/report-builder-core'
import { describe, expect, test } from 'vitest'
import type { StudioMessage } from './en.js'
import { counted, LANGUAGES, languagesOf, localeOf, pageOf, STUDIO_TEXT, studioText } from './text.js'

/** The placeholders of a message, in any order: a language may put the count first. */
const placeholders = (message: string): string[] => [...message.matchAll(/\{(\w+)\}/g)].map(([, name]) => name as string).sort()

/** Words that are the same in a language and in English. */
const ALIKE: { readonly [locale: string]: readonly StudioMessage[] } = {
  'de-CH': ['colour.orange', 'family.modern', 'whole.normal', 'place.text', 'status.says', 'pdf.zoom', 'own.format.woff', 'own.format.woff2', 'own.format.eot'],
  'fr-CH': [
    'whole.normal',
    'colour.orange',
    'colour.teal',
    'colour.violet',
    'font.italicSign',
    'pdf.zoom',
    'pdf.pages',
    'own.format.woff',
    'own.format.woff2',
    'own.format.eot',
    'own.format.type-1',
  ],
}

describe("the Studio's words", () => {
  // A placeholder a translation dropped would print a sentence without its
  // number or its name, and one it misspelt a brace.
  test('fill the same places in every language', () => {
    for (const locale of EDITOR_LOCALES)
      for (const id of Object.keys(STUDIO_TEXT.en) as StudioMessage[])
        expect(placeholders(STUDIO_TEXT[locale][id]), `${locale} ${id}`).toEqual(placeholders(STUDIO_TEXT.en[id]))
  })

  // An English message left in a translation is the screen in two languages
  // this exists to end; the few that are one word in both are listed.
  test('are translated, but for the words both languages share', () => {
    for (const locale of ['de-CH', 'fr-CH'] as const) {
      const same = (Object.keys(STUDIO_TEXT.en) as StudioMessage[]).filter((id) => STUDIO_TEXT[locale][id] === STUDIO_TEXT.en[id])
      expect([...same].sort(), locale).toEqual([...(ALIKE[locale] ?? [])].sort())
    }
  })

  // "1 problems" is the typed-in string CLAUDE.md's rule for numbers is
  // against, and French takes no plural for none.
  test('count in each language, through Intl', () => {
    expect(counted('en', 'status.refused', 1)).toBe('not printed, 1 problem.')
    expect(counted('en', 'status.refused', 1234)).toBe('not printed, 1,234 problems.')
    expect(counted('de-CH', 'status.warnings', 1)).toBe('aktuell, mit 1 Warnung.')
    expect(counted('de-CH', 'status.warnings', 2)).toBe('aktuell, mit 2 Warnungen.')
    expect(counted('fr-CH', 'status.refused', 1)).toBe('non imprimé, 1 problème.')
    expect([pageOf('en', 2, 12), pageOf('de-CH', 2, 12), pageOf('fr-CH', 2, 12)]).toEqual(['Page 2 of 12', 'Seite 2 von 12', 'Page 2 sur 12'])
  })

  // A German's browser says de or de-DE, and the editor's words are de-CH:
  // asked for the tag alone it would open in English for them all.
  test('open in the first of a browser’s languages the editor speaks, whatever its country, and in English for none', () => {
    expect(localeOf(['de-DE', 'en'])).toBe('de-CH')
    expect(localeOf(['it-CH', 'fr', 'de'])).toBe('fr-CH')
    expect(localeOf(['en-US', 'de'])).toBe('en')
    expect(localeOf(['it-IT', 'ja'])).toBe('en')
    expect(localeOf([])).toBe('en')
  })

  // A German's browser made a German Studio of a link on an English page, whose words name buttons that were not there.
  test('open in the one the address names before the browser’s, and as without it where it names none the editor speaks', () => {
    const german = ['de-DE', 'en']
    const opened = (search: string): string => localeOf(languagesOf(search, german))
    expect([opened('?lang=en'), opened('?lang=fr-CA'), opened('?x=1&lang=FR')]).toEqual(['en', 'fr-CH', 'fr-CH'])
    expect([opened(''), opened('?lang='), opened('?lang=it'), opened('?lang=<b>')]).toEqual(Array(4).fill('de-CH'))
  })

  // A language the editor speaks and the bar does not offer could only be
  // had by changing the browser's.
  test('are offered in every language the editor speaks, each by its own name', () => {
    expect(LANGUAGES.map(({ locale }) => locale)).toEqual([...EDITOR_LOCALES])
    expect(new Set(LANGUAGES.map(({ name }) => name)).size).toBe(LANGUAGES.length)
    expect(() => studioText('en')('skip')).not.toThrow()
  })
})
