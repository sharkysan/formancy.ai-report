/**
 * The length of each country's IBAN (ISO 13616), for finding an account
 * in a report's words (`account-text.ts`, 0095), where a run of letters
 * and digits is read as an account only at the length its country's
 * accounts are.
 *
 * SEPA's countries are `sepa.ts`'s, read from SWIFT's IBAN Registry,
 * release 101, which the EPC QR code's rules hold an account to. Every
 * other country the registry names is here, written on 13 December 2026
 * without the registry's file at hand, which this repository does not
 * fetch: `iban-lengths.test.ts` holds each but Honduras's to an example
 * IBAN of that length whose check digits pass, which a length written
 * wrong would almost never have. A country the registry adds later, and
 * a length changed, is an account not found until it is written here.
 */
import { sepaCountry } from './sepa.js'

/** Each country outside SEPA the IBAN Registry names, by its code, and its IBAN's length. */
export const IBAN_LENGTHS_ELSEWHERE: { readonly [country: string]: number } = Object.freeze({
  AE: 23, // the United Arab Emirates
  AZ: 28, // Azerbaijan
  BA: 20, // Bosnia and Herzegovina
  BH: 22, // Bahrain
  BI: 27, // Burundi
  BR: 29, // Brazil
  BY: 28, // Belarus
  CR: 22, // Costa Rica
  DJ: 27, // Djibouti
  DO: 28, // the Dominican Republic
  EG: 29, // Egypt
  FK: 18, // the Falkland Islands
  FO: 18, // the Faroe Islands
  GE: 22, // Georgia
  GL: 18, // Greenland
  GT: 28, // Guatemala
  HN: 28, // Honduras
  IL: 23, // Israel
  IQ: 23, // Iraq
  JO: 30, // Jordan
  KW: 30, // Kuwait
  KZ: 20, // Kazakhstan
  LB: 28, // Lebanon
  LC: 32, // Saint Lucia
  LY: 25, // Libya
  MN: 20, // Mongolia
  MR: 27, // Mauritania
  MU: 30, // Mauritius
  NI: 28, // Nicaragua
  OM: 23, // Oman
  PK: 24, // Pakistan
  PS: 29, // Palestine
  QA: 29, // Qatar
  RU: 33, // Russia
  SA: 24, // Saudi Arabia
  SC: 31, // the Seychelles
  SD: 18, // Sudan
  SO: 23, // Somalia
  ST: 25, // São Tomé and Príncipe
  SV: 28, // El Salvador
  TL: 23, // Timor-Leste
  TN: 24, // Tunisia
  TR: 26, // Turkey
  UA: 29, // Ukraine
  VG: 24, // the British Virgin Islands
  XK: 20, // Kosovo
  YE: 30, // Yemen
})

/** The length of the IBANs of `country`, by its code in capitals, or undefined where the registry names no such country. */
export function ibanLength(country: string): number | undefined {
  return sepaCountry(country)?.length ?? (Object.hasOwn(IBAN_LENGTHS_ELSEWHERE, country) ? IBAN_LENGTHS_ELSEWHERE[country] : undefined)
}
