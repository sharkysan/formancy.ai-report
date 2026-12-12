import { readPdf, readPdfObjects } from '@formancy/report-corpus'
import { createFormatter, type Block } from '@formancy/report-runtime'
import { describe, expect, test } from 'vitest'
import { renderPdf } from './node.js'
import { bareDocument, paragraph, TIMEOUT } from './testing/documents.js'
import { pageLines } from './testing/lines.js'

/**
 * A French amount of a thousand or more on the PDF, as the runtime formats
 * it (0092): Intl groups fr-FR's thousands with U+202F, which Roboto has
 * no glyph for, and the runtime prints U+00A0 in its place. PDF.js reads
 * every space as U+0020, so which one the PDF prints is read from the
 * font's /ToUnicode map, by the corpus's object reader; and where the
 * amount stands on its lines, from PDF.js's runs.
 */

/** 1,234,567 euros, to the cent, as the runtime formats it for fr-FR. */
function frenchAmount(): string {
  const made = createFormatter({ locale: 'fr-FR', timeZone: 'UTC' })
  if (!made.ok) throw new Error(made.message)
  const formatted = made.formatter.format({ type: 'integer', value: 1_234_567n }, { kind: 'currency', currency: { kind: 'code', code: 'EUR' }, scale: 2 })
  if (!formatted.ok) throw new Error(formatted.message)
  return formatted.text
}

/** The lines PDF.js reads on the one page `body` prints on. */
async function linesOf(body: readonly Block[]): Promise<string[]> {
  const pdf = await readPdf(await renderPdf(bareDocument('Grouping', body), { maxPages: 1 }))
  return pdf.pages.flatMap((page) => pageLines(page).map((line) => line.text))
}

/** A paragraph of `text` in a column `width` points wide, beside a column of nothing. */
const column = (text: string, width: number): Block => ({
  kind: 'columns',
  columns: [
    { width, blocks: [paragraph(text)] },
    { width: 'fill', blocks: [] },
  ],
})

describe('a French amount of a thousand or more (0092)', () => {
  // The renderer refused the amount whole, U+202F having no glyph in
  // Roboto; and a gap of any other space -- U+0020, U+2009 -- reads alike
  // in PDF.js's text. The page holds the amount and nothing else, so the
  // map of the one face it prints in holds every character it printed:
  // U+00A0, and no other space.
  test(
    'prints its thousands parted by U+00A0 in Roboto, the character the PDF maps its gaps to',
    async () => {
      const amount = frenchAmount()
      const bytes = await renderPdf(bareDocument('Grouping', [paragraph(amount)]), { maxPages: 1 })
      const fonts = (await readPdfObjects(bytes)).fonts.filter((font) => font.toUnicode.length > 0)
      expect(fonts.map((font) => font.baseFont)).toEqual([expect.stringMatching(/\+Roboto-Regular$/) as string])
      const mapped = new Set(fonts.flatMap((font) => font.toUnicode.map(([, text]) => text)))
      expect(mapped).toContain('\u00a0')
      expect([...mapped].filter((text) => /\s/u.test(text) && text !== '\u00a0')).toEqual([])
      expect((await linesOf([paragraph(amount)])).map((line) => line.replace(/\s/gu, '_'))).toEqual(['1_234_567,00_€'])
    },
    TIMEOUT,
  )

  // U+00A0, as U+202F, offers pdfmake no break: where the words before an
  // amount leave it no room on their line, the amount moves to the next
  // line whole. Parted by U+0020 it was three words, and a line ended
  // after its millions and thousands, the rest on the next, a number cut
  // in two. Measured in Roboto at 9 pt: the words and the amount take
  // 111.7 pt, the amount alone 59.1, the words and "1 234" 75.1, so a
  // column of 90 pt holds the words and the amount on two lines, and
  // would hold "Montant dû : 1 234" on one. Wider than its line, an
  // amount breaks inside as any word does (`words.ts`).
  test(
    'moves whole to the next line where the words before it leave it no room on theirs',
    async () => {
      const amount = frenchAmount()
      expect(await linesOf([column(`Montant dû : ${amount}`, 90)])).toEqual(['Montant dû :', '1 234 567,00 €'])
      // The same width with a space between the thousands, as Intl's U+202F would have printed had it become U+0020: the width cuts that number.
      const spaced = amount.replace(/(?<=\d)\u00a0(?=\d)/gu, ' ')
      expect(await linesOf([column(`Montant dû : ${spaced}`, 90)])).toEqual(['Montant dû : 1 234', '567,00 €'])
    },
    TIMEOUT,
  )
})
