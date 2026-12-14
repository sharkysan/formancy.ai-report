import { describe, expect, test } from 'vitest'
import { celLiteralText, escapedPoints } from './cel-literals.js'

/**
 * What a CEL source writes by its literals, read without the compiler:
 * the one reading report-ai holds a model's expression by (0085) and an
 * account is looked for in (0095).
 */

const BACKSLASH = '\\'

describe('the escapes of a CEL source', () => {
  // Each escape is held by what it writes, as CEL decodes it, and never by
  // what report-spec happens to print: a byte written with an upper-case
  // X, or a control written by its name, would pass unread the day
  // `refusedCharacter` refused C0 or C1 controls (#113's N-C), as an
  // escaped quote or backslash would were it read as nothing. An escape
  // CEL refuses writes nothing, for the compiler to refuse.
  test('reads every escape CEL decodes as the character it writes, a named control and an upper-case byte among them', () => {
    const named = ['a', 'b', 'f', 'n', 'r', 't', 'v'].map((name) => `${BACKSLASH}${name}`).join('')
    expect(escapedPoints(`"${named}"`)).toEqual([0x07, 0x08, 0x0c, 0x0a, 0x0d, 0x09, 0x0b])
    expect(escapedPoints(`"${BACKSLASH}X1b ${BACKSLASH}x1B ${BACKSLASH}033"`)).toEqual([0x1b, 0x1b, 0x1b])
    const quotes = [BACKSLASH, '?', '"', "'", '`'].map((each) => `${BACKSLASH}${each}`).join('')
    expect(escapedPoints(`"${quotes}"`)).toEqual([0x5c, 0x3f, 0x22, 0x27, 0x60])
    expect(escapedPoints(`"${BACKSLASH}q ${BACKSLASH}u12"`)).toEqual([])
  })
})

describe('the text of a CEL source by its literals', () => {
  // An account spelled by escapes, or split between literals an operator
  // joins, prints whole; read by the characters of its source alone, it
  // would be found by neither.
  test('decodes each string literal and joins the literals, whatever the source holds between them', () => {
    expect(celLiteralText(`"${BACKSLASH}x44E89 3704" + row.name + '0044 ${BACKSLASH}u0030532'`)).toBe('DE89 37040044 0532')
    expect(celLiteralText(`x == 1 ? """DE89 ${BACKSLASH}"3704""" : '''FR76'''`)).toBe('1DE89 "3704FR76')
  })

  // A number literal prints as its digits through `string()`, so an
  // account's digits written as one are read; a digit inside a name is
  // no literal.
  test('reads each number outside a string and a name as written, and none inside a name', () => {
    expect(celLiteralText(`"DE" + string(89370400440532013000)`)).toBe('DE89370400440532013000')
    expect(celLiteralText(`row.line2 > 10 && size(x9) == 1.5`)).toBe('1015')
  })

  // A quote in a comment, read as a string's start, would turn every
  // literal after it inside out; an escaped quote, read as a string's
  // end, would do the same.
  test('passes over a comment, and never ends a string at an escaped quote', () => {
    expect(celLiteralText(`// it's the account\n"DE89" + 'it${BACKSLASH}'s'`)).toBe("DE89it's")
  })

  // report-core reads a parameter an expression prints as its default
  // where it looks for an account (0095): written where the source
  // reads it, an account a literal begins and the default ends is read
  // whole, by a dot or by its key; and a member of a member, or a name
  // read by a key that is no literal, is no member read of a name, and
  // writes nothing.
  test('writes what a member read prints in its place, where asked, and nothing for a name read otherwise', () => {
    const tail = (name: string, member: string): string | undefined => (name === 'params' && member === 'tail' ? '5295 7' : undefined)
    expect(celLiteralText('"IBAN CH93 0076 2011 6238 " + params.tail + "!"', tail)).toBe('IBAN CH93 0076 2011 6238 5295 7!')
    expect(celLiteralText('params . tail + row.tail + a.params.tail + a.b.params.tail + f().params.tail + size(params.tail)', tail)).toBe('5295 75295 7')
    expect(celLiteralText(`"IBAN " + params["tail"] + params [ 'tail' ] + params[key]`, tail)).toBe('IBAN 5295 75295 7')
    expect(celLiteralText('"IBAN " + params.tail')).toBe('IBAN ')
  })

  // An escape CEL refuses, or one past the last code point, prints
  // nothing: the compiler refuses the expression before it prints.
  test('writes nothing for an escape CEL refuses or one past the last code point', () => {
    expect(celLiteralText(`"a${BACKSLASH}qb${BACKSLASH}U00110000c"`)).toBe('abc')
  })
})
