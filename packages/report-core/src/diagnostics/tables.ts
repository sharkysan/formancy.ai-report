/**
 * A total of every row printed under a table that prints some of them
 * (0062). A table with a condition prints the rows it selects, and its
 * total rows read `table`, the totals of those rows; `totals` is still
 * every detail row's. A total row that prints an aggregate over the
 * report, or an expression that reads `totals` and not `table`, prints a
 * number of rows the table does not show, under them, where it reads as
 * theirs. It renders as written: a grand total under a part of the rows,
 * labelled as one, is a line an author may mean, so it is a warning.
 *
 * Only the table's total rows are said. A group's header and footer print
 * a group's share of every row more often than by mistake, and an
 * expression that reads both names compares the table's rows with every
 * row on purpose. What an expression reads is asked of the parser, as the
 * compiler asks it (`reads.ts`).
 */
import { walkComponents } from '@formancy/report-spec'
import type { Inline, ReportDefinition } from '@formancy/report-spec'
import { expressionReads } from '../expressions/reads.js'
import { diagnostic } from './codes.js'
import type { Diagnostic } from './codes.js'
import { sentence } from './sentences.js'
import type { Sentence } from './sentences.js'

/** What is said of a total row's cell of the table `table` that prints a total of every row, and where; undefined for one that prints none. */
function everyRow(table: string, value: Inline, path: string): { readonly said: Sentence; readonly path: string } | undefined {
  if (value.kind === 'aggregate' && value.over === 'report') {
    return { said: sentence('everyRowAggregate', { table, aggregate: value.aggregate }), path: `${path}/over` }
  }
  if (value.kind !== 'expression') return undefined
  const reads = expressionReads([value.expression.cel])
  if (!reads.has('totals') || reads.has('table')) return undefined
  return { said: sentence('everyRowExpression', { table }), path: `${path}/expression/cel` }
}

export function tableDiagnostics(report: ReportDefinition): Diagnostic[] {
  const found: Diagnostic[] = []
  for (const { component, path } of walkComponents(report)) {
    if (component.kind !== 'table' || component.rowsWhen === undefined) continue
    for (const [row, { cells }] of (component.totals ?? []).entries()) {
      for (const [index, cell] of cells.entries()) {
        const every = everyRow(component.id, cell.value, `${path}/totals/${row}/cells/${index}/value`)
        if (every !== undefined) found.push(diagnostic('total-of-every-row', every.said, { path: every.path, componentId: component.id }))
      }
    }
  }
  return found
}
