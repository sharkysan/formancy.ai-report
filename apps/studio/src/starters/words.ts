/**
 * What the bar says of a starter in the language the page is in (0114): its
 * name in the picker, what it shows, and the example changes it offers.
 *
 * English is where the Studio has always said it: the name from the
 * starter's id, what it proves from the corpus, and the examples in
 * `examples.ts`, which the browser gate reads. The other two languages are
 * tables of their own, one entry a starter; `words.test.ts` holds each to
 * the starters the picker lists and to as many examples as English has, so
 * that a starter added in one language is missing in none.
 */
import { editorText } from '@formancy/report-builder-core'
import type { EditorLocale, MessageId } from '@formancy/report-builder-core'
import type { ReportDefinition } from '@formancy/report-runtime'
import { STARTERS_DE_CH } from '../text/starters-de-ch.js'
import { STARTERS_FR_CH } from '../text/starters-fr-ch.js'
import type { StudioStarter } from './codec.js'
import { changeExamples } from './examples.js'

/** One language's words for every starter, by its id. An e-invoice has no name here: the builder has the word for each kind. */
export type StarterWords = Readonly<Record<string, { readonly name?: string; readonly shows: string; readonly changes: readonly string[] }>>

export const STARTER_WORDS: { readonly [L in Exclude<EditorLocale, 'en'>]: StarterWords } = { 'de-CH': STARTERS_DE_CH, 'fr-CH': STARTERS_FR_CH }

/** The entry of the starter `id` in `locale`; a RangeError where it has none, rather than another language's words. */
function entry(id: string, locale: Exclude<EditorLocale, 'en'>): StarterWords[string] {
  const words = Object.hasOwn(STARTER_WORDS[locale], id) ? STARTER_WORDS[locale][id] : undefined
  if (words === undefined) throw new RangeError(`the Studio has no ${locale} words for the starter '${id}': write them in text/starters-*.ts`)
  return words
}

/** The builder's word for each kind of e-invoice, as its heading names it: "Factur-X: E-invoice" (0044). */
const KIND: Readonly<Record<NonNullable<ReportDefinition['eInvoice']>['kind'], MessageId>> = { facturX: 'kind.facturX', xrechnung: 'kind.xrechnung' }

/**
 * What the picker calls a starter. An e-invoice, by its kind, in the
 * builder's words: "E-invoice (Factur-X)" and "E-invoice (XRechnung)",
 * one template in both kinds, each billing its own buyer (0065). Any other,
 * in English, from its id: 'grouped-equipment' is "Grouped equipment".
 */
export function starterLabel(starter: Pick<StudioStarter, 'id' | 'report'>, locale: EditorLocale = 'en'): string {
  const invoice = starter.report.eInvoice
  const words = editorText(locale)
  if (invoice !== undefined) return `${words('outline.eInvoice')} (${words(KIND[invoice.kind])})`
  if (locale !== 'en') {
    const { name } = entry(starter.id, locale)
    if (name === undefined) throw new RangeError(`the starter '${starter.id}' has no ${locale} name, and is no e-invoice the builder names`)
    return name
  }
  const named = starter.id.split('-').join(' ')
  return `${named.charAt(0).toUpperCase()}${named.slice(1)}`
}

/** What the starter shows, as the bar goes on after "Shows". */
export const starterShows = (starter: Pick<StudioStarter, 'id' | 'proves'>, locale: EditorLocale): string =>
  locale === 'en' ? starter.proves : entry(starter.id, locale).shows

/** The example changes the bar offers for the starter `id`. */
export const starterExamples = (id: string, locale: EditorLocale): readonly string[] => (locale === 'en' ? changeExamples(id) : entry(id, locale).changes)
