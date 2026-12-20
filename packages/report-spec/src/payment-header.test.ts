/**
 * A payment's header (0099): what a plain QR code may not open with, read
 * as the readers of each payment code's standard read its first element.
 */
import { describe, expect, test } from 'vitest'
import { epcPayload } from './epc-payload.js'
import { PAYMENT_HEADERS, paymentHeader, paymentHeaderSaid } from './payment-header.js'

/** The head of SIX's example 1 (IG 2.3, Annex A), its elements ended by `end`: what a QR-bill's Swiss QR Code opens with. */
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
  // return and a line feed (EPC069-12 2.2; SIX's IG 4.1.4), and a reader
  // takes either. A header held to the line feed alone would let the same
  // payment through written with the other.
  test('is the first element ended by a line feed, or by a carriage return and a line feed', () => {
    for (const end of ['\n', '\r\n']) {
      expect(paymentHeader(`BCD${end}002${end}1${end}SCT`), JSON.stringify(end)).toBe('BCD')
      expect(paymentHeader(swiss(end)), JSON.stringify(end)).toBe('SPC')
      expect(paymentHeader(`BCD${end}`), JSON.stringify(end)).toBe('BCD')
    }
    expect([...PAYMENT_HEADERS]).toEqual(['BCD', 'SPC'])
  })

  // The tag exactly, as both standards fix it and SIX asks a reader to
  // check it (IG 7.1): a reference, a word or a line that only begins with
  // the letters is no payment, and refused it would be a template that no
  // longer opens for a code that pays nobody. What either standard does
  // not write -- the tag after white space or a line, in lower case, ended
  // by a carriage return alone or by a space, or with no line after it --
  // is taken: a reader that takes it reads outside both standards.
  test('is the tag exactly, at the start, and nothing a standard does not write', () => {
    for (const text of [
      'BCD',
      'SPC',
      'BCD-2026-0042',
      'SPCX\n0200',
      'BCDE\n002',
      ' BCD\n002',
      '\nBCD\n002',
      '﻿BCD\n002',
      'bcd\n002',
      'Spc\n0200',
      'BCD\r002',
      'BCD \n002',
      'BCD\t\n002',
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
      "begins with BCD and a line break, as an EPC QR code's payload does, and a banking app would pay a credit transfer from it held to none of the EPC's rules; an EPC QR code is the component that prints one held to them",
    )
    expect(paymentHeaderSaid('SPC')).toBe(
      "begins with SPC and a line break, as a QR-bill's Swiss QR Code does, and a banking app would pay a bill from it held to none of SIX's rules; a report's QR-bill is what prints one held to them",
    )
  })
})
