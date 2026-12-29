/**
 * "Which window has your envelope?" (0141): none, one at the left or one at
 * the right, asked of the address in the page's head. The format has a row
 * with a side, whose columns stand where the post's measures have them;
 * whoever prints an invoice has an envelope. So a side brings all of it:
 * the address as wide as the window shows, what stood beside it on the
 * other side of the page, and the letterhead moved up out of the window by
 * the white that is in it.
 *
 * How tall what stands over the address is, is reckoned (`window-room.ts`):
 * the print knows, and refuses what is too tall. The bounds here are so
 * that nobody gets there by a button.
 */
import { locationOf, tryEdit, updateComponent } from '@formancy/report-core'
import type { Command } from '@formancy/report-core'
import { componentAt, ENVELOPE_WINDOW, MAX_COLUMNS, mmToPt, pageDimensions, roundPt, windowColumn } from '@formancy/report-spec'
import type { ColumnSlot, ColumnsComponent, Component, EnvelopeWindow, Inline, ReportDefinition } from '@formancy/report-spec'
import { DONE } from './model-actions.js'
import type { EditorOutcome } from './model-actions.js'
import { stepped } from './image-size.js'
import { needOf } from './page-room.js'
import { replaced, rowAround, takenOff, widthsOf } from './page-rows.js'
import { freshId, inTurn, START, WHITE } from './page-whites.js'
import type { PartLent } from './part-actions.js'
import { pageParts } from './questions.js'
import type { PagePart } from './questions.js'
import { buildOutline } from './outline.js'
import type { EditorText, MessageId } from './text.js'
import { ABOUT, crowdsWindow, overIt, overWindow, windowRow } from './window-room.js'
import type { Over } from './window-room.js'

/** Why the address cannot stand in a window, by the message that says so. */
export type WindowWhy = Extract<MessageId, 'window.place' | 'window.page' | 'window.margin' | 'window.over' | 'window.room' | 'window.full'>

/** What the address is asked: the side its window is on, null for none, and why one cannot be chosen, null where it can. */
export interface WindowQuestion {
  readonly side: EnvelopeWindow | null
  /** The row it stands in, once it is in a window: what a print that has no room for it names. */
  readonly row: string | null
  /** Whether what stands over the address is seen in the window as well: there was not white enough to move it out. */
  readonly seen: boolean
  /** The picture over the address that is made smaller for that, by its id and its name; null where none is seen or none can be. */
  readonly smaller: { readonly id: string; readonly name: string } | null
  readonly left: WindowWhy | null
  readonly right: WindowWhy | null
}

/** The narrowest an address's column is, in points: a street and its number. */
const NARROWEST = mmToPt(40)

/** Where a part of the page's head stands: in a column of a row, all of it, or by itself; null for one elsewhere. */
interface Stands {
  readonly ids: readonly string[]
  readonly row: ColumnsComponent | null
  readonly column: number
}

function standing(report: ReportDefinition, { made }: PagePart): Stands | null {
  const [first] = made
  const location = first === undefined ? undefined : locationOf(report, first)
  if (first === undefined || location?.region !== 'reportHeader') return null
  if (location.parent === undefined) return { ids: made, row: null, column: 0 }
  const around = rowAround(report, first)
  if (around === undefined || locationOf(report, around.row.id)?.parent !== undefined) return null
  const { row, column } = around
  // With something else in its column, that would be read through the window as well.
  const whole = row.columns[column]?.components.every(({ id, kind }) => made.includes(id) || kind === 'spacer') === true
  return whole ? { ids: made, row, column } : null
}

/** The header's fields `content` prints, by their types; undefined for one that is not declared. */
const typesIn = (report: ReportDefinition, content: readonly Inline[]): readonly (string | undefined)[] =>
  content.flatMap((run) =>
    run.kind === 'field' && run.field.dataset === 'header' ? [report.datasets.header?.fields.find(({ id }) => id === run.field.field)?.type] : [],
  )

/** Whether `lines` read as an address: texts that print words of the header, no date or number among them, the first and one more beginning with such a word and no label of it: "Customer: " and "Site: " are a form's. */
function isAddress(report: ReportDefinition, lines: readonly (Component | undefined)[]): boolean {
  const bare = lines.map((line) => line?.kind === 'text' && line.content[0]?.kind === 'field')
  return (
    bare[0] === true &&
    bare.filter(Boolean).length > 1 &&
    lines.every((line) => {
      const types = line?.kind === 'text' ? typesIn(report, line.content) : []
      return types.length > 0 && types.every((type) => type === 'string')
    })
  )
}

/** What prints of `components`, out of the frames around it. */
const linesIn = (components: readonly Component[]): readonly Component[] =>
  components.flatMap((component) =>
    component.kind === 'section' || component.kind === 'keepTogether' ? linesIn(component.components) : component.kind === 'spacer' ? [] : [component],
  )

/** The command that takes `much` points out of `whites`, the lowest first. */
function squeezed(whites: Over['whites'], much: number): Command<object> {
  let left = much
  const steps: Command<object>[] = []
  for (const { id, height } of whites.toReversed()) {
    const less = Math.min(height, Math.max(0, left))
    left -= less
    const stays = roundPt(height - less)
    // White of nothing is refused by the format; a point stays, which nobody sees.
    if (less > 0) steps.push((now) => updateComponent(now, id, 'spacer', { height: Math.max(stays, Math.min(height, 1)) }))
  }
  return inTurn(steps)
}

/** The command that gives the letterhead over an address that leaves its window the white back that was taken nearly all of, as a line's: the logo stood on the sender. */
export function whiteGivenBack(report: ReportDefinition): Command<object> {
  return inTurn(
    (overWindow(report)?.whites ?? []).flatMap(({ id, height }): Command<object>[] =>
      height < WHITE / 2 ? [(now) => updateComponent(now, id, 'spacer', { height: WHITE })] : [],
    ),
  )
}

/** The row with the address in a window on `side`: its columns and the gap it keeps, or why there is none. */
function planned(
  report: ReportDefinition,
  { ids, row, column }: Stands,
  side: EnvelopeWindow,
): { readonly columns: readonly ColumnSlot[]; readonly gap: number | undefined } | WindowWhy {
  const { page } = report
  if (page.size !== 'A4' || page.orientation !== 'portrait') return 'window.page'
  const { shown, seen } = ENVELOPE_WINDOW[side]
  const [left, right] = [page.margins.left, pageDimensions(page).width - page.margins.right]
  if ((side === 'left' ? shown.from - left : right - shown.to) > ABOUT) return 'window.margin'
  const own = Math.floor((side === 'left' ? Math.min(shown.to, right) - left : right - shown.from) * 100) / 100
  if (own < NARROWEST) return 'window.margin'
  const laid = row === null ? [] : widthsOf(report, row)
  const others = (row?.columns ?? [])
    .map((slot, index) => ({ slot, width: laid[index] ?? 0 }))
    .filter(({ slot }, index) => index !== column && slot.components.length > 0)
  if (others.length > MAX_COLUMNS - 2) return 'window.full'
  const between = row?.gap ?? 0
  // Beside the window there is what it may never show.
  const free = (side === 'left' ? right - seen.to : seen.from - left) - between * Math.max(0, others.length - 1)
  const wide = others.reduce((sum, { width }) => sum + width, 0)
  const share = Math.min(1, free / Math.max(wide, 1))
  const beside = others.map(({ slot, width }) => ({ ...slot, width: Math.floor(width * share * 100) / 100 }))
  if (beside.some((slot) => needOf(report, slot.components, {}).word > slot.width + ABOUT)) return 'window.room'
  const address: ColumnSlot = { width: own, components: row?.columns[column]?.components ?? ids.flatMap((id) => componentAt(report, id)?.component ?? []) }
  const room: ColumnSlot = { width: 'fill', components: [] }
  const columns = side === 'left' ? [address, room, ...beside] : [...beside, room, address]
  const rest = right - left - own - beside.reduce((sum, { width }) => sum + width, 0) - between * (columns.length - 1)
  return { columns, gap: rest < 1 ? undefined : row?.gap }
}

/** The command that puts the address of `stands` in a window on `side`, or in none; or why it cannot be. */
function windowed(report: ReportDefinition, stands: Stands, side: EnvelopeWindow | null): Command<object> | WindowWhy {
  const { ids, row, column } = stands
  if (side === null) {
    if (row === null) return START
    const own = row.columns[column] as ColumnSlot
    const others = row.columns.filter((slot, index) => index !== column && slot.components.length > 0)
    const named = row.name !== undefined || row.visibleWhen !== undefined || row.style !== undefined || row.styleWhen !== undefined
    const given = whiteGivenBack(report)
    if (others.length === 0 && !named) return inTurn([replaced(row.id, own.components), given])
    const columns = [{ ...own, width: 'fill' as const }, ...(others.length === 0 ? [{ width: 'fill' as const, components: [] }] : others)]
    return inTurn([(now) => updateComponent(now, row.id, 'columns', { columns, envelopeWindow: null }), given])
  }
  const plan = planned(report, stands, side)
  if (typeof plan === 'string') return plan
  const { columns, gap } = plan
  const id = row?.id ?? freshId(report, 'row')
  const put: Command<object> =
    row === null
      ? inTurn([takenOff(ids.slice(1)), replaced(ids[0] as string, [{ id, kind: 'columns', columns, envelopeWindow: side }])])
      : (now) => updateComponent(now, row.id, 'columns', { columns, envelopeWindow: side, gap: gap ?? null })
  const { ends, seen, whites } = overIt(report, row?.id ?? (ids[0] as string), side)
  const command = inTurn([put, squeezed(whites, Math.max(seen - ENVELOPE_WINDOW.pane.from, ends - ENVELOPE_WINDOW.top))])
  const edit = tryEdit(report, (draft) => void draft.apply(command))
  const after = edit.ok ? overWindow(edit.report) : undefined
  return after !== undefined && after.ends > ENVELOPE_WINDOW.top + ABOUT ? 'window.over' : command
}

/** The first picture over the address that somebody named and that is not as small as one gets. */
function pictureOver(report: ReportDefinition): { readonly id: string; readonly name: string } | null {
  const over = [...(report.regions.firstPageHeader ?? report.regions.pageHeader), ...report.regions.reportHeader]
  const picture = over.find((component) => component.kind === 'image' && component.name !== undefined && stepped(report, component.id, false) !== undefined)
  return picture?.name === undefined ? null : { id: picture.id, name: picture.name }
}

/** What `part` is asked of an envelope's window; null for what is no address of the page's head. */
export function windowQuestion(report: ReportDefinition, part: PagePart): WindowQuestion | null {
  const stands = standing(report, part)
  const lines = part.holds.map(({ id }) => componentAt(report, id)?.component)
  const there = windowRow(report)
  // Moved down the page it is an address still, and says why it has no window any more.
  if (stands === null)
    return there === undefined && isAddress(report, lines)
      ? { side: null, row: null, seen: false, smaller: null, left: 'window.place', right: 'window.place' }
      : null
  const { row, column } = stands
  const inIt = there !== undefined && there.id === row?.id && windowColumn(there.envelopeWindow as EnvelopeWindow, there.columns.length) === column
  if (!inIt && (there !== undefined || !isAddress(report, lines))) return null
  const why = (side: EnvelopeWindow): WindowWhy | null => {
    const command = windowed(report, stands, side)
    return typeof command === 'string' ? command : null
  }
  const seen = inIt && (overWindow(report)?.seen ?? 0) > ENVELOPE_WINDOW.pane.from + ABOUT
  return {
    side: inIt ? (there.envelopeWindow ?? null) : null,
    row: inIt ? there.id : null,
    seen,
    smaller: seen ? pictureOver(report) : null,
    left: why('left'),
    right: why('right'),
  }
}

/**
 * The change that puts the row `id` in a window on `side`, or in none,
 * where the template is built: with the columns that stand where it has
 * them, the address the one that reads as one. Where that cannot be, the
 * side alone, which the validator refuses in its own words.
 */
export function windowChange(report: ReportDefinition, id: string, side: EnvelopeWindow | null): Command<object> {
  const row = componentAt(report, id)?.component
  const plain: Command<object> = (now) => updateComponent(now, id, 'columns', { envelopeWindow: side })
  if (row?.kind !== 'columns') return plain
  const count = row.columns.length
  const reads = row.columns.findIndex(({ components }) => isAddress(report, linesIn(components)))
  const column = row.envelopeWindow !== undefined ? windowColumn(row.envelopeWindow, count) : reads >= 0 ? reads : windowColumn(side ?? 'left', count)
  const command = windowed(report, { ids: (row.columns[column]?.components ?? []).map((each) => each.id), row, column }, side)
  return typeof command === 'string' ? plain : command
}

/** Puts the address `key` in an envelope's window on `side`, or in none, one undo step. */
export function setWindow(lent: PartLent, t: EditorText, { key, side }: { readonly key: string; readonly side: EnvelopeWindow | null }): EditorOutcome {
  const { report, labels, titles, problems, severities, overflowing } = lent.current()
  const outline = buildOutline(report, { labels, titles, selection: null, problems, severities, overflowing }, t)
  const part = pageParts({ outline, outlineParts: [] }).page.find((each) => each.key === key || each.holds.some(({ id }) => id === key))
  const asked = part === undefined ? null : windowQuestion(report, part)
  if (asked?.left === 'window.place') return side === null ? DONE : lent.refuse('unavailable', t('window.place'))
  const stands = part === undefined || asked === null ? null : standing(report, part)
  if (part === undefined || stands === null) return lent.refuse('not-found', t('status.notFound', { name: part?.name ?? key }))
  const command = windowed(report, stands, side)
  if (typeof command === 'string') return lent.refuse('unavailable', t(command))
  return lent.applyEdit(
    {
      command,
      step: { do: 'said', id: 'history.window' },
      announce: side === null ? 'status.windowNone' : side === 'left' ? 'status.windowLeft' : 'status.windowRight',
      then: () => lent.local().selection,
    },
    () => part.name,
  )
}

/** `lent`, whose edits are refused where what they put over the address in its window has no room there. */
export function heldToWindow(lent: PartLent, t: EditorText): PartLent {
  return {
    ...lent,
    applyEdit: (edit, ...more) =>
      crowdsWindow(lent.current().report, edit.command) ? lent.refuse('unavailable', t('window.tight')) : lent.applyEdit(edit, ...more),
  }
}
