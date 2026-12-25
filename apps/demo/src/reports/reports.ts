/** A firm's reports as they cross from Node to the page (`plugin.ts`), and as the page prints them. */
import type { AssetMediaType, ImageResolver, ReportData, ReportDefinition } from '@formancy/report-runtime'
import type { Order } from '../firm.js'

export interface EncodedReports {
  /** What an order's invoice is printed by; a German firm's to a business, whose XML says what every order comes to. */
  readonly invoice: ReportDefinition
  /** To a person at home, where that is another sheet. */
  readonly toPerson?: ReportDefinition
  /** The words before each sum under an invoice's lines, which a changed quantity moves. */
  readonly sums: readonly string[]
  /** What an invoice's number stands after. */
  readonly numbered: string
  /** What a sum is called on the firm's lists. */
  readonly total: string
  /** The invoice before it is one: nobody can pay it. */
  readonly draft: ReportDefinition
  /** An order nobody placed, for the sheet that lies there before a copy is opened. */
  readonly sample: ReportData
  readonly turnover: ReportDefinition
  readonly turnoverYears: ReportDefinition
  readonly openInvoices: ReportDefinition
  readonly contents: ReportDefinition
  readonly images: readonly { readonly asset: string; readonly digest: string; readonly mediaType: AssetMediaType; readonly base64: string }[]
}

export interface Reports extends Omit<EncodedReports, 'images'> {
  readonly images: ImageResolver
}

export function decodeReports({ images, ...reports }: EncodedReports): Reports {
  const held = images.map(({ base64, ...image }) => ({ ...image, bytes: Uint8Array.from(atob(base64), (character) => character.charCodeAt(0)) }))
  return { ...reports, images: ({ asset, digest }) => held.find((image) => image.asset === asset && image.digest === digest) }
}

/** What `report` prints in `locale` where its German says `word`: the word itself in German, and where no translation has it. */
export const wordOn = (report: ReportDefinition, locale: string, word: string): string =>
  report.translations?.find((translation) => translation.locale === locale)?.words.find((translated) => translated.word === word)?.text ?? word

/** The report `order` is invoiced by. */
export const invoiceFor = ({ invoice, toPerson = invoice }: Pick<Reports, 'invoice' | 'toPerson'>, { business }: Pick<Order, 'business'>): ReportDefinition =>
  business ? invoice : toPerson
