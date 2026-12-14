/**
 * Whether a text holds an account, found leniently (0095): report-core
 * takes every component whose words hold one for a component that may
 * tell a payer where to pay, and reaches a change to it as it reaches a
 * change to a payment's code. Finding too many costs a person a question;
 * finding too few lets an account be changed unseen, so the reading is
 * the one a person copying the account would make, whatever separates,
 * spells or disguises its characters, within what "Not found" says.
 *
 * A text is read as `readAccountText` writes it: each letter of another
 * script that looks like a Latin letter or a digit, and each Latin letter
 * a mark drawn through or onto it sets apart, as that letter or digit
 * (`LOOK_ALIKES`, `MARKED_LATIN`); its compatibility decomposition
 * (NFKD), which writes a full-width, a circled or a styled letter as the
 * letter, with every mark it writes after a letter dropped, and every
 * format character, which prints nothing a reader sees; and in capitals,
 * each look-alike read again before and after them. Every character but
 * A to Z and 0 to 9 is then dropped, so that no space, dot, hyphen or
 * word between two of its characters parts an account.
 * An account is any run of what is left that begins with an IBAN country
 * code, is as long as that country's IBANs (`iban-lengths.ts`), holds a
 * digit past its country code as written, and whose check digits pass
 * (ISO 13616) as a person reads its characters where 0 and O, or 1, I
 * and L, look alike: its country code as letters, a 0 read as O and a 1
 * as I or L; its check digits as digits, an O read as 0 and an I or L as
 * 1; and each character after them as itself or as one it looks like
 * where the characters beside it in its group, the letters and digits
 * between two other characters, call for one (`charactersOf`) -- a
 * letter as a digit beside a digit, a digit as a letter beside a letter,
 * and I and L as each other beside a letter. Of the readings that pass,
 * it is the one that reads the fewest letters where a digit could stand,
 * then the fewest characters otherwise than written.
 *
 * Not found: an account that is no IBAN, of a country the registry does
 * not name or at a length it does not give; one written with no digit
 * past its country code; one written with a letter for a digit, or a
 * digit for a letter, that nothing beside it in its group calls for -- an
 * O for a 0 in a word, a 0 for an O among digits; one written with a
 * Latin letter for a digit other than O, I and L, or with a vertical bar
 * for a 1, which in real text separates; one whose look-alike a visible
 * separator inside its group, a middle dot or a hyphen, sets apart from
 * the characters that would call for its reading, since a reader sees
 * the group parted there; one assembled by an expression from values it
 * computes, or read from a field, or from a parameter a host supplies,
 * which the format does not mark as an account, report-core reading a
 * parameter's default as a text; and one split between two components,
 * or printed by an image.
 */
import { checkIbanCheckDigits } from './payment-reference.js'
import { ibanLength } from './iban-lengths.js'
import { MARKED_LATIN } from './latin-marked.js'

/**
 * Each character a report prints that looks like a Latin letter or a
 * digit and is neither, and no mark sets apart from its letter, by its
 * code point, and the capital or digit it is read as. Every one Liberation
 * Serif, Mono or Sans 2.1.5 or Roboto draws with the very outline of a
 * Latin letter or digit is here, which report-corpus's
 * `look-alikes.test.ts` holds over every block a report prints, Liberation
 * Sans being the face of a QR-bill's slip and Roboto of every word a
 * report prints in its own sans; the rest are Greek, Cyrillic and Latin
 * letters a reader takes for a Latin letter or a digit in other faces.
 */
const DRAWN_ALIKE: readonly (readonly [number, string])[] = [
  // Latin letters of other alphabets, and small capitals no mark names.
  [0x0196, 'I'], // Ɩ
  [0x01a7, '2'], // Ƨ
  [0x01b7, '3'], // Ʒ
  [0x01bc, '5'], // Ƽ
  [0x01bd, '5'], // ƽ
  [0x021c, '3'], // Ȝ
  [0x021d, '3'], // ȝ
  [0x0251, 'A'], // ɑ
  [0x0261, 'G'], // ɡ
  [0x0292, '3'], // ʒ
  [0x1d0e, 'U'], // ᴎ, which italics draw as u
  [0x1d28, 'N'], // ᴨ
  // Greek.
  [0x037f, 'J'], // Ϳ
  [0x0391, 'A'], // Α
  [0x0392, 'B'], // Β
  [0x0395, 'E'], // Ε
  [0x0396, 'Z'], // Ζ
  [0x0397, 'H'], // Η
  [0x0399, 'I'], // Ι
  [0x039a, 'K'], // Κ
  [0x039c, 'M'], // Μ
  [0x039d, 'N'], // Ν
  [0x039f, 'O'], // Ο
  [0x03a1, 'P'], // Ρ
  [0x03a4, 'T'], // Τ
  [0x03a5, 'Y'], // Υ
  [0x03a7, 'X'], // Χ
  [0x03b1, 'A'], // α
  [0x03b2, 'B'], // β
  [0x03b3, 'Y'], // γ
  [0x03b5, 'E'], // ε
  [0x03b7, 'N'], // η
  [0x03b9, 'I'], // ι
  [0x03ba, 'K'], // κ
  [0x03bc, 'U'], // μ
  [0x03bd, 'V'], // ν
  [0x03bf, 'O'], // ο
  [0x03c1, 'P'], // ρ
  [0x03c4, 'T'], // τ
  [0x03c5, 'U'], // υ
  [0x03c7, 'X'], // χ
  [0x03c9, 'W'], // ω
  [0x03d2, 'Y'], // ϒ
  [0x03dc, 'F'], // Ϝ
  [0x03f0, 'K'], // ϰ
  [0x03f1, 'P'], // ϱ
  [0x03f2, 'C'], // ϲ
  [0x03f3, 'J'], // ϳ
  [0x03f9, 'C'], // Ϲ
  [0x03fa, 'M'], // Ϻ
  // Cyrillic.
  [0x0405, 'S'], // Ѕ
  [0x0406, 'I'], // І
  [0x0408, 'J'], // Ј
  [0x0410, 'A'], // А
  [0x0412, 'B'], // В
  [0x0415, 'E'], // Е
  [0x0417, '3'], // З
  [0x041a, 'K'], // К
  [0x041c, 'M'], // М
  [0x041d, 'H'], // Н
  [0x041e, 'O'], // О
  [0x0420, 'P'], // Р
  [0x0421, 'C'], // С
  [0x0422, 'T'], // Т
  [0x0425, 'X'], // Х
  [0x042c, 'B'], // Ь
  [0x0430, 'A'], // а
  [0x0431, '6'], // б
  [0x0433, 'R'], // г
  [0x0435, 'E'], // е
  [0x0437, '3'], // з
  [0x0438, 'U'], // и, which italics draw as u
  [0x043a, 'K'], // к
  [0x043e, 'O'], // о
  [0x043f, 'N'], // п
  [0x0440, 'P'], // р
  [0x0441, 'C'], // с
  [0x0442, 'M'], // т, which italics draw as m
  [0x0443, 'Y'], // у
  [0x0445, 'X'], // х
  [0x044c, 'B'], // ь
  [0x0455, 'S'], // ѕ
  [0x0456, 'I'], // і
  [0x0458, 'J'], // ј
  [0x0474, 'V'], // Ѵ
  [0x0475, 'V'], // ѵ
  [0x04ae, 'Y'], // Ү
  [0x04af, 'Y'], // ү
  [0x04bb, 'H'], // һ
  [0x04c0, 'I'], // Ӏ
  [0x04cf, 'L'], // ӏ
  [0x04e0, '3'], // Ӡ
  [0x04e1, '3'], // ӡ
  [0x0501, 'D'], // ԁ
  [0x050c, 'G'], // Ԍ
  [0x050d, 'G'], // ԍ
  [0x051a, 'Q'], // Ԛ
  [0x051b, 'Q'], // ԛ
  [0x051c, 'W'], // Ԝ
  [0x051d, 'W'], // ԝ
]

/** Each character a report prints that a person copying an account reads as a Latin letter or a digit it is not, by its code point: `DRAWN_ALIKE`'s, and `MARKED_LATIN`'s. */
export const LOOK_ALIKES: ReadonlyMap<number, string> = new Map([
  ...DRAWN_ALIKE,
  ...Object.entries(MARKED_LATIN).flatMap(([letter, points]) => points.map((point) => [point, letter] as const)),
])

/** Every character an account is not written with, once a text is in capitals. */
const NOT_ACCOUNT = /[^A-Z0-9]/g

/** `text` with each look-alike written as the letter or digit it is read as. */
function folded(text: string): string {
  let written = ''
  for (const character of text) written += LOOK_ALIKES.get(character.codePointAt(0) as number) ?? character
  return written
}

/** Every mark, which a compatibility decomposition writes after the letter it stands over. */
const MARK = /\p{M}/gu

/**
 * Every format character: one that prints nothing a reader sees, or
 * nothing between two letters -- a zero-width space, a word joiner, a
 * soft hyphen where the line does not break, a byte order mark -- and
 * that would otherwise end a group (`charactersOf`) where a reader sees
 * none ended, so that a 0 for an O, written beside it, is read as a 0.
 */
const FORMAT = /\p{Cf}/gu

/**
 * One reading of a text: its compatibility decomposition (NFKD), which
 * writes an accented look-alike as the look-alike and its mark, with
 * every mark dropped, since in capitals a Greek iota written under a
 * letter would be an iota beside it, and every format character; each
 * look-alike as the letter or digit it is read as, before the capitals,
 * which read a look-alike otherwise -- a Greek eta, an n, is a capital
 * eta, an H; in capitals; and each look-alike so again, since a small
 * letter's capital may be one the small letter is not, a Cyrillic ve's
 * a B.
 */
function reading(text: string): string {
  return folded(folded(text.normalize('NFKD').replace(MARK, '').replace(FORMAT, '')).toUpperCase())
}

/**
 * `text` as `accountText` reads it, before everything but A to Z and 0 to
 * 9 is dropped: each look-alike as the letter or digit it is read as,
 * first, since the decomposition writes a lunate sigma, a look-alike of
 * C, as a sigma, which is none; then one `reading`. A second reading
 * changes nothing, which `account-text.test.ts` holds of every code
 * point, and so of every text: each step reads a text a character at a
 * time -- the table; the decomposition, whose one reordering moves marks
 * alone, which are dropped; the format characters, each dropped alone;
 * and the capitals, which JavaScript writes
 * with no regard to a character's neighbours -- so a text a second
 * reading would change holds a character a second reading changes.
 */
export function readAccountText(text: string): string {
  return reading(folded(text))
}

/** `text` as an account is looked for in it: `readAccountText`, with nothing but A to Z and 0 to 9. */
export function accountText(text: string): string {
  return readAccountText(text).replace(NOT_ACCOUNT, '')
}

/** A digit, and a letter of A to Z, once a text is read. */
const DIGIT = /[0-9]/
const LETTER = /[A-Z]/

/** A group, a run of letters and digits between two other characters, and in it a run of the characters a person reads as one another, 0 and O, and 1, I and L, or of none of them. */
const GROUP = /[A-Z0-9]+/g
const ALIKE_RUN = /[01OIL]+|[^01OIL]+/g

/** What a letter is read as where a digit stands: O as 0, I and L as 1. */
const AS_DIGIT: Readonly<Record<string, readonly string[]>> = { O: ['0'], I: ['1'], L: ['1'] }

/** What a digit is read as where a letter stands, 0 as O and 1 as I or L, and I and L as each other. */
const AS_LETTER: Readonly<Record<string, readonly string[]>> = { 0: ['O'], 1: ['I', 'L'], I: ['L'], L: ['I'] }

/** A character of a text as an account is looked for in it, and what it may be read as in an account's basic number, itself first. */
interface Character {
  readonly written: string
  readonly basic: readonly string[]
}

/**
 * Each character of `text` an account is written with, as
 * `readAccountText` reads it, and what it may be read as in an account's
 * basic number: itself and, where it is one of 0, O, 1, I and L, what
 * the characters beside its run of them in its group call for, as a
 * person reads a group -- as a digit where a digit stands beside the run
 * or nothing does, and as a letter where a letter stands beside it. So
 * the O in 37O4 is read as a 0, the 0 in RAB0 as an O and the l in MlDL
 * as an I, while a group of digits stays digits and the letters of a
 * word stay letters, but for its I and L.
 */
function charactersOf(text: string): readonly Character[] {
  const characters: Character[] = []
  for (const [group] of readAccountText(text).matchAll(GROUP)) {
    for (const { 0: run, index } of group.matchAll(ALIKE_RUN)) {
      const beside = group.charAt(index - 1) + group.charAt(index + run.length)
      const digits = beside === '' || DIGIT.test(beside)
      const letters = LETTER.test(beside)
      for (const written of run) {
        const basic = [written, ...(digits ? (AS_DIGIT[written] ?? []) : []), ...(letters ? (AS_LETTER[written] ?? []) : [])]
        characters.push({ written, basic })
      }
    }
  }
  return characters
}

/** What the character at a country code's place is read as: a letter as itself, 0 as O and 1 as I or L. */
function countryLetters(written: string): readonly string[] {
  return LETTER.test(written) ? [written] : written === '0' ? ['O'] : written === '1' ? ['I', 'L'] : []
}

/** What the character at a check digit's place is read as: a digit as itself, O, I and L as the digits they look like. */
function checkDigits(written: string): readonly string[] {
  return DIGIT.test(written) ? [written] : (AS_DIGIT[written] ?? [])
}

/** The remainder modulo 97 of `remainder`'s digits followed by `character`'s in the check: a digit's own, a letter's 10 for A to 35 for Z (ISO 13616). */
function nextRemainder(remainder: number, character: string): number {
  return DIGIT.test(character) ? (remainder * 10 + Number(character)) % 97 : (remainder * 100 + character.charCodeAt(0) - 55) % 97
}

/**
 * What a reading costs: each letter read where a digit could stand,
 * since an account is mostly digits, outweighing every character read
 * otherwise than written, of which an IBAN, at most 34 characters, holds
 * fewer than this.
 */
const LETTER_FOR_DIGIT = 64

/** A reading of an account in the order its check reads it, and what it costs. */
interface Read {
  readonly read: string
  readonly cost: number
}

/**
 * Of every reading of `choices` -- for each character, in the order the
 * check reads them, what it is written as and what it may be read as,
 * itself first -- the cheapest whose value modulo 97 is 1 (ISO 13616);
 * undefined where none is. One pass over the characters, keeping for
 * each remainder the cheapest reading that leaves it, then back from 1:
 * linear in the account's length, whatever the number of readings.
 */
function cheapest(choices: readonly (readonly [string, readonly string[]])[]): Read | undefined {
  let costs: readonly number[] = Array.from({ length: 97 }, (_, remainder) => (remainder === 0 ? 0 : Infinity))
  const steps: (readonly [number, string] | undefined)[][] = []
  for (const [written, options] of choices) {
    const digitCould = options.some((option) => DIGIT.test(option))
    const reached = Array.from({ length: 97 }, () => Infinity)
    const from = Array.from({ length: 97 }, (): readonly [number, string] | undefined => undefined)
    costs.forEach((cost, remainder) => {
      if (cost === Infinity) return
      for (const character of options) {
        const to = nextRemainder(remainder, character)
        const total = cost + (digitCould && LETTER.test(character) ? LETTER_FOR_DIGIT : 0) + (character === written ? 0 : 1)
        if (total < (reached[to] as number)) {
          reached[to] = total
          from[to] = [remainder, character]
        }
      }
    })
    steps.push(from)
    costs = reached
  }
  const cost = costs[1] as number
  if (cost === Infinity) return undefined
  let read = ''
  let remainder = 1
  for (const from of steps.reverse()) {
    const [before, character] = from[remainder] as readonly [number, string]
    read = character + read
    remainder = before
  }
  return { read, cost }
}

/**
 * The account that begins at `at` of `characters`: of each country its
 * first two characters may name, a run as long as its IBANs that holds a
 * digit past them as written, read by `cheapest` -- its basic number,
 * then its country code as letters, then its check digits as digits, the
 * order the check reads them in -- the cheapest reading, in IBAN order;
 * undefined where none passes.
 */
function accountAt(characters: readonly Character[], at: number): string | undefined {
  const [first, second] = [characters[at], characters[at + 1]]
  if (first === undefined || second === undefined) return undefined
  let found: Read | undefined
  for (const one of countryLetters(first.written)) {
    for (const two of countryLetters(second.written)) {
      const length = ibanLength(one + two)
      if (length === undefined || at + length > characters.length) continue
      const [check, digit, ...basic] = characters.slice(at + 2, at + length) as [Character, Character, ...Character[]]
      if (![check, digit, ...basic].some(({ written }) => DIGIT.test(written))) continue
      const read = cheapest([
        ...basic.map(({ written, basic: options }) => [written, options] as const),
        [first.written, [one]],
        [second.written, [two]],
        [check.written, checkDigits(check.written)],
        [digit.written, checkDigits(digit.written)],
      ])
      if (read !== undefined && (found === undefined || read.cost < found.cost)) found = read
    }
  }
  if (found === undefined) return undefined
  const account = found.read.slice(-4) + found.read.slice(0, -4)
  return checkIbanCheckDigits(account).ok ? account : undefined
}

/**
 * Each account `text` holds, as `charactersOf` reads it and `accountAt`
 * reads a run of it: one for every start that begins one, in the order
 * they start.
 */
export function accountsIn(text: string): readonly string[] {
  const characters = charactersOf(text)
  const found: string[] = []
  for (let at = 0; at + 4 <= characters.length; at++) {
    const account = accountAt(characters, at)
    if (account !== undefined) found.push(account)
  }
  return found
}
