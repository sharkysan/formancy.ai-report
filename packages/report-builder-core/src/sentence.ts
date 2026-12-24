/**
 * A text's runs as one sentence a person writes in: its words as they are,
 * and each value it prints as one character, its letter (0118).
 *
 * A builder's field holds that string and nothing else. The caret goes past
 * a value in one press, Backspace takes it whole, and cutting, copying and
 * pasting move it, because it is a character; read back, a letter is the
 * run it stood for, with its format and its baseline, wherever it is now
 * and however often. The letters are Unicode's private-use characters,
 * which no face prints and `font-scripts.ts` refuses, and never one the
 * runs' own words hold.
 */
import type { BaselineShift, Inline } from '@formancy/report-spec'

/** The first and the last private-use character of the basic plane. */
const [FIRST, LAST] = [0xe000, 0xf8ff]

export interface Sentence {
  /** The words, with each value's letter where it stands. */
  readonly text: string
  /** What each letter stands for: the sentence's own values in their order, then those offered. */
  readonly values: ReadonlyMap<string, Inline>
  /** The letters of the values that may be put in, in the order they were given. */
  readonly offered: readonly string[]
  readonly content: readonly Inline[]
}

/** Words as a field gives them back: a line broken by CR LF, or by CR alone, reads as LF, as the renderer prints either. */
export const lines = (text: string): string => text.replace(/\r\n?/gu, '\n')

/** `content` as a sentence, with a letter for each of the values `offered` that may be put into it. */
export function sentenceOf(content: readonly Inline[], offered: readonly Inline[] = []): Sentence {
  const words = new Set(content.flatMap((run) => (run.kind === 'text' ? [...run.text] : [])))
  let next = FIRST
  const letter = (): string => {
    while (next <= LAST && words.has(String.fromCharCode(next))) next += 1
    if (next > LAST) throw new RangeError('a text holds more values than there are letters for them')
    return String.fromCharCode(next++)
  }
  const values = new Map<string, Inline>()
  const kept = (run: Inline): string => {
    const own = letter()
    values.set(own, run)
    return own
  }
  const text = content.map((run) => (run.kind === 'text' ? lines(run.text) : kept(run))).join('')
  return { text, values, offered: offered.map(kept), content }
}

/** Each character of the words as it stands: on which line, and undefined for a letter. */
type Standing = BaselineShift | 'line' | undefined

function standings({ content }: Sentence): Standing[] {
  return content.flatMap((run) => (run.kind === 'text' ? Array.from({ length: lines(run.text).length }, () => run.baseline ?? 'line') : [undefined]))
}

/** The run each character came from, by its place in the content. */
const origins = ({ content }: Sentence): number[] =>
  content.flatMap((run, index) => (run.kind === 'text' ? Array.from({ length: lines(run.text).length }, () => index) : [index]))

/** How many characters `a` and `b` have alike from their start, or from their end, at most `most`. */
function alike(a: string, b: string, most: number, fromEnd: boolean): number {
  let count = 0
  const at = (text: string): string | undefined => (fromEnd ? text[text.length - 1 - count] : text[count])
  while (count < most && at(a) === at(b)) count += 1
  return count
}

/** The most pairs of characters compared to find what an edit kept: a thousand against as many, 28 ms with nothing alike on 24 December 2026 (0118). */
const COMPARED = 1_000_000

/**
 * For each character of `after`, the one of `before` it is, or undefined
 * for one that was typed: what they begin and end with alike, and between
 * those the longest they have in common in order. Past `COMPARED`, what
 * lies between was all typed.
 */
function keptFrom(before: string, after: string): (number | undefined)[] {
  const start = alike(before, after, Math.min(before.length, after.length), false)
  const end = alike(before, after, Math.min(before.length, after.length) - start, true)
  const [was, is] = [before.slice(start, before.length - end), after.slice(start, after.length - end)]
  const middle: (number | undefined)[] = Array.from({ length: is.length }, () => undefined)
  if (was.length * is.length <= COMPARED && was !== '' && is !== '') {
    const width = is.length + 1
    const longest = new Uint32Array((was.length + 1) * width)
    const cell = (i: number, j: number): number => longest[i * width + j] as number
    for (let i = was.length - 1; i >= 0; i -= 1)
      for (let j = is.length - 1; j >= 0; j -= 1) longest[i * width + j] = was[i] === is[j] ? cell(i + 1, j + 1) + 1 : Math.max(cell(i + 1, j), cell(i, j + 1))
    for (let i = 0, j = 0; i < was.length && j < is.length;) {
      if (was[i] === is[j]) middle[j++] = start + i++
      else if (cell(i + 1, j) >= cell(i, j + 1)) i += 1
      else j += 1
    }
  }
  return [...Array.from({ length: start }, (_, index) => index), ...middle, ...Array.from({ length: end }, (_, index) => before.length - end + index)]
}

/**
 * The runs `text` is, written in the field that held `sentence`: the very
 * runs it came from where it is the same. A letter is its run. A character
 * kept stands where it stood against the line; one typed is on the line,
 * but between two that are both set off it alike, where it joins them.
 */
export function runsOf(text: string, sentence: Sentence): readonly Inline[] {
  if (text === sentence.text) return sentence.content
  const was = standings(sentence)
  const from = keptFrom(sentence.text, text)
  const stands = from.map((index) => (index === undefined ? undefined : was[index]))
  const came = origins(sentence)
  const isValue = (index: number): boolean => sentence.values.has(text[index] as string)
  /** The nearest character beside `at` that was not typed, or the value that stands before one. */
  const beside = (at: number, by: 1 | -1): number => {
    let index = at + by
    while (index in from && from[index] === undefined && !isValue(index)) index += by
    return index
  }
  const origin = (index: number): number | undefined => (isValue(index) ? undefined : came[from[index] ?? -1])
  return written(
    Array.from({ length: text.length }, (_, index): Unit => {
      const value = sentence.values.get(text[index] as string)
      if (value !== undefined) return { value }
      const [before, after] = [beside(index, -1), beside(index, 1)]
      const between = stands[before] !== undefined && stands[before] === stands[after] ? stands[before] : 'line'
      return { character: text[index] as string, standing: stands[index] ?? between, of: origin(index) ?? origin(before) ?? origin(after) }
    }),
    sentence.content,
  )
}

/** A character of a sentence: a value, or one of its words', on or off the line, and the run it is `of`, where no press has just set it. */
type Unit = { readonly value: Inline } | { readonly character: string; readonly standing: Exclude<Standing, undefined>; readonly of: number | undefined }

/** Whether `content` holds the runs `one` and `next` as two literal ones side by side on one baseline: each is a word of its own to a translation (0063). */
function apart(content: readonly Inline[], one: number | undefined, next: number | undefined): boolean {
  if (one === undefined || next !== one + 1) return false
  const [a, b] = [content[one], content[next]]
  return a?.kind === 'text' && b?.kind === 'text' && a.baseline === b.baseline
}

/**
 * `units` as runs, literal ones beside each other on one baseline a single
 * run, but for two the content they came from held apart, which stay two.
 * An empty run where there are none.
 */
function written(units: readonly Unit[], content: readonly Inline[]): Inline[] {
  const runs: Inline[] = []
  for (const [index, unit] of units.entries()) {
    const last = runs.at(-1)
    const beside = units[index - 1]
    const joins = beside !== undefined && !('value' in beside) && !('value' in unit) && !apart(content, beside.of, unit.of)
    if ('value' in unit) runs.push(unit.value)
    else if (last?.kind === 'text' && joins && (last.baseline ?? 'line') === unit.standing)
      runs[runs.length - 1] = { ...last, text: last.text + unit.character }
    else runs.push({ kind: 'text', text: unit.character, ...(unit.standing === 'line' ? {} : { baseline: unit.standing }) })
  }
  return runs.length === 0 ? [{ kind: 'text', text: '' }] : runs
}

/** The characters selected in a sentence, half-open; none where the two are the same. */
export interface SentenceRange {
  readonly start: number
  readonly end: number
}

/** Whether a run may be set off the line: all but a page's number and the count of them, which take no baseline. */
const shifts = (run: Inline): run is Exclude<Inline, { kind: 'pageNumber' | 'pageCount' }> => run.kind !== 'pageNumber' && run.kind !== 'pageCount'

/**
 * `sentence` with the characters of `range`, or all of them where it holds
 * none, set to `shift`, or, where every one stands so already, back on the
 * line; and which of the two it was. Whole graphemes, so that no accent is
 * lowered without its letter. Undefined where nothing in it can be set.
 */
export function shiftedRuns(
  sentence: Sentence,
  shift: BaselineShift,
  range: SentenceRange = { start: 0, end: 0 },
): { readonly content: readonly Inline[]; readonly set: boolean } | undefined {
  const { text } = sentence
  const was = standings(sentence)
  const came = origins(sentence)
  const all = range.start === range.end
  const cuts = [...[...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)].map(({ index }) => index), text.length]
  const start = all ? 0 : Math.max(...cuts.filter((cut) => cut <= range.start))
  const end = all ? text.length : Math.min(...cuts.filter((cut) => cut >= range.end))
  const units = Array.from({ length: text.length }, (_, index): Unit => {
    const value = sentence.values.get(text[index] as string)
    return value === undefined ? { character: text[index] as string, standing: was[index] ?? 'line', of: came[index] } : { value }
  })
  const chosen = units.slice(start, end).filter((unit) => !('value' in unit) || shifts(unit.value))
  if (chosen.length === 0) return undefined
  const stands = (unit: Unit): Standing => ('value' in unit ? (shifts(unit.value) ? (unit.value.baseline ?? 'line') : undefined) : unit.standing)
  const set = !chosen.every((unit) => stands(unit) === shift)
  const moved = (unit: Unit): Unit => {
    if (!('value' in unit)) return { ...unit, standing: set ? shift : 'line', of: undefined }
    if (!shifts(unit.value)) return unit
    const { baseline: _baseline, ...value } = unit.value
    return { value: set ? { ...value, baseline: shift } : value }
  }
  return {
    content: written(
      units.map((unit, index) => (index >= start && index < end ? moved(unit) : unit)),
      sentence.content,
    ),
    set,
  }
}
