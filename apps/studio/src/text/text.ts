/**
 * The Studio's own words in the three languages the editor speaks, and the
 * one it speaks now (0114).
 *
 * A visitor's browser says which language it opens in, and the bar changes
 * it: the bar, the Preview and every editor at once, since a screen in two
 * languages is read in neither. The page holds the choice and nothing
 * keeps it: a reload asks the browser again.
 */
import { createContext, use } from 'react'
import { EDITOR_LOCALES } from '@formancy/report-builder-core'
import type { EditorLocale } from '@formancy/report-builder-core'
import { DE_CH } from './de-ch.js'
import { EN } from './en.js'
import type { StudioMessage, StudioWords } from './en.js'
import { FR_CH } from './fr-ch.js'

export const STUDIO_TEXT: { readonly [L in EditorLocale]: StudioWords } = { en: EN, 'de-CH': DE_CH, 'fr-CH': FR_CH }

/** Each language as somebody who reads it finds it. */
export const LANGUAGES: ReadonlyArray<{ readonly locale: EditorLocale; readonly name: string }> = [
  { locale: 'en', name: 'English' },
  { locale: 'de-CH', name: 'Deutsch' },
  { locale: 'fr-CH', name: 'Français' },
]

/** Fills a message: `{name}` from `values`. */
export type StudioText = (id: StudioMessage, values?: Readonly<Record<string, string | number>>) => string

export function studioText(locale: EditorLocale): StudioText {
  const words = STUDIO_TEXT[locale]
  return (id, values = {}) => words[id].replace(/\{(\w+)\}/g, (whole, name: string) => (Object.hasOwn(values, name) ? String(values[name]) : whole))
}

/** The words counted things take, "one" or "other", with the number written, in `locale`. */
export function counted(locale: EditorLocale, id: 'status.warnings' | 'status.refused', count: number): string {
  const form = new Intl.PluralRules(locale).select(count) === 'one' ? 'one' : 'other'
  return studioText(locale)(`${id}.${form}`, { count: new Intl.NumberFormat(locale).format(count) })
}

/** "Page 2 of 12". */
export function pageOf(locale: EditorLocale, page: number, pages: number): string {
  const number = new Intl.NumberFormat(locale)
  return studioText(locale)('pdf.page', { page: number.format(page), pages: number.format(pages) })
}

/** The first of `languages`, a browser's in its order, that the editor speaks in any country's form; English where none is. */
export function localeOf(languages: readonly string[]): EditorLocale {
  for (const tag of languages) {
    const language = tag.toLowerCase().split('-')[0]
    const found = EDITOR_LOCALES.find((locale) => locale.split('-')[0] === language)
    if (found !== undefined) return found
  }
  return 'en'
}

/** The languages a page is asked for in, the first first: what the address names by `?lang=` (0146), then the `browser`'s own. */
export const languagesOf = (search: string, browser: readonly string[]): readonly string[] => [...new URLSearchParams(search).getAll('lang'), ...browser]

/** The language the page is in: English where nothing says otherwise. */
export const StudioLocale = createContext<EditorLocale>('en')

/** The Studio's words in the language the page is in. */
export function useStudioText(): { readonly t: StudioText; readonly locale: EditorLocale } {
  const locale = use(StudioLocale)
  return { t: studioText(locale), locale }
}
