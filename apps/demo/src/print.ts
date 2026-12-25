/**
 * Printing in the page: the runtime resolves the report against the firm's
 * data and the renderer draws the PDF, both here, so that nothing of it
 * leaves the browser but what Formancy Data was asked. The renderer is a
 * chunk of its own, asked for with the first sheet.
 */
import type { ReportData, ReportDefinition } from '@formancy/report-runtime'
import type { Reports } from './reports/reports.js'
import type { Speech } from './speech/speech.js'

export interface Sheet {
  readonly pdf: Uint8Array
  /** What the invoice asks for, in hundredths of a franc; undefined for a report that asks for nothing. */
  readonly due: bigint | undefined
  /** What the file is called where somebody keeps it. */
  readonly fileName: string
}

export type Printed = { readonly ok: true; readonly sheet: Sheet } | { readonly ok: false; readonly says: string }

export interface PrintRequest {
  readonly report: ReportDefinition
  readonly data: ReportData
  readonly parameters?: Readonly<Record<string, string>>
  readonly fileName: string
  /** The report whose payment part says what the sheet's own data come to, where the sheet itself, a draft, has none. */
  readonly dueBy?: ReportDefinition
}

/** The language a sheet is printed in, and what is said where it cannot be. */
export type PrintedIn = Pick<Speech, 'locale' | 'words'>

/** More than the open invoices of the firm need, and few enough for a phone. */
const MOST_PAGES = 30

export async function print(request: PrintRequest, images: Reports['images'], { locale, words }: PrintedIn, signal: AbortSignal): Promise<Printed> {
  const [{ resolveReport }, { renderPdf }] = await Promise.all([import('@formancy/report-runtime'), import('@formancy/report-render-pdf/browser')])
  const { report, data, parameters = {}, fileName, dueBy } = request
  const options = { mode: 'final', locale, parameters, images, creationDate: new Date().toISOString().replace(/\.\d+Z$/, 'Z') } as const
  const resolved = resolveReport(report, data, options)
  // A sentence for the person; the runtime's own, which name a path of the report, are for whoever wrote it.
  if (!resolved.ok) return { ok: false, says: words.sheet.unprintable }
  const pdf = await renderPdf(resolved.document, { maxPages: MOST_PAGES, signal })
  // Two places always, as SIX writes an amount; null on a slip that leaves it to the payer, which the firm's never does.
  // An invoice's report prints none without a number, which a draft has not got: what it comes to does not hang on it.
  const asks = dueBy === undefined ? resolved : resolveReport(dueBy, { ...data, header: { ...data.header, invoice_no: 'Entwurf' } }, options)
  const amount = asks.ok ? asks.document.paymentPart?.amount?.replaceAll(/[\s.]/g, '') : undefined
  return { ok: true, sheet: { pdf, due: amount === undefined ? undefined : BigInt(amount), fileName } }
}
