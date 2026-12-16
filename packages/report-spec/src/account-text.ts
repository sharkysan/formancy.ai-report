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
 * letter, with every mark it writes after a letter dropped, every
 * format character, which prints nothing a reader sees, and every space
 * narrower than a space, which a reader sees as none; and in capitals,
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
 * letter as a digit beside a digit, or in a run of look-alikes a digit
 * is written in, a digit as a letter beside a letter, and I and L as
 * each other beside a letter. Of the
 * readings that pass, it is the one that reads the fewest letters
 * where a digit could stand, then the fewest characters otherwise than
 * written. `accountsIn` gives every account a text holds, whatever it
 * costs; `holdsAccount`, the question report-core asks, stops at the
 * first, and past `MAX_ACCOUNT_READINGS` answers yes.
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
 * the group parted there, or a space as wide as a space; one assembled
 * by an expression from values it computes, or read from a field, or
 * from a parameter a host supplies, which the format does not mark as
 * an account, report-core reading a parameter's default in its place;
 * and one split between two components, or printed by an image.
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
 * Every space narrower than a space: a six-per-em, a thin and a hair
 * space, which each of Roboto's four faces, the faces a report prints in
 * unless its host maps its own, draws narrower than its space, read from
 * their advance widths in pdfmake 0.3.11's copies; and a narrow no-break
 * and a medium mathematical space, which none of them draws and Unicode
 * names narrower. A reader sees a gap of a fraction of a point between
 * two characters and no space, so that the 0 in RAB0 written so is read
 * as an O; dropped before the decomposition, which writes each as a
 * space. A punctuation and a four-per-em space, which Roboto draws
 * wider than its space, part a group as a space does.
 */
const NARROW = /[\u2006\u2009\u200A\u202F\u205F]/g

/**
 * One reading of a text: with every narrow space dropped, its
 * compatibility decomposition (NFKD), which writes an accented
 * look-alike as the look-alike and its mark, with every mark dropped, since in capitals a Greek iota written under a
 * letter would be an iota beside it, and every format character; each
 * look-alike as the letter or digit it is read as, before the capitals,
 * which read a look-alike otherwise -- a Greek eta, an n, is a capital
 * eta, an H; in capitals; and each look-alike so again, since a small
 * letter's capital may be one the small letter is not, a Cyrillic ve's
 * a B.
 */
function reading(text: string): string {
  return folded(folded(text.replace(NARROW, '').normalize('NFKD').replace(MARK, '').replace(FORMAT, '')).toUpperCase())
}

/**
 * `text` as `accountText` reads it, before everything but A to Z and 0 to
 * 9 is dropped: each look-alike as the letter or digit it is read as,
 * first, since the decomposition writes a lunate sigma, a look-alike of
 * C, as a sigma, which is none; then one `reading`. A second reading
 * changes nothing, which `account-text.test.ts` holds of every code
 * point, and so of every text: each step reads a text a character at a
 * time -- the table; the narrow spaces, each dropped alone, and which no
 * other character decomposes into; the decomposition, whose one
 * reordering moves marks alone, which are dropped; the format
 * characters, each dropped alone;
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

/** What a character is worth in the check: a digit its own, a letter 10 for A to 35 for Z (ISO 13616). */
function valueOf(character: string): number {
  return Number.parseInt(character, 36)
}

/** The character worth `value` in the check. */
function characterOf(value: number): string {
  return value.toString(36).toUpperCase()
}

/** What 0, 1, O, I and L are worth in the check. */
const [ZERO, ONE, O, I, L] = ['0', '1', 'O', 'I', 'L'].map(valueOf) as [number, number, number, number, number]

/**
 * For each value a character is worth and each remainder modulo 97 a
 * reading leaves before it, the remainder once it is read: a digit adds
 * one digit to the number the check reads, a letter two (ISO 13616).
 * Read at every step of every reading, so worked out once.
 */
const NEXT = new Uint8Array(36 * 97).map((_, index) => {
  const [value, remainder] = [Math.floor(index / 97), index % 97]
  return value < 10 ? (remainder * 10 + value) % 97 : (remainder * 100 + value) % 97
})

/** The remainder modulo 97 once a character worth `value` is read after `remainder`. */
function next(remainder: number, value: number): number {
  return NEXT[value * 97 + remainder] as number
}

/**
 * What a reading costs: each letter read where a digit could stand,
 * since an account is mostly digits, outweighing every character read
 * otherwise than written, of which an IBAN, at most 34 characters, holds
 * fewer than this.
 */
const LETTER_FOR_DIGIT = 64

/**
 * A character of a text as an account is looked for in it, by what it
 * is worth in the check: as written, what it may be read as where it
 * stands, itself first, and what each reading costs.
 */
interface Character {
  readonly written: number
  readonly values: readonly number[]
  readonly costs: readonly number[]
}

/** The characters of a text an account is looked for in, and, before each, how many are written as digits and how many may be read more ways than one. */
interface Characters {
  readonly all: readonly Character[]
  readonly digits: Int32Array
  readonly ambiguous: Int32Array
}

/**
 * Each character of `text` an account is written with, as
 * `readAccountText` reads it, and what it may be read as in an account's
 * basic number: itself and, where it is one of 0, O, 1, I and L, what
 * the characters beside its run of them in its group call for, as a
 * person reads a group -- as a digit where a digit stands beside the run
 * or in it, or nothing stands beside it, and as a letter where a letter
 * stands beside it. So the O in 37O4 is read as a 0, the O in OOO1 as a
 * 0 though a letter stands before it, the 0 in RAB0 as an O and the l
 * in MlDL as an I, while a group of digits stays digits and the letters
 * of a word stay letters, but for its I and L. Each reading costs a
 * letter where a digit could stand `LETTER_FOR_DIGIT`, and a character
 * read otherwise than written one more.
 */
function charactersOf(text: string): Characters {
  const all: Character[] = []
  for (const [group] of readAccountText(text).matchAll(GROUP)) {
    for (const { 0: run, index } of group.matchAll(ALIKE_RUN)) {
      const beside = group.charAt(index - 1) + group.charAt(index + run.length)
      const digits = beside === '' || DIGIT.test(beside) || DIGIT.test(run)
      const letters = LETTER.test(beside)
      for (const written of run) {
        const options = [written, ...(digits ? (AS_DIGIT[written] ?? []) : []), ...(letters ? (AS_LETTER[written] ?? []) : [])]
        const digitCould = options.some((option) => DIGIT.test(option))
        const costs = options.map((option) => (digitCould && LETTER.test(option) ? LETTER_FOR_DIGIT : 0) + (option === written ? 0 : 1))
        all.push({ written: valueOf(written), values: options.map(valueOf), costs })
      }
    }
  }
  const [digits, ambiguous] = [new Int32Array(all.length + 1), new Int32Array(all.length + 1)]
  all.forEach(({ written, values }, index) => {
    digits[index + 1] = (digits[index] as number) + (written < 10 ? 1 : 0)
    ambiguous[index + 1] = (ambiguous[index] as number) + (values.length > 1 ? 1 : 0)
  })
  return { all, digits, ambiguous }
}

/** What the character at a country code's place is read as: a letter as itself, 0 as O and 1 as I or L. */
function countryLetters(written: number): readonly number[] {
  return written >= 10 ? [written] : written === ZERO ? [O] : written === ONE ? [I, L] : []
}

/** What the character at a check digit's place is read as: a digit as itself, O as 0 and I and L as 1; undefined for any other letter. */
function checkDigit(written: number): number | undefined {
  return written < 10 ? written : written === O ? ZERO : written === I || written === L ? ONE : undefined
}

/** A reading of an account's basic number, and what it costs. */
interface Read {
  readonly read: string
  readonly cost: number
}

/**
 * The basic number from `from` to `to` of `all` as written, where its
 * remainder modulo 97 is `wanted`, at no cost; undefined where it is
 * not. What `cheapest` gives where no character of it may be read a
 * second way, in integers and with no table.
 */
function asWritten(all: readonly Character[], from: number, to: number, wanted: number): Read | undefined {
  let remainder = 0
  for (let at = from; at < to; at++) remainder = next(remainder, (all[at] as Character).written)
  if (remainder !== wanted) return undefined
  let read = ''
  for (let at = from; at < to; at++) read += characterOf((all[at] as Character).written)
  return { read, cost: 0 }
}

/** In `cheapest`'s tables, a remainder no reading leaves yet. */
const UNREACHED = 0x3fffffff

/**
 * `cheapest`'s tables, made once for a text: the cheapest cost of each
 * remainder before a step and after it, and, for each step and the
 * remainder it leaves, the remainder before it times four and which of
 * the step's readings left it; and how many runs it has read.
 */
interface Tables {
  readonly before: Int32Array
  readonly after: Int32Array
  back: Uint16Array
  readings: number
}

/**
 * Of every reading of the basic number from `from` to `to` of `all` --
 * each character as any of what it may be read as -- the cheapest whose
 * remainder modulo 97 is `wanted`; undefined where none is. One pass
 * over the characters, keeping for each remainder the cheapest reading
 * that leaves it, the first found of two that cost the same, then back
 * from `wanted`: linear in the account's length, whatever the number of
 * readings, in `tables`.
 */
function cheapest(all: readonly Character[], from: number, to: number, wanted: number, tables: Tables): Read | undefined {
  const steps = to - from
  tables.readings++
  if (tables.back.length < steps * 97) tables.back = new Uint16Array(steps * 97)
  const { back } = tables
  let [costs, reached] = [tables.before, tables.after]
  costs.fill(UNREACHED)
  costs[0] = 0
  for (let step = 0; step < steps; step++) {
    const { values, costs: costOf } = all[from + step] as Character
    reached.fill(UNREACHED)
    for (let remainder = 0; remainder < 97; remainder++) {
      const cost = costs[remainder] as number
      if (cost === UNREACHED) continue
      for (let option = 0; option < values.length; option++) {
        const after = next(remainder, values[option] as number)
        const total = cost + (costOf[option] as number)
        if (total < (reached[after] as number)) {
          reached[after] = total
          back[step * 97 + after] = remainder * 4 + option
        }
      }
    }
    ;[costs, reached] = [reached, costs]
  }
  const cost = costs[wanted] as number
  if (cost === UNREACHED) return undefined
  let read = ''
  let remainder = wanted
  for (let step = steps - 1; step >= 0; step--) {
    const came = back[step * 97 + remainder] as number
    read = characterOf((all[from + step] as Character).values[came % 4] as number) + read
    remainder = Math.floor(came / 4)
  }
  return { read, cost }
}

/**
 * The remainder modulo 97 a basic number must leave for the check to
 * pass once the country code `one` `two` and the check digits `check`
 * `digit` are read after it (ISO 13616): the one they carry to 1, and
 * one alone, since each character read multiplies a remainder by a
 * power of ten, which 97, a prime, divides none of.
 */
function wantedBefore(one: number, two: number, check: number, digit: number): number {
  let wanted = 0
  while (next(next(next(next(wanted, one), two), check), digit) !== 1) wanted++
  return wanted
}

/**
 * The account that begins at `at` of `characters`: of each country its
 * first two characters may name, a run as long as its IBANs that holds a
 * digit past them as written, its basic number read as written where no
 * character of it may be read a second way, and by `cheapest` where one
 * may, to the remainder its country code and check digits carry to 1,
 * the cheapest reading; undefined where none passes.
 */
function accountAt({ all, digits, ambiguous }: Characters, at: number, tables: Tables): string | undefined {
  const [first, second, check, digit] = [all[at], all[at + 1], all[at + 2], all[at + 3]]
  if (first === undefined || second === undefined || check === undefined || digit === undefined) return undefined
  const [checkAs, digitAs] = [checkDigit(check.written), checkDigit(digit.written)]
  if (checkAs === undefined || digitAs === undefined) return undefined
  const checkCost = (checkAs === check.written ? 0 : 1) + (digitAs === digit.written ? 0 : 1)
  let found: { readonly account: string; readonly cost: number } | undefined
  for (const one of countryLetters(first.written)) {
    for (const two of countryLetters(second.written)) {
      const country = characterOf(one) + characterOf(two)
      const length = ibanLength(country)
      if (length === undefined || at + length > all.length || digits[at + length] === digits[at + 2]) continue
      const wanted = wantedBefore(one, two, checkAs, digitAs)
      const basic =
        ambiguous[at + length] === ambiguous[at + 4] ? asWritten(all, at + 4, at + length, wanted) : cheapest(all, at + 4, at + length, wanted, tables)
      if (basic === undefined) continue
      const cost = basic.cost + checkCost + (one === first.written ? 0 : 1) + (two === second.written ? 0 : 1)
      if (found === undefined || cost < found.cost) found = { account: country + characterOf(checkAs) + characterOf(digitAs) + basic.read, cost }
    }
  }
  return found !== undefined && checkIbanCheckDigits(found.account).ok ? found.account : undefined
}

/**
 * The accounts `text` holds, as `charactersOf` reads it and `accountAt`
 * reads a run of it: one for every start that begins one, in the order
 * they start, the first alone where `first` is set; whether `cheapest`
 * read more than `budget` runs, where the search stops; and how many it
 * read.
 */
function search(text: string, first: boolean, budget: number): { readonly found: readonly string[]; readonly over: boolean; readonly readings: number } {
  const characters = charactersOf(text)
  const tables: Tables = { before: new Int32Array(97), after: new Int32Array(97), back: new Uint16Array(0), readings: 0 }
  const found: string[] = []
  for (let at = 0; at + 4 <= characters.all.length; at++) {
    const account = accountAt(characters, at, tables)
    if (account !== undefined) found.push(account)
    if (first && found.length > 0) break
    if (tables.readings > budget) return { found, over: true, readings: tables.readings }
  }
  return { found, over: false, readings: tables.readings }
}

/**
 * Each account `text` holds, as `charactersOf` reads it and `accountAt`
 * reads a run of it: one for every start that begins one, in the order
 * they start. Every one, whatever it costs, since a reader that hides
 * the accounts a text holds must find each.
 */
export function accountsIn(text: string): readonly string[] {
  return search(text, false, Infinity).found
}

/**
 * How many runs `holdsAccount` reads by `cheapest`, runs whose basic
 * number holds a character that may be read a second way, before it
 * takes a text for one that holds an account: more than ten times the
 * most any text of the corpus's starters and fixtures has it read, which
 * was 2,408, in a paragraph of 49,170 characters (14 December 2026), so
 * that no report a person writes meets it.
 */
export const MAX_ACCOUNT_READINGS = 25_000

/**
 * Whether `text` holds an account, as `accountsIn` finds one: at the
 * first it finds; and, failing closed, once it has read more than
 * `MAX_ACCOUNT_READINGS` runs by `cheapest`, which a text written to
 * cost the most has it read at nearly every start, so that the question
 * is answered in a time the text's length bounds and the runs read
 * by a table do not.
 */
export function holdsAccount(text: string): boolean {
  return holdsAccountWithin(text, MAX_ACCOUNT_READINGS).holds
}

/**
 * Whether `text` holds an account, as `holdsAccount` asks, reading at
 * most `budget` runs by `cheapest`, and how many it read: past the
 * budget it stops and answers yes, failing closed, at the end of the
 * start it was reading, which reads at most four runs, one for each
 * country its first two characters may name. For a caller that
 * asks of many texts and bounds them together, as report-ai does when it
 * withholds every account a report's words hold from a model's request
 * (0095): it spends one budget on every text and gives each what is left.
 */
export function holdsAccountWithin(text: string, budget: number): { readonly holds: boolean; readonly readings: number } {
  const { found, over, readings } = search(text, true, budget)
  return { holds: over || found.length > 0, readings }
}
