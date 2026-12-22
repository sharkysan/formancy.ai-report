import type { PdfTextItem, ReadPdf } from './read-pdf.js'

/**
 * Where each component landed, proved on the PDF it was read from (0003,
 * 0102). The renderer reports, beside the PDF, a box for every component,
 * table column and slip on each page it drew on (`renderPdfWithBoxes`); a
 * click on the Studio's Preview selects by them. Held here: every box on a
 * page of the PDF, inside its paper; and every run of text the page prints
 * inside a box on that page, by its middle, so that no word is printed
 * where a click selects nothing. A run is known by PDF.js's box, from its
 * baseline (`PdfTextItem`), whose middle is inside the line pdfmake laid it
 * out in. But for a run of the words the runtime prints of its own, whole,
 * which no component prints -- a preview's label, a copy's: it is held
 * to be in no box, where a click selects nothing rather than a component
 * that did not print it.
 *
 * That a box is the one of the component that printed the run, rather than
 * of another, is the renderer's tests', on documents whose every paragraph
 * prints words no other does: this reads no document.
 */

/** How far, in points, a box may reach past its paper, or a run's middle stand outside a box, and still be held: half the widest stroke the renderer draws at a paper's edge, and PDF.js's rounding. */
export const BOX_TOLERANCE = 1

/** A box as the renderer reports it: its page from 1, and its rectangle in points from the page's top-left corner. */
export interface ReportedBox {
  readonly page: number
  readonly box: { readonly left: number; readonly top: number; readonly width: number; readonly height: number }
}

/** The middle of a run as PDF.js reads it. */
const middleOf = (item: PdfTextItem): { readonly x: number; readonly y: number } => ({ x: item.x + item.width / 2, y: (item.top + item.bottom) / 2 })

const holds = ({ box }: ReportedBox, x: number, y: number): boolean =>
  x >= box.left - BOX_TOLERANCE && x <= box.left + box.width + BOX_TOLERANCE && y >= box.top - BOX_TOLERANCE && y <= box.top + box.height + BOX_TOLERANCE

/**
 * What is wrong with `boxes` as where each subject landed on `pdf`: none
 * where every box is on its page and every run printed is in one, but a run
 * of `own`, the texts the runtime printed of its own, which is in none.
 */
export function boxProblems(pdf: ReadPdf, boxes: readonly ReportedBox[], own: readonly string[] = []): string[] {
  const problems: string[] = []
  for (const each of boxes) {
    const page = pdf.pages[each.page - 1]
    const { left, top, width, height } = each.box
    if (page === undefined) {
      problems.push(`a box is on page ${each.page} of a PDF of ${pdf.pages.length}`)
      continue
    }
    if (!(width >= 0 && height >= 0)) problems.push(`a box on page ${each.page} is ${width} by ${height} pt`)
    if (left < -BOX_TOLERANCE || top < -BOX_TOLERANCE || left + width > page.width + BOX_TOLERANCE || top + height > page.height + BOX_TOLERANCE)
      problems.push(`a box on page ${each.page}, ${left}, ${top}, ${width} by ${height} pt, reaches past its paper, ${page.width} by ${page.height} pt`)
  }
  for (const page of pdf.pages) {
    const on = boxes.filter((each) => each.page === page.number)
    for (const item of page.items) {
      const { x, y } = middleOf(item)
      const boxed = on.some((each) => holds(each, x, y))
      const words = item.text.trim()
      const runtime = words !== '' && own.some((text) => text.trim() === words)
      if (runtime && boxed)
        problems.push(`page ${page.number} prints the runtime's own ${JSON.stringify(item.text)} at ${x.toFixed(2)}, ${y.toFixed(2)}, inside a component's box`)
      if (!runtime && !boxed)
        problems.push(`page ${page.number} prints ${JSON.stringify(item.text)} at ${x.toFixed(2)}, ${y.toFixed(2)}, in no component's box`)
    }
  }
  return problems
}
