import { describe, expect, test } from 'vitest'
import { sampleReport, setAt } from '../test-support.js'
import { diagnostic } from './codes.js'
import { diagnose } from './diagnose.js'
import { SENTENCE_WORDS, SENTENCES, sentence, writeSentence } from './sentences.js'
import type { Sentence, SentenceLanguage } from './sentences.js'

/**
 * What a diagnostic says, as data (0115): its English written from the one
 * table, and written by another language's table without reading it.
 */

const said = (what: Sentence): string => diagnostic('empty-text', what, { path: '' }).message

/** A language that quotes, joins and names as English does not, and puts a value where English has another. */
const OTHER: SentenceLanguage = {
  sentences: { ...SENTENCES, gapInText: '{labels!}: {id!}', totalUnprinted: '{what} / {reads}', inLanguage: '<{language}> {sentence}' },
  words: { ...SENTENCE_WORDS, creditor: 'C', account: 'A' },
  quote: (text) => `«${text}»`,
  join: (items, how) => `${how}(${items.join('|')})`,
  language: (tag) => tag.toUpperCase(),
  term: (what) => what.replace(/^.*\((.*)\)$/, '$1'),
}

describe('what a diagnostic says', () => {
  // A list of one or two items written with the comma of three reads as a
  // slip, and a name unquoted as a word of the sentence.
  test('is English by its table, names quoted, and lists joined as each sentence joins them', () => {
    const terms = (...held: readonly ('account' | 'creditor' | 'debtor')[]): string =>
      said(sentence('exampleTerms', { terms: { items: held.map((word) => ({ word })), join: 'series' } }))
    expect(terms('account')).toMatch(/^the payment part's account are/)
    expect(terms('account', 'creditor')).toMatch(/^the payment part's account and creditor are/)
    expect(terms('account', 'creditor', 'debtor')).toMatch(/^the payment part's account, creditor and debtor are/)
    expect(said(sentence('gapInText', { id: 'valid', labels: { items: ['Valid "until"', 'Customer', 'Place'], join: 'or' } }))).toBe(
      'text "valid" prints a gap where "Valid \\"until\\"" or "Customer" or "Place" has no value: say what prints then',
    )
  })

  // The same data in a language with its own order, quotes and names: an
  // editor that read the English to translate it would be wrong at the
  // first text that holds a quote.
  test('is written in another language from the same data, in its order, its quotes and its words', () => {
    const [gap] = [sentence('gapInText', { id: 'valid', labels: { items: ['a "b"', 'c'], join: 'or' } })]
    expect(writeSentence(gap, OTHER)).toBe('or(«a "b"»|«c»): «valid»')
    expect(writeSentence(sentence('inLanguage', { language: { language: 'fr-CH' }, sentence: { sentence: gap } }), OTHER)).toBe(
      '<FR-CH> or(«a "b"»|«c»): «valid»',
    )
    expect(writeSentence(sentence('totalUnprinted', { what: { term: 'the paid amount (BT-113)' }, reads: 'invoice.paid' }), OTHER)).toBe(
      'BT-113 / invoice.paid',
    )
  })

  // A name a table misspells stays in its braces, where a review of the
  // screen sees it, and never as "undefined" or as nothing.
  test('leaves a name it has no value for as it is written', () => {
    const wrong: SentenceLanguage = { ...OTHER, sentences: { ...OTHER.sentences, emptyText: 'nichts in {name!}' } }
    expect(writeSentence(sentence('emptyText', { id: 'valid' }), wrong)).toBe('nichts in {name!}')
  })

  // A person reading a report in one language and an editor in another
  // must be told of one thing: a diagnostic whose sentence said another
  // than its message would send each to look for what the other found.
  test('is the message again, in every diagnostic of a report broken in several ways', () => {
    const report = JSON.parse(JSON.stringify(sampleReport())) as ReturnType<typeof sampleReport>
    setAt(report, '/regions/body/0/content/0', { kind: 'expression', expression: { cel: 'header.nope + row.amount + foo' } })
    const found = diagnose(report)
    expect(found.length).toBeGreaterThan(1)
    for (const { message, sentence: data } of found) expect(said(data)).toBe(message)
  })
})
