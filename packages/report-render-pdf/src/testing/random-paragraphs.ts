import type { Block, Inline, TextStyle } from '@formancy/report-runtime'

/**
 * Paragraphs nobody wrote, for the tests of the lines (0121): a report's
 * own paragraphs break in few of the ways a line can.
 */

/** Numbers from 0 to 1, the same for the same seed. */
function random(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648
    return state / 2147483648
  }
}

/** What a report's words are made of, and what breaks a line oddly: hyphens, dashes, marks that no line starts or ends with, however they are spaced, spaces no line breaks at, spaces of no width, a break in the text. */
const WORDS =
  'der Te To Ty AV Wir Offerte Rückfragen: Haftpflichtversicherungsgesellschaftsvertreter 12.50 m² CHF 1’250.00 Q-2026-0416 +41 31 000 00 00 «Gültig bis» 15.11.2026 und/oder E-Mail info@example.com https://example.com/a/b?c=d – — … (netto) « T » ? ! ( Yv ) 2 % 50/50 a\u00adb LKW\u00adFahrer HT\u00a0: Lindenhof\u200bSonnmatt 10\u00a0kg Straße, Αθήνα Москва'.split(
    ' ',
  )
const GAPS = [' ', ' ', ' ', ' ', ' ', '  ', '', '-', '\n', ' \n', '\u00a0', '   ']

/** `count` paragraphs of runs of those words, in the token `font` where one is given: the same for the same seed. */
export function randomParagraphs(seed: number, count: number, font?: TextStyle['font']): Block[] {
  const next = random(seed)
  // A host's font of the corpus has no glyph for a space of no width, which Roboto has.
  const drawn = (text: string): string => (font === undefined ? text : text.replaceAll('\u200b', ''))
  const pick = <T>(from: readonly T[]): T => from[Math.floor(next() * from.length)]!
  return Array.from({ length: count }, () => {
    const runs: Inline[] = Array.from({ length: 1 + Math.floor(next() * 4) }, () => ({
      text: drawn(next() < 0.06 ? pick(['', ' ', '\n', '-']) : Array.from({ length: 1 + Math.floor(next() * 14) }, () => pick(WORDS) + pick(GAPS)).join('')),
      ...(next() < 0.3 ? { bold: true } : {}),
    }))
    const style: TextStyle = {
      size: pick([8, 9, 9.5, 11, 14, 20]),
      align: pick(['left', 'center', 'right'] as const),
      italic: next() < 0.2,
      ...(font === undefined ? {} : { font }),
    }
    return { kind: 'paragraph', runs, style }
  })
}
