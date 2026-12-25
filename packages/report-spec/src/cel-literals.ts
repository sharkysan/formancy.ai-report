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

/** A token of a source: a piece of it, a name's characters read as one, white space dropped. */
interface Token {
  readonly kind: 'string' | 'number' | 'name' | 'mark'
  readonly text: string
}

/** What stands between a bracket and the one that closes it, in order: a token by its place, or another such group. */
interface Group {
  /** The place of the bracket that opens it; -1 is the source itself. */
  readonly open: number
  readonly items: (number | Group)[]
}

/** The tokens of `cel`, and the group they make. A bracket that closes nothing is a mark like any other; one never closed holds the rest. */
function groupsOf(cel: string): { readonly tokens: readonly Token[]; readonly root: Group } {
  const tokens: Token[] = []
  let name = ''
  const named = (): void => {
    if (name !== '') tokens.push({ kind: 'name', text: name })
    name = ''
  }
  for (const { kind, text } of piecesOf(cel)) {
    if (kind === 'other' && IDENTIFIER.test(text)) {
      name += text
      continue
    }
    named()
    if (kind !== 'other') tokens.push({ kind, text })
    else if (!SPACE.test(text)) tokens.push({ kind: 'mark', text })
  }
  named()
  const root: Group = { open: -1, items: [] }
  const within = [root]
  for (const [index, { kind, text }] of tokens.entries()) {
    const group = within.at(-1) as Group
    if (kind === 'mark' && '([{'.includes(text)) {
      const inner: Group = { open: index, items: [] }
      group.items.push(inner)
      within.push(inner)
    } else if (kind === 'mark' && within.length > 1 && ')]}'.includes(text)) within.pop()
    else group.items.push(index)
  }
  return { tokens, root }
}

/** A part of a group that prints one thing: what stands between a conditional's marks, and each of what `+` joins there. */
type Part = readonly (number | Group)[]

/** Whether `item` is the mark `text`. */
const isMark = (tokens: readonly Token[], item: number | Group | undefined, text: string): boolean =>
  typeof item === 'number' && tokens[item]?.kind === 'mark' && tokens[item].text === text

/** The parts of `group` whose value is the group's: each answer of its conditionals, or the whole of it, and no condition. */
function answersOf(tokens: readonly Token[], group: Group): Part[] {
  const answers: Part[] = []
  let part: (number | Group)[] = []
  for (const item of group.items) {
    if (isMark(tokens, item, '?')) part = []
    else if (isMark(tokens, item, ':')) {
      answers.push(part)
      part = []
    } else part.push(item)
  }
  return [...answers, part]
}

/** Whether nothing but `+` works on what `part` holds: a comparison, a sign, or `in` makes another value of it. */
function joined(tokens: readonly Token[], part: Part): boolean {
  return part.every((item) => {
    if (typeof item !== 'number') return true
    const { kind, text } = tokens[item] as Token
    return kind === 'mark' ? text === '+' || text === '.' : text !== 'in' || kind !== 'name'
  })
}

/** Whether what stands at `index` of `part` is an operand by itself: no member or index is read of it, and no call's name stands before it. */
function alone(tokens: readonly Token[], part: Part, index: number): boolean {
  const [before, after] = [part[index - 1], part[index + 1]]
  return (after === undefined || isMark(tokens, after, '+')) && (before === undefined || isMark(tokens, before, '+'))
}

/** Whether `item` is a group of parentheses. */
const isParens = (tokens: readonly Token[], item: number | Group): item is Group => typeof item !== 'number' && tokens[item.open]?.text === '('

/**
 * The place of each string of `tokens` that may print as it is: an answer
 * of a conditional, or a part `+` joins into one, in any parentheses that
 * only group. Every other -- compared, looked for with `in`, a list's, a
 * map's, an index, what a call is given or is made on -- is none, whatever
 * stands between it and what makes it so: what is not known to print is
 * taken for what does not.
 */
function printedStrings(tokens: readonly Token[], root: Group): ReadonlySet<number> {
  const printed = new Set<number>()
  const waiting = [root]
  for (let group = waiting.pop(); group !== undefined; group = waiting.pop())
    for (const part of answersOf(tokens, group).filter((answer) => joined(tokens, answer)))
      for (const [index, item] of part.entries()) {
        if (!alone(tokens, part, index)) continue
        if (isParens(tokens, item)) waiting.push(item)
        else if (typeof item === 'number' && tokens[item]?.kind === 'string') printed.add(item)
      }
  return printed
}

/** The text of every literal in `items`, however deep, each by itself, and nothing. */
function literalsIn(tokens: readonly Token[], items: Part): string[] {
  const texts = ['']
  const waiting = [...items]
  for (let next = waiting.pop(); next !== undefined; next = waiting.pop()) {
    if (typeof next !== 'number') waiting.push(...next.items)
    else if (['string', 'number'].includes(tokens[next]?.kind ?? '')) texts.push(tokens[next]?.text ?? '')
  }
  return texts
}

/** How deep a source's parentheses are followed for what it may print. */
const MAX_DEPTH = 32

/**
 * Each text `cel` may print of its own: one for each answer its
 * conditionals may give, what `+` joins there together, a number as it is
 * written, and nothing for what is read. What a list, a map, a call or an
 * operator but `+` makes of a literal is not followed: it may print any one
 * of the literals it holds, or nothing. Undefined where the texts are more
 * than `most`, or stand deeper than is followed.
 */
export function celTexts(cel: string, most: number): readonly string[] | undefined {
  const { tokens, root } = groupsOf(cel)
  /** What `item`, at `index` of `part`, may print. */
  const saidBy = (part: Part, index: number, depth: number): Iterable<string> | undefined => {
    const item = part[index] as number | Group
    if (typeof item === 'number') {
      const { kind, text } = tokens[item] as Token
      return kind === 'string' || kind === 'number' ? [text, ...(alone(tokens, part, index) ? [] : [''])] : ['']
    }
    return isParens(tokens, item) && alone(tokens, part, index) ? textsOf(item, depth + 1) : literalsIn(tokens, [item])
  }
  const textsOf = (group: Group, depth: number): ReadonlySet<string> | undefined => {
    if (depth > MAX_DEPTH) return undefined
    const texts = new Set<string>()
    for (const part of answersOf(tokens, group)) {
      const followed = joined(tokens, part)
      let said: readonly string[] = followed ? [''] : [...new Set(literalsIn(tokens, part))]
      for (const index of followed ? part.keys() : []) {
        const next = saidBy(part, index, depth)
        if (next === undefined) return undefined
        const after = [...new Set(next)]
        if (said.length * after.length > most) return undefined
        said = said.flatMap((before) => after.map((text) => before + text))
      }
      for (const text of said) texts.add(text)
      if (texts.size > most) return undefined
    }
    return texts
  }
  const texts = textsOf(root, 0)
  return texts === undefined ? undefined : [...texts]
}

/**
 * What `cel` does with its words, and the words: its frame, the source with
 * each string literal that may print emptied, and no comment and no white
 * space outside one but between two names, and those strings, their escapes
 * decoded, in its order. Two sources of one frame choose and join alike and
 * differ in their words alone. A string that prints nothing, a word a
 * condition compares among them, stands in the frame as it is, so that a
 * source that compares another word is another frame (`printedStrings`).
 */
export function celFrame(cel: string): { readonly frame: string; readonly words: readonly string[] } {
  const { tokens, root } = groupsOf(cel)
  const printed = printedStrings(tokens, root)
  let frame = ''
  const words: string[] = []
  for (const [index, { kind, text }] of tokens.entries()) {
    if (kind === 'string' && printed.has(index)) words.push(text)
    const apart = kind === 'name' && tokens[index - 1]?.kind === 'name' ? ' ' : ''
    frame += apart + (kind !== 'string' ? text : printed.has(index) ? '""' : JSON.stringify(text))
  }
  return { frame, words }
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
