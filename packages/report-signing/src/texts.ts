/**
 * What an envelope's texts are counted in (0072). The API bounds a text in
 * "characters" and says no more, so a text is counted here in UTF-16 code
 * units, a string's `length`, which are never fewer than its code points:
 * a text admitted is within its bound by either count. A body is counted
 * in the bytes it is sent as, UTF-8.
 */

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
