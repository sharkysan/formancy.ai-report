import { accountText, celFrame, celLiteralText, celPrinting, celTexts, escapedPoints, holdsAccount, refusedCharacter } from '@formancy/report-spec'
import type { CharacterRefusal } from '@formancy/report-spec'
import type { WrittenEntry } from './reader.js'

/**
 * What a model's text must be before it is held to the format and the
 * compiler (0085): in characters a report prints, by report-spec's
 * `refusedCharacter`, the rule the renderers print by, and for an
 * expression in what its string literals decode to; and, for a word, with
 * the white space its source has at either end, which is what parts it
 * from the words beside it in a line. The format refuses neither: a
 * character the renderers refuse is refused at the first render in that
 * language, and a space lost runs two words together without a sound.
 */

/** What kept a text from being held: a character a report does not print, or the spaces at its ends. */
export interface TextRefusal {
  readonly reason: 'character' | 'spaces'
  readonly message: string
}

/** That a text may put an account on the page: it holds one, or may, or writes digits its source does not. */
export interface AccountRefusal {
  readonly reason: 'account' | 'digits'
  readonly message: string
}

/** `point` as Unicode writes it. */
const codeOf = (point: number): string => `U+${point.toString(16).toUpperCase().padStart(4, '0')}`

/** Why a character does not print, in report-spec's terms. */
const WHY: { readonly [R in CharacterRefusal]: string } = {
  'bidi-control': 'a bidirectional control, which a report never prints: nothing here reorders a line',
  script: 'of a script a report does not print: a report prints Latin, Greek and Cyrillic, with the punctuation and the symbols written with them',
}

/** The first character of `text` a report does not print, and why, or undefined. */
function unprinted(text: string): { readonly point: number; readonly why: CharacterRefusal } | undefined {
  for (const character of text) {
    const point = character.codePointAt(0) as number
    const why = refusedCharacter(point)
    if (why !== undefined) return { point, why }
  }
  return undefined
}

/**
 * The first character an expression's escapes write that a report does not
 * print, or undefined. CEL decodes a string literal's escapes, so a source
 * of plain ASCII can print a control the renderers refuse; a raw string,
 * which decodes nothing, is read here as though it did, and refused where
 * it would not print one, the safe side.
 */
function unprintedEscape(cel: string): { readonly point: number; readonly why: CharacterRefusal } | undefined {
  for (const point of escapedPoints(cel)) {
    const why = point > 0x10ffff ? undefined : refusedCharacter(point)
    if (why !== undefined) return { point, why }
  }
  return undefined
}

/**
 * The white space `text` begins and ends with: what `trimStart` and
 * `trimEnd` take away, the white space and line terminators `\s` names,
 * found in one pass. A pattern anchored at the end, `\s*$`, is tried again
 * at every space of a run that something else ends, which a model's text
 * of many spaces would make quadratic.
 */
function edges(text: string): readonly [string, string] {
  return [text.slice(0, text.length - text.trimStart().length), text.slice(text.trimEnd().length)]
}

/**
 * Why `text` -- a word, or where `expression` is set an expression's
 * source -- holds a character a report does not print, as written or by
 * an escape, or undefined where it holds none: the rule a translation's
 * entries are held by, and a change's every word (0095).
 */
export function characterRefusal(text: string, expression: boolean): TextRefusal | undefined {
  const held = unprinted(text)
  if (held !== undefined) return { reason: 'character', message: `it holds ${codeOf(held.point)}, ${WHY[held.why]}` }
  const escaped = expression ? unprintedEscape(text) : undefined
  return escaped === undefined ? undefined : { reason: 'character', message: `it writes ${codeOf(escaped.point)} by an escape, ${WHY[escaped.why]}` }
}

/** How many of an expression's texts are read one by one for an account; past them its literals are read joined alone, and its digits are its source's all the same. */
const MAX_BRANCHES = 81

/** Said of a text whose digits are not its source's. */
const OTHER_DIGITS: AccountRefusal = { reason: 'digits', message: 'it writes other digits than its source, and a translation changes no number' }

/** The digits `text` writes, as an account is read (`accountText`), in the order it holds them. */
const digitsOf = (text: string): string => accountText(text).replace(/[^0-9]/g, '')

/**
 * Why `entry`'s text may put an account on the page, or undefined where it
 * cannot. No account is ever asked for, so one written would send whoever
 * pays in that language elsewhere (0131):
 *
 * - it holds one, by report-spec's detector, an expression in what its
 *   literals write together or in what one of its answers prints;
 * - it is an expression that computes what it prints, which its source,
 *   asked of a model, did not (`wordsForPerson`), or it or its source
 *   chooses among parts and it is framed otherwise (`celFrame`): a number
 *   written another way, or multiplied, prints digits no literal holds, so
 *   that a translation of a choice changes the words it prints and nothing
 *   else, a word it compares not among them;
 * - it writes other digits than its source. An account cannot be written
 *   without digits, and the parts of one text print together in ways no
 *   reading of each follows, a choice between them among it: held to its
 *   source's digits, no entry can bring a part of one. A translation
 *   changes words, and a number stays the number it was.
 */
export function accountRefusal({ kind, text, source }: WrittenEntry): AccountRefusal | undefined {
  const written = (of: string): string => (kind === 'word' ? of : celLiteralText(of))
  const texts = kind === 'word' ? [] : (celTexts(text, MAX_BRANCHES) ?? [])
  if ([written(text), ...texts].some(holdsAccount)) return { reason: 'account', message: 'it holds an account, which no translation writes' }
  if (kind === 'expression' && celPrinting(text) === 'computed')
    return { reason: 'account', message: 'it computes what it prints, which its source does not, so that nothing can tell it writes no account' }
  // Asked of its source too: a choice answered by its parts joined prints every one of them.
  if (kind === 'expression' && (celPrinting(text) !== 'joined' || celPrinting(source) !== 'joined')) {
    const [own, asked] = [celFrame(text), celFrame(source)]
    if (own.frame !== asked.frame)
      return { reason: 'account', message: 'it chooses what it prints, or by what, otherwise than its source, so that nothing can tell it writes no account' }
    // One frame, so as many words: each beside the one it stands for.
    if (own.words.some((word, index) => digitsOf(word) !== digitsOf(asked.words[index] ?? ''))) return OTHER_DIGITS
  }
  if (digitsOf(written(text)) !== digitsOf(written(source))) return OTHER_DIGITS
  return undefined
}

/** Why `entry`'s text is no row, before the format and the compiler read it, or undefined where nothing here keeps it from being one. */
export function textRefusal(entry: WrittenEntry): TextRefusal | undefined {
  const refused = characterRefusal(entry.text, entry.kind === 'expression')
  if (refused !== undefined || entry.kind === 'expression') return refused
  const [begins, ends] = edges(entry.text)
  const [sourceBegins, sourceEnds] = edges(entry.source)
  if (begins === sourceBegins && ends === sourceEnds) return undefined
  const said = (start: string, end: string): string => `begins with ${JSON.stringify(start)} and ends with ${JSON.stringify(end)}`
  return {
    reason: 'spaces',
    message: `it ${said(begins, ends)}, where its source ${said(sourceBegins, sourceEnds)}: a word's spaces at either end part it from the words beside it`,
  }
}
