/**
 * Amounts and quantities by their digits: no number of the firm's becomes a
 * float on the way (0010). How a language writes them is `speech/speech.ts`'s.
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

/** Hundredths as SIX's slip prints an amount: `1 431.95`. */
export const slipAmount = (value: bigint): string => `${String(value / 100n).replace(/\B(?=(\d{3})+$)/g, ' ')}.${String(value % 100n).padStart(2, '0')}`

/** Hundredths as a decimal of two places. */
export const decimal = (value: bigint): string =>
  `${value < 0n ? '-' : ''}${String((value < 0n ? -value : value) / 100n)}.${String((value < 0n ? -value : value) % 100n).padStart(2, '0')}`

/** Why what was typed is no quantity: no number, none above zero, too fine for the database's two places, or too large. */
export type Untyped = 'none' | 'small' | 'fine' | 'large'

/** What a person typed for a quantity: its digits with a point and two places, or why it is none. */
export type Typed = { readonly ok: true; readonly quantity: string } | { readonly ok: false; readonly why: Untyped }

/** The largest quantity the page takes: what the database's column holds is a hundred times that, and nobody means it. */
export const MOST = 9_999

/** Reads `text` as somebody in Switzerland writes a quantity: a comma or a point, and an apostrophe or a space between thousands. */
export function readQuantity(text: string): Typed {
  const bare = text.replaceAll(/['’\s]/g, '').replace(',', '.')
  if (/^-\d+(?:\.\d+)?$/.test(bare)) return { ok: false, why: 'small' }
  if (!/^\d+(?:\.\d+)?$/.test(bare)) return { ok: false, why: 'none' }
  if (!/^\d+(?:\.\d{1,2})?$/.test(bare)) return { ok: false, why: 'fine' }
  const value = hundredths(bare)
  if (value === 0n) return { ok: false, why: 'small' }
  if (value > BigInt(MOST) * 100n) return { ok: false, why: 'large' }
  return { ok: true, quantity: `${String(value / 100n)}.${String(value % 100n).padStart(2, '0')}` }
}
