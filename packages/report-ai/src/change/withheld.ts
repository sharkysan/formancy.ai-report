import { CONDITION_MEMBERS, printedText } from '@formancy/report-core'
import { celLiteralText, celPrinting, holdsAccountWithin, ibanLength, MAX_ACCOUNT_READINGS } from '@formancy/report-spec'
import type { CelPrinting } from '@formancy/report-spec'

/**
 * Every account the words a model is shown hold, withheld behind a marker
 * ([0095](../../../../docs/decisions/0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md)):
 * an invoice's letterhead prints the account it is paid into, and a
 * request for a change of its layout needs none of it.
 *
 * Found by report-spec's detector, which reads a text as a person copying
 * an account would -- through spaces, look-alikes and the characters a
 * reader does not see -- so that what it finds has no place in the text
 * as written that a token could be cut at: **a string in which it finds
 * one is withheld whole**, replaced by `ACCOUNT_MARKER`. Each string is
 * read as it is; a list of runs as its literal runs and its expression
 * runs' literals joined, as they print together, every string that
 * reading joined withheld where it finds one; and an expression by its
 * literals, as `celLiteralText` decodes them, as well as by its source.
 *
 * **What prints otherwise than its literals read is withheld unread**, by
 * report-core's own rule, `printedText`, which its reach rule reads a
 * component by, so that what a request shows and what a step may change
 * cannot part: a list of runs, or an expression but a condition
 * (`CONDITION_MEMBERS`), that prints an expression that computes -- a
 * call but `string()`, a string with a prefix -- or one that chooses
 * among its literals, a conditional or an operator, where its literals
 * read hold a digit. Such an expression may print an account its
 * literals part, as a conditional between a literal that begins one and
 * another does where `+` gives it its last digit, or one no escape of
 * them writes, as a bytes literal does. A chosen expression whose
 * literals hold no digit, and a condition, which prints nothing, are
 * read as their literals.
 *
 * What the detector does not find of a string alone is still withheld
 * where the request's strings that may be pieces of an account, joined,
 * hold it, or where a string holds a country prefix and a digit run: an
 * IBAN split between two components, and an account that is no IBAN,
 * which the detector's "Not found" leaves. Ids, kinds and words with
 * fewer than four digits are left out of that join, so that a name
 * between two pieces does not hide the account they print together.
 *
 * **Bounded, failing closed.** The detector reads a run by its table of
 * remainders where a character of it may be read two ways, which costs a
 * text written for it seconds at a report's size bound. Each string is
 * read within `MAX_ACCOUNT_READINGS` such runs, as report-core asks, and
 * past it withheld unread, the rest read on; and every string of a
 * request together within `MAX_REQUEST_READINGS`, past which the request
 * is refused, since what is left could be withheld only unread, every
 * word of it.
 */

/** What stands in a string the model is shown in place of one that holds an account. */
export const ACCOUNT_MARKER = '[account withheld]'

/**
 * Runs read by the detector's table, `holdsAccountWithin`'s readings, a
 * request may spend on every string it shows, past which it is refused
 * before anything is asked: twice what one string may spend, so that a
 * string withheld unread past its own bound leaves the rest of a request
 * read. Measured (16 December 2026, Intel i9-10900K, Windows 11, Node
 * 24.21.0): a reading by the table takes about 6 microseconds, so a
 * request at the bound takes about a third of a second to read, and the
 * corpus's costliest report spends a small fraction of it, which
 * `withheld.test.ts` holds.
 */
export const MAX_REQUEST_READINGS = 2 * MAX_ACCOUNT_READINGS

/** What the strings of one request are read with: what is left of its budget, whether a string was left unread for want of it, and each string's verdict, read once. */
interface Reader {
  left: number
  over: boolean
  readonly held: Map<string, boolean>
}

/**
 * Whether `text` holds an account, read within `MAX_ACCOUNT_READINGS`, or
 * what `reader` has left where that is less: yes, unread, past either;
 * and past what is left, the request over its bound.
 */
/** Letters and digits of `text`, in capitals, as the detector folds a text before it looks. */
function folded(text: string): string {
  return text.toUpperCase().replace(/[^A-Z0-9]/g, '')
}

/**
 * Whether `text` looks like an account the detector would miss: a country
 * prefix the IBAN registry names, then a run of digits, even where the
 * length or the check digits are not an IBAN's.
 */
function looksLikeAccount(text: string): boolean {
  const run = folded(text)
  for (let at = 0; at + 8 <= run.length; at++) {
    const first = run.charCodeAt(at)
    const second = run.charCodeAt(at + 1)
    if (first < 65 || first > 90 || second < 65 || second > 90) continue
    if (ibanLength(run.slice(at, at + 2)) === undefined) continue
    let digits = 0
    for (let index = at + 2; index < run.length; index++) {
      const code = run.charCodeAt(index)
      if (code < 48 || code > 57) break
      digits++
      if (digits >= 6) return true
    }
  }
  return false
}

function holds(reader: Reader, text: string): boolean {
  let held = reader.held.get(text)
  if (held === undefined) {
    const budget = Math.max(0, Math.min(MAX_ACCOUNT_READINGS, reader.left))
    if (reader.over) held = true
    else {
      const read = holdsAccountWithin(text, budget)
      reader.left -= read.readings
      reader.over = read.readings > budget && budget < MAX_ACCOUNT_READINGS
      held = read.holds || looksLikeAccount(text)
    }
    reader.held.set(text, held)
  }
  return held
}

/**
 * Whether `text` may stand in the join that finds an account split
 * across strings: a piece, a country code alone, or a string of four
 * digits or more. An id, a kind and a short word are left out.
 */
function mayJoin(text: string): boolean {
  if (pieceOfAccount(text)) return true
  const run = folded(text)
  if (run.length === 2 && ibanLength(run) !== undefined) return true
  let digits = 0
  for (let at = 0; at < run.length; at++) {
    const code = run.charCodeAt(at)
    if (code >= 48 && code <= 57) {
      digits++
      if (digits >= 4) return true
    }
  }
  return false
}

/** Every string of `value` that may be a piece of an account, in the order a walk meets them. */
function stringsOf(value: unknown, into: string[] = []): string[] {
  if (typeof value === 'string') {
    if (mayJoin(value)) into.push(value)
  } else if (Array.isArray(value)) for (const item of value) stringsOf(item, into)
  else if (isRecord(value)) for (const item of Object.values(value)) stringsOf(item, into)
  return into
}

/**
 * Whether `text` may be a piece of an account split across strings: a
 * country prefix with a digit run, or a string that is digits alone of
 * eight or more, the tail of an IBAN. A VAT number or a line that mixes
 * letters and digits is left, so a starter's letterhead still reaches the
 * model.
 */
function pieceOfAccount(text: string): boolean {
  return looksLikeAccount(text) || /^\d{8,}$/.test(folded(text))
}

/** `value` with every string that may be a piece of an account withheld, where the join of its strings holds one. */
function withheldJoined(value: unknown, reader: Reader): unknown {
  const joined = stringsOf(value).join('')
  if (joined === '' || !holds(reader, joined)) return value
  const mark = (item: unknown): unknown => {
    if (typeof item === 'string') return pieceOfAccount(item) ? ACCOUNT_MARKER : item
    if (Array.isArray(item)) return item.map(mark)
    if (!isRecord(item)) return item
    return Object.fromEntries(Object.entries(item).map(([member, nested]) => [member, mark(nested)]))
  }
  return mark(value)
}

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> => typeof value === 'object' && value !== null && !Array.isArray(value)

/** What a run of a list of runs prints of its own: a literal run's text, an expression run's literals, nothing for any other. */
function ownText(run: unknown): string {
  if (!isRecord(run)) return ''
  if (run.kind === 'text' && typeof run.text === 'string') return run.text
  const expression = run.kind === 'expression' ? run.expression : undefined
  return isRecord(expression) && typeof expression.cel === 'string' ? celLiteralText(expression.cel) : ''
}

/** How an expression run of a list of runs prints, as report-spec's `celPrinting` reads it; none for any other run. */
function runPrinting(run: unknown): readonly CelPrinting[] {
  const expression = isRecord(run) && run.kind === 'expression' ? run.expression : undefined
  return isRecord(expression) && typeof expression.cel === 'string' ? [celPrinting(expression.cel)] : []
}

/** Whether `text`, read as it prints by report-core's `printedText`, holds an account: unread, undefined, it does. */
function printedHolds(reader: Reader, text: string | undefined): boolean {
  return text === undefined || holds(reader, text)
}

/** `run` with the string it prints of its own withheld. */
function runWithheld(run: unknown): unknown {
  if (!isRecord(run)) return run
  if (run.kind === 'text' && typeof run.text === 'string') return { ...run, text: ACCOUNT_MARKER }
  const expression = run.kind === 'expression' ? run.expression : undefined
  return isRecord(expression) && typeof expression.cel === 'string' ? { ...run, expression: { ...expression, cel: ACCOUNT_MARKER } } : run
}

/** `value`, the member `name` of what holds it, copied, each string, list of runs and expression that holds an account withheld. */
function withheldIn(value: unknown, reader: Reader, name = ''): unknown {
  if (typeof value === 'string') return holds(reader, value) ? ACCOUNT_MARKER : value
  if (Array.isArray(value)) {
    const each = value.map((item: unknown) => withheldIn(item, reader))
    return printedHolds(reader, printedText(value.map(ownText).join(''), value.flatMap(runPrinting))) ? each.map(runWithheld) : each
  }
  if (!isRecord(value)) return value
  const copy = Object.fromEntries(Object.entries(value).map(([member, item]) => [member, withheldIn(item, reader, member)]))
  if (typeof value.cel !== 'string') return copy
  const literals = celLiteralText(value.cel)
  const read = CONDITION_MEMBERS.has(name) ? literals : printedText(literals, [celPrinting(value.cel)])
  return printedHolds(reader, read) ? { ...copy, cel: ACCOUNT_MARKER } : copy
}

/** How withholding a request's accounts ended: the value with each withheld, or a request that could not be read within its budget; either way, the runs the table read. */
export type Withholding<T> = { readonly ok: true; readonly value: T; readonly readings: number } | { readonly ok: false; readonly readings: number }

/**
 * `value` with every string the detector finds an account in withheld
 * behind `ACCOUNT_MARKER`, every list of runs and expression read as it
 * prints, within `MAX_REQUEST_READINGS`; or, past it, nothing; and how
 * many runs the table read.
 */
export function withheld<T>(value: T): Withholding<T> {
  const reader: Reader = { left: MAX_REQUEST_READINGS, over: false, held: new Map() }
  // Join first, on the strings as written: withholding a piece alone would
  // take the country prefix out of the join and leave the tail shown.
  const copy = withheldIn(withheldJoined(value, reader), reader) as T
  const readings = MAX_REQUEST_READINGS - reader.left
  return reader.over ? { ok: false, readings } : { ok: true, value: copy, readings }
}
