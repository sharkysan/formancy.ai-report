import type { ReportDefinition } from '@formancy/report-runtime'
import { EURO_COUNTRIES } from '../starters/euro-invoice-countries.js'
import { EURO_WORDS } from '../starters/euro-invoice-words.js'
import { GERMAN } from '../starters/invoice-words.js'
import { sender } from '../starters/invoice.js'
import { inFourLanguages } from './firm-words.js'

/**
 * Whose paper a sheet of the live demo's firms is on. There are two
 * (formancy.ai-data 0215, 0222), a Swiss one and a German one, of the same
 * books: a list of either is one report, and this is what of it is the
 * country's.
 */
export interface House {
  /** What a sheet's id ends with, so that two countries' are two reports. */
  readonly suffix: '' | '-de'
  readonly locale: string
  readonly name: string
  /** The line under the mark: the firm, its address and its tax number. */
  readonly sender: string
  readonly currency: 'CHF' | 'EUR'
  /** What follows an amount without its tax. */
  readonly untaxed: string
  /** What a sum is called. */
  readonly total: string
  /** The report in each language the firm's page is in. */
  readonly written: (report: ReportDefinition) => ReportDefinition
}

export const SWISS_HOUSE: House = {
  suffix: '',
  locale: 'de-CH',
  name: GERMAN.creditor.name,
  sender: sender(GERMAN.creditor, GERMAN.vatNumber),
  currency: 'CHF',
  untaxed: ' ohne MWST',
  total: 'Total',
  written: inFourLanguages,
}

const { firm } = EURO_COUNTRIES.DE

export const GERMAN_HOUSE: House = {
  suffix: '-de',
  locale: 'de-DE',
  name: firm.name,
  sender: [firm.name, ...firm.address, `${EURO_WORDS.DE.vatNumber} ${firm.vatNumber}`].join(' · '),
  currency: 'EUR',
  untaxed: ' ohne Umsatzsteuer',
  total: 'Summe',
  written: (report) => report,
}
