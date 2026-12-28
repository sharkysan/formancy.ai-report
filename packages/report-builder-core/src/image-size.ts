/**
 * An image, a chart or a code made larger or smaller in steps, both its sides as one edit, and
 * the box a new one stands in when it takes another's place (0135): for
 * whoever wants the firm's mark a little larger and knows no measure for
 * it. A box is never wider than the column it stands in; its millimetres
 * stand in the properties.
 */
import { locationOf, updateComponent } from '@formancy/report-core'
import type { Command } from '@formancy/report-core'
import { componentAt, mmToPt, printableArea, ptToMm } from '@formancy/report-spec'
import type { Component, ReportDefinition } from '@formancy/report-spec'
import { layoutReport, listKey } from './geometry.js'
import type { EditorOutcome } from './model-actions.js'
import { rowOfOwn } from './page-rows.js'
import type { PartLent } from './part-actions.js'
import type { EditorText } from './text.js'

/** What a step makes of a side: five to four and back. */
const STEP = 1.25
/** The shortest side a step leaves, in points: 5 mm, under which a mark is a dot; 15 mm for a code, which a phone hardly reads under that; and 50 mm for a chart, whose title, names and numbers stand over each other. */
const SHORTEST = { image: mmToPt(5), qrCode: mmToPt(15), chart: mmToPt(50) }
/** The narrowest a step leaves a chart, in points: the names beside a pie's colours need about that. */
const NARROWEST_CHART = mmToPt(80)

interface Size {
  readonly width: number
  readonly height: number
}

/** `side` in whole tenths of a millimetre, so that a step back is where it was to the eye. */
const tenths = (side: number): number => mmToPt(Math.round(ptToMm(side) * 10) / 10)
const tenthsUnder = (side: number): number => mmToPt(Math.floor(ptToMm(side) * 10) / 10)

/** What the image `id` may take up at the most: the column it stands in, or the room around it in the row it has to stand at a side, and the page's height. */
function roomFor(report: ReportDefinition, id: string): Size {
  const page = printableArea(report.page)
  const location = locationOf(report, rowOfOwn(report, id)?.id ?? id)
  return { width: (location === undefined ? undefined : layoutReport(report).lists.get(listKey(location))?.width) ?? page.width, height: page.height }
}

/** The box `component` is drawn in, of those that have one to step: a code's is a square. */
const boxOf = (component: Component | undefined): Size | undefined =>
  component?.kind === 'qrCode'
    ? { width: component.size, height: component.size }
    : component?.kind === 'image' || component?.kind === 'chart'
      ? component
      : undefined

/** What a step would make of the image, the chart or the code `id` of `report`, in points; undefined where there is no room for it, or it has no size of its own. */
export function stepped(report: ReportDefinition, id: string, larger: boolean): { readonly width: number; readonly height: number } | undefined {
  const component = componentAt(report, id)?.component
  const box = boxOf(component)
  if (component === undefined || box === undefined) return undefined
  const to = (side: number): number => tenths(larger ? side * STEP : side / STEP)
  const room = roomFor(report, id)
  // A chart has no proportions to keep: its words need their height, and as wide as its place it grows in that alone.
  if (component.kind === 'chart') {
    const width = larger ? Math.max(box.width, Math.min(to(box.width), tenthsUnder(room.width))) : to(box.width)
    const height = larger && width > box.width ? box.height : Math.max(Math.min(box.height, SHORTEST.chart), to(box.height))
    // No taller than two thirds of the page: over a head and a foot there is no room for more.
    return (larger && height > (room.height * 2) / 3) || (!larger && width < NARROWEST_CHART) ? undefined : { width, height }
  }
  const size = { width: to(box.width), height: to(box.height) }
  if (
    larger
      ? size.width > room.width || size.height > room.height
      : Math.min(size.width, size.height) < SHORTEST[component.kind === 'qrCode' ? 'qrCode' : 'image']
  )
    return undefined
  return size
}

/**
 * The box of the image `id` once it draws a picture of `drawn`'s proportions
 * in place of another's: as much of the page as the old box took, in the new
 * one's proportions, so that a wide wordmark is no line in a square and no
 * mark is larger than the one before it to the eye; smaller where the
 * column has no room for that.
 */
export function boxFor(report: ReportDefinition, id: string, drawn: Size): Size | undefined {
  const component = componentAt(report, id)?.component
  if (component?.kind !== 'image') return undefined
  // The same proportions within a hundredth are the same: the box is left to the point.
  if (Math.abs(((component.width / component.height) * drawn.height) / drawn.width - 1) < 0.01) return { width: component.width, height: component.height }
  return shaped(component, drawn, roomFor(report, id))
}

/** A box as large to the eye as `like`, in the proportions of `drawn`, smaller where `room` has none for that. */
export function shaped(like: Size, drawn: Size, room: Size): Size {
  const [area, ratio] = [like.width * like.height, drawn.width / drawn.height]
  const [width, height] = [Math.sqrt(area * ratio), Math.sqrt(area / ratio)]
  const fits = Math.min(1, room.width / width, room.height / height)
  return { width: Math.min(tenths(width * fits), room.width), height: tenths(height * fits) }
}

/** The command that makes the image, the chart or the code `id` `size`, and the column it has to itself, to stand at a side (0138), as wide. */
export const resized =
  (id: string, { width, height }: Size): Command<object> =>
  (report) => {
    const row = rowOfOwn(report, id)
    const kind = componentAt(report, id)?.component.kind
    const outcome =
      kind === 'qrCode' ? updateComponent(report, id, kind, { size: width }) : updateComponent(report, id, kind === 'chart' ? kind : 'image', { width, height })
    const now = row === null || !outcome.ok ? undefined : componentAt(outcome.report, row.id)?.component
    if (!outcome.ok || now?.kind !== 'columns') return outcome
    return updateComponent(outcome.report, now.id, 'columns', {
      columns: now.columns.map((slot) => (slot.components.length === 0 ? slot : { ...slot, width })),
    })
  }

/** Which way the image, the chart or the code `id` may be stepped. */
export function imageSteps(report: ReportDefinition, id: string): { readonly larger: boolean; readonly smaller: boolean } {
  return { larger: stepped(report, id, true) !== undefined, smaller: stepped(report, id, false) !== undefined }
}

/** Makes the image, the chart or the code `id` a step larger or smaller, one undo step; refused where the page has no room for it, or it would be a dot. */
export function resizeImage(lent: PartLent, t: EditorText, { id, larger }: { readonly id: string; readonly larger: boolean }): EditorOutcome {
  const { report, labels } = lent.current()
  const name = labels.get(id) ?? id
  if (boxOf(componentAt(report, id)?.component) === undefined) return lent.refuse('not-found', t('status.notFound', { name }))
  const size = stepped(report, id, larger)
  if (size === undefined) return lent.refuse('unavailable', t(larger ? 'image.largest' : 'image.smallest'))
  return lent.applyEdit(
    {
      command: resized(id, size),
      step: { do: 'said', id: larger ? 'history.imageLarger' : 'history.imageSmaller' },
      announce: larger ? 'status.imageLarger' : 'status.imageSmaller',
      then: () => lent.local().selection,
    },
    () => name,
  )
}
