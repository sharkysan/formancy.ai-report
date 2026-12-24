/*
 * The lines a paragraph prints in, said by the packed renderer's own entry
 * without rendering (0121): a page that writes imports this and nothing of
 * pdfmake. Type-checked with skipLibCheck off and Node's types alone, so an
 * entry whose declarations named the DOM's canvas would fail here; the
 * React page's host bundles it for a browser.
 *
 * That the lines are the PDF's is the renderer's own suite's, in Node and
 * in three browsers. This shows that a host gets the rule: a break at a
 * space, a word held whole, and a width asked of the host's own canvas.
 */
import { measureOnCanvas, paragraphLines } from '@formancy/report-render-pdf/lines'
import type { MeasuringContext, ParagraphLine } from '@formancy/report-render-pdf/lines'

/** Two lines of a quotation's salutation, or a throw saying which came out otherwise. */
export function linesSaid(): string {
  const asked: string[] = []
  // A canvas whose every character is half as wide as the size it is asked at.
  const context: MeasuringContext = {
    font: '',
    fontKerning: '',
    textRendering: '',
    measureText(text) {
      asked.push(`${context.font}: ${text}`)
      return { width: (text.length * Number(/(\d+)px/.exec(context.font)?.[1])) / 2 }
    },
  }
  const face = { family: 'Roboto', bold: false, italic: false, size: 10, unitsPerEm: 2048 }
  const lines: readonly ParagraphLine[] = paragraphLines(
    [{ text: 'Offerte für ' }, { text: 'Bäckerei Müller' }],
    100,
    'right',
    measureOnCanvas(context, [face, { ...face, bold: true }]),
  )
  const said = lines.map(({ pieces, x }) => `${x}: ${pieces.map(({ run, text }) => `${run} ${text}`).join('|')}`)
  const expected = ['0: 0 Offerte |0 für |1 Bäckerei ', '70: 1 Müller']
  if (JSON.stringify(said) !== JSON.stringify(expected)) throw new Error(`the lines are ${JSON.stringify(said)}, not ${JSON.stringify(expected)}`)
  if (!asked.includes('normal 700 1024px "Roboto": Müller')) throw new Error(`the bold run was measured as ${asked.at(-1)}`)
  return 'a paragraph’s lines said without rendering it, each run measured in its own face'
}
