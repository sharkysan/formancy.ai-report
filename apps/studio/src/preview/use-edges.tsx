/**
 * The edge between two parts beside each other, drawn on the page (0138):
 * dashed under the pointer and in the row of the part that is open, taken
 * by the mouse, with both widths over the row while it goes. The words are
 * broken anew where they print: until then a picture of them goes along.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactElement, RefObject } from 'react'
import { editorText } from '@formancy/report-builder-core'
import type { RowEdge } from '@formancy/report-builder-core'
import { mmToPt, ptToMm } from '@formancy/report-spec'
import { follow } from './follow.js'
import type { Point } from './follow.js'
import type { Loaded } from './paper-page.js'
import { saidOn, widestIn } from './measured.js'
import type { Rect } from './page-places.js'
import { flanksOf } from './sides.js'
import type { Arranging, Movable } from '../questions/arranging.js'
import { measured } from '../questions/measure.js'
import { useStudioText } from '../text/text.js'

/** How far the pointer goes before it draws, and how wide the edge is under it, in CSS pixels. */
const TAKEN = 5
const WIDE = 12
/** How far the edge stands from the letters beside it where nothing is free between the two, in points. */
const CLEAR = 4

/** An edge and how wide the left of the two is to be, in millimetres. */
interface Drawn {
  readonly key: string
  readonly millimetres: number
}

export interface Edges {
  readonly over: (page: number) => ReactElement | null
  /** Where the edges stand on `page`, in points: the bar at a part lay over the one it is pulled by. */
  readonly boxes: (page: number) => readonly Rect[]
  /** The pointer went down on the edge `key`. */
  readonly take: (key: string, start: Point) => void
  readonly active: boolean
}

const keyOf = ({ row, after }: RowEdge): string => `${row} ${String(after)}`

/**
 * How far what drew in `ink` goes along with an edge pulled to `left`, in points, by where it stands in its column: at the
 * right it stays by that column's end. The two columns begin at `from`; null for what is in neither.
 */
export function slid(
  ink: Rect,
  from: number,
  edge: Pick<RowEdge, 'left' | 'right' | 'gap'>,
  left: number,
  aligned: Movable['aligned'] | undefined,
): number | null {
  const [x, by] = [ink.left + ink.width / 2 - from, left - edge.left]
  if (x < 0 || x > edge.left + edge.gap + edge.right) return null
  const share = aligned === 'right' ? 1 : aligned === 'center' ? 0.5 : 0
  return by * (x < edge.left + edge.gap / 2 ? share : 1 - share)
}

/** What is printed at `at`, a picture of it, `x` points from the left of what it is drawn in: its words are broken anew once they are printed. */
function Print({
  of,
  page,
  at,
  x,
  scale,
  paper,
}: {
  of: Loaded
  page: number
  at: Rect
  x: number
  scale: number
  paper: RefObject<HTMLElement | null>
}): ReactElement {
  const picture = useRef<HTMLCanvasElement>(null)
  const { left, top, width, height } = at
  useLayoutEffect(() => {
    const drawn = paper.current?.querySelector<HTMLCanvasElement>(`[data-page="${String(page)}"] > canvas`)
    const own = picture.current
    if (drawn == null || own === null || drawn.clientHeight === 0) return
    const context = own.getContext('2d')
    if (context === null) return
    const fine = (drawn.height / drawn.clientHeight) * scale
    own.width = Math.max(1, Math.round(width * fine))
    own.height = Math.max(1, Math.round(height * fine))
    context.drawImage(drawn, Math.round(left * fine), Math.round(top * fine), own.width, own.height, 0, 0, own.width, own.height)
  }, [of, page, left, top, width, height, scale, paper])
  return <canvas ref={picture} style={{ left: `${String(x * scale)}px`, width: `${String(width * scale)}px`, height: `${String(height * scale)}px` }} />
}

export function useEdges({
  loaded,
  scale,
  arranging,
  now,
  still,
  paper,
  spent,
}: {
  /** The print that is on the page, and what it prints; undefined where it is not worked on. */
  readonly loaded: Loaded | null
  readonly scale: number
  readonly arranging: Arranging | undefined
  /** What the report is by now, a print ahead of it. */
  readonly now: Arranging | undefined
  readonly still: boolean
  readonly paper: RefObject<HTMLElement | null>
  readonly spent: () => void
}): Edges {
  const { locale } = useStudioText()
  const [under, setUnder] = useState<string | null>(null)
  const [pull, setPull] = useState<Drawn | null>(null)
  const [last, setLast] = useState<Drawn | null>(null)
  const held = useRef<Drawn | null>(null)
  const stop = useRef<(() => void) | null>(null)
  useEffect(() => () => stop.current?.(), [])
  const waits = last !== null && now !== undefined && now.report !== arranging?.report ? last : null
  const moves = pull ?? waits
  const flanks = arranging === undefined || loaded === null ? [] : flanksOf(arranging.blocks, loaded.boxes)

  function show(next: Drawn | null): void {
    held.current = next
    setPull(next)
  }

  function take(key: string, start: Point): void {
    const edge = now?.edges.find((each) => keyOf(each) === key)
    if (!still || now === undefined || edge === undefined) return
    // No word of either is broken by the hand: a narrower column is typed.
    const ends = now.sheet.margins.left + edge.at
    const said = saidOn(paper.current, scale)
    const widestFrom = (from: number, width: number): number =>
      Math.max(
        0,
        ...flanks
          .filter(({ block, ink }) => block === edge.row && ink.left >= from - 1 && ink.left < from + width)
          .map(({ page, ink }) => widestIn(said, page, ink)),
      )
    const [ofLeft, ofRight] = [widestFrom(ends - edge.left, edge.left), widestFrom(ends + edge.gap, edge.right)]
    const both = edge.left + edge.right
    const least = Math.ceil(ptToMm(Math.min(edge.left, Math.max(edge.least, ofLeft))) - 0.05)
    const most = Math.floor(ptToMm(Math.max(edge.left, Math.min(edge.most, both - ofRight))) + 0.05)
    stop.current = follow(paper.current, start, {
      taken: TAKEN,
      way: 'across',
      moved: (at) => show({ key, millimetres: Math.min(most, Math.max(least, Math.round(ptToMm(edge.left + (at.x - start.x) / scale)))) }),
      ended: (drop) => {
        const drawn = held.current
        show(null)
        if (!drop || drawn === null || drawn.millimetres === Math.round(ptToMm(edge.left))) return
        if (now.edge(edge, drawn.millimetres) === null) setLast(drawn)
      },
      spent,
    })
  }

  function over(page: number): ReactElement | null {
    if (arranging === undefined || (!still && moves === null)) return null
    const { sheet, open, edges } = arranging
    const unit = editorText(locale)('unit.mm')
    return (
      <>
        {edges.map((edge) => {
          const key = keyOf(edge)
          const own = flanks.filter(({ block }) => block === edge.row)
          if (own.length === 0 || own.some((flank) => flank.page !== page)) return null
          const [top, foot] = [Math.min(...own.map(({ ink }) => ink.top)), Math.max(...own.map(({ ink }) => ink.top + ink.height))]
          const drawn = moves?.key === key ? moves : null
          const left = drawn === null ? edge.left : mmToPt(drawn.millimetres)
          const from = sheet.margins.left + edge.at - edge.left
          const lit = drawn !== null || (moves === null && (under === key || open?.block.key === edge.row))
          const widths = [
            { at: from, width: left },
            { at: from + left + edge.gap, width: edge.left + edge.right - left },
          ]
          // In the middle of what is free between the two, or where nothing is, clear of the first letters of the right one.
          const middle = edge.gap > 0 ? edge.gap / 2 : -CLEAR
          return (
            <div key={key}>
              <div
                className="paper-edge"
                data-edge={key}
                data-lit={lit ? 'true' : undefined}
                style={{
                  left: `${String((from + left + middle) * scale - WIDE / 2)}px`,
                  top: `${String(top * scale)}px`,
                  width: `${String(WIDE)}px`,
                  height: `${String((foot - top) * scale)}px`,
                }}
                onPointerEnter={(event) => (event.pointerType === 'mouse' ? setUnder(key) : undefined)}
                onPointerLeave={() => setUnder((was) => (was === key ? null : was))}
              />
              {drawn === null || loaded === null ? null : (
                <div
                  className="paper-slid"
                  aria-hidden="true"
                  style={{
                    left: `${String(from * scale)}px`,
                    top: `${String((top - CLEAR) * scale)}px`,
                    width: `${String((edge.left + edge.gap + edge.right) * scale)}px`,
                    height: `${String((foot - top + 2 * CLEAR) * scale)}px`,
                  }}
                >
                  {own.map(({ key: part, ink }) => {
                    const column = slid(ink, from, edge, left, arranging.movable(part)?.aligned)
                    const at = { left: ink.left - 1, top: top - CLEAR, width: ink.width + 2, height: foot - top + 2 * CLEAR }
                    return column === null ? null : <Print key={part} of={loaded} page={page} at={at} x={at.left + column - from} scale={scale} paper={paper} />
                  })}
                </div>
              )}
              {drawn === null
                ? null
                : widths.map(({ at, width }, index) => (
                    <span
                      key={index}
                      aria-hidden="true"
                      className="paper-span"
                      style={{ left: `${String(at * scale)}px`, width: `${String(width * scale)}px`, top: `${String(top * scale - 22)}px` }}
                    >
                      <b>{`${measured(ptToMm(width), locale)} ${unit}`}</b>
                    </span>
                  ))}
            </div>
          )
        })}
      </>
    )
  }

  const boxes = (page: number): readonly Rect[] =>
    (arranging?.edges ?? []).flatMap((edge) => {
      const own = flanks.filter((flank) => flank.block === edge.row && flank.page === page)
      if (own.length === 0 || arranging === undefined) return []
      const [top, foot] = [Math.min(...own.map(({ ink }) => ink.top)), Math.max(...own.map(({ ink }) => ink.top + ink.height))]
      return [{ left: arranging.sheet.margins.left + edge.at + edge.gap / 2 - CLEAR, top, width: 2 * CLEAR, height: foot - top }]
    })

  return { over, boxes, take, active: moves !== null }
}
