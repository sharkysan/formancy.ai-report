/**
 * The white of the page (0136, 0137): what stands between two things that
 * print under each other, as the one measure a reader sees, however many
 * spacers the report makes it of and whichever region each stands in.
 *
 * It is what a ruler says on the paper, so that what the print leaves of
 * itself is in it (`least`): the paper's margin over the first, some room
 * around a rule and after a first page's own header. Those are the
 * renderer's, stated again, and the Studio holds them to every starter's
 * PDF (`printed-whites.test.ts`).
 *
 * Somebody sets it, in millimetres, and it is one spacer of the rest, or
 * none (`setWhite`). And where parts change places, are put there or go, it
 * stays the page's and not theirs (`whitesKept`, `withWhite`).
 */
import { insertComponent, locationOf, removeComponent, updateComponent } from '@formancy/report-core'
import type { Command, CommandOutcome } from '@formancy/report-core'
import { componentAt, printableArea, ptToMm, roundPt } from '@formancy/report-spec'
import type { Component, RegionName, ReportDefinition } from '@formancy/report-spec'
import type { EditorState, OutlineNode } from './model.js'
import type { PageBlock } from './page-blocks.js'
import { ONCE } from './questions.js'
import type { EditorLocale } from './text.js'
import { roomOver, UNDER_A_HEAD } from './window-room.js'
import { editorWords } from './words.js'

/** The white between two things on the page. */
export interface PageWhite {
  /** What stands right under it, by its id: what it is set by. */
  readonly key: string
  /** Every component in that, by its id: where these are drawn, it ends. */
  readonly draws: readonly string[]
  /** The spacers it is made of, by their ids; one somebody named is a part of the page as well. */
  readonly made: readonly string[]
  /** How tall it is on the paper, in points: 0 where the two stand right under each other. */
  readonly height: number
  /** How much of that is there whatever is set: under it there is none. */
  readonly least: number
  /** Whether a page begins with it, the first or one after a page's end. */
  readonly begins: boolean
  /** Whether it is measured from the paper's upper edge: over what a page begins with, where no header stands over that. */
  readonly edge: boolean
  /** The places on the page it is at, several where somebody named white in it; none between a rule and what the rule stands over. */
  readonly places: readonly number[]
  /** Set where an envelope's window decides it, over the address that is in one and under it (0141): it is set by nobody. */
  readonly window?: true
  /** How tall it may be made, in points, over an address in an envelope's window; absent where the page has no such bound. */
  readonly most?: number
  /** What it is called: "Space between “Title” and “Items”". */
  readonly label: string
}

/** The room a print leaves over and under a rule, in points: `RULE_GAP` of report-render-pdf. */
const AROUND_A_RULE = 3

const every = (nodes: readonly OutlineNode[]): string[] => nodes.flatMap(({ id, children }) => [id, ...every(children)])

/** The white of the page `outline` is of, whose `blocks` these are, from its top: one over everything that stands on it, but for a page's end. What is under the last is nobody's. */
export function pageWhites(
  report: ReportDefinition,
  { outline }: Pick<EditorState, 'outline'>,
  blocks: readonly PageBlock[],
  locale: EditorLocale,
): readonly PageWhite[] {
  const { t, list } = editorWords(locale)
  const whites: PageWhite[] = []
  let made: string[] = []
  let places: number[] = []
  let begins = true
  let over: { readonly name: string; readonly node: OutlineNode; readonly region: RegionName } | null = null
  let last = -1
  const things = ONCE.flatMap((region) => (outline.find((each) => each.region === region)?.nodes ?? []).map((node) => ({ node, region })))
  for (const { node, region } of things) {
    const at = blocks.findIndex(({ ids }) => ids.includes(node.id))
    const block = blocks[at]
    // With the first of a block, its white among it, comes the place before that block.
    if (block !== undefined && at !== last) {
      places.push(at)
      last = at
    }
    if (node.kind === 'spacer') {
      made.push(node.id)
      continue
    }
    const name = block?.key === node.id ? list.format(block.names) : node.label
    if (node.kind !== 'pageBreak') {
      // Over the first of a page is its margin, or the head it prints: the first page's own, which holds the first thing itself, or every page's.
      const edge = over === null && ((whites.length === 0 && report.regions.firstPageHeader !== undefined) || report.regions.pageHeader.length === 0)
      const head = over === null ? !edge : over.region === 'firstPageHeader' && region !== 'firstPageHeader'
      const rules = [over?.node, node].filter((each) => each?.kind === 'line').length
      const least = (edge ? report.page.margins.top : 0) + (head ? UNDER_A_HEAD : 0) + rules * AROUND_A_RULE
      const inWindow = [over?.node, node].some((each) => each !== undefined && isWindow(report, each.id))
      whites.push({
        ...(inWindow ? { window: true as const } : {}),
        key: node.id,
        draws: every([node]),
        made,
        height: least + made.reduce((sum, id) => sum + heightOf(report, id), 0),
        least,
        begins,
        edge,
        places,
        label: edge ? t('white.fromEdge', { name }) : over === null ? t('white.over', { name }) : t('white.between', { over: over.name, under: name }),
      })
    }
    begins = node.kind === 'pageBreak'
    over = begins ? null : { name, node, region }
    made = []
    places = []
  }
  const window = whites.findIndex((white) => white.window === true)
  const room = window < 0 ? undefined : roomOver(report)
  return room === undefined ? whites : whites.map((white, at) => (at < window ? { ...white, most: white.height + room } : white))
}

/** Whether the component `id` is the row with the address in an envelope's window. */
const isWindow = (report: ReportDefinition, id: string): boolean => {
  const component = componentAt(report, id)?.component
  return component?.kind === 'columns' && component.envelopeWindow !== undefined
}

const heightOf = (report: ReportDefinition, id: string): number => {
  const component = componentAt(report, id)?.component
  return component?.kind === 'spacer' ? component.height : 0
}

/** From how many millimetres to how many `white` may be set, the least to the tenth it is shown in. */
export function whiteRange(report: ReportDefinition, { least, most }: Pick<PageWhite, 'least' | 'most'>): { readonly least: number; readonly most: number } {
  return {
    least: Math.round(ptToMm(least) * 10) / 10,
    most: most === undefined ? Math.floor(ptToMm(printableArea(report.page).height + least)) : Math.floor(ptToMm(most) * 10 + 0.01) / 10,
  }
}

/** The command that makes `white` `tall` on the paper, no less than it is of itself: one spacer of the rest, or none: the one somebody named, where there is one, or else the first. */
export function whiteSet(report: ReportDefinition, { key, made, least }: PageWhite, tall: number): Command<object> {
  const height = roundPt(tall - least)
  if (made.length === 0) return withWhiteOver(key, NONE, height)
  const keeps = height === 0 ? undefined : (made.find((id) => componentAt(report, id)?.component.name !== undefined) ?? made[0])
  return inTurn(
    made.map(
      (id): Command<object> =>
        (now) =>
          id === keeps ? updateComponent(now, id, 'spacer', { height }) : removeComponent(now, id),
    ),
  )
}

/** The white put over something new, in points, where the page shows no measure of its own: about a line. */
export const WHITE = 12

/** The last component of `block`. */
export const lastOf = ({ ids }: PageBlock): string => ids.at(-1) as string

export const START = (report: ReportDefinition): CommandOutcome<object> => ({ ok: true, report })

/** A component id no component of the report nor of `beside` has. */
export function freshId(report: ReportDefinition, base: string, beside: readonly Component[] = []): string {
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

/** Whether the component `id` is a page's end. */
export const endsPage = (report: ReportDefinition, id: string): boolean => componentAt(report, id)?.component.kind === 'pageBreak'

/** The components of the list of `region`, in order. */
const listOf = (report: ReportDefinition, region: RegionName): readonly Component[] => report.regions[region] ?? []

/** No white at all. */
const NONE: White = { height: 0, id: null, fixed: false }

/** The white over `block`: what stands over it in its region, or, for the first of one, what the region before it ends with. */
export function whiteOver(report: ReportDefinition, blocks: readonly PageBlock[], block: PageBlock | undefined): White {
  if (block === undefined) return NONE
  const own = block.ids.slice(0, block.ids.indexOf(block.key))
  const before = blocks[blocks.indexOf(block) - 1]
  const list = before === undefined ? [] : listOf(report, before.region)
  const over =
    own.length > 0 || before === undefined || before.region === block.region
      ? own
      : list.slice(list.findIndex(({ id }) => id === lastOf(before)) + 1).map(({ id }) => id)
  const [only, ...more] = over.map((id) => componentAt(report, id)?.component)
  if (only === undefined) return NONE
  return only.kind === 'spacer' && more.length === 0 ? { height: only.height, id: only.id, fixed: false } : { height: 0, id: null, fixed: true }
}

/** Whether `block` is a line of text, which may stand under another with no white between. */
const isWords = (report: ReportDefinition, { ids, key }: PageBlock): boolean => ids.at(-1) === key && componentAt(report, key)?.component.kind === 'text'

/** The command that makes the white over the component `key`, which now is `white`, `height` tall: a spacer set, put there or taken away. */
export function withWhiteOver(key: string, white: White, height: number): Command<object> {
  return (report) => {
    if (white.fixed || white.height === height) return START(report)
    if (white.id !== null) return height === 0 ? removeComponent(report, white.id) : updateComponent(report, white.id, 'spacer', { height })
    const location = locationOf(report, key)
    return location === undefined ? START(report) : insertComponent(report, location, { id: freshId(report, 'space'), kind: 'spacer', height })
  }
}

/** `steps` as one command, refused by the first that refuses. */
export const inTurn =
  (steps: readonly Command<object>[]): Command<object> =>
  (start) =>
    steps.reduce<CommandOutcome<object>>((outcome, step) => (outcome.ok ? step(outcome.report) : outcome), START(start))

/**
 * The page's white once its blocks stand in the order `after`: each place
 * keeps what it had, and where a block now meets one it did not, and either
 * is more than a line of text, there is white between them.
 */
export function whitesKept(report: ReportDefinition, before: readonly PageBlock[], after: readonly PageBlock[]): Command<object> {
  // A page's end takes no white and has none: what stood between the two it came between is over the next page.
  const flows = (block: PageBlock): boolean => !endsPage(report, block.key)
  const [was, stays] = [before.filter(flows), after.filter(flows)]
  const whites = was.map((block) => whiteOver(report, before, block))
  return (moved) => {
    // Where each stands now: a block may have gone from one region into another, and the white over it with it or not.
    const now = after.map((block) => ({ ...block, region: locationOf(moved, block.key)?.region ?? block.region }))
    const steps = now.map((block) => {
      const own = whiteOver(moved, now, block)
      const at = stays.findIndex(({ key }) => key === block.key)
      if (at === -1) return withWhiteOver(block.key, own, 0)
      const over = stays[at - 1]
      const [from, fromOver] = [was.findIndex(({ key }) => key === block.key), was.findIndex(({ key }) => key === over?.key)]
      const there = whites[at]?.fixed === true ? own.height : (whites[at]?.height ?? 0)
      const tight = there === 0 && over !== undefined && from !== fromOver + 1 && !(isWords(moved, block) && isWords(moved, over))
      return withWhiteOver(block.key, own, tight ? WHITE : there)
    })
    return inTurn(steps)(moved)
  }
}

/**
 * `components` at the place `index`, with white between them and their
 * neighbours as the page has it: over it, as much as over what follows, or
 * under it, where it is the first on the page and what follows has none, or
 * where it is the first in `region` and the one before ends with some.
 */
export function withWhite(
  report: ReportDefinition,
  blocks: readonly PageBlock[],
  index: number,
  components: readonly Component[],
  region?: RegionName,
): readonly Component[] {
  if (components.some(({ kind }) => kind === 'pageBreak')) return components
  const [after, before] = [blocks[index - 1], blocks[index]]
  const height = [before, after].map((block) => whiteOver(report, blocks, block).height).find((white) => white > 0) ?? WHITE
  const white = (): Component => ({ id: freshId(report, 'space', components), kind: 'spacer', height })
  // Where a region ends with the white over what the next begins with, that is over the new one already: a chart touched the table under it.
  const above = before !== undefined && region === before.region && region !== after?.region ? whiteOver(report, blocks, before) : NONE
  if (above.height > 0 && !before?.ids.includes(above.id ?? '')) return [...components, white()]
  if (after !== undefined) return [white(), ...components]
  return before === undefined || whiteOver(report, blocks, before).height > 0 ? components : [...components, white()]
}
