/**
 * What a style's list does to the report: put a look, rename in one step,
 * replace every user and take the style away, each through report-core
 * (0156). A put cannot rename, and a remove does not chase references, so
 * both are one turn of commands the session then validates whole.
 */
import { putStyle, removeStyle, setGroup, updateColumn, updateComponent, updateFooterRow } from '@formancy/report-core'
import type { Command } from '@formancy/report-core'
import { componentAt, isIdentifier, walkComponents } from '@formancy/report-spec'
import type { PrintStyle, ReportDefinition, StyleRule, TableComponent, TableGroup } from '@formancy/report-spec'
import type { Look } from './page-look.js'
import { inTurn, START } from './page-whites.js'

/** `style` without its id: what `putStyle` takes. */
export function lookOfStyle(style: PrintStyle): Look {
  const { id: _, ...look } = style
  return look
}

/** The style `id`, or undefined. */
export const styleNamed = (report: ReportDefinition, id: string): PrintStyle | undefined => report.styles.find((style) => style.id === id)

/** An id no style of `report` has: `fresh`, then `fresh2`, `fresh3`. */
export function freshStyleId(report: ReportDefinition): string {
  const taken = new Set(report.styles.map(({ id }) => id))
  if (!taken.has('fresh')) return 'fresh'
  for (let number = 2; ; number += 1) {
    const id = `fresh${String(number)}`
    if (!taken.has(id)) return id
  }
}

/** `look` with `key` set to `value`, or without `key` where `value` is null or false. */
export function withLook(look: Look, key: keyof Look, value: Look[keyof Look] | null): Look {
  const next = { ...look }
  if (value === null || value === false) delete next[key]
  else (next as Record<string, unknown>)[key] = value
  return next
}

/** Rules with `from` written as `to`, or without those rules where `to` is null. */
function rulesWritten(rules: readonly StyleRule[] | undefined, from: string, to: string | null): readonly StyleRule[] | null | undefined {
  if (rules === undefined) return undefined
  const next = rules.flatMap((rule) => (rule.style !== from ? [rule] : to === null ? [] : [{ ...rule, style: to }]))
  return next.length === 0 ? null : next
}

/** The group with every mention of `from` written as `to`. */
function groupWritten(group: TableGroup, from: string, to: string | null): TableGroup {
  const { headerStyle, footer, ...rest } = group
  const nextHeader = headerStyle === from ? to : headerStyle
  return {
    ...rest,
    footer: footer.map((row) => {
      const style = row.style === from ? to : row.style
      const { style: _s, ...cells } = row
      return { ...cells, ...(style === null || style === undefined ? {} : { style }) }
    }),
    ...(nextHeader === null || nextHeader === undefined ? {} : { headerStyle: nextHeader }),
  }
}

/** The table with every mention of `from` written as `to`. */
function tableWritten(table: TableComponent, from: string, to: string | null): TableComponent {
  const columns = table.columns.map((column) => {
    const style = column.style === from ? to : column.style
    const styleWhen = rulesWritten(column.styleWhen, from, to)
    const { style: _s, styleWhen: _w, ...rest } = column
    return { ...rest, ...(style === null || style === undefined ? {} : { style }), ...(styleWhen === null || styleWhen === undefined ? {} : { styleWhen }) }
  })
  const headerStyle = table.headerStyle === from ? to : table.headerStyle
  const totals = table.totals?.map((row) => {
    const style = row.style === from ? to : row.style
    const { style: _s, ...rest } = row
    return { ...rest, ...(style === null || style === undefined ? {} : { style }) }
  })
  const { headerStyle: _h, totals: _t, group, columns: _c, ...rest } = table
  return {
    ...rest,
    columns,
    ...(headerStyle === null || headerStyle === undefined ? {} : { headerStyle }),
    ...(totals === undefined ? {} : { totals }),
    ...(group === undefined ? {} : { group: groupWritten(group, from, to) }),
  }
}

/** Every user of `from` written as `to`, or without it where `to` is null. */
export function rewriteUsers(from: string, to: string | null): Command<object> {
  return (report) => {
    const steps: Command<object>[] = []
    for (const { component } of walkComponents(report)) {
      if (component.style === from) steps.push((now) => updateComponent(now, component.id, component.kind, { style: to }))
      if (component.styleWhen?.some((rule) => rule.style === from)) {
        const styleWhen = rulesWritten(component.styleWhen, from, to) ?? null
        steps.push((now) => updateComponent(now, component.id, component.kind, { styleWhen }))
      }
      if (component.kind !== 'table') continue
      const table = component
      if (table.headerStyle === from) steps.push((now) => updateComponent(now, table.id, 'table', { headerStyle: to }))
      for (const column of table.columns) {
        if (column.style !== from && !column.styleWhen?.some((rule) => rule.style === from)) continue
        steps.push((now) => {
          const found = componentAt(now, table.id)?.component
          if (found?.kind !== 'table') return START(now)
          const next = tableWritten(found, from, to).columns.find((candidate) => candidate.id === column.id)
          if (next === undefined) return START(now)
          return updateColumn(now, table.id, column.id, { style: next.style ?? null, styleWhen: next.styleWhen ?? null })
        })
      }
      if (table.group?.headerStyle === from || table.group?.footer.some((row) => row.style === from))
        steps.push((now) => {
          const found = componentAt(now, table.id)?.component
          if (found?.kind !== 'table' || found.group === undefined) return START(now)
          return setGroup(now, table.id, tableWritten(found, from, to).group ?? null)
        })
      table.totals?.forEach((row, index) => {
        if (row.style !== from) return
        steps.push((now) => updateFooterRow(now, table.id, 'totals', index, { style: to }))
      })
    }
    return steps.length === 0 ? START(report) : inTurn(steps)(report)
  }
}

/** `id` given `look`, kept where it stands. */
export const writeStyle =
  (id: string, look: Look): Command<object> =>
  (report) =>
    putStyle(report, id, look)

/** A new style `id` with an empty look, at the end of the list. */
export const addStyle =
  (id: string): Command<object> =>
  (report) =>
    putStyle(report, id, {})

/**
 * `from` named `to`: the new style, every user, the old one gone. Refused
 * where `to` is no identifier or a style the report already has.
 */
export function renameStyle(from: string, to: string): Command<object> {
  return (report) => {
    const style = styleNamed(report, from)
    if (style === undefined) return { ok: false, code: 'not-found', message: `no style is "${from}"`, path: '/styles' }
    if (from === to) return START(report)
    if (!isIdentifier(to)) return { ok: false, code: 'invalid-document', message: 'the new name is not an identifier', path: '/styles' }
    if (styleNamed(report, to) !== undefined) return { ok: false, code: 'already-declared', message: `a style is already declared as "${to}"`, path: '/styles' }
    return inTurn([writeStyle(to, lookOfStyle(style)), rewriteUsers(from, to), (now) => removeStyle(now, from)])(report)
  }
}

/** `id` taken away, every user written as `replacement` first, or left without a style where it is null. */
export function removeStyleReplacing(id: string, replacement: string | null): Command<object> {
  return (report) => {
    if (styleNamed(report, id) === undefined) return { ok: false, code: 'not-found', message: `no style is "${id}"`, path: '/styles' }
    if (replacement !== null && styleNamed(report, replacement) === undefined)
      return { ok: false, code: 'not-found', message: `no style is "${replacement}"`, path: '/styles' }
    if (replacement === id) return START(report)
    return inTurn([rewriteUsers(id, replacement), (now) => removeStyle(now, id)])(report)
  }
}

/** An unused style taken away. */
export const dropStyle =
  (id: string): Command<object> =>
  (report) =>
    removeStyle(report, id)
