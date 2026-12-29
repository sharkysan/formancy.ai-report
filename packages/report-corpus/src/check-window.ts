import { EDGE, points, quoted, TOP_EDGE_PER_POINT, type Page, pictures } from './check-page.js'
import type { Block, Columns, ResolvedDocument } from './document.js'
import { pageLines } from './lines.js'
import type { PdfBox, PdfTextItem } from './read-pdf.js'
import { normalise } from './text.js'

/**
 * The address in an envelope's window proved on the PDF (0141): on page 1
 * the column that is read through it stands whole where the window always
 * shows the sheet, beginning at its upper edge, and nothing else of the
 * page, no word and no picture, stands where the window may show it from
 * there down.
 *
 * The measures are written out here, in millimetres from the paper's upper
 * left corner, and not read from the format, whose slip of one would
 * otherwise prove itself. What is over the address is held to ending where
 * it begins: whether the window's own edge cuts a line of it is no matter
 * of the address. Rules and frames, which are paths, are not seen.
 */

const MM = 72 / 25.4
const [TOP, BOTTOM, CLEAR] = [47 * MM, 81 * MM, 95 * MM]
const ACROSS = {
  left: { shown: [15 * MM, 95 * MM], seen: [0, 114 * MM] },
  right: { shown: [117 * MM, 196 * MM], seen: [98 * MM, 210 * MM] },
} as const

/** How far under the window's upper edge the address's first line may begin, in points: a line's own room over its letters. */
const FIRST_LINE = 4

/** The colour every label of the runtime's is printed in, and a line of one, in points. */
const LABEL = '#b00020'
const LABEL_LINE = 10

/** What `blocks` print as text, in order. */
function said(blocks: readonly Block[]): string {
  return blocks
    .map((block) => {
      if (block.kind === 'paragraph') return block.runs.map((run) => ('text' in run ? run.text : '')).join('')
      if (block.kind === 'columns') return block.columns.map((slot) => said(slot.blocks)).join(' ')
      return block.kind === 'section' || block.kind === 'keepTogether' ? said(block.blocks) : ''
    })
    .join(' ')
}

/** What is wrong with the address in the window of `document` on `pages`; nothing where it has none. */
export function windowProblems({ body, pageHeader, firstPageHeader }: ResolvedDocument, pages: readonly Page[]): string[] {
  // A label the runtime put over the page, small and red, is on no letter: the address may stand lower by a line of it.
  const [label] = firstPageHeader ?? pageHeader
  const play = label?.kind === 'paragraph' && label.style?.color === LABEL ? LABEL_LINE : 0
  const row = body.find((block): block is Columns => block.kind === 'columns' && block.envelopeWindow !== undefined)
  const page = pages[0]
  if (row?.envelopeWindow === undefined || page === undefined) return []
  const { shown, seen } = ACROSS[row.envelopeWindow]
  const inside = ({ x, width, top, bottom, height }: PdfTextItem): boolean =>
    x >= shown[0] - EDGE && x + width <= shown[1] + EDGE && top >= TOP - EDGE - height * TOP_EDGE_PER_POINT && bottom <= BOTTOM + EDGE + play
  const own = page.page.items.filter(inside)
  const wanted = normalise(said(row.columns.at(row.envelopeWindow === 'left' ? 0 : -1)?.blocks ?? []))
  const lines = pageLines({ ...page.page, items: own })
  const found = lines.map(({ text }) => text).join(' ')
  // A line may end after a hyphen, where no space was: the letters are compared, in their order.
  const letters = (text: string): string => text.replace(/\s+/g, '')
  const problems = letters(found) === letters(wanted) ? [] : [`the envelope's window always shows ${quoted(found, 80)} of page 1, not ${quoted(wanted, 80)}`]
  const first = lines[0]
  if (first !== undefined && first.top > TOP + FIRST_LINE + play) problems.push(`the address begins at ${points(first.top)}, and the window at ${points(TOP)}`)
  const read = ({ x, width, top, bottom }: PdfBox): boolean =>
    x < seen[1] - EDGE && x + width > seen[0] + EDGE && top < CLEAR - EDGE && bottom > TOP + EDGE + play
  const stray = [
    ...page.page.items.filter((item) => !own.includes(item) && read(item)).map((item) => `${quoted(item.text)} at ${points(item.x)}, ${points(item.top)}`),
    ...pictures(page).flatMap(({ label, box }) => (read(box) ? [label] : [])),
  ]
  return [...problems, ...stray.map((what) => `${what} is read through the envelope's window beside the address`)]
}
