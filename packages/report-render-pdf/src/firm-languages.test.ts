import {
  CONTENTS,
  contentsData,
  OPEN_INVOICES,
  OPEN_INVOICES_PARAMETERS,
  openInvoices,
  openInvoicesData,
  ORDER_DRAFT,
  ORDER_INVOICE,
  orderInvoiceData,
  readPdf,
  starterImages,
  TURNOVER,
  TURNOVER_PARAMETERS,
  TURNOVER_YEARS,
  turnoverData,
  turnoverYearsData,
  verify,
} from '@formancy/report-corpus'
import { resolveReport } from '@formancy/report-runtime'
import type { ReportData, ReportDefinition } from '@formancy/report-runtime'
import { describe, expect, test } from 'vitest'
import { renderPdf } from './node.js'
import { aboveSlip, fixtureOf, normalise, TIMEOUT } from './testing/documents.js'

/**
 * The demo firm's sheets in the three languages beside their German, proved
 * on the PDF (0003). A French column header or chart title is longer than the
 * German the sheet was laid out in, and what does not fit is refused: found
 * here, and not by whoever opens the French page.
 */
const SHEETS: ReadonlyArray<readonly [ReportDefinition, ReportData, Readonly<Record<string, string>>]> = [
  [ORDER_INVOICE, orderInvoiceData(), {}],
  [ORDER_DRAFT, orderInvoiceData(undefined, { status: 'done' }), {}],
  [TURNOVER, turnoverData(), TURNOVER_PARAMETERS],
  [TURNOVER_YEARS, turnoverYearsData(), {}],
  [OPEN_INVOICES, openInvoicesData(openInvoices(40)), OPEN_INVOICES_PARAMETERS],
  [CONTENTS, contentsData(), {}],
]

describe('the demo firm’s sheets', () => {
  test.each(['fr-CH', 'it-CH', 'en-CH'])('print whole in %s, with no word of the German left', { timeout: 2 * TIMEOUT }, async (locale) => {
    for (const [report, data, parameters] of SHEETS) {
      const outcome = resolveReport(report, data, { mode: 'final', locale, parameters, images: starterImages, creationDate: '2026-12-25T08:00:00Z' })
      if (!outcome.ok) throw new Error(outcome.errors.map((error) => `${error.code} ${error.path}: ${error.message}`).join('; '))
      const pdf = await readPdf(await renderPdf(outcome.document, { maxPages: 5 }))
      const sheet = outcome.document.paymentPart === undefined ? pdf : aboveSlip(pdf)
      expect([report.id, verify(fixtureOf(report.id, outcome.document, { minPagesExpected: 1, maxPagesExpected: 3 }), sheet)]).toEqual([report.id, []])
      const runs = pdf.pages.flatMap((page) => page.items.map((item) => normalise(item.text).trim()))
      const { words = [] } = report.translations?.find((translation) => translation.locale === locale) ?? {}
      expect(words.length).toBeGreaterThan(5)
      const german = words.filter(({ word, text }) => word !== text && !words.some((other) => other.text.includes(word.trim()))).map(({ word }) => word.trim())
      expect([report.id, runs.filter((run) => german.includes(run))]).toEqual([report.id, []])
    }
  })
})
