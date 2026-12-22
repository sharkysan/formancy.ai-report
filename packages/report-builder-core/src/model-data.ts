/**
 * What the state says of the data a report reads (0106): its fields, by the
 * dataset that gives them, each with what it holds and whether it can be
 * placed. A builder lists them in their pane and drags one as it drags a
 * palette's entry; what one becomes where it is put is the editor's.
 */
import type { DatasetRole } from '@formancy/report-spec'

/** A field of the report's data, to be placed: which dataset gives it, and its id there. */
export interface FieldSubject {
  readonly dataset: DatasetRole
  readonly field: string
}

/** Where a column goes: a table, by its id, and its place among the table's columns. */
export interface ColumnPlace {
  readonly table: string
  readonly column: number
}

export interface DataField extends FieldSubject {
  /** The field across both datasets: "detail amount". */
  readonly key: string
  /** Its label, as the report's data contract gives it, with its id where another of its dataset has the same. */
  readonly label: string
  /** What it holds, in the editor's words: "number", "date". */
  readonly type: string
  /** Why it cannot be placed, or null: the entry stays listed, focusable, and says so. */
  readonly unavailable: string | null
}

export interface DataFieldGroup {
  readonly dataset: DatasetRole
  /** When the dataset's fields are read: "Once per report", "Once per row". */
  readonly label: string
  readonly fields: readonly DataField[]
}

export interface DataFieldsState {
  /** One a dataset the report reads, the header's first; empty for a report that reads none. */
  readonly groups: readonly DataFieldGroup[]
  /** Said in place of the list by a report that reads no data; null otherwise. */
  readonly empty: string | null
}
