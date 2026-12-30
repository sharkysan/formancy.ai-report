/**
 * A part at the left, in the middle or at the right of the room it has
 * (0138). A text's alignment is a style's, which other texts may have: the
 * part gets one of its own, the same for all that are to look alike, and
 * goes back to the one it had. A picture has none in the format: it stands
 * in a row with room left beside it.
 */
import { updateComponent } from '@formancy/report-core'
import type { Command } from '@formancy/report-core'
import { componentAt } from '@formancy/report-spec'
import type { Alignment, ColumnsComponent, Component, ReportDefinition, TextComponent } from '@formancy/report-spec'
import { dressed, lookOf } from './page-look.js'
import { ownWidth } from './page-room.js'
import { asideIn, BETWEEN, replaced, roomAt, rowAround, rowOfOwn } from './page-rows.js'
import { inTurn, START } from './page-whites.js'
import type { PagePart } from './questions.js'

/** Every text in `components`; null where there is anything else but frames around them. */
function textsIn(components: readonly Component[]): readonly TextComponent[] | null {
  const texts: TextComponent[] = []
  for (const component of components) {
    if (component.kind === 'text') texts.push(component)
    else if (component.kind === 'section' || component.kind === 'keepTogether') {
      const own = textsIn(component.components)
      if (own === null) return null
      texts.push(...own)
    } else if (component.kind !== 'spacer') return null
  }
  return texts.length === 0 ? null : texts
}

/** A thing as wide as it is whatever it stands in, and the row it stands in alone, where it has one for its place. */
interface Fixed {
  readonly component: Component
  readonly row: ColumnsComponent | null
  /** How wide what it may be moved in is, in points. */
  readonly room: number
}

/** What `part` is where it is one picture, code or box with room beside it; null for anything else. */
function fixedIn(report: ReportDefinition, { holds }: PagePart): Fixed | null {
  const [only, ...more] = holds
  const component = only === undefined || more.length > 0 ? undefined : componentAt(report, only.id)?.component
  if (component === undefined || component.kind === 'text' || ownWidth(component) === 0) return null
  const row = rowOfOwn(report, component.id)
  const room = roomAt(report, row?.id ?? component.id)
  return room - ownWidth(component) < 1 ? null : { component, row, room }
}

/** Where `part` stands in the room it has: `mixed` where its texts differ, and null for what has no such place, a table and what fills the page. */
export function alignmentOf(report: ReportDefinition, part: PagePart): Alignment | 'mixed' | null {
  const fixed = fixedIn(report, part)
  if (fixed !== null) {
    const at = fixed.row?.columns.findIndex(({ components }) => components.length > 0) ?? 0
    return at === 0 ? 'left' : at === (fixed.row?.columns.length ?? 0) - 1 ? 'right' : 'center'
  }
  const texts = textsIn(part.made.flatMap((id) => componentAt(report, id)?.component ?? []))
  if (texts === null) return null
  const [first, ...rest] = new Set(texts.map((text) => lookOf(report, text).align ?? 'left'))
  return rest.length > 0 ? 'mixed' : (first ?? 'left')
}

/** The command that leaves something free between what stands beside each other around the component `id`, where nothing is: at the right of its column a word ran into the next one's. */
const spaced =
  (id: string): Command<object> =>
  (report) => {
    const row = rowAround(report, id)?.row
    if (row === undefined || row.gap !== undefined || row.columns.filter(({ components }) => components.length > 0).length < 2) return START(report)
    const outcome = updateComponent(report, row.id, 'columns', { gap: BETWEEN })
    // Where no column takes what is left, they have no room for it.
    return row.columns.some(({ width }) => width === 'fill') ? outcome : START(report)
  }

/** The command that puts `part` at `align`; null for what has no such place. */
export function aligned(report: ReportDefinition, part: PagePart, align: Alignment): Command<object> | null {
  const fixed = fixedIn(report, part)
  if (fixed !== null) {
    const { component, row } = fixed
    return row === null && align === 'left' ? START : replaced(row?.id ?? component.id, asideIn(report, component, align))
  }
  const texts = textsIn(part.made.flatMap((id) => componentAt(report, id)?.component ?? []))
  if (texts === null) return null
  const [first] = part.made
  return inTurn([
    ...texts.map((text) => dressed(text.id, { ...lookOf(report, text), align }, align)),
    ...(first === undefined || align === 'left' ? [] : [spaced(first)]),
  ])
}
