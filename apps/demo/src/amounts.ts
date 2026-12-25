/**
 * Amounts and quantities as this page writes and reads them, by their digits:
 * no number of the firm's becomes a float on the way (0010).
 */

const DECIMAL = /^(-?)(\d+)(?:\.(\d{1,2}))?$/

/** A decimal of at most two places as whole hundredths. */
export function hundredths(decimal: string): bigint {
  const found = DECIMAL.exec(decimal)
  if (found === null) throw new Error('not a decimal of at most two places')
  const [, sign, whole = '0', places = ''] = found
  const size = BigInt(whole) * 100n + BigInt(places.padEnd(2, '0'))
  return sign === '-' ? -size : size
}

/** Hundredths as Swiss francs in the engine's words for the page: `CHF 1'431.95`. */
export function francs(value: bigint): string {
  const digits = `${value < 0n ? '-' : ''}${String((value < 0n ? -value : value) / 100n)}.${String((value < 0n ? -value : value) % 100n).padStart(2, '0')}`
  return new Intl.NumberFormat('de-CH', { style: 'currency', currency: 'CHF' }).format(digits as Intl.StringNumericLiteral)
}

/** Hundredths as SIX's slip prints an amount: `1 431.95`. */
export const slipAmount = (value: bigint): string => `${String(value / 100n).replace(/\B(?=(\d{3})+$)/g, ' ')}.${String(value % 100n).padStart(2, '0')}`

/** `value` as the sheets print a quantity: two places, whatever they are. */
export const printedQuantity = (decimal: string): string => {
  const value = hundredths(decimal)
  return new Intl.NumberFormat('de-CH', { minimumFractionDigits: 2 }).format(
    `${String(value / 100n)}.${String(value % 100n).padStart(2, '0')}` as Intl.StringNumericLiteral,
  )
}

/** Hundredths as a decimal of two places. */
export const decimal = (value: bigint): string =>
  `${value < 0n ? '-' : ''}${String((value < 0n ? -value : value) / 100n)}.${String((value < 0n ? -value : value) % 100n).padStart(2, '0')}`

/** What a person typed for a quantity: its digits with a point and two places, or why it is none. */
export type Typed = { readonly ok: true; readonly quantity: string } | { readonly ok: false; readonly says: string }

/** The largest quantity the page takes: what the database's column holds is a hundred times that, and nobody means it. */
export const MOST = 9_999

/** Reads `text` as somebody in Switzerland writes a quantity: a comma or a point, and an apostrophe or a space between thousands. */
export function readQuantity(text: string): Typed {
  const bare = text.replaceAll(/['’\s]/g, '').replace(',', '.')
  if (/^-\d+(?:\.\d+)?$/.test(bare)) return { ok: false, says: 'Die Menge muss grösser als null sein.' }
  if (!/^\d+(?:\.\d+)?$/.test(bare)) return { ok: false, says: 'Schreiben Sie eine Zahl, zum Beispiel 3.5.' }
  if (!/^\d+(?:\.\d{1,2})?$/.test(bare)) return { ok: false, says: 'Höchstens zwei Nachkommastellen.' }
  const value = hundredths(bare)
  if (value === 0n) return { ok: false, says: 'Die Menge muss grösser als null sein.' }
  if (value > BigInt(MOST) * 100n) return { ok: false, says: `Höchstens ${new Intl.NumberFormat('de-CH').format(MOST)}.` }
  return { ok: true, quantity: `${String(value / 100n)}.${String(value % 100n).padStart(2, '0')}` }
}

/** A quantity as the page shows it: `3.25`, and `1` for `1.00`. */
export const shownQuantity = (decimal: string): string => decimal.replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')
