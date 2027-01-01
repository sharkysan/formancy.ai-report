/**
 * The head and the foot of every page, filled and moved by somebody who
 * adapts a template (0153): what may stand there, page 1's own top, and a
 * part that prints once taken onto every page.
 *
 * A table, a chart, a signing place and a new page stay where content
 * flows. A page number stands in the page header and the page footer
 * alone. Down at the last of the head, and up at the first of the foot,
 * stay in that region: the page is not changed.
 */
import { insertComponent, moveComponent, nextComponentId, putFirstPageHeader, removeComponent, removeFirstPageHeader } from '@formancy/report-core'
import type { Command, CommandOutcome } from '@formancy/report-core'
import { componentAt, walkComponents } from '@formancy/report-spec'
import type { Component, ComponentKind, Inline, RegionName, ReportDefinition } from '@formancy/report-spec'
import { kindLabel } from './labels.js'
import type { EditorOutcome } from './model-actions.js'
import type { EditorState, PaletteEntry } from './model.js'
import { buildOutline } from './outline.js'
import { takes } from './page-blocks.js'
import { named } from './page-kinds.js'
import type { PartLent } from './part-actions.js'
import { ONCE, partsOf } from './questions.js'
import type { PagePart } from './questions.js'
import type { Derived } from './state.js'
import type { EditorLocale, EditorText } from './text.js'
import { editorWords } from './words.js'
import type { EditorWords } from './words.js'

/** Where something may stand on every page, or on page 1 alone. */
export const RUNNING_REGIONS = ['pageHeader', 'firstPageHeader', 'pageFooter'] as const
export type RunningRegion = (typeof RUNNING_REGIONS)[number]

/** What somebody puts on every page, in the order it is offered. */
export const RUNNING_KINDS = ['text', 'image', 'line', 'pageNumber'] as const
export type RunningKind = (typeof RUNNING_KINDS)[number]

/** What prints once, and is offered grey where every page is filled. */
export const ONCE_KINDS = ['table', 'chart', 'signingPlace', 'pageBreak'] as const
type OnceKind = (typeof ONCE_KINDS)[number]

/** A kind as it is offered at the head or the foot, and why it may not stand there. */
export interface RunningOffer {
  readonly kind: RunningKind | OnceKind
  readonly icon: string
  readonly why: string | null
}

/** What page 1 prints at its top: the page header, a header of its own, or none. */
export type FirstPageTop = 'same' | 'own' | 'none'

const FLOWING: ReadonlySet<string> = new Set<ComponentKind>(['table', 'chart', 'pageBreak', 'keepTogether', 'signingPlace'])

const START = (report: ReportDefinition): CommandOutcome => ({ ok: true, report })

const inTurn =
  (steps: readonly Command<object>[]): Command<object> =>
  (start) =>
    steps.reduce<CommandOutcome<object>>((outcome, step) => (outcome.ok ? step(outcome.report) : outcome), START(start))

function outlineOf({ report, labels, titles, problems, severities, overflowing }: Derived, t: EditorText) {
  return buildOutline(report, { labels, titles, selection: null, problems, severities, overflowing }, t)
}

/** The parts of `region` in `state`. */
export function runningParts({ outline }: Pick<EditorState, 'outline'>, region: RunningRegion): readonly PagePart[] {
  return partsOf(outline.find((each) => each.region === region)?.nodes ?? [])
}

/** What page 1 prints at its top. */
export function firstPageTop(report: ReportDefinition): FirstPageTop {
  const own = report.regions.firstPageHeader
  if (own === undefined) return 'same'
  return own.length === 0 ? 'none' : 'own'
}

function holdsCounter(component: Component): boolean {
  const runs = (content: readonly Inline[]): boolean => content.some(({ kind }) => kind === 'pageNumber' || kind === 'pageCount')
  if (component.kind === 'text' && runs(component.content)) return true
  if (component.kind === 'columns') return component.columns.some(({ components }) => components.some(holdsCounter))
  if (component.kind === 'section' || component.kind === 'keepTogether') return component.components.some(holdsCounter)
  return false
}

function printsOnce(component: Component): boolean {
  if (FLOWING.has(component.kind)) return true
  if (component.kind === 'columns') return component.columns.some(({ components }) => components.some(printsOnce))
  if (component.kind === 'section' || component.kind === 'keepTogether') return component.components.some(printsOnce)
  return false
}

function holdsId(component: Component, id: string): boolean {
  if (component.id === id) return true
  if (component.kind === 'columns') return component.columns.some(({ components }) => components.some((child) => holdsId(child, id)))
  if (component.kind === 'section' || component.kind === 'keepTogether') return component.components.some((child) => holdsId(child, id))
  return false
}

const topLevel = (report: ReportDefinition, id: string): { readonly id: string; readonly region: RegionName } | undefined => {
  const found = componentAt(report, id)
  if (found === undefined) return undefined
  const own = (report.regions[found.region] ?? []).find((component) => holdsId(component, id))
  return own === undefined ? undefined : { id: own.id, region: found.region }
}

/** Whether the part `key` of a region that prints once may be taken onto every page. */
export function mayTakeOnEveryPage(report: ReportDefinition, key: string): boolean {
  const top = topLevel(report, key)
  if (top === undefined || !(ONCE as readonly string[]).includes(top.region)) return false
  const component = componentAt(report, top.id)?.component
  return component !== undefined && !printsOnce(component)
}

/** What may be put in `region`, in the order it is offered. */
export function runningOffers(
  _report: ReportDefinition,
  palette: readonly PaletteEntry[],
  region: RunningRegion,
  locale: EditorLocale,
): readonly RunningOffer[] {
  const { t } = editorWords(locale)
  const iconOf = (kind: string): string => palette.find((entry) => entry.kind === kind)?.icon ?? ''
  const image = palette.find((entry) => entry.kind === 'image')
  const offered: RunningOffer[] = RUNNING_KINDS.map((kind) => {
    if (kind === 'pageNumber' && region === 'firstPageHeader') return { kind, icon: iconOf('text'), why: t('place.pageNumberOwn') }
    // A picture is a file of the person's own: the Studio opens the chooser, as it does on the page.
    if (kind === 'image') return { kind, icon: image?.icon ?? '', why: null }
    return { kind, icon: iconOf(kind === 'pageNumber' ? 'text' : kind), why: null }
  })
  return [...offered, ...ONCE_KINDS.map((kind) => ({ kind, icon: iconOf(kind), why: t('place.onceOnly') }))]
}

function numbered(report: ReportDefinition, words: EditorWords): Component {
  const before = words.locale === 'de-CH' ? 'Seite ' : 'Page '
  const mid = words.locale === 'de-CH' ? ' von ' : words.locale === 'fr-CH' ? ' sur ' : ' of '
  return {
    id: nextComponentId(report, 'text'),
    kind: 'text',
    name: words.t('place.pageNumber'),
    content: [{ kind: 'text', text: before }, { kind: 'pageNumber' }, { kind: 'text', text: mid }, { kind: 'pageCount' }],
  }
}

function indexAt(report: ReportDefinition, region: RunningRegion, place: number, parts: readonly PagePart[]): number | undefined {
  const list = report.regions[region] ?? []
  if (!Number.isInteger(place) || place < 0 || place > parts.length) return undefined
  if (parts.length === 0 || place === 0) return 0
  if (place === parts.length) return list.length
  const first = parts[place]?.made[0]
  const at = first === undefined ? -1 : list.findIndex(({ id }) => id === first)
  return at < 0 ? undefined : at
}

function partsNow(lent: PartLent, t: EditorText, region: RunningRegion): readonly PagePart[] {
  return runningParts({ outline: outlineOf(lent.current(), t) }, region)
}

function runningOf(
  lent: PartLent,
  t: EditorText,
  key: string,
): { readonly region: RunningRegion; readonly part: PagePart; readonly parts: readonly PagePart[] } | undefined {
  for (const region of RUNNING_REGIONS) {
    if (region === 'firstPageHeader' && lent.current().report.regions.firstPageHeader === undefined) continue
    const parts = partsNow(lent, t, region)
    const part = parts.find((each) => each.key === key || each.holds.some(({ id }) => id === key) || each.made.includes(key))
    if (part !== undefined) return { region, part, parts }
  }
  return undefined
}

/** Puts `component`, new, in `region` at the place `place` among its parts. */
export function putOnRunning(
  report: ReportDefinition,
  region: RunningRegion,
  place: number,
  component: Component,
  parts: readonly PagePart[],
): Command<object> | undefined {
  const index = indexAt(report, region, place, parts)
  if (index === undefined) return undefined
  return (start) => insertComponent(start, { region, index }, component)
}

function begun(
  report: ReportDefinition,
  kind: Exclude<RunningKind, 'image' | 'pageNumber'>,
  palette: readonly PaletteEntry[],
  words: EditorWords,
): Component | undefined {
  const entry = palette.find((each) => each.kind === kind)
  if (entry?.component == null) return undefined
  return named(report, entry.component, words.t)
}

function copyOf(component: Component, taken: Set<string>, report: ReportDefinition): Component {
  let id = nextComponentId(report, component.kind)
  while (taken.has(id)) id = `${component.kind}-${String(taken.size + 1)}`
  taken.add(id)
  const copy = { ...(JSON.parse(JSON.stringify(component)) as Component), id }
  if (copy.kind === 'columns')
    return {
      ...copy,
      columns: copy.columns.map((column) => ({ ...column, components: column.components.map((child) => copyOf(child, taken, report)) })),
    }
  if (copy.kind === 'section' || copy.kind === 'keepTogether') return { ...copy, components: copy.components.map((child) => copyOf(child, taken, report)) }
  return copy
}

/** The page header, copied with fresh ids, without a page number; one empty text where it holds none that may stand on page 1. */
function copyHeader(report: ReportDefinition): readonly Component[] {
  const taken = new Set(walkComponents(report).map(({ component }) => component.id))
  const kept = report.regions.pageHeader.filter((component) => !holdsCounter(component)).map((component) => copyOf(component, taken, report))
  if (kept.length > 0) return kept
  let id = nextComponentId(report, 'text')
  while (taken.has(id)) id = `${id}-own`
  return [{ id, kind: 'text', content: [{ kind: 'text', text: '' }] }]
}

/** The editor's acts on the head and the foot of every page. */
export function runningActions(lent: PartLent, words: EditorWords) {
  const { t } = words

  function insertOnRunning({ region, kind, place }: { readonly region: RunningRegion; readonly kind: string; readonly place: number }): EditorOutcome {
    if (region === 'firstPageHeader' && lent.current().report.regions.firstPageHeader === undefined)
      return lent.refuse('not-found', t('status.notFound', { name: region }))
    if (!(RUNNING_KINDS as readonly string[]).includes(kind)) return lent.refuse('unavailable', t('place.onceOnly'))
    if (kind === 'pageNumber' && region === 'firstPageHeader') return lent.refuse('unavailable', t('place.pageNumberOwn'))
    if (kind === 'image') return lent.refuse('unavailable', t('palette.addImageFirst', { add: t('images.add') }))
    const { report, palette, labels } = lent.current()
    const component = kind === 'pageNumber' ? numbered(report, words) : begun(report, kind as Exclude<RunningKind, 'image' | 'pageNumber'>, palette, words)
    if (component === undefined) return lent.refuse('unavailable', t('status.notFound', { name: kind }))
    const command = putOnRunning(report, region, place, component, partsNow(lent, t, region))
    if (command === undefined || !takes(report, command)) return lent.refuse('no-target', t('status.notMoved'))
    return lent.applyEdit(
      {
        command,
        step: { do: 'insert', kind: kind === 'pageNumber' ? 'text' : (kind as ComponentKind) },
        announce: 'status.inserted',
        then: () => ({ id: component.id }),
      },
      () => component.name ?? lent.current().labels.get(component.id) ?? labels.get(component.id) ?? kindLabel(component.kind, t),
    )
  }

  function moveOnRunning({ key, place }: { readonly key: string; readonly place: number }): EditorOutcome {
    const found = runningOf(lent, t, key)
    if (found === undefined) return lent.refuse('not-found', t('status.notFound', { name: key }))
    const { region, part, parts } = found
    const at = parts.indexOf(part)
    if (!Number.isInteger(place) || place < 0 || place > parts.length || place === at || place === at + 1) return lent.refuse('no-target', t('status.notMoved'))
    const { report } = lent.current()
    const command = inTurn(
      part.made.map((id, step) => (now) => {
        const left = partsNow(
          {
            ...lent,
            current: () => ({ ...lent.current(), report: now }),
          },
          t,
          region,
        ).filter((each) => each.key !== part.key)
        const index = indexAt(now, region, place > at ? place - 1 : place, left)
        return moveComponent(now, id, { region, index: (index ?? 0) + step })
      }),
    )
    if (!takes(report, command)) return lent.refuse('no-target', t('status.notMoved'))
    return lent.applyEdit(
      {
        command,
        step: { do: 'said', id: 'history.partMoved' },
        announce: 'status.partMoved',
        then: () => ({ id: part.holds[0]?.id ?? part.key }),
      },
      () => part.name,
    )
  }

  function removeFromRunning({ key }: { readonly key: string }): EditorOutcome {
    const found = runningOf(lent, t, key)
    if (found === undefined) return lent.refuse('not-found', t('status.notFound', { name: key }))
    const command = inTurn(found.part.made.map((id) => (now) => removeComponent(now, id)))
    if (!takes(lent.current().report, command)) return lent.refuse('no-target', t('status.notMoved'))
    return lent.applyEdit({ command, step: { do: 'said', id: 'history.partRemoved' }, announce: 'status.partRemoved', then: () => null }, () => found.part.name)
  }

  function takeOnEveryPage({ key }: { readonly key: string }): EditorOutcome {
    const { report } = lent.current()
    const top = topLevel(report, key)
    if (top === undefined || !mayTakeOnEveryPage(report, top.id)) return lent.refuse('unavailable', t('place.onceOnly'))
    const region: RunningRegion = top.region === 'reportHeader' || top.region === 'firstPageHeader' ? 'pageHeader' : 'pageFooter'
    const command: Command<object> = (now) => moveComponent(now, top.id, { region, index: (now.regions[region] ?? []).length })
    if (!takes(report, command)) return lent.refuse('unavailable', t('place.onceOnly'))
    const name = lent.current().labels.get(top.id) ?? top.id
    return lent.applyEdit(
      { command, step: { do: 'said', id: 'history.takeOnEveryPage' }, announce: 'status.takeOnEveryPage', then: () => ({ id: top.id }) },
      () => name,
    )
  }

  function setFirstPageTop({ choice }: { readonly choice: FirstPageTop }): EditorOutcome {
    const { report } = lent.current()
    if (firstPageTop(report) === choice) return { ok: true }
    if (choice === 'same') {
      return lent.applyEdit(
        {
          command: (now) => removeFirstPageHeader(now),
          step: { do: 'said', id: 'history.firstPageTop' },
          announce: 'status.pageHeaderChosen',
          then: () => lent.local().selection,
        },
        () => t('field.firstPageHeader'),
      )
    }
    return lent.applyEdit(
      {
        command: (now) => putFirstPageHeader(now, choice === 'none' ? [] : copyHeader(now)),
        step: { do: 'said', id: 'history.firstPageTop' },
        announce: 'status.ownHeaderChosen',
        then: () => lent.local().selection,
      },
      () => t('field.firstPageHeader'),
    )
  }

  return { insertOnRunning, moveOnRunning, removeFromRunning, takeOnEveryPage, setFirstPageTop }
}

/** Which way the part `key` of every page may be moved by one; null at an end. */
export function runningMoves(
  state: EditorState,
  key: string,
): { readonly region: RunningRegion; readonly up: number | null; readonly down: number | null; readonly at: number } | null {
  for (const region of RUNNING_REGIONS) {
    const parts = runningParts(state, region)
    const at = parts.findIndex((part) => part.key === key || part.holds.some(({ id }) => id === key) || part.made.includes(key))
    if (at < 0) continue
    return { region, up: at === 0 ? null : at - 1, down: at === parts.length - 1 ? null : at + 2, at }
  }
  return null
}

/** The region of every page `id` stands in; undefined where it prints once. */
export function runningRegionOf(report: ReportDefinition, id: string): RunningRegion | undefined {
  const found = componentAt(report, id)
  if (found === undefined) return undefined
  return (RUNNING_REGIONS as readonly string[]).includes(found.region) ? (found.region as RunningRegion) : undefined
}
