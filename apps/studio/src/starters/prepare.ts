/**
 * The starters as the Studio opens them: the invoice with the words of
 * `INVOICE_LANGUAGES`, and each of French, Italian and English billed as
 * that language's sample bills, so that a visitor who reads French meets
 * the firm in Lausanne. The corpus's `STARTERS` stay the German invoice,
 * for the samples, the PDF tests and every other reader.
 *
 * Node alone: the corpus builds these, and the page is handed the result
 * as JSON (`plugin.ts`).
 */
import {
  ENGLISH,
  FRENCH,
  GERMAN,
  INVOICE_EDITIONS,
  INVOICE_EN,
  INVOICE_FR,
  INVOICE_IT,
  INVOICE_LANGUAGES,
  ITALIAN,
  sender,
  STARTER_CUSTOMERS,
} from '@formancy/report-corpus'
import type { Edition } from '@formancy/report-corpus'
import type { ReportData, ReportDefinition } from '@formancy/report-runtime'
import type { StudioCustomer, StudioStarter } from './codec.js'

/** One language's sample of the invoice: its data, its customers, and the firm the slip names. */
export interface InvoiceEdition {
  readonly data: ReportData
  readonly customers: readonly StudioCustomer[]
  readonly creditor: NonNullable<ReportDefinition['paymentPart']>['creditor']
}

/** The invoice's sample in each language it is written in, the report's own first. */
export type InvoiceEditions = Readonly<Record<string, InvoiceEdition>>

/** A starter as the page uses it, with the invoice's editions where it is the invoice. */
export interface PreparedStarter extends StudioStarter {
  readonly editions?: InvoiceEditions
}

const SAMPLES = { 'de-CH': undefined, 'fr-CH': INVOICE_FR, 'it-CH': INVOICE_IT, 'en-CH': INVOICE_EN } as const

/** The invoice's German words written in `edition`'s language, the sender of that language's firm. */
function translation(edition: Edition): NonNullable<ReportDefinition['translations']>[number] {
  const own = wordsOf(GERMAN)
  const theirs = wordsOf(edition, edition.creditor)
  return { locale: edition.locale, words: theirs.map((text, index) => ({ word: own[index] as string, text })), expressions: [] }
}

/** Every word the invoice prints in `edition`'s language, in the order the report holds them. */
function wordsOf(edition: Edition, firm: Edition['creditor'] = GERMAN.creditor): readonly string[] {
  return [
    edition.title,
    sender(firm, edition.vatNumber),
    edition.heading,
    edition.numberIs,
    edition.issuedOnIs,
    edition.dueOnIs,
    ...edition.columns,
    edition.subtotal,
    edition.vat,
    edition.total,
    edition.empty,
    ...edition.terms,
    edition.message,
  ]
}

/** The sample customers of the invoice in `edition`'s language: the first is that sample's, the others stay the German ones. */
function customersOf(edition: Edition, customers: readonly StudioCustomer[]): readonly StudioCustomer[] {
  const [first, ...rest] = customers
  if (first === undefined) return customers
  return [{ name: edition.customer.name, header: first.header }, ...rest]
}

/** The invoice, written in four languages, with each language's sample beside it. */
function invoiceOf(starter: StudioStarter): PreparedStarter {
  const customers = starter.customers ?? STARTER_CUSTOMERS['invoice'] ?? []
  const editions: Record<string, InvoiceEdition> = {}
  for (const edition of INVOICE_EDITIONS) {
    const sample = SAMPLES[edition.locale]
    const billed = sample ?? starter
    editions[edition.locale] = {
      data: billed.data,
      customers: customersOf(edition, customers),
      creditor: (sample ?? starter).report.paymentPart?.creditor as InvoiceEdition['creditor'],
    }
  }
  return {
    ...starter,
    report: {
      ...INVOICE_LANGUAGES,
      translations: [FRENCH, ITALIAN, ENGLISH].map(translation),
    },
    customers,
    editions,
  }
}

/**
 * `starters` as the Studio opens them: the invoice with its translations
 * and its editions, every other as the corpus has it. A list without the
 * invoice is left as it is.
 */
export function prepareStudio(starters: readonly StudioStarter[]): readonly PreparedStarter[] {
  return starters.map((starter) => (starter.id === 'invoice' ? invoiceOf(starter) : starter))
}
