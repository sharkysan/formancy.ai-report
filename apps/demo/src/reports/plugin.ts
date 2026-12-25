/**
 * The Vite plugin that hands a page its firm's reports and the firms' mark,
 * as one JSON module for each firm: the corpus runs in Node and imports what
 * a page cannot, as the Studio's own plugin says (`apps/studio/src/starters`).
 *
 * Only `vite.config.ts` imports this file; nothing the page loads does.
 */
import {
  CONTENTS,
  CONTENTS_DE,
  OPEN_INVOICES,
  OPEN_INVOICES_DE,
  ORDER_DRAFT,
  ORDER_DRAFT_DE,
  ORDER_E_INVOICE_DE,
  ORDER_INVOICE,
  ORDER_INVOICE_DE,
  orderInvoiceData,
  orderInvoiceDataDe,
  STARTER_IMAGES,
  TURNOVER,
  TURNOVER_DE,
  TURNOVER_YEARS,
  TURNOVER_YEARS_DE,
} from '@formancy/report-corpus'
import type { Plugin } from 'vite'
import type { EncodedReports } from './reports.js'

type Named = Omit<EncodedReports, 'images'>

const FIRMS: Readonly<Record<string, Named>> = {
  swiss: {
    invoice: ORDER_INVOICE,
    draft: ORDER_DRAFT,
    sample: orderInvoiceData(),
    turnover: TURNOVER,
    turnoverYears: TURNOVER_YEARS,
    openInvoices: OPEN_INVOICES,
    contents: CONTENTS,
    sums: ['Zwischensumme', 'MWST 8.1 %', 'Total'],
    numbered: 'Nummer: ',
    total: 'Total',
  },
  german: {
    invoice: ORDER_E_INVOICE_DE,
    toPerson: ORDER_INVOICE_DE,
    draft: ORDER_DRAFT_DE,
    sample: orderInvoiceDataDe(),
    turnover: TURNOVER_DE,
    turnoverYears: TURNOVER_YEARS_DE,
    openInvoices: OPEN_INVOICES_DE,
    contents: CONTENTS_DE,
    sums: ['Nettobetrag', 'Umsatzsteuer 19 %', 'Rechnungsbetrag, darin'],
    numbered: 'Rechnungsnummer: ',
    total: 'Summe',
  },
}

const PREFIX = 'virtual:formancy-firm-reports/'
/** Once resolved: `\0` marks it as one no file holds. The notices plugin is told each is this repository's own. */
export const REPORTS_MODULES: readonly string[] = Object.keys(FIRMS).map((name) => `\0${PREFIX}${name}`)

export function reportsSource(name: string): string {
  const reports = FIRMS[name]
  if (reports === undefined) throw new Error(`there is no firm ${JSON.stringify(name)}: ${Object.keys(FIRMS).join(', ')}`)
  const { assets } = reports.invoice
  const images = STARTER_IMAGES.filter((image) => assets.some(({ id, digest }) => id === image.asset && digest === image.digest))
  const encoded: EncodedReports = {
    ...reports,
    images: images.map(({ asset, digest, mediaType, bytes }) => ({ asset, digest, mediaType, base64: Buffer.from(bytes).toString('base64') })),
  }
  return `export default ${JSON.stringify(encoded)}\n`
}

export function firmReports(): Plugin {
  return {
    name: 'formancy-report:firm-reports',
    resolveId: (id) => (id.startsWith(PREFIX) ? `\0${id}` : undefined),
    load: (id) => (REPORTS_MODULES.includes(id) ? reportsSource(id.slice(PREFIX.length + 1)) : undefined),
  }
}
