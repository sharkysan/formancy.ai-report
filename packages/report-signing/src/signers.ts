/**
 * The people a host gives for the roles a render's places name, held the
 * same way by every writer of this package (0072, 0091): a person for each
 * role a place names and for no other, keyed by the role, and an email of
 * one `@` between two parts that are not empty, a rule chosen here rather
 * than a service's own pattern. A key no place names is the host's,
 * whatever its shape -- a person's name, a customer's number -- and is
 * never quoted.
 */
import { SigningRefusal } from './refusal.js'
import { heldText } from './texts.js'

/** Refused where the host gives no signers at all. */
export function signersGiven(signers: unknown): asserts signers is Readonly<Record<string, unknown>> {
  if (typeof signers !== 'object' || signers === null)
    throw new SigningRefusal('unmatched-role', 'no signers are given, and a signer is given for each role a place names')
}

/** What the host gives for `role`, each of its fields yet to be held: refused where it gives nothing. */
export function signerFor(role: string, signers: Readonly<Record<string, unknown>>): Readonly<Record<string, unknown>> {
  const given: unknown = Object.hasOwn(signers, role) ? signers[role] : undefined
  if (typeof given !== 'object' || given === null)
    throw new SigningRefusal('unmatched-role', `the role ${role} signs at a place of the render, and no signer is given for it`)
  return given as Readonly<Record<string, unknown>>
}

/** Refused where the host gives a signer for a role none of `roles` is, without quoting its key. */
export function noStraySigner(signers: Readonly<Record<string, unknown>>, roles: ReadonlySet<string>): void {
  if (Object.keys(signers).some((role) => !roles.has(role)))
    throw new SigningRefusal(
      'unmatched-role',
      'a signer is given for a role no place of the render names: a signer is given for each role a place names, and for no other',
    )
}

/** `value` as an email `of` a signer: a text of at most `bound` UTF-16 code units, one `@` between two parts that are not empty. */
export function emailOf(value: unknown, of: string, bound: number): string {
  const address = heldText(value, `the email ${of}`, bound)
  const parts = address.split('@')
  if (parts.length !== 2 || parts.some((part) => part === ''))
    throw new SigningRefusal('invalid-email', `the email ${of} is not one @ between two parts that are not empty`)
  return address
}
