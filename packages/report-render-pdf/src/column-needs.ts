import type { Content, TDocumentDefinitions } from 'pdfmake/interfaces.js'
import type { Block, ResolvedDocument, Table } from '@formancy/report-runtime'
import { defaultStyle } from './definition.js'
import type { Engine } from './engine.js'
import { planFonts } from './host-fonts.js'
import { textProperties } from './style.js'
import { cellFace, cellSize, PADDING_X, styledRows } from './table.js'

/**
 * How narrow each column of a document's tables may be (0148).
 *
 * A word wider than its column is refused and never broken (`words.ts`), so
 * whoever makes a report's text larger, or prints it in another font, has a
 * page nobody can print until a column is wider -- and which, and by how
 * much, only the font says. This is what `words.ts` holds a column to, asked
 * before: pdfmake measures every cell in the face and the size it prints
 * in, and is stopped before it lays out a line.
 */

/** Points each column needs at the least for its widest word, its padding with it, by the table's id and the column's. A column nobody named in the report is in none. Maps, since an id is the report's to choose, and `constructor` is one. */
export type ColumnNeeds = ReadonlyMap<string, ReadonlyMap<string, number>>

/** Thrown to stop pdfmake once it has measured. */
class Measured extends Error {}

/** Every table of `blocks`, whatever it stands in. */
function tablesOf(blocks: readonly Block[]): readonly Table[] {
  return blocks.flatMap((block): readonly Table[] => {
    switch (block.kind) {
      case 'table':
        return [block]
      case 'keepTogether':
      case 'section':
        return tablesOf(block.blocks)
      case 'columns':
        return block.columns.flatMap((column) => tablesOf(column.blocks))
      default:
        return []
    }
  })
}

/** A hundredth of a point up, so that a column as wide as this holds its word once both are rounded. */
const up = (points: number): number => Math.ceil(points * 100 + 1) / 100

export async function columnNeeds(engine: Engine, document: ResolvedDocument): Promise<ColumnNeeds> {
  const fonts = planFonts(document.fonts, await engine.glyphs())
  const words: { readonly table: string; readonly column: string; readonly node: Record<string, unknown> }[] = []
  for (const table of tablesOf(document.body))
    for (const { kind, cells, styles, across } of styledRows(table)) {
      if (across) continue
      cells.forEach((text, index) => {
        const column = table.columns[index]?.id
        const style = styles[index] ?? {}
        if (column === undefined || text.trim() === '') return
        // As `tableContent` writes a cell: its size, its weight by its row's kind, its slant and its family.
        const { bold } = cellFace(style, kind)
        // Asked of the face as a render asks it, so that one the report maps to nothing is refused here in the same words.
        fonts.face(style.font, bold, style.italic ?? false, `table ${table.id}`)
        words.push({ table: table.id, column, node: { text, ...textProperties(style, { size: cellSize(style), bold }, fonts.familyOf) } })
      })
    }
  const needs = new Map<string, Map<string, number>>()
  if (words.length === 0) return needs
  const definition: TDocumentDefinitions = {
    pageSize: { width: 10_000, height: 10_000 },
    defaultStyle: defaultStyle(fonts),
    content: words.map(({ node }) => node as unknown as Content),
    // pdfmake asks for the first page's background once every node is measured, and before a line is laid out.
    background: () => {
      throw new Measured()
    },
  }
  try {
    await engine.run(definition, fonts.engine)
    throw new Error('pdfmake wrote a PDF instead of measuring')
  } catch (error) {
    if (!(error instanceof Measured)) throw error
  }
  for (const { table, column, node } of words) {
    const widest = node['_minWidth']
    if (typeof widest !== 'number') throw new Error(`pdfmake measured no word of column ${column}`)
    const own = needs.get(table) ?? new Map<string, number>()
    own.set(column, Math.max(own.get(column) ?? 0, up(widest + 2 * PADDING_X)))
    needs.set(table, own)
  }
  return needs
}
