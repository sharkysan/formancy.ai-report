import { diagnoseByLanguage } from '@formancy/report-core'
import type { ReportDefinition } from '@formancy/report-runtime'
import { resolveReport } from '@formancy/report-runtime'
import { validateReport } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { starterImages } from '../starters/index.js'
import { CONTENTS } from './contents.js'
import { OPEN_INVOICES } from './open-invoices.js'
import { ORDER_DRAFT, ORDER_INVOICE, orderInvoiceData } from './order-invoice.js'
import { TURNOVER, TURNOVER_YEARS } from './turnover.js'

const SHEETS: ReadonlyArray<readonly [string, ReportDefinition]> = [ORDER_INVOICE, ORDER_DRAFT, TURNOVER, TURNOVER_YEARS, OPEN_INVOICES, CONTENTS].map(
  (report) => [report.id, report],
)

describe('the firm’s sheets in four languages', () => {
  // A word added to a sheet and to no translation prints in German in the
  // middle of a French one, or refuses the sheet; one left over in a
  // translation says that a sheet was changed and its French was not.
  test.each(SHEETS)('%s has every word in every language, and no other', (_, report) => {
    expect(validateReport(report)).toMatchObject({ valid: true })
    const { languages, ...own } = diagnoseByLanguage(report)
    expect(languages.map(({ locale }) => locale)).toEqual(['fr-CH', 'it-CH', 'en-CH'])
    expect(JSON.stringify([own, languages])).not.toMatch(/word-missing|word-unused/)
  })

  // The slip is SIX's, in its four languages, and follows the sheet's: a
  // French invoice over a German slip is one nobody would send.
  test.each([
    ['de-CH', 'Zahlteil'],
    ['fr-CH', 'Section paiement'],
    ['it-CH', 'Sezione pagamento'],
    ['en-CH', 'Payment part'],
  ])('an invoice printed in %s has its slip’s “%s”', (locale, heading) => {
    const outcome = resolveReport(ORDER_INVOICE, orderInvoiceData(), {
      mode: 'final',
      locale,
      parameters: {},
      images: starterImages,
      creationDate: '2026-12-25T08:00:00Z',
    })
    expect(outcome.ok && JSON.stringify(outcome.document.paymentPart)).toContain(heading)
  })
})
