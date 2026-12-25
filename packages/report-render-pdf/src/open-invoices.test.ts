import {
  OPEN_INVOICES,
  OPEN_INVOICES_PARAMETERS,
  openInvoices,
  openInvoicesData,
  readPdf,
  starterImages,
  verify,
  type OpenInvoice,
} from '@formancy/report-corpus'
import { resolveReport } from '@formancy/report-runtime'
import { describe, expect, test } from 'vitest'
import { renderPdf } from './node.js'
import { fixtureOf, normalise, TIMEOUT } from './testing/documents.js'

/**
 * What the live demo's firm is owed, proved on the PDF (0003): every invoice
 * once, in the table its day puts it in, over as many pages as they need,
 * and each table's total worked out here from its rows.
 */
const cents = (amount: string): bigint => BigInt(amount.replace('.', ''))
const francs = (rows: readonly OpenInvoice[]): string => {
  const value = rows.reduce((sum, row) => sum + cents(row.open_amount), 0n)
  const digits = `${value / 100n}.${String(value % 100n).padStart(2, '0')}` as Intl.StringNumericLiteral
  return normalise(new Intl.NumberFormat('de-CH', { style: 'currency', currency: 'CHF' }).format(digits))
}

async function printed(rows: readonly OpenInvoice[], pages: readonly [least: number, most: number]) {
  const outcome = resolveReport(OPEN_INVOICES, openInvoicesData(rows), {
    mode: 'final',
    parameters: OPEN_INVOICES_PARAMETERS,
    images: starterImages,
    creationDate: '2026-12-25T08:00:00Z',
  })
  if (!outcome.ok) throw new Error(outcome.errors.map((error) => `${error.code} ${error.path}: ${error.message}`).join('; '))
  const pdf = await readPdf(await renderPdf(outcome.document, { maxPages: 12 }))
  expect(verify(fixtureOf('open-invoices', outcome.document, { minPagesExpected: pages[0], maxPagesExpected: pages[1] }), pdf)).toEqual([])
  return pdf.pages.flatMap((page) => page.items.map((item) => normalise(item.text)))
}

describe('what the firm is owed', () => {
  // An invoice due on the report's own day is not late; one on the wrong side
  // is a reminder to somebody who owes nothing yet.
  test('prints each invoice once, in the table its day puts it in, each with its total', { timeout: TIMEOUT }, async () => {
    const rows = openInvoices()
    const late = rows.filter((row) => row.due_on < OPEN_INVOICES_PARAMETERS.as_of)
    const rest = rows.filter((row) => row.due_on >= OPEN_INVOICES_PARAMETERS.as_of)
    expect([late.length > 20, rest.length > 20, rest.some((row) => row.due_on === OPEN_INVOICES_PARAMETERS.as_of)]).toEqual([true, true, true])
    const texts = await printed(rows, [3, 8])
    for (const total of [francs(late), francs(rest), francs(rows)]) expect(texts.join('\n')).toContain(total)
    const at = (said: string) => texts.findIndex((text) => text === said)
    for (const row of late) expect(at(row.invoice_no)).toBeLessThan(at('Noch nicht fällig'))
    for (const row of rest) expect(at(row.invoice_no)).toBeGreaterThan(at('Noch nicht fällig'))
  })

  // A firm nobody owes anything late: a heading over nothing would read as a fault.
  test('says that nothing is overdue where nothing is', { timeout: TIMEOUT }, async () => {
    const texts = await printed(
      openInvoices(12).map((row) => ({ ...row, due_on: '2026-10-15' })),
      [1, 1],
    )
    expect(texts).toContain('Nichts ist überfällig.')
  })
})
