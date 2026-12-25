/**
 * Whether an invoice is a correction, and what it corrects: the type
 * (BT-3) and the reference to the invoice before (BG-3) stand together or
 * not at all (0130).
 *
 * - **A correction names the invoice it corrects.** § 31 Abs. 5 UStDV lets
 *   an invoice be corrected by a document that refers to it "spezifisch und
 *   eindeutig", and the BMF's letter of 15 October 2026 (Rn. 20) has it be
 *   an e-invoice of the type for a correction, where the invoice had to be
 *   one. KoSIT's BR-DE-26 warns of a 384 without the reference.
 * - **An ordinary invoice names none.** EN 16931 lets a final invoice refer
 *   to those before it by the same group, of which the schema XRechnung is
 *   held to takes one alone: a final invoice after two payments on account
 *   could name one of them, and says of each in its note instead (BT-22).
 */
import type { InvoiceTypeCode } from './e-invoice.js'

/** Whether an invoice of each type corrects another, which it then names. A table over every type, so a type added without an answer does not compile. */
export const CORRECTS_ANOTHER: { readonly [T in InvoiceTypeCode]: boolean } = { '380': false, '384': true }

/** The rule an invoice of `type` breaks by naming an invoice it corrects, or by naming none, as `named` says; undefined where the two agree. */
export function correctionBreak(type: InvoiceTypeCode, named: boolean): string | undefined {
  if (CORRECTS_ANOTHER[type] === named) return undefined
  return named
    ? `an invoice of type ${type} corrects no other: one that names the invoice it corrects (BG-3) is a corrected invoice (384)`
    : `a corrected invoice (${type}) names the invoice it corrects (BG-3), so that it refers to that one and no other (§ 31 Abs. 5 UStDV)`
}
