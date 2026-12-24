/**
 * What a host's sample customers read of the text selected (0119).
 *
 * A person who writes a sentence sees it with one customer's values, if
 * any; the one whose value is missing, or whose name is long, is met once
 * the letter is out. A host gives the editor a few customers, each by a
 * name and by a function that reads the report's texts for them -- its
 * data, and report-runtime's `readTexts`, are the host's, so nothing here
 * depends on the runtime, holds a customer's values or decides what
 * prints. What is read is held for the report and the language it was read
 * of, and never leaves the state: a model is asked from the report alone.
 */
import type { Inline, ReportDefinition, TextComponent } from '@formancy/report-spec'
import type { PropertyRow, SampleLine, SampleLines } from './model-properties.js'
import type { EditorLocale, EditorText, MessageId } from './text.js'
import { typedValues } from './typed-values.js'

/** What became of a text for a customer, as report-runtime's `TextReading` says it. */
export const SAMPLE_KINDS = ['printed', 'gap', 'replaced', 'omitted', 'refused', 'hidden'] as const

export interface SampleReading {
  readonly kind: (typeof SAMPLE_KINDS)[number]
  readonly text: string
  /** What is missing, by the labels a person knows. */
  readonly missing: readonly string[]
}

/** A value of a customer's, as a text would hold it, and what it prints: report-runtime's `PrintedValue` is one. */
export interface SampleValue {
  readonly run: Inline
  readonly text: string
}

/**
 * Every text of a report by its id as a customer reads it, or that a
 * preview for them is refused: report-runtime's `TextsRead` is one. With
 * their `values`, `readValues`'s, the editor notices one typed by hand
 * (0120).
 */
export type SampleTexts =
  { readonly ok: true; readonly texts: ReadonlyMap<string, SampleReading>; readonly values?: readonly SampleValue[] } | { readonly ok: false }

/** One of a host's sample customers. */
export interface SampleCustomer {
  /** What a person knows them by. */
  readonly name: string
  /** The texts of `report`, printed in `locale`, for this customer. Called again once either is another. */
  readonly read: (report: ReportDefinition, locale: string) => SampleTexts
}

/** Each customer beside what they read, or null where that could not be read. */
type Read = readonly { readonly name: string; readonly texts: ReadonlyMap<string, SampleReading> | null; readonly values: readonly SampleValue[] }[]

export type Samples = (report: ReportDefinition, locale: string) => Read

/** The host's customers, read once for each report and language: a report is another object after every edit. */
export function samplesOf(customers: readonly SampleCustomer[] = []): Samples {
  const held = new WeakMap<ReportDefinition, Map<string, Read>>()
  const readBy = ({ name, read }: SampleCustomer, report: ReportDefinition, locale: string): Read[number] => {
    try {
      const outcome = read(report, locale)
      return outcome.ok ? { name, texts: outcome.texts, values: outcome.values ?? [] } : { name, texts: null, values: [] }
    } catch {
      // The host's function, whose fault is no reason for the editor to have no state.
      return { name, texts: null, values: [] }
    }
  }
  return (report, locale) => {
    const known = held.get(report) ?? new Map<string, Read>()
    held.set(report, known)
    const read = known.get(locale) ?? customers.map((customer) => readBy(customer, report, locale))
    known.set(locale, read)
    return read
  }
}

/** What is said beside a customer's text, by what became of it; nothing where it prints. */
const NOTES: { readonly [K in Exclude<SampleReading['kind'], 'printed'>]: MessageId } = {
  gap: 'sample.gap',
  replaced: 'sample.replaced',
  omitted: 'sample.omitted',
  refused: 'sample.refused',
  hidden: 'sample.hidden',
}

/** Where the text selected stands: in `report`, among the panel's `rows`, and whether the language edited is the report's own. */
export interface TextRead {
  readonly report: ReportDefinition
  readonly component: TextComponent
  readonly rows: readonly PropertyRow[]
  readonly own: boolean
}

/** What each customer in `read` reads of the text selected, to be drawn after its words, and what was typed of a value of theirs; undefined where there are no customers. */
export function sampleLines(read: Read, { report, component, rows, own }: TextRead, t: EditorText, locale: EditorLocale): SampleLines | undefined {
  if (read.length === 0) return undefined
  // After the sentence, before what each value of it reads; in another language, after its runs, a group each (0118).
  const words = rows.findIndex((row) => !('group' in row && row.group.key.startsWith('/content/')))
  const [top] = rows
  const after = top !== undefined && 'group' in top && top.group.key === '/content' ? 1 : words
  const label = t('samples.label')
  if (read.every(({ texts }) => texts === null)) return { label, after, lines: [], typed: [], unread: t('samples.unread') }
  const list = new Intl.ListFormat(locale, { type: 'conjunction' })
  const lines = read.map(({ name, texts }): SampleLine => {
    const reading = texts?.get(component.id)
    if (reading === undefined) return { name, kind: 'unread', text: '', note: t('sample.unread') }
    const { kind, text, missing } = reading
    return { name, kind, text, note: kind === 'printed' ? null : t(NOTES[kind], { missing: list.format(missing) }) }
  })
  // Words that read no value, or one all of them share, are said once: three lines alike hide the one that differs in the next text.
  const [first, ...others] = lines
  const alike = others.length > 0 && others.every(({ kind, text, note }) => kind === first?.kind && text === first.text && note === first.note)
  // Its own words alone: in another language a typed name is a translation's, and a value there would be the report's (0118).
  const values = read.flatMap((customer) => (customer.texts === null ? [] : [customer.values]))
  const typed = own ? typedValues(report, component, values, t) : []
  return { label, after, typed, lines: alike && first !== undefined ? [{ ...first, name: t('samples.all') }] : lines, unread: null }
}
