/**
 * What each text of a report prints for one data set, without a document
 * to draw (0119): for an editor that shows the person who writes a
 * sentence what each of several customers will read.
 *
 * It is a preview's resolution with an ear on it: `lower-text.ts` says
 * what it made of each text as it lowers it, so a reading is what the
 * render prints and no second rule about it. A final render would be
 * refused for one value missing and say nothing of the other texts, so a
 * text that waits is read as the preview prints it, and said to wait.
 */
import { walkComponents } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import type { ReportData } from './data.js'
import type { RuntimeError } from './resolve-errors.js'
import { resolveListening } from './resolve.js'
import type { ResolveOptions } from './resolve.js'

/**
 * What became of a text: it prints its words and values; or a value it
 * reads is missing, and it prints the gap, prints another text, is left
 * out, or holds a final render back; or it is hidden, a condition of its
 * own or of what holds it not holding.
 */
export const TEXT_READING_KINDS = ['printed', 'gap', 'replaced', 'omitted', 'refused', 'hidden'] as const

export type TextReadingKind = (typeof TEXT_READING_KINDS)[number]

export interface TextReading {
  readonly kind: TextReadingKind
  /** What prints, a page's number and their count "…"; empty where nothing does. */
  readonly text: string
  /** What is missing, by the label a person knows it by, or an expression by its source: what the text itself lacks, or the other text where that is what waits. */
  readonly missing: readonly string[]
}

export type TextsRead =
  | { readonly ok: true; /** Every text of the report, by its id, in the report's order. */ readonly texts: ReadonlyMap<string, TextReading> }
  | { readonly ok: false; readonly errors: readonly RuntimeError[] }

const HIDDEN: TextReading = Object.freeze({ kind: 'hidden', text: '', missing: Object.freeze([]) })

/** Every text of `report` as `data` has it read, or why a preview of it is refused. The options are a render's, but for its mode. */
export function readTexts(report: ReportDefinition, data: ReportData, options: Omit<ResolveOptions, 'mode' | 'eInvoice'>): TextsRead {
  const heard = new Map<string, TextReading>()
  const resolution = resolveListening(report, data, { ...options, mode: 'preview' }, (id, reading) => heard.set(id, reading))
  if (!resolution.ok) return { ok: false, errors: resolution.errors }
  const texts = walkComponents(report).flatMap(({ component }) => (component.kind === 'text' ? [component.id] : []))
  return { ok: true, texts: new Map(texts.map((id) => [id, heard.get(id) ?? HIDDEN])) }
}
