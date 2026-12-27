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
import { insertComponent, locationOf, moveComponent, removeComponent, tryEdit, updateComponent } from '@formancy/report-core'
import type { Command, CommandOutcome } from '@formancy/report-core'
import { componentAt, mmToPt } from '@formancy/report-spec'
import type { Component, RegionName, ReportDefinition } from '@formancy/report-spec'
import { kindLabel } from './labels.js'
import type { EditorOutcome } from './model-actions.js'
import type { EditorState, OutlineNode, Selection } from './model.js'
import { buildOutline } from './outline.js'
import type { PartLent } from './part-actions.js'
import { siblingsAt } from './places.js'
import { endOf, isSilent, ONCE, partsOf } from './questions.js'
import type { PagePart } from './questions.js'
import type { Derived } from './state.js'
import type { EditorLocale, EditorText } from './text.js'
import { editorWords } from './words.js'
import type { EditorWords } from './words.js'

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

/** The kinds somebody puts on a page beside its parts, in the order they are offered: every other is where the template is built. */
export const PAGE_KINDS = ['text', 'image', 'line', 'spacer', 'signingPlace'] as const
export type PageKind = (typeof PAGE_KINDS)[number]

/** Where a block stands: a region, and the component of it that is before it, null for none. */
interface Spot {
  readonly region: RegionName
  readonly after: string | null
}

/** The white put over something new, in points, where the page shows no measure of its own: about a line. */
const WHITE = 12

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

/** The last component of `block`. */
const lastOf = ({ ids }: PageBlock): string => ids.at(-1) as string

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

const START = (report: ReportDefinition): CommandOutcome<object> => ({ ok: true, report })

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

const takes = (report: ReportDefinition, command: Command<object>): boolean => tryEdit(report, (draft) => void draft.apply(command)).ok

/** The first of `commands` the report takes, or the first, to be refused in the report's words. */
const best = (report: ReportDefinition, commands: readonly Command<object>[]): Command<object> | undefined =>
  commands.find((command) => takes(report, command)) ?? commands[0]

/** The places the block `key` may go to, but for where it stands: what a drag of it lands on. */
export function placesFor(report: ReportDefinition, blocks: readonly PageBlock[], key: string): readonly number[] {
  const at = blocks.findIndex((block) => block.key === key)
  const block = blocks[at]
  if (block === undefined) return []
  return Array.from({ length: blocks.length + 1 }, (_, index) => index).filter(
    (index) => index !== at && index !== at + 1 && spotsAt(blocks, index).some((spot) => takes(report, moved(block.ids, spot))),
  )
}

/** The block of `blocks` that holds the component or the part `key`. */
export const blockOf = (blocks: readonly PageBlock[], key: string): PageBlock | undefined =>
  blocks.find((block) => block.key === key || block.parts.some((part) => part.key === key) || block.draws.includes(key))

/** Which way the block that holds `key` may be moved by one: null for a part that stands where it stands. */
export function pageMoves(
  report: ReportDefinition,
  blocks: readonly PageBlock[],
  key: string,
): { readonly up: number | null; readonly down: number | null } | null {
  const block = blockOf(blocks, key)
  if (block === undefined) return null
  const at = blocks.indexOf(block)
  // Asked of these two alone: each is a validation of the whole report, at every step of the editor.
  const may = (index: number): number | null =>
    index >= 0 && index <= blocks.length && spotsAt(blocks, index).some((spot) => takes(report, moved(block.ids, spot))) ? index : null
  return { up: may(at - 1), down: may(at + 2) }
}

/** A component id no component of the report nor of `beside` has. */
function freshId(report: ReportDefinition, base: string, beside: readonly Component[] = []): string {
  for (let number = 1; ; number += 1) {
    const id = `${base}-${String(number)}`
    if (componentAt(report, id) === undefined && !beside.some((component) => component.id === id)) return id
  }
}

/** The white over a block, in points, and the spacer it is; `fixed` where it is more than one thing, a rule among it, and is left as it is. */
interface White {
  readonly height: number
  readonly id: string | null
  readonly fixed: boolean
}

/** The components of the list of `region`, in order. */
const listOf = (report: ReportDefinition, region: RegionName): readonly Component[] => report.regions[region] ?? []

/** The white over `block`: what stands over it in its region, or, for the first of one, what the region before it ends with. */
function whiteOver(report: ReportDefinition, blocks: readonly PageBlock[], block: PageBlock | undefined): White {
  if (block === undefined) return { height: 0, id: null, fixed: false }
  const own = block.ids.slice(0, block.ids.indexOf(block.key))
  const before = blocks[blocks.indexOf(block) - 1]
  const list = before === undefined ? [] : listOf(report, before.region)
  const over =
    own.length > 0 || before === undefined || before.region === block.region
      ? own
      : list.slice(list.findIndex(({ id }) => id === lastOf(before)) + 1).map(({ id }) => id)
  const [only, ...more] = over.map((id) => componentAt(report, id)?.component)
  if (only === undefined) return { height: 0, id: null, fixed: false }
  return only.kind === 'spacer' && more.length === 0 ? { height: only.height, id: only.id, fixed: false } : { height: 0, id: null, fixed: true }
}

/** Whether `block` is a line of text, which may stand under another with no white between. */
const isWords = (report: ReportDefinition, { ids, key }: PageBlock): boolean => ids.at(-1) === key && componentAt(report, key)?.component.kind === 'text'

/** The command that makes the white over the component `key`, which now is `white`, `height` tall: a spacer set, put there or taken away. */
function withWhiteOver(key: string, white: White, height: number): Command<object> {
  return (report) => {
    if (white.fixed || white.height === height) return START(report)
    if (white.id !== null) return height === 0 ? removeComponent(report, white.id) : updateComponent(report, white.id, 'spacer', { height })
    const location = locationOf(report, key)
    return location === undefined ? START(report) : insertComponent(report, location, { id: freshId(report, 'space'), kind: 'spacer', height })
  }
}

/** `steps` as one command, refused by the first that refuses. */
const inTurn =
  (steps: readonly Command<object>[]): Command<object> =>
  (start) =>
    steps.reduce<CommandOutcome<object>>((outcome, step) => (outcome.ok ? step(outcome.report) : outcome), START(start))

/**
 * The page's white once its blocks stand in the order `after`: each place
 * keeps what it had, and where a block now meets one it did not, and either
 * is more than a line of text, there is white between them.
 */
function whitesKept(report: ReportDefinition, before: readonly PageBlock[], after: readonly PageBlock[]): Command<object> {
  const whites = before.map((block) => whiteOver(report, before, block))
  return (moved) => {
    // Where each stands now: a block may have gone from one region into another, and the white over it with it or not.
    const now = after.map((block) => ({ ...block, region: locationOf(moved, block.key)?.region ?? block.region }))
    const steps = now.map((block, at) => {
      const own = whiteOver(moved, now, block)
      const over = now[at - 1]
      const [was, wasOver] = [before.findIndex(({ key }) => key === block.key), before.findIndex(({ key }) => key === over?.key)]
      const there = whites[at]?.fixed === true ? own.height : (whites[at]?.height ?? 0)
      const tight = there === 0 && over !== undefined && was !== wasOver + 1 && !(isWords(moved, block) && isWords(moved, over))
      return withWhiteOver(block.key, own, tight ? WHITE : there)
    })
    return inTurn(steps)(moved)
  }
}

/**
 * `component` at the place `index`, with white between it and its
 * neighbours as the page has it: over it, as much as over what follows, or
 * under it, where it is the first on the page and what follows has none.
 */
function withWhite(report: ReportDefinition, blocks: readonly PageBlock[], index: number, component: Component): readonly Component[] {
  if (component.kind === 'spacer') return [component]
  const [after, before] = [blocks[index - 1], blocks[index]]
  const height = [before, after].map((block) => whiteOver(report, blocks, block).height).find((white) => white > 0) ?? WHITE
  const white = (): Component => ({ id: freshId(report, 'space', [component]), kind: 'spacer', height })
  if (after !== undefined) return [white(), component]
  return before === undefined || whiteOver(report, blocks, before).height > 0 ? [component] : [component, white()]
}

/** The command that puts `component` on the page at the place `index`. */
export function putOnPage(report: ReportDefinition, blocks: readonly PageBlock[], index: number, component: Component): Command<object> | undefined {
  if (!Number.isInteger(index) || index < 0 || index > blocks.length) return undefined
  const all = withWhite(report, blocks, index, component)
  return best(
    report,
    spotsAt(blocks, index).map((spot) => inserted(all, spot)),
  )
}

/** The blocks of the page as the editor holds it now, for an act on them. */
export function blocksNow({ report, labels, titles, problems, severities, overflowing }: Derived, t: EditorText): readonly PageBlock[] {
  return pageBlocks({ outline: buildOutline(report, { labels, titles, selection: null, problems, severities, overflowing }, t) })
}

/**
 * `component`, new on the page, called as it was chosen by: a line and white
 * are in no list without a name, and a picture's file or a signer's role
 * says nothing to whoever put it there. White is a whole measure.
 */
export function named(component: Component, t: EditorText): Component {
  if (component.kind === 'text') return component
  const name = component.kind === 'signingPlace' ? t('place.forSignature') : kindLabel(component.kind, t)
  return component.kind === 'spacer' ? { ...component, name, height: mmToPt(5) } : { ...component, name }
}

/** The editor's acts on the page's blocks. */
export function pageActions(lent: PartLent, words: EditorWords) {
  const { t } = words
  const held = (): readonly PageBlock[] => blocksNow(lent.current(), t)
  const nameOf = ({ names }: PageBlock): string => words.list.format(names)

  /** Puts a new component of `kind` on the page at the place `index`, and selects it. */
  function insertOnPage(kind: PageKind, index: number): EditorOutcome {
    const { report, palette, labels } = lent.current()
    const entry = palette.find((candidate) => candidate.kind === kind)
    if (!PAGE_KINDS.includes(kind) || entry?.component == null) {
      return lent.refuse('unavailable', entry?.unavailable ?? t('status.notFound', { name: String(kind) }))
    }
    const component = named(entry.component, t)
    const command = putOnPage(report, held(), index, component)
    if (command === undefined) return lent.refuse('no-target', t('status.notMoved'))
    return lent.applyEdit(
      { command, step: { do: 'insert', kind }, announce: 'status.inserted', then: () => ({ id: component.id }) },
      () => component.name ?? lent.current().labels.get(component.id) ?? labels.get(component.id) ?? kindLabel(kind, t),
    )
  }

  /** Moves the block that holds `key` to the place `index`; what is selected in it stays so. */
  function moveOnPage(key: string, index: number): EditorOutcome {
    const { report } = lent.current()
    const blocks = held()
    const block = blockOf(blocks, key)
    if (block === undefined) return lent.refuse('not-found', t('status.notFound', { name: key }))
    const at = blocks.indexOf(block)
    if (!Number.isInteger(index) || index < 0 || index > blocks.length || index === at || index === at + 1)
      return lent.refuse('no-target', t('status.notMoved'))
    const command = best(
      report,
      spotsAt(blocks, index).map((spot) => moved(block.ids, spot)),
    ) as Command<object>
    const order = blocks.filter((each) => each !== block)
    order.splice(index > at ? index - 1 : index, 0, block)
    const over = order[order.indexOf(block) - 1]
    const { selection } = lent.local()
    const stays: Selection = selection !== null && 'id' in selection && block.draws.includes(selection.id) ? selection : { id: block.key }
    return lent.applyEdit(
      {
        command: inTurn([command, whitesKept(report, blocks, order)]),
        step: { do: 'said', id: 'history.partMoved' },
        ...(over === undefined ? { announce: 'status.partFirst' as const } : { announce: 'status.partUnder' as const, values: { over: nameOf(over) } }),
        then: () => stays,
      },
      () => nameOf(block),
    )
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
    const command = inTurn([
      ...ids.map(
        (id): Command<object> =>
          (now) =>
            removeComponent(now, id),
      ),
      ...kept,
    ])
    return lent.applyEdit({ command, step: { do: 'said', id: 'history.partRemoved' }, announce: 'status.partRemoved', then: () => null }, () =>
      alone ? nameOf(block) : part.name,
    )
  }

  return { insertOnPage, moveOnPage, removeFromPage }
}
