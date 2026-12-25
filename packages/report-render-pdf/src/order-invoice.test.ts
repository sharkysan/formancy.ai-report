import { ORDER_INVOICE, orderInvoiceData, readCodes, readPdf, starterImages, verify, type OrderLine } from '@formancy/report-corpus'
import { resolveReport, type ResolvedDocument } from '@formancy/report-runtime'
import { describe, expect, test } from 'vitest'
import { renderPdf } from './node.js'
import { aboveSlip, fixtureOf, normalise, TIMEOUT } from './testing/documents.js'

/**
 * The invoice the page beside Formancy Data's live demo prints of an order,
 * proved on the PDF (0003): its lines and totals read back with PDF.js, its
 * code decoded by ZXing from the pixels (0020), and what both ask for one
 * amount. The amounts expected are worked out here from the lines, by the
 * rule the demo's database books an order with.
 */
const CREATED = '2026-12-01T08:00:00Z'
const cents = (amount: string): bigint => BigInt(amount.replace('.', ''))
const booked = (net: bigint): bigint => ((net + (net * 81n + 500n) / 1000n + 2n) / 5n) * 5n
/** Centimes as the slip prints them: a space between thousands, a point and two places. */
const slip = (centimes: bigint): string => `${centimes / 100n}.${String(centimes % 100n).padStart(2, '0')}`.replace(/\B(?=(\d{3})+\.)/g, ' ')
/** And as the page does, in the engine's own words for the locale. */
const francs = (centimes: bigint): string =>
  normalise(
    new Intl.NumberFormat('de-CH', { style: 'currency', currency: 'CHF' }).format(
      `${centimes / 100n}.${String(centimes % 100n).padStart(2, '0')}` as Intl.StringNumericLiteral,
    ),
  )

async function printed(lines?: readonly OrderLine[]) {
  const data = orderInvoiceData(lines)
  const outcome = resolveReport(ORDER_INVOICE, data, { mode: 'final', parameters: {}, images: starterImages, creationDate: CREATED })
  if (!outcome.ok) throw new Error(outcome.errors.map((error) => `${error.code} ${error.path}`).join('; '))
  const document: ResolvedDocument = outcome.document
  const bytes = await renderPdf(document, { maxPages: 10 })
  return { document, bytes, pdf: await readPdf(bytes), net: (data.detail ?? []).reduce((sum, line) => sum + cents(String(line['amount'])), 0n) }
}

describe('the invoice of an order', () => {
  // The one promise of the page: the paper, the code a phone reads and the
  // demo's books say one amount.
  test('prints its lines, and one amount on the page, on the slip and in the code', { timeout: TIMEOUT }, async () => {
    const { document, bytes, pdf, net } = await printed()
    expect(verify(fixtureOf('order-invoice', document, { minPagesExpected: 1, maxPagesExpected: 1 }), aboveSlip(pdf))).toEqual([])
    expect(pdf.pages).toHaveLength(1)
    const texts = pdf.pages[0]?.items.map((item) => normalise(item.text)) ?? []
    for (const said of ['Umwälzpumpe Heizkreis 25-60', 'Frau A. Gerber', 'Hotel Alpenblick AG', francs(net), francs(booked(net))])
      expect(texts.join('\n')).toContain(said)
    expect(texts.filter((text) => text === slip(booked(net)))).toHaveLength(2)
    const codes = await readCodes(bytes, 1)
    expect(codes).toHaveLength(1)
    const payload = codes[0]?.text.split('\n') ?? []
    expect(payload).toContain(slip(booked(net)).replaceAll(' ', ''))
    expect(payload).toContain('210000000003139471430009017')
    expect(payload).toContain('Rechnung R-2026-06905')
  })

  // The demo's largest orders run past a page; a slip that slid onto the
  // lines, or a line lost at the break, is an invoice nobody can pay.
  test('runs on to a second page with every line once, and its slip at the foot of the last', { timeout: TIMEOUT }, async () => {
    const lines = Array.from({ length: 42 }, (_, at): OrderLine => {
      const quantity = 100n + BigInt(at) * 25n
      const price = 1235n + BigInt(at) * 5n
      const money = (value: bigint) => `${value / 100n}.${String(value % 100n).padStart(2, '0')}`
      return {
        // From 101, so that a line's number is a text the page prints once, which is how the corpus's check knows a row.
        line_no: String(at + 101),
        description: `Material Position ${String(at + 1)}`,
        quantity: money(quantity),
        unit: 'Stk',
        unit_price: money(price),
        amount: money((quantity * price + 50n) / 100n),
      }
    })
    const { document, bytes, pdf, net } = await printed(lines)
    expect(verify(fixtureOf('order-invoice-long', document, { minPagesExpected: 2, maxPagesExpected: 3 }), aboveSlip(pdf))).toEqual([])
    expect(pdf.pages.length).toBeGreaterThan(1)
    const codes = await readCodes(bytes, pdf.pages.length)
    expect(codes.map((code) => code.text.split('\n').includes(slip(booked(net)).replaceAll(' ', '')))).toEqual([true])
  })
})
