/**
 * How far down page 1 what stands over the address in an envelope's window
 * goes (0141), reckoned from the report as the design view reckons it
 * (`geometry.ts`): what the white there may still grow by, and what an act
 * would push into the window.
 */
import { tryEdit } from '@formancy/report-core'
import type { Command } from '@formancy/report-core'
import { ENVELOPE_WINDOW } from '@formancy/report-spec'
import type { ColumnsComponent, Component, EnvelopeWindow, RegionName, ReportDefinition } from '@formancy/report-spec'
import { layoutReport, lineAbout, listKey } from './geometry.js'

/** The room a print leaves between what stands in a page's head and what follows, in points: `REGION_GAP` of report-render-pdf. */
export const UNDER_A_HEAD = 6

/** How far a height that is reckoned may be off, in points. */
export const ABOUT = 0.5

/** The line of the label the runtime heads a copy's page with, in points, as the design view reckons one. */
const LABEL_LINE = 9.6

/** The row of the page's head with the address in a window; undefined where there is none. */
export const windowRow = (report: ReportDefinition): ColumnsComponent | undefined =>
  report.regions.reportHeader.find((component): component is ColumnsComponent => component.kind === 'columns' && component.envelopeWindow !== undefined)

/** What stands over the row or the part `id` of the page's head, in the order it prints: page 1's header, then what is before it. */
export interface Over {
  /** How far down the paper the last thing with ink in it ends, in points, about. */
  readonly ends: number
  /** How far down what stands in the width of a window on the side asked for ends: a logo at the other side of the page is not seen. */
  readonly seen: number
  /** The white between those things, from the top. */
  readonly whites: readonly { readonly id: string; readonly height: number }[]
}

/** What prints of `component`, out of the frames around it, and out of the columns it stands in. */
function inkIn(component: Component): readonly Component[] {
  if (component.kind === 'spacer') return []
  if (component.kind === 'columns') return component.columns.flatMap(({ components }) => components.flatMap(inkIn))
  return component.kind === 'section' || component.kind === 'keepTogether' ? component.components.flatMap(inkIn) : [component]
}

export function overIt(report: ReportDefinition, id: string, side: EnvelopeWindow): Over {
  const layout = layoutReport(report)
  const own: RegionName = report.regions.firstPageHeader === undefined ? 'pageHeader' : 'firstPageHeader'
  const header = report.regions[own] ?? []
  const { reportHeader } = report.regions
  const before = reportHeader.slice(
    0,
    reportHeader.findIndex((component) => component.id === id),
  )
  const { top } = report.page.margins
  const start = (region: RegionName): number => layout.lists.get(listKey({ region }))?.y ?? 0
  const boxOf = (component: Component) => layout.parts.find((part) => part.key === component.id)?.box ?? { x: 0, y: 0, width: 0, height: 0 }
  // An XRechnung's page is headed as the copy it is, in every render (0038): a line of 8 points over all of it.
  const labelled = report.eInvoice?.kind === 'xrechnung' ? LABEL_LINE : 0
  const headed = header.length > 0 || labelled > 0
  // The design view leaves room between two regions for their names, which the page does not have.
  const height = header.length === 0 ? 0 : boxOf(header.at(-1) as Component).y + boxOf(header.at(-1) as Component).height - start(own)
  const lies = [
    ...header.map((component) => ({ component, by: top + labelled - start(own) })),
    ...before.map((component) => ({ component, by: top + labelled + (headed ? height + UNDER_A_HEAD : 0) - start('reportHeader') })),
  ]
  const last = lies.findLastIndex(({ component }) => component.kind !== 'spacer')
  const { pane } = ENVELOPE_WINDOW[side]
  const inSight = (component: Component): boolean => {
    const { x, width } = boxOf(component)
    const size = report.styles.find((style) => style.id === component.style)?.size
    // How long a value is nobody knows here: a line with one in it is taken for as wide as it may be.
    const literal = component.kind === 'text' && component.content.every(({ kind }) => kind === 'text')
    const wide = component.kind === 'text' && literal ? Math.min(width, lineAbout(component, size)) : width
    return x < pane.to && x + wide > pane.from
  }
  const foot = (component: Component, by: number): number => boxOf(component).y + boxOf(component).height + by
  return {
    ends: last < 0 ? top : foot((lies[last] as (typeof lies)[number]).component, (lies[last] as (typeof lies)[number]).by),
    seen: Math.max(top, ...lies.flatMap(({ component, by }) => inkIn(component).flatMap((ink) => (inSight(ink) ? [foot(ink, by)] : [])))),
    whites: lies.slice(0, Math.max(0, last)).flatMap(({ component }) => (component.kind === 'spacer' ? [{ id: component.id, height: component.height }] : [])),
  }
}

/** What stands over the address in its window; undefined where there is none. */
export function overWindow(report: ReportDefinition): Over | undefined {
  const row = windowRow(report)
  return row?.envelopeWindow === undefined ? undefined : overIt(report, row.id, row.envelopeWindow)
}

/** How much more may stand over the address in its window, in points, before any of it is seen there: none where some is; undefined where there is no window. */
export function roomOver(report: ReportDefinition): number | undefined {
  const over = overWindow(report)
  return over === undefined ? undefined : Math.max(0, Math.min(ENVELOPE_WINDOW.pane.from - over.seen, ENVELOPE_WINDOW.top - over.ends))
}

/** Whether what `command` puts over the address in its window has no room there, or would be seen in it. What is too tall already may still be made less so. */
export function crowdsWindow(report: ReportDefinition, command: Command<object>): boolean {
  const before = overWindow(report)
  if (before === undefined) return false
  const edit = tryEdit(report, (draft) => void draft.apply(command))
  const after = edit.ok ? overWindow(edit.report) : undefined
  if (after === undefined) return false
  const past = (is: number, was: number, limit: number): boolean => is > was && is > limit + ABOUT
  return past(after.ends, before.ends, ENVELOPE_WINDOW.top) || past(after.seen, before.seen, ENVELOPE_WINDOW.pane.from)
}
