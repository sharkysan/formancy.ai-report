/**
 * The page as a person rearranges it who has never seen its outline (0136):
 * a sequence of blocks from its top to its foot, and a place before, between
 * and after them.
 *
 * A block is what moves as one: a part of the page (0132), or parts that
 * stand side by side, with a rule over it. The white is the page's and not
 * a block's: what changes places leaves it where it was, so that two
 * sentences that changed places stand as far from the table as they did, and
 * nothing is left with a hole over it or stuck to a table. The regions that print once are one
 * sequence to a reader, so a block goes from one into the other where the
 * validator takes it there, and neither the regions nor their names are
 * said. The payment part and the e-invoice stand where they stand, and what
 * prints on every page has no place here.
 *
 * Each act is one undo step, made of report-core's own commands.
 */
import { insertComponent, moveComponent, tryEdit } from '@formancy/report-core'
import type { Command, CommandOutcome } from '@formancy/report-core'
import { componentAt, mmToPt, ptToMm, windowColumn } from '@formancy/report-spec'
import type { Alignment, Component, RegionName, ReportDefinition } from '@formancy/report-spec'
import type { EditorOutcome } from './model-actions.js'
import type { EditorState, OutlineNode, Selection } from './model.js'
import { buildOutline } from './outline.js'
import { aligned } from './page-align.js'
import { beside, edgeSet, rowAround, rowEdges, takenOff, tidied, unitOf } from './page-rows.js'
import type { Printed } from './page-room.js'
import type { Unit } from './page-rows.js'
import { endsPage, inTurn, lastOf, pageWhites, START, whiteOver, whiteRange, whiteSet, whitesKept, withWhite, withWhiteOver } from './page-whites.js'
import { whiteGivenBack } from './page-window.js'
import type { PartLent } from './part-actions.js'
import { siblingsAt } from './places.js'
import { endOf, isSilent, ONCE, partsOf } from './questions.js'
import type { PagePart } from './questions.js'
import type { Derived } from './state.js'
import type { EditorLocale, EditorText, MessageId } from './text.js'
import { editorWords } from './words.js'
import type { EditorWords } from './words.js'
import { crowdsWindow } from './window-room.js'

/** What moves as one on the page. */
export interface PageBlock {
  /** The key of the first thing in it that is no white. */
  readonly key: string
  readonly region: RegionName
  /** The parts of the page in it, one but where some stand side by side. */
  readonly parts: readonly PagePart[]
  /** What they are called, in their order. */
  readonly names: readonly string[]
  /** The components of its region it is made of, by their ids, the white and the rules over it first. */
  readonly ids: readonly string[]
  /** Every component in it, by its id, without what stands over it: where these are drawn, it is. */
  readonly draws: readonly string[]
}

/** A place on the page something may be put: before the first block, between two, or after the last. */
export interface PagePlace {
  readonly index: number
  /** The keys of the blocks it stands between; null at an end of the page. */
  readonly after: string | null
  readonly before: string | null
  /** What a button there is called: "Insert after Payment term". */
  readonly label: string
}

/** Where a block stands: a region, and the component of it that is before it, null for none. */
interface Spot {
  readonly region: RegionName
  readonly after: string | null
}

/** The ids of `component` and of all it holds. */
function idsIn(component: Component): readonly string[] {
  const held =
    component.kind === 'columns'
      ? component.columns.flatMap(({ components }) => components)
      : component.kind === 'section' || component.kind === 'keepTogether'
        ? component.components
        : []
  return [component.id, ...held.flatMap(idsIn)]
}

const every = (nodes: readonly OutlineNode[]): string[] => nodes.flatMap(({ id, children }) => [id, ...every(children)])

type Outline = Pick<EditorState, 'outline'>

/** The blocks of the page `outline` is of, from its top. White after the last of a region is nobody's, and stays. */
export function pageBlocks({ outline }: Outline): readonly PageBlock[] {
  return ONCE.flatMap((region) => {
    const nodes = outline.find((each) => each.region === region)?.nodes ?? []
    const blocks: PageBlock[] = []
    let over: OutlineNode[] = []
    for (let at = 0; at < nodes.length;) {
      const node = nodes[at] as OutlineNode
      if (isSilent(node)) {
        over.push(node)
        at += 1
        continue
      }
      const end = node.name === null ? endOf(nodes, at) : at + 1
      const own = nodes.slice(at, end)
      const parts = partsOf(own)
      blocks.push({
        key: node.key,
        region,
        names: parts.length === 0 ? [node.label] : parts.map(({ name }) => name),
        parts,
        ids: [...over, ...own].map(({ id }) => id),
        draws: every(own),
      })
      over = []
      at = end
    }
    return blocks
  })
}

/** The places among `blocks`, named in `locale`: one more than there are, and one on a page that has none. */
export function pagePlaces(blocks: readonly PageBlock[], locale: EditorLocale): readonly PagePlace[] {
  const { t, list } = editorWords(locale)
  return Array.from({ length: blocks.length + 1 }, (_, index) => {
    const [after, before] = [blocks[index - 1], blocks[index]]
    const label =
      after !== undefined
        ? t('place.after', { name: list.format(after.names) })
        : before === undefined
          ? t('place.empty')
          : t('place.before', { name: list.format(before.names) })
    return { index, after: after?.key ?? null, before: before?.key ?? null, label }
  })
}

/**
 * The spots the place `index` may be, the likelier first. Between two
 * regions it is the end of one or the start of the other, which print one
 * under the other: the one that is not the body is tried first, which the
 * table has for its own.
 */
function spotsAt(blocks: readonly PageBlock[], index: number): readonly Spot[] {
  const [after, before] = [blocks[index - 1], blocks[index]]
  const spots: Spot[] = []
  if (after !== undefined) spots.push({ region: after.region, after: lastOf(after) })
  if (before !== undefined && before.region !== after?.region) spots.push({ region: before.region, after: null })
  if (before === undefined && after?.region !== 'summary') spots.push({ region: 'summary', after: null })
  if (after === undefined && (before === undefined || before.region === 'body' || before.region === 'summary'))
    spots.unshift({ region: 'reportHeader', after: null })
  return spots.toSorted((one, other) => Number(one.region === 'body') - Number(other.region === 'body'))
}

/** Puts `each` in order at `spot`, by `put`, which is told where in the region's list. */
function inOrder<T>(
  each: readonly T[],
  { region, after }: Spot,
  idOf: (item: T) => string,
  put: (report: ReportDefinition, item: T, index: number) => CommandOutcome,
): Command<object> {
  return (start) => {
    let [outcome, last] = [START(start), after]
    for (const item of each) {
      if (!outcome.ok) return outcome
      const siblings = siblingsAt(outcome.report, { region }, idOf(item))
      outcome = put(outcome.report, item, last === null ? 0 : siblings.indexOf(last) + 1)
      last = idOf(item)
    }
    return outcome
  }
}

/** The command that puts the components `ids` at `spot`, one after the other. */
const moved = (ids: readonly string[], spot: Spot): Command<object> =>
  inOrder(
    ids,
    spot,
    (id) => id,
    (report, id, index) => moveComponent(report, id, { region: spot.region, index }),
  )

/** The command that puts `components`, new to the report, at `spot`. */
const inserted = (components: readonly Component[], spot: Spot): Command<object> =>
  inOrder(
    components,
    spot,
    ({ id }) => id,
    (report, component, index) => insertComponent(report, { region: spot.region, index }, component),
  )

export const takes = (report: ReportDefinition, command: Command<object>): boolean => tryEdit(report, (draft) => void draft.apply(command)).ok

/** The first of `commands` the report takes, or the first, to be refused in the report's words. */
const best = (report: ReportDefinition, commands: readonly Command<object>[]): Command<object> | undefined =>
  commands.find((command) => takes(report, command)) ?? commands[0]

/** Why no page ends at the place `index`, by the message that says so: one of the two would be empty. Null where one may. */
export function breakWhy(report: ReportDefinition, blocks: readonly PageBlock[], index: number): MessageId | null {
  const [over, under] = [blocks[index - 1], blocks[index]]
  if (over === undefined) return 'place.breakFirst'
  // The slip stands at the foot of the last page, and may have that to itself.
  if (under === undefined) return report.paymentPart === undefined ? 'place.breakLast' : endsPage(report, over.key) ? 'place.breakTwice' : null
  const there = under.ids.slice(0, under.ids.indexOf(under.key) + 1)
  return endsPage(report, over.key) || there.some((id) => endsPage(report, id)) ? 'place.breakTwice' : null
}

/** The ends of pages with nothing to end or nothing after them, by their ids: each prints an empty page. */
function emptyEnds(report: ReportDefinition): readonly string[] {
  const empty: string[] = []
  let [filled, last] = [false, null as string | null]
  for (const { id, kind } of ONCE.flatMap((region) => report.regions[region] ?? [])) {
    if (kind === 'pageBreak') {
      if (!filled) empty.push(id)
      else last = id
      filled = false
    } else if (kind !== 'spacer') filled = true
  }
  return filled || last === null || report.paymentPart !== undefined ? empty : [...empty, last]
}

/** The command that takes off the ends of pages that have come to print an empty one since `before`: the only thing between two of them was taken away. */
const noneEmptied =
  (before: ReportDefinition): Command<object> =>
  (now) => {
    const were = new Set(emptyEnds(before))
    return takenOff(emptyEnds(now).filter((id) => !were.has(id)))(now)
  }

/** The commands that take `unit` to the place `index`, the likelier first; none where it stands there already. A part leaves its row for the place over and under it too (0138). */
function movesTo(report: ReportDefinition, blocks: readonly PageBlock[], { block, ids, row, components }: Unit, index: number): readonly Command<object>[] {
  const at = blocks.indexOf(block)
  if (!Number.isInteger(index) || index < 0 || index > blocks.length || (row === null && (index === at || index === at + 1))) return []
  if (endsPage(report, block.key)) {
    const others = blocks.filter((each) => each !== block)
    if (breakWhy(report, others, index > at ? index - 1 : index) !== null) return []
  }
  const spots = spotsAt(blocks, index)
  if (row === null) return spots.map((spot) => moved(ids, spot))
  const all = withWhite(report, blocks, index, components)
  // The row is there while it goes, for the places beside it are known by it.
  return spots.map((spot) => inTurn([takenOff(ids), inserted(all, spot), tidied(row.id, row.column)]))
}

/** Whether what stands in the column `column` of the row `id` is read through an envelope's window. */
function inWindow(report: ReportDefinition, { id, column }: { readonly id: string; readonly column: number }): boolean {
  const row = componentAt(report, id)?.component
  return row?.kind === 'columns' && row.envelopeWindow !== undefined && windowColumn(row.envelopeWindow, row.columns.length) === column
}

/** The places the part or the block `key` may go to, but for where it stands: what a drag of it lands on. */
export function placesFor(report: ReportDefinition, blocks: readonly PageBlock[], key: string): readonly number[] {
  const unit = unitOf(report, blocks, key, () => '')
  if (unit === undefined) return []
  return Array.from({ length: blocks.length + 1 }, (_, index) => index).filter((index) =>
    movesTo(report, blocks, unit, index).some((command) => takes(report, command) && !crowdsWindow(report, command)),
  )
}

/** The block of `blocks` that holds the component or the part `key`. */
export const blockOf = (blocks: readonly PageBlock[], key: string): PageBlock | undefined =>
  blocks.find((block) => block.key === key || block.parts.some((part) => part.key === key) || block.draws.includes(key))

/** Which way a part may be moved by one: null for neither; `crowds` where it would go up but for an envelope's window, over which it has no room (0141). */
export interface PageMoves {
  readonly up: number | null
  readonly down: number | null
  readonly crowds?: true
}

/** Which way the part `key` may be moved by one, one in a row out of it, over it and under it: null for a part that stands where it stands. */
export function pageMoves(report: ReportDefinition, blocks: readonly PageBlock[], key: string): PageMoves | null {
  const unit = unitOf(report, blocks, key, () => '')
  if (unit === undefined) return null
  // In an envelope's window it stands where that is, and a press on an arrow took it out (0141): it is taken out by the mouse, or by choosing none.
  if (unit.row !== null && inWindow(report, unit.row)) return { up: null, down: null }
  const at = blocks.indexOf(unit.block)
  // Asked of these two alone: each is a validation of the whole report, at every step of the editor.
  const may = (index: number): number | null | 'crowds' => {
    const command = movesTo(report, blocks, unit, index).find((each) => takes(report, each))
    return command === undefined ? null : crowdsWindow(report, command) ? 'crowds' : index
  }
  const [up, down] = unit.row === null ? [may(at - 1), may(at + 2)] : [may(at), may(at + 1)]
  return { up: up === 'crowds' ? null : up, down: down === 'crowds' ? null : down, ...(up === 'crowds' ? { crowds: true } : {}) }
}

/** The command that puts `component` on the page at the place `index`. */
export function putOnPage(report: ReportDefinition, blocks: readonly PageBlock[], index: number, component: Component): Command<object> | undefined {
  if (!Number.isInteger(index) || index < 0 || index > blocks.length) return undefined
  return best(
    report,
    spotsAt(blocks, index).map((spot) => inserted(withWhite(report, blocks, index, [component], spot.region), spot)),
  )
}

/** The page as the editor holds it now, for an act on it: its outline and its blocks. */
function pageNow({ report, labels, titles, problems, severities, overflowing }: Derived, t: EditorText): Outline & { readonly blocks: readonly PageBlock[] } {
  const outline = buildOutline(report, { labels, titles, selection: null, problems, severities, overflowing }, t)
  return { outline, blocks: pageBlocks({ outline }) }
}

/** The blocks of it alone. */
export const blocksNow = (now: Derived, t: EditorText): readonly PageBlock[] => pageNow(now, t).blocks

/** The editor's acts on the page's blocks. */
export function pageActions(lent: PartLent, words: EditorWords) {
  const { t } = words
  const held = (): readonly PageBlock[] => blocksNow(lent.current(), t)
  const nameOf = ({ names }: PageBlock): string => words.list.format(names)

  const unitNow = (blocks: readonly PageBlock[], key: string): Unit | undefined =>
    unitOf(lent.current().report, blocks, key, (names) => words.list.format(names))

  /** What is selected in `unit` stays so; and where nothing in it is, what is moved. */
  function staysIn({ block, components, row }: Unit): Selection {
    const { selection } = lent.local()
    // Of what stands beside each other the one that is moved, and not the one that stays.
    const own = row === null ? block.draws : components.flatMap(idsIn)
    return selection !== null && 'id' in selection && own.includes(selection.id) ? selection : { id: components[0]?.id ?? block.key }
  }

  /** Moves the part `key`, or its block, to the place `index`; what is selected in it stays so. */
  function moveOnPage(key: string, index: number): EditorOutcome {
    const { report } = lent.current()
    const blocks = held()
    const unit = unitNow(blocks, key)
    if (unit === undefined) return lent.refuse('not-found', t('status.notFound', { name: key }))
    const { block, row, name } = unit
    const command = best(report, movesTo(report, blocks, unit, index))
    if (command === undefined) return lent.refuse('no-target', t('status.notMoved'))
    // Out of an envelope's window nobody took it on purpose: it is said (0141).
    const leaves = row !== null && inWindow(report, row)
    const at = blocks.indexOf(block)
    const order = blocks.filter((each) => each !== block)
    if (row === null) order.splice(index > at ? index - 1 : index, 0, block)
    // Out of its row it may stand under what stays of that.
    const above =
      row === null ? order[order.indexOf(block) - 1]?.names : blocks[index - 1]?.names.filter((each) => blocks[index - 1] !== block || each !== name)
    return lent.applyEdit(
      {
        command: inTurn([
          command,
          ...(row === null ? [whitesKept(report, blocks, order)] : []),
          ...(leaves ? [whiteGivenBack(report)] : []),
          noneEmptied(report),
        ]),
        step: { do: 'said', id: 'history.partMoved' },
        ...(above === undefined
          ? { announce: leaves ? ('status.partFirstNoWindow' as const) : ('status.partFirst' as const) }
          : { announce: leaves ? ('status.partUnderNoWindow' as const) : ('status.partUnder' as const), values: { over: words.list.format(above) } }),
        then: () => staysIn(unit),
      },
      () => name,
    )
  }

  /** Puts the part `key` to the `side` of the part `to`, `printed` as wide as it is said; what is selected in it stays so. */
  function putBeside(key: string, to: string, side: 'left' | 'right', printed?: Printed): EditorOutcome {
    const { report } = lent.current()
    const blocks = held()
    const [unit, other] = [unitNow(blocks, key), unitNow(blocks, to)]
    if (unit === undefined || other === undefined) return lent.refuse('not-found', t('status.notFound', { name: unit === undefined ? key : to }))
    const command = beside(report, blocks, key, to, side, printed)
    if (typeof command === 'string') {
      const WHY = { table: 'row.table', room: 'row.room', full: 'row.full', there: 'row.there', window: 'row.window', none: 'status.notMoved' } as const
      return lent.refuse('no-target', t(WHY[command], { name: unit.name, other: other.name }))
    }
    return lent.applyEdit(
      { command, step: { do: 'said', id: 'history.partBeside' }, announce: 'status.partBeside', values: { other: other.name }, then: () => staysIn(unit) },
      () => unit.name,
    )
  }

  /** Makes the left of the two parts at an edge so many millimetres wide, the right one as much narrower. */
  function setEdge(row: string, after: number, millimetres: number): EditorOutcome {
    const { report } = lent.current()
    const edge = rowEdges(report, held(), words.locale).find((each) => each.row === row && each.after === after)
    if (edge === undefined) return lent.refuse('not-found', t('status.notFound', { name: row }))
    const format = (number: number): string => words.number.format(number)
    const [least, most] = [Math.ceil(ptToMm(edge.least) - 0.05), Math.floor(ptToMm(edge.most) + 0.05)]
    if (!(millimetres >= least && millimetres <= most)) return lent.refuse('unavailable', t('edge.range', { least: format(least), most: format(most) }))
    const width = Math.min(edge.most, Math.max(edge.least, mmToPt(millimetres)))
    const right = Math.round(ptToMm(edge.left + edge.right - width) * 10) / 10
    return lent.applyEdit(
      {
        command: edgeSet(report, edge, width),
        step: { do: 'said', id: 'history.edgeSet' },
        announce: 'status.edgeSet',
        values: { left: format(millimetres), right: format(right) },
        then: () => lent.local().selection,
      },
      () => edge.label,
    )
  }

  /** Puts the part `key` at the left, in the middle or at the right of the room it has. */
  function alignOnPage(key: string, align: Alignment): EditorOutcome {
    const { report } = lent.current()
    const part = held()
      .flatMap(({ parts }) => parts)
      .find((each) => each.key === key || each.holds.some(({ id }) => id === key))
    const command = part === undefined ? null : aligned(report, part, align)
    if (part === undefined || command === null) return lent.refuse('unavailable', t('status.notMoved'))
    const SAID = { left: 'status.alignedLeft', center: 'status.alignedCenter', right: 'status.alignedRight' } as const
    const { selection } = lent.local()
    const stays = selection !== null && 'id' in selection && part.holds.some(({ id }) => id === selection.id)
    const then = (): Selection | null => (stays || part.holds[0] === undefined ? selection : { id: part.holds[0].id })
    return lent.applyEdit({ command, step: { do: 'said', id: 'history.aligned' }, announce: SAID[align], then }, () => part.name)
  }

  /** Takes the part `key` off the page with what it is made of, and its white where it had a block to itself, but for what the next needs; then nothing is selected, so that a press too many takes nothing more. */
  function removeFromPage(key: string): EditorOutcome {
    const { report } = lent.current()
    const blocks = held()
    const block = blockOf(blocks, key)
    if (block === undefined) return lent.refuse('not-found', t('status.notFound', { name: key }))
    const part = block.parts.find((each) => each.key === key || each.holds.some(({ id }) => id === key))
    const alone = block.parts.length <= 1 || part === undefined
    const at = blocks.indexOf(block)
    const ids = alone ? block.ids : part.made
    const [over, under] = [whiteOver(report, blocks, block), blocks[at + 1]]
    const own = whiteOver(report, blocks, under)
    // White that was the region's before stays there, and is the next one's already.
    const kept =
      alone && under !== undefined && own.height < over.height && block.ids.includes(over.id ?? '') ? [withWhiteOver(under.key, own, over.height)] : []
    const column = rowAround(report, part?.made[0] ?? '')?.column
    const command = inTurn([takenOff(ids), ...kept, ...(alone || column === undefined ? [] : [tidied(block.key, column)]), noneEmptied(report)])
    return lent.applyEdit({ command, step: { do: 'said', id: 'history.partRemoved' }, announce: 'status.partRemoved', then: () => null }, () =>
      alone ? nameOf(block) : part.name,
    )
  }

  /** Makes the white over the component `key` so many millimetres; what is selected stays so, but for white that went. */
  function setWhite(key: string, millimetres: number): EditorOutcome {
    const { report } = lent.current()
    const { blocks, ...page } = pageNow(lent.current(), t)
    const white = pageWhites(report, page, blocks, words.locale).find((each) => each.key === key)
    if (white === undefined) return lent.refuse('not-found', t('status.notFound', { name: key }))
    if (white.window === true) return lent.refuse('unavailable', t('window.decides'))
    if (!Number.isFinite(millimetres) || millimetres < 0) return lent.refuse('unavailable', t('input.number'))
    const { most, least } = whiteRange(report, white)
    if (millimetres > most)
      return lent.refuse('unavailable', white.most === undefined ? t('white.most', { most: words.number.format(most) }) : t('window.white'))
    if (millimetres < least) return lent.refuse('unavailable', t('white.least', { least: words.number.format(least) }))
    // The least is said to a tenth, and is what the print leaves of itself to the hundredth.
    const height = millimetres === least ? white.least : mmToPt(millimetres)
    const { selection } = lent.local()
    const gone = height === white.least && selection !== null && 'id' in selection && white.made.includes(selection.id)
    return lent.applyEdit(
      {
        command: whiteSet(report, white, height),
        step: { do: 'said', id: 'history.whiteSet' },
        ...(millimetres === 0
          ? { announce: 'status.whiteGone' as const }
          : { announce: 'status.whiteSet' as const, values: { millimetres: words.number.format(millimetres) } }),
        then: () => (gone ? null : selection),
      },
      () => white.label,
    )
  }

  return { moveOnPage, removeFromPage, setWhite, putBeside, setEdge, alignOnPage }
}
