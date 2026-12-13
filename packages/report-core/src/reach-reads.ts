/**
 * What a payment reads beyond its own members, for `reach.ts` (0095): the
 * aggregates its amount or its texts read, to the end of the chain, and,
 * for the e-invoice and every payment that asks for its totals, what the
 * runtime reads its lines from and what the page prints of its totals.
 */
import { E_INVOICE_LINE_COLUMNS, E_INVOICE_NAMES } from '@formancy/report-spec'
import type { EInvoiceLineColumn, ReportDefinition } from '@formancy/report-spec'
import { AGGREGATE_NAMES, expressionReads, readsMember } from './expressions/reads.js'
import type { Held } from './reach-held.js'
import { same } from './same.js'

/** Whether the e-invoice is reached, and whether a payment is reached through what it reads, its values in either report given. */
export interface ReadChanges {
  readonly invoice: boolean
  readonly through: (values: readonly unknown[], valuesNow: readonly unknown[]) => boolean
}

/**
 * What changed between `before` and `after` that a payment reads beyond
 * its own members: whether the e-invoice is reached, and whether a payment
 * whose values are `values` in `before` and `valuesNow` in `after` -- its
 * members, or a condition -- is reached through what they read: an
 * aggregate either reads, to the end of the chain, declared otherwise, or,
 * where either reads the e-invoice's totals, `invoice`, `vatBasis` or
 * `vatAmount`, the e-invoice reached.
 *
 * The e-invoice is reached where its block changes, compared whole; where
 * what the runtime reads its lines from changes (`lineReads`); where what
 * the page prints of its totals changes (`printedTotals`); or through an
 * aggregate any of those reads. Which of its terms its totals are computed
 * from is the runtime's to say (`e-invoice-totals.ts`), and is not said
 * twice: a payment that reads its totals is reached wherever the e-invoice
 * is.
 *
 * What a payment reads is looked for only where something it could read
 * changed: an aggregate declared otherwise, or the e-invoice.
 */
export function readChanges(before: ReportDefinition, after: ReportDefinition, was: Held, is: Held): ReadChanges {
  const ids = new Set([...before.aggregates, ...after.aggregates].map(({ id }) => id))
  const redeclared = new Set([...ids].filter((id) => !same(aggregate(before, id), aggregate(after, id))))
  const [linesBefore, linesAfter] = [lineReads(before, was), lineReads(after, is)]
  const [totalsBefore, totalsAfter] = [printedTotals(was), printedTotals(is)]
  /** What `values` read in `before` and `valuesNow` in `after`. */
  const reads = (values: readonly unknown[], valuesNow: readonly unknown[]): readonly [Reads, Reads] => [readsOf(before, values), readsOf(after, valuesNow)]
  /** Whether either of `read` holds an aggregate declared otherwise. */
  const redefined = (read: readonly [Reads, Reads]): boolean => read.some(({ aggregates }) => [...aggregates].some((id) => redeclared.has(id)))
  const invoicing = before.eInvoice !== undefined || after.eInvoice !== undefined
  const invoice =
    invoicing &&
    (!same(before.eInvoice, after.eInvoice) ||
      !same(linesBefore, linesAfter) ||
      !same(totalsBefore, totalsAfter) ||
      (redeclared.size > 0 && redefined(reads([before.eInvoice, linesBefore, totalsBefore], [after.eInvoice, linesAfter, totalsAfter]))))
  return {
    invoice,
    through: (values, valuesNow) => {
      if (redeclared.size === 0 && !invoice) return false
      const read = reads(values, valuesNow)
      return redefined(read) || (invoice && read.some((found) => found.invoice))
    },
  }
}

/** What a payment, or an aggregate, reads beyond its own members: the aggregates it reads, by id, and whether it reads the e-invoice's totals. */
interface Reads {
  readonly aggregates: ReadonlySet<string>
  readonly invoice: boolean
}

/** Whether the expression `cel` reads `invoice`, `vatBasis` or `vatAmount`, by what the parser the compiler asks says it reads. */
function readsInvoice(cel: string): boolean {
  const read = expressionReads([cel])
  return E_INVOICE_NAMES.some((name) => read.has(name))
}

/**
 * What `values` read in `report`: each aggregate a run among them names,
 * each an expression among them reads, by what the parser the compiler
 * asks says it reads (`reads.ts`), one that reads `totals` whole reading
 * every aggregate, and each those aggregates read in turn, to the end of
 * the chain; and whether any reads the e-invoice's totals. A walk of the
 * values themselves, a run and an expression known by their shapes, so
 * that a member a payment holds is read wherever it holds a run or an
 * expression, with no list of its members to keep.
 */
function readsOf(report: ReportDefinition, values: readonly unknown[]): Reads {
  const aggregates = new Set<string>()
  let invoice = false
  const declared = report.aggregates.map(({ id }) => id)
  const walk = (value: unknown): void => {
    if (typeof value !== 'object' || value === null) return
    const record = value as Readonly<Record<string, unknown>>
    if (record.kind === 'aggregate' && typeof record.aggregate === 'string') aggregates.add(record.aggregate)
    if (typeof record.cel === 'string') {
      const read = expressionReads([record.cel])
      for (const id of declared) if (readsMember(read, AGGREGATE_NAMES, id)) aggregates.add(id)
      if (E_INVOICE_NAMES.some((name) => read.has(name))) invoice = true
    }
    for (const member of Object.values(record)) walk(member)
  }
  walk(values)
  // A set's walk visits what is added to it as it walks: each aggregate
  // read reads what its own value reads, to the end of the chain, and a
  // cycle, which the compiler diagnoses, ends where it began.
  for (const id of aggregates) walk(report.aggregates.find((found) => found.id === id)?.of)
  return { aggregates, invoice }
}

/** The aggregate `id` as `report` declares it; none where it declares none. */
function aggregate(report: ReportDefinition, id: string): unknown {
  return report.aggregates.find((declared) => declared.id === id)
}

const LINE_COLUMNS = Object.keys(E_INVOICE_LINE_COLUMNS) as EInvoiceLineColumn[]

/**
 * What the runtime reads an e-invoice's lines from in `report`, beyond its
 * block (`e-invoice-lines.ts`'s `readLines`): the value of each column the
 * e-invoice names, by the term it prints, and the order of the table's
 * rows, its group's field and direction, its sort and, where it has
 * either, the report's locale, which text is sorted in (`sort-group.ts`'s
 * `orderTable`): the order the XML holds the lines in. Not a column's
 * format or baseline, which print a value and never change the line: a
 * format that would round a term the XML writes as the data gives it
 * refuses the render. Nor anything else of the table: report-spec holds
 * it to every detail row, with no condition on it, its rows or a named
 * column, and no other table beside it (0062). None in a report that is
 * no e-invoice.
 */
function lineReads(report: ReportDefinition, components: Held): unknown {
  const lines = report.eInvoice?.lines
  if (lines === undefined) return undefined
  const table = components.table.get(lines.table)?.component
  const read = (term: EInvoiceLineColumn): unknown => {
    const value = table?.columns.find((column) => column.id === lines[term])?.value
    return value === undefined ? undefined : { ...value, format: undefined, baseline: undefined }
  }
  return {
    values: Object.fromEntries(LINE_COLUMNS.map((term) => [term, read(term)])),
    order: {
      group: table?.group === undefined ? undefined : [table.group.by, table.group.direction],
      sort: table?.sort,
      locale: table?.group === undefined && table?.sort === undefined ? undefined : report.locale,
    },
  }
}

/**
 * What the page prints of an e-invoice's totals, by the component that
 * prints it: each value that reads `invoice`, `vatBasis` or `vatAmount`,
 * an expression's run whole with its format, every condition the
 * component holds on its columns, and its effective condition, so that
 * a total printed otherwise, printed again, taken away or kept from
 * printing by a condition, or by what a condition reads, is the e-invoice
 * reached, as 0027 holds the page to the XML. Not its style: a total
 * restyled so that it cannot be read, white on white, is not compared
 * (0095's costs). A component that prints none is left out, and one
 * moved keeps what it prints. A code is
 * left out too: an EPC QR code that asks for the amount due, and a QR
 * code, are compared as payments of their own, the first reached with
 * the e-invoice wherever the e-invoice is.
 */
function printedTotals(components: Held): unknown {
  const found: Record<string, unknown> = {}
  // A component inside another is known by its identity among the report's components, never by its members' shape.
  const nested: ReadonlySet<unknown> = new Set(components.all.map(({ component }) => component))
  for (const { component, condition } of components.all) {
    if (component.kind === 'epcQrCode' || component.kind === 'qrCode') continue
    // Each by where it stands in the component, so that the members of an object are read in any order, as `same` reads them.
    const runs: Record<string, unknown> = {}
    const conditions: Record<string, unknown> = {}
    const walk = (value: unknown, holder: unknown, path: string, key: string): void => {
      if (typeof value !== 'object' || value === null) return
      const record = value as Readonly<Record<string, unknown>>
      // A component inside this one prints its own, and is read on its own.
      if (value !== component && nested.has(value)) return
      if (key === 'visibleWhen') conditions[path] = value
      if (typeof record.cel === 'string' && readsInvoice(record.cel)) {
        const run = holder as Readonly<Record<string, unknown>> | undefined
        runs[path] = run?.kind === 'expression' ? run : value
      }
      for (const [name, member] of Object.entries(record)) walk(member, value, `${path}/${name}`, name)
    }
    walk(component, undefined, '', '')
    if (Object.keys(runs).length > 0) found[component.id] = { runs, conditions, condition }
  }
  return found
}
