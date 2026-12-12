/**
 * Standard base64, with padding, written on ES2023's library alone: `btoa`
 * is the DOM's and `Buffer` is Node's, and an envelope is written where
 * neither may be (0072). A PDF of some 26 MB is some 35 MB of base64, so
 * the text is made a piece at a time, each piece from its characters'
 * codes handed to `String.fromCharCode` as they are. Measured on 26,738,262
 * bytes (Node 24.21, Windows 11, 12 December 2026, the second of two runs
 * each): those codes spread into the call's arguments took 1.11 s, a
 * piece's text built a pair of characters at a time 1.06 s, and the codes
 * handed over as they are 0.23 to 0.27 s.
 */

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
const CODES = Uint8Array.from(ALPHABET, (character) => character.charCodeAt(0))
const PAD = '='.charCodeAt(0)

/**
 * The bytes encoded into one piece of text: three bytes are four
 * characters, and `String.fromCharCode` takes a piece's codes as its
 * arguments, of which an engine takes a bounded number. A multiple of
 * three, so that only the last piece is padded.
 */
const PIECE = 3 * 2048

/** How many characters `bytes` bytes are in base64, padding and all. */
export function base64Length(bytes: number): number {
  return Math.ceil(bytes / 3) * 4
}

/** `bytes` in standard base64, padded to a multiple of four characters. */
export function base64(bytes: Uint8Array): string {
  const pieces: string[] = []
  const codes = new Uint8Array(base64Length(PIECE))
  for (let start = 0; start < bytes.length; start += PIECE) {
    const end = Math.min(start + PIECE, bytes.length)
    let at = 0
    let next = start
    for (; next + 2 < end; next += 3) {
      const triple = (bytes[next]! << 16) | (bytes[next + 1]! << 8) | bytes[next + 2]!
      codes[at++] = CODES[triple >> 18]!
      codes[at++] = CODES[(triple >> 12) & 63]!
      codes[at++] = CODES[(triple >> 6) & 63]!
      codes[at++] = CODES[triple & 63]!
    }
    const left = end - next
    if (left > 0) {
      const first = bytes[next]!
      const second = left === 2 ? bytes[next + 1]! : 0
      codes[at++] = CODES[first >> 2]!
      codes[at++] = CODES[((first & 3) << 4) | (second >> 4)]!
      codes[at++] = left === 2 ? CODES[(second & 15) << 2]! : PAD
      codes[at++] = PAD
    }
    // Handed over as they are, not spread: see the measurements above.
    pieces.push(Reflect.apply(String.fromCharCode, null, codes.subarray(0, at)) as string)
  }
  return pieces.join('')
}
