import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { isValidElement } from 'react'
import type { ReactNode } from 'react'
import { describe, expect, test } from 'vitest'
import { LANGUAGES } from '../../../pages/src/languages.js'
import type { Language } from '../../../pages/src/languages.js'
import { memoryFirm } from '../test-firm.js'
import { firmInWords } from './firm-in-words.js'
import { directoryIn, directoryOf, languageOf, speak, speakAs } from './speech.js'

const plain = (text: string): string => text.replaceAll(/\s/g, ' ')

describe('figures and days', () => {
  // A sheet is printed by the runtime and spoken of by the page: "CHF 1'431.95"
  // beside "1'431.95 CHF" is one amount written by two hands, and what is
  // tinted on the sheet is found by how the page writes it.
  test.each([
    ['de', "CHF 1'431.95", "1'200.50", '3.25', '30.09.2026', 'September 2026'],
    ['fr', "1'431.95 CHF", "1'200,50", '3,25', '30 sept. 2026', 'septembre 2026'],
    ['it', 'CHF 1431.95', '1200.50', '3.25', '30 set 2026', 'settembre 2026'],
    ['en', "CHF 1'431.95", "1'200.50", '3.25', '30 Sept 2026', 'September 2026'],
  ] as const)('are written as %s writes them', (language, amount, printed, shown, day, month) => {
    const speech = speak(language)
    expect([speech.money(143_195n), speech.printed('1200.50'), speech.shown('3.25'), speech.day('2026-09-30'), speech.month('2026-09-30')].map(plain)).toEqual([
      amount,
      printed,
      shown,
      day,
      month,
    ])
  })

  test('are written in Germany as Germany writes them, in euro', () => {
    const { money, printed, shown, day, month, locale } = speak('de', 'DE')
    expect(locale).toBe('de-DE')
    expect([money(143_195n), printed('1200.50'), shown('3.25'), day('2026-09-30'), month('2026-09-30')].map(plain)).toEqual([
      '1.431,95 €',
      '1.200,50',
      '3,25',
      '30.09.2026',
      'September 2026',
    ])
  })

  test('a whole quantity is shown without its places, and read back as it is shown', () => {
    expect(['1.00', '3.50', '100.00'].map(speak('de').shown)).toEqual(['1', '3.5', '100'])
    expect(['1.00', '3.50', '100.00'].map(speak('fr').shown)).toEqual(['1', '3,5', '100'])
  })
})

/** Every text in `words`: each function's answer to made-up values, each fragment's own text. */
function textsOf(words: unknown, at = ''): readonly (readonly [at: string, text: string])[] {
  if (typeof words === 'string') return [[at, words]]
  if (typeof words === 'function')
    return textsOf(ANSWERS[at.split('.').at(-1) ?? '']?.(words as (...values: unknown[]) => unknown) ?? words('A', 'B', 'C', 'D'), at)
  if (isValidElement<{ readonly children?: ReactNode }>(words))
    return textsOf(
      [words.props.children]
        .flat(3)
        .filter((child) => typeof child === 'string')
        .join(' '),
      at,
    )
  if (typeof words !== 'object' || words === null) return []
  return Object.entries(words).flatMap(([key, value]) => textsOf(value, at === '' ? key : `${at}.${key}`))
}
/** The functions that take something else than texts. */
const ANSWERS: Readonly<Record<string, (words: (...values: unknown[]) => unknown) => unknown>> = {
  worked: (words) => words([{ hours: '1', day: '2' }], '3'),
}

describe('the page’s words', () => {
  // A sentence copied from the German and never translated compiles.
  test.each(['fr', 'it', 'en'] as const)('are all in %s', (language) => {
    const german = new Map(textsOf(speak('de').words))
    // An abbreviation all four share, and a name.
    const shared = new Set(['units.h.short', 'units.m.short'])
    const own = textsOf(speak(language).words).filter(([at]) => !at.startsWith('firm.'))
    expect(own.map(([at]) => at)).toEqual([...german.keys()])
    expect(own.filter(([at, text]) => text === german.get(at) && !shared.has(at))).toEqual([])
    for (const [heading, text] of Object.entries(speak(language).words.firm)) expect([heading, text === '']).toEqual([heading, false])
  })

  // The German firm's page is a page of its own: «grösser» or "MWST" on it, or
  // a sentence that sends its reader to Nora, is the Swiss one's left behind.
  test('in Germany are Germany’s, for every sentence the Swiss page has', () => {
    const [swiss, own] = [textsOf(speak('de').words), textsOf(speak('de', 'DE').words)]
    const more = (at: string): boolean => at.startsWith('eInvoice.') || at === 'opening.why'
    expect(own.map(([at]) => at).filter((at) => !more(at))).toEqual(swiss.map(([at]) => at))
    expect(own.filter(([, text]) => /[«»]|MWST|CHF|Nora|Rapport|Offert|QR-Zahlteil|Haustechnik AG|gröss|liess/.test(text))).toEqual([])
    expect(own.filter(([at]) => more(at)).length).toBeGreaterThan(30)
    expect(() => speak('fr', 'DE')).toThrow('no page of this app is in fr-DE')
  })

  // A sentence put where another belongs reads well and says the wrong thing:
  // the turnover was explained as an e-invoice.
  test.each([...LANGUAGES.map((language) => speak(language)), speak('de', 'DE')].map((speech) => [speech.locale, speech.words] as const))(
    'in %s say no sentence in two places',
    (_, words) => {
      const long = textsOf(words).filter(([, text]) => text.length > 40)
      expect(long.filter(([at, text]) => long.some(([other, same]) => other !== at && same === text))).toEqual([])
    },
  )

  // Data deletes a copy an hour after it was made, in use or not. A visitor who
  // had clicked all along read that it went for want of a click.
  test('say in every language that a copy lives an hour at most, before it is made and once it is gone', () => {
    const hour = {
      'de-CH': 'spätestens nach einer Stunde',
      'de-DE': 'spätestens nach einer Stunde',
      'fr-CH': 'au plus tard après une heure',
      'it-CH': 'al più tardi dopo un’ora',
    }
    const silent = [...LANGUAGES.map((language) => speak(language)), speak('de', 'DE')].flatMap(({ locale, words }) => {
      const says = (hour as Record<string, string>)[locale] ?? 'after an hour at the latest'
      return [words.opening.hint, words.refusals.gone].filter((text) => !text.includes(says)).map((text) => [locale, text])
    })
    expect(silent).toEqual([])
  })

  // The demo keeps a code made from the visitor's address while it counts
  // their copies (formancy.ai-data 0227). Whoever starts one is told so before
  // they do, in their language, with what the code gives away.
  test('say in every language, before the start, what is kept of a visitor to count their copies', () => {
    const says: Readonly<Record<string, readonly string[]>> = {
      'de-CH': ['IP-Adresse', 'eine Stunde', 'errechnen'],
      'de-DE': ['IP-Adresse', 'eine Stunde', 'errechnen'],
      'fr-CH': ['adresse IP', 'une heure', 'retrouver'],
      'it-CH': ['indirizzo IP', 'un’ora', 'risalire'],
    }
    const silent = [...LANGUAGES.map((language) => speak(language)), speak('de', 'DE')].flatMap(({ locale, words }) =>
      (says[locale] ?? ['IP address', 'an hour', 'work it out']).filter((word) => !words.opening.keeps.includes(word)).map((word) => [locale, word]),
    )
    expect(silent).toEqual([])
  })

  // French sets a no-break space before a double mark: an ordinary one leaves
  // a lone "?" at the head of the next line.
  test('in French keep a double mark with its word', () => {
    expect(textsOf(speak('fr').words).filter(([, text]) => / [:;?!»…]|« /.test(text))).toEqual([])
  })

  // The headings of the firm are found by the database's own words: one
  // language that lacks what another has prints half its sheet in German.
  test('name the same of the firm’s headings in each language', () => {
    const [french, italian, english] = (['fr', 'it', 'en'] as const).map((language) => Object.keys(speak(language).words.firm))
    expect(italian).toEqual(french)
    expect(english).toEqual(french)
    expect(french?.length).toBeGreaterThan(30)
  })
})

describe('the firm’s own headings', () => {
  // "Mär 26" under a bar of a French chart, and "Heizung" beside its slice.
  test('are in the page’s language, and what nobody translated stays as it is', async () => {
    const [read] = [firmInWords(memoryFirm(), speak('fr'))]
    const [groups, years, tables] = await Promise.all([read.turnoverData(), read.turnoverYearsData(), read.contentsData()])
    if (!groups.ok || !years.ok || !tables.ok) throw new Error('the memory firm refused')
    expect(plain(JSON.stringify(groups.value.detail?.slice(0, 3)))).toContain('"label":"oct. 25","name":"Main-d’œuvre"')
    expect(years.value.detail?.map(({ label }) => plain(String(label)))).toContain('mars 26')
    expect(tables.value.detail?.map(({ name, holds }) => [name, holds])).toEqual([
      ['Commandes', 'En cours, exécutées ou facturées'],
      // The memory firm's own, which the demo's database does not say.
      ['Factures', 'Betrag und Frist'],
    ])
  })

  test('are left alone in German', () => {
    const firm = memoryFirm()
    expect(firmInWords(firm, speak('de'))).toBe(firm)
  })
})

describe('the five pages', () => {
  const pageAt = (directory: string) =>
    new DOMParser().parseFromString(readFileSync(join(import.meta.dirname, '../..', directory, 'index.html'), 'utf8'), 'text/html')
  const headOf = (language: Language) => pageAt(directoryOf(language))
  const GERMANY = ['de-DE', 'https://formancy.ai/report/demo/deutschland/']
  // A search engine shows the page in the reader's language only where each
  // of them names all of them, itself among them, and its own address.
  test.each(LANGUAGES)('%s says its language, its own address and the others’', (language) => {
    const head = headOf(language)
    const at = (each: Language) => `https://formancy.ai/report/demo/${directoryOf(each)}`
    expect(languageOf(head.documentElement.lang)).toBe(language)
    expect(head.querySelector('link[rel=canonical]')?.getAttribute('href')).toBe(at(language))
    expect([...head.querySelectorAll('link[rel=alternate]')].map((link) => [link.getAttribute('hreflang'), link.getAttribute('href')])).toEqual([
      ['de', at('de')],
      GERMANY,
      ...LANGUAGES.filter((each) => each !== 'de').map((each) => [each, at(each)]),
      ['x-default', at('en')],
    ])
  })

  test('and the German firm’s is Germany’s, at an address of its own', () => {
    const head = pageAt(directoryIn('DE'))
    expect(speakAs(head.documentElement.lang)).toMatchObject({ language: 'de', country: 'DE' })
    expect(head.querySelector('link[rel=canonical]')?.getAttribute('href')).toBe(GERMANY[1])
    const [title, description] = [head.title, head.querySelector('meta[name=description]')?.getAttribute('content') ?? '']
    expect([title.length > 20 && title.length <= 60, description.length > 70 && description.length <= 185]).toEqual([true, true])
    expect(title).not.toBe(headOf('de').title)
  })

  test('have a title and a description of their own', () => {
    const said = LANGUAGES.map((language) => headOf(language)).map((head) => [
      head.title,
      head.querySelector('meta[name=description]')?.getAttribute('content') ?? '',
    ])
    expect(new Set(said.flat()).size).toBe(8)
    for (const [title = '', description = ''] of said)
      expect([title.length > 20 && title.length <= 60, description.length > 70 && description.length <= 185]).toEqual([true, true])
  })

  test('are the only ones: another tag is refused', () => {
    expect(() => languageOf('rm-CH')).toThrow('does not speak')
  })
})
