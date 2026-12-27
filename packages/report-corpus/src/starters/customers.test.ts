/**
 * The starters' sample customers (0119): three each, every one a render the
 * starter gives, and among them what they are there to show -- a sentence
 * that reads otherwise, and a value somebody lacks.
 */
import { readTexts, resolveReport } from '@formancy/report-runtime'
import { describe, expect, test } from 'vitest'
import { dataOf, STARTER_CUSTOMERS } from './customers.js'
import { STARTER_IMAGES, STARTERS } from './index.js'

const images = ({ asset, digest }: { readonly asset: string; readonly digest: string }) =>
  STARTER_IMAGES.find((image) => image.asset === asset && image.digest === digest)
const NOW = { images, creationDate: '2026-12-24T08:00:00Z' } as const

describe('the starters’ sample customers', () => {
  test('are three for every starter, and for no other', () => {
    expect(Object.keys(STARTER_CUSTOMERS).sort()).toEqual(STARTERS.map(({ id }) => id).sort())
    for (const [id, customers] of Object.entries(STARTER_CUSTOMERS)) {
      expect(new Set(customers.map(({ name }) => name)).size, id).toBe(3)
      expect(customers[0]?.header, id).toEqual({})
    }
  })

  // A customer whose value has another type or name is refused, and the
  // editor would say of every sentence that it cannot be read.
  test.each(STARTERS)('$id prints for each, and reads otherwise for each', (starter) => {
    const read = (STARTER_CUSTOMERS[starter.id] ?? []).map((customer) => {
      const data = dataOf(starter, customer)
      const final = resolveReport(starter.report, data, { ...NOW, parameters: starter.parameters, mode: 'final' })
      // One offer has no date yet, and says it waits for one: what a person answers to that is seen on this customer's page.
      const waits = starter.id === 'quotation' && dataOf(starter, customer).header?.['validUntil'] === null
      expect(final.ok ? [] : final.errors.map(({ code }) => code), customer.name).toEqual(waits ? ['no-text-value'] : [])
      const texts = readTexts(starter.report, data, { ...NOW, parameters: starter.parameters })
      return texts.ok ? [...texts.texts.values()].map(({ text }) => text).join('\n') : ''
    })
    expect(new Set(read).size).toBe(3)
  })

  // The gap is what the person who writes the sentence never thinks of.
  test('hold one who lacks a value the starter prints', () => {
    const lacking = STARTERS.flatMap((starter) =>
      (STARTER_CUSTOMERS[starter.id] ?? []).flatMap((customer) => {
        const read = readTexts(starter.report, dataOf(starter, customer), { ...NOW, parameters: starter.parameters })
        return read.ok && [...read.texts.values()].some(({ missing }) => missing.length > 0) ? [`${starter.id}: ${customer.name}`] : []
      }),
    )
    expect(lacking).toEqual(
      expect.arrayContaining(['flat-handover: Mia Frei', 'site-visit: Dorfplatz 1', 'quotation: Stiftung für Wohnen und Arbeiten im Alter Bümpliz']),
    )
  })
})
