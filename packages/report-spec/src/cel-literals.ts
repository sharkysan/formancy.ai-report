/**
 * What a CEL source writes by its literals, read without the compiler:
 * each escape a string literal holds as the code point CEL decodes it to,
 * and the text of every literal, string and number, in the order the
 * source holds them. Read where a source's text is held to a rule before
 * it runs: report-ai holds a model's expression to the characters a
 * report prints by what its escapes write (0085), and an account is
 * looked for in what an expression's literals print (`account-text.ts`,
 * 0095). One reading, so that the two never decode an escape
 * differently.
 *
 * It is lenient, and reads more than CEL would print: a raw string's
 * escapes are decoded as though it were none, a bytes literal's as text,
 * and an escape CEL refuses writes nothing, for the compiler to refuse.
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
 * A name and the member read of it where it starts: by a dot,
 * `name.member`, or by a key in quotes with no escape, `name["member"]`
 * or `name['member']`, white space about the dot and in the brackets
 * allowed, as CEL allows it.
 */
const MEMBER = /([A-Za-z_][A-Za-z0-9_]*)(?:\s*\.\s*([A-Za-z_][A-Za-z0-9_]*)|\s*\[\s*(?:"([^"\\\n]*)"|'([^'\\\n]*)')\s*\])/y

/** A character a name holds, or the dot before a member, after which a name is a member, never a name read of itself. */
const IN_NAME = /[A-Za-z0-9_.]/

/**
 * The text of every literal in `cel`, in the order it holds them, joined
 * with nothing between: each string literal's, its escapes decoded, in
 * single or double quotes, tripled or not, with any prefix; and each run
 * of digits outside a string and an identifier, as written. A comment is
 * passed over, so that a quote in one is never read as a string's start.
 * Whatever else the source holds -- a name, an operator, a function -- is
 * dropped, so that literals an operator joins, or a value separates, are
 * read together, as they may print. Where `member` is given, each member
 * read of a name, `name.member` or by its key, `name["member"]`, writes
 * in its place what `member` says it prints, if anything, and its key
 * nothing: report-core reads a parameter, `params.<id>`,
 * as its default where it looks for an account (0095), so that an
 * account a literal begins and a default ends is read whole.
 */
export function celLiteralText(cel: string, member?: (name: string, member: string) => string | undefined): string {
  let text = ''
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
      text += decoded(cel.slice(at + quote.length, Math.min(end, cel.length)))
      at = end + quote.length
    } else if (DIGIT.test(character) && (at === 0 || !IDENTIFIER.test(cel[at - 1] as string))) {
      NUMBER.lastIndex = at
      const digits = NUMBER.exec(cel)?.[0] ?? character
      text += digits
      at += digits.length
    } else {
      MEMBER.lastIndex = at
      const read = member !== undefined && (at === 0 || !IN_NAME.test(cel[at - 1] as string)) ? MEMBER.exec(cel) : null
      if (read === null || member === undefined) at += 1
      else {
        text += member(read[1] as string, (read[2] ?? read[3] ?? read[4]) as string) ?? ''
        at += read[0].length
      }
    }
  }
  return text
}
