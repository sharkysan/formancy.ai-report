import { describe, expect, test } from 'vitest'
import { celFrame, celLiteralText, celPrinting, celTexts, escapedPoints } from './cel-literals.js'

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

describe('the frame of a source, and its words', () => {
  // A translation of a choice changes the words it prints (0131): a number
  // written another way, an operator or a name that is another is another
  // frame; white space, a comment and the kind of quote are none.
  test('parts what a source does from what it says', () => {
    const plural = 'a.n == 1 ? "1 Beleg" : "Belege"'
    expect(celFrame(plural)).toEqual({ frame: 'a.n==1?"":""', words: ['1 Beleg', 'Belege'] })
    for (const same of ["a.n==1 ? '1 pièce' : 'pièces'", 'a.n == 1 ? "a \\" b" : "" // plural']) expect(celFrame(same).frame, same).toBe(celFrame(plural).frame)
    for (const other of ['a.n == 0x1 ? "1" : ""', 'a.n == 1 ? "1" + a.n : ""', 'a.n * 1 == 1 ? "1" : ""'])
      expect(celFrame(other).frame, other).not.toBe(celFrame(plural).frame)
  })

  // A word a condition compares is the data's: translated with the words
  // beside it, `status == "open"` would never be true again, and every
  // customer would read the other text.
  test('keeps a word that is compared, looked for or an index in the frame', () => {
    expect(celFrame('a.s == "open" ? "offen" : "bezahlt"')).toEqual({ frame: 'a.s=="open"?"":""', words: ['offen', 'bezahlt'] })
    for (const [cel, words] of [
      ['"open" != a.s ? "x" : "y"', ['x', 'y']],
      ['a.s in ["open", "sent"] ? "x" : "y"', ['x', 'y']],
      ['"open" in a.list ? "x" : "y"', ['x', 'y']],
      ['a["open"] + " x"', [' x']],
      ['a.s == ("open") ? "x" : "y"', ['x', 'y']],
      ['a.s == "op" + "open" ? "x" : "y"', ['x', 'y']],
      ['(a.b || a.s == "open") ? "x" : "y"', ['x', 'y']],
      ['{"open": "x"}[a.s] + "y"', ['y']],
      ['a.s.startsWith("open") ? "x" : "y"', ['x', 'y']],
      ['"open".size() > a.n ? "x" : "y"', ['x', 'y']],
      ['"open" + a.s == a.t ? "x" : "y"', ['x', 'y']],
      ['a.n > 1 ? (a.s == "open" ? "x" : "y") : "z" + string(a.n)', ['x', 'y', 'z']],
    ] as const)
      expect([celFrame(cel).words, celFrame(cel).frame.includes('"open"')], cel).toEqual([words, true])
  })

  // A model's answer is read before the compiler sees it: brackets that
  // match nothing, or thousands of them, are read and no error.
  test('reads a source no compiler takes', () => {
    for (const broken of [')"a"(', '"a" ? (', ']]"a"', `${'('.repeat(20_000)}"a"`]) expect(() => celFrame(broken), broken.slice(0, 20)).not.toThrow()
    expect(celFrame('a in b').frame).not.toBe(celFrame('ainb').frame)
  })
})

describe('the texts a source may print', () => {
  // An account parted between a branch and the text around it is found only
  // where each branch is read as it prints, its own parts joined and the
  // other branch's words left out.
  test('says each answer a conditional may give, what is joined in it together', () => {
    for (const [cel, texts] of [
      ['a.n == 1 ? "1 Beleg" : "Belege"', ['1 Beleg', 'Belege']],
      ['a.n > 1 ? "CH93 " + "0076" : string(a.n) + " x"', ['CH93 0076', ' x']],
      ['"CH" + (a.b ? "93" : "94") + " 0076"', ['CH93 0076', 'CH94 0076']],
      ['a.n == 1 ? "x" : a.n == 2 ? "y" : 7', ['x', 'y', '7']],
      ['a.s', ['']],
    ] as const)
      expect(celTexts(cel, 9), cel).toEqual(texts)
  })

  // A model's answer or an untrusted report may hold more choices than
  // anything should read: a reader of them is told so, and reads none.
  test('says nothing past the most it is asked for', () => {
    const choices = (count: number): string => Array.from({ length: count }, () => '(a.b ? "x" : "yy")').join(' + ')
    expect(celTexts(choices(3), 8)).toHaveLength(8)
    expect(celTexts(choices(4), 8)).toBeUndefined()
    expect(celTexts(choices(200), 81)).toBeUndefined()
    expect(celTexts(`${'('.repeat(20_000)}"a"`, 81)).toBeUndefined()
  })

  // What a list, a map or a call prints of a literal is not worked out: said
  // as nothing, the end of an account in one would pass unseen, and said as
  // unknown, a table that rounds to 2 places would keep its headings from a
  // model (0131).
  test('says each literal of what it does not follow by itself, and nothing', () => {
    for (const [cel, texts] of [
      ['["5295 7", "1"][a.n]', ['', '1', '5295 7']],
      ['{"a": "5295 7"}[a.s]', ['', '5295 7', 'a']],
      ['(a.b ? "5295 7" : "1").trim()', ['', '1', '5295 7']],
      ['"x" + ["5295 7"][0]', ['x', 'x0', 'x5295 7', 'x5295 70']],
      ['round(a.n * dec("1.081"), 2)', ['', '1.081', '2']],
      ['a.n * 2', ['', '2']],
      // A condition prints nothing, whatever it compares.
      ['a.s in ["1", "2"] ? "x" : "y"', ['x', 'y']],
    ] as const)
      expect([...(celTexts(cel, 81) ?? [])].sort(), cel).toEqual(texts)
    expect(celTexts(`[${Array.from({ length: 90 }, (_, index) => `"${String(index)}"`).join(', ')}][a.n]`, 81)).toBeUndefined()
  })
})
