/**
 * What a CEL source writes by its literals, read without the compiler:
 * each escape a string literal holds as the code point CEL decodes it to,
 * and the text of every literal, string and number, in the order the
 * source holds them. Read where a source's text is held to a rule before
 * it runs: report-ai holds a model's expression to the characters a
 * report prints by what its escapes write (0085), and an account is
 * looked for in what an expression's literals print (`account-text.ts`,
 * 0095), and how far it prints them otherwise than joined (`celPrinting`). One
 * reading, so that the two never decode an escape differently, nor take
 * a string's quote for something else.
 *
 * Every string literal's escapes are read as a plain string's, the one
 * reading `escapedPoints` gives, and an escape CEL refuses writes
 * nothing, for the compiler to refuse. That is not what CEL prints of a
 * literal with a prefix: a raw string prints its escapes as written, and
 * a bytes literal prints, through `string()`, its bytes read as UTF-8,
 * so `\xef\xbc\x97` is one full-width 7 there and three characters here.
 * `celPrinting` takes a source that holds one for a source that computes
 * what it prints.
 */

/**
 * Every escape in a CEL source, left to right, each consumed whole, so
 * that an escaped backslash is never read as the start of another: a
 * Unicode escape of four or eight hex digits, a byte of two after `x` or
 * `X`, an octal of three, or a backslash before any one character.
 */
const ESCAPE = /\\(?:u([0-9a-fA-F]{4})|U([0-9a-fA-F]{8})|[xX]([0-9a-fA-F]{2})|([0-3][0-7]{2})|([\s\S]))/g

/**
 * What each escape of one character writes, as cel-js 8.0.0's
 * `STRING_ESCAPES` decodes it: a quote, a backslash or a question mark as
 * itself, and the seven controls C names. Read by what it writes, so that
 * a control written by its name is held as one written by its digits.
 */
const NAMED: Readonly<Record<string, number>> = {
  '\\': 0x5c,
  '?': 0x3f,
  '"': 0x22,
  "'": 0x27,
  '`': 0x60,
  a: 0x07,
  b: 0x08,
  f: 0x0c,
  n: 0x0a,
  r: 0x0d,
  t: 0x09,
  v: 0x0b,
}

/** The last code point Unicode has; an escape past it writes no character. */
const LAST_POINT = 0x10ffff

/** The code point one escape writes, by the groups `ESCAPE` matched, or undefined where CEL refuses it. */
function pointOf(
  four: string | undefined,
  eight: string | undefined,
  byte: string | undefined,
  octal: string | undefined,
  one: string | undefined,
): number | undefined {
  const digits = four ?? eight ?? byte
  if (digits !== undefined) return Number.parseInt(digits, 16)
  if (octal !== undefined) return Number.parseInt(octal, 8)
  return one !== undefined && Object.hasOwn(NAMED, one) ? NAMED[one] : undefined
}

/** The code point each escape in `cel` writes, left to right, as CEL decodes a string literal's; an escape CEL refuses writes none. */
export function escapedPoints(cel: string): number[] {
  return [...cel.matchAll(ESCAPE)].flatMap(([, four, eight, byte, octal, one]) => {
    const point = pointOf(four, eight, byte, octal, one)
    return point === undefined ? [] : [point]
  })
}

/** A string literal's body with each escape written as the character it decodes to; one CEL refuses, or past the last code point, written as nothing. */
function decoded(body: string): string {
  return body.replace(ESCAPE, (_escape, four?: string, eight?: string, byte?: string, octal?: string, one?: string) => {
    const point = pointOf(four, eight, byte, octal, one)
    return point === undefined || point > LAST_POINT ? '' : String.fromCodePoint(point)
  })
}

/** A character an identifier holds, which a digit inside one is part of, and no number. */
const IDENTIFIER = /[A-Za-z0-9_]/

const DIGIT = /[0-9]/

/** A run of digits where it starts, read in place rather than from a copy of the rest of the source. */
const NUMBER = /[0-9]+/y

/**
 * A piece of a CEL source as it is read here: a string literal's text,
 * its escapes decoded, and whether a name's character stands against its
 * opening quote, as a raw or a bytes literal's prefix does; a run of
 * digits outside a string and a name; or one other character. A comment
 * is no piece.
 */
interface Piece {
  readonly kind: 'string' | 'number' | 'other'
  readonly text: string
  readonly prefixed?: boolean
}

/**
 * The pieces of `cel`, left to right: each string literal, in single or
 * double quotes, tripled or not, with any prefix, its escapes decoded;
 * each run of digits outside a string and an identifier, as written; and
 * every other character on its own. A comment is passed over, so that a
 * quote in one is never read as a string's start, and an escaped quote
 * never ends a string.
 */
function* piecesOf(cel: string): Generator<Piece> {
  let at = 0
  while (at < cel.length) {
    const character = cel[at] as string
    if (character === '/' && cel[at + 1] === '/') {
      const end = cel.indexOf('\n', at)
      at = end === -1 ? cel.length : end
    } else if (character === '"' || character === "'") {
      const quote = cel.startsWith(character.repeat(3), at) ? character.repeat(3) : character
      let end = at + quote.length
      while (end < cel.length && !cel.startsWith(quote, end)) end += cel[end] === '\\' ? 2 : 1
      const prefixed = at > 0 && IDENTIFIER.test(cel[at - 1] as string)
      yield { kind: 'string', text: decoded(cel.slice(at + quote.length, Math.min(end, cel.length))), prefixed }
      at = end + quote.length
    } else if (DIGIT.test(character) && (at === 0 || !IDENTIFIER.test(cel[at - 1] as string))) {
      NUMBER.lastIndex = at
      const digits = NUMBER.exec(cel)?.[0] ?? character
      yield { kind: 'number', text: digits }
      at += digits.length
    } else {
      yield { kind: 'other', text: character }
      at += 1
    }
  }
}

/**
 * The text of every literal in `cel`, in the order it holds them, joined
 * with nothing between: each string literal's, its escapes decoded, and
 * each number's, as written. Whatever else the source holds -- a name,
 * an operator, a function -- is dropped, so that literals an operator
 * joins, or a value separates, are read together, as they may print.
 */
export function celLiteralText(cel: string): string {
  let text = ''
  for (const { kind, text: written } of piecesOf(cel)) if (kind !== 'other') text += written
  return text
}

/** A character outside a literal that stands between two tokens and is none. */
const SPACE = /\s/

/** The names CEL gives a value of its own -- printed as a word it writes, or a test -- rather than a read. */
const CONSTANTS: ReadonlySet<string> = new Set(['true', 'false', 'null', 'in'])

/**
 * How `cel` prints, read without the compiler (0095):
 *
 * - `joined`: its literals, as `celLiteralText` reads them, in the order
 *   it holds them, each read and `string()` of each between them --
 *   strings, names read, a key a name is read by, parentheses, `+` and
 *   `string()`, and nothing else outside a string and a comment;
 * - `chosen`: some of its literals and not others, in another order or
 *   in another form, or a word CEL writes, but no digit its literals or
 *   what it reads do not hold -- a conditional, which prints one branch;
 *   a list or a map, which an index chooses from; a number, which prints
 *   as CEL writes it and not as the source does; an operator but `+`;
 *   or `true`, `false`, `null` and `in`;
 * - `computed`: what a call but `string()` makes of what it is given --
 *   a function, a member function or a macro, which may cut, split,
 *   filter, reorder or count it, and so print a digit nothing holds --
 *   or a string literal with a prefix, `r`, `b`, `rb` or `br` in either
 *   case, which prints otherwise than its escapes read: a raw string as
 *   written, a bytes literal as UTF-8, a full-width digit among it.
 *
 * Whatever is not known to print the literals joined is `chosen` at
 * least: the reading fails closed on what it does not know.
 */
export type CelPrinting = 'joined' | 'chosen' | 'computed'

/** How `cel` prints: `joined`, `chosen` or `computed`, as `CelPrinting` says. */
export function celPrinting(cel: string): CelPrinting {
  let printing: CelPrinting = 'joined'
  let name = ''
  let member = false
  let read: { readonly name: string; readonly member: boolean } | undefined
  let operand = true
  for (const { kind, text, prefixed } of piecesOf(cel)) {
    if (prefixed === true) return 'computed'
    if (kind === 'other' && IDENTIFIER.test(text)) {
      name += text
      continue
    }
    if (name !== '') {
      read = { name, member }
      if (!member && CONSTANTS.has(name)) printing = 'chosen'
      ;[name, member, operand] = ['', false, false]
    }
    if (kind === 'other' && SPACE.test(text)) continue
    if (read !== undefined && kind === 'other' && text === '(' && (read.member || read.name !== 'string')) return 'computed'
    read = undefined
    if (kind !== 'other') {
      if (kind === 'number') printing = 'chosen'
      operand = false
      continue
    }
    if (!['+', '(', ')', '[', ']', '.'].includes(text) || (text === '[' && operand)) printing = 'chosen'
    member = text === '.'
    operand = text !== ')' && text !== ']'
  }
  return name !== '' && !member && CONSTANTS.has(name) ? 'chosen' : printing
}
