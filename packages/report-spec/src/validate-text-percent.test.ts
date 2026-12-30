import { describe, expect, test } from 'vitest'
import { reportHash } from './hash.js'
import { MAX_FONT_SIZE, MAX_TEXT_PERCENT, MIN_FONT_SIZE, MIN_TEXT_PERCENT } from './limits.js'
import { editable, richReport, setAt } from './test-support.js'
import { DEFAULT_TEXT_SIZES, printedSize } from './styles.js'
import { validateReport } from './validate.js'

/** All text of a report larger or smaller (0147): one number of the page's, held so that no text leaves the sizes a report prints in. */
const at = (percent: unknown, sizes: readonly number[] = []): unknown => {
  const report = editable(richReport())
  setAt(report, '/page/textPercent', percent)
  sizes.forEach((size, index) => setAt(report, `/styles/${String(index)}/size`, size))
  return report
}
const errors = (report: unknown) => {
  const outcome = validateReport(report)
  return outcome.valid ? [] : outcome.errors
}
const said = (report: unknown): readonly string[] => errors(report).map(({ path, code }) => `${path} ${code}`)

describe('the size of all text', () => {
  test('is a whole number of hundredths, within its bounds, and read back', () => {
    for (const percent of [MIN_TEXT_PERCENT, 90, 100, 110, MAX_TEXT_PERCENT]) {
      const outcome = validateReport(
        at(
          percent,
          richReport().styles.map(() => 12),
        ),
      )
      expect(outcome.valid && outcome.report.page.textPercent).toBe(percent)
    }
    expect(said(at(MIN_TEXT_PERCENT - 1))).toEqual(['/page/textPercent out-of-range'])
    expect(said(at(MAX_TEXT_PERCENT + 1))).toEqual(['/page/textPercent out-of-range'])
    expect(said(at(1.1))).toEqual(['/page/textPercent not-an-integer'])
    expect(said(at('110'))).toEqual(['/page/textPercent wrong-type'])
  })

  // A title of 60 points at 200 per cent is 120: no engine prints that, and each refused the whole render, naming a paragraph.
  test('is refused where a style would print out of the sizes a report has, naming the style', () => {
    expect(said(at(110, [MAX_FONT_SIZE]))).toEqual(['/page/textPercent out-of-range'])
    expect(said(at(100, [MAX_FONT_SIZE]))).toEqual([])
    expect(said(at(90, [MIN_FONT_SIZE]))).toEqual(['/page/textPercent out-of-range'])
    expect(errors(at(110, [MAX_FONT_SIZE]))[0]?.message).toContain(`"${richReport().styles[0]?.id ?? ''}"`)
  })

  // Every text that names no size stays printable at either bound.
  test('leaves the sizes of text that names none within the bounds', () => {
    for (const size of Object.values(DEFAULT_TEXT_SIZES))
      for (const percent of [MIN_TEXT_PERCENT, MAX_TEXT_PERCENT]) {
        expect(printedSize(size, percent)).toBeGreaterThanOrEqual(MIN_FONT_SIZE)
        expect(printedSize(size, percent)).toBeLessThanOrEqual(MAX_FONT_SIZE)
      }
    // To the hundredth of a point, as every length: 7.7 and not 7.700000000000001.
    expect([printedSize(7, 110), printedSize(16, 110), printedSize(9, undefined)]).toEqual([7.7, 17.6, 9])
  })

  // Two reports that print otherwise are two reports.
  test('is part of the report’s hash', () => {
    const larger = validateReport(at(110))
    if (!larger.valid) throw new Error('refused')
    expect(reportHash(larger.report)).not.toBe(reportHash(richReport()))
  })
})
