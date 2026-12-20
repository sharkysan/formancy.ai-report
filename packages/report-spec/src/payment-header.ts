/**
 * What a plain QR code may not hold: a payment's payload, known by its
 * header, the first element each payment code's readers read
 * ([0099](../../../docs/decisions/0099-a-plain-qr-code-refuses-a-payments-payload-by-the-header-each-payment-codes-readers-read.md)).
 *
 * An EPC QR code's payload opens with its service tag, `BCD` (EPC069-12
 * 2.2, `epcPayload`), and a QR-bill's Swiss QR Code with its QR type,
 * `SPC` (SIX's Swiss Implementation Guidelines for the QR-bill, 4.2.2).
 * Each standard separates its elements by a line feed, or by a carriage
 * return and a line feed (EPC069-12 2.2; IG 4.1.4), so a reader reads the
 * first element up to either and knows the code by it; SIX asks a reader
 * to check that it holds the one valid value (IG 7.1). A QR code that
 * opens so is paid from by a banking app, and is held to none of the rules
 * the EPC QR code and the QR-bill are: an account's check digits, a
 * reference, SIX's characters, the e-invoice's account. So the validator
 * refuses written runs that open so, the runtime a text the data resolves
 * to, and `qrSymbol` a block an engine is handed, each by this test.
 *
 * The tag exactly, at the very start, ended as a standard ends it: not
 * after white space or a line, not in lower case, not ended by a carriage
 * return alone or a space. What follows it -- a version, a character set,
 * an identification -- is not read, so a later version of either code is
 * refused as this one is. Other schemes pay from other tags or none
 * (0095), and are not refused here.
 */

/** The first element of each payment code a report writes and holds to its rules: the EPC's service tag and SIX's QR type. */
export const PAYMENT_HEADERS = ['BCD', 'SPC'] as const
export type PaymentHeader = (typeof PAYMENT_HEADERS)[number]

/** A header at the start of a text, ended by a line feed or by a carriage return and a line feed. */
const OPENING = new RegExp(`^(${PAYMENT_HEADERS.join('|')})\\r?\\n`)

/** What a refusal says of a text that opens with each header: the code a reader would take it for, and the rules it escapes. */
const SAID: { readonly [H in PaymentHeader]: string } = {
  BCD: "begins with BCD and a line break, as an EPC QR code's payload does, and a banking app would pay a credit transfer from it held to none of the EPC's rules; an EPC QR code is the component that prints one held to them",
  SPC: "begins with SPC and a line break, as a QR-bill's Swiss QR Code does, and a banking app would pay a bill from it held to none of SIX's rules; a report's QR-bill is what prints one held to them",
}

/** The payment's header `text` opens with, its first element ended by a line feed or a carriage return and a line feed; undefined for any other text. */
export function paymentHeader(text: string): PaymentHeader | undefined {
  return OPENING.exec(text)?.[1] as PaymentHeader | undefined
}

/** Why a code that opens with `header` is refused, as the rest of a sentence about what holds it: "its content begins with BCD and a line break, ...". It quotes the tag alone. */
export function paymentHeaderSaid(header: PaymentHeader): string {
  return SAID[header]
}
