import type { Inline } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { runsOf, sentenceOf, shiftedRuns } from './sentence.js'

/**
 * A text's runs as one sentence, a value in it one character (0118): what a
 * person types, cuts, moves and pastes as text is read back into runs, each
 * value whole and as it was, and what they did not touch untouched.
 */

const customer: Inline = { kind: 'field', field: { dataset: 'header', field: 'customer' } }
const until: Inline = { kind: 'field', field: { dataset: 'header', field: 'until' }, format: { kind: 'date', style: 'long' } }
const text = (value: string): Inline => ({ kind: 'text', text: value })
const low = (value: string): Inline => ({ kind: 'text', text: value, baseline: 'subscript' })

const OFFER: readonly Inline[] = [text('For '), customer, text(' until '), until, text('.')]

/** The offer as a sentence, its two letters named. */
function offer(): { readonly sentence: ReturnType<typeof sentenceOf>; readonly c: string; readonly u: string } {
  const sentence = sentenceOf(OFFER)
  const [c, u] = [...sentence.values.keys()]
  return { sentence, c: c as string, u: u as string }
}

describe('a sentence of words and values', () => {
  // A value of more than one character would be cut in half by a caret, and
  // one a text may hold would turn a person's own character into a value.
  test('holds each value as one character that no text of it holds', () => {
    const { sentence, c, u } = offer()
    expect(sentence.text).toBe(`For ${c} until ${u}.`)
    expect([c, u].map((letter) => letter.length)).toEqual([1, 1])
    expect([...sentence.values.values()]).toEqual([customer, until])
    const taken = sentenceOf([text(`odd ${c}`), customer])
    expect([...taken.values.keys()]).toHaveLength(1)
    expect([...taken.values.keys()]).not.toContain(c)
  })

  // Left as it was, a sentence is the very runs it was read from: a leave
  // of the field that joined two of them would be an undo step for nothing.
  test('is the runs it came from where nothing changed, two literal ones side by side among them', () => {
    const split = [text('a'), text('b'), customer]
    const sentence = sentenceOf(split)
    expect(runsOf(sentence.text, sentence)).toBe(split)
  })

  // Typed before, after and between values, words are words, and a value
  // keeps its format: rebuilt from its label it would print the date short.
  test('takes words typed anywhere, and keeps every value as it was', () => {
    const { sentence, c, u } = offer()
    expect(runsOf(`For our ${c}, until ${u} at noon.`, sentence)).toEqual([text('For our '), customer, text(', until '), until, text(' at noon.')])
    expect(runsOf(`${c}${u}`, sentence)).toEqual([customer, until])
  })

  // Cut and pasted, a value is moved; pasted twice, it is there twice; cut,
  // it is gone: the three a person expects of a letter.
  test('moves, repeats and drops a value as a letter is', () => {
    const { sentence, c, u } = offer()
    expect(runsOf(`Until ${u} for ${c}.`, sentence)).toEqual([text('Until '), until, text(' for '), customer, text('.')])
    expect(runsOf(`${c} ${c}`, sentence)).toEqual([customer, text(' '), customer])
    expect(runsOf('For you.', sentence)).toEqual([text('For you.')])
  })

  // An emptied text is a text to write in, as it is today, and not one the
  // validator refuses for having no run.
  test('is one empty run where all of it is gone', () => {
    expect(runsOf('', offer().sentence)).toEqual([text('')])
  })

  // A value put in is a letter the sentence did not hold: known only by
  // what the editor offers there.
  test('takes a value that is offered and stands nowhere in it yet', () => {
    const offered: Inline = { kind: 'parameter', parameter: 'place' }
    const sentence = sentenceOf(OFFER, [offered, customer])
    const [place, again] = sentence.offered
    expect(runsOf(`${sentence.text} ${String(place)}${String(again)}`, sentence)).toEqual([...OFFER.slice(0, 4), text('. '), offered, customer])
  })
})

describe('characters set off the line', () => {
  const WATER: readonly Inline[] = [text('H'), low('2'), text('O and '), customer]

  // A formula edited elsewhere in its sentence keeps its lowered digit;
  // typed as plain characters it would print H2O.
  test('stay lowered through an edit beside them', () => {
    const sentence = sentenceOf(WATER)
    const letter = [...sentence.values.keys()][0] as string
    expect(runsOf(`Water, H2O, and ${letter}!`, sentence)).toEqual([text('Water, H'), low('2'), text('O, and '), customer, text('!')])
  })

  // Written inside a lowered run, a character is lowered as the ones on
  // both sides of it are; at its edge, it stands on the line.
  test('take in what is typed between them, and nothing typed at their edge', () => {
    const sentence = sentenceOf([text('C'), low('12'), text('H')])
    expect(runsOf('C132H', sentence)).toEqual([text('C'), low('132'), text('H')])
    expect(runsOf('C12xH', sentence)).toEqual([text('C'), low('12'), text('xH')])
  })

  // A value set off the line keeps that with it wherever it is moved.
  test('move with a value that is set so', () => {
    const raised: Inline = { ...customer, baseline: 'superscript' }
    const sentence = sentenceOf([text('10'), raised])
    const letter = [...sentence.values.keys()][0] as string
    expect(runsOf(`${letter} 10`, sentence)).toEqual([raised, text(' 10')])
  })
})

describe('setting characters off the line', () => {
  // The digit of a formula, picked out by the selection; pressed again, it
  // is back and the words are one run, as they were.
  test('lowers what is selected, and takes it back where all of it stands so', () => {
    const water = sentenceOf([text('H2O')])
    const lowered = shiftedRuns(water, 'subscript', { start: 1, end: 2 })
    expect(lowered).toEqual({ content: [text('H'), low('2'), text('O')], set: true })
    expect(shiftedRuns(sentenceOf(lowered?.content ?? []), 'subscript', { start: 1, end: 2 })).toEqual({ content: [text('H2O')], set: false })
  })

  // A selection over a value raises it too, whole; a page's number has no
  // baseline and is left where it stands.
  test('takes in the values selected, and all of the sentence where nothing is', () => {
    const page: Inline = { kind: 'pageNumber' }
    const sentence = sentenceOf([text('a'), customer, page])
    expect(shiftedRuns(sentence, 'superscript')).toEqual({
      content: [{ kind: 'text', text: 'a', baseline: 'superscript' }, { ...customer, baseline: 'superscript' }, page],
      set: true,
    })
    expect(shiftedRuns(sentenceOf([page]), 'superscript')).toBeUndefined()
  })

  // Half an e and its accent lowered would print the accent on nothing.
  test('takes whole characters, an accent with its letter', () => {
    expect(shiftedRuns(sentenceOf([text('e\u0301a')]), 'subscript', { start: 1, end: 2 })?.content).toEqual([low('e\u0301'), text('a')])
    expect(shiftedRuns(sentenceOf([text('a\u{1F600}b')]), 'subscript', { start: 2, end: 3 })?.content).toEqual([text('a'), low('\u{1F600}'), text('b')])
  })
})

// Runs a host or a paste wrote apart are each a word of their own to a
// translation (0063): joined by an edit elsewhere in the sentence, or by a
// press on another part of it, both would lose their French.
describe('literal runs written apart', () => {
  const content = [text('Order '), text('No. '), customer, text(' H2O')]
  const sentence = sentenceOf(content)

  test('stay apart through an edit beside them, typed words going to the one before', () => {
    expect(runsOf(sentence.text.replace(' H2O', ' CO2'), sentence)).toEqual([text('Order '), text('No. '), customer, text(' CO2')])
    expect(runsOf(sentence.text.replace('Order ', 'Order your '), sentence)).toEqual([text('Order your '), text('No. '), customer, text(' H2O')])
  })

  test('stay apart when another part is set off the line, and join what is set as they are', () => {
    const at = sentence.text.indexOf('2')
    expect(shiftedRuns(sentence, 'subscript', { start: at, end: at + 1 })?.content).toEqual([...content.slice(0, 3), text(' H'), low('2'), text('O')])
    expect(shiftedRuns(sentence, 'subscript', { start: 0, end: 10 })?.content.slice(0, 2)).toEqual([low('Order No. '), customer])
  })
})

// The renderer prints a line broken either way; the field gives back LF,
// and an offset after a CR LF counted as two would lower the wrong letter.
test('reads a line broken by CR LF as one character', () => {
  const sentence = sentenceOf([text('a\r\nb'), low('c')])
  expect(sentence.text).toBe('a\nbc')
  expect(shiftedRuns(sentence, 'subscript', { start: 2, end: 3 })?.content).toEqual([text('a\n'), low('bc')])
})
