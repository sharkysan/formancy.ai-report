/**
 * Printing in the page: the runtime resolves the report against the firm's
 * data and the renderer draws the PDF, both here, so that nothing of it
 * leaves the browser but what Formancy Data was asked. The renderer is a
 * chunk of its own, asked for with the first sheet.
 */
import type { ReportData, ReportDefinition, ResolvedDocument } from '@formancy/report-runtime'
import { dueIn } from './e-invoice/read.js'
import type { Reports } from './reports/reports.js'
import type { Speech } from './speech/speech.js'

export interface Sheet {
  readonly pdf: Uint8Array
  /** What the invoice asks for, in hundredths; undefined for a report that asks for nothing. */
  readonly due: bigint | undefined
  /** The same invoice as software reads it, where it is sent to some: an e-invoice's XML. */
  readonly xml: string | undefined
  /** What the file is called where somebody keeps it. */
  readonly fileName: string
}

export type Printed = { readonly ok: true; readonly sheet: Sheet } | { readonly ok: false; readonly says: string }

export interface PrintRequest {
  readonly report: ReportDefinition
  readonly data: ReportData
  readonly parameters?: Readonly<Record<string, string>>
  readonly fileName: string
  /** The report that says what the sheet's own data come to, by its payment part or its XML, where the sheet itself does not. */
  readonly dueBy?: ReportDefinition
  /** Whether nobody is sent the XML there is: a person at home gets a sheet. */
  readonly sheetAlone?: boolean
}

/** The language a sheet is printed in, and what is said where it cannot be. */
export type PrintedIn = Pick<Speech, 'locale' | 'words'>

/** What a document asks for, in hundredths: two places always, as SIX and EN 16931 write an amount. */
function asked({ paymentPart, eInvoice }: ResolvedDocument): bigint | undefined {
  const amount = paymentPart?.amount ?? (eInvoice === undefined ? undefined : dueIn(eInvoice.xml))
  return amount === undefined || amount === null ? undefined : BigInt(amount.replaceAll(/[\s.]/g, ''))
}

/** What stands where a draft's number will, in what is reckoned of it and in the data that show what it will say. */
const UNNUMBERED = 'Entwurf'

/** More than the open invoices of the firm need, and few enough for a phone. */
const MOST_PAGES = 30

export async function print(request: PrintRequest, images: Reports['images'], { locale, words }: PrintedIn, signal: AbortSignal): Promise<Printed> {
  const [{ resolveReport }, { renderPdf }] = await Promise.all([import('@formancy/report-runtime'), import('@formancy/report-render-pdf/browser')])
  const { report, data, parameters = {}, fileName, dueBy, sheetAlone = false } = request
  const options = { mode: 'final', locale, parameters, images, creationDate: new Date().toISOString().replace(/\.\d+Z$/, 'Z') } as const
  const resolved = resolveReport(report, data, options)
  // A sentence for the person; the runtime's own, which name a path of the report, are for whoever wrote it.
  if (!resolved.ok) return { ok: false, says: words.sheet.unprintable }
  const pdf = await renderPdf(resolved.document, { maxPages: MOST_PAGES, signal })
  // An invoice's report prints none without a number, which a draft has not got: what it comes to does not hang on it.
  const number = data.header?.['invoice_no'] ?? UNNUMBERED
  const asks = dueBy === undefined || dueBy === report ? resolved : resolveReport(dueBy, { ...data, header: { ...data.header, invoice_no: number } }, options)
  const said = asks.ok ? asks.document : undefined
  const xml = sheetAlone ? undefined : said?.eInvoice?.xml
  return { ok: true, sheet: { pdf, due: said === undefined ? undefined : asked(said), xml, fileName } }
}
