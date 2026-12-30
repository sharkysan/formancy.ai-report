/**
 * What a whole page is written in (0148): one family and one size for all
 * its text, as somebody asks for it who adapts a page and knows neither a
 * font token nor a style. Each is one undo step.
 *
 * The family is the report's `sans`, which text prints in that names no
 * font, mapped to the faces the host hands over (0043), or to none, which
 * is the renderer's own. The size is the page's per cent (0147). With
 * either go the widths of the columns that need it: a word a column does
 * not hold is refused at print, and nobody who presses "Larger" knows of a
 * column's width. How wide the words are only the renderer knows, which a
 * host asks of the report written so (`writtenSo`) before it asks for it.
 */
import { addAsset, mapFont, nextAssetId, removeAsset, setPage, updateColumn } from '@formancy/report-core'
import type { Command } from '@formancy/report-core'
import { FONT_FACE_KEYS, isFontMediaType, walkComponents } from '@formancy/report-spec'
import type { FontFaceKey, ReportDefinition, TableComponent } from '@formancy/report-spec'
import type { EditorOutcome } from './model-actions.js'
import { roomAt } from './page-rows.js'
import { inTurn, START } from './page-whites.js'
import type { PartLent } from './part-actions.js'

/** One family a host offers for a page: each of its faces by the digest of a TrueType font it approved. */
export type PageFaces = { readonly [K in FontFaceKey]: string }

/** The points each column needs at the least for its words, by table and column, as the renderer says it of the report changed so (`columnNeeds`). */
export type ColumnNeeds = ReadonlyMap<string, ReadonlyMap<string, number>>

/** The digests of the faces the page prints in; null where they are the renderer's own. */
export function pageFaces(report: ReportDefinition): PageFaces | null {
  const sans = report.fonts?.sans
  if (sans === undefined) return null
  const digest = (id: string): string => report.assets.find((asset) => asset.id === id)?.digest ?? ''
  const normal = digest(sans.normal)
  const of = (id: string | undefined): string => (id === undefined ? normal : digest(id))
  return { normal, bold: of(sans.bold), italic: of(sans.italic), boldItalic: of(sans.boldItalic) }
}

/** The asset ids `report`'s font map names, whichever token. */
const mapped = ({ fonts }: ReportDefinition): ReadonlySet<string> =>
  new Set(Object.values(fonts ?? {}).flatMap((faces) => FONT_FACE_KEYS.flatMap((key) => faces[key] ?? [])))

/** The command that has the page print in `faces`, each declared where it is not yet, or in the renderer's own; a font nothing prints in any more goes with it. */
export function facesSet(faces: PageFaces | null, named: string): Command<object> {
  return (start) => {
    const before = mapped(start)
    const steps: Command<object>[] = []
    if (faces === null) {
      if (start.fonts?.sans === undefined) return START(start)
      steps.push((report) => mapFont(report, 'sans', null))
    } else {
      for (const digest of new Set(FONT_FACE_KEYS.map((key) => faces[key])))
        steps.push((report) =>
          fontOfDigest(report, digest) === undefined ? addAsset(report, nextAssetId(report, named), { mediaType: 'font/ttf', digest }) : START(report),
        )
      steps.push((report) => {
        const id = (key: FontFaceKey): string => fontOfDigest(report, faces[key]) ?? ''
        return mapFont(report, 'sans', { normal: id('normal'), bold: id('bold'), italic: id('italic'), boldItalic: id('boldItalic') })
      })
    }
    steps.push((report) => {
      const after = mapped(report)
      return inTurn(
        [...before]
          .filter((id) => !after.has(id))
          .map(
            (id): Command<object> =>
              (now) =>
                removeAsset(now, id),
          ),
      )(report)
    })
    return inTurn(steps)(start)
  }
}

const fontOfDigest = (report: ReportDefinition, digest: string): string | undefined =>
  report.assets.find((asset) => asset.digest === digest && isFontMediaType(asset.mediaType))?.id

/**
 * The widths of `table`'s columns once each holds what it `needs` in `room`
 * points: as they are where they do, wider by what they lack, and where
 * that leaves the columns that share the rest too little, narrower by what
 * they have to spare. Null where they do not fit so either.
 */
function fitted({ columns }: TableComponent, needs: ReadonlyMap<string, number>, room: number): readonly (number | 'fill')[] | null {
  const least = columns.map(({ id }) => needs.get(id) ?? 0)
  const wide = columns.map(({ width }, index) => (width === 'fill' ? width : Math.max(width, least[index] ?? 0)))
  const shares = least.filter((_, index) => wide[index] === 'fill')
  const fixed = wide.reduce<number>((sum, width) => sum + (width === 'fill' ? 0 : width), 0)
  const over = fixed + shares.length * Math.max(0, ...shares) - room
  if (over <= 0) return wide
  const spare = fixed - least.reduce((sum, need, index) => sum + (wide[index] === 'fill' ? 0 : need), 0)
  if (over > spare) return null
  // A hundredth less than its share, so that no rounding takes the last word its room.
  return wide.map((width, index) => {
    const need = least[index] ?? 0
    return width === 'fill' ? width : Math.max(need, Math.floor((width - ((width - need) * over) / spare) * 100 - 1) / 100)
  })
}

/** The command that has each column of a table hold its words, as wide as `needs` says they are; refused where a table has no room for them. */
const held =
  (needs: ColumnNeeds): Command<object> =>
  (start) =>
    inTurn(
      walkComponents(start).flatMap(({ component: table }): Command<object>[] => {
        const own = needs.get(table.id)
        if (table.kind !== 'table' || own === undefined) return []
        const widths = fitted(table, own, roomAt(start, table.id))
        if (widths === null) return [() => ({ ok: false, code: 'invalid-document', message: `the columns of ${table.id} have no room for their words` })]
        return table.columns.flatMap(({ id, width }, index): Command<object>[] => {
          const wide = widths[index]
          return wide === undefined || wide === width ? [] : [(report) => updateColumn(report, table.id, id, { width: wide })]
        })
      }),
    )(start)

/** The command that prints all text at `percent` of its size. */
export const percentSet =
  (percent: number): Command<object> =>
  (report) =>
    setPage(report, { textPercent: percent === 100 ? null : percent })

/** What is asked of a whole page: another family, or another size. */
export type PageLetters = { readonly faces: PageFaces | null } | { readonly percent: number }

const lettersSet = (asked: PageLetters): Command<object> => ('faces' in asked ? facesSet(asked.faces, 'font') : percentSet(asked.percent))

/** `report` written so, its columns as they are: what a host has the renderer say the needs of, before it asks for the change. Null where it cannot be. */
export function writtenSo(report: ReportDefinition, asked: PageLetters): ReportDefinition | null {
  const outcome = lettersSet(asked)(report)
  return outcome.ok ? outcome.report : null
}

/** Every table's columns' widths, by the table's id and the column's. */
type Widths = readonly (readonly [table: string, column: string, width: number | 'fill'])[]
const widthsOf = (report: ReportDefinition): Widths =>
  walkComponents(report).flatMap(({ component }) =>
    component.kind === 'table' ? component.columns.map(({ id, width }) => [component.id, id, width] as const) : [],
  )
const asWas =
  (widths: Widths): Command<object> =>
  (start) =>
    inTurn(
      widths.map(
        ([table, column, width]) =>
          (report) =>
            updateColumn(report, table, column, { width }),
      ),
    )(start)

export type LettersAction = { readonly asked: PageLetters; readonly name: string; readonly needs?: ColumnNeeds }

/**
 * Writes the whole page as it is asked to be, one undo step, each table's
 * columns holding what they `need` then. Fitted anew each time from the
 * widths the report had before any of it: by the third change of mind the
 * columns were those of what had been tried in between, and "Modern" and
 * "Normal" no longer the page it had begun with.
 */
export function pageLetters(lent: PartLent): (action: LettersAction) => EditorOutcome {
  /** What the widths were before they were fitted, by what they were fitted to: an undone step finds its own again. */
  const before = new Map<string, Widths>()
  const key = (widths: Widths): string => JSON.stringify(widths)
  return ({ asked, name, needs = new Map() }) => {
    const { report } = lent.current()
    const now = widthsOf(report)
    const own = before.get(key(now)) ?? now
    const command = inTurn([lettersSet(asked), asWas(own), held(needs)])
    const then = () => lent.local().selection
    const was = report.page.textPercent ?? 100
    const outcome =
      'faces' in asked
        ? lent.applyEdit({ command, step: { do: 'said', id: 'history.pageFace' }, announce: 'status.pageFace', then }, () => name, 'status.pageFaceRefused')
        : lent.applyEdit(
            {
              command,
              step: { do: 'said', id: 'history.pageText' },
              announce: asked.percent === 100 ? 'status.pageNormal' : asked.percent > was ? 'status.pageLarger' : 'status.pageSmaller',
              then,
            },
            () => name,
            'status.pageTextRefused',
          )
    if (outcome.ok) before.set(key(widthsOf(lent.current().report)), own)
    return outcome
  }
}
