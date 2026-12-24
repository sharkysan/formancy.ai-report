/**
 * Whether the text the builder has selected may be written on the paper
 * (0123), and what it takes to set its words there: what each value prints
 * for the customer whose page it is, and the lines the words print in.
 *
 * It is written there only where the page shows it as it is written: a text
 * in the report's own language, whole on one page, that this customer reads
 * in its own words. A person who changed the words under another text's
 * print would see neither what they wrote nor what it does.
 *
 * What it says of the print it takes from the render: where the paragraph
 * stands, how wide a line may be and what its words print in (0122); the
 * lines are the renderer's own rule at the widths the PDF has (0121).
 */
import type { PropertyField, SentenceParts, SentenceRun, SentenceSetting } from '@formancy/report-builder-core'
import { measureOnCanvas, paragraphLines } from '@formancy/report-render-pdf/lines'
import type { MeasuringContext } from '@formancy/report-render-pdf/lines'
import type { DrawnFace, DrawnRun, DrawnText } from '@formancy/report-render-pdf/browser'
import { readTexts, readValues, SHIFTED_RISE, SHIFTED_SIZE } from '@formancy/report-runtime'
import type { ImageResolver, ReportDefinition } from '@formancy/report-runtime'
import { componentAt } from '@formancy/report-spec'
import type { Inline } from '@formancy/report-spec'
import type { StudioStarter } from '../starters/codec.js'

/** A text's words as the properties hold them, a sentence (0118). */
export type SentenceField = PropertyField & { readonly sentence: SentenceParts }

/** Why a text is not written on the paper. */
export type NotWritable = 'nothing' | 'noText' | 'language' | 'change' | 'otherwise' | 'nowhere' | 'overPages'

/** The words of `fields`, the selection's properties, where they are one sentence: a text's in the report's own language. */
export const sentenceIn = (fields: readonly PropertyField[]): SentenceField | undefined =>
  fields.find((field): field is SentenceField => field.key === '/content' && field.kind === 'sentence' && field.sentence !== undefined)

export interface Reading {
  readonly report: ReportDefinition
  readonly starter: StudioStarter
  readonly images: ImageResolver
  readonly locale: string
}

const sameRun = (run: Inline): string => {
  const { baseline: _baseline, ...value } = run as Inline & { baseline?: unknown }
  return JSON.stringify(value)
}

/**
 * What each value prints for the customer whose page it is, or undefined
 * where they read another text than `component`'s own words, or none.
 * `onPaper` is what each of its runs says on the page: a value that stands
 * there says that, whatever it is worked out from, and only one that may be
 * put in is read of the customer's data.
 */
export function printsFor(
  component: string,
  { report, starter, images, locale }: Reading,
  onPaper: readonly (string | undefined)[] = [],
): SentenceSetting['printed'] | undefined {
  const options = { parameters: starter.parameters, images, locale, creationDate: new Date().toISOString() }
  const read = readTexts(report, starter.data, options)
  if (!read.ok || read.texts.get(component)?.kind !== 'printed') return undefined
  const values = new Map(readValues(report, starter.data, options).map(({ run, text }) => [sameRun(run), text]))
  const own = componentAt(report, component)?.component
  const content = own?.kind === 'text' ? own.content : []
  if (content.length === onPaper.length)
    for (const [index, run] of content.entries()) {
      const says = onPaper[index]
      if (run.kind !== 'text' && says !== undefined) values.set(sameRun(run), says)
    }
  return (run) => values.get(sameRun(run))
}

/** Where on the paper `component` stands to be written, or why it is not: whole on one page, and every run of it on the line in one face. */
export function standingOf(texts: readonly DrawnText[], component: string, page?: number): DrawnText | NotWritable {
  const own = texts.filter((text) => text.component === component)
  const text = own.find((each) => page === undefined || each.page === page) ?? own[0]
  if (text === undefined) return 'nowhere'
  // Repeated, as a page header is, it is whole on each; run on, a part of it is on each.
  return own.some(({ before }) => before > 0) ? 'overPages' : text
}

/** How a text's words are drawn: its face by the name the page loaded it under, its size, its colour and its line, in CSS pixels. */
export interface Look {
  readonly family: string
  readonly size: number
  readonly color: string
  readonly line: number
  /** How far the words move down for the browser's baseline to stand on the print's. */
  readonly drop: number
}

/** The run a text's words are typed in: its first on the line. */
const onLine = ({ runs }: DrawnText): DrawnRun | undefined => runs.find(({ baseline }) => baseline === undefined)

/** The smallest letters a person is asked to write in, in CSS pixels: chosen, a little under the properties' own. A page fitted to a narrow pane shows them at three. */
const WRITTEN_IN = 11

/**
 * The zoom at which the words of `text` are large enough to write in, in
 * whole hundredths, where the page is drawn too small for it at `zoom`; no
 * more than 100 %, nor than it takes, since in a narrow pane a larger page
 * puts more of the line out of sight. Undefined where they are large enough.
 */
export function zoomToWrite(text: DrawnText, zoom: number, pixelsAPoint: number): number | undefined {
  const size = onLine(text)?.size ?? WRITTEN_IN
  const needed = Math.min(1, Math.ceil((100 * WRITTEN_IN) / (size * pixelsAPoint)) / 100)
  // A zoom worked back from a scale is a hair off the one it was: that is no smaller page.
  return zoom < needed - 0.001 ? needed : undefined
}

/** How tall a line of a text is that holds a lowered run, as a fraction of its size, as the renderer lays it out (0061). */
const LOWERED_LINE = SHIFTED_SIZE + SHIFTED_RISE.superscript - SHIFTED_RISE.subscript

/** A canvas's context, as far as a width and a face's own line are read from it. */
export interface PageCanvas extends MeasuringContext {
  measureText(text: string): { readonly width: number; readonly fontBoundingBoxAscent?: number; readonly fontBoundingBoxDescent?: number }
}

/** The name a page loads the print's face `name` under. */
export const familyOf = (name: string): string => `Print ${name}`

/**
 * How `text` is set again on a page drawn at `scale` CSS pixels a point:
 * its look, and the lines its words print in, measured on `context` in the
 * faces the render handed over, which the page has loaded.
 */
export function setting(
  text: DrawnText,
  faces: ReadonlyMap<string, DrawnFace>,
  scale: number,
  context: PageCanvas,
): { readonly look: Look; readonly lay: SentenceSetting['lay'] } | undefined {
  const run = onLine(text)
  const face = run === undefined ? undefined : faces.get(run.face)
  const [first] = text.lines
  if (run === undefined || face === undefined || first === undefined) return undefined
  const line = Math.min(...text.lines.map(({ height }) => height))
  const lowered = Math.max(line, LOWERED_LINE * run.size)
  const family = familyOf(run.face)
  const lay = (runs: readonly SentenceRun[]): ReturnType<SentenceSetting['lay']> => {
    const measured = measureOnCanvas(
      context,
      runs.map(({ baseline }) => ({
        family,
        bold: false,
        italic: false,
        size: baseline === undefined ? run.size : run.size * SHIFTED_SIZE,
        unitsPerEm: face.unitsPerEm,
      })),
    )
    return paragraphLines(runs, text.width, text.align, measured).map(({ pieces, x, ended }) => ({
      x: x * scale,
      height: (pieces.some((piece) => runs[piece.run]?.baseline === 'subscript') ? lowered : line) * scale,
      ended,
      pieces: pieces.map((piece) => ({ ...piece, x: piece.x * scale, width: piece.width * scale })),
    }))
  }
  // A browser centres a face's own ascent and descent in the line; the print sets the baseline the ascent down.
  context.font = `100px "${family}"`
  const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } = context.measureText('x')
  const baseline =
    ascent === undefined || descent === undefined ? first.baseline : (line - ((ascent + descent) / 100) * run.size) / 2 + (ascent / 100) * run.size
  return { look: { family, size: run.size * scale, color: run.color, line: line * scale, drop: (first.baseline - baseline) * scale }, lay }
}
