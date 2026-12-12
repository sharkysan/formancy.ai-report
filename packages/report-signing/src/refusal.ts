/**
 * Why an envelope was not written (0072). A refused envelope is no text at
 * all, never a part of one. Each message names a role and a limit, and
 * never a name, an address, an id or any other text the host gave, so that
 * a refusal can be logged where the people it is about may not be.
 */

/** Every reason an envelope is refused, each a stable code a host may branch on. */
export const SIGNING_REFUSAL_CODES = [
  /** The render reports no place: a preview, or a report that holds none. */
  'no-place',
  /** The PDF's SHA-256 is not the digest the render names: the places were read from other bytes. */
  'other-pdf',
  /** A place the API cannot be told of: no page from 1, a corner off the page's top or left, a mark, a role or an id the format does not write. */
  'invalid-place',
  /** A role a place names that no signer is given for, or a signer given for no role. */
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
