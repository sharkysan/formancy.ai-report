/**
 * What a person types into a sentence's field before leaving it (0118):
 * the text now, what is selected in it and what they may take back, and
 * the pieces a builder draws of it.
 *
 * No native control holds a value among words, so a builder draws the text
 * itself, in an element the browser edits, and the browser's own undo
 * knows nothing of what a builder drew. What a key, a paste or a value
 * put in makes of the text is decided here once; a builder adds what only
 * the DOM knows, the text it reads back and where the caret stands. It
 * commits as any typed field does, on leaving it, in one undo step.
 */
import type { BaselineShift, Inline } from '@formancy/report-spec'
import type { SentenceLetter, SentenceParts } from './model-properties.js'
import { lines, runsOf } from './sentence.js'
import type { SentenceRange } from './sentence.js'

/** A text as it stood, and what was selected in it. */
interface Shown extends SentenceRange {
  readonly text: string
}

export interface SentenceDraft extends Shown {
  /** What Ctrl+Z gives back, the last first out; and what it took, for Ctrl+Y. */
  readonly past: readonly Shown[]
  readonly future: readonly Shown[]
  /** Whether the last change was a letter typed, which the next one joins: a word is taken back at once, not letter by letter. */
  readonly typing: boolean
}

const shown = ({ text, start, end }: Shown): Shown => ({ text, start, end })

/** A draft that holds `text` as the report does, the caret at its end. */
export function sentenceDraft(text: string): SentenceDraft {
  return { text, start: text.length, end: text.length, past: [], future: [], typing: false }
}

/** `text` with one mark for every letter: the same sentence once its letters are given anew. */
const unlettered = (text: string): string => text.replace(/[\uE000-\uF8FF]/gu, '\uFFFC')

/**
 * The draft once the report holds `text` where it held `was`: untouched
 * where that is the same. Where it is what was typed, written, its values'
 * letters given anew, what is selected stays selected, for a button
 * pressed next to act on (0061); any other text starts again.
 */
export function heldIn(draft: SentenceDraft, was: string, text: string): SentenceDraft {
  if (text === was) return draft
  const { start, end } = draft
  return unlettered(draft.text) === unlettered(text) ? { ...sentenceDraft(text), start, end } : sentenceDraft(text)
}

/** The draft with `range` selected; a caret moved ends the word that was being typed. */
export function selectedIn(draft: SentenceDraft, { start, end }: SentenceRange): SentenceDraft {
  if (start === draft.start && end === draft.end) return draft
  const held = (at: number): number => Math.max(0, Math.min(at, draft.text.length))
  return { ...draft, start: held(start), end: held(end), typing: false }
}

/** The draft once the browser changed its text to `text` and put the caret at `caret`. */
export function typedInto(draft: SentenceDraft, text: string, caret: number): SentenceDraft {
  if (text === draft.text) return selectedIn(draft, { start: caret, end: caret })
  const letter = text.length === draft.text.length + 1 && /\S/u.test(text.slice(caret - 1, caret))
  return {
    text,
    start: caret,
    end: caret,
    past: letter && draft.typing ? draft.past : [...draft.past, shown(draft)],
    future: [],
    typing: letter,
  }
}

/** The draft with `what` in place of what is selected in it, the caret after it: a value's letter, a line break, what was pasted. */
export function putInto(draft: SentenceDraft, what: string): SentenceDraft {
  const at = draft.start + what.length
  return { ...typedInto(draft, draft.text.slice(0, draft.start) + what + draft.text.slice(draft.end), at), typing: false }
}

/**
 * Where `key` takes a caret at `at` past the value beside it, an arrow
 * over it and Backspace or Delete with it, or undefined where none stands
 * there and the browser does what it does with words. A browser is not
 * left to it: before a value a text starts with, Firefox's arrow takes the
 * character after the value too, and after one its left arrow stays.
 */
export function pastValue(text: string, at: number, key: string, { held }: SentenceParts): number | undefined {
  const by = key === 'ArrowRight' || key === 'Delete' ? 1 : key === 'ArrowLeft' || key === 'Backspace' ? -1 : 0
  const beside = by === 0 ? undefined : text[by === 1 ? at : at - 1]
  return beside !== undefined && held.values.has(beside) ? at + by : undefined
}

/** The draft as it was before its last change; itself where there is none. */
export function takenBack(draft: SentenceDraft): SentenceDraft {
  const last = draft.past.at(-1)
  return last === undefined ? draft : { ...last, past: draft.past.slice(0, -1), future: [...draft.future, shown(draft)], typing: false }
}

/** The draft with the change last taken back made again; itself where there is none. */
export function madeAgain(draft: SentenceDraft): SentenceDraft {
  const next = draft.future.at(-1)
  return next === undefined ? draft : { ...next, past: [...draft.past, shown(draft)], future: draft.future.slice(0, -1), typing: false }
}

/** What a builder draws of a sentence: words, or a value by its label, each on its line or set off it as it would print. */
export type SentencePiece = ({ readonly text: string } | SentenceLetter) & { readonly baseline?: BaselineShift }

/** Every value a sentence's text may hold, by its letter. */
const labelsOf = ({ values, insert }: SentenceParts): ReadonlyMap<string, string> =>
  new Map([...values, ...(insert?.offered ?? [])].map(({ letter, label }) => [letter, label]))

/** `text`, typed in the field `parts` are of, in the pieces a builder draws, words beside each other on one line a single piece. */
export function sentencePieces(text: string, parts: SentenceParts): readonly SentencePiece[] {
  const labels = labelsOf(parts)
  const letters = [...text].filter((character) => labels.has(character)).values()
  const pieces: SentencePiece[] = []
  for (const run of runsOf(text, parts.held)) {
    const baseline = run.kind === 'pageNumber' || run.kind === 'pageCount' ? undefined : run.baseline
    const set = baseline === undefined ? {} : { baseline }
    const last = pieces.at(-1)
    if (run.kind !== 'text') {
      const letter = letters.next().value as string
      pieces.push({ letter, label: labels.get(letter) as string, ...set })
    } else if (last !== undefined && 'text' in last && last.baseline === baseline) pieces[pieces.length - 1] = { ...last, text: last.text + lines(run.text) }
    else if (run.text !== '') pieces.push({ text: lines(run.text), ...set })
  }
  return pieces
}

/** What was copied out of a sentence: the words and the values in it, and the plain text the browser put on the clipboard. */
export interface SentenceCopy {
  readonly plain: string
  readonly parts: readonly (string | { readonly run: Inline; readonly label: string })[]
}

/**
 * What a builder remembers as the browser copies `text`, a part of a
 * sentence, `plain` on the clipboard. The browser's own copy is left to
 * it: Firefox drops a clipboard type of one's own, and WebKit a copy a
 * script writes, so what is pasted is known again by its plain text.
 */
export function copiedSentence(text: string, plain: string, parts: SentenceParts): SentenceCopy {
  const labels = labelsOf(parts)
  return {
    plain,
    parts: [...text].map((character) => {
      const run = parts.held.values.get(character)
      return run === undefined ? character : { run, label: labels.get(character) as string }
    }),
  }
}

const words = (text: string): string => text.replace(/\s+/gu, ' ').trim()

/**
 * What a paste of `plain` puts into the sentence `parts` are of: the words
 * and values last copied out of one, where it is that, else its words. A
 * value this sentence neither holds nor may hold is its label in brackets,
 * words a person sees and can take out, never another value in its place.
 */
export function pastedSentence(plain: string, copied: SentenceCopy | null, parts: SentenceParts): string {
  const { values } = parts.held
  if (copied === null || words(copied.plain) !== words(plain)) return [...lines(plain)].filter((character) => !values.has(character)).join('')
  const letterOf = (run: Inline): string | undefined => [...values].find(([, held]) => JSON.stringify(held) === JSON.stringify(run))?.[0]
  return copied.parts.map((part) => (typeof part === 'string' ? part : (letterOf(part.run) ?? `[${part.label}]`))).join('')
}
