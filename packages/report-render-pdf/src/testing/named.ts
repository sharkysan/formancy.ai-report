import type { Block, ResolvedDocument } from '@formancy/report-runtime'

/**
 * `document` with every block named by a component and every table column
 * by a column, as the runtime names those it resolves (0101): the corpus's
 * documents are written by hand and name none. A block or a column that
 * names one keeps it; the others are named `b1`, `b2`, ... and `c1`, `c2`,
 * ... in the order the regions and their blocks are walked.
 */
export function named(document: ResolvedDocument): ResolvedDocument {
  let blocks = 0
  let columns = 0
  const name = (block: Block): Block => {
    const id = block.id ?? `b${++blocks}`
    switch (block.kind) {
      case 'section':
      case 'keepTogether':
        return { ...block, id, blocks: block.blocks.map(name) }
      case 'columns':
        return { ...block, id, columns: block.columns.map((slot) => ({ ...slot, blocks: slot.blocks.map(name) })) }
      case 'table':
        return { ...block, id, columns: block.columns.map((column) => ({ ...column, id: column.id ?? `c${++columns}` })) }
      default:
        return { ...block, id }
    }
  }
  return {
    ...document,
    ...(document.firstPageHeader === undefined ? {} : { firstPageHeader: document.firstPageHeader.map(name) }),
    pageHeader: document.pageHeader.map(name),
    body: document.body.map(name),
    pageFooter: document.pageFooter.map(name),
  }
}
