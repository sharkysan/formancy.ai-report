/** The firm's three reports as they cross from Node to the page (`plugin.ts`), and as the page prints them. */
import type { AssetMediaType, ImageResolver, ReportData, ReportDefinition } from '@formancy/report-runtime'

export interface EncodedReports {
  readonly invoice: ReportDefinition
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
