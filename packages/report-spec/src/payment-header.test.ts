/**
 * A payment's header (0099): what a plain QR code may not open with, its
 * first element as the standards write it and as common line readers take
 * it.
 */
import { describe, expect, test } from 'vitest'
import { epcPayload } from './epc-payload.js'
import { PAYMENT_HEADERS, paymentHeader, paymentHeaderSaid } from './payment-header.js'

/** The head of a QR-bill's Swiss QR Code -- its QR type, version, coding type, account and creditor (IG 4.2.2) -- its elements ended by `end`. */
const swiss = (end: string): string => ['SPC', '0200', '1', 'CH4431999123000889012', 'S', 'Robert Schneider AG'].join(end)

describe('a payment’s header (0099)', () => {
  // What report-spec's own writer writes is what a plain QR code may not
  // hold: a header that missed the EPC QR code's payload, of either
  // version, would let a report write that very payload past the EPC's
  // rules by typing it into a QR code.
  test('is found in every payload the EPC QR code is written as, with a BIC and without', () => {
    const fields = { beneficiary: 'Franz Mustermänn', iban: 'DE71110220330123456789', amount: '12.3', purpose: 'GDDS', reference: 'RF18539007547034' }
    expect(paymentHeader(epcPayload({ ...fields, bic: 'BHBLDEHHXXX' }))).toBe('BCD')
    expect(paymentHeader(epcPayload(fields))).toBe('BCD')
    expect(paymentHeader(swiss('\n'))).toBe('SPC')
  })

  // Each standard separates its elements by a line feed, or by a carriage
  // return and a line feed (EPC069-12 2.2; SIX's IG 4.1.4), and the line
  // readers a banking app is built on end a line at more: Java's
  // `readLine` and Kotlin's `lines()` at a carriage return alone, Swift's
  // `isNewline` at VT, FF, NEL, U+2028 and U+2029 too, Python's
  // `splitlines` at its three separators besides. A header held to the
  // standards' two endings alone would let the same payment through
  // written with another a reader takes.
  test('is the first element ended by any line end a common line reader takes', () => {
    for (const end of ['\n', '\r\n', '\r', '\v', '\f', '\x1C', '\x1D', '\x1E', '\u0085', '\u2028', '\u2029']) {
      expect(paymentHeader(`BCD${end}002${end}1${end}SCT`), JSON.stringify(end)).toBe('BCD')
      expect(paymentHeader(swiss(end)), JSON.stringify(end)).toBe('SPC')
      expect(paymentHeader(`BCD${end}`), JSON.stringify(end)).toBe('BCD')
    }
    expect([...PAYMENT_HEADERS]).toEqual(['BCD', 'SPC'])
  })

  // Neither standard writes white space before the tag, a lower-case tag
  // or a blank before the line's end, and no banking app was tried: a
  // reader that trims its lines, skips a line of nothing, compares without
  // case or meets a byte-order mark `TextDecoder` drops may pay from any
  // of them, so each is refused, failing closed, and read in capitals. A
  // line of nothing ended by one of Python's separators, which are no
  // white space, is skipped as one ended by a line feed is.
  test('is read past white space, what prints as nothing and lines of nothing before it, in any case, with blanks before its line’s end', () => {
    for (const [text, header] of [
      [' BCD\n002', 'BCD'],
      ['\nBCD\n002', 'BCD'],
      ['\uFEFFBCD\n002', 'BCD'],
      ['\u200BSPC\r\n0200', 'SPC'],
      ['\t\r\nbcd\r002', 'BCD'],
      ['bcd\n002', 'BCD'],
      ['Spc\n0200', 'SPC'],
      ['BCD \n002', 'BCD'],
      ['BCD\t\n002', 'BCD'],
      ['SPC\u00A0\u200B\r\n0200', 'SPC'],
      ['\x1CBCD\n002', 'BCD'],
      ['\x1EBCD\n002', 'BCD'],
      ['\x1D SPC\r0200', 'SPC'],
    ] as const)
      expect(paymentHeader(text), JSON.stringify(text)).toBe(header)
  })

  // What it costs: a text whose first line is the word alone is refused
  // whatever follows it, a payload or not -- a note headed "SPC" for
  // statistical process control, a site's code "BCD" -- in any case, by
  // Unicode's case folding too, the long s among it. A person writes the
  // word on one line with what follows, or after something that prints.
  test('is any text whose first line is the word alone, a payload or not', () => {
    for (const [text, header] of [
      ['SPC\nChart 4', 'SPC'],
      ['Spc\nnotes', 'SPC'],
      ['spc\n', 'SPC'],
      ['\u017Fpc\n0200', 'SPC'],
      ['BCD\nSite 4', 'BCD'],
    ] as const)
      expect(paymentHeader(text), JSON.stringify(text)).toBe(header)
    for (const text of ['SPC Chart 4\nnotes', '- SPC\nChart 4']) expect(paymentHeader(text), JSON.stringify(text)).toBeUndefined()
  })

  // The tag as an element of its own: a reference, a word or a line that
  // only begins with the letters, or holds them later, is no payment, and
  // refused it would be a template that no longer opens for a code that
  // pays nobody. The tag with no line end after it is no first element.
  test('is the tag as an element, and nothing that only begins with its letters', () => {
    for (const text of [
      'BCD',
      'SPC',
      ' bcd\t',
      'BCD-2026-0042',
      'SPC 0200',
      'BCD 002\n1',
      'SPCX\n0200',
      'BCDE\n002',
      'Order BCD\n002',
      'https://formancy.ai/report/?BCD\n',
      '',
    ])
      expect(paymentHeader(text), JSON.stringify(text)).toBeUndefined()
  })

  // Other schemes pay from other tags or none (0095): a Czech SPD, a
  // Slovenian UPNQR, a bank's payment link. The rule is the two codes this
  // format writes and holds to their rules, and it says so by taking them.
  test('is no other scheme’s', () => {
    for (const text of [
      'SPD*1.0*ACC:CZ5855000000001265098001*AM:480.50*CC:CZK',
      'UPNQR\n\n\n\n\nMax Muster',
      'HRVHUB30\nEUR\n000000000012355',
      'https://pay.example/i/42',
    ])
      expect(paymentHeader(text), text).toBeUndefined()
  })

  // A refusal names the code a reader would take and the rules it escapes,
  // and quotes no more of the text than the tag: what follows it is a name
  // and an account.
  test('is said by the code it opens and the rules it escapes, quoting nothing but the tag', () => {
    expect(paymentHeaderSaid('BCD')).toBe(
      "has BCD as its first line, as a banking app might read it, which an EPC QR code's payload has, and a banking app could pay a credit transfer from it held to none of the EPC's rules; an EPC QR code is the component that prints one held to them",
    )
    expect(paymentHeaderSaid('SPC')).toBe(
      "has SPC as its first line, as a banking app might read it, which a QR-bill's Swiss QR Code has, and a banking app could pay a bill from it held to none of SIX's rules; a report's QR-bill is what prints one held to them",
    )
  })
})
