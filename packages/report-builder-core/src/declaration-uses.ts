/**
 * Where a total or a parameter is read: a run, a footer cell, an
 * expression the compiler's walk names, and a payment's amount (0158).
 */
import { expressionReads, expressionSites, readsMember, AGGREGATE_NAMES, PARAMETER_NAMES } from '@formancy/report-core'
import { walkComponents } from '@formancy/report-spec'
import type { Component, Inline, ReportDefinition, TableComponent } from '@formancy/report-spec'
import type { ReadKind } from '@formancy/report-core'
import { columnKey, partLabel } from './labels.js'
import type { Selection } from './model.js'
import type { EditorText } from './text.js'

/** One place a total or a parameter is read. */
export interface DeclarationUse {
  readonly id: string
  readonly path: string
  readonly selection: Selection
  readonly label: string
}

const namesOf = (kind: ReadKind): readonly string[] => (kind === 'aggregate' ? AGGREGATE_NAMES : PARAMETER_NAMES)

/** Whether `run` reads `id`. */
function runReads(run: Inline, kind: ReadKind, id: string): boolean {
  return kind === 'aggregate' ? run.kind === 'aggregate' && run.aggregate === id : run.kind === 'parameter' && run.parameter === id
}

/** Runs of `component` that read `id`, each a use at that component. */
function runsOf(component: Component): readonly Inline[] {
  switch (component.kind) {
    case 'text':
      return component.content
    case 'qrCode':
      return component.content
    case 'epcQrCode':
      return [
        ...component.iban,
        ...component.beneficiary,
        ...(component.bic ?? []),
        ...(component.reference ?? []),
        ...(component.text ?? []),
        ...(component.information ?? []),
      ]
    case 'signingPlace':
      return component.caption
    default:
      return []
  }
}

/** Uses in a table's columns, group and totals. */
function tableUses(table: TableComponent, path: string, kind: ReadKind, id: string, labels: ReadonlyMap<string, string>): DeclarationUse[] {
  const selection: Selection = { id: table.id }
  const label = labels.get(table.id) ?? table.id
  const columns = table.columns.flatMap((column, index) => {
    if (!runReads(column.value, kind, id)) return []
    const chosen: Selection = { id: table.id, column: column.id }
    return [{ id, path: `${path}/columns/${String(index)}/value`, selection: chosen, label: labels.get(columnKey(table.id, column.id)) ?? column.id }]
  })
  const footer = (rows: TableComponent['totals'], at: string): DeclarationUse[] =>
    (rows ?? []).flatMap((row, rowIndex) =>
      row.cells.flatMap((cell, cellIndex) =>
        runReads(cell.value, kind, id) ? [{ id, path: `${at}/${String(rowIndex)}/cells/${String(cellIndex)}`, selection, label }] : [],
      ),
    )
  const header = table.group?.header.some((run) => runReads(run, kind, id)) === true ? [{ id, path: `${path}/group/header`, selection, label }] : []
  const group = table.group === undefined ? [] : [...header, ...footer(table.group.footer, `${path}/group/footer`)]
  return [...columns, ...group, ...footer(table.totals, `${path}/totals`)]
}

/** Every place `id` is read, in walk order, expressions after the runs of their component. */
export function declarationUses(report: ReportDefinition, kind: ReadKind, id: string, labels: ReadonlyMap<string, string>, t?: EditorText): DeclarationUse[] {
  const uses: DeclarationUse[] = []
  for (const { component, path } of walkComponents(report)) {
    const selection: Selection = { id: component.id }
    const label = labels.get(component.id) ?? component.id
    if (runsOf(component).some((run) => runReads(run, kind, id))) uses.push({ id, path, selection, label })
    if (component.kind === 'table') uses.push(...tableUses(component, path, kind, id, labels))
  }
  const names = namesOf(kind)
  for (const site of expressionSites(report)) {
    if (!readsMember(expressionReads([site.cel]), names, id)) continue
    const selection: Selection =
      site.componentId !== undefined
        ? site.columnId === undefined
          ? { id: site.componentId }
          : { id: site.componentId, column: site.columnId }
        : site.path.startsWith('/paymentPart')
          ? { part: 'paymentPart' }
          : site.path.startsWith('/eInvoice')
            ? { part: 'eInvoice' }
            : { id: site.path }
    const label =
      'part' in selection
        ? t === undefined
          ? selection.part
          : partLabel(selection.part, t)
        : 'column' in selection
          ? (labels.get(columnKey(selection.id, selection.column)) ?? selection.column)
          : 'id' in selection
            ? (labels.get(selection.id) ?? selection.id)
            : id
    if (!uses.some((use) => use.path === site.path)) uses.push({ id, path: site.path, selection, label })
  }
  return uses
}

/** The selections a use jumps to: unique, in walk order. A path that is no component is left out. */
export function declarationJumps(uses: readonly DeclarationUse[]): { readonly selection: Selection; readonly label: string }[] {
  const seen = new Set<string>()
  const jumps: { selection: Selection; label: string }[] = []
  for (const use of uses) {
    if ('id' in use.selection && !use.selection.id.startsWith('/') && use.selection.id !== '') {
      const key = 'column' in use.selection ? `${use.selection.id}/${use.selection.column}` : use.selection.id
      if (seen.has(key)) continue
      seen.add(key)
      jumps.push({ selection: use.selection, label: use.label })
    } else if ('part' in use.selection) {
      if (seen.has(use.selection.part)) continue
      seen.add(use.selection.part)
      jumps.push({ selection: use.selection, label: use.label })
    }
  }
  return jumps
}
