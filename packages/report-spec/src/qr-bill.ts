/**
 * What SIX's Swiss Implementation Guidelines for the QR-bill allow a bill
 * to hold, as checks over text: the account, the reference, each address
 * part, the message, the billing information and the amount; and the
 * slip's size, where it stands on its page, and the room it needs there.
 *
 * One set of rules, read twice. The validator applies them to a text no
 * data can change -- a field of literal runs -- so that the editor refuses
 * a mistyped IBAN where it is written, and to a text that reads data the
 * length its literal runs already hold, which no value can shorten
 * (`checkQrBillTextAtLeast`); the runtime applies them to every
 * text once the data has resolved it. Two copies could disagree about
 * which bills are valid, and nobody would find out until a bank refused
 * one. An IBAN's check digits and a creditor reference are every payment
 * code's (`payment-reference.ts`): an EPC QR code's are checked by the same
 * functions, and what stays here is the QR-bill's own -- its accounts of
 * Switzerland and Liechtenstein, its QR reference.
 *
 * The rules are version 2.3's, in force since 21 November 2025, and one of
 * version 2.4's, valid from 14 November 2026: a QR-IBAN and a QR reference
 * only in CHF. Version 2.4 changes nothing else a bill holds, so a bill
 * these accept is valid under both. "IG" below is the guidelines, Table 8
 * their table of the code's elements.
 *
 * A rule broken is said without the value that broke it: an IBAN, a name
 * or a town may be a person's, and a message reaches logs and screens.
 * Lengths and positions are said; characters are not.
 */
import { mmToPt, roundPt } from './units.js'
import { PAGE_SIZES, type PageDimensions, type PageSettings } from './page.js'
import type { QrBillAddress, QrBillCurrency } from './payment-part.js'
import { checkCreditorReference, checkIbanCheckDigits, no, ok, withoutSpaces } from './payment-reference.js'
import type { PaymentCheck } from './payment-reference.js'
import { DECIMAL } from './syntax.js'

/** What a check made of a text it accepts, or the rule the text breaks: every payment code's `PaymentCheck`. */
export type QrBillCheck<T> = PaymentCheck<T>

/**
 * The slip: the receipt and the payment part, 210 by 105 mm (IG 3.1),
 * across the foot of an A4 page in portrait. The builders' band and the
 * renderer's slip are this size.
 */
export const QR_BILL_SIZE: PageDimensions = { width: mmToPt(210), height: mmToPt(105) }

/**
 * How far down its page the slip starts, in points from the paper's top:
 * 105 mm above the foot of the A4 page (IG 3.1), stored as every length
 * is. The renderer draws the slip from here, and `qrBillPageBreak` keeps
 * what the page prints above it out of it.
 */
export const QR_BILL_TOP = roundPt(PAGE_SIZES.A4.height - QR_BILL_SIZE.height)

/** A rule a page breaks by carrying a QR-bill, and what it is said of: the page's size and orientation, or its top margin. */
export interface QrBillPageBreak {
  readonly field: 'page' | 'topMargin'
  readonly rule: string
}

/**
 * The rule `page` breaks by carrying a QR-bill's slip, or undefined. The
 * slip is printed across the foot of an A4 page in portrait (IG 3.1), and
 * what the page prints above it ends at its top, `QR_BILL_TOP`: the page
 * header and the body, which start at the top margin. The page footer
 * never meets it: the slip stands in its place on the last page, and the
 * footers of the pages before it are on pages of their own.
 *
 * `above` is what stands between the top margin and the slip that only a
 * render measures: the page header's height, and the instruction to
 * separate that a PDF prints over the slip's top line (IG 3.7). The
 * validator knows neither and passes none, so it refuses what the top
 * margin alone decides; the renderer passes both, and the same rule
 * refuses the rest. One rule, so that where the slip starts and what
 * reaching into it is are decided once.
 */
export function qrBillPageBreak(page: PageSettings, above = 0): QrBillPageBreak | undefined {
  if (page.size !== 'A4' || page.orientation !== 'portrait') {
    return { field: 'page', rule: `a QR-bill is printed across the foot of an A4 page in portrait, and this page is ${page.size} in ${page.orientation}` }
  }
  const reach = page.margins.top + above
  if (reach <= QR_BILL_TOP) return undefined
  // Said to the hundredth above, so that a reach past the top by less than a hundredth never reads as the top itself.
  const said = (Math.ceil(reach * 100 - 1e-6) / 100).toFixed(2)
  const what = above === 0 ? 'the top margin reaches' : 'the top margin, with the page header and the instruction to separate printed above the slip, reaches'
  return {
    field: 'topMargin',
    rule: `${what} ${said} pt down the page, past the top of the QR-bill's slip at ${QR_BILL_TOP.toFixed(2)} pt, 105 mm above the paper's foot`,
  }
}

/** An IBAN of Switzerland or Liechtenstein: the country, two check digits, the five-digit institution and twelve digits or capitals. */
const IBAN = /^(?:CH|LI)\d{2}(\d{5})[0-9A-Z]{12}$/

/** The institutions whose IBANs are QR-IBANs (IG 2.8). */
const QR_IID = { first: 30000, last: 31999 }

/**
 * Whether `iban`, an IBAN without spaces, is a QR-IBAN: of Switzerland or
 * Liechtenstein, its institution a QR-IID, "used only for the procedure
 * with a QR reference in the QR-bill" (IG 2.8). The EPC QR code's rules
 * refuse one by this range (`epc-payload.ts`), which is SIX's and stays
 * here.
 */
export function isQrIban(iban: string): boolean {
  const institution = IBAN.exec(iban)?.[1]
  return institution !== undefined && Number(institution) >= QR_IID.first && Number(institution) <= QR_IID.last
}

export interface QrBillAccount {
  /** The IBAN as the code holds it: 21 characters, no spaces. */
  readonly iban: string
  /** Whether its institution is a QR-IID, so that it is paid to with a QR reference. */
  readonly qrIban: boolean
}

/** The account: an IBAN or a QR-IBAN of Switzerland or Liechtenstein (IG Table 8, IBAN), its spaces dropped. */
export function checkQrBillAccount(text: string): QrBillCheck<QrBillAccount> {
  const iban = withoutSpaces(text)
  if (!IBAN.test(iban))
    return no('is not an IBAN of Switzerland or Liechtenstein: CH or LI, two check digits and 17 digits or capitals, 21 characters without spaces')
  const checked = checkIbanCheckDigits(iban)
  if (!checked.ok) return checked
  return ok({ iban, qrIban: isQrIban(iban) })
}

/**
 * The accounts of SIX's examples (IG 2.4, Annex A: examples 1, 2 and 3,
 * and 4, 5 and 6, which share one), as the code holds them: two QR-IBANs
 * and two IBANs. SIX publishes them to test with, and they are no
 * creditor's: a bill that pays one never reaches the creditor it names. A
 * new bill in a builder starts from example 3's, and report-core warns of
 * a bill whose account, written in the report, is one of these (0039).
 */
export const QR_BILL_EXAMPLE_ACCOUNTS = ['CH6431961000004421557', 'CH4431999123000889012', 'CH5204835012345671000', 'CH5800791123000889012'] as const

/** A party of SIX's examples, part by part, as plain text. */
type ExampleParty = { readonly [P in keyof QrBillAddress]?: string }

/**
 * What a builder starts a bill from, SIX's own example values (IG 2.4,
 * Annex A), as SIX prints them: example 3's account and creditor (Table
 * 19), the bill a builder adds, with no amount, debtor or reference;
 * example 1's debtor (Table 17), the debtor it adds; and example 1's QR
 * reference, which it gives a bill whose account is made a QR-IBAN, as a
 * QR-IBAN is paid to with nothing else. They are no one's, and
 * report-core warns of a bill that holds one of them, written in the
 * report, as it warns of an example account (0039): one list, so that
 * what a builder puts in and what is warned of cannot drift apart.
 */
export const QR_BILL_EXAMPLE = {
  account: 'CH52 0483 5012 3456 7100 0',
  creditor: { name: 'Muster Stiftung (sample foundation)', street: 'P.O. box', postalCode: '3001', town: 'Bern', country: 'CH' },
  debtor: { name: 'Simon Muster', street: 'Musterstrasse', buildingNumber: '1', postalCode: '8000', town: 'Seldwyla', country: 'CH' },
  reference: '00 00082 07791 22585 74212 86694',
} as const satisfies { readonly account: string; readonly creditor: ExampleParty; readonly debtor: ExampleParty; readonly reference: string }

/** The recursive modulo 10 of IG Annex B, row by row: the carry after each digit. */
const CARRY = [0, 9, 4, 6, 8, 2, 7, 1, 3, 5]

/** The check digit of a QR reference's first 26 digits. */
function qrCheckDigit(digits: string): number {
  let carry = 0
  for (const digit of digits) carry = CARRY[(carry + Number(digit)) % 10] as number
  return (10 - carry) % 10
}

/** The kinds of reference a bill holds (IG Table 8, Tp): a QR reference, a creditor reference, or none. */
export type QrBillReferenceType = 'QRR' | 'SCOR' | 'NON'

export interface QrBillReference {
  readonly type: 'QRR' | 'SCOR'
  /** The reference as the code holds it: no spaces, in the case it was written. */
  readonly reference: string
}

const QR_REFERENCE_LENGTH = 27

/**
 * The reference: a QR reference of 27 digits, the last its check digit
 * (IG 2.12.1, Annex B), or a creditor reference (IG Table 8, Ref), its
 * spaces dropped.
 */
export function checkQrBillReference(text: string): QrBillCheck<QrBillReference> {
  const reference = withoutSpaces(text)
  if (/^\d+$/.test(reference)) {
    if (reference.length !== QR_REFERENCE_LENGTH) return no(`is a QR reference of ${reference.length} digits; a QR reference has ${QR_REFERENCE_LENGTH}`)
    if (/^0+$/.test(reference)) return no('is a QR reference of zeros only, which SIX does not allow (IG 2.12.1)')
    if (qrCheckDigit(reference.slice(0, -1)) !== Number(reference.at(-1)))
      return no('ends in a digit that is not its check digit (IG Annex B: modulo 10, recursive)')
    return ok({ type: 'QRR', reference })
  }
  const creditor = checkCreditorReference(
    reference,
    'is neither a QR reference, 27 digits, nor a creditor reference, RF, two check digits and up to 21 letters or digits',
  )
  return creditor.ok ? ok({ type: 'SCOR', reference: creditor.value }) : creditor
}

/** What a text of the bill may hold: whether it must, how many characters, and a syntax it must have when it is not empty. */
export interface QrBillTextRule {
  /** What a person calls it, for a message: "postal code". */
  readonly said: string
  readonly required: boolean
  /** Characters, as SIX counts them: every character it allows is one UTF-16 unit. */
  readonly max: number
  readonly syntax?: { readonly pattern: RegExp; readonly rule: string }
}

/**
 * Each part of an address, in the order the code holds them, with what it
 * may hold (IG Table 8, Cdtr and UltmtDbtr). The name, the postal code,
 * the town and the country "must be filled in" (IG 4.3.1). A table over
 * every part, so a part added to `QrBillAddress` without its rule does not
 * compile, and what reads an address reads it in this order.
 */
export const QR_BILL_ADDRESS_RULES: { readonly [P in keyof QrBillAddress]-?: QrBillTextRule } = {
  name: { said: 'name', required: true, max: 70 },
  street: { said: 'street', required: false, max: 70 },
  buildingNumber: { said: 'building number', required: false, max: 16 },
  postalCode: { said: 'postal code', required: true, max: 16 },
  town: { said: 'town', required: true, max: 35 },
  country: {
    said: 'country',
    required: true,
    max: 2,
    syntax: { pattern: /^[A-Z]{2}$/, rule: 'is not a country code: two capital letters, as ISO 3166-1 writes one, such as CH' },
  },
}

/** The most characters the message and the billing information hold together (IG Table 8, AddInf). */
export const MAX_QR_BILL_ADDITIONAL_INFORMATION = 140

/** The unstructured message (IG Table 8, Ustrd). */
export const QR_BILL_MESSAGE_RULE: QrBillTextRule = { said: 'message', required: false, max: MAX_QR_BILL_ADDITIONAL_INFORMATION }

/**
 * The billing information (IG Table 8, StrdBkgInf; 4.3.3): it begins with
 * `//` and the two letters or digits that name its syntax, as SIX's own,
 * `S1`. What follows is the syntax's, which SIX does not standardise.
 */
export const QR_BILL_BILLING_RULE: QrBillTextRule = {
  said: 'billing information',
  required: false,
  max: MAX_QR_BILL_ADDITIONAL_INFORMATION,
  syntax: { pattern: /^\/\/[0-9A-Za-z]{2}/, rule: 'does not begin with //, then the two characters that name its syntax (IG 4.3.3)' },
}

/**
 * Whether a character is one SIX allows (IG 4.1.1): Basic Latin, Latin-1
 * Supplement and Latin Extended-A, Ș ș Ț ț, and the euro sign. A line
 * break is not one, so no text can end its line of the code early.
 */
function allowed(codePoint: number): boolean {
  return (
    (codePoint >= 0x20 && codePoint <= 0x7e) || (codePoint >= 0xa0 && codePoint <= 0x17f) || (codePoint >= 0x218 && codePoint <= 0x21b) || codePoint === 0x20ac
  )
}

/**
 * Whether a character is a blank the bill drops around a text, by one list
 * that is the same in every engine. SIX does not permit filling an element
 * with blanks (IG 4.1.3), and a blank in its words is a space (IG 3.5.3, "a
 * blank (space)"), so what stands around a text is not in the code:
 *
 * - U+0020, the space, and U+00A0, the no-break space: of the characters
 *   SIX allows (IG 4.1.1), the two that print as nothing.
 * - U+0009, the tab, and U+000D and U+000A, a line's ending: what a form's
 *   text field of several lines and a spreadsheet's cell leave at a
 *   value's ends, which printed before 0096 and print as nothing there.
 *   SIX allows none of them, so inside a text each is refused by its
 *   position, as before.
 *
 * Any other character around a text -- a line tabulation, a form feed,
 * U+FEFF, U+3000, U+2028 -- is refused by its position, as any character
 * SIX does not allow. `trim()` drops what its engine calls white space, by
 * the Unicode version it implements, so the editor's engine and the
 * render's could drop different characters, unseen (0096, decided by the
 * owner on 17 December 2026).
 */
function blank(unit: number): boolean {
  return unit === 0x20 || unit === 0xa0 || unit === 0x09 || unit === 0x0d || unit === 0x0a
}

/** A text of the bill as the code holds it, without the blanks around it, and how many UTF-16 units stood before it. */
function held(text: string): { readonly value: string; readonly before: number } {
  let start = 0
  let end = text.length
  while (start < end && blank(text.charCodeAt(start))) start += 1
  while (end > start && blank(text.charCodeAt(end - 1))) end -= 1
  return { value: text.slice(start, end), before: start }
}

/**
 * A text of the bill as the code holds it, without the blanks around it
 * (`blank`), checked against `rule` and the characters SIX allows. The
 * first character outside them is named by its position in the text as
 * written, counted in characters from 1, and never quoted.
 */
export function checkQrBillText(text: string, rule: QrBillTextRule): QrBillCheck<string> {
  const { value, before } = held(text)
  const outside = [...value].findIndex((character) => !allowed(character.codePointAt(0) as number))
  if (outside !== -1) {
    // Every blank is one UTF-16 unit, so the units before the text are as many characters.
    return no(`is not written in the characters SIX allows (IG 4.1.1): character ${before + outside + 1} is outside them`)
  }
  if (value === '') return rule.required ? no('is empty, and a QR-bill needs it') : ok(value)
  if (rule.syntax !== undefined && !rule.syntax.pattern.test(value)) return no(rule.syntax.rule)
  if (value.length > rule.max) return no(`is ${value.length} characters long; SIX allows at most ${rule.max}`)
  return ok(value)
}

/**
 * What a text of the bill whose runs read data holds at least: `literal`,
 * the text its literal runs write with every other run printing nothing,
 * as the code would hold it, measured as `checkQrBillText` measures a
 * whole text. A value only adds to it -- a character put anywhere never
 * makes a text shorter once its blanks are dropped -- so a text whose
 * literal runs alone pass `rule`'s length is refused where it is written,
 * as no data could make a bill of it. Its length is all that is held: a
 * value may yet begin billing information with `//`, or make a country's
 * two letters, and the whole text is the render's to check.
 */
export function checkQrBillTextAtLeast(literal: string, rule: QrBillTextRule): QrBillCheck<string> {
  const { value } = held(literal)
  if (value.length > rule.max) {
    return no(`holds ${value.length} characters in its literal runs alone, and a value read from data only adds to them; SIX allows at most ${rule.max}`)
  }
  return ok(value)
}

/**
 * The rule the message and the billing information break together, each
 * already checked on its own, or undefined. `atLeast` where either reads
 * data: each is then what `checkQrBillTextAtLeast` made of its literal
 * runs, or what `checkQrBillText` made of a text of literal runs alone.
 */
export function checkQrBillAdditionalInformation(
  message: string,
  billingInformation: string,
  known: { readonly atLeast: boolean } = { atLeast: false },
): string | undefined {
  const length = message.length + billingInformation.length
  if (length <= MAX_QR_BILL_ADDITIONAL_INFORMATION) return undefined
  const said = known.atLeast
    ? `the message and the billing information hold ${length} characters together in their literal runs alone, and a value read from data only adds to them`
    : `the message and the billing information are ${length} characters long together`
  return `${said}; SIX allows at most ${MAX_QR_BILL_ADDITIONAL_INFORMATION}`
}

/** A rule an account, a reference and a currency break together, and the field it is reported on. */
export interface QrBillPairingBreak {
  readonly field: 'reference' | 'currency'
  readonly rule: string
}

/**
 * The rules an account, a reference and a currency break together. A
 * QR-IBAN is paid to with a QR reference and nothing else; a QR reference
 * only to a QR-IBAN (IG Table 8, Tp); and from version 2.4 both are for
 * CHF only (IG 2.4, 2.10). An account or a reference that is not known --
 * read from data, before a render -- is undefined, and nothing is said of
 * it.
 */
export function qrBillPairing(
  account: 'iban' | 'qrIban' | undefined,
  reference: QrBillReferenceType | undefined,
  currency: QrBillCurrency,
): readonly QrBillPairingBreak[] {
  const breaks: QrBillPairingBreak[] = []
  if (account === 'qrIban' && reference !== undefined && reference !== 'QRR') {
    const has = reference === 'NON' ? 'this bill has none' : 'this is a creditor reference'
    breaks.push({ field: 'reference', rule: `a QR-IBAN is paid to with a QR reference, and ${has}` })
  }
  if (account === 'iban' && reference === 'QRR') breaks.push({ field: 'reference', rule: 'a QR reference is paid to a QR-IBAN, and the account is an IBAN' })
  if (currency !== 'CHF' && (account === 'qrIban' || reference === 'QRR')) {
    breaks.push({
      field: 'currency',
      rule: 'a QR-IBAN and a QR reference are for invoices in CHF only, from version 2.4 of the guidelines, valid from 14 November 2026',
    })
  }
  return breaks
}

/** The most digits before the point: 999 999 999.99 is the largest amount (IG Table 8, Amt). */
const MAX_WHOLE_DIGITS = 9

/**
 * The amount as the code writes it: the exact decimal's own digits, a
 * point and two decimals (IG Table 8, Amt), from 0.01 to 999 999 999.99.
 * `DECIMAL` admits no leading zero, so none is written. Never rounded: an
 * amount written with more than two decimals is refused, a third decimal
 * of zero among them, so that a template that does not round is refused
 * on its first render.
 */
export function checkQrBillAmount(decimal: string): QrBillCheck<string> {
  if (!DECIMAL.test(decimal)) return no('is not a decimal')
  const [whole = '', fraction = ''] = decimal.replace(/^-/, '').split('.')
  if (fraction.length > 2) return no('has more than two decimals; a QR-bill pays whole cents, so the amount is rounded where it is computed')
  const cents = fraction.padEnd(2, '0')
  if (decimal.startsWith('-') || whole.length > MAX_WHOLE_DIGITS || (whole === '0' && cents === '00'))
    return no('is not from 0.01 to 999 999 999.99, the amounts a QR-bill pays')
  return ok(`${whole}.${cents}`)
}
