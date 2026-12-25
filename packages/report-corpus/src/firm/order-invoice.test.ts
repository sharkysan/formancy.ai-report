import { resolveReport } from '@formancy/report-runtime'
import type { ResolvedDocument } from '@formancy/report-runtime'
import { describe, expect, test } from 'vitest'
import { starterImages } from '../starters/index.js'
import { ORDER_DRAFT, ORDER_INVOICE, orderInvoiceData, type OrderLine } from './order-invoice.js'

/**
 * The invoice the page beside Formancy Data's live demo prints of an order:
 * its amounts against the rule the demo's database books the same order by.
 * What it prints is held on the PDF by the renderer's `order-invoice.test.ts`.
 */
const resolved = (lines?: readonly OrderLine[], order?: Parameters<typeof orderInvoiceData>[1]): ResolvedDocument => {
  const outcome = resolveReport(ORDER_INVOICE, orderInvoiceData(lines, order), {
    mode: 'final',
    parameters: {},
    images: starterImages,
    creationDate: '2026-12-01T08:00:00Z',
  })
  if (!outcome.ok) throw new Error(outcome.errors.map((error) => `${error.code} ${error.path}: ${error.message}`).join('; '))
  return outcome.document
}

/** What the demo's database books for a net in centimes: the tax to the centime, then the whole to five (formancy.ai-data 0215, `order_invoiced`). */
const booked = (net: bigint): bigint => {
  const gross = net + (net * 81n + 500n) / 1000n
  return ((gross + 2n) / 5n) * 5n
}
const francs = (centimes: bigint): string => `${centimes / 100n}.${String(centimes % 100n).padStart(2, '0')}`
const one = (net: bigint): OrderLine[] => [
  { line_no: '1', description: 'Material', quantity: '1.00', unit: 'Stk', unit_price: francs(net), amount: francs(net) },
]

describe('the invoice of an order', () => {
  // The page says the invoice and the books are one number. Rounded from the
  // exact product or from the centime, they part only near a half: twenty
  // thousand sums in a row hold every remainder the two roundings can meet.
  test('asks for what the demo’s database books, whatever the sum', () => {
    for (let net = 1n; net <= 20_000n; net += 1n) {
      const once = ((net * 1081n + 2500n) / 5000n) * 5n
      if (once !== booked(net)) throw new Error(`${String(net)} centimes net: ${String(once)} here, ${String(booked(net))} there`)
    }
    // And the report does round so: at sums on either side of a half.
    for (const net of [3n, 7n, 1_25n, 1_48n, 99_99n, 1_324_66n, 45_678_91n]) {
      expect([net, resolved(one(net)).paymentPart?.amount?.replaceAll(/\s/g, '')]).toEqual([net, francs(booked(net))])
    }
  })

  // A letter with an empty line in its address, or "null", where nobody is named.
  test('leaves the contact’s line out where the order names none', () => {
    const said = (document: ResolvedDocument) => JSON.stringify(document)
    expect(said(resolved())).toContain('Frau A. Gerber')
    expect(said(resolved(undefined, { contact: null }))).not.toMatch(/Gerber|null/)
  })

  // An invoice printed of an order nobody has invoiced has no number, and a
  // slip that names none is paid for nothing anybody can find.
  test('is refused for an order that is not invoiced', () => {
    expect(() => resolved(undefined, { status: 'done' })).toThrow('no-qr-value /paymentPart/message/1')
    expect(JSON.stringify(resolved())).not.toContain('Entwurf')
  })

  // Whoever holds a sheet with a payment part can pay it, and a number on a
  // sheet nobody sent is a gap in the books once the sheet is thrown away.
  test('has a draft that nobody can pay, with no number, of the same lines and total', () => {
    const outcome = resolveReport(ORDER_DRAFT, orderInvoiceData(undefined, { status: 'done' }), {
      mode: 'final',
      parameters: {},
      images: starterImages,
      creationDate: '2026-12-01T08:00:00Z',
    })
    if (!outcome.ok) throw new Error(outcome.errors.map((error) => `${error.code} ${error.path}: ${error.message}`).join('; '))
    const draft = JSON.stringify(outcome.document)
    expect(outcome.document.paymentPart).toBeUndefined()
    expect(draft).toContain('Entwurf: noch nicht gestellt')
    for (const absent of ['Nummer: ', 'Bitte bezahlen']) expect([absent, draft.includes(absent)]).toEqual([absent, false])
    const table = (document: ResolvedDocument) => document.body.find((block) => block.kind === 'table')
    expect(table(outcome.document)).toEqual(table(resolved()))
  })
})
