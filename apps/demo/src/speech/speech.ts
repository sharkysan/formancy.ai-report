/**
 * What the page speaks: one language's sentences, and figures and days as
 * the firm's country writes them in it, which is how the runtime prints them
 * on the sheet in the same locale. A page is of one firm and in one language
 * from its address on: `/report/demo/` is the Swiss firm's in German,
 * `/report/demo/fr/` in French, `/report/demo/deutschland/` the German one's.
 */
import { createContext, useContext } from 'react'
import { LANGUAGES } from '../../../pages/src/languages.js'
import type { Language } from '../../../pages/src/languages.js'
import { DEMO, demoIn, GERMAN_DEMO } from '../../../pages/src/links.js'
import { decimal, hundredths, MOST } from '../amounts.js'
import type { Untyped } from '../amounts.js'
import { GERMAN_IN_GERMANY } from './de-de.js'
import { GERMAN } from './de.js'
import { ENGLISH } from './en.js'
import { FRENCH } from './fr.js'
import { ITALIAN } from './it.js'
import type { Words } from './words.js'

/** Where the firm is whose books the page opens. */
export type Country = 'CH' | 'DE'

export interface Speech {
  readonly language: Language
  readonly country: Country
  /** The locale the sheets are printed in: the language's, in the firm's country. */
  readonly locale: string
  readonly words: Words
  /** The way from this page to a path under the German one's address, which the other languages' lie in. */
  readonly at: (path: string) => string
  /** Hundredths in the firm's currency: `CHF 1'431.95`, `1'431.95 CHF`, `1.431,95 €`. */
  readonly money: (value: bigint) => string
  /** A quantity as the sheets print it: two places, whatever they are. */
  readonly printed: (quantity: string) => string
  /** A quantity as the page shows it: `3.25`, or `3,25`, and `1` for `1.00`. */
  readonly shown: (quantity: string) => string
  readonly count: (value: number) => string
  /** An ISO day: `30.09.2026`, and `30. September 2026`. */
  readonly day: (iso: string) => string
  readonly longDay: (iso: string) => string
  /** The month an ISO day is in: `September 2026`, and as short as a chart's label. */
  readonly month: (iso: string) => string
  readonly shortMonth: (iso: string) => string
  /** Why what was typed is no quantity. */
  readonly untyped: (why: Untyped) => string
}

const CURRENCY: Readonly<Record<Country, 'CHF' | 'EUR'>> = { CH: 'CHF', DE: 'EUR' }
const WORDS: Readonly<Record<string, Words>> = { 'de-CH': GERMAN, 'fr-CH': FRENCH, 'it-CH': ITALIAN, 'en-CH': ENGLISH, 'de-DE': GERMAN_IN_GERMANY }

/** The directory of `language`'s page under the first one's: `fr/`, and none for German's own. Where the product pages lead, it stands. */
export const directoryOf = (language: Language): string => demoIn(language).slice(DEMO.length)
/** The directory of the page of the firm in `country`, in German: the Swiss one's was there first. */
export const directoryIn = (country: Country): string => (country === 'DE' ? GERMAN_DEMO.slice(DEMO.length) : '')

/** The narrow space some engines set between French thousands, as wide as the runtime prints it on the sheet (0092). */
const spaced = (figure: string): string => figure.replaceAll('\u202f', '\u00a0')

/** What the page of the firm in `country` speaks in `language`; an error for a page there is none of. */
export function speak(language: Language, country: Country = 'CH'): Speech {
  const locale = `${language}-${country}`
  const words = WORDS[locale]
  if (words === undefined) throw new Error(`no page of this app is in ${locale}`)
  const currency = new Intl.NumberFormat(locale, { style: 'currency', currency: CURRENCY[country] })
  const places = new Intl.NumberFormat(locale, { minimumFractionDigits: 2 })
  const whole = new Intl.NumberFormat(locale)
  const point = places.formatToParts(0).find(({ type }) => type === 'decimal')?.value ?? '.'
  const dated = (options: Intl.DateTimeFormatOptions) => {
    const format = new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' })
    return (iso: string): string => format.format(new Date(`${iso}T00:00:00Z`))
  }
  const [medium, long] = [dated({ dateStyle: 'medium' }), dated({ dateStyle: 'long' })]
  /** The first of a month as a sentence says it, which `Intl` leaves a bare one. */
  const first = (day: string): string => (language === 'fr' ? day.replace(/^1(?=\s)/, '1er') : language === 'it' ? day.replace(/^1(?=\s)/, '1°') : day)
  return {
    language,
    country,
    locale,
    words,
    at: (path) => `${language === 'de' && country === 'CH' ? '' : '../'}${path}` || './',
    // By their digits: Intl reads a string without making a float of it.
    money: (value) => spaced(currency.format(decimal(value) as Intl.StringNumericLiteral)),
    printed: (quantity) => spaced(places.format(decimal(hundredths(quantity)) as Intl.StringNumericLiteral)),
    shown: (quantity) =>
      quantity
        .replace(/\.00$/, '')
        .replace(/(\.\d)0$/, '$1')
        .replace('.', point),
    count: (value) => spaced(whole.format(value)),
    day: (iso) => first(medium(iso)),
    longDay: (iso) => first(long(iso)),
    month: dated({ month: 'long', year: 'numeric' }),
    shortMonth: dated({ month: 'short', year: '2-digit' }),
    untyped: (why) => (why === 'large' ? words.quantity.large(whole.format(MOST)) : words.quantity[why]),
  }
}

/** What the page whose `<html lang>` is `tag` speaks: the language, and the firm's country it is written for. */
export const speakAs = (tag: string): Speech => speak(languageOf(tag), tag.endsWith('-DE') ? 'DE' : 'CH')

/** The language a page's `<html lang>` names; a page that names none of the four is no page of this app. */
export function languageOf(tag: string): Language {
  const found = LANGUAGES.find((language) => tag === language || tag.startsWith(`${language}-`))
  if (found === undefined) throw new Error(`the page is in ${JSON.stringify(tag)}, which this app does not speak`)
  return found
}

const Spoken = createContext<Speech | undefined>(undefined)
export const SpeechProvider = Spoken.Provider

export function useSpeech(): Speech {
  const speech = useContext(Spoken)
  if (speech === undefined) throw new Error('nothing says which language the page is in: render it inside a SpeechProvider')
  return speech
}
