/**
 * What a person types into a sentence's field before leaving it (0118):
 * what Ctrl+Z gives back, what a paste puts in, and what a builder draws.
 */
import type { Inline } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import type { ReportEditor } from './editor.js'
import type { SentenceParts } from './model-properties.js'
import {
  copiedSentence,
  heldIn,
  madeAgain,
  pastValue,
  pastedSentence,
  putInto,
  selectedIn,
  sentenceDraft,
  sentencePieces,
  takenBack,
  typedInto,
} from './sentence-draft.js'
import type { SentenceDraft } from './sentence-draft.js'
import { sentenceOf } from './sentence.js'
import { editorOver } from './test-support.js'

const customer: Inline = { kind: 'field', field: { dataset: 'header', field: 'customer' } }
const from: Inline = { kind: 'parameter', parameter: 'from' }
const total: Inline = { kind: 'aggregate', aggregate: 'total', over: 'report' }
const LABELS = new Map([
  [JSON.stringify(customer), 'Customer'],
  [JSON.stringify(from), 'From'],
  [JSON.stringify(total), 'Total'],
])

/** The parts of a sentence of `content` that may take `offered`. */
function partsOf(content: readonly Inline[], offered: readonly Inline[] = [customer, from]): SentenceParts {
  const held = sentenceOf(content, offered)
  const letters = [...held.values].map(([letter, run]) => ({ letter, label: LABELS.get(JSON.stringify(run)) ?? run.kind }))
  const own = letters.length - offered.length
  return { held, values: letters.slice(0, own), insert: { label: 'Insert a value into Text', text: 'Insert a value', offered: letters.slice(own) } }
}

const text = (words: string): Inline => ({ kind: 'text', text: words })

/** `words` typed at the caret, letter by letter, as the browser reports them. */
const typing = (draft: SentenceDraft, words: string): SentenceDraft =>
  [...words].reduce((now, letter) => typedInto(now, now.text.slice(0, now.start) + letter + now.text.slice(now.end), now.start + letter.length), draft)

describe('taking back', () => {
  // The browser's own undo knows nothing of what a builder drew: a person
  // who pressed Ctrl+Z after a paste would be left with it, or with half.
  test('gives back a word at a time, a paste whole, and what was selected', () => {
    const typed = typing(sentenceDraft('Dear'), ' you all')
    expect(typed.text).toBe('Dear you all')
    const pasted = putInto(selectedIn(typed, { start: 0, end: 4 }), 'Hello')
    expect(pasted).toMatchObject({ text: 'Hello you all', start: 5, end: 5 })
    const back = takenBack(pasted)
    expect(back).toMatchObject({ text: 'Dear you all', start: 0, end: 4 })
    expect(takenBack(back).text).toBe('Dear you ')
    expect(takenBack(takenBack(takenBack(back))).text).toBe('Dear ')
    expect(madeAgain(back)).toMatchObject({ text: 'Hello you all', start: 5 })
  })

  test('changes nothing where nothing was typed, and forgets what was taken back once something else is', () => {
    const fresh = sentenceDraft('Dear')
    expect(takenBack(fresh)).toBe(fresh)
    expect(madeAgain(fresh)).toBe(fresh)
    const back = takenBack(typing(fresh, '!'))
    expect(madeAgain(typing(back, '?')).text).toBe('Dear?')
  })

  // A caret moved ends the word: typed in two places, the two are taken back one by one.
  test('keeps what was typed in two places two steps', () => {
    const twice = typing(selectedIn(typing(sentenceDraft('ab'), 'c'), { start: 0, end: 0 }), 'd')
    expect(twice.text).toBe('dabc')
    expect(takenBack(twice).text).toBe('abc')
  })
})

describe('a key beside a value', () => {
  // Past a value in one press, and the value whole with one: a browser
  // that took the letter after it too would delete what nobody selected.
  test('goes past it or takes it, and is the browser’s own beside words', () => {
    const parts = partsOf([customer, text(' a')])
    const { text: line } = parts.held
    expect([0, 1, 2].map((at) => pastValue(line, at, 'ArrowRight', parts))).toEqual([1, undefined, undefined])
    expect([0, 1, 2].map((at) => pastValue(line, at, 'ArrowLeft', parts))).toEqual([undefined, 0, undefined])
    expect([pastValue(line, 0, 'Delete', parts), pastValue(line, 1, 'Backspace', parts)]).toEqual([1, 0])
    expect(pastValue(line, 0, 'End', parts)).toBeUndefined()
  })
})

describe('a draft once the report changed', () => {
  // Leaving the field writes it, and the button pressed next lowers what
  // was selected: forgotten there, all of the text would be lowered.
  test('keeps what is selected where it is what was written, its letters given anew', () => {
    const typed = selectedIn(typing(sentenceDraft('H'), '2O\uE004'), { start: 1, end: 2 })
    expect(heldIn(typed, 'H', 'H2O\uE000')).toMatchObject({ text: 'H2O\uE000', start: 1, end: 2, past: [] })
  })

  // A state that says something else -- a zoom, a pane hidden -- while a
  // person types must not take their words away; an undo of the text must.
  test('keeps what is being typed while the text is as it was, and gives way to another', () => {
    const typed = typing(sentenceDraft('Dear'), '!')
    expect(heldIn(typed, 'Dear', 'Dear')).toBe(typed)
    expect(heldIn(typed, 'Dear', 'Hello')).toEqual(sentenceDraft('Hello'))
  })
})

describe('the pieces drawn', () => {
  // A value drawn as its letter would be an empty box, and a lowered digit
  // drawn on the line would hide what prints.
  test('are the words, each value by its label, and what is off the line', () => {
    const parts = partsOf([text('Dear '), customer, text(', H'), { kind: 'text', text: '2', baseline: 'subscript' }, text('O')])
    const [value] = parts.values
    expect(sentencePieces(parts.held.text, parts)).toEqual([
      { text: 'Dear ' },
      { letter: value?.letter, label: 'Customer' },
      { text: ', H' },
      { text: '2', baseline: 'subscript' },
      { text: 'O' },
    ])
  })

  // What is typed and not yet left is drawn as it will be written.
  test('follow what was typed: a value put in, one moved, and nothing at all', () => {
    const parts = partsOf([text('Dear '), customer])
    const [own] = parts.values.map(({ letter }) => letter)
    const [, offered] = parts.insert?.offered.map(({ letter }) => letter) ?? []
    expect(sentencePieces(`${String(own)}, since ${String(offered)}`, parts)).toEqual([
      { letter: own, label: 'Customer' },
      { text: ', since ' },
      { letter: offered, label: 'From' },
    ])
    expect(sentencePieces('', parts)).toEqual([])
  })

  // Two literal runs side by side are words of their own to a translation
  // and one line to the person writing.
  test('draw runs written apart as one', () => {
    const parts = partsOf([text('Order\r\n'), text('No. ')])
    expect(sentencePieces(parts.held.text, parts)).toEqual([{ text: 'Order\nNo. ' }])
  })
})

describe('a paste', () => {
  const parts = partsOf([text('Dear '), customer, text(', total '), total])
  const [name, sum] = parts.values.map(({ letter }) => letter) as [string, string]

  // The clipboard holds words alone: pasted as those, a value moved by
  // cutting it would become the word "Customer" and print for everyone.
  test('of what was copied out of a sentence is its words and its values', () => {
    const copied = copiedSentence(`Dear ${name}`, 'Dear Customer', parts)
    expect(pastedSentence('Dear  Customer\n', copied, parts)).toBe(`Dear ${name}`)
    expect(pastedSentence('Dear Customer, hello', copied, parts)).toBe('Dear Customer, hello')
    expect(pastedSentence('Dear Customer', null, parts)).toBe('Dear Customer')
  })

  // Another sentence has letters of its own: taken by its letter, a value
  // would become whichever value stands under that letter there.
  test('into another sentence is the same value, by the letter it has there, or its label where it has none', () => {
    const other = partsOf([text('From '), from], [from, customer])
    const [, there] = other.insert?.offered.map(({ letter }) => letter) ?? []
    expect(there).not.toBe(name)
    expect(pastedSentence('Customer Total', copiedSentence(`${name} ${sum}`, 'Customer Total', parts), other)).toBe(`${String(there)} [Total]`)
  })

  // A private-use character from elsewhere -- an icon font's -- may be a
  // letter here: kept, it would put a value in that nobody chose.
  test('from elsewhere puts in no value, and breaks lines as the field does', () => {
    expect(pastedSentence(`a${name}b\r\nc`, null, parts)).toBe('ab\nc')
  })
})

describe('a sentence’s field', () => {
  const sentence = (editor: ReportEditor): SentenceParts => {
    const found = editor.state().properties.fields.find((field) => field.kind === 'sentence')?.sentence
    if (found === undefined) throw new Error('no sentence')
    return found
  }

  // The menu's values are those the format takes where the text stands, by
  // the names a person knows; put in, one is a value of the report.
  test('offers what may be put in, and takes it', () => {
    const { editor, session } = editorOver()
    editor.dispatch({ type: 'select', id: 'intro' })
    const { insert, values } = sentence(editor)
    expect(values).toEqual([])
    expect(insert).toMatchObject({ label: 'Insert a value into Text', text: 'Insert a value' })
    expect(insert?.offered.map(({ label }) => label)).toEqual(['Customer', 'Parameter: From', 'Total: total'])
    expect(editor.dispatch({ type: 'setProperty', key: '/content', value: `Introduction for ${String(insert?.offered[0]?.letter)}` })).toEqual({ ok: true })
    expect(JSON.stringify(session.document().regions.body)).toContain(JSON.stringify([text('Introduction for '), customer]))
    expect(sentence(editor).values.map(({ label }) => label)).toEqual(['Customer'])
    expect(editor.dispatch({ type: 'setProperty', key: '/content', value: true })).toMatchObject({ ok: false, code: 'invalid-value' })
  })
})
