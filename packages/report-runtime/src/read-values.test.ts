import { emptyReport } from '@formancy/report-spec'
import type { Inline, ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import type { ReportData } from './data.js'
import { readTexts } from './read-texts.js'
import { readValues } from './read-values.js'

/**
 * What each value a text may print reads as for one data set (0120): for an
 * editor to notice that a person typed one of them, and to put the value
 * there that prints the very same.
 */

const total: Inline = { kind: 'aggregate', aggregate: 'total', over: 'report', format: { kind: 'currency', currency: { kind: 'code', code: 'CHF' }, scale: 2 } }
const blank = emptyReport('offer', 'Offer', 'de-CH')
const report: ReportDefinition = {
  ...blank,
  datasets: {
    header: {
      id: 'offer',
      fields: [
        { id: 'customer', type: 'string', label: 'Kunde', nullable: false },
        { id: 'until', type: 'date', label: 'Gültig bis', nullable: true },
        { id: 'area', type: 'decimal', label: 'Fläche', nullable: false, scale: 1 },
        { id: 'mark', type: 'image', label: 'Zeichen', nullable: true },
      ],
    },
    detail: { id: 'lines', fields: [{ id: 'amount', type: 'decimal', label: 'Betrag', nullable: false, scale: 2 }] },
  },
  parameters: [{ id: 'place', type: 'string', label: 'Ort', required: true }],
  aggregates: [{ id: 'total', fn: 'sum', of: { kind: 'field', field: { dataset: 'detail', field: 'amount' } } }],
  regions: { ...blank.regions, body: [{ id: 'pay', kind: 'text', content: [{ kind: 'text', text: 'Zu bezahlen: ' }, total] }] },
}
const data = (header: Record<string, unknown> = {}): ReportData => ({
  header: { customer: 'Mia Frei', until: '2027-01-31', area: '1234.5', mark: null, ...header },
  detail: [{ amount: '1310.38' }, { amount: '106.14' }],
  completeness: { complete: true, captured: 2 },
  consistency: 'host-captured',
})
const OPTIONS = { creationDate: '2026-12-24T08:00:00Z', parameters: { place: 'Bern' } } as const
const read = (definition = report, given = data(), options: Parameters<typeof readValues>[2] = OPTIONS) => readValues(definition, given, options)

describe('the values a text may print, for one data set', () => {
  // A person types a date as they write it, 31. Januar 2027, or as the
  // letter beside them has it, 31.01.2027: each is the date, in one of the
  // styles it prints in.
  test('are the header’s fields and the parameters, each in the formats its type prints in', () => {
    const texts = (field: string): string[] => read().flatMap(({ run, text }) => (run.kind === 'field' && run.field.field === field ? [text] : []))
    expect(texts('customer')).toEqual(['Mia Frei'])
    expect(texts('until')).toEqual(['31.01.27', '31.01.2027', '31. Januar 2027'])
    expect(texts('area')).toEqual(['1234.5', "1'234.5"])
    expect(texts('mark')).toEqual([])
    expect(read().filter(({ run }) => run.kind === 'parameter')).toEqual([{ run: { kind: 'parameter', parameter: 'place' }, text: 'Bern' }])
  })

  // The amount to pay is typed more often than any name, and no field of
  // the header: the report computes it, in the format it prints it in.
  test('are what the report’s own texts print already, in their formats', () => {
    expect(read().find(({ run }) => run.kind === 'aggregate')).toEqual({ run: total, text: "CHF\u00a01'416.52" })
  })

  // Put in where it was typed, the value has to print what stood there.
  test('print what they read, where a text holds them', () => {
    for (const { run, text } of read()) {
      const texts = readTexts({ ...report, regions: { ...report.regions, body: [{ id: 'own', kind: 'text', content: [run] }] } }, data(), OPTIONS)
      expect(texts.ok && texts.texts.get('own')?.text).toBe(text)
    }
  })

  // A value nobody has is not one a person typed.
  test('are none that is missing', () => {
    const missing = read(report, data({ until: null }))
    expect(missing.some(({ run }) => run.kind === 'field' && run.field.field === 'until')).toBe(false)
  })

  test('are read in the language named, and none where the report or the data is refused', () => {
    const french = { ...report, translations: [{ locale: 'fr-CH', words: [], expressions: [] }] }
    expect(read(french, data(), { ...OPTIONS, locale: 'fr-CH' }).map(({ text }) => text)).toContain('31 janvier 2027')
    expect(read(report, { ...data(), header: { customer: 7 } })).toEqual([])
    expect(read(report, data(), { ...OPTIONS, parameters: {} })).toEqual([])
  })
})
