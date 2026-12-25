import {
  CONTENTS,
  contentsData,
  readPdf,
  starterImages,
  TURNOVER,
  TURNOVER_PARAMETERS,
  TURNOVER_YEARS,
  turnoverData,
  turnoverYearsData,
  verify,
} from '@formancy/report-corpus'
import { resolveReport, type ReportData, type ReportDefinition } from '@formancy/report-runtime'
import { describe, expect, test } from 'vitest'
import { renderPdf } from './node.js'
import { fixtureOf, normalise, TIMEOUT } from './testing/documents.js'

/**
 * The year's turnover of the live demo's firm, proved on the PDF (0003): its
 * bars, slices and table are held to the resolved document by the corpus's
 * checks (0058), and what they add up to is worked out here from the rows.
 */
const rows = () => [...(turnoverData().detail ?? [])]
const cents = (amount: unknown): bigint => BigInt(String(amount).replace('.', ''))
const sum = (amounts: readonly unknown[]): bigint => amounts.reduce<bigint>((total, amount) => total + cents(amount), 0n)
const francs = (value: bigint): string =>
  normalise(
    new Intl.NumberFormat('de-CH', { style: 'currency', currency: 'CHF' }).format(
      `${value / 100n}.${String(value % 100n).padStart(2, '0')}` as Intl.StringNumericLiteral,
    ),
  )

async function printed(report: ReportDefinition, data: ReportData, parameters: Readonly<Record<string, string>>, most = 1) {
  const outcome = resolveReport(report, data, { mode: 'final', parameters, images: starterImages, creationDate: '2026-12-25T08:00:00Z' })
  if (!outcome.ok) throw new Error(outcome.errors.map((error) => `${error.code} ${error.path}: ${error.message}`).join('; '))
  const pdf = await readPdf(await renderPdf(outcome.document, { maxPages: 5 }))
  expect(verify(fixtureOf(report.id, outcome.document, { minPagesExpected: 1, maxPagesExpected: most }), pdf)).toEqual([])
  return normalise(pdf.pages.flatMap((page) => page.items.map((item) => item.text)).join('\n'))
}

describe('the firm’s turnover', () => {
  // A page that shows a year in one chart and a month in one table is read as
  // one set of books: the year's total and the month's are the rows' own.
  test('prints the year and one month of it, each at what its rows come to', { timeout: TIMEOUT }, async () => {
    const texts = await printed(TURNOVER, turnoverData(), TURNOVER_PARAMETERS, 2)
    expect(texts).toContain(francs(sum(rows().map((row) => row['amount']))))
    expect(texts).toContain(francs(sum(rows().flatMap((row) => (row['month'] === TURNOVER_PARAMETERS.month ? [row['amount']] : [])))))
  })

  // A visitor rights a quantity and prints again: what the demo promises is
  // that the paper says so.
  test('prints another total once a month’s row has changed', { timeout: TIMEOUT }, async () => {
    const changed = rows().map((row, at) => (at === rows().length - 1 ? { ...row, amount: '99999.95' } : row))
    const texts = await printed(TURNOVER, { ...turnoverData(), detail: changed }, TURNOVER_PARAMETERS, 2)
    expect(texts).toContain(francs(99_999_95n))
    expect(texts).toContain(francs(sum(changed.map((row) => row['amount']))))
    expect(texts).not.toContain(francs(sum(rows().map((row) => row['amount']))))
  })

  // Five bars whose heights nobody can check are a picture; each year's
  // months stand under them, and come to what its bar says.
  test('prints five business years, each with its months and their total', { timeout: TIMEOUT }, async () => {
    const data = turnoverYearsData()
    const texts = await printed(TURNOVER_YEARS, data, {}, 4)
    const years = new Set((data.detail ?? []).map((row) => String(row['business_year'])))
    expect([...years]).toEqual(['2021/22', '2022/23', '2023/24', '2024/25', '2025/26'])
    for (const year of years) {
      expect(texts).toContain(`Total ${year}`)
      expect(texts).toContain(francs(sum((data.detail ?? []).flatMap((row) => (row['business_year'] === year ? [row['amount']] : [])))))
    }
  })

  // The number of rows is the database's own count: the sheet adds it up and types none.
  test('prints what the database holds, table by table', { timeout: TIMEOUT }, async () => {
    const texts = await printed(CONTENTS, contentsData(), {})
    for (const said of ['Auftragspositionen', "34'870", "42'770"]) expect(texts).toContain(said)
  })
})
