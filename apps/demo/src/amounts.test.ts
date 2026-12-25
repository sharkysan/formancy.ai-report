import { describe, expect, test } from 'vitest'
import { decimal, hundredths, MOST, readQuantity, slipAmount } from './amounts.js'

describe('a quantity as somebody types it', () => {
  // An office writes 3,5 as often as 3.5, and a comma refused or dropped
  // would be an order for thirty-five hours.
  test.each([
    ['3.5', '3.50'],
    ['3,5', '3.50'],
    [' 12 ', '12.00'],
    ["1'200", '1200.00'],
    ['1’200.25', '1200.25'],
    ['0,05', '0.05'],
    ['007', '7.00'],
  ])('%j is %s', (text, quantity) => {
    expect(readQuantity(text)).toEqual({ ok: true, quantity })
  })

  // Each is told apart before anything is sent, so that the page says it in its
  // own words: the database would refuse some of them in its own, and round others.
  test.each([
    ['', 'none'],
    ['zwei', 'none'],
    ['-3', 'small'],
    ['1.2.3', 'none'],
    ['1e3', 'none'],
    ['3.125', 'fine'],
    ['0', 'small'],
    ['0.00', 'small'],
    [String(MOST + 1), 'large'],
  ])('%j is refused, and says why', (text, why) => {
    expect(readQuantity(text)).toEqual({ ok: false, why })
  })
})

describe('an amount', () => {
  // The two places a float would lose first.
  test('is read and written by its digits', () => {
    expect(hundredths('90071992547409.93')).toBe(9_007_199_254_740_993n)
    expect(hundredths('-0.05')).toBe(-5n)
    expect([5n, 143_195n, 123_456_705n].map(slipAmount)).toEqual(['0.05', '1 431.95', '1 234 567.05'])
    expect(() => hundredths('1.234')).toThrow()
  })

  test('is written back as a decimal', () => {
    expect([875n, 5n, -20n].map(decimal)).toEqual(['8.75', '0.05', '-0.20'])
  })
})
