import { verifyContainer } from './check-docx-blocks.js'
import type { FoundCodes } from './check-docx-codes.js'
import type { Block, Columns, ResolvedDocument } from './document.js'
import type { Docx, DocxBlock, DocxTable } from './docx/model.js'

/**
 * The address in an envelope's window in a Word file (0141). Word has no
 * row at a height of the paper that what follows flows under, so a file
 * makes page 1 of two tables: one row, at least as tall as the page is
 * down to where the address begins, that holds everything over it -- the
 * header page 1 prints among it, whose height in a header nobody but Word
 * knows -- and under it the row with the address, at least as tall as the
 * window may show the page from there.
 *
 * Held here: the two heights, what each holds, and that page 1 has no
 * header beside it, which would be printed over the address's height. That
 * Word's lines are no taller than the room the file gives them is Word's.
 * The measures are typed out, as the PDF's check has them.
 */

const MM = 72 / 25.4
const [TOP, CLEAR] = [47 * MM, 95 * MM]
/** Between a page's header and its body, as every engine leaves it. */
const REGION_GAP = 6
/** What stands between two tables. */
const SEPARATOR = 1
const near = (read: number | undefined, stated: number): boolean => read !== undefined && Math.abs(read - stated) <= 0.051

/** A windowed document's file taken apart: what is wrong with its two tables, and what else of it is held as any document's. */
export interface WindowedFile {
  readonly problems: readonly string[]
  /** The header page 1 prints, where the file has it: at the top of the body. */
  readonly header: readonly DocxBlock[]
  /** What the body holds over the row, then the row as a columns block is written, then the rest. */
  readonly body: readonly DocxBlock[]
  /** The body from the row on, and the nodes that are to hold it. */
  readonly from: { readonly blocks: readonly Block[]; readonly nodes: readonly DocxBlock[] }
}

const emptyLine = (node: DocxBlock | undefined, height: number): boolean =>
  node?.kind === 'paragraph' && node.runs.length === 0 && node.line?.rule === 'exact' && near(node.line.height, height)

/** `docx` as the file of a document with an address in an envelope's window; undefined where `document` has none. */
export function windowedFile(document: ResolvedDocument, docx: Docx, width: number, codes: FoundCodes): WindowedFile | undefined {
  const index = document.body.findIndex((block) => block.kind === 'columns' && block.envelopeWindow !== undefined)
  if (index < 0) return undefined
  const row = document.body[index] as Columns
  let from = index
  while (document.body[from - 1]?.kind === 'spacer') from -= 1
  const after = document.body.slice(index + 1)
  let under = 0
  for (const block of after) {
    if (block.kind !== 'spacer') break
    under += block.height
  }
  const printed = document.firstPageHeader ?? document.pageHeader
  const over = [...printed, ...(printed.length === 0 ? [] : [{ kind: 'spacer', height: REGION_GAP } as const]), ...document.body.slice(0, from)]
  const [head, between, address, ...rest] = docx.body
  const problems: string[] = []
  const cell = head?.kind === 'table' && head.rows.length === 1 && head.rows[0]!.cells.length === 1 ? head.rows[0]! : undefined
  if (cell === undefined || head?.kind !== 'table' || address?.kind !== 'table')
    return {
      problems: ["page 1 does not begin with a row of what stands over the address in an envelope's window, and the row it is in"],
      header: [],
      body: docx.body,
      from: { blocks: [], nodes: [] },
    }
  const room = TOP - document.page.margins.top - SEPARATOR
  if (room > 0 && (cell.height?.rule !== 'atLeast' || !near(cell.height.value, room)))
    problems.push(`what stands over the address is given ${stated(cell)}, where the address begins ${room.toFixed(2)} pt under the top margin`)
  if (!near(head.width, width) || Object.keys(head.borders).length > 0) problems.push('what stands over the address is not as wide as the page, or is bordered')
  if (!emptyLine(between, SEPARATOR)) problems.push('the row with the address does not stand right under what stands over it')
  const own = address.rows[0]
  if (own?.height?.rule !== 'atLeast' || !near(own.height.value, CLEAR - TOP - under))
    problems.push(`the row with the address is given ${stated(own)}, where what the window may show ends ${(CLEAR - TOP - under).toFixed(2)} pt under its top`)
  if (!cell.cantSplit || own?.cantSplit !== true) problems.push('the address, or what stands over it, may be split over two pages')
  const held = cell.cells[0]!.blocks
  problems.push(...verifyContainer(over, held, { at: "what stands over the address in an envelope's window", width, kind: 'cell' }, document.fonts, codes))
  const gap = printed.length === 0 ? -1 : held.findIndex((node) => emptyLine(node, REGION_GAP))
  return {
    problems,
    header: held.slice(0, Math.max(gap, 0)),
    body: [...held.slice(gap + 1), address, ...rest],
    from: { blocks: [row, ...after], nodes: [address, ...rest] },
  }
}

const stated = (row: DocxTable['rows'][number] | undefined): string =>
  row?.height === undefined ? 'no height' : `${row.height.rule === 'atLeast' ? 'at least' : 'exactly'} ${row.height.value} pt`
