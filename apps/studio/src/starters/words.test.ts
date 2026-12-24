import { STARTER_IMAGES, STARTERS } from '@formancy/report-corpus'
import { describe, expect, test } from 'vitest'
import { decodeStarters, encodeStarters } from './codec.js'
import { changeExamples } from './examples.js'
import { studioStarters } from './starters.js'
import { STARTER_WORDS, starterExamples, starterLabel, starterShows } from './words.js'

/**
 * What the bar says of each starter in German and in French (0114), held to
 * the starters the picker lists: English is said from the corpus and the
 * starter's id, so only these two can lack one.
 */

const listed = studioStarters(decodeStarters(encodeStarters(STARTERS, STARTER_IMAGES)).starters)

describe.each(['de-CH', 'fr-CH'] as const)('the starters in %s', (locale) => {
  // A starter the corpus adds without its words here would stop the page in
  // this language alone, which nobody who works in English would see.
  test('have words for every starter the picker lists, and for no other', () => {
    expect(Object.keys(STARTER_WORDS[locale]).sort()).toEqual(listed.map(({ id }) => id).sort())
  })

  // Two of one name could not be told apart in the picker, and one still in
  // English is a name nobody translated.
  test('are named each otherwise, and none as in English', () => {
    const names = listed.map((starter) => starterLabel(starter, locale))
    expect(new Set(names).size).toBe(listed.length)
    expect(names.filter((name) => listed.some((starter) => starterLabel(starter) === name))).toEqual([])
    expect(names).toContain(locale === 'de-CH' ? 'E-Rechnung (XRechnung)' : 'Facture électronique (XRechnung)')
  })

  // The sentence ends with the bar's full stop: one of its own would print
  // two. And as many examples as English has: one fewer is one a visitor in
  // this language is not offered.
  test('say what they show, without a full stop, and offer as many examples as in English', () => {
    for (const starter of listed) {
      expect(starterShows(starter, locale), starter.id).toMatch(/[^.]$/)
      expect(starterShows(starter, locale), starter.id).not.toBe(starter.proves)
      expect(starterExamples(starter.id, locale), starter.id).toHaveLength(changeExamples(starter.id).length)
    }
  })

  // Another language's words in their place would be read as this one's.
  test('refuse a starter they hold no words for', () => {
    expect(() => starterExamples('no-such-starter', locale)).toThrow(RangeError)
    expect(() => starterLabel({ id: 'toString', report: { ...(listed[0] as (typeof listed)[number]).report } }, locale)).toThrow(RangeError)
  })
})
