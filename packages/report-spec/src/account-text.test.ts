import { describe, expect, test } from 'vitest'
import { accountsIn, accountText, LOOK_ALIKES } from './account-text.js'
import { PRINTED_BLOCKS } from './font-scripts.js'

/**
 * An account found in a text the way a person copying it would read it
 * (0095): each form below prints the same account, and a text that hides
 * one from the reader would let it be changed without a person asked.
 */

const ACCOUNT = 'DE89370400440532013000'
const SPACED = 'DE89 3704 0044 0532 0130 00'

describe('an account a text holds', () => {
  // The plain form, and the one every other is read as.
  test('is found written in groups, in one run, and in lower case', () => {
    expect(accountsIn(`Zahlbar auf ${SPACED}`)).toEqual([ACCOUNT])
    expect(accountsIn(ACCOUNT)).toEqual([ACCOUNT])
    expect(accountsIn(SPACED.toLowerCase())).toEqual([ACCOUNT])
  })

  // A word written against the account's first letter parts nothing a
  // person reads, and a start sought only after a space would miss it.
  test('is found against the word before it', () => {
    expect(accountsIn(`IBAN${SPACED}`)).toEqual([ACCOUNT])
    expect(accountsIn(`IBANDE89370400440532013000`)).toEqual([ACCOUNT])
  })

  // Spaces doubled, hyphens of either kind, dots and a no-break space
  // separate the groups for a reader as one space does.
  test('is found whatever separates its groups', () => {
    for (const separator of ['  ', '‐', '‑', '.', ' ', ' - ', '/']) {
      expect(accountsIn(SPACED.replaceAll(' ', separator)), JSON.stringify(separator)).toEqual([ACCOUNT])
    }
  })

  // Each look-alike is drawn as the letter or the digit, so a reader
  // copies the account; read as itself it would be no account at all.
  test('is found written with Cyrillic or Greek letters that look like its own, and with full-width or accented ones', () => {
    expect(accountsIn('ДE89 3704 0044 0532 0130 00')).toEqual([]) // Д is no look-alike of D
    expect(accountsIn('DЕ89 3704 0044 0532 0130 00')).toEqual([ACCOUNT]) // Cyrillic Е
    expect(accountsIn('DΕ89 3704 0044 0532 0130 00')).toEqual([ACCOUNT]) // Greek Ε
    expect(accountsIn('ＤＥ８９ 3704 0044 0532 0130 00')).toEqual([ACCOUNT]) // full-width
    expect(accountsIn('DÉ89 3704 0044 0532 0130 00')).toEqual([ACCOUNT]) // É
    expect(accountsIn('DЁ89 3704 0044 0532 0130 00')).toEqual([ACCOUNT]) // Cyrillic Ё, a Cyrillic Е once decomposed
    expect(accountsIn('GB29 NWBK 6016 1331 9268 19'.replace('N', 'Ν').replace('B', 'В'))).toEqual(['GB29NWBK60161331926819'])
  })

  // A Cyrillic ve is drawn as a small capital B, and its capital is a
  // look-alike of B the table reads; read once in an order that takes
  // the capitals last, the capital would be dropped, and the account
  // written with the small letter never found.
  test('is found written with a small letter whose capital looks like its own', () => {
    expect(accountsIn('GB29 NWвK 6016 1331 9268 19')).toEqual(['GB29NWBK60161331926819'])
  })

  // A person copies O as 0 and I or l as 1 where a digit stands, so an
  // account written so pays into the account it reads as; a Cyrillic or
  // Greek O or 3 is read the same way.
  test('is found with a letter for a digit where a person reads a digit, and a Cyrillic letter for one', () => {
    expect(accountsIn('DE89 37O4 OO44 O532 Ol3O OO')).toEqual([ACCOUNT])
    expect(accountsIn('DE89 З7О4 0044 0532 0130 00')).toEqual([ACCOUNT])
  })

  // Every start is tried, so a run that holds one account inside a longer
  // one, or two side by side, holds both; a run whose check digits do not
  // pass, or a country the registry names none for, is none.
  test('is every run that passes, and no run that does not', () => {
    expect(accountsIn(`${SPACED} FR76 3000 6000 0112 3456 7890 189`)).toEqual([ACCOUNT, 'FR7630006000011234567890189'])
    expect(accountsIn('DE88 3704 0044 0532 0130 00')).toEqual([])
    expect(accountsIn('XX89 3704 0044 0532 0130 00')).toEqual([])
    expect(accountsIn('Rechnung 2026-0042 vom 12.03.2026')).toEqual([])
  })
})

describe('the text an account is looked for in', () => {
  // Each look-alike read as anything but a Latin capital or a digit would
  // be dropped with the other scripts' letters, and an account written
  // with it never found.
  test('reads each look-alike as one capital or digit, and drops everything else', () => {
    for (const [point, latin] of LOOK_ALIKES) {
      expect(latin, point.toString(16)).toMatch(/^[A-Z0-9]$/)
      expect(accountText(String.fromCodePoint(point)), point.toString(16)).toBe(latin)
    }
    expect(accountText('Zahlbar auf: Д ж 12,50 €')).toBe('ZAHLBARAUF1250')
  })

  // A small letter whose capital is a look-alike and which is none itself
  // -- a Cyrillic ve, em or en, a Greek zeta -- is read as the capital,
  // whatever order the capitals are taken in; read before its capital is
  // folded, it would be dropped.
  test('reads a small letter whose capital is a look-alike as that capital', () => {
    let small = 0
    for (const [point, latin] of LOOK_ALIKES) {
      const letter = String.fromCodePoint(point).toLowerCase()
      if (letter === String.fromCodePoint(point) || LOOK_ALIKES.has(letter.codePointAt(0) as number)) continue
      expect(accountText(letter), point.toString(16)).toBe(latin)
      small++
    }
    expect(small).toBeGreaterThan(0)
  })

  // A letter a report prints that decomposes into a look-alike and its
  // marks is read as the look-alike: a Greek eta with a tone as an n,
  // which its capital, an H, is not, and an alpha with an iota under it
  // as an A, which its capital's iota beside it would make AI.
  test('reads a letter that decomposes into a look-alike and its marks as the look-alike', () => {
    let marked = 0
    for (const { from, to } of PRINTED_BLOCKS) {
      for (let point = from; point <= to; point++) {
        const [first, ...marks] = String.fromCodePoint(point).normalize('NFKD')
        const latin = first === undefined ? undefined : LOOK_ALIKES.get(first.codePointAt(0) as number)
        if (latin === undefined || marks.length === 0 || !marks.every((mark) => /^\p{M}$/u.test(mark))) continue
        expect(accountText(String.fromCodePoint(point)), point.toString(16)).toBe(latin)
        marked++
      }
    }
    expect(marked).toBeGreaterThan(0)
  })
})
