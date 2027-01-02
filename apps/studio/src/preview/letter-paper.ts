/**
 * The letterhead already on the paper (0155): the logo and the sender line,
 * found by the ids the starters give them, and a print of the same report
 * in which that place is white and everything else stands where it did.
 *
 * The report itself keeps both: the PDF to email prints them as today.
 * The PDF for letter paper is a second render of this report, never a
 * change of the template. A spacer of the height the mail print measured
 * takes their place, so the address and what follows do not rise.
 */
import type { DrawnBox } from '@formancy/report-render-pdf/browser'
import { heldRegions, roundPt, walkComponents } from '@formancy/report-spec'
import type { Component, RegionName, ReportDefinition } from '@formancy/report-spec'

/** The spacer that stands in for the letterhead on the letter-paper print. */
export const LETTERHEAD_WHITE = 'letterhead-white'

const HEADER: ReadonlySet<RegionName> = new Set(['reportHeader', 'firstPageHeader'])

/** The children a container holds, none for a component that holds none. */
function childrenOf(component: Component): readonly Component[] {
  if (component.kind === 'columns') return component.columns.flatMap((column) => column.components)
  if (component.kind === 'section' || component.kind === 'keepTogether') return component.components
  return []
}

/** Whether `component` is one of `ids`, or holds one. */
function holds(component: Component, ids: ReadonlySet<string>): boolean {
  return ids.has(component.id) || childrenOf(component).some((child) => holds(child, ids))
}

/**
 * The logo and the sender line of a letter, by id: the image `logo` at the
 * head of the report or of page 1, and the text `sender` in the same
 * region. Empty where the report has no such logo.
 */
export function letterheadIds(report: ReportDefinition): readonly string[] {
  const found = walkComponents(report)
  const logo = found.find(({ component, region }) => HEADER.has(region) && component.kind === 'image' && component.id === 'logo')
  if (logo === undefined) return []
  const ids = [logo.component.id]
  const sender = found.find(({ component, region }) => region === logo.region && component.kind === 'text' && component.id === 'sender')
  if (sender !== undefined) ids.push(sender.component.id)
  for (const { component } of found) if (component.kind === 'columns' && holds(component, new Set(ids))) ids.push(component.id)
  return ids
}

/** The rectangle around the letterhead on page 1, from the boxes the mail print reported; null where none of it drew. */
export function letterheadBox(
  boxes: readonly DrawnBox[],
  ids: readonly string[],
): { readonly left: number; readonly top: number; readonly width: number; readonly height: number } | null {
  const wanted = new Set(ids)
  const drawn = boxes.filter((each) => each.page === 1 && 'component' in each.subject && wanted.has(each.subject.component))
  if (drawn.length === 0) return null
  const left = Math.min(...drawn.map(({ box }) => box.left))
  const top = Math.min(...drawn.map(({ box }) => box.top))
  const right = Math.max(...drawn.map(({ box }) => box.left + box.width))
  const bottom = Math.max(...drawn.map(({ box }) => box.top + box.height))
  return { left, top, width: right - left, height: bottom - top }
}

/** An id no component of `report` already has, for the spacer. */
function whiteId(report: ReportDefinition): string {
  const taken = new Set(walkComponents(report).map(({ component }) => component.id))
  if (!taken.has(LETTERHEAD_WHITE)) return LETTERHEAD_WHITE
  let n = 2
  while (taken.has(`${LETTERHEAD_WHITE}-${String(n)}`)) n += 1
  return `${LETTERHEAD_WHITE}-${String(n)}`
}

/**
 * `components` with the stretch from the first that holds the letterhead
 * to the last replaced by one spacer `height` tall. Spacers between the
 * logo and the sender go with them: they are the white of that stretch.
 */
function withoutLetterhead(components: readonly Component[], ids: ReadonlySet<string>, height: number, id: string): Component[] {
  const marked = components.map((component) => holds(component, ids))
  const first = marked.indexOf(true)
  const last = marked.lastIndexOf(true)
  if (first < 0) return [...components]
  return [...components.slice(0, first), { id, kind: 'spacer', height }, ...components.slice(last + 1)]
}

/**
 * `report` as the letter-paper PDF prints it: the letterhead gone, its
 * place a spacer of the height `boxes` measured on the mail print.
 * Unchanged where there is no letterhead or it drew nothing.
 */
export function forLetterPaper(report: ReportDefinition, boxes: readonly DrawnBox[]): ReportDefinition {
  const ids = letterheadIds(report)
  const box = letterheadBox(boxes, ids)
  const height = box === null ? 0 : roundPt(box.height)
  if (ids.length === 0 || height <= 0) return report
  const wanted = new Set(ids)
  const id = whiteId(report)
  const regions = { ...report.regions }
  for (const [name, components] of heldRegions(report.regions)) {
    if (!HEADER.has(name)) continue
    regions[name] = withoutLetterhead(components, wanted, height, id)
  }
  return { ...report, regions }
}
