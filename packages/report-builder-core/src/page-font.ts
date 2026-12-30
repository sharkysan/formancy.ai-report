/**
 * How one text of the page is written (0145): its size, bold, italic and
 * its colour, for whoever adapts a page and knows no style. What is
 * changed is that text and no other, by a look of its own (`page-look.ts`).
 */
import { componentAt, MAX_FONT_SIZE, MIN_FONT_SIZE, printedSize, roundPt } from '@formancy/report-spec'
import type { Component, ReportDefinition } from '@formancy/report-spec'
import type { EditorOutcome } from './model-actions.js'
import { dressed, lookOf, PLAIN } from './page-look.js'
import { inTurn } from './page-whites.js'
import type { PartLent } from './part-actions.js'
import type { EditorWords } from './words.js'

/** How a text is written, said whole: what it says nothing of is as it prints. */
export interface TextFont {
  /** Points. */
  readonly size: number
  readonly bold: boolean
  readonly italic: boolean
  /** Lower-case `#rrggbb`. */
  readonly color: string
}

/** One thing changed of it. */
export type FontChange = { readonly size: number } | { readonly bold: boolean } | { readonly italic: boolean } | { readonly color: string }

/** The sizes a press goes through, those a word processor offers. */
const SIZES = [6, 7, 8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 28, 32, 36, 48, 60, 72, 96] as const

/** The next size up or down from `size`; undefined where there is none. */
export const sizeStep = (size: number, larger: boolean): number | undefined =>
  larger ? SIZES.find((each) => each > size) : SIZES.toReversed().find((each) => each < size)

/** How `text` is written by its style, each thing said that it says nothing of. */
function written(report: ReportDefinition, text: Component): TextFont {
  const { size = PLAIN.size, bold = PLAIN.bold, italic = PLAIN.italic, color = PLAIN.color } = lookOf(report, text)
  return { size, bold, italic, color }
}

/** How the text `id` is written, in the size it prints at, whatever per cent the page has all text at (0147); null for what is no text. */
export function fontOf(report: ReportDefinition, id: string): TextFont | null {
  const component = componentAt(report, id)?.component
  if (component?.kind !== 'text') return null
  const font = written(report, component)
  const { textPercent } = report.page
  // To a tenth, where a per cent is on top: 16 typed is kept as 14.55, which is 16.005, and the next size down of that was 16.
  return textPercent === undefined ? font : { ...font, size: Math.round(printedSize(font.size, textPercent) * 10) / 10 }
}

/** How light `color` is, from 0 to 1, as the eye has it (WCAG 2's relative luminance). */
function lightness(color: string): number {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((at) => {
    const part = Number.parseInt(color.slice(at, at + 2), 16) / 255
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

/** The least contrast words have with their ground, below which WCAG 2 calls them hard to read. */
const READABLE = 4.5

/** Whether words in `color` are hard to read on white paper. */
export const isPale = (color: string): boolean => 1.05 / (lightness(color) + 0.05) < READABLE

/** What a new style is called after the one the text had: "title-22", "title-bold". */
const calledBy = (change: FontChange): string =>
  'size' in change ? String(change.size).replace('.', '-') : 'color' in change ? change.color.slice(1) : 'bold' in change ? 'bold' : 'italic'

/** Changes how the text `id` is written, one undo step. */
export function setFont(lent: PartLent, { t, number }: EditorWords, { id, change }: { readonly id: string; readonly change: FontChange }): EditorOutcome {
  const { report, labels } = lent.current()
  const name = labels.get(id) ?? id
  const component = componentAt(report, id)?.component
  if (component?.kind !== 'text') return lent.refuse('not-found', t('status.notFound', { name }))
  if ('size' in change && !(change.size >= MIN_FONT_SIZE && change.size <= MAX_FONT_SIZE))
    return lent.refuse('unavailable', t('font.range', { least: number.format(MIN_FONT_SIZE), most: number.format(MAX_FONT_SIZE) }))
  // Said as it prints, and kept as its style has it: the page's per cent comes on top of that (0147).
  const kept = 'size' in change ? { size: roundPt((change.size * 100) / (report.page.textPercent ?? 100)) } : change
  return lent.applyEdit(
    {
      command: dressed(id, { ...lookOf(report, component), ...kept }, calledBy(change)),
      step: { do: 'said', id: 'history.font' },
      announce: 'size' in change ? 'status.fontSize' : 'status.font',
      values: 'size' in change ? { size: number.format(change.size) } : {},
      then: () => lent.local().selection,
    },
    () => name,
  )
}

/** Writes each text of `to` as the text `id` is written, where it stands as it did: three lines of an address are one to whoever makes them larger. */
export function copyFont(lent: PartLent, { t }: EditorWords, { id, to }: { readonly id: string; readonly to: readonly string[] }): EditorOutcome {
  const { report, labels } = lent.current()
  const name = labels.get(id) ?? id
  const text = componentAt(report, id)?.component
  if (text?.kind !== 'text') return lent.refuse('not-found', t('status.notFound', { name }))
  const font = written(report, text)
  const texts = to.flatMap((each) => componentAt(report, each)?.component ?? []).filter(({ kind }) => kind === 'text')
  return lent.applyEdit(
    {
      command: inTurn(texts.map((other) => dressed(other.id, { ...lookOf(report, other), ...font }, 'like'))),
      step: { do: 'said', id: 'history.font' },
      announce: 'status.fontCopied',
      then: () => lent.local().selection,
    },
    () => name,
  )
}
