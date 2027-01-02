/**
 * The page rearranged by whoever adapts it (0136): what stands on it, the
 * places between, what may be put there and what a part may do, from
 * report-builder-core, as the page and the list beside it both offer them.
 */
import {
  alignmentOf,
  besideLands,
  besideWhy,
  blockOf,
  chartFits,
  editorText,
  fontOf,
  imageSteps,
  pageBlocks,
  pageMoves,
  pageOffers,
  pageParts,
  pagePlaces,
  pageWhites,
  placesFor,
  rowEdges,
  windowQuestion,
} from '@formancy/report-builder-core'
import { namedParts } from '../starters/part-names.js'
import type {
  ChartRows,
  EditorLocale,
  EditorState,
  FontChange,
  NotBeside,
  PageBlock,
  PageKind,
  PagePart,
  PagePlace,
  PageWhite,
  Printed,
  ReportEditor,
  RowEdge,
  TextFont,
} from '@formancy/report-builder-core'
import type { Alignment, EnvelopeWindow, ReportDefinition } from '@formancy/report-spec'
import { componentAt, ENVELOPE_WINDOW, ptToMm, walkComponents } from '@formancy/report-spec'
import type { InWindow, Sheet, Whites } from '../preview/page-places.js'

/** One thing somebody may put on the page. */
export interface Offered {
  readonly kind: PageKind
  readonly icon: string
  /** Why it cannot be put there now; undefined where it can. */
  readonly unavailable: string | undefined
}

/** The width of a part's column, and setting it, the one beside it as much narrower: why not, or null. */
export interface Wide {
  readonly millimetres: number
  /** The column across the page, in points from the left of what it prints. */
  readonly room: { readonly left: number; readonly width: number }
  readonly set: (millimetres: number) => string | null
}

/** A part of the page that may be moved or taken off it. */
export interface Movable {
  readonly key: string
  readonly name: string
  readonly block: PageBlock
  /** What of it is asked about, by its ids: where these are drawn, it is seen. */
  readonly holds: readonly string[]
  /** What goes with it as it is moved, itself among it, each by its name. */
  readonly whole: string
  /** Whether it stands beside others, and goes by itself. */
  readonly inRow: boolean
  /** Where it stands in the room it has; null for what fills it. */
  readonly aligned: Alignment | 'mixed' | null
  /** How wide its column is, beside another. */
  readonly width: Wide | null
  /** The white over it and under it, as the page has it; for white somebody named, the one it is in, alone. */
  readonly over: PageWhite | null
  readonly under: PageWhite | null
  readonly own: PageWhite | null
  /** Whether it is read through an envelope's window, where it stands (0141). */
  readonly inWindow: boolean
  /** Whether an envelope's window decides the white over it or under it (0141), which the address itself says where it asks for the window. */
  readonly byWindow: boolean
  /** The places one up and one down; null at an end, and where the report takes it on neither. */
  readonly up: number | null
  readonly down: number | null
  /** Whether it goes no further up for an envelope's window under that, over which it has no room (0141). */
  readonly crowds: boolean
}

export interface Arranging {
  readonly editor: ReportEditor
  readonly state: EditorState
  /** The report these are the parts of. */
  readonly report: ReportDefinition
  readonly blocks: readonly PageBlock[]
  readonly places: readonly PagePlace[]
  readonly sheet: Sheet
  /** The white between what stands on it, from its top (0137). */
  readonly spaces: readonly PageWhite[]
  /** The edges between what stands beside each other (0138). */
  readonly edges: readonly RowEdge[]
  /** How tall each block is that is white somebody named. */
  readonly whites: Whites
  /** The blocks that end a page, by their keys (0139): they draw nothing. */
  readonly ends: ReadonlySet<string>
  /** What may be put at the place `index`, and why the rest may not. */
  readonly offers: (place: number) => readonly Offered[]
  /** The file chooser's `accept` for a picture. */
  readonly accept: string
  /** The part that is open, where it is one that moves. */
  readonly open: Movable | null
  /** The part a component is in, where it is one that moves. */
  readonly movable: (component: string) => Movable | null
  /** Whether anything is open, and closing it. */
  readonly chosen: boolean
  readonly close: () => void
  /** The side of an envelope its window is on, while what is open stands at the address in it or over that (0141); null else. */
  readonly window: EnvelopeWindow | null
  /** The block with the address in that window, whatever is open, and where the window begins; null where there is none. */
  readonly windowed: InWindow | null
  /** Whether a place to sign stands on the page, with which no Word file is written. */
  readonly signs: boolean
  readonly mayGo: (key: string) => readonly number[]
  /** Why the part `key` cannot stand beside the part `to`, in a sentence; null where it can. */
  readonly notBeside: (key: string, to: string) => string | null
  /** Where the part `key` would stand beside the part `to`, its column in points from the left of what is printed; why not, in a sentence; or null, for nothing to be said. */
  readonly lands: (key: string, to: string, side: 'left' | 'right', printed: Printed) => { readonly left: number; readonly width: number } | string | null
  readonly beside: (key: string, to: string, side: 'left' | 'right', printed?: Printed) => void
  /** What the part `key` stands beside, by their names; null where it is by itself. */
  readonly rowOf: (key: string) => string | null
  readonly align: (key: string, align: Alignment) => void
  /** How the text that is asked about is written (0145); null for what is none. */
  readonly font: { readonly id: string; readonly now: TextFont } | null
  readonly setFont: (id: string, change: FontChange) => void
  /** Makes the left of the two at an edge so many millimetres wide; why not, or null. */
  readonly edge: (edge: RowEdge, millimetres: number) => string | null
  /** Puts something new at a place; the id of it, or why not. */
  readonly insert: (kind: PageKind, place: number) => { readonly id: string } | { readonly why: string }
  readonly put: (file: File, place: number) => Promise<{ readonly why: string } | null>
  readonly move: (key: string, place: number) => void
  /** Makes the white `key` so many millimetres; why not, or null. */
  readonly space: (key: string, millimetres: number) => string | null
  readonly remove: (key: string) => void
}

/** `part` as something that moves; null for what stands where it stands. */
export function movableOf(part: PagePart, on: Pick<Arranging, 'blocks' | 'spaces' | 'edges' | 'report' | 'edge'>, locale: EditorLocale): Movable | null {
  const { blocks, spaces, report } = on
  const block = part.part === undefined ? blockOf(blocks, part.key) : undefined
  if (block === undefined) return null
  const moves = pageMoves(report, blocks, part.key)
  const own = spaces.find(({ made }) => made.includes(block.key)) ?? null
  const under = spaces[spaces.findIndex(({ key }) => key === block.ids.at(-1)) + 1]
  const above = spaces.find(({ key }) => key === block.key)
  const free = (white: PageWhite | undefined): PageWhite | null => (white === undefined || white.window === true ? null : white)
  const inWindow = (windowQuestion(report, part)?.side ?? null) !== null
  const row = componentAt(report, block.key)?.component
  const inRow = row?.kind === 'columns' && block.parts.length > 1
  return {
    key: part.key,
    name: part.name,
    block,
    holds: part.holds.map(({ id }) => id),
    whole: inRow ? part.name : new Intl.ListFormat(locale, { type: 'conjunction' }).format(block.names),
    inRow,
    // In an envelope's window it stands where that has it: a second "Left" and "Right" under the window's would be taken for them (0141).
    aligned: inWindow ? null : alignmentOf(report, part),
    width:
      row?.kind === 'columns'
        ? widthOf(
            row.columns.findIndex(({ components }) => components.some(({ id }) => part.made.includes(id))),
            block,
            on,
            locale,
          )
        : null,
    own,
    over: free(above),
    under: own !== null || under?.begins === true ? null : free(under),
    inWindow,
    byWindow: own === null && (above?.window === true || under?.window === true) && !inWindow,
    up: moves?.up ?? null,
    down: moves?.down ?? null,
    crowds: moves?.crowds === true,
  }
}

/** The width of the column `column` of the row `block` is, by the edge at its right end, or at its left for the last; null where it has none. */
function widthOf(column: number, block: PageBlock, { edges, edge: set }: Pick<Arranging, 'edges' | 'edge'>, locale: EditorLocale): Wide | null {
  const of = (after: number): RowEdge | undefined => edges.find((edge) => edge.row === block.key && edge.after === after)
  const [ends, begins] = [of(column), of(column - 1)]
  const edge = ends ?? begins
  if (edge === undefined) return null
  const both = edge.left + edge.right
  // Of the last, the edge is at its left: as much as it gets wider, the one before gets narrower.
  const [width, least, most] = ends === undefined ? [edge.right, both - edge.most, both - edge.least] : [edge.left, edge.least, edge.most]
  const words = new Intl.NumberFormat(locale)
  return {
    millimetres: ptToMm(width),
    room: { left: ends === undefined ? edge.at + edge.gap : edge.at - edge.left, width },
    set: (millimetres) => {
      const range = [Math.ceil(ptToMm(least) - 0.05), Math.floor(ptToMm(most) + 0.05)] as const
      if (millimetres < range[0] || millimetres > range[1])
        return editorText(locale)('edge.range', { least: words.format(range[0]), most: words.format(range[1]) })
      return set(edge, ends === undefined ? Math.round((ptToMm(both) - millimetres) * 100) / 100 : millimetres)
    },
  }
}

/** The side of an envelope its window is on, for the page of `report`; null where its address is in none. */
const windowSide = (report: ReportDefinition): EnvelopeWindow | null =>
  report.regions.reportHeader.flatMap((component) => (component.kind === 'columns' ? (component.envelopeWindow ?? []) : []))[0] ?? null

/** What may be done with the page of `report`; `rows` are the sample customers', which a new chart is made to have room for. */
export function arrangingOf(
  editor: ReportEditor,
  state: EditorState,
  report: ReportDefinition,
  locale: EditorLocale,
  rows: ChartRows | undefined,
  starter = '',
): Arranging {
  const blocks = pageBlocks(state).map((block) => {
    const parts = namedParts(starter, block.parts, locale)
    return { ...block, parts, names: parts.map(({ name }) => name) }
  })
  const page = namedParts(starter, pageParts(state).page, locale)
  const kindOf = (key: string): string | undefined => componentAt(report, key)?.component.kind
  const spaces = pageWhites(report, state, blocks, locale)
  const words = editorText(locale)
  const nameOf = (each: string): string => page.find((part) => part.key === each)?.name ?? ''
  /** Whether the part is one that is made smaller: a picture, a chart or a code. */
  const steps = (key: string): boolean => page.find((part) => part.key === key)?.holds.some(({ id }) => imageSteps(report, id).smaller) === true
  const whyNot = (why: NotBeside, key: string, to: string): string => {
    if (why === 'none') return words('status.notMoved')
    const says = words(`row.${why}`, { name: nameOf(key), other: nameOf(to) })
    return why === 'room' && steps(key) ? `${says} ${words('row.smaller')}` : says
  }
  const edge: Arranging['edge'] = ({ row, after }, millimetres) => {
    const outcome = editor.dispatch({ type: 'setEdge', row, after, millimetres })
    return outcome.ok ? null : outcome.message
  }
  const on = { blocks, spaces, edges: rowEdges(report, blocks, locale), report, edge }
  const open = page.find(({ selected }) => selected)
  const [opened, windowed] = [
    blocks.findIndex(({ parts }) => parts.some(({ key }) => key === open?.key)),
    blocks.findIndex(({ key }) => spaces.find((white) => white.key === key)?.window === true),
  ]
  const { store, accept, unavailable: busy } = state.images
  const asked = state.selection !== null && 'id' in state.selection && state.selection.column === undefined ? state.selection.id : null
  const written = asked === null ? null : fontOf(report, asked)
  const selected = (): string => {
    const { selection } = editor.state()
    return selection !== null && 'id' in selection ? selection.id : ''
  }
  return {
    editor,
    state,
    ...on,
    places: pagePlaces(blocks, locale),
    sheet: state.document.page,
    whites: new Map(
      blocks.flatMap(({ key }) => {
        const component = componentAt(report, key)?.component
        return component?.kind === 'spacer' ? [[key, component.height] as const] : []
      }),
    ),
    offers: (place) =>
      pageOffers(report, blocks, state.palette, place, locale).flatMap(({ kind, icon, why }): Offered[] => {
        // A picture is a file of the person's own: where the host keeps none, there is none to put.
        if (kind === 'image' && !store) return []
        return [{ kind, icon, unavailable: (kind === 'image' ? busy : why) ?? undefined }]
      }),
    ends: new Set(blocks.flatMap(({ key }) => (kindOf(key) === 'pageBreak' ? [key] : []))),
    accept,
    open: open === undefined ? null : movableOf(open, on, locale),
    movable: (component) => {
      const part = page.find(({ holds, made }) => holds.some(({ id }) => id === component) || made.includes(component))
      return part === undefined ? null : movableOf(part, on, locale)
    },
    chosen: state.selection !== null,
    close: () => void editor.dispatch({ type: 'select', id: null }),
    window: opened < 0 || opened > windowed ? null : windowSide(report),
    windowed: blocks[windowed] === undefined ? null : { key: blocks[windowed].key, top: ENVELOPE_WINDOW.pane.from },
    signs: walkComponents(report).some(({ component }) => component.kind === 'signingPlace'),
    mayGo: (key) => placesFor(report, blocks, key),
    notBeside: (key, to) => {
      const why = besideWhy(report, blocks, key, to)
      return why === null ? null : whyNot(why, key, to)
    },
    lands: (key, to, side, printed) => {
      const lands = besideLands(report, blocks, key, to, side, printed)
      return typeof lands !== 'string' ? lands : lands === 'none' ? null : whyNot(lands, key, to)
    },
    beside: (key, to, side, printed) => void editor.dispatch({ type: 'putBeside', key, beside: to, side, ...(printed === undefined ? {} : { printed }) }),
    rowOf: (key) => {
      const block = blockOf(blocks, key)
      if (block === undefined || block.parts.length < 2 || componentAt(report, block.key)?.component.kind !== 'columns') return null
      return new Intl.ListFormat(locale, { type: 'conjunction' }).format(block.parts.flatMap((each) => (each.key === key ? [] : [each.name])))
    },
    align: (key, align) => void editor.dispatch({ type: 'alignOnPage', key, align }),
    font: asked === null || written === null ? null : { id: asked, now: written },
    setFont: (id, change) => void editor.dispatch({ type: 'setFont', id, change }),
    insert: (kind, place) => {
      const chart = kind === 'chart' && rows !== undefined ? chartFits(report, [rows])[0] : undefined
      const outcome = editor.dispatch({ type: 'insertOnPage', kind, place, ...(chart === undefined ? {} : { chart }) })
      return outcome.ok ? { id: selected() } : { why: outcome.message }
    },
    put: async (file, place) => {
      const outcome = await editor.addImage(file, { place })
      return outcome.ok ? null : { why: outcome.message }
    },
    move: (key, place) => void editor.dispatch({ type: 'moveOnPage', key, place }),
    space: (key, millimetres) => {
      const outcome = editor.dispatch({ type: 'setWhite', key, millimetres })
      return outcome.ok ? null : outcome.message
    },
    remove: (key) => void editor.dispatch({ type: 'removeFromPage', key }),
  }
}
