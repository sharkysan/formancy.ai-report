/**
 * The texts a payment code holds, read one way for every code -- a
 * QR-bill's, an EPC QR code's, and an e-invoice's, the XML a payment is
 * made from: runs, one at least, read as a paragraph's in the report's
 * scope, but for a baseline, which has no place in a code (0061), and
 * encoded in the code; and, when every run is literal, the text they make
 * held to the code's own rule where it is written.
 *
 * A text of literal runs prints the same in every render, so its code's
 * rule is applied to it here; any other is checked by the runtime with the
 * same rule, once the data has resolved it. Of that other, what its
 * literal runs write alone is known, and a value only adds to it: where
 * a code's rule says what such a text holds at least, it is held to that
 * here, so that a text no data could make printable is refused where it
 * is written and not by every render after.
 */
import { readArray } from './check.js'
import type { ReportErrorCode } from './errors.js'
import { MAX_INLINES } from './limits.js'
import type { PaymentCheck } from './payment-reference.js'
import { at } from './pointer.js'
import type { Ctx } from './validate-context.js'
import { readInlines } from './validate-inline.js'
import type { InlineScope } from './validate-inline.js'
import type { Inline } from './values.js'

/** Where a payment code's runs are read: in the report's scope, encoded in the code it names. */
export type PaymentScope = InlineScope & { readonly reads: 'report'; readonly encoded: 'a QR-bill' | 'an EPC QR code' | 'an e-invoice' }

/** The text runs make when every one is literal; undefined when any is read from data, or there are none, which is refused as too few. */
export function literal(runs: readonly Inline[]): string | undefined {
  if (runs.length === 0) return undefined
  let text = ''
  for (const run of runs) {
    if (run.kind !== 'text') return undefined
    text += run.text
  }
  return text
}

/** The text `runs` print at least: their literal runs alone, every run that reads a value printing nothing, as a value read from data only adds to them. */
export function literalAlone(runs: readonly Inline[]): string {
  return runs.flatMap((run) => (run.kind === 'text' ? [run.text] : [])).join('')
}

/**
 * A string where a code expects runs, a run or an address, refused as the
 * wrong type without the quote the shared readers give a string they find:
 * written out, it is an IBAN, a name or a street, which may be a person's.
 */
export function unquoted(c: Ctx, path: string, expected: string, scope: PaymentScope): undefined {
  c.f.report(path, 'wrong-type', `expected ${expected}, found a string, which is not quoted: what ${scope.encoded} holds may be a person's`)
  return undefined
}

/** The runs at `path`, one at least, read as a paragraph's are; a string in their place, or in a run's, refused unquoted. */
function readRuns(c: Ctx, value: unknown, path: string, scope: PaymentScope): readonly Inline[] | undefined {
  const items = typeof value === 'string' ? unquoted(c, path, 'an array', scope) : readArray(c.f, value, path, MAX_INLINES)
  const strings = items?.flatMap((item, index) => (typeof item === 'string' ? [index] : [])) ?? []
  for (const index of strings) unquoted(c, at(path, index), 'an object', scope)
  return items === undefined || strings.length > 0 ? undefined : readInlines(c, items, path, scope, 1)
}

/** A text of a code: its runs, and what its rules made of them. */
export interface PaymentText<T> {
  readonly runs: readonly Inline[] | undefined
  /** What `check` made of the runs, when every one is literal and it accepted them. */
  readonly checked: T | undefined
  /**
   * What the code holds of the text at least: `checked` when every run is
   * literal; when a run reads data, what `atLeast` made of the literal
   * runs alone, if it was given and accepted them; undefined otherwise.
   */
  readonly least: T | undefined
}

/**
 * The runs at `path`, one at least, and the rule `check` applied to them
 * when they are literal, or `atLeast` to their literal runs alone
 * (`literalAlone`) when one reads data, refused as `code`, `what`
 * breaking it. Absent, nothing is said: whether it may be is the shape's
 * question.
 */
export function readPaymentText<T>(
  c: Ctx,
  value: unknown,
  path: string,
  scope: PaymentScope,
  code: ReportErrorCode,
  what: string,
  check: (text: string) => PaymentCheck<T>,
  atLeast?: (literal: string) => PaymentCheck<T>,
): PaymentText<T> {
  const runs = readRuns(c, value, path, scope)
  if (runs === undefined) return { runs, checked: undefined, least: undefined }
  const text = literal(runs)
  const outcome = text === undefined ? atLeast?.(literalAlone(runs)) : check(text)
  if (outcome?.ok !== true) {
    if (outcome !== undefined) c.f.report(path, code, `${what} ${outcome.rule}`)
    return { runs, checked: undefined, least: undefined }
  }
  return { runs, checked: text === undefined ? undefined : outcome.value, least: outcome.value }
}
