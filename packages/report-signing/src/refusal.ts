/**
 * Why an envelope was not written (0072), or the payload of its creation
 * (0091). A refused envelope is no text at all, never a part of one. Each
 * message names a role and a limit, and never a name, an address, an id or
 * any other text the host gave, so that a refusal can be logged where the
 * people it is about may not be.
 */

/** Every reason an envelope is refused, each a stable code a host may branch on: 0072's first, in their order, and 0091's after them. */
export const SIGNING_REFUSAL_CODES = [
  /** The render reports no place: a preview, or a report that holds none. */
  'no-place',
  /** The PDF's SHA-256 is not the digest the render names: the PDF was swapped or changed after the render, its digest kept. */
  'other-pdf',
  /** A render that is no render: no object, a PDF that is no bytes, places that are no list, or a digest that is no text. */
  'invalid-render',
  /** A place the API cannot be told of: no object, no page from 1, a page of no size, a box off its page or of no number, a mark the writer has no tab or field for, a role or an id the format does not write. */
  'invalid-place',
  /** A role a place names that no signer is given for, a signer given for no role, or no signers at all. */
  'unmatched-role',
  /** A text that is empty, past its bound in UTF-16 code units, or not well-formed Unicode. */
  'invalid-text',
  /** An email that is not one `@` between two parts that are not empty. */
  'invalid-email',
  /** A routing order that is not a whole number from 1 to 100 written without a leading zero. */
  'invalid-routing-order',
  /** A status that is neither `created` nor `sent`. */
  'invalid-status',
  /** More signers than an envelope holds recipients. */
  'too-many-signers',
  /** A body past the largest request the service takes. */
  'too-large',
  /** An envelope's signing order that is neither `PARALLEL` nor `SEQUENTIAL`, or a recipient's that is not a whole number from 0 to 100. */
  'invalid-signing-order',
  /** A distribution that is neither `EMAIL` nor `NONE`. */
  'invalid-distribution',
  /** A document that is no resolved document: no object, no body, page header or footer, no title, or a value that is no plain data. */
  'invalid-document',
  /** A document that prints two opening braces together, or a text one of whose lines ends with one, white space aside: what a service that scans the PDF for placeholders would read as one. */
  'placeholder',
  /** A PDF that does not hold the binding of the places the render reports: the places were not read from those bytes. */
  'unbound-places',
  /** A PDF that does not hold the binding of the document the payload writer was given: the document is not the one those bytes were drawn of. */
  'unbound-document',
  /** The places' SHA-256 is not the places digest the render names: a place was moved after the render, its digest kept. */
  'other-places',
] as const
export type SigningRefusalCode = (typeof SIGNING_REFUSAL_CODES)[number]

/** An envelope not written, and why: `code` for a program, `message` for a person. */
export class SigningRefusal extends Error {
  override readonly name = 'SigningRefusal'
  readonly code: SigningRefusalCode

  constructor(code: SigningRefusalCode, message: string) {
    super(message)
    this.code = code
  }
}
