/**
 * Where a print style is named, so that a list of styles can say how many
 * places wear it and jump there. A date format's `style` is a date's, never
 * a print style, and a walk that counted every `style` would say the
 * invoice's `address` is used six times.
 */
import { emptyReport } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { editorText } from './text.js'
import { reportLabels } from './labels.js'
import { styleUses, usesOf } from './style-uses.js'

const t = editorText('en')

const header = (field: string) => ({ dataset: 'header' as const, field })
const detail = (field: string) => ({ dataset: 'detail' as const, field })

/** An invoice-shaped report: `address` on three texts, a date format whose style is `medium` and `long`, and table places. */
function invoiceLike(): ReportDefinition {
  return {
    ...emptyReport('invoice', 'Invoice', 'en'),
    styles: [
      { id: 'title', size: 16, bold: true },
      { id: 'address', size: 10 },
      { id: 'grand', size: 10.5, bold: true },
      { id: 'sender', size: 8, color: '#555555' },
      { id: 'heading', size: 9, bold: true },
      { id: 'negative', color: '#aa0000' },
    ],
    datasets: {
      header: {
        id: 'invoice',
        fields: [
          { id: 'customer', type: 'string', label: 'Customer', nullable: false },
          { id: 'street', type: 'string', label: 'Street', nullable: false },
          { id: 'buildingNumber', type: 'string', label: 'Building number', nullable: false },
          { id: 'postcode', type: 'string', label: 'Postcode', nullable: false },
          { id: 'city', type: 'string', label: 'Town', nullable: false },
          { id: 'issuedOn', type: 'date', label: 'Date', nullable: false },
        ],
      },
      detail: {
        id: 'invoice-lines',
        fields: [{ id: 'amount', type: 'decimal', label: 'Amount', nullable: false, scale: 2 }],
      },
    },
    regions: {
      reportHeader: [
        { id: 'customer', kind: 'text', style: 'address', content: [{ kind: 'field', field: header('customer') }] },
        {
          id: 'street',
          kind: 'text',
          style: 'address',
          content: [
            { kind: 'field', field: header('street') },
            { kind: 'text', text: ' ' },
            { kind: 'field', field: header('buildingNumber') },
          ],
        },
        {
          id: 'city',
          kind: 'text',
          style: 'address',
          content: [
            { kind: 'field', field: header('postcode') },
            { kind: 'text', text: ' ' },
            { kind: 'field', field: header('city') },
          ],
        },
        {
          id: 'issued',
          kind: 'text',
          content: [{ kind: 'field', field: header('issuedOn'), format: { kind: 'date', style: 'medium' } }],
        },
        { id: 'title', kind: 'text', style: 'title', content: [{ kind: 'text', text: 'Invoice' }] },
      ],
      pageHeader: [],
      body: [
        {
          id: 'lines',
          kind: 'table',
          dataset: 'detail',
          headerStyle: 'heading',
          columns: [
            {
              id: 'amount',
              header: 'Amount',
              width: 'fill',
              align: 'right',
              value: { kind: 'field', field: detail('amount') },
              styleWhen: [{ when: { cel: 'dec(row.amount) < dec("0")' }, style: 'negative' }],
            },
          ],
          totals: [{ cells: [{ column: 'amount', value: { kind: 'text', text: 'Total' } }], style: 'grand' }],
          emptyText: 'No rows.',
          repeatHeader: true,
        },
      ],
      pageFooter: [],
      summary: [],
    },
  }
}

describe('where a print style is named', () => {
  // A date format's `style` is short, medium or long: counting every
  // property named style would say the invoice's address is used in more
  // places than wear it, and a jump would land on a date.
  test('does not count a date format as a print style', () => {
    const report = invoiceLike()
    expect(usesOf(report, 'medium', t, reportLabels(report, t))).toEqual([])
    expect(usesOf(report, 'long', t, reportLabels(report, t))).toEqual([])
    expect(styleUses(report).some((use) => use.style === 'medium' || use.style === 'long')).toBe(false)
  })

  // Changing the invoice's address style changes three lines. A count
  // that missed one would hide a place that still prints the old look.
  test('finds the invoice address at its three texts', () => {
    const report = invoiceLike()
    const uses = usesOf(report, 'address', t, reportLabels(report, t))
    expect(uses.map((use) => use.selection)).toEqual([{ id: 'customer' }, { id: 'street' }, { id: 'city' }])
    expect(uses.map((use) => use.label)).toEqual(['[Customer]', '[Street] [Building number]', '[Postcode] [Town]'])
  })

  // A table names a style on its heading, a column's rule, and a total
  // row. Missing one would let a delete leave a report the session refuses.
  test('finds a table heading, a column rule and a total row', () => {
    const report = invoiceLike()
    expect(usesOf(report, 'heading', t, reportLabels(report, t)).map((use) => use.selection)).toEqual([{ id: 'lines' }])
    expect(usesOf(report, 'negative', t, reportLabels(report, t)).map((use) => use.selection)).toEqual([{ id: 'lines', column: 'amount' }])
    expect(usesOf(report, 'grand', t, reportLabels(report, t)).map((use) => use.selection)).toEqual([{ id: 'lines' }])
  })
})
