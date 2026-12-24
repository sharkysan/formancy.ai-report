/**
 * A sentence set in the lines it prints in (0123), for a page a person
 * writes on: which of its words, and which part of what each value prints,
 * stand on which line, and where.
 *
 * Where a line breaks and how wide a word is are the renderer's to say,
 * which this package knows nothing of: a host hands both over as one
 * function (`SentenceSetting.lay`, report-render-pdf's `paragraphLines` in
 * the width and the face the render said), as it hands over what a customer
 * reads (0119). Here the lines are turned back into the sentence's own
 * pieces, a value still one letter of it however many words it prints and
 * on however many lines they stand, so that what a person types is read
 * back as it is from any field (`sentence-draft.ts`).
 */
import type { BaselineShift, Inline } from '@formancy/report-spec'
import type { SentenceParts } from './model-properties.js'
import { sentencePieces } from './sentence-draft.js'

/** A run as it prints: its words, and whether they are set off the line. */
export interface SentenceRun {
  readonly text: string
  readonly baseline?: BaselineShift
}

/** A word, or a part of one, on a line: whose run it is, from where to where in the run's text, and where it stands from the text's left edge. */
export interface LaidPiece {
  readonly run: number
  readonly start: number
  readonly end: number
  readonly text: string
  readonly x: number
  readonly width: number
}

/** A line as it prints: where its first word starts, how tall it is, and whether a line break in the text ends it. */
export interface LaidLine {
  readonly pieces: readonly LaidPiece[]
  readonly x: number
  readonly height: number
  readonly ended: boolean
}

/** How a host sets a sentence where it prints. */
export interface SentenceSetting {
  /** What a value prints on the page the sentence stands on, where the host knows it. */
  readonly printed: (value: Inline) => string | undefined
  /** The lines `runs` print in, and where each word of them stands. */
  readonly lay: (runs: readonly SentenceRun[]) => readonly LaidLine[]
}

/** What stands on a line: words; what a value prints there, `goesOn` where it began on a line before; or the line break that ends the line. */
export type SetPiece =
  | { readonly text: string; readonly x: number; readonly width: number; readonly baseline?: BaselineShift }
  | {
      readonly letter: string
      readonly goesOn: boolean
      readonly text: string
      readonly x: number
      readonly width: number
      readonly baseline?: BaselineShift
    }
  | { readonly break: true }

export interface SetLine {
  readonly x: number
  readonly height: number
  readonly pieces: readonly SetPiece[]
}

/** The lines `text`, typed in the field `parts` are of, prints in. */
export function sentenceLines(text: string, parts: SentenceParts, { printed, lay }: SentenceSetting): readonly SetLine[] {
  const pieces = sentencePieces(text, parts)
  // A value that prints nothing, or whose print nobody knows yet, stands by its label: drawn as nothing it would be gone from the text.
  const runs = pieces.map((piece): SentenceRun => {
    const words = 'letter' in piece ? printed(parts.held.values.get(piece.letter) as Inline) || piece.label : piece.text
    return { text: words, ...(piece.baseline === undefined ? {} : { baseline: piece.baseline }) }
  })
  const begun = new Set<number>()
  /** The character after the last one set: which run's, and which of it. */
  let next = { run: 0, at: 0 }
  const lines = lay(runs).map((line): SetLine => {
    const set = line.pieces.map((laid): SetPiece => {
      const piece = pieces[laid.run]!
      const at = { text: laid.text, x: laid.x, width: laid.width, ...(piece.baseline === undefined ? {} : { baseline: piece.baseline }) }
      next = { run: laid.run, at: laid.end }
      if (!('letter' in piece)) return at
      const goesOn = begun.has(laid.run)
      begun.add(laid.run)
      return { letter: piece.letter, goesOn, ...at }
    })
    if (line.ended) {
      while (next.run < runs.length - 1 && next.at >= runs[next.run]!.text.length) next = { run: next.run + 1, at: 0 }
      next = { run: next.run, at: next.at + (runs[next.run]!.text.startsWith('\r\n', next.at) ? 2 : 1) }
      // One a value brings is no character of the sentence.
      if (!('letter' in (pieces[next.run] ?? {}))) set.push({ break: true })
    }
    return { x: line.x, height: line.height, pieces: set }
  })
  // The line a text's last break gives is one to type on; the print has none.
  if (text !== '' && !text.endsWith('\n')) return lines
  const [empty] = lay([{ text: '' }])
  const room = empty === undefined ? [] : [{ x: empty.x, height: empty.height, pieces: [] }]
  return text === '' ? room : [...lines, ...room]
}

/** How many characters of the sentence stand on `line`: a value is one, on the line it begins on. */
const lengthOf = ({ pieces }: SetLine): number =>
  pieces.reduce((sum, piece) => sum + ('break' in piece ? 1 : 'letter' in piece ? (piece.goesOn ? 0 : 1) : piece.text.length), 0)

/**
 * Where `key` takes a caret at `at`, where a line of `lines` ends and the
 * next begins, or undefined where the browser does right by itself. The
 * two are one place in the text and two on the page: left to it, an arrow
 * is pressed twice there, and Backspace takes the line's end away, which
 * is drawn again, and no character.
 */
export function pastBreak(text: string, at: number, key: string, lines: readonly SetLine[]): number | undefined {
  const breaks = new Set<number>()
  let end = 0
  for (const line of lines.slice(0, -1)) breaks.add((end += lengthOf(line)))
  if (key === 'ArrowRight' ? breaks.has(at) || breaks.has(at + 1) : key === 'Delete' && breaks.has(at)) return at < text.length ? at + 1 : undefined
  return (key === 'ArrowLeft' || key === 'Backspace') && breaks.has(at) && at > 0 ? at - 1 : undefined
}
