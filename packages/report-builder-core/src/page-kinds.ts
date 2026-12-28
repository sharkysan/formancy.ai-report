/**
 * What somebody puts on a page (0136, 0139): the kinds an office asks for,
 * what each begins as there, and where it may stand, or why it may not, in
 * a sentence. Where the template is built each kind begins as the palette
 * has it; on a page it begins as what the page has already -- a further
 * table as the one that stands there, a chart as what the report totals.
 */
import { MAX_TABLES, walkComponents } from '@formancy/report-spec'
import type { Component, ReportDefinition, TableComponent } from '@formancy/report-spec'
import { tellingChart } from './chart-question.js'
import type { ChartSplit } from './chart-question.js'
import { kindLabel } from './labels.js'
import type { EditorOutcome } from './model-actions.js'
import type { PaletteEntry } from './model.js'
import { blocksNow, breakWhy, putOnPage, takes } from './page-blocks.js'
import type { PageBlock } from './page-blocks.js'
import type { PartLent } from './part-actions.js'
import type { EditorLocale, EditorText } from './text.js'
import { editorWords } from './words.js'
import type { EditorWords } from './words.js'

/** The kinds somebody puts on a page beside its parts, in the order they are offered: every other is where the template is built. White is none of them: there is some at every place, and it is set (0137). */
export const PAGE_KINDS = ['text', 'image', 'line', 'signingPlace', 'qrCode', 'chart', 'table', 'pageBreak'] as const
export type PageKind = (typeof PAGE_KINDS)[number]

/** The kinds that stand where a page flows alone, and not in a letter's head. */
const FLOWING: ReadonlySet<PageKind> = new Set(['chart', 'table', 'pageBreak'])

/** A kind as it is offered at a place, and why it may not stand there; null where it may. */
export interface PageOffer {
  readonly kind: PageKind
  readonly icon: string
  readonly why: string | null
}

const tablesOf = (report: ReportDefinition): readonly TableComponent[] =>
  walkComponents(report).flatMap(({ component }) => (component.kind === 'table' ? [component] : []))

/** The table over the place `index`, the nearest, or else the first under it: what a further one there is made of. */
function tableAt(report: ReportDefinition, blocks: readonly PageBlock[], index: number): TableComponent | undefined {
  const on = (list: readonly PageBlock[]): readonly TableComponent[] => {
    const ids = new Set(list.flatMap(({ draws }) => draws))
    return tablesOf(report).filter(({ id }) => ids.has(id))
  }
  return on(blocks.slice(0, index)).at(-1) ?? on(blocks.slice(index))[0]
}

/** What `kind` begins as at the place `index` of the page, where the palette begins it as `entry`. */
function begun(report: ReportDefinition, blocks: readonly PageBlock[], index: number, kind: PageKind, entry: Component, split?: ChartSplit): Component {
  if (kind === 'chart' && entry.kind === 'chart') return tellingChart(report, entry, split)
  const like = kind === 'table' ? tableAt(report, blocks, index) : undefined
  if (like === undefined) return entry
  // The rows it prints, as it prints them, and nothing of what it totals or groups: that is said once.
  const { dataset, columns, emptyText, repeatHeader, sort, rowsWhen } = like
  return {
    id: entry.id,
    kind: 'table',
    dataset,
    columns,
    emptyText,
    repeatHeader,
    ...(sort === undefined ? {} : { sort }),
    ...(rowsWhen === undefined ? {} : { rowsWhen }),
  }
}

/**
 * `component`, new on the page of `report`, called as it was chosen by: a
 * line is in no list without a name, and a picture's file or a signer's
 * role says nothing to whoever put it there. The second of its name has a
 * number behind it.
 */
export function named(report: ReportDefinition, component: Component, t: EditorText): Component {
  if (component.kind === 'text') return component
  const name = component.kind === 'signingPlace' ? t('place.forSignature') : component.kind === 'pageBreak' ? t('place.newPage') : kindLabel(component.kind, t)
  const taken = new Set(walkComponents(report).map((each) => each.component.name))
  let number = 1
  while (taken.has(number === 1 ? name : `${name} ${String(number)}`)) number += 1
  return { ...component, name: number === 1 ? name : `${name} ${String(number)}` }
}

/** Why `component` does not stand at the place `index`, in a sentence; null where it does. */
function whyNot(report: ReportDefinition, blocks: readonly PageBlock[], index: number, component: Component, { t, list }: EditorWords): string | null {
  const goes = (at: number): boolean => {
    const command = putOnPage(report, blocks, at, component)
    return command !== undefined && takes(report, command)
  }
  if (component.kind === 'pageBreak') {
    const why = breakWhy(report, blocks, index)
    if (why !== null) return t(why)
  }
  if (goes(index)) return null
  if (component.kind === 'table' && report.eInvoice !== undefined) return t('place.oneTable')
  if (component.kind === 'table' && tablesOf(report).length >= MAX_TABLES) return t('place.tables', { count: MAX_TABLES })
  const first = blocks.findIndex((_, at) => at >= index && goes(at + 1))
  return first === -1 ? t('status.notMoved') : t('place.notYet', { name: list.format(blocks[first]?.names ?? []) })
}

/** What may be put at the place `index`, in the order it is offered; none for a kind `palette` lacks. */
export function pageOffers(
  report: ReportDefinition,
  blocks: readonly PageBlock[],
  palette: readonly PaletteEntry[],
  index: number,
  locale: EditorLocale,
): readonly PageOffer[] {
  const words = editorWords(locale)
  return PAGE_KINDS.flatMap((kind): PageOffer[] => {
    const entry = palette.find((each) => each.kind === kind)
    if (entry === undefined) return []
    const why =
      entry.component === null
        ? kind === 'chart' || kind === 'table'
          ? words.t('place.noRows')
          : (entry.unavailable ?? null)
        : FLOWING.has(kind)
          ? whyNot(report, blocks, index, begun(report, blocks, index, kind, entry.component), words)
          : null
    return [{ kind, icon: entry.icon, why }]
  })
}

/** Puts something new of `kind` on the page at the place `index`, a chart split as `chart` says, and selects it. */
export function insertOnPage(
  lent: PartLent,
  words: EditorWords,
  { kind, place, chart }: { readonly kind: PageKind; readonly place: number; readonly chart?: ChartSplit },
): EditorOutcome {
  const { t } = words
  const { report, palette, labels } = lent.current()
  const entry = palette.find((candidate) => candidate.kind === kind)
  if (!PAGE_KINDS.includes(kind) || entry?.component == null) {
    return lent.refuse('unavailable', entry?.unavailable ?? t('status.notFound', { name: String(kind) }))
  }
  const blocks = blocksNow(lent.current(), t)
  const component = named(report, begun(report, blocks, place, kind, entry.component, chart), t)
  const command = putOnPage(report, blocks, place, component)
  if (command === undefined) return lent.refuse('no-target', t('status.notMoved'))
  const why = FLOWING.has(kind) ? whyNot(report, blocks, place, component, words) : null
  if (why !== null) return lent.refuse('unavailable', why)
  return lent.applyEdit(
    {
      command,
      step: kind === 'pageBreak' ? { do: 'said', id: 'history.newPage' } : { do: 'insert', kind },
      announce: 'status.inserted',
      then: () => ({ id: component.id }),
    },
    () => component.name ?? lent.current().labels.get(component.id) ?? labels.get(component.id) ?? kindLabel(kind, t),
  )
}
