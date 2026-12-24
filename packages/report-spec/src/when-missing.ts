/**
 * What a text prints when a value it reads is missing (0113).
 *
 * A field that may be null, or holds nothing but white space, prints as
 * nothing (0007), and a sentence around it prints with a gap: "valid until
 * ." A text says what happens then, and the runtime does it, at print and
 * in the data's own render. A text that says nothing prints the gap, as
 * every report written before the property did.
 */
import type { Inline } from './values.js'

/**
 * The answers, in the order an editor offers them. `refuse` is no print at
 * all: a final render is refused, naming the text, until the value is
 * there. `omit` leaves the whole text out, as a condition that does not
 * hold would. `replace` prints another text in its place. `blank` prints
 * the text with nothing where the value would stand, which is what a form's
 * line -- "Remarks:" -- means.
 */
export const MISSING_KINDS = ['refuse', 'omit', 'replace', 'blank'] as const
export type MissingKind = (typeof MISSING_KINDS)[number]

export type WhenMissing =
  | { readonly kind: 'refuse' }
  | { readonly kind: 'omit' }
  | { readonly kind: 'replace'; /** Printed instead, its runs held to what the text's own are. */ readonly content: readonly Inline[] }
  | { readonly kind: 'blank' }
