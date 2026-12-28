/**
 * The page rearranged by whoever adapts it (0136): what stands on it, the
 * places between, what may be put there and what a part may do, from
 * report-builder-core, as the page and the list beside it both offer them.
 */
import { blockOf, PAGE_KINDS, pageBlocks, pageMoves, pageParts, pagePlaces, pageWhites, placesFor } from '@formancy/report-builder-core'
import type { EditorLocale, EditorState, PageBlock, PageKind, PagePart, PagePlace, PageWhite, ReportEditor } from '@formancy/report-builder-core'
import type { ReportDefinition } from '@formancy/report-spec'
import { componentAt, walkComponents } from '@formancy/report-spec'
import type { Sheet, Whites } from '../preview/page-places.js'

/** One thing somebody may put on the page. */
export interface Offered {
  readonly kind: PageKind
  readonly icon: string
  /** Why it cannot be put there now; undefined where it can. */
  readonly unavailable: string | undefined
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
  /** The white over it and under it, as the page has it; for white somebody named, the one it is in, alone. */
  readonly over: PageWhite | null
  readonly under: PageWhite | null
  readonly own: PageWhite | null
  /** The places one up and one down; null at an end, and where the report takes it on neither. */
  readonly up: number | null
  readonly down: number | null
}

export interface Arranging {
  /** The report these are the parts of. */
  readonly report: ReportDefinition
  readonly blocks: readonly PageBlock[]
  readonly places: readonly PagePlace[]
  readonly sheet: Sheet
  /** The white between what stands on it, from its top (0137). */
  readonly spaces: readonly PageWhite[]
  /** How tall each block is that is white somebody named. */
  readonly whites: Whites
  readonly offers: readonly Offered[]
  /** The file chooser's `accept` for a picture. */
  readonly accept: string
  /** The part that is open, where it is one that moves. */
  readonly open: Movable | null
  /** The part a component is in, where it is one that moves. */
  readonly movable: (component: string) => Movable | null
  /** Whether anything is open, and closing it. */
  readonly chosen: boolean
  readonly close: () => void
  /** Whether a place to sign stands on the page, with which no Word file is written. */
  readonly signs: boolean
  readonly mayGo: (block: string) => readonly number[]
  /** Puts something new at a place; the id of it, or why not. */
  readonly insert: (kind: PageKind, place: number) => { readonly id: string } | { readonly why: string }
  readonly put: (file: File, place: number) => Promise<{ readonly why: string } | null>
  readonly move: (key: string, place: number) => void
  /** Makes the white `key` so many millimetres; why not, or null. */
  readonly space: (key: string, millimetres: number) => string | null
  readonly remove: (key: string) => void
}

/** `part` as something that moves; null for what stands where it stands. */
export function movableOf(part: PagePart, { blocks, spaces, report }: Pick<Arranging, 'blocks' | 'spaces' | 'report'>, locale: EditorLocale): Movable | null {
  const block = part.part === undefined ? blockOf(blocks, part.key) : undefined
  if (block === undefined) return null
  const moves = pageMoves(report, blocks, block.key)
  const own = spaces.find(({ made }) => made.includes(block.key)) ?? null
  const under = spaces[spaces.findIndex(({ key }) => key === block.ids.at(-1)) + 1]
  return {
    key: part.key,
    name: part.name,
    block,
    holds: part.holds.map(({ id }) => id),
    whole: new Intl.ListFormat(locale, { type: 'conjunction' }).format(block.names),
    own,
    over: spaces.find(({ key }) => key === block.key) ?? null,
    under: own !== null || under === undefined || under.begins ? null : under,
    up: moves?.up ?? null,
    down: moves?.down ?? null,
  }
}

export function arrangingOf(editor: ReportEditor, state: EditorState, report: ReportDefinition, locale: EditorLocale): Arranging {
  const blocks = pageBlocks(state)
  const { page } = pageParts(state)
  const spaces = pageWhites(report, state, blocks, locale)
  const on = { blocks, spaces, report }
  const open = page.find(({ selected }) => selected)
  const { store, accept, unavailable: busy } = state.images
  const selected = (): string => {
    const { selection } = editor.state()
    return selection !== null && 'id' in selection ? selection.id : ''
  }
  return {
    ...on,
    places: pagePlaces(blocks, locale),
    sheet: state.document.page,
    whites: new Map(
      blocks.flatMap(({ key }) => {
        const component = componentAt(report, key)?.component
        return component?.kind === 'spacer' ? [[key, component.height] as const] : []
      }),
    ),
    offers: PAGE_KINDS.flatMap((kind): Offered[] => {
      const entry = state.palette.find((each) => each.kind === kind)
      // A picture is a file of the person's own: where the host keeps none, there is none to put.
      if (entry === undefined || (kind === 'image' && !store)) return []
      return [{ kind, icon: entry.icon, unavailable: kind === 'image' ? busy : entry.component === null ? entry.unavailable : undefined }]
    }),
    accept,
    open: open === undefined ? null : movableOf(open, on, locale),
    movable: (component) => {
      const part = page.find(({ holds, made }) => holds.some(({ id }) => id === component) || made.includes(component))
      return part === undefined ? null : movableOf(part, on, locale)
    },
    chosen: state.selection !== null,
    close: () => void editor.dispatch({ type: 'select', id: null }),
    signs: walkComponents(report).some(({ component }) => component.kind === 'signingPlace'),
    mayGo: (block) => placesFor(report, blocks, block),
    insert: (kind, place) => {
      const outcome = editor.dispatch({ type: 'insertOnPage', kind, place })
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
