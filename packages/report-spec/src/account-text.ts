/**
 * Whether a text holds an account, found leniently (0095): report-core
 * takes every component whose words hold one for a component that may
 * tell a payer where to pay, and reaches a change to it as it reaches a
 * change to a payment's code. Finding too many costs a person a question;
 * finding too few lets an account be changed unseen, so the reading is
 * the one a person copying the account would make, whatever separates,
 * spells or disguises its characters.
 *
 * A text is read as `accountText` writes it: each letter of another
 * script that looks like a Latin letter or a digit as that letter or
 * digit (`LOOK_ALIKES`); its compatibility decomposition (NFKD), which
 * writes a full-width, a circled or a styled letter as the letter, with
 * every mark it writes after a letter dropped; in capitals; all of it
 * again until nothing changes, so that neither a capital nor a
 * decomposition leaves a look-alike unread; and with every character but
 * A to Z and 0 to 9 dropped, so that no space, dot, hyphen or word
 * between two of its characters parts an account. An
 * account is then any run of it that begins with an IBAN country code
 * and is as long as that country's IBANs (`iban-lengths.ts`) whose check
 * digits pass (ISO 13616), as written or with O read as 0, and I and L
 * as 1, past its country code, as a person reads them where a digit
 * stands.
 *
 * Not found: an account that is no IBAN, of a country the registry does
 * not name or at a length it does not give; one assembled by an
 * expression from values it computes, or read from a field or a
 * parameter, which the format does not mark as an account; one written
 * with a Latin letter for a digit other than O, I and L; and one split
 * between two components, or printed by an image.
 */
import { checkIbanCheckDigits } from './payment-reference.js'
import { ibanLength } from './iban-lengths.js'

/**
 * Each character a report prints that looks like a Latin letter or a
 * digit and is neither, by its code point, and the capital or digit it
 * is read as. Every one Liberation Serif or Mono 2.1.5 draws with the very
 * outline of a Latin letter or digit is here, which report-corpus's
 * `look-alikes.test.ts` holds over every block a report prints, and every
 * one Liberation Sans 2.1.5, the renderer's own face, draws so, read the
 * same way on 13 December 2026 and held by no test; the rest are Greek,
 * Cyrillic and Latin letters a reader takes for a Latin letter or a digit
 * in other faces.
 */
export const LOOK_ALIKES: ReadonlyMap<number, string> = new Map([
  // Latin letters of other alphabets, and small capitals.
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
  [0x1d04, 'C'], // ᴄ
  [0x1d0e, 'U'], // ᴎ, which italics draw as u
  [0x1d0f, 'O'], // ᴏ
  [0x1d20, 'V'], // ᴠ
  [0x1d21, 'W'], // ᴡ
  [0x1d22, 'Z'], // ᴢ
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
 * One reading of a text: its compatibility decomposition (NFKD), which
 * writes an accented look-alike as the look-alike and its mark, with
 * every mark dropped, since in capitals a Greek iota written under a
 * letter would be an iota beside it; each look-alike as the letter or
 * digit it is read as, before the capitals, which read a look-alike
 * otherwise -- a Greek eta, an n, is a capital eta, an H; in capitals;
 * and each look-alike so again, since a small letter's capital may be
 * one the small letter is not, a Cyrillic ve's a B.
 */
function reading(text: string): string {
  return folded(folded(text.normalize('NFKD').replace(MARK, '')).toUpperCase())
}

/**
 * `text` as an account is looked for in it: each look-alike as the
 * letter or digit it is read as, first, since the decomposition writes
 * a lunate sigma, a look-alike of C, as a sigma, which is none; then
 * read by `reading` until a reading changes nothing, so that what the
 * decomposition or the capitals write is read as the table reads it
 * whatever order they write it in; and nothing but A to Z and 0 to 9.
 * A character of the Unicode Node 24 holds is changed by one reading at
 * the most, read over every code point on 13 December 2026 and held by
 * no test; the loop stands for a table or a Unicode that asks for more.
 */
export function accountText(text: string): string {
  let read = folded(text)
  for (let next = reading(read); next !== read; next = reading(read)) read = next
  return read.replace(NOT_ACCOUNT, '')
}

/** The letters read as a digit where one stands: O as 0, I and L as 1. */
const AS_DIGITS: Readonly<Record<string, string>> = { O: '0', I: '1', L: '1' }

/** An IBAN's start once it is read: its country's two letters, then its two check digits. */
const IBAN_START = /^[A-Z]{2}[0-9]{2}/

/** `run` with every letter past its country code that reads as a digit read as one. */
function asDigits(run: string): string {
  return run.slice(0, 2) + run.slice(2).replace(/[OIL]/g, (letter) => AS_DIGITS[letter] as string)
}

/**
 * Each account `text` holds, as `accountText` reads it: every run that
 * begins with a country code the IBAN Registry names, is as long as its
 * IBANs and passes its check digits, as written or with its letters that
 * read as digits read as digits; in the order they start, each as it
 * passed.
 */
export function accountsIn(text: string): readonly string[] {
  const characters = accountText(text)
  const found: string[] = []
  for (let at = 0; at + 4 <= characters.length; at++) {
    const length = ibanLength(characters.slice(at, at + 2))
    if (length === undefined || at + length > characters.length) continue
    const run = characters.slice(at, at + length)
    const account = [run, asDigits(run)].find((read) => IBAN_START.test(read) && checkIbanCheckDigits(read).ok)
    if (account !== undefined) found.push(account)
  }
  return found
}
