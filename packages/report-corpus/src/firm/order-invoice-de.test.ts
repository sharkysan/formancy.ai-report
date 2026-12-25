import { diagnose } from '@formancy/report-core'
import { resolveReport } from '@formancy/report-runtime'
import type { ReportDefinition, ResolvedDocument } from '@formancy/report-runtime'
import { validateReport } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { starterImages } from '../starters/index.js'
import { CONTENTS_DE } from './contents.js'
import { OPEN_INVOICES_DE } from './open-invoices.js'
import { ORDER_DRAFT_DE, ORDER_E_INVOICE_DE, ORDER_INVOICE_DE, orderInvoiceDataDe } from './order-invoice-de.js'
import type { OrderLine } from './order-invoice.js'
import { TURNOVER_DE, TURNOVER_YEARS_DE } from './turnover.js'

/**
 * The invoices the page beside Formancy Data's live demo prints of an order
 * of the German firm: their amounts against the rule the demo's database
 * books the same order by (formancy.ai-data 0222), and what the e-invoice's
 * XML says against what the order holds. What they print is held on the PDF
 * by the renderer's `order-invoice-de.test.ts`.
 */
const resolved = (report: ReportDefinition, data = orderInvoiceDataDe()): ResolvedDocument => {
  const outcome = resolveReport(report, data, { mode: 'final', parameters: {}, images: starterImages, creationDate: '2026-12-01T08:00:00Z' })
  if (!outcome.ok) throw new Error(outcome.errors.map((error) => `${error.code} ${error.path}: ${error.message}`).join('; '))
  return outcome.document
}
/** What stands between an element's tags, for each of its name. */
const said = (xml: string, name: string): string[] =>
  [...xml.matchAll(new RegExp(`<ram:${name}(?: [^>]*)?>([^<]*)</ram:${name}>`, 'g'))].map((found) => found[1] ?? '')
const xmlOf = (data = orderInvoiceDataDe()): string => resolved(ORDER_E_INVOICE_DE, data).eInvoice?.xml ?? ''

/** What the demo's database books for a net in cents: 19 % of it to the cent, half up, and the two together (`order_invoiced`). */
const booked = (net: bigint): bigint => net + (net * 190n + 500n) / 1000n
const euros = (cents: bigint): string => `${String(cents / 100n)}.${String(cents % 100n).padStart(2, '0')}`
const one = (net: bigint, unit = 'Stk'): OrderLine[] => [
  { line_no: '1', description: 'Material', quantity: '1.00', unit, unit_price: euros(net), amount: euros(net) },
]
/** What the code that pays an ordinary invoice asks for, which writes no zero it need not: `EUR0.6`. */
function asked(document: ResolvedDocument): string {
  const [, whole = '', cents = ''] = /EUR(\d+)(?:\.(\d+))?/.exec(JSON.stringify(document)) ?? []
  return `${whole}.${cents.padEnd(2, '0')}`
}

describe('the German firm’s invoice of an order', () => {
  // The page says the invoice and the books are one number, whichever way
  // it is sent: nets on both sides of a half cent of tax, which are those
  // that end on 50 when they are taken by 19, and one of five figures.
  test('asks a business and a person for what the demo’s database books', () => {
    for (const net of [1n, 3n, 50n, 1_50n, 99_50n, 780_50n, 1_308_80n, 45_678_91n]) {
      const [business, person] = [xmlOf(orderInvoiceDataDe(one(net))), resolved(ORDER_INVOICE_DE, orderInvoiceDataDe(one(net), { to: 'person' }))]
      expect([net, said(business, 'GrandTotalAmount'), said(business, 'DuePayableAmount'), asked(person)]).toEqual([
        net,
        [euros(booked(net))],
        [euros(booked(net))],
        euros(booked(net)),
      ])
    }
  })

  // The buyer's software reads the XML and never the sheet: a unit coded as
  // another, a day left out or a name cut is an invoice for something else.
  test('says to a business’s software what the order says', () => {
    const xml = xmlOf()
    const { header = {}, detail = [] } = orderInvoiceDataDe()
    expect(said(xml, 'Name')).toEqual([...detail.map((line) => line['description']), 'Formancy Haustechnik GmbH', header['billing_name']])
    expect(said(xml, 'LineID')).toEqual(detail.map((line) => line['line_no']))
    expect(said(xml, 'BilledQuantity')).toEqual(detail.map((line) => line['quantity']))
    expect([...xml.matchAll(/unitCode="([^"]*)"/g)].map((found) => found[1])).toEqual(['HUR', 'LS', 'H87', 'MTR', 'LS'])
    expect([...xml.matchAll(/format="102">(\d{8})</g)].map((found) => found[1])).toEqual(['20260930', '20260921', '20261014'])
    expect(said(xml, 'PaymentReference')).toEqual([header['reference']])
    expect(said(xml, 'IBANID')).toEqual(['DE83012345670012345678'])
    expect(said(xml, 'RateApplicablePercent')).toEqual(Array(detail.length + 1).fill('19'))
  })

  // An e-invoice of an order nobody has invoiced would be a number in the
  // books of nobody; and a sheet that carries an account can be paid.
  test('is refused without a number, and has a draft that nobody can pay', () => {
    expect(() => xmlOf(orderInvoiceDataDe(undefined, { status: 'done' }))).toThrow('/eInvoice/number')
    const draft = resolved(ORDER_DRAFT_DE, orderInvoiceDataDe(undefined, { status: 'done' }))
    expect(draft.eInvoice).toBeUndefined()
    expect(JSON.stringify(draft)).toContain('Entwurf: noch nicht gestellt')
    expect(JSON.stringify(draft)).not.toMatch(/IBAN: |DE83|Rechnungsnummer|BCD/)
    // The same lines, and the same three totals by whatever name.
    const lines = (document: ResolvedDocument) => document.body.find((block) => block.kind === 'table')
    expect(lines(draft)).toEqual(lines(resolved(ORDER_E_INVOICE_DE)))
    const totals = (document: ResolvedDocument) => {
      const after = document.body.findIndex((block) => block.kind === 'table')
      return JSON.stringify(document.body.slice(after + 1, after + 5))
    }
    expect(totals(draft)).toContain('Rechnungsbetrag')
    expect(totals(draft)).toBe(totals(resolved(ORDER_INVOICE_DE)))
    expect(totals(draft)).toBe(totals(resolved(ORDER_E_INVOICE_DE)))
  })

  // Whoever has work done at home is to be told to keep its invoice; a
  // business is not, whose books are kept for longer anyway.
  test('tells a person at home, and no business, to keep it', () => {
    expect(JSON.stringify(resolved(ORDER_INVOICE_DE, orderInvoiceDataDe(undefined, { to: 'person' })))).toContain('zwei Jahre lang aufzubewahren')
    expect(JSON.stringify(resolved(ORDER_E_INVOICE_DE))).not.toContain('aufzubewahren')
  })
})

describe('the German firm’s sheets', () => {
  const sheets = [ORDER_E_INVOICE_DE, ORDER_INVOICE_DE, ORDER_DRAFT_DE, TURNOVER_DE, TURNOVER_YEARS_DE, OPEN_INVOICES_DE, CONTENTS_DE]

  // A report the Studio would show a problem in is no example of one.
  test.each(sheets.map((report) => [report.id, report] as const))('%s is a report with nothing to mend', (_id, report) => {
    expect(validateReport(report)).toMatchObject({ valid: true })
    expect(diagnose(report).filter(({ severity }) => severity === 'error')).toEqual([])
  })

  // Francs, or the Swiss word for the tax, on a German firm's sheet: the
  // lists are one text for both, and a word left in it is on both.
  test('say nothing of the Swiss firm, and are reports of their own', () => {
    for (const report of sheets) expect([report.id, /CHF|MWST|\bTotal\b|Zollikofen|strasse/.exec(JSON.stringify(report))?.[0]]).toEqual([report.id, undefined])
    expect(sheets.every(({ id, locale, translations }) => id.endsWith('-de') && locale === 'de-DE' && translations === undefined)).toBe(true)
  })
})
