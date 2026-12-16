import { describe, expect, test } from 'vitest'
import { pageLeftOff, REGION_LEFT_OFF, REGION_NAMES } from './definition.js'
import type { ReportDefinition } from './definition.js'
import { emptyReport } from './empty.js'
import { richReport } from './test-support.js'

/**
 * The page a page region is left off (0060, 0022): one rule, which the
 * renderer draws the regions by and report-core reads a component's
 * pages by (0095), so that the two never disagree about where a code or
 * a signing place prints.
 */

const plain = emptyReport('page-rule', 'Page rule', 'de-CH')
const withOwnHeader: ReportDefinition = { ...plain, regions: { ...plain.regions, firstPageHeader: [] } }
const withBill: ReportDefinition = { ...plain, paymentPart: richReport().paymentPart as NonNullable<ReportDefinition['paymentPart']> }

describe('the page a page region is left off', () => {
  // A page header read as printing on page 1 beside page 1's own, or a
  // page footer on the page the slip takes, would read a code there as
  // printing where it does not.
  test("is page 1 for the page header beside page 1's own, and the last page for the page footer beside a QR-bill", () => {
    expect(pageLeftOff(withOwnHeader, 'pageHeader')).toBe('first')
    expect(pageLeftOff(withBill, 'pageFooter')).toBe('last')
    expect(REGION_LEFT_OFF).toEqual({ pageHeader: { page: 'first', by: 'firstPageHeader' }, pageFooter: { page: 'last', by: 'paymentPart' } })
  })

  // Every other region, and either page region where the report does not
  // carry what leaves it off, prints wherever its content falls.
  test('is none for every other region, and none where the report does not carry what leaves a region off', () => {
    for (const region of REGION_NAMES) {
      expect(pageLeftOff(plain, region), region).toBeUndefined()
      if (region !== 'pageHeader') expect(pageLeftOff(withOwnHeader, region), region).toBeUndefined()
      if (region !== 'pageFooter') expect(pageLeftOff(withBill, region), region).toBeUndefined()
    }
  })
})
