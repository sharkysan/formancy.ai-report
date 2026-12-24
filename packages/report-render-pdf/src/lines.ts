/**
 * Where the lines of a paragraph break, and where each word of them stands:
 * the renderer's own, said without rendering (0121).
 *
 * A page that shows a paragraph as it will print cannot leave its lines to
 * the browser: it breaks at other places, kerns across a space where the
 * PDF does not, and of random paragraphs one in eight had other lines. The
 * lines are pdfmake 0.3.11's, and this is its rule written again, in the
 * order it is applied there:
 *
 * - **What it reads** (`DocPreprocessor`): each run's text, a tab as four
 *   spaces.
 * - **Where a line may break** (`TextBreaker`): after each word UAX #14
 *   allows, by linebreak, run by run; and between two runs only where their
 *   words, read as one text, would break there.
 * - **What a line takes** (`Line`, `buildNextLine`): words while they fit
 *   without the space at the line's start and after its last word. Words
 *   held together are taken together. A word wider than what is left -- a
 *   line's first, or one held to it -- is cut after the last character that
 *   fits, one at least.
 * - **Where it stands** (`ElementWriter`): from its left, its right or its
 *   middle, by the line's width without those spaces. The first piece of a
 *   cut word is counted without the space its word ended in, though that
 *   space is on a later line: such a line set to the right stands a space
 *   too far, as it prints.
 *
 * `lines.test.ts` holds every line of every starter and fixture, and of
 * random paragraphs, to the ones pdfmake laid out. It imports linebreak
 * alone, neither pdfmake nor PDFKit, and has an entry of its own, so that a
 * page that writes loads no renderer. A page measures with
 * `measureOnCanvas`, in faces of the bytes the renderer embeds: Roboto's
 * own, and a host's as `withoutLayoutTables` gives them.
 */
import LineBreaker from 'linebreak'

export { measureOnCanvas, type CanvasFace, type MeasuringContext } from './measure-canvas.js'
export { withoutLayoutTables } from './strip-layout.js'

/** How a paragraph is set. pdfmake's justified lines are not among them: the format has none. */
export type LineAlign = 'left' | 'center' | 'right'

/** The width of `text` as the run at `run` prints it, in points: in the face, the size and, set off the line, the smaller size the PDF has. */
export type MeasureText = (text: string, run: number) => number

/** A piece of a run on a line: a word with the spaces after it, or a part of a word that was cut. */
export interface LinePiece {
  readonly run: number
  /** Where it stands in its run's text, in UTF-16 code units. */
  readonly start: number
  readonly end: number
  /** What it prints: a tab as four spaces, and no line break. */
  readonly text: string
  /** From the paragraph's left edge, in points. */
  readonly x: number
  readonly width: number
}

export interface ParagraphLine {
  readonly pieces: readonly LinePiece[]
  /** Where its first word starts, from the paragraph's left edge, and how wide it is to the end of its last, as pdfmake counts them. */
  readonly x: number
  readonly width: number
  /** Whether a line break in the text ends it. */
  readonly ended: boolean
}

/** A word as pdfmake measures it: what it takes, what of that is space at its start and at its end, and what it is held to. */
interface Word {
  readonly run: number
  readonly start: number
  readonly text: string
  readonly width: number
  readonly leading: number
  readonly trailing: number
  /** The word after it stands on its line. */
  readonly held: boolean
  readonly ends: boolean
}

/** `text` as pdfmake reads it, a tab as four spaces, and where each of its characters stands in `text`. */
function untabbed(text: string): { readonly text: string; readonly from: (index: number) => number } {
  if (!text.includes('\t')) return { text, from: (index) => index }
  const places: number[] = []
  for (let at = 0; at < text.length; at++) places.push(...(text[at] === '\t' ? [at, at, at, at] : [at]))
  return { text: text.replaceAll('\t', '    '), from: (index) => places[index] ?? text.length }
}

/** The words of `text`, each with whether a line break in it ends the line. */
function wordsOf(text: string): { readonly text: string; readonly start: number; readonly ends: boolean }[] {
  if (text === '') return [{ text, start: 0, ends: false }]
  const breaker = new LineBreaker(text)
  const words: { text: string; start: number; ends: boolean }[] = []
  let start = 0
  for (let next = breaker.nextBreak(); next !== null; next = breaker.nextBreak()) {
    const word = text.slice(start, next.position)
    const ends = next.required || /\r?\n$|\r$/u.test(word)
    words.push({ text: ends ? word.replace(/\r?\n$|\r$/u, '') : word, start, ends })
    start = next.position
  }
  return words
}

/** Every word of the paragraph, measured, in its order. */
function measured(runs: readonly string[], measure: MeasureText): Word[] {
  const words: Word[] = []
  let before: string | undefined
  for (const [run, text] of runs.entries()) {
    const own = wordsOf(text)
    // Between two runs a line breaks where their words, one text, would.
    const [first] = own
    const last = words.at(-1)
    if (before !== undefined && before !== '' && first !== undefined && last !== undefined && wordsOf(before + first.text).length === 1)
      words[words.length - 1] = { ...last, held: true }
    for (const { text: word, start, ends } of own)
      words.push({
        run,
        start,
        text: word,
        width: measure(word, run),
        leading: measure(/^\s+/u.exec(word)?.[0] ?? '', run),
        trailing: measure(/\s+$/u.exec(word)?.[0] ?? '', run),
        held: false,
        ends,
      })
    before = own.at(-1)?.ends === true ? undefined : own.at(-1)?.text
  }
  return words
}

/** The most characters of `word` that `room` takes, one at least, found as pdfmake finds them. */
function fitting({ text, run }: Word, room: number, measure: MeasureText): number {
  let [low, high, best] = [1, text.length, 1]
  while (low <= high) {
    const middle = Math.floor((low + high) / 2)
    if (measure(text.slice(0, middle), run) <= room) [best, low] = [middle, middle + 1]
    else high = middle - 1
  }
  return best
}

/** The lines of the paragraph `runs` in `width` points, set to `align`. */
export function paragraphLines(runs: readonly { readonly text: string }[], width: number, align: LineAlign, measure: MeasureText): readonly ParagraphLine[] {
  const read = runs.map(({ text }) => untabbed(text))
  const words = measured(read.length === 0 ? [''] : read.map(({ text }) => text), measure)
  const lines: ParagraphLine[] = []
  while (words.length > 0) {
    const taken: Word[] = []
    /** What the line takes with its words, before the spaces at its ends are left out. */
    let filled = 0
    const taking = (): number => filled - (taken[0]?.leading ?? 0) - (taken.at(-1)?.trailing ?? 0)
    const fits = (): boolean => {
      if (taken.length === 0) return true
      if (taken.at(-1)?.ends === true) return false
      let [next, trailing] = [0, 0]
      for (const word of words) {
        next += word.width
        trailing += word.trailing
        if (!word.held) break
      }
      return filled + next - (taken[0]?.leading ?? 0) - trailing <= width
    }
    let held = false
    let cut = false
    while (words.length > 0 && (fits() || held)) {
      let word = words.shift() as Word
      cut = false
      const room = width - taking()
      if (word.text.length > 1 && word.width > room) {
        const most = fitting(word, room, measure)
        if (most < word.text.length) {
          const rest = word.text.slice(most)
          words.unshift({ ...word, text: rest, start: word.start + most, width: measure(rest, word.run) })
          // Both pieces keep what was read of the whole word: the spaces counted off it, and the line break it ends in.
          word = { ...word, text: word.text.slice(0, most), width: measure(word.text.slice(0, most), word.run) }
          cut = true
        }
      }
      taken.push(word)
      filled += word.width
      held = word.held && !cut
    }
    const wide = taking()
    const x = align === 'left' ? 0 : align === 'right' ? width - wide : (width - wide) / 2
    let at = x - (taken[0]?.leading ?? 0)
    const pieces: LinePiece[] = []
    for (const { run, start, text, width: own } of taken) {
      const from = read[run]?.from
      if (text !== '' && from !== undefined) pieces.push({ run, start: from(start), end: from(start + text.length - 1) + 1, text, x: at, width: own })
      at += own
    }
    lines.push({ pieces, x, width: wide, ended: !cut && taken.at(-1)?.ends === true })
  }
  return lines
}
