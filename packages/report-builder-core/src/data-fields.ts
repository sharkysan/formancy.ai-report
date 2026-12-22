/**
 * The fields of the data a report reads, listed for a person to place, and
 * what each becomes where it is put (0106).
 *
 * A field read once per report prints on the page: a text that holds it, or
 * an image that draws it. One read once per row prints in a table: a column
 * of its own, titled by the field's label, in any table the report holds,
 * or, in a report with none, a table with that one column. Nothing here
 * decides whether a place takes it: the validator does, asked by the drop
 * targets for a component and by the session for a column.
 */
import { insertColumn, insertComponent } from '@formancy/report-core'
import type { Location } from '@formancy/report-core'
import { componentAt, DATASET_ROLES, MAX_TABLE_COLUMNS, walkComponents } from '@formancy/report-spec'
import type { Component, FieldContract, FieldType, ReportDefinition, TableColumn, TableComponent } from '@formancy/report-spec'
import type { Edit } from './edits.js'
import { columnKey } from './labels.js'
import type { DragSubject } from './model.js'
import type { ColumnPlace, DataFieldsState, FieldSubject } from './model-data.js'
import { ALIGN, imageOf, printedField, tableOf, textOf } from './palette.js'
import type { EditorText } from './text.js'

/** Whether `place` is a column's and not a component's. */
export function isColumnPlace(place: Location | ColumnPlace): place is ColumnPlace {
  return 'table' in place
}

/** The field's contract, or undefined for one the report's data does not have. */
export function contractOf(report: ReportDefinition, { dataset, field }: FieldSubject): FieldContract | undefined {
  return report.datasets[dataset]?.fields.find((candidate) => candidate.id === field)
}

/** What a field is called: its label, with its id where another field of its dataset has the same. */
export function fieldLabel(report: ReportDefinition, subject: FieldSubject): string {
  const fields = report.datasets[subject.dataset]?.fields ?? []
  const label = fields.find((candidate) => candidate.id === subject.field)?.label ?? subject.field
  return fields.filter((candidate) => candidate.label === label).length > 1 ? `${label} (${subject.field})` : label
}

/** Every field the report's data has, by dataset, as the pane lists them. */
export function dataFields(report: ReportDefinition, t: EditorText): DataFieldsState {
  const groups = DATASET_ROLES.flatMap((dataset) => {
    const contract = report.datasets[dataset]
    if (contract === undefined) return []
    const fields = contract.fields.map(({ id, type }) => {
      const label = fieldLabel(report, { dataset, field: id })
      const unavailable = dataset === 'detail' && type === 'image' ? t('data.rowImage', { name: label }) : null
      return { key: `${dataset} ${id}`, dataset, field: id, label, type: t(`data.type.${type}`), unavailable }
    })
    return [{ dataset, label: t(`data.${dataset}`), fields }]
  })
  return { groups, empty: groups.length === 0 ? t('data.empty') : null }
}

/** The report's tables with room for a column more, in the order they stand in. */
export function tablesWithRoom(report: ReportDefinition): readonly TableComponent[] {
  return walkComponents(report).flatMap(({ component }) => (component.kind === 'table' && component.columns.length < MAX_TABLE_COLUMNS ? [component] : []))
}

/** Whether the report still has what a drag places: a component it holds, a field of its data; a new component always. */
export function stillThere(report: ReportDefinition, subject: DragSubject): boolean {
  if ('field' in subject) return contractOf(report, subject) !== undefined
  return !('id' in subject) || componentAt(report, subject.id) !== undefined
}

/** Whether a field read once per row goes into a table the report holds, rather than bring one with it. */
export function goesIntoTable(report: ReportDefinition, { dataset }: FieldSubject): boolean {
  return dataset === 'detail' && walkComponents(report).some(({ component }) => component.kind === 'table')
}

/** The component `subject` is on the page, or null where it is a column, cannot be placed, or is no field of the report. */
export function fieldComponent(report: ReportDefinition, subject: FieldSubject): Component | null {
  const contract = contractOf(report, subject)
  if (contract === undefined || goesIntoTable(report, subject)) return null
  const ref = { dataset: subject.dataset, field: subject.field } as const
  if (subject.dataset === 'detail') return contract.type === 'image' ? null : tableOf(report, contract)
  return contract.type === 'image' ? imageOf(report, { kind: 'field', field: ref }) : textOf(report, [printedField('header', contract)])
}

/**
 * How wide a new column is, in points, by what it holds: a short word, a
 * number, a date. Chosen from what printed in the corpus's starters, each of
 * their rows' fields put into their table at eight widths on 22 December
 * 2026: with these the order confirmation and the payment reminder print
 * every field but a description, and the sales report the three that any
 * width prints (0106). A person sets it once they see it.
 */
const WIDTHS: { readonly [T in FieldType]: number } = {
  string: 64,
  integer: 48,
  decimal: 60,
  boolean: 44,
  date: 60,
  datetime: 90,
  instant: 90,
  image: 64,
}
/** What a new column leaves each column that fills the rest: room for the long words of a description, measured as the widths were. */
const LEFT_TO_FILL = 96
/** The narrowest a new column is made. */
const NARROWEST = 36

/**
 * The width of a column of `type` put into `table`, `room` wide: its type's,
 * or less where the columns that fill the rest would be left too little for
 * a word. One that filled the rest too would halve them, and the renderer
 * refuses a word its column does not hold: in most of the starters' tables
 * the report would no longer print.
 */
function columnWidth(table: TableComponent, type: FieldType, room: number): number {
  const widths = table.columns.map((column) => column.width)
  const fills = widths.filter((width) => width === 'fill').length
  const taken = widths.reduce<number>((sum, width) => sum + (width === 'fill' ? 0 : width), 0)
  const spare = Math.floor(room - taken - fills * LEFT_TO_FILL)
  return Math.max(NARROWEST, Math.min(WIDTHS[type], spare))
}

/** The column `subject` is in `table`, `room` wide, its id one the table does not have. */
function fieldColumn(table: TableComponent, contract: FieldContract, room: number): TableColumn {
  const taken = new Set(table.columns.map((column) => column.id))
  let n = table.columns.length + 1
  while (taken.has(`column-${String(n)}`)) n += 1
  return {
    id: `column-${String(n)}`,
    header: contract.label,
    width: columnWidth(table, contract.type, room),
    align: ALIGN[contract.type],
    value: printedField('detail', contract),
  }
}

/** A field's edit, and the key of what it puts in, which its label is found by once it is there. */
export interface FieldEdit {
  readonly edit: Edit
  readonly key: string
}

/** The edit that puts `subject` at `place`, or null where it has nothing to put there; `widthOf` says how wide a table stands. */
export function fieldEdit(
  report: ReportDefinition,
  subject: FieldSubject,
  place: Location | ColumnPlace,
  widthOf: (table: string) => number,
): FieldEdit | null {
  if (!isColumnPlace(place)) {
    const component = fieldComponent(report, subject)
    if (component === null) return null
    const edit: Edit = {
      command: (r) => insertComponent(r, place, component),
      step: { do: 'insert', kind: component.kind },
      announce: 'status.inserted',
      then: () => ({ id: component.id }),
    }
    return { edit, key: component.id }
  }
  const table = componentAt(report, place.table)?.component
  const contract = contractOf(report, subject)
  if (table?.kind !== 'table' || contract === undefined) return null
  const column = fieldColumn(table, contract, widthOf(table.id))
  const edit: Edit = {
    command: (r) => insertColumn(r, table.id, place.column, column),
    step: { do: 'insert', kind: 'tableColumn' },
    announce: 'status.inserted',
    then: () => ({ id: table.id, column: column.id }),
  }
  return { edit, key: columnKey(table.id, column.id) }
}
