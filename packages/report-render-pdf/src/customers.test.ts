import { dataOf, readPdf, STARTER_CUSTOMERS, STARTER_IMAGES, STARTERS } from '@formancy/report-corpus'
import { resolveReport } from '@formancy/report-runtime'
import { describe, expect, test } from 'vitest'
import { renderPdf } from './node.js'
import { normalise, TIMEOUT } from './testing/documents.js'
import { pageLines } from './testing/lines.js'

/**
 * Each starter for each of its sample customers (0119), printed: a person
 * who chooses one in the Studio's Preview is shown their page, and a name
 * the slip or a line has no room for would show them a refusal instead.
 * The first customer's is the starter's own, which starters.test.ts and
 * the others beside it prove whole.
 */
const others = STARTERS.flatMap((starter) =>
  (STARTER_CUSTOMERS[starter.id] ?? []).slice(1).map((customer) => ({ starter, customer, id: starter.id, name: customer.name })),
)

describe('the starters for their sample customers', () => {
  test.each(others)(
    '$id prints for $name',
    async ({ starter, customer }) => {
      const data = dataOf(starter, customer)
      // One offer has no date yet and waits for it: the Preview shows that page, and no final render is made of it (0133).
      const waits = starter.id === 'quotation' && data.header?.['validUntil'] === null
      const resolved = resolveReport(starter.report, data, {
        mode: waits ? 'preview' : 'final',
        parameters: starter.parameters,
        images: ({ asset, digest }) => STARTER_IMAGES.find((image) => image.asset === asset && image.digest === digest),
        creationDate: '2026-12-24T08:00:00Z',
      })
      if (!resolved.ok) throw new Error(resolved.errors.map((error) => error.message).join('; '))
      const pdf = await readPdf(await renderPdf(resolved.document, { maxPages: 20 }))
      const said = normalise(
        pdf.pages
          .flatMap((page) => pageLines(page))
          .map((line) => line.text)
          .join(' '),
      )
      // A value that is theirs alone, on the page: the first text among what differs, a date or a number being printed otherwise.
      const own = Object.values(customer.header).find((value): value is string => typeof value === 'string' && /^\p{L}/u.test(value))
      expect(own).toBeDefined()
      for (const word of normalise(own ?? '').split(' ')) expect(said).toContain(word)
    },
    TIMEOUT,
  )
})
