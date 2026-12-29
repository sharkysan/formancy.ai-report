/**
 * What stands beside each other on the page (0138): a row, which the report
 * makes of a columns block, and somebody who adapts a page of one part put
 * to the left or the right of another. An empty column in it is room that
 * was left on purpose: what stays when a part is taken out stands where it
 * stood, and the next to be put there takes it.
 *
 * Each command is made of report-core's own, on ids that stay what they
 * are, so that what is selected stays so.
 */
import { insertComponent, locationOf, removeComponent, tryEdit, updateComponent } from '@formancy/report-core'
import type { Command } from '@formancy/report-core'
import { componentAt, MAX_COLUMNS, mmToPt, roundPt, windowColumn } from '@formancy/report-spec'
import type { Alignment, ColumnSlot, ColumnsComponent, Component, ReportDefinition } from '@formancy/report-spec'
import { layoutReport, listKey, shares } from './geometry.js'
import type { PageBlock } from './page-blocks.js'
import { divided, leastOf, needOf, ownWidth } from './page-room.js'
import type { Need, Printed } from './page-room.js'
import { freshId, inTurn, START, whiteOver, withWhiteOver } from './page-whites.js'
import type { PagePart } from './questions.js'
import type { EditorLocale } from './text.js'
import { editorWords } from './words.js'

/** What stands free between two that somebody puts beside each other, in points: the last word of the one ran into the first of the other. */
export const BETWEEN = mmToPt(5)

/** Why a part cannot be put beside another: one of them needs the whole width, there is no room for a picture's, the row is full, it stands there, or an envelope's window may show the sheet there (0141). */
export type NotBeside = 'table' | 'room' | 'full' | 'there' | 'window' | 'none'

/** The edge between two that stand beside each other on the page. */
export interface RowEdge {
  readonly row: string
  /** The column it is the right end of, from 0. */
  readonly after: number
  /** How wide the two are, in points. */
  readonly left: number
  readonly right: number
  /** How far the left one's end stands from the left end of the row, in points, and what is free from there to the right one. */
  readonly at: number
  readonly gap: number
  /** How narrow and how wide the left one may be made, in points. */
  readonly least: number
  readonly most: number
  /** What the left one's width is called, for a field: "Width of “Logo”". */
  readonly label: string
}

const isFilled = ({ components }: ColumnSlot): boolean => components.length > 0
const componentsOf = (report: ReportDefinition, ids: readonly string[]): readonly Component[] =>
  ids.flatMap((id) => {
    const component = componentAt(report, id)?.component
    return component === undefined ? [] : [component]
  })

/** The row a component stands in, itself in one of its columns, and which. */
export function rowAround(report: ReportDefinition, id: string): { readonly row: ColumnsComponent; readonly column: number } | undefined {
  const location = locationOf(report, id)
  const row = location?.parent === undefined ? undefined : componentAt(report, location.parent)?.component
  return row?.kind === 'columns' && location?.column !== undefined ? { row, column: location.column } : undefined
}

/** How wide each column of `row` is laid out, in points, with `gap` between each two. */
export function widthsOf(report: ReportDefinition, row: ColumnsComponent, gap = row.gap ?? 0): readonly number[] {
  return shares(
    row.columns.map(({ width }) => width),
    roomAt(report, row.id) - gap * (row.columns.length - 1),
  )
}

/** How wide the list is that the component `id` stands in, in points. */
export function roomAt(report: ReportDefinition, id: string): number {
  const location = locationOf(report, id)
  return (location === undefined ? undefined : layoutReport(report).lists.get(listKey(location))?.width) ?? 0
}

/** The row the component `id`, as wide as it is, has to itself to stand in the middle or at the right: room before it, its column no wider, and nothing in another. */
export function rowOfOwn(report: ReportDefinition, id: string): ColumnsComponent | null {
  const row = rowAround(report, id)?.row
  const component = componentAt(report, id)?.component
  if (row === undefined || component === undefined) return null
  const own = row.columns.every(({ width, components }) =>
    components.length === 0 ? width === 'fill' : components.length === 1 && width === ownWidth(component),
  )
  return own && row.columns[0]?.components.length === 0 ? row : null
}

/** Whether anything in `component` is a part of the flow, a table or a page's end, which stands in no column. */
function flows(component: Component): boolean {
  if (component.kind === 'table' || component.kind === 'pageBreak') return true
  if (component.kind === 'columns') return component.columns.some((slot) => slot.components.some(flows))
  return (component.kind === 'section' || component.kind === 'keepTogether') && component.components.some(flows)
}

/** Whether `component` is a frame nobody would miss: no name, no condition, no look of its own, and no address in an envelope's window. */
const isBare = (component: Component): boolean =>
  !(component.kind === 'columns' && component.envelopeWindow !== undefined) &&
  component.name === undefined &&
  component.visibleWhen === undefined &&
  component.style === undefined &&
  component.styleWhen === undefined

/** `component`, or the one text in it where it is only wrapped to be told apart from another beside it. */
function unwrapped(component: Component): Component {
  if (component.kind !== 'section' || !isBare(component) || component.border !== undefined || component.fill !== undefined || component.padding !== undefined)
    return component
  const [only, ...more] = component.components
  return only?.kind === 'text' && more.length === 0 ? only : component
}

/** What stands in `component` where it is a row with one thing in it, room left beside that; else itself. */
function alone(component: Component): readonly Component[] {
  if (component.kind !== 'columns' || !isBare(component)) return [component]
  const [only, ...more] = component.columns.filter(isFilled)
  return only !== undefined && more.length === 0 ? only.components : [component]
}

/** The command that puts `components` where the component `id` stands, in its place. */
export function replaced(id: string, components: readonly Component[]): Command<object> {
  return (report) => {
    const location = locationOf(report, id)
    if (location === undefined) return START(report)
    return inTurn([
      (now) => removeComponent(now, id),
      ...components.map(
        (component, index): Command<object> =>
          (now) =>
            insertComponent(now, { ...location, index: location.index + index }, component),
      ),
    ])(report)
  }
}

/** The command that takes the components `ids` off the page. */
export const takenOff = (ids: readonly string[]): Command<object> =>
  inTurn(
    ids.map(
      (id): Command<object> =>
        (now) =>
          removeComponent(now, id),
    ),
  )

/** `columns` as `widths` in points say, one of them taking what is left: the one at `rest`, or else the last that did. */
function written(
  columns: readonly ColumnSlot[],
  widths: readonly number[],
  rest = columns.findLastIndex(({ width }) => width === 'fill'),
): readonly ColumnSlot[] {
  return columns.map((slot, index) => ({ ...slot, width: index === rest ? 'fill' : roundPt(widths[index] ?? 0) }))
}

/**
 * The row `id` once a part has gone from its column `column`: none with
 * nothing in it, and with one at its left, that one by itself. One that
 * stands further right keeps the room that was made for it; and between
 * others that room goes back to the one beside it, from which it was taken.
 */
export function tidied(id: string, column: number): Command<object> {
  return (report) => {
    const row = componentAt(report, id)?.component
    if (row?.kind !== 'columns' || row.columns[column] === undefined || isFilled(row.columns[column])) return START(report)
    const held = row.columns.flatMap((slot, index) => (isFilled(slot) ? [index] : []))
    if (held.length === 0) return removeComponent(report, id)
    // The address taken out of its window leaves the others where they stand, and no window (0141).
    if (row.envelopeWindow !== undefined && windowColumn(row.envelopeWindow, row.columns.length) === column)
      return updateComponent(report, id, 'columns', { envelopeWindow: null })
    if (held.length === 1) return held[0] === 0 && isBare(row) ? replaced(id, (row.columns[0] as ColumnSlot).components.map(unwrapped))(report) : START(report)
    const widths = [...widthsOf(report, row)]
    const to = column === 0 ? 1 : column - 1
    widths[to] = (widths[to] ?? 0) + (widths[column] ?? 0) + (row.gap ?? 0)
    const fills = [column, to].some((index) => row.columns[index]?.width === 'fill')
    const columns = written(row.columns, widths, fills ? to : undefined).filter((_, index) => index !== column)
    return updateComponent(report, id, 'columns', { columns })
  }
}

/** A part as it moves: what it is made of, the block it is in, and the row it leaves where it stands in one with others. */
export interface Unit {
  readonly block: PageBlock
  readonly name: string
  /** Its components by themselves, no room beside them and nothing around them. */
  readonly components: readonly Component[]
  /** The ids that go from the page with it, the white and the rules over a block's own among them. */
  readonly ids: readonly string[]
  /** The row it leaves and which of its columns; null where it goes with its block. */
  readonly row: { readonly id: string; readonly column: number } | null
}

/** What moves with the part or the block `key`: a part in a row by itself; a row by its own key, and anything else, its block whole. */
export function unitOf(report: ReportDefinition, blocks: readonly PageBlock[], key: string, nameOf: (names: readonly string[]) => string): Unit | undefined {
  for (const block of blocks) {
    const part = block.parts.find((each) => each.key === key || each.holds.some(({ id }) => id === key))
    const around = part === undefined || key === block.key || block.parts.length < 2 ? undefined : rowAround(report, part.made[0] ?? '')
    if (part !== undefined && around?.row.id === block.key)
      return {
        block,
        name: part.name,
        components: componentsOf(report, part.made).map(unwrapped),
        ids: part.made,
        row: { id: block.key, column: around.column },
      }
    if (part !== undefined || block.key === key || block.draws.includes(key))
      return {
        block,
        name: nameOf(block.names),
        components: componentsOf(report, block.ids.slice(block.ids.indexOf(block.key))).flatMap(alone),
        ids: block.ids,
        row: null,
      }
  }
  return undefined
}

/** A row's columns with `components` put to the `side` of its column `column`: in the room left there, or in one more; or why not. */
function columnsWith(
  { columns, laid, gap }: { readonly columns: readonly ColumnSlot[]; readonly laid: readonly number[]; readonly gap: number },
  column: number,
  side: 'left' | 'right',
  components: readonly Component[],
  need: (components: readonly Component[]) => Need,
): readonly ColumnSlot[] | NotBeside {
  const own = need(components)
  const next = side === 'left' ? column - 1 : column + 1
  const free = columns[next]
  const empty = free !== undefined && !isFilled(free)
  if (empty && (laid[next] ?? 0) + 0.01 >= own.line) return columns.map((slot, index) => (index === next ? { ...slot, components } : slot))
  // Room that is too narrow for it goes to the column it is put beside.
  const kept = empty ? columns.filter((_, index) => index !== next) : columns
  if (kept.length >= MAX_COLUMNS) return 'full'
  const widths = kept.map((slot) => (laid[columns.indexOf(slot)] ?? 0) + (empty && slot === columns[column] ? (laid[next] ?? 0) + gap : 0))
  const target = kept.indexOf(columns[column] as ColumnSlot)
  const at = target + (side === 'left' ? 0 : 1)
  // Between two it takes its room from the one at its left, on whichever side it is put: the one at its right stays where it is.
  const from = empty || at === 0 ? target : at - 1
  const put = [...kept.slice(0, at), { width: 'fill', components } as const, ...kept.slice(at)]
  const close = at <= target && at > from
  const shared = divided(
    widths,
    put.map((slot) => need(slot.components)),
    { at, from, close },
    gap,
  )
  if (shared === null) return 'room'
  const fills = kept.findLastIndex(({ width }) => width === 'fill')
  return written(put, shared, fills === -1 || fills === from ? from + (close ? 0 : 1) : fills + (fills >= at ? 1 : 0))
}

/** Whether `components` are one text nobody named: two of these beside each other read as one line, a total's word and its amount. */
const isWords = (components: readonly Component[]): boolean => components.length === 1 && components[0]?.kind === 'text' && components[0].name === undefined

/** The row `unit` stands in and which of its columns it is, with others or with room left beside it; none where it has the page's whole width. */
function standsIn(report: ReportDefinition, { row, ids, block, components }: Unit): { readonly row?: ColumnsComponent; readonly column: number } {
  const own = componentAt(report, block.key)?.component
  if (own?.kind !== 'columns' || (row === null && components[0] === own)) return { column: 0 }
  const id = row === null ? components[0]?.id : ids[0]
  return { row: own, column: own.columns.findIndex((slot) => slot.components.some((each) => each.id === id)) }
}

/** The command that puts the part `key` to the `side` of the part `beside`, or why it cannot be. */
export function beside(
  report: ReportDefinition,
  blocks: readonly PageBlock[],
  key: string,
  to: string,
  side: 'left' | 'right',
  printed: Printed = {},
): Command<object> | NotBeside {
  const [moving, other] = [key, to].map((each) => unitOf(report, blocks, each, () => ''))
  if (moving === undefined || other === undefined || moving.ids.some((id) => other.ids.includes(id))) return 'none'
  if ([...moving.components, ...other.components].some(flows)) return 'table'
  const wrap = isWords(moving.components) && isWords(other.components)
  const [thing, ...more] = moving.components
  // A picture stands where it is let go in its column: in a row of its own there.
  const placed = thing === undefined || more.length > 0 || printed.align === undefined ? moving.components : asideIn(report, thing, printed.align)
  const components: readonly Component[] = wrap ? [{ id: freshId(report, 'part'), kind: 'section', components: moving.components }] : placed
  const { row, column } = standsIn(report, other)
  if (row?.envelopeWindow !== undefined) return 'window'
  if (row !== undefined && moving.row?.id === row.id) return swapped(row, moving, column, side)
  const room = roomAt(report, other.block.key)
  const gap = Math.max(row?.gap ?? 0, BETWEEN)
  const columns = columnsWith(
    { columns: row?.columns ?? [{ width: 'fill', components: other.components }], laid: row === undefined ? [room] : widthsOf(report, row, gap), gap },
    column,
    side,
    components,
    (each) => needOf(report, each, printed),
  )
  if (typeof columns === 'string') return columns
  const put: Command<object> =
    row !== undefined
      ? (now) => updateComponent(now, row.id, 'columns', { columns, gap })
      : inTurn([
          takenOff(other.block.ids.slice(other.block.ids.indexOf(other.block.key) + 1)),
          replaced(other.block.key, [{ id: freshId(report, 'row'), kind: 'columns', columns, gap }]),
        ])
  return inTurn([
    whiteLeft(report, blocks, moving, other.block),
    takenOff(moving.ids),
    put,
    ...(moving.row === null ? [] : [tidied(moving.row.id, moving.row.column)]),
  ])
}

/** The row's columns with `moving`'s own, and its width with it, on the other side of the column `column`. */
function swapped(row: ColumnsComponent, moving: Unit, column: number, side: 'left' | 'right'): Command<object> | NotBeside {
  const from = row.columns.findIndex(({ components }) => components.some(({ id }) => moving.ids.includes(id)))
  const [own, target] = [row.columns[from], row.columns[column]]
  if (own === undefined || target === undefined || own === target || !own.components.every(({ id }) => moving.ids.includes(id))) return 'none'
  const rest = row.columns.filter((slot) => slot !== own)
  rest.splice(rest.indexOf(target) + (side === 'left' ? 0 : 1), 0, own)
  if (rest.every((slot, index) => slot === row.columns[index])) return 'there'
  return (now) => updateComponent(now, row.id, 'columns', { columns: rest })
}

/** The white once a block has gone from over `target`: what was over the block, where the two stood right under each other. */
function whiteLeft(report: ReportDefinition, blocks: readonly PageBlock[], moving: Unit, target: PageBlock): Command<object> {
  if (moving.row !== null || blocks[blocks.indexOf(moving.block) + 1] !== target) return START
  const [over, own] = [whiteOver(report, blocks, moving.block), whiteOver(report, blocks, target)]
  return over.fixed ? START : withWhiteOver(target.key, own, over.height)
}

/** `component`, as wide as it is, at `align` in the room of its column: by itself at the left, and else in a row with room beside it. */
export function asideIn(report: ReportDefinition, component: Component, align: Alignment): readonly Component[] {
  if (align === 'left' || ownWidth(component) === 0) return [component]
  const [room, holds] = [
    { width: 'fill', components: [] },
    { width: ownWidth(component), components: [component] },
  ] as const
  return [{ id: freshId(report, 'place'), kind: 'columns', columns: align === 'right' ? [room, holds] : [room, holds, room] }]
}

/** Where the part `key` would land beside the part `to`: its column across the page, in points from the left of what is printed; or why it would not. */
export function besideLands(
  report: ReportDefinition,
  blocks: readonly PageBlock[],
  key: string,
  to: string,
  side: 'left' | 'right',
  printed: Printed = {},
): { readonly left: number; readonly width: number } | NotBeside {
  const command = beside(report, blocks, key, to, side, printed)
  if (typeof command === 'string') return command
  const edit = tryEdit(report, (draft) => void draft.apply(command))
  const id = unitOf(report, blocks, key, () => '')?.components[0]?.id
  if (!edit.ok || id === undefined) return 'none'
  // Out of the row it has for its place, and of what tells it apart from another text.
  let around = rowAround(edit.report, id)
  for (let at = locationOf(edit.report, id)?.parent; at !== undefined; at = locationOf(edit.report, at)?.parent) around = rowAround(edit.report, at) ?? around
  if (around === undefined) return 'none'
  const { row, column } = around
  const widths = widthsOf(edit.report, row)
  return { left: widths.slice(0, column).reduce((sum, width) => sum + width + (row.gap ?? 0), 0), width: widths[column] ?? 0 }
}

/** Why the part `key` cannot be put beside the part `to`; null where it can. */
export function besideWhy(report: ReportDefinition, blocks: readonly PageBlock[], key: string, to: string): NotBeside | null {
  const lands = besideLands(report, blocks, key, to, 'right')
  return typeof lands === 'string' ? lands : null
}

/** The names of the parts in the column `column` of the row `block` is. */
function namesIn(report: ReportDefinition, { parts }: PageBlock, column: number): readonly PagePart[] {
  return parts.filter(({ made }) => rowAround(report, made[0] ?? '')?.column === column)
}

/** The edges between what stands beside each other on the page, from its top. */
export function rowEdges(report: ReportDefinition, blocks: readonly PageBlock[], locale: EditorLocale): readonly RowEdge[] {
  const { t, list } = editorWords(locale)
  return blocks.flatMap((block): RowEdge[] => {
    const row = componentAt(report, block.key)?.component
    // Its columns stand where the window has them (0141).
    if (row?.kind !== 'columns' || row.envelopeWindow !== undefined) return []
    const widths = widthsOf(report, row)
    return row.columns.flatMap((slot, after): RowEdge[] => {
      const [next, left, right] = [row.columns[after + 1], widths[after] ?? 0, widths[after + 1] ?? 0]
      if (next === undefined || !isFilled(slot) || !isFilled(next)) return []
      const { gap = 0 } = row
      const at = widths.slice(0, after + 1).reduce((sum, width) => sum + width, after * gap)
      const least = leastOf(slot.components)
      const label = t('edge.widthOf', { name: list.format(namesIn(report, block, after).map(({ name }) => name)) })
      return [{ row: row.id, after, left, right, at, gap, least, most: left + right - leastOf(next.components), label }]
    })
  })
}

/** The command that makes the left of the two at `edge` `width` points wide, the right one as much narrower: what fills the rest of the row fills it still. */
export function edgeSet(report: ReportDefinition, { row: id, after, left, right }: RowEdge, width: number): Command<object> {
  const row = componentAt(report, id)?.component
  if (row?.kind !== 'columns') return START
  const widths = [...widthsOf(report, row)]
  widths[after] = width
  widths[after + 1] = left + right - width
  const rest = row.columns.findLastIndex((slot) => slot.width === 'fill')
  const columns = row.columns.map((slot, column) => {
    if (column === rest) return slot
    return column === after || column === after + 1 || slot.width === 'fill' ? { ...slot, width: roundPt(widths[column] ?? 0) } : slot
  })
  return (now) => updateComponent(now, id, 'columns', { columns })
}
