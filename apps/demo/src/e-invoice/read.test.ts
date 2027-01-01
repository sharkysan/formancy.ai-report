// @vitest-environment node
import { ORDER_E_INVOICE_DE, orderInvoiceDataDe, starterImages } from '@formancy/report-corpus'
import { resolveReport } from '@formancy/report-runtime'
import { describe, expect, test } from 'vitest'
import { indented } from './data-sheet.js'
import { dueIn, readInvoice, readXml } from './read.js'

/** The reader of an e-invoice's file, over the XML the runtime writes of an order: what it says is what the order holds, and a file it cannot read is said to be one. */
const xmlOf = (header: Readonly<Record<string, string>> = {}): string => {
  const data = orderInvoiceDataDe()
  const outcome = resolveReport(
    ORDER_E_INVOICE_DE,
    { ...data, header: { ...data.header, ...header } },
    {
      mode: 'final',
      parameters: {},
      images: starterImages,
      creationDate: '2026-12-01T08:00:00Z',
    },
  )
  if (!outcome.ok) throw new Error(outcome.errors.map(({ code, path, message }) => `${code} ${path}: ${message}`).join('; '))
  if (outcome.document.eInvoice === undefined) throw new Error('the order gives no e-invoice')
  return outcome.document.eInvoice.xml
}

describe('an e-invoice’s file', () => {
  // The page says that these are the customer's software's figures: one read
  // from another element than its own, or from the order, is a figure nobody
  // is sent.
  test('is read by its terms, each at its own place', () => {
    const { header = {}, detail = [] } = orderInvoiceDataDe()
    expect(readInvoice(xmlOf())).toEqual({
      number: header['invoice_no'],
      issued: header['invoiced_on'],
      delivered: header['performed_on'],
      due: header['due_on'],
      seller: { name: 'Formancy Haustechnik GmbH', street: 'Industriestraße 7', postcode: '50735', city: 'Köln', vatId: 'DE123456789' },
      buyer: {
        name: header['billing_name'],
        street: header['billing_street'],
        postcode: header['billing_postcode'],
        city: header['billing_city'],
        vatId: undefined,
      },
      lines: detail.map((line, at) => ({
        id: line['line_no'],
        name: line['description'],
        quantity: line['quantity'],
        unit: ['HUR', 'LS', 'H87', 'MTR', 'LS'][at],
        price: line['unit_price'],
        amount: line['amount'],
        vat: '19',
      })),
      net: '807.95',
      taxes: [{ rate: '19', basis: '807.95', amount: '153.51' }],
      total: '961.46',
      payable: '961.46',
      iban: 'DE83012345670012345678',
      bic: 'FMNCDEF0XXX',
      reference: header['reference'],
    })
    expect(dueIn(xmlOf())).toBe('961.46')
  })

  // "Müller &amp; Söhne" in a customer's own name is the first thing they see.
  test('is read with its signs as they were written', () => {
    const name = 'Müller & Söhne <"Bad" & \'Heizung\'>'
    expect(readInvoice(xmlOf({ billing_name: name })).buyer.name).toBe(name)
    expect(readXml('<a:b c="1 &lt; 2">&#x20AC;&#8364;&amp;amp;</a:b>')).toEqual({ name: 'b', attributes: { c: '1 < 2' }, text: '€€&amp;', children: [] })
    expect(readXml('<a>&#x110000;&#xD800;</a>').text).toBe('&#x110000;&#xD800;')
  })

  // Half a file shown as a whole one would be an invoice with half its lines.
  test.each([
    ['<a><b></a>', 'closes a where b is open'],
    ['<a><b></b>', 'ends before its last element does'],
    ['', 'ends before its last element does'],
    ['</a>', 'closes a where nothing is open'],
  ])('is refused where it is %s', (xml, says) => {
    expect(() => readXml(xml)).toThrow(says)
  })

  test('is refused where a term is missing, by its place', () => {
    expect(() => readInvoice(xmlOf().replace(/<ram:BICID>[^<]*<\/ram:BICID>/, ''))).toThrow('PayeeSpecifiedCreditorFinancialInstitution/BICID')
  })

  // What is shown in its own words is the file, laid out: nothing of it is
  // added, dropped or moved.
  test('is laid out an element a line, and is the file still', () => {
    const xml = xmlOf()
    const shown = indented(xml)
    expect(shown.replaceAll(/\n\s*/g, '')).toBe(xml.replaceAll(/>\s*</g, '><').trim())
    expect(shown.split('\n').length).toBeGreaterThan(100)
    expect(shown).toMatch(/\n {6}<ram:ID>|\n {4}<ram:ID>/)
    expect(shown.split('\n').at(-1)).toBe('</rsm:CrossIndustryInvoice>')
  })
})
