/**
 * How a text looks, and the style it is said by. A style is every text's
 * that names it, and a table's too; whoever changes one text means that
 * text. So a look is given to one component at a time: by the style it has,
 * where nobody else wears that, else by one of the report's that says the
 * same, else by a new one.
 */
import { putStyle, removeStyle, updateComponent } from '@formancy/report-core'
import type { Command } from '@formancy/report-core'
import { componentAt, DEFAULT_TEXT_SIZES } from '@formancy/report-spec'
import type { Component, PrintStyle, ReportDefinition } from '@formancy/report-spec'
import { inTurn, START } from './page-whites.js'

export type Look = Omit<PrintStyle, 'id'>

/** What a text prints in that names no style, or one that says nothing of it: the format's 10 points, upright, black, at the left. */
export const PLAIN = Object.freeze({ size: DEFAULT_TEXT_SIZES.text, bold: false, italic: false, color: '#000000', align: 'left' } as const)

export const lookOf = (report: ReportDefinition, { style }: Component): Look => {
  const { id: _, ...look } = report.styles.find(({ id }) => id === style) ?? { id: '' }
  return look
}

/** `look` with nothing in it that is so without being said. */
export const spoken = (look: Look): Look => Object.fromEntries(Object.entries(look).filter(([key, value]) => value !== PLAIN[key as keyof typeof PLAIN]))

export const same = (one: Look, other: Look): boolean => {
  const said = (look: Look): string => JSON.stringify(Object.entries(spoken(look)).toSorted(([a], [b]) => (a < b ? -1 : 1)))
  return said(one) === said(other)
}

/** Whether anything but the component `id` names the style `style`: another component, by a rule of its own too, or a table's head, group, column or foot, whichever level it stands at. */
function wornElsewhere(report: ReportDefinition, style: string, id: string): boolean {
  const names = (node: unknown): boolean => {
    if (Array.isArray(node)) return node.some(names)
    if (typeof node !== 'object' || node === null) return false
    const own = 'id' in node && node.id === id && 'kind' in node
    return Object.entries(node).some(([key, value]) => (key === 'style' || key === 'headerStyle' ? value === style && !own : names(value)))
  }
  return names(report.regions)
}

/** The command that gives the text `id` the look `wished`; `called` is what a new style is named by, after the one it had. */
export const dressed =
  (id: string, wished: Look, called: string): Command<object> =>
  (report) => {
    const text = componentAt(report, id)?.component
    if (text?.kind !== 'text' || same(wished, lookOf(report, text))) return START(report)
    const own = text.style !== undefined && !wornElsewhere(report, text.style, id) ? text.style : undefined
    const wear =
      (style: string | null): Command<object> =>
      (now) =>
        updateComponent(now, id, 'text', { style })
    const found = report.styles.find(({ id: each, ...look }) => each !== own && same(look, wished))
    // One made from the look it goes back to is nobody's then, and goes with it; one the template declares stays, worn or not.
    const back = found?.id ?? null
    const made = own?.startsWith(`${back ?? 'text'}-`) === true ? own : undefined
    if (same(wished, {}) || found !== undefined)
      return inTurn([wear(back), ...(made === undefined ? [] : [(now: ReportDefinition) => removeStyle(now, made)])])(report)
    if (own !== undefined) return putStyle(report, own, spoken(wished))
    const taken = new Set(report.styles.map((style) => style.id))
    const base = `${text.style ?? 'text'}-${called}`.slice(0, 60)
    let fresh = base
    for (let number = 2; taken.has(fresh); number += 1) fresh = `${base}-${String(number)}`
    return inTurn([(now) => putStyle(now, fresh, spoken(wished)), wear(fresh)])(report)
  }
