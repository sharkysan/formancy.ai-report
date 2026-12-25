import {
  CONTENTS_DE,
  contentsData,
  OPEN_INVOICES_DE,
  OPEN_INVOICES_PARAMETERS,
  openInvoices,
  openInvoicesData,
  ORDER_DRAFT_DE,
  ORDER_E_INVOICE_DE,
  ORDER_INVOICE_DE,
  orderInvoiceDataDe,
  readCodes,
  readPdf,
  readPdfObjects,
  starterImages,
  TURNOVER_DE,
  TURNOVER_PARAMETERS,
  TURNOVER_YEARS_DE,
  turnoverData,
  turnoverYearsData,
  verify,
  type OrderLine,
} from '@formancy/report-corpus'
import { resolveReport } from '@formancy/report-runtime'
import type { ReportData, ReportDefinition } from '@formancy/report-runtime'
import { describe, expect, test } from 'vitest'
import { renderPdf } from './node.js'
import { fixtureOf, normalise, TIMEOUT } from './testing/documents.js'

/**
 * The sheets of the live demo's German firm, proved on the PDF (0003): an
 * order's lines and totals read back with PDF.js, the code that pays it
 * decoded by ZXing from the pixels (0020), and the file an e-invoice carries
 * read with pdf-lib (0031). What each asks for is worked out here from the
 * lines, by the rule the demo's database books an order with.
 */
const cents = (amount: string): bigint => BigInt(amount.replace('.', ''))
const digits = (value: bigint): string => `${value / 100n}.${String(value % 100n).padStart(2, '0')}`
const booked = (net: bigint): bigint => net + (net * 190n + 500n) / 1000n
/** Cents as the page writes them, in the engine's own words for the locale. */
const euros = (value: bigint): string =>
  normalise(new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(digits(value) as Intl.StringNumericLiteral))

async function printed(report: ReportDefinition, data: ReportData, parameters: Readonly<Record<string, string>> = {}) {
  const outcome = resolveReport(report, data, { mode: 'final', parameters, images: starterImages, creationDate: '2026-12-01T08:00:00Z' })
  if (!outcome.ok) throw new Error(outcome.errors.map((error) => `${error.code} ${error.path}: ${error.message}`).join('; '))
  const bytes = await renderPdf(outcome.document, { maxPages: 10 })
  const pdf = await readPdf(bytes)
  return { document: outcome.document, bytes, pdf, texts: pdf.pages.flatMap((page) => page.items.map((item) => normalise(item.text))).join('\n') }
}
/** The order's own lines, numbered from 101. */
const numbered = (orderInvoiceDataDe().detail ?? []).map((line, at) => ({ ...line, line_no: String(at + 101) })) as unknown as readonly OrderLine[]
const netOf = ({ detail = [] }: ReportData): bigint => detail.reduce((sum, line) => sum + cents(String(line['amount'])), 0n)

describe('the German firm’s invoice of an order', () => {
  // The page's one promise, for whichever customer: the paper, the code a
  // phone reads, the file a business's software reads and the demo's books
  // say one amount.
  test.each([
    ['a business', ORDER_E_INVOICE_DE, 'business', 'Hotel Rheinblick GmbH'],
    ['a person at home', ORDER_INVOICE_DE, 'person', 'Erika Mustermann'],
  ] as const)('to %s prints its lines, and one amount on the page, in the code and in its file', { timeout: TIMEOUT }, async (_who, report, to, name) => {
    // From 101, so that a line's number is a text the page prints once, which is how the corpus's check knows a row: the notice to a person cites a law's "Abs. 1 Satz 5".
    const data = orderInvoiceDataDe(numbered, { to })
    const { document, bytes, pdf, texts } = await printed(report, data)
    expect(verify(fixtureOf(report.id, document, { minPagesExpected: 1, maxPagesExpected: 1 }), pdf)).toEqual([])
    const [net, due] = [netOf(data), booked(netOf(data))]
    for (const said of [name, 'Umwälzpumpe DN 25', 'Leistungsdatum: 21.09.2026', euros(net), euros(due - net), euros(due)]) expect(texts).toContain(said)
    const codes = await readCodes(bytes, 1)
    expect(codes).toHaveLength(1)
    const payload = codes[0]?.text.split('\n') ?? []
    expect(payload).toEqual(expect.arrayContaining([`EUR${digits(due)}`, 'DE83012345670012345678', 'RF921163006785']))
    const { embeddedFiles } = await readPdfObjects(bytes)
    expect(embeddedFiles.map((file) => file.name)).toEqual(to === 'business' ? ['factur-x.xml'] : [])
    const xml = Buffer.from(embeddedFiles[0]?.specification.embedded?.bytes ?? []).toString('utf8')
    expect(xml).toBe(document.eInvoice?.xml ?? '')
    if (to === 'business') expect(xml).toContain(`<ram:DuePayableAmount>${digits(due)}</ram:DuePayableAmount>`)
  })

  // The demo's largest orders run past a page: a line lost at the break is
  // in the XML and not on the sheet, which is two invoices.
  test('runs on to a second page with every line once, as its file has them', { timeout: TIMEOUT }, async () => {
    const lines = Array.from({ length: 42 }, (_, at): OrderLine => {
      const [quantity, price] = [100n + BigInt(at) * 25n, 1235n + BigInt(at) * 5n]
      return {
        line_no: String(at + 101),
        description: `Material Position ${String(at + 1)}`,
        quantity: digits(quantity),
        unit: 'Stk',
        unit_price: digits(price),
        amount: digits((quantity * price + 50n) / 100n),
      }
    })
    const { document, pdf } = await printed(ORDER_E_INVOICE_DE, orderInvoiceDataDe(lines))
    expect(verify(fixtureOf('order-e-invoice-long', document, { minPagesExpected: 2, maxPagesExpected: 3 }), pdf)).toEqual([])
    expect(document.eInvoice?.xml.match(/<ram:IncludedSupplyChainTradeLineItem>/g)).toHaveLength(42)
  })

  // Whoever holds a sheet with an account and a code can pay it.
  test('has a draft without a number, an account or a code, that comes to the same', { timeout: TIMEOUT }, async () => {
    const data = orderInvoiceDataDe(undefined, { status: 'done' })
    const { document, bytes, pdf, texts } = await printed(ORDER_DRAFT_DE, data)
    expect(verify(fixtureOf('order-draft-de', document, { minPagesExpected: 1, maxPagesExpected: 1 }), pdf)).toEqual([])
    expect(texts).toContain('Entwurf: noch nicht gestellt')
    expect(texts).toContain(euros(booked(netOf(data))))
    expect(texts).not.toMatch(/Rechnungsnummer|IBAN|R-2026/)
    expect(await readCodes(bytes, 1)).toEqual([])
  })
})

describe('the German firm’s lists', () => {
  const LISTS: ReadonlyArray<readonly [ReportDefinition, ReportData, Readonly<Record<string, string>>]> = [
    [TURNOVER_DE, turnoverData(), TURNOVER_PARAMETERS],
    [TURNOVER_YEARS_DE, turnoverYearsData(), {}],
    [OPEN_INVOICES_DE, openInvoicesData(openInvoices(40)), OPEN_INVOICES_PARAMETERS],
    [CONTENTS_DE, contentsData(), {}],
  ]

  // "ohne Umsatzsteuer" is longer than the "ohne MWST" the sheets were laid
  // out with, and an amount in euro ends where the franc's began.
  test('print whole, in euro', { timeout: 2 * TIMEOUT }, async () => {
    for (const [report, data, parameters] of LISTS) {
      const { document, pdf, texts } = await printed(report, data, parameters)
      expect([report.id, verify(fixtureOf(report.id, document, { minPagesExpected: 1, maxPagesExpected: 3 }), pdf)]).toEqual([report.id, []])
      expect([report.id, /CHF|MWST|\bTotal\b|Haustechnik AG/.exec(texts)?.[0]]).toEqual([report.id, undefined])
      expect(texts).toContain('Formancy Haustechnik GmbH')
    }
  })
})
