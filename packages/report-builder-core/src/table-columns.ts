/**
 * A table's columns, shown or not, as somebody who adapts a page is asked
 * (0132): "What does the customer see of each item?", a tick a column.
 *
 * A column is hidden by its condition, which says no, `visibleWhen:
 * { cel: 'false' }`: the format has no other way, and nothing of the
 * column is lost. Shown again, exactly that is taken away. What a tick
 * would do besides is not offered, and says why:
 *
 * - a column a total stands in, the table's or a group's: its footer cells hide
 *   with it, so a page would lose its total for an unwanted column;
 * - a column with a condition of its own, which a tick would throw away;
 * - the last one a table shows, without which it prints nothing.
 */
import { updateColumn } from '@formancy/report-core'
import { componentAt } from '@formancy/report-spec'
import type { ReportDefinition, TableColumn, TableComponent } from '@formancy/report-spec'
import type { EditorOutcome } from './model-actions.js'
import { DONE } from './model-actions.js'
import { columnKey } from './labels.js'
import type { PartLent } from './part-actions.js'
import type { OutlineNode } from './model.js'
import type { EditorText, MessageId } from './text.js'

/** The condition that hides a column, whatever the data. */
const NEVER = 'false'

/** One column of a table, as a tick. */
export interface ColumnChoice {
  readonly column: string
  /** Its heading, as its outline row has it. */
  readonly label: string
  readonly shown: boolean
  readonly available: boolean
  /** Why it is not offered; null where it is. */
  readonly note: string | null
}

const hidden = (column: TableColumn): boolean => column.visibleWhen?.cel.trim() === NEVER

/** The columns a total stands in: a row's under the table, or under its group. */
function totalled(table: TableComponent): ReadonlySet<string> {
  const rows = [...(table.totals ?? []), ...(table.group?.footer ?? [])]
  return new Set(rows.flatMap(({ cells }) => cells.map(({ column }) => column)))
}

/** Why `column` is not offered to be shown or hidden, or undefined where it is. */
function kept(table: TableComponent, column: TableColumn, totals: ReadonlySet<string>): MessageId | undefined {
  if (hidden(column)) return undefined
  if (column.visibleWhen !== undefined) return 'column.depends'
  if (totals.has(column.id)) return 'column.holdsTotals'
  return table.columns.filter((each) => !hidden(each)).length === 1 ? 'column.last' : undefined
}

const tableOf = (report: ReportDefinition, id: string): TableComponent | undefined => {
  const found = componentAt(report, id)?.component
  return found?.kind === 'table' ? found : undefined
}

/** `label` without what tells it apart from another table's of the same heading: under its own table there is none. */
const headed = (label: string, ...ids: readonly string[]): string => {
  const end = ids.map((id) => ` (${id})`).find((each) => label.endsWith(each))
  return end === undefined ? label : label.slice(0, -end.length)
}

/** The ticks for the columns of the table `id`, in their order, each called by `labelOf`; none for what is no table. */
function choicesOf(report: ReportDefinition, id: string, labelOf: (column: string) => string | undefined, t: EditorText): readonly ColumnChoice[] {
  const table = tableOf(report, id)
  if (table === undefined) return []
  const totals = totalled(table)
  return table.columns.map((column) => {
    const why = kept(table, column, totals)
    return {
      column: column.id,
      label: headed(labelOf(column.id) ?? column.id, columnKey(id, column.id), column.id),
      shown: !hidden(column),
      available: why === undefined,
      note: why === undefined ? null : t(why),
    }
  })
}

/** The ticks for the columns of the table whose outline row is `table`, each called as its own row is; none for what is no table. */
export function columnChoices(report: ReportDefinition, table: OutlineNode, t: EditorText): readonly ColumnChoice[] {
  return choicesOf(report, table.id, (column) => table.children.find((child) => child.column === column)?.label, t)
}

/** Shows or hides a column of the table `id`, one undo step; refused, saying why, where no tick is offered for it. */
export function showColumn(
  lent: PartLent,
  t: EditorText,
  { id, column, shown }: { readonly id: string; readonly column: string; readonly shown: boolean },
): EditorOutcome {
  const { report, labels } = lent.current()
  const choice = choicesOf(report, id, (each) => labels.get(columnKey(id, each)), t).find((each) => each.column === column)
  if (choice === undefined) return lent.refuse('not-found', t('status.notFound', { name: columnKey(id, column) }))
  if (choice.shown === shown) return DONE
  if (choice.note !== null) return lent.refuse('unavailable', choice.note)
  return lent.applyEdit(
    {
      command: (current) => updateColumn(current, id, column, { visibleWhen: shown ? null : { cel: NEVER } }),
      step: { do: 'said', id: shown ? 'history.columnShown' : 'history.columnHidden' },
      announce: shown ? 'status.columnShown' : 'status.columnHidden',
      then: () => lent.local().selection,
    },
    () => choice.label,
  )
}
