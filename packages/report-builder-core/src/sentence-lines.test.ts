/**
 * A sentence set in the lines it prints in (0123): which words and which
 * part of a value stand on which line, by a rule a host hands over, and what
 * a key does at the end of one, where one place in the text is two on the
 * page. The rule here breaks after ten characters of one width, at a space;
 * that the renderer's own is the PDF's is report-render-pdf's.
 */
import type { Inline } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import type { SentenceParts } from './model-properties.js'
import { pastBreak, sentenceLines } from './sentence-lines.js'
import type { LaidLine, SentenceSetting } from './sentence-lines.js'
import { sentenceOf } from './sentence.js'

const customer: Inline = { kind: 'field', field: { dataset: 'header', field: 'customer' } }
const from: Inline = { kind: 'parameter', parameter: 'from' }
const text = (words: string): Inline => ({ kind: 'text', text: words })

function partsOf(content: readonly Inline[]): SentenceParts {
  const held = sentenceOf(content, [from])
  const letters = [...held.values].map(([letter, run]) => ({ letter, label: run === customer ? 'Customer' : 'From' }))
  return { held, values: letters.slice(0, -1), insert: { label: 'Insert', text: 'Insert', offered: letters.slice(-1) } }
}

/** Lines of ten characters, a character a point wide, broken after a space and at a line break; a word longer than a line is cut. */
function lay(runs: readonly { readonly text: string }[]): LaidLine[] {
  const lines: { pieces: LaidLine['pieces'][number][]; ended: boolean }[] = [{ pieces: [], ended: false }]
  let at = 0
  for (const [run, { text: words }] of runs.entries()) {
    for (const match of words.matchAll(/[^ \n]* |[^ \n]+|\n/gu)) {
      if (match[0] === '\n') {
        lines.at(-1)!.ended = true
        lines.push({ pieces: [], ended: false })
        at = 0
        continue
      }
      for (let start = 0; start < match[0].length; start += 10) {
        const piece = match[0].slice(start, start + 10)
        if (at > 0 && at + piece.trimEnd().length > 10) {
          lines.push({ pieces: [], ended: false })
          at = 0
        }
        lines.at(-1)!.pieces.push({ run, start: match.index + start, end: match.index + start + piece.length, text: piece, x: at, width: piece.length })
        at += piece.length
      }
    }
  }
  // As the renderer's: a break that ends a text starts no line.
  if (lines.length > 1 && lines.at(-1)!.pieces.length === 0) lines.pop()
  return lines.map((line) => ({ ...line, x: 0, height: 12 }))
}

const reading = (values: ReadonlyMap<Inline, string>): SentenceSetting => ({ lay, printed: (run) => values.get(run) })
/** What stands on each line: words as they are, a value in brackets, one that goes on from the line before after an ellipsis, a line break as ¶. */
const shown = (content: readonly Inline[], typed?: (text: string) => string, values = new Map<Inline, string>([[customer, 'Mia Frei']])): string[] => {
  const parts = partsOf(content)
  const words = parts.held.text
  return sentenceLines(typed?.(words) ?? words, parts, reading(values)).map(({ pieces }) =>
    pieces.map((piece) => ('letter' in piece ? `[${piece.goesOn ? '…' : ''}${piece.text}]` : 'text' in piece ? piece.text : '¶')).join(''),
  )
}

describe('a sentence in its lines', () => {
  test('is its words and what each value prints, on the line each prints on', () => {
    expect(shown([text('Dear '), customer, text(', we thank you')])).toEqual(['Dear [Mia ]', '[…Frei], we ', 'thank you'])
  })

  // A value whose first part and second stand on two lines is one letter: a
  // second one in the text would print the customer twice.
  test('gives a value over two lines one letter, on the first', () => {
    const parts = partsOf([text('Dear '), customer])
    const [first, second] = sentenceLines(parts.held.text, parts, reading(new Map([[customer, 'Mia Frei']])))
    expect(first!.pieces.at(-1)).toEqual({ letter: parts.values[0]!.letter, goesOn: false, text: 'Mia ', x: 5, width: 4 })
    expect(second!.pieces).toEqual([{ letter: parts.values[0]!.letter, goesOn: true, text: 'Frei', x: 0, width: 4 }])
  })

  // A value put in a moment ago has printed nothing yet, and one this
  // customer lacks prints nothing at all: drawn as nothing, it would be gone
  // from the words, and from the report once they are written.
  test('draws a value nobody knows the print of, or that prints nothing, by its label', () => {
    const offered = partsOf([text('To '), customer]).insert!.offered[0]!.letter
    expect(shown([text('To '), customer], (words) => `${words} ${offered}`)).toEqual(['To [Mia ]', '[…Frei] [From]'])
    expect(shown([text('To '), customer], undefined, new Map([[customer, '']]))).toEqual(['To ', '[Customer]'])
  })

  // The break is a character of the text: left out where it is a person's,
  // two lines become one; put in where it is a value's, the report would
  // hold a break its customer's address had.
  test('keeps a line break that was typed, and none a value brings', () => {
    expect(shown([text('One\n\nTwo')])).toEqual(['One¶', '¶', 'Two'])
    expect(shown([customer, text(' all')], undefined, new Map([[customer, 'Mia\nFrei']]))).toEqual(['[Mia]', '[…Frei] all'])
  })

  // Enter at the end has to give a line to type on, which the print has not.
  test('ends in an empty line where the text ends in a break', () => {
    expect(shown([text('One\n')])).toEqual(['One¶', ''])
    expect(shown([text('')])).toEqual([''])
  })

  test('sets a run off the line as it prints, and says where each piece stands', () => {
    const parts = partsOf([text('CO'), { kind: 'text', text: '2', baseline: 'subscript' }, text(' a')])
    expect(sentenceLines(parts.held.text, parts, reading(new Map()))).toEqual([
      {
        x: 0,
        height: 12,
        pieces: [
          { text: 'CO', x: 0, width: 2 },
          { text: '2', x: 2, width: 1, baseline: 'subscript' },
          { text: ' ', x: 3, width: 1 },
          { text: 'a', x: 4, width: 1 },
        ],
      },
    ])
  })
})

describe('a key at the end of a line', () => {
  const parts = partsOf([text('Dear '), customer, text(', we thank you\nall')])
  const lines = sentenceLines(parts.held.text, parts, reading(new Map([[customer, 'Mia Frei']])))
  const at = (words: string): number => parts.held.text.indexOf(words)
  const thank = at('thank')
  const all = at('all')

  // The end of one line and the start of the next are one place in the
  // text: a person pressed the arrow twice there, and Backspace did nothing.
  test.each([
    ['ArrowRight', thank - 1, thank],
    ['ArrowRight', thank, thank + 1],
    ['ArrowLeft', thank, thank - 1],
    ['Backspace', thank, thank - 1],
    ['Delete', thank, thank + 1],
    ['ArrowRight', all - 1, all],
    ['Backspace', all, all - 1],
  ])('%s at %i goes to %i', (key, from, to) => {
    expect(pastBreak(parts.held.text, from, key, lines)).toBe(to)
  })

  test.each([
    ['ArrowRight', thank - 2],
    ['ArrowLeft', thank + 1],
    ['Backspace', thank - 1],
    ['a', thank],
    ['ArrowRight', parts.held.text.length],
    ['ArrowLeft', 0],
  ])('%s at %i is the browser’s', (key, from) => {
    expect(pastBreak(parts.held.text, from, key, lines)).toBeUndefined()
  })
})
