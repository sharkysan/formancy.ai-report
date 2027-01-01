/**
 * What an envelope's texts are counted in (0072, 0091). Neither service
 * says what it counts a text's bound in, so a text is counted here in
 * UTF-16 code units, a string's `length`, which are never fewer than its
 * code points: a text admitted is within its bound by either count. A body
 * is counted in the bytes it is sent as, UTF-8.
 */
import { SigningRefusal } from './refusal.js'

/** Half of a surrogate pair standing alone: a high one with no low one after it, or a low one with no high one before it. */
const LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/

/**
 * Whether `text` is well-formed UTF-16, as ES2024's `isWellFormed` says,
 * which ES2023's library lacks: half of a pair alone is no character, and
 * JSON would carry it as an escape a service may read as anything.
 */
export function wellFormed(text: string): boolean {
  return !LONE_SURROGATE.test(text)
}

/**
 * The bytes `text`, well-formed, is in UTF-8, counted without encoding it:
 * `TextEncoder` is the DOM's and Node's, and no part of ES2023's library.
 * A pair of surrogates is one character of four bytes.
 */
export function utf8Length(text: string): number {
  let bytes = 0
  for (let at = 0; at < text.length; at++) {
    const unit = text.charCodeAt(at)
    if (unit < 0x80) bytes += 1
    else if (unit < 0x800) bytes += 2
    else if (unit >= 0xd800 && unit <= 0xdbff) {
      bytes += 4
      at++
    } else bytes += 3
  }
  return bytes
}

/**
 * `text` as UTF-8 bytes, written without `TextEncoder`, which is the DOM's
 * and Node's. A pair of surrogates is one character of four bytes, as
 * `utf8Length` counts it. JSON.stringify writes a lone surrogate as an
 * escape, so a places digest hashed of that text is the renderer's.
 */
export function utf8Bytes(text: string): Uint8Array {
  const bytes = new Uint8Array(utf8Length(text))
  let at = 0
  for (let index = 0; index < text.length; index++) {
    const unit = text.charCodeAt(index)
    if (unit < 0x80) bytes[at++] = unit
    else if (unit < 0x800) {
      bytes[at++] = 0xc0 | (unit >> 6)
      bytes[at++] = 0x80 | (unit & 0x3f)
    } else if (unit >= 0xd800 && unit <= 0xdbff) {
      const low = text.charCodeAt(++index)
      const point = 0x10000 + ((unit - 0xd800) << 10) + (low - 0xdc00)
      bytes[at++] = 0xf0 | (point >> 18)
      bytes[at++] = 0x80 | ((point >> 12) & 0x3f)
      bytes[at++] = 0x80 | ((point >> 6) & 0x3f)
      bytes[at++] = 0x80 | (point & 0x3f)
    } else {
      bytes[at++] = 0xe0 | (unit >> 12)
      bytes[at++] = 0x80 | ((unit >> 6) & 0x3f)
      bytes[at++] = 0x80 | (unit & 0x3f)
    }
  }
  return bytes
}

/** `value` as a text the host gives, `what` it is: refused unless it is well-formed text, not empty unless `empty`, of at most `bound` UTF-16 code units. */
export function heldText(value: unknown, what: string, bound?: number, empty = false): string {
  const refused = (message: string): SigningRefusal => new SigningRefusal('invalid-text', `${what} ${message}`)
  if (typeof value !== 'string') throw refused('is not text')
  if (value === '' && !empty) throw refused('is empty')
  if (bound !== undefined && value.length > bound) throw refused(`is longer than ${String(bound)} UTF-16 code units, the most the service takes`)
  if (!wellFormed(value)) throw refused('is not well-formed Unicode: it holds half of a surrogate pair alone')
  return value
}
