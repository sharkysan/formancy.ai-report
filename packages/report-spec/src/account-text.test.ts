import { describe, expect, test } from 'vitest'
import { accountsIn, accountText, holdsAccount, holdsAccountWithin, LOOK_ALIKES, MAX_ACCOUNT_READINGS, readAccountText } from './account-text.js'
import { PRINTED_BLOCKS, refusedCharacter } from './font-scripts.js'
import { MARKED_LATIN } from './latin-marked.js'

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

  // A zero-width space, a word joiner, a soft hyphen the line does not
  // break at and a byte order mark print nothing a reader sees: kept,
  // each would end a group where a reader sees none ended, and a 0 for
  // an O, or an l for an I, written against it read otherwise than the
  // text that prints.
  test('is read as the text that prints, whatever inside a group prints nothing', () => {
    expect(accountsIn('NL44 RAB\u200b0 0123 4567 89')).toEqual(['NL44RABO0123456789'])
    expect(accountsIn('GB15 M\u200bl\u200bDL 4005 1512 3456 78')).toEqual(['GB15MIDL40051512345678'])
    expect(accountsIn('NL20 INGB\u00ad0001 2345 67')).toEqual(['NL20INGB0001234567'])
    expect(accountsIn('NL20 INGB\u20600001 2345 67')).toEqual(['NL20INGB0001234567'])
    expect(accountsIn(`\ufeff${SPACED.replace('0532', '05\u200b32')}`)).toEqual([ACCOUNT])
    expect(accountsIn('NL20 INGBOOO\u200b1 2345 67')).toEqual(['NL20INGB0001234567'])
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

  // A bank's code is letters and the rest digits, and a person copies
  // each character as the one it looks like where it stands, whichever
  // way: O for 0 among the digits beside a code that holds an I, a small
  // l for its I, and a 0 for its O. Read all as written or all as digits,
  // none of these would pass, and each pays into the account a person
  // copies, its groups spaced or not.
  test('is found with a letter for a digit and a digit for a letter, each where it stands', () => {
    expect(accountsIn('NL20 INGB OOO1 2345 67')).toEqual(['NL20INGB0001234567'])
    expect(accountsIn('GB15 MlDL 4005 1512 3456 78')).toEqual(['GB15MIDL40051512345678'])
    expect(accountsIn('NL44 RAB0 0123 4567 89')).toEqual(['NL44RABO0123456789'])
    expect(accountsIn('NL20INGBOOO1234567')).toEqual(['NL20INGB0001234567'])
    expect(accountsIn('NL44RAB00123456789')).toEqual(['NL44RABO0123456789'])
  })

  // A digit written in a run of look-alikes says the run is digits,
  // though a letter stands beside it: OOO1 against the bank's code INGB
  // is copied as 0001. Read by what stands beside it alone, the run
  // stands beside a letter alone, and the account is not found.
  test('is found with a letter for a digit in a run of look-alikes that holds a digit, beside a letter', () => {
    expect(accountsIn('NL20 INGBOOO1 2345 67')).toEqual(['NL20INGB0001234567'])
    expect(accountsIn('NL20 INGB0OO1 2345 67')).toEqual(['NL20INGB0001234567'])
  })

  // A six-per-em, a thin and a hair space are drawn narrower than a
  // space, and a narrow no-break and a medium mathematical space are
  // narrow by name: RAB0 written with one inside prints with a gap a
  // reader takes for none, and its 0 is copied as an O. A space as wide
  // as a space parts a group for a reader, and the 0 after it stands
  // beside nothing. Which spaces Roboto draws narrower is held to its
  // faces in report-corpus's look-alikes.test.ts.
  test('is read through a space narrower than a space, and parted by one as wide', () => {
    for (const narrow of ['\u2006', '\u2009', '\u200a', '\u202f', '\u205f']) {
      expect(accountsIn(`NL44 RAB${narrow}0 0123 4567 89`), JSON.stringify(narrow)).toEqual(['NL44RABO0123456789'])
    }
    for (const space of [' ', '\u00a0', '\u2005', '\u2008']) {
      expect(accountsIn(`NL44 RAB${space}0 0123 4567 89`), JSON.stringify(space)).toEqual([])
    }
  })

  // A country code is letters and its check digits digits, wherever
  // they stand: a 1 for the L of NL, and an O for a check digit's 0.
  test('is found with a digit for a letter of its country code, and a letter for a check digit', () => {
    expect(accountsIn('N120 INGB 0001 2345 67')).toEqual(['NL20INGB0001234567'])
    expect(accountsIn('NL2O INGB 0001 2345 67')).toEqual(['NL20INGB0001234567'])
  })

  // A Danish or a Norwegian O is written with a stroke through it, and a
  // zero often is: no decomposition reads either as an O, and dropped as
  // a letter of no script the run would come out short.
  test('is found written with a Latin letter a stroke sets apart, as a slashed zero', () => {
    expect(accountsIn('CH93 ØØ76 2Ø11 6238 5295 7')).toEqual(['CH9300762011623852957'])
  })

  // An eth's capital is drawn as a D with a stroke, an African D as a D,
  // and a barred U or a small capital I with a stroke as its letter: each
  // named otherwise than a letter WITH a mark, and read as none, the run
  // would come out short.
  test('is found written with a Latin letter named as no letter with a mark, as an eth for a D', () => {
    expect(accountsIn('ÐE89 3704 0044 0532 0130 00')).toEqual([ACCOUNT])
    expect(accountsIn('ƉE89 3704 0044 0532 0130 00')).toEqual([ACCOUNT])
    expect(accountsIn('GB15 MᵻDL 4005 1512 3456 78')).toEqual(['GB15MIDL40051512345678'])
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

  // A run of digits whose check digits fail is no account for a zero
  // read as an O or a one as an I: read so wherever a digit stands, a
  // third of all such runs would pass, and the check digits would say
  // nearly nothing of a run of digits after a country's code.
  test('is no run of digits whose check digits pass only with a digit among digits read as a letter', () => {
    expect(accountsIn('CH94 0076 2011 6238 5295 7')).toEqual([])
    expect(accountsIn('AT62 1904 3002 3457 3201')).toEqual([])
  })

  // A sentence's letters run together once its spaces are dropped, and
  // one run in about 97 of them passes a check by chance: a run with no
  // digit past its country code is no account, so that a sentence with
  // none is not one.
  test('is no run with no digit past its country code, as in a sentence of words alone', () => {
    expect(accountsIn('Every other refusal is word for word what it was.')).toEqual([])
  })

  // The letters of a word are letters and a group of digits digits: read
  // as one another wherever they stand, each O, I, L, 0 and 1 doubles
  // the readings of a run, and a sender's line, a street, a town and a
  // VAT number, passes the check as an account.
  test('is no word read as digits, and no group of digits read as letters', () => {
    expect(accountsIn('Formancy Haustechnik AG · Industriestrasse 7 · 3052 Zollikofen · CHE-123.456.789 MWST')).toEqual([])
  })

  // A vertical bar separates in real text -- a table typed out, a
  // breadcrumb, a field and its value -- so it is never a 1.
  test('is none written with a vertical bar for a 1', () => {
    expect(accountsIn('CH93 0076 2O|| 6238 5295 7')).toEqual([])
  })

  // A middle dot a reader sees parts a group, so the 0 after it in RAB·0
  // stands beside nothing and is read as a digit, as "Not found" says.
  test('is none written with a look-alike a visible separator parts from the letters that call for it', () => {
    expect(accountsIn('NL44 RAB·0 0123 4567 89')).toEqual([])
  })

  // A report's joined words run long, and a reading that copied the rest
  // of the text at every start took more than a minute over a text this
  // long, past the suite's timeout, where reading each run in place took
  // a tenth of a second (Node 24.21 on Windows 11, 14 December 2026).
  test('is read in a time that grows with the text, not with its square', () => {
    expect(accountsIn('A'.repeat(100_000))).toEqual([])
  })
})

describe('whether a text holds an account', () => {
  // The question a change's reach asks of every text a report holds: a
  // text that holds an account holds one, and one that holds none, none.
  test('is the answer the accounts it holds give', () => {
    expect(holdsAccount(`Zahlbar auf ${SPACED}`)).toBe(true)
    expect(holdsAccount('NL20 INGB OOO1 2345 67')).toBe(true)
    expect(holdsAccount('Rechnung 2026-0042 vom 12.03.2026')).toBe(false)
  })

  // A text written so that nearly every start is a run read by the
  // table took seconds at a report's size bound (0095): the question
  // stops past its bound and answers that the text holds one, so that
  // a change to a text that may hide an account is put to a person,
  // never let through unasked. Each run of 11O1 repeated is read by the
  // table and none passes. The list `accountsIn` gives is never cut at
  // the bound, since a reader that hides the accounts a text holds must
  // find the one after it. Under coverage on CI's runner the case took
  // about seven seconds (14 December 2026), past vitest's five, so it is
  // given thirty.
  test('is yes past its bound of runs read by the table, and the accounts a text holds are every one past it', () => {
    const runs = (share: number): string => '11O1'.repeat(Math.round((MAX_ACCOUNT_READINGS * share) / 4))
    expect(holdsAccount(runs(0.8))).toBe(false)
    expect(holdsAccount(runs(1.2))).toBe(true)
    expect(accountsIn(`${runs(1.2)} ${SPACED}`)).toEqual([ACCOUNT])
  }, 30_000)

  // A caller that asks of many texts -- report-ai withholding every
  // account from a model's request (0095) -- bounds them together: asked
  // within a budget, the question says how many runs the table read, and
  // past the budget it stops and answers yes, as `holdsAccount` does past
  // its own, so that a caller that spends one budget on every text never
  // takes a text it stopped reading for one that holds none. It stops
  // at the end of a start, which reads a run for each country its first
  // two characters may name, at most four, so it reads at most four past
  // the budget. Small budgets, so that the case is fast.
  test('within a budget, says how many runs the table read, and is yes once it reads past the budget', () => {
    const runs = '11O1'.repeat(50)
    const read = holdsAccountWithin(runs, MAX_ACCOUNT_READINGS)
    expect(read.holds).toBe(false)
    expect(read.readings).toBeGreaterThan(10)
    const past = holdsAccountWithin(runs, 10)
    expect(past.holds).toBe(true)
    expect(past.readings).toBeGreaterThan(10)
    expect(past.readings).toBeLessThanOrEqual(14)
    expect(holdsAccountWithin(runs, read.readings)).toEqual(read)
    expect(holdsAccountWithin('Rechnung 2026-0042 vom 12.03.2026', 0)).toEqual({ holds: false, readings: 0 })
    expect(holdsAccountWithin(`Zahlbar auf ${SPACED}`, MAX_ACCOUNT_READINGS).holds).toBe(true)
  })
})

describe('the text an account is looked for in', () => {
  // A Latin letter a mark sets apart, and a small capital, is read as the
  // letter only where the table says so: each it holds prints, so that a
  // report can write it, and no decomposition writes it as its letter,
  // which would leave the entry a second way to read it.
  test('reads each Latin letter a mark sets apart as its letter, each one that prints and that no decomposition writes as it', () => {
    const marked = Object.entries(MARKED_LATIN).flatMap(([letter, points]) => points.map((point) => [point, letter] as const))
    expect(marked.length).toBeGreaterThan(0)
    for (const [point, letter] of marked) {
      const character = String.fromCodePoint(point)
      expect(refusedCharacter(point), point.toString(16)).toBeUndefined()
      expect(character.normalize('NFKD'), point.toString(16)).toBe(character)
      expect(accountText(character), point.toString(16)).toBe(letter)
    }
  })

  // One reading must leave nothing a second would read otherwise: a
  // capital or a decomposition a reading writes, read again, would be
  // another letter, and an account written with it found only by a
  // reading the detector does not make. Every code point, so every text.
  test('reads every character so that reading it again changes nothing', () => {
    const changed: string[] = []
    for (let point = 0; point <= 0x10ffff; point++) {
      if (point >= 0xd800 && point <= 0xdfff) continue
      const once = readAccountText(String.fromCodePoint(point))
      if (readAccountText(once) !== once) changed.push(point.toString(16))
    }
    expect(changed).toEqual([])
  })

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
