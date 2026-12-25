/**
 * The Vite plugin that hands the page the firm's reports and the
 * firm's mark, as one JSON module: the corpus runs in Node and imports what
 * a page cannot, as the Studio's own plugin says (`apps/studio/src/starters`).
 *
 * Only `vite.config.ts` imports this file; nothing the page loads does.
 */
import { CONTENTS, OPEN_INVOICES, ORDER_DRAFT, ORDER_INVOICE, orderInvoiceData, STARTER_IMAGES, TURNOVER, TURNOVER_YEARS } from '@formancy/report-corpus'
import type { Plugin } from 'vite'
import type { EncodedReports } from './reports.js'

export const REPORTS_IMPORT = 'virtual:formancy-firm-reports'
/** Once resolved: `\0` marks it as one no file holds. The notices plugin is told it is this repository's own. */
export const REPORTS_MODULE = `\0${REPORTS_IMPORT}`

export function reportsSource(): string {
  const { assets } = ORDER_INVOICE
  const images = STARTER_IMAGES.filter((image) => assets.some(({ id, digest }) => id === image.asset && digest === image.digest))
  const encoded: EncodedReports = {
    invoice: ORDER_INVOICE,
    draft: ORDER_DRAFT,
    sample: orderInvoiceData(),
    turnover: TURNOVER,
    turnoverYears: TURNOVER_YEARS,
    openInvoices: OPEN_INVOICES,
    contents: CONTENTS,
    images: images.map(({ asset, digest, mediaType, bytes }) => ({ asset, digest, mediaType, base64: Buffer.from(bytes).toString('base64') })),
  }
  return `export default ${JSON.stringify(encoded)}\n`
}

export function firmReports(): Plugin {
  return {
    name: 'formancy-report:firm-reports',
    resolveId: (id) => (id === REPORTS_IMPORT ? REPORTS_MODULE : undefined),
    load: (id) => (id === REPORTS_MODULE ? reportsSource() : undefined),
  }
}
