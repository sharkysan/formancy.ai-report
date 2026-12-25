import { describe, expect, test } from 'vitest'
import { decimal, francs, hundredths, MOST, printedQuantity, readQuantity, shownQuantity, slipAmount } from './amounts.js'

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

  // Each is said in words before anything is sent: the database would refuse
  // some of them in its own, and round others.
  test.each([
    ['', 'eine Zahl'],
    ['zwei', 'eine Zahl'],
    ['-3', 'grösser als null'],
    ['1.2.3', 'eine Zahl'],
    ['1e3', 'eine Zahl'],
    ['3.125', 'zwei Nachkommastellen'],
    ['0', 'grösser als null'],
    ['0.00', 'grösser als null'],
    [String(MOST + 1), 'Höchstens'],
  ])('%j is refused, and says why', (text, why) => {
    const typed = readQuantity(text)
    expect(typed.ok ? typed.quantity : typed.says).toContain(why)
  })
})

describe('an amount', () => {
  // The two places a float would lose first.
  test('is read and written by its digits', () => {
    expect(hundredths('90071992547409.93')).toBe(9_007_199_254_740_993n)
    expect(hundredths('-0.05')).toBe(-5n)
    expect(francs(143_195n).replaceAll(/\s/g, ' ')).toBe("CHF 1'431.95")
    expect([5n, 143_195n, 123_456_705n].map(slipAmount)).toEqual(['0.05', '1 431.95', '1 234 567.05'])
    expect(() => hundredths('1.234')).toThrow()
  })

  // The sheet prints two places and a separator, and a mark is found by what is printed.
  test('is written as the sheet prints a quantity, and back as a decimal', () => {
    expect(['8.75', '4.00', '1200.50'].map(printedQuantity)).toEqual(['8.75', '4.00', "1'200.50"])
    expect([875n, 5n, -20n].map(decimal)).toEqual(['8.75', '0.05', '-0.20'])
  })

  test('shows a whole quantity without its places', () => {
    expect(['1.00', '3.50', '3.25', '100.00'].map(shownQuantity)).toEqual(['1', '3.5', '3.25', '100'])
  })
})
