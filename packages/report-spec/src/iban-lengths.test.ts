import { describe, expect, test } from 'vitest'
import { IBAN_LENGTHS_ELSEWHERE, ibanLength } from './iban-lengths.js'
import { checkIbanCheckDigits } from './payment-reference.js'
import { sepaCountry } from './sepa.js'

/**
 * Each country's IBAN length, read where an account is looked for in a
 * report's words (0095): a length written wrong is an account not found.
 */

/**
 * An example IBAN of each country outside SEPA but Honduras, each the
 * IBAN Registry's as remembered: one whose check digits pass at the
 * length written for its country, which a wrong length would almost never
 * give, since the check digits are taken over every character.
 */
const EXAMPLES = [
  'AE07 0331 2345 6789 0123 456',
  'AZ21 NABZ 0000 0000 1370 1000 1944',
  'BA39 1290 0794 0102 8494',
  'BH67 BMAG 0000 1299 1234 56',
  'BI42 1000 0100 0100 0033 2045 181',
  'BR18 0036 0305 0000 1000 9795 493C 1',
  'BY13 NBRB 3600 9000 0000 2Z00 AB00',
  'CR05 0152 0200 1026 2840 66',
  'DJ21 0001 0000 0001 5400 0100 186',
  'DO28 BAGR 0000 0001 2124 5361 1324',
  'EG38 0019 0005 0000 0000 2631 8000 2',
  'FK88 SC12 3456 7890 12',
  'FO62 6460 0001 6316 34',
  'GE29 NB00 0000 0101 9049 17',
  'GL89 6471 0001 0002 06',
  'GT82 TRAJ 0102 0000 0012 1002 9690',
  'IL62 0108 0000 0009 9999 999',
  'IQ98 NBIQ 8501 2345 6789 012',
  'JO94 CBJO 0010 0000 0000 0131 0003 02',
  'KW81 CBKU 0000 0000 0000 1234 5601 01',
  'KZ86 125K ZT50 0410 0100',
  'LB62 0999 0000 0001 0019 0122 9114',
  'LC55 HEMM 0001 0001 0012 0012 0002 3015',
  'LY83 0020 4800 0020 1001 2036 1',
  'MN12 1234 1234 5678 9123',
  'MR13 0002 0001 0100 0012 3456 753',
  'MU17 BOMM 0101 1010 3030 0200 000M UR',
  'NI45 BAPR 0000 0013 0000 0355 8124',
  'OM81 0180 0000 0129 9123 456',
  'PK36 SCBL 0000 0011 2345 6702',
  'PS92 PALS 0000 0000 0400 1234 5670 2',
  'QA58 DOHB 0000 1234 5678 90AB CDEF G',
  'RU02 0445 2560 0407 0281 0412 3456 7890 1',
  'SA03 8000 0000 6080 1016 7519',
  'SC18 SSCB 1101 0000 0000 0000 1497 USD',
  'SD21 2901 0501 2340 01',
  'SO21 1000 0010 0100 0100 141',
  'ST68 0001 0001 0051 8453 1011 2',
  'SV62 CENR 0000 0000 0000 0070 0025',
  'TL38 0080 0123 4567 8910 157',
  'TN59 1000 6035 1835 9847 8831',
  'TR33 0006 1005 1978 6457 8413 26',
  'UA21 3223 1300 0002 6007 2335 6600 1',
  'VG96 VPVG 0000 0123 4567 8901',
  'XK05 1212 0123 4567 8906',
  'YE15 CBYE 0001 0188 6123 4567 8912 34',
].map((spaced) => spaced.replaceAll(' ', ''))

describe("each country's IBAN length", () => {
  // A length written wrong, or a country left without one, is an account
  // of that country that no text is found to hold.
  test('is the length of an IBAN of that country whose check digits pass, for every country outside SEPA but Honduras', () => {
    for (const iban of EXAMPLES) {
      expect(checkIbanCheckDigits(iban).ok, iban).toBe(true)
      expect(ibanLength(iban.slice(0, 2)), iban).toBe(iban.length)
    }
    const held = new Set(EXAMPLES.map((iban) => iban.slice(0, 2)))
    expect(Object.keys(IBAN_LENGTHS_ELSEWHERE).filter((country) => !held.has(country))).toEqual(['HN'])
  })

  // Two tables for one country could disagree about its length, and the
  // EPC QR code's rule and the account finder would read it apart.
  test("is SEPA's own for a country of SEPA, which the other table never names, and none for a code no country has", () => {
    expect(Object.keys(IBAN_LENGTHS_ELSEWHERE).filter((country) => sepaCountry(country) !== undefined)).toEqual([])
    expect(ibanLength('DE')).toBe(sepaCountry('DE')?.length)
    expect(ibanLength('NO')).toBe(15)
    expect(ibanLength('XX')).toBeUndefined()
    expect(ibanLength('de')).toBeUndefined()
  })
})
