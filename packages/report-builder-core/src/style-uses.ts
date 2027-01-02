/**
 * Where a print style is named: a component's style, a rule that applies
 * one, a table's heading, a column, a group heading and a total row. A date
 * format's `style` is short, medium or long, never a print style, and is
 * not counted (0156).
 */
import { walkComponents } from '@formancy/report-spec'
import type { ReportDefinition, StyleRule, TableComponent, TableFooterRow } from '@formancy/report-spec'
import { columnKey } from './labels.js'
import type { Selection } from './model.js'
import type { EditorText } from './text.js'

/** One place a print style is named. */
export interface StyleUse {
  readonly style: string
  readonly path: string
  readonly selection: Selection
  readonly label: string
}

/** The rules' styles, each with the path of that rule. */
function ofRules(rules: readonly StyleRule[] | undefined, path: string, selection: Selection, label: string): StyleUse[] {
  return (rules ?? []).map((rule, index) => ({ style: rule.style, path: `${path}/styleWhen/${String(index)}/style`, selection, label }))
}

/** The styles a footer row names. */
function ofFooter(rows: readonly TableFooterRow[] | undefined, path: string, selection: Selection, label: string): StyleUse[] {
  return (rows ?? []).flatMap((row, index) => (row.style === undefined ? [] : [{ style: row.style, path: `${path}/${String(index)}/style`, selection, label }]))
}

/** Every print style `table` names, besides the table's own `style` and `styleWhen`. */
function ofTable(table: TableComponent, path: string, labels: ReadonlyMap<string, string>): StyleUse[] {
  const selection: Selection = { id: table.id }
  const label = labels.get(table.id) ?? table.id
  const heading = table.headerStyle === undefined ? [] : [{ style: table.headerStyle, path: `${path}/headerStyle`, selection, label }]
  const columns = table.columns.flatMap((column, index) => {
    const at = `${path}/columns/${String(index)}`
    const chosen: Selection = { id: table.id, column: column.id }
    const named = labels.get(columnKey(table.id, column.id)) ?? (column.header || column.id)
    const own = column.style === undefined ? [] : [{ style: column.style, path: `${at}/style`, selection: chosen, label: named }]
    return [...own, ...ofRules(column.styleWhen, at, chosen, named)]
  })
  const group =
    table.group === undefined
      ? []
      : [
          ...(table.group.headerStyle === undefined ? [] : [{ style: table.group.headerStyle, path: `${path}/group/headerStyle`, selection, label }]),
          ...ofFooter(table.group.footer, `${path}/group/footer`, selection, label),
        ]
  return [...heading, ...columns, ...group, ...ofFooter(table.totals, `${path}/totals`, selection, label)]
}

/** Every place a print style is named, in the order the report is walked. */
export function styleUses(report: ReportDefinition, _t?: EditorText, labels?: ReadonlyMap<string, string>): StyleUse[] {
  const named = labels ?? new Map<string, string>()
  return walkComponents(report).flatMap(({ component, path }) => {
    const selection: Selection = { id: component.id }
    const label = named.get(component.id) ?? component.id
    const own = component.style === undefined ? [] : [{ style: component.style, path: `${path}/style`, selection, label }]
    const rules = ofRules(component.styleWhen, path, selection, label)
    const table = component.kind === 'table' ? ofTable(component, path, named) : []
    return [...own, ...rules, ...table]
  })
}

/** The places `style` is named. */
export function usesOf(report: ReportDefinition, style: string, t: EditorText, labels: ReadonlyMap<string, string>): StyleUse[] {
  return styleUses(report, t, labels).filter((use) => use.style === style)
}

/**
 * Whether `id` is a style Anpassen minted for one text: `{base}-{called}`,
 * numbered when that name is taken, as `page-look.ts` names one. A size is
 * 4 to 96, with a hyphen for a decimal point; a colour is six hex digits.
 */
export function madeByPageLook(id: string): boolean {
  const numbered = /^(.*)-(\d+)$/.exec(id)
  if (numbered !== null && madeByPageLook(numbered[1] as string)) return true
  return /^(?:text|[a-z][a-z0-9-]*)-(?:bold|italic|face|page|like|[4-9]|[1-8]\d|9[0-6]|\d+-\d+|[0-9a-f]{6})$/.test(id)
}

/** The selections a use jumps to: unique, in walk order. */
export function jumpsOf(uses: readonly StyleUse[]): Selection[] {
  const seen = new Set<string>()
  const jumps: Selection[] = []
  for (const use of uses) {
    const key = 'column' in use.selection ? `${use.selection.id}/${use.selection.column}` : 'id' in use.selection ? use.selection.id : ''
    if (key === '' || seen.has(key)) continue
    seen.add(key)
    jumps.push(use.selection)
  }
  return jumps
}
