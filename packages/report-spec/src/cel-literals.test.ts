import { describe, expect, test } from 'vitest'
import { celLiteralText, celPrinting, escapedPoints } from './cel-literals.js'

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

  // An escape CEL refuses, or one past the last code point, prints
  // nothing: the compiler refuses the expression before it prints.
  test('writes nothing for an escape CEL refuses or one past the last code point', () => {
    expect(celLiteralText(`"a${BACKSLASH}qb${BACKSLASH}U00110000c"`)).toBe('abc')
  })
})

describe('how a CEL source prints', () => {
  // Strings, names, a key a name is read by, parentheses, `+` and
  // `string()` print the literals joined in the order the source holds
  // them, with what it reads between: the reading an account is looked
  // for in stands for what prints. A `?`, a call or a name written inside
  // a string or a comment is none.
  test.each([
    ['strings and reads joined', '"IBAN " + header.iban + " " + params.tail'],
    ['string() of a read', '"Ref. " + string(header.number)'],
    ['string() after spaces and a comment', 'string // the number\n (header.number)'],
    ['a key a read is taken by', 'header["checks_roof"] + row[header.key]'],
    ['parentheses', '("a" + (header.b))'],
    ['a ?, a call and a number inside strings and a comment', '"why? f(1)" + header.a // g(2) ?'],
    ['a name that holds a constant', 'header.trueValue + header.in_force'],
    ['a name a space parts from a string', `header.r + "x" + header.b + 'y'`],
  ])('reads %s as joined', (_what, cel) => {
    expect(celPrinting(cel)).toBe('joined')
  })

  // Each of these prints some of its literals and not others, in another
  // order or another form, or a word CEL writes: read joined, it parts an
  // account the runtime prints whole, or joins one it never prints, so
  // report-core reads such a text otherwise (0095). None prints a digit
  // its literals or what it reads do not hold.
  test.each([
    ['a conditional', '(header.paid ? "CH93 0076 2011 6238 5295 " : "Ref ") + "7"'],
    ['a nested conditional', 'header.a ? "x" : header.b ? "y" : "z"'],
    ['a list an index chooses from', '["CH93 0076 2011 6238 5295 ", "Ref "][header.k] + "7"'],
    ['a list joined to a list an index chooses from', '(["CH93 0076 2011 6238 5295 "] + ["Ref "])[header.k] + "7"'],
    ['a map', '{"a": "CH93 0076"}[header.k]'],
    ['a number', '"DE" + string(89370400440532013000)'],
    ['an operator but +', 'string(-header.a)'],
    ['a comparison', 'string(header.a == "x")'],
    ['a constant CEL writes as a word', 'string(false) + "45 5000 0000 0583 9825 7466"'],
    ['a constant inside string()', 'header.a + string(true)'],
    ['a constant that ends the source', 'false'],
  ])('reads %s as chosen', (_what, cel) => {
    expect(celPrinting(cel)).toBe('chosen')
  })

  // A call but string() may make anything of what it is given -- cut it,
  // reorder it, count it -- and so print digits no literal holds.
  test.each([
    ['a member function', '"CH93 0076 2011 6238 5295 X".substring(0, 25) + "7"'],
    ['a member function after spaces and a comment', '"a" . substring // where\n (0, 1)'],
    ['a function of letters alone', '"CH93 0076 2011 6238 5295 " + string(size("abcdefg"))'],
    ['a macro', 'header.items.filter(i, i.paid).size()'],
    ['a call inside string()', 'string(size(header.name))'],
    ['string() as a member function', 'header.name.string()'],
    ['a call after a conditional', 'header.a ? "x" : dec("1")'],
  ])('reads %s as computed', (_what, cel) => {
    expect(celPrinting(cel)).toBe('computed')
  })

  // A raw string prints its escapes as written, and string() reads a
  // bytes literal as UTF-8, where the reading decodes both as a plain
  // string's: r"\5" prints a backslash and a 5 where the reading writes
  // nothing, and b"\xef\xbc\x97" a full-width 7 where it writes three
  // characters, none a digit. Every prefix CEL takes, in either case and
  // either order, before a string in any quotes, prints otherwise than
  // the reading.
  const PREFIXES = ['r', 'R', 'b', 'B', 'rb', 'rB', 'Rb', 'RB', 'br', 'bR', 'Br', 'BR']
  test.each<readonly [string, string]>([
    ['a raw string', `r"CH93 0076 2011 6238 ${BACKSLASH}5" + params.tail`],
    ['a bytes literal', `string(b"CH93 0076 2011 6238 5295 ${BACKSLASH}xef${BACKSLASH}xbc${BACKSLASH}x97")`],
    ...PREFIXES.flatMap((prefix) =>
      ['"', "'", "'''", '"""'].map((quote): readonly [string, string] => [`${prefix} before ${quote}`, `"a" + ${prefix}${quote}b${quote}`]),
    ),
  ])('reads a string with a prefix, %s, as computed', (_what, cel) => {
    expect(celPrinting(cel)).toBe('computed')
  })
})
