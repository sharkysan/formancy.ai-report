/**
 * What a plain QR code may not hold: an EPC QR code's payload or a
 * QR-bill's Swiss QR Code, known by its first element as the standards
 * write it and as common line readers take it
 * ([0099](../../../docs/decisions/0099-a-plain-qr-code-refuses-content-that-opens-as-a-payment-codes-payload-as-the-standards-write-it-and-common-line-readers-take-it.md)).
 *
 * An EPC QR code's payload opens with its service tag, `BCD` (EPC069-12
 * 3.1, 2.2, `epcPayload`), and a QR-bill's Swiss QR Code with its QR type,
 * `SPC` (SIX's Swiss Implementation Guidelines for the QR-bill 2.4, 4.2.2).
 * Each standard separates its elements by a line feed, or by a carriage
 * return and a line feed (EPC069-12 2.2; IG 4.1.4), and SIX asks a reader
 * to check that the first holds the one valid value (IG 7.1). A QR code
 * that opens so may be paid from by a banking app, and is held to none of
 * the rules the EPC QR code and the QR-bill are: an account's check
 * digits, a reference, SIX's characters, the e-invoice's account. So the
 * validator refuses written runs that open so, the runtime a text the data
 * resolves to, and `qrSymbol` a block an engine is handed, each by this
 * test.
 *
 * Read as a lenient reader might, failing closed: after white space,
 * characters that print as nothing (a byte-order mark, which `TextDecoder`
 * drops, among them) and lines of nothing, in any case, Unicode's case
 * folding among it (`ſpc` is `SPC`), and ended by any line end Java's
 * `readLine`, Kotlin's `lines()`, Swift's `isNewline` or Python's
 * `splitlines` ends a line at, a carriage return alone among them, with
 * white space before it. So a text whose first line is the word `BCD` or
 * `SPC` alone is refused whatever follows it, a payload or not: a note
 * that opens with "SPC" for statistical process control, or a site's
 * code, is written on one line with what follows it, or after something
 * that prints. No banking app was tried, so which of these one
 * pays from is not known; neither standard writes any but its own. What
 * follows the tag -- a version, a character set, an identification -- is
 * not read, so a later version of either code is refused as this one is,
 * and a tag that is no element of its own -- `BCD-2026-0042`,
 * `SPC 0200`, the tag with no line end after it -- is taken. Other schemes
 * pay from other tags or none (0095), and are not refused here.
 */

/** The first element of each payment code a report writes and holds to its rules: the EPC's service tag and SIX's QR type. */
export const PAYMENT_HEADERS = ['BCD', 'SPC'] as const
export type PaymentHeader = (typeof PAYMENT_HEADERS)[number]

/** White space, and what a reader shows as nothing: a byte-order mark, a zero-width space, a soft hyphen. */
const BLANK = String.raw`[\p{White_Space}\p{Default_Ignorable_Code_Point}]`

/** What a reader skips before the tag: blanks, and the line ends among `LINE_END` that are no white space, Python's three separators, so a line of nothing before it is skipped whatever ended it. */
const LEADING = String.raw`[\p{White_Space}\p{Default_Ignorable_Code_Point}\x1C-\x1E]`

/** Every character one of the line readers above ends a line at: LF, VT, FF, CR, Python's three separators, NEL, U+2028 and U+2029. */
const LINE_END = String.raw`[\n\v\f\r\x1C-\x1E\u0085\u2028\u2029]`

/** A header at the start of a text, after blanks and lines of nothing, in any case, and ended by a line end with blanks before it. */
const OPENING = new RegExp(`^${LEADING}*(${PAYMENT_HEADERS.join('|')})${BLANK}*?${LINE_END}`, 'iu')

/** What a refusal says of a text that opens with each header: the code a reader would take it for, and the rules it escapes. */
const SAID: { readonly [H in PaymentHeader]: string } = {
  BCD: "has BCD as its first line, as a banking app might read it, which an EPC QR code's payload has, and a banking app could pay a credit transfer from it held to none of the EPC's rules; an EPC QR code is the component that prints one held to them",
  SPC: "has SPC as its first line, as a banking app might read it, which a QR-bill's Swiss QR Code has, and a banking app could pay a bill from it held to none of SIX's rules; a report's QR-bill is what prints one held to them",
}

/** The payment's header `text` opens with, read as `OPENING` reads it, in capitals; undefined for any other text. */
export function paymentHeader(text: string): PaymentHeader | undefined {
  return OPENING.exec(text)?.[1]?.toUpperCase() as PaymentHeader | undefined
}

/** Why a code that opens with `header` is refused, as the rest of a sentence about what holds it: "its content has BCD as its first line, ...". It quotes the tag alone. */
export function paymentHeaderSaid(header: PaymentHeader): string {
  return SAID[header]
}
