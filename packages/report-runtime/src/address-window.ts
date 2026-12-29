/**
 * The address in an envelope's window (0141), found in a resolved document
 * for whatever prints it: decided here, below every engine, so that the
 * PDF renderer and the Word writer put the same row at the same height and
 * refuse the same documents.
 *
 * report-spec holds the measures and what a report may say of them
 * (`ENVELOPE_WINDOW`, `validate-envelope-window.ts`). An engine lays out:
 * it alone knows how tall what stands over the row is, and whether that
 * leaves it its place.
 */
import { ENVELOPE_WINDOW, ENVELOPE_WINDOWS, windowColumn } from '@formancy/report-spec'
import { RenderRefusal } from './document.js'
import type { Block, Columns, Paragraph, ResolvedDocument } from './document.js'
import { readCopyLabel } from './e-invoice-copy.js'
import { E_INVOICE_PREVIEW_LABEL, PREVIEW_LABEL, XRECHNUNG_COPY_LABEL } from './resolve.js'

/** Where a document's row with the address in an envelope's window stands on page 1, in points from the top of the paper. */
export interface AddressWindow {
  readonly row: Columns
  /** Its place in the document's body. */
  readonly index: number
  /** Which of its columns is read through the window. */
  readonly column: number
  /** What of the body stands over it, without the white right over it, which the window decides. */
  readonly over: readonly Block[]
  /** Where the row begins, whatever stands over it. */
  readonly top: number
  /** Where its column in the window ends at the latest: under it the window does not always show the page. */
  readonly bottom: number
  /** The label the runtime heads page 1 with, a preview's or a copy's: no part of the report, which moves the row down by no more than itself where there is no room for it. */
  readonly label: Paragraph | undefined
  /** Where the row ends at the earliest: with the white the body has under it, what follows begins under all the window may show. */
  readonly clear: number
}

/** How far two lengths, each rounded to a hundredth of a point, may differ and be the same. */
const ROUNDED = 0.05

/** The row of `document` in an envelope's window; undefined where it has none. Refuses one that no engine can put there. An engine asks once it has bounded how deep the document's blocks nest. */
export function addressWindow(document: ResolvedDocument): AddressWindow | undefined {
  const { body, page } = document
  const rows = body.flatMap((block, index) => (block.kind === 'columns' && block.envelopeWindow !== undefined ? [{ block, index }] : []))
  const [first, second] = rows
  const stray = second?.block ?? strayIn([document.pageHeader, document.firstPageHeader ?? [], document.pageFooter, ...body.map(heldBy)].flat())
  if (stray !== undefined) throw refused(stray, 'stands where no row of page 1 can: one row of the body has it, inside no other block')
  if (first === undefined) return undefined
  const { block: row, index } = first
  const side = row.envelopeWindow
  if (side === undefined || !ENVELOPE_WINDOWS.includes(side)) throw refused(row, `is on the side '${String(side)}', which no envelope has`)
  if (page.size !== 'A4' || page.orientation !== 'portrait')
    throw refused(row, `is measured on an A4 page in portrait, and this is ${page.size} in ${page.orientation}`)
  if (page.margins.top > ENVELOPE_WINDOW.top + ROUNDED) throw refused(row, 'begins above the top margin, where nothing prints')
  if (body.slice(0, index).some(endsPage)) throw refused(row, "stands under a page's end, and page 1 is the one in the envelope")
  let from = index
  while (body[from - 1]?.kind === 'spacer') from -= 1
  let under = 0
  for (let next = body[index + 1], at = index + 1; next?.kind === 'spacer'; at += 1, next = body[at]) under += next.height
  return {
    row,
    index,
    column: windowColumn(side, row.columns.length),
    over: body.slice(0, from),
    top: ENVELOPE_WINDOW.top,
    bottom: ENVELOPE_WINDOW.bottom,
    label: pageLabel(document.firstPageHeader ?? document.pageHeader),
    clear: Math.max(ENVELOPE_WINDOW.top, ENVELOPE_WINDOW.clear - under),
  }
}

const LABELS: readonly string[] = [PREVIEW_LABEL, E_INVOICE_PREVIEW_LABEL, XRECHNUNG_COPY_LABEL]

/** The label of the runtime's `header` opens with, by its words; undefined where it opens with none. */
function pageLabel(header: readonly Block[]): Paragraph | undefined {
  const [first] = header
  if (first?.kind !== 'paragraph') return undefined
  const [run, ...more] = first.runs
  const own = run !== undefined && more.length === 0 && 'text' in run && LABELS.includes(run.text)
  return own || readCopyLabel(header) !== undefined ? first : undefined
}

function refused({ id }: Columns, why: string): RenderRefusal {
  return new RenderRefusal('unsupported', `the envelope's window of ${id === undefined ? 'a columns block' : id} ${why}`, id)
}

/** The blocks `block` holds. */
function heldBy(block: Block): readonly Block[] {
  if (block.kind === 'columns') return block.columns.flatMap(({ blocks }) => blocks)
  return block.kind === 'section' || block.kind === 'keepTogether' ? block.blocks : []
}

/** The first row in an envelope's window among `blocks`, however deep. */
function strayIn(blocks: readonly Block[]): Columns | undefined {
  for (const block of blocks) {
    const found = block.kind === 'columns' && block.envelopeWindow !== undefined ? block : strayIn(heldBy(block))
    if (found !== undefined) return found
  }
  return undefined
}

/** Whether a page ends in `block`. */
const endsPage = (block: Block): boolean => block.kind === 'pageBreak' || heldBy(block).some(endsPage)
