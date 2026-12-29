/**
 * The white between two parts drawn on the page (0137): hatched under the
 * pointer and at the part that is open, its lower edge taken by the mouse
 * and its number typed beside it. What stands under it goes along as it is
 * drawn, a picture of what is printed there, until the page is printed
 * anew; the white itself is set once, when it is let go.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactElement, RefObject } from 'react'
import { editorText, whiteRange } from '@formancy/report-builder-core'
import type { PageWhite } from '@formancy/report-builder-core'
import { mmToPt, ptToMm } from '@formancy/report-spec'
import { bandsOf, liftOf } from './white-bands.js'
import type { Band, Lift } from './white-bands.js'
import type { Rect } from './page-places.js'
import { follow } from './follow.js'
import type { Point } from './follow.js'
import type { Loaded } from './paper-page.js'
import type { Arranging } from '../questions/arranging.js'
import { Measure, measured, roomier } from '../questions/measure.js'
import { PointerTag } from './pointer-tag.js'
import { useStudioText } from '../text/text.js'

/** How far the pointer goes before it draws, in CSS pixels: a press that shakes asks what should stand there. */
const TAKEN = 7
/** The least a white is tall under the pointer, in CSS pixels: two sentences right under each other are drawn apart too. */
const LEAST = 6
/** A number's box, in CSS pixels: its size, and how far it stands from the next. */
const NUMBER = { width: 68, height: 26, gap: 2 }
/** How long a white stays open once the pointer has left it, in milliseconds. */
const LINGER = 250

/** A white and how tall it is to be, in millimetres. */
interface Tall {
  readonly key: string
  readonly millimetres: number
}

/** One that is being pulled, at the pointer, or typed. */
interface Pull extends Tall {
  readonly pointer: Point | null
}

/** A white where it stands, in CSS pixels from the top of its page. */
interface Laid {
  readonly band: Band
  /** Whether it is hatched. */
  readonly lit: boolean
  readonly top: number
  readonly bottom: number
  /** Where its number begins; null where none is shown. */
  readonly number: number | null
}

export interface Whites {
  /** What lies over `page` of it; `beside` whether the numbers at the open part are seen without a pointer on them. */
  readonly over: (page: number, beside: boolean) => ReactElement | null
  /** Its number at the pointer, while one is pulled. */
  readonly tag: ReactElement | null
  /** Where the numbers of the white at the open part stand on `page`, in points. */
  readonly numbers: (page: number) => readonly Rect[]
  /** Whether a pointer is on one, or the keyboard in its number. */
  readonly lit: boolean
  /** The pointer went down on the white `key`. */
  readonly take: (key: string, start: Point) => void
  /** Draws the white `key` as much taller as `by` CSS pixels, for a part in the hand. */
  readonly draw: (key: string, by: number, pointer: Point) => void
  /** Ends that: sets it, or leaves it as it was. */
  readonly rest: (drop: boolean) => void
  /** How much further down than it was printed something is seen that was printed `y` points down `page`, in points. */
  readonly lower: (page: number, y: number) => number
  /** Where on the print the point is that is seen `y` points down `page`. */
  readonly printedAt: (page: number, y: number) => number
  /** Whether there is white at a place, and its number opened with a little more than it is. */
  readonly begins: (place: number) => (() => void) | undefined
  /** Whether one is being drawn or typed, or was and is not printed yet. */
  readonly active: boolean
}

const px = (points: number, scale: number): string => `${String(points * scale)}px`

/** What a page prints under a white, taken up and put `by` points further down. */
function Lifted({
  of,
  page,
  lift,
  by,
  scale,
  paper,
}: {
  of: Loaded
  page: number
  lift: Lift
  by: number
  scale: number
  paper: RefObject<HTMLElement | null>
}): ReactElement {
  const picture = useRef<HTMLCanvasElement>(null)
  const { from, to, foot, slip } = lift
  // Full, the page keeps what is over the payment part, which goes to one of its own.
  const gone = slip !== null && by > lift.room
  useLayoutEffect(() => {
    const drawn = paper.current?.querySelector<HTMLCanvasElement>(`[data-page="${String(page)}"] > canvas`)
    const own = picture.current
    if (drawn == null || own === null || drawn.clientHeight === 0) return
    const context = own.getContext('2d')
    if (context === null) return
    const fine = drawn.height / drawn.clientHeight
    own.width = drawn.width
    own.height = Math.max(1, Math.round((to - from) * scale * fine))
    context.drawImage(drawn, 0, Math.round(from * scale * fine), own.width, own.height, 0, 0, own.width, own.height)
  }, [of, page, from, to, scale, paper])
  return (
    <div className="paper-lift" aria-hidden="true" style={{ height: gone ? '100%' : px(foot, scale) }}>
      <span style={{ top: px(from, scale), height: px((slip === null ? foot : slip - 1) - from, scale) }} />
      {gone ? <span style={{ top: px(slip - 1, scale), bottom: 0 }} /> : null}
      <canvas ref={picture} style={{ top: px(from + by, scale), height: px(to - from, scale) }} />
    </div>
  )
}

export function useWhites({
  loaded,
  scale,
  arranging,
  now,
  still,
  paper,
  spent,
}: {
  /** The print that is on the page. */
  readonly loaded: Loaded | null
  readonly scale: number
  /** What it prints; undefined where it is not worked on. */
  readonly arranging: Arranging | undefined
  /** What the report is by now, a print ahead of it. */
  readonly now: Arranging | undefined
  /** Whether nothing else is going on: no part in the hand, nothing chosen or written. */
  readonly still: boolean
  readonly paper: RefObject<HTMLElement | null>
  /** The click that follows is no press on the page. */
  readonly spent: () => void
}): Whites {
  const { t, locale } = useStudioText()
  const [under, setUnder] = useState<string | null>(null)
  const [typed, setTyped] = useState<string | null>(null)
  const [begun, setBegun] = useState<Tall | null>(null)
  const [pull, setPull] = useState<Pull | null>(null)
  /** The last that was set: until it is printed, the page is shown as it will be. */
  const [last, setLast] = useState<Tall | null>(null)
  /** The pull as it is, for the hand that ends it. */
  const held = useRef<Pull | null>(null)
  const stop = useRef<(() => void) | null>(null)
  useEffect(() => () => stop.current?.(), [])
  const leaving = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(leaving.current), [])
  /** The pointer is on the white `key`, or on none: that is waited for a moment, on the way to its number a hand leaves a narrow one. */
  function point(key: string | null): void {
    clearTimeout(leaving.current)
    if (key !== null) setUnder(key)
    else leaving.current = setTimeout(() => setUnder(null), LINGER)
  }
  // A number that went to another page with what stood under it left the keyboard, and told nobody.
  useEffect(() => {
    if (document.activeElement?.closest('.paper-measure') == null) setTyped(null)
  }, [loaded])

  const waits = last !== null && now !== undefined && now.report !== arranging?.report ? last : null
  // One pulled again before it is printed goes on from where it is seen; another is drawn once that print is there, and its number at once.
  const moves: Tall | null = pull !== null && (waits === null || waits.key === pull.key) ? pull : waits
  const active = pull !== null || waits !== null
  const bands = arranging === undefined || loaded === null ? [] : bandsOf(arranging.spaces, loaded.boxes, arranging.sheet)
  const moved = moves === null ? undefined : bands.find(({ white }) => white.key === moves.key)
  /** How much taller than it is printed the one that moves is drawn, in points. */
  const by = moves === null || moved === undefined ? 0 : mmToPt(moves.millimetres) - moved.white.height
  const lift = moved === undefined || arranging === undefined || loaded === null ? null : liftOf(moved, arranging.spaces, loaded.boxes, arranging.sheet)
  const lower = (page: number, y: number): number => (moved !== undefined && lift !== null && page === moved.page && y >= lift.from && y <= lift.foot ? by : 0)

  /** The white `key` as the report has it by now. */
  const whiteNow = (key: string): PageWhite | undefined => now?.spaces.find((white) => white.key === key)
  const tall = (white: PageWhite): number => ptToMm((whiteNow(white.key) ?? white).height)

  function show(next: Pull | null): void {
    held.current = next
    setPull(next)
  }

  /** Sets the white `key`; why not, or null. */
  function set(key: string, millimetres: number): string | null {
    const why = now?.space(key, millimetres) ?? null
    show(null)
    if (why === null) setLast({ key, millimetres })
    return why
  }

  /** Draws the white `key` as much taller as `by` CSS pixels, in whole millimetres. */
  function draw(key: string, by: number, pointer: Point): void {
    const white = whiteNow(key)
    if (white === undefined || now === undefined) return
    const { least, most } = whiteRange(now.report, white)
    show({ key, millimetres: Math.min(most, Math.max(least, Math.round(tall(white) + ptToMm(by / scale)))), pointer })
  }

  /** The hand is off it: it is set, or as it was. */
  function rest(drop: boolean): void {
    const pulled = held.current
    if (pulled === null) return
    const white = whiteNow(pulled.key)
    // Brought back to where it was, it is as it was, to the hundredth.
    const same = white !== undefined && (pulled.millimetres === Math.round(tall(white)) || Math.abs(pulled.millimetres - tall(white)) < 0.05)
    if (drop && white !== undefined && !same) set(pulled.key, pulled.millimetres)
    else show(null)
  }

  function take(key: string, start: Point): void {
    if (still) stop.current = follow(paper.current, start, { taken: TAKEN, moved: (at, by) => draw(key, by, at), ended: rest, spent })
  }

  const inside = arranging === undefined ? 0 : (arranging.sheet.width - arranging.sheet.margins.left - arranging.sheet.margins.right) * scale
  /** The white that is drawn, or whose number has the keyboard, or the pointer is on. */
  const touched = pull?.key ?? waits?.key ?? begun?.key ?? typed ?? under

  /** The white of `page`, each where it stands as it is drawn, in CSS pixels; `beside` whether the numbers at the open part are seen without a pointer on them. */
  function laid(page: number, beside: boolean): readonly Laid[] {
    const chosen = !active ? [arranging?.open?.over?.key, arranging?.open?.under?.key, arranging?.open?.own?.key] : []
    let foot = -Infinity
    return bands
      .filter((band) => band.page === page)
      .map((band) => {
        const { key } = band.white
        const lit = key === touched || chosen.includes(key)
        const own = key === moves?.key
        const down = own ? 0 : lower(page, band.bottom)
        const [top, bottom] = [(band.top + down) * scale, (band.bottom + (own ? by : down)) * scale]
        // Typed, its number stays where it is typed.
        const middle = pull !== null && pull.pointer === null && own ? ((band.top + band.bottom) * scale) / 2 : (top + bottom) / 2
        const number = lit && (beside || key === touched) ? Math.max(middle - NUMBER.height / 2, foot + NUMBER.gap) : null
        if (number !== null) foot = number + NUMBER.height
        return { band, lit, top, bottom, number }
      })
  }

  // What goes past the page's foot is gone from it: said while it is drawn or typed, where to.
  const most = moved === undefined || arranging === undefined || moved.white.most === undefined ? Infinity : whiteRange(arranging.report, moved.white).most
  const full =
    moves !== null && moves.millimetres >= most
      ? editorText(locale)('window.white')
      : lift === null || by <= lift.room
        ? null
        : t(lift.slip === null ? 'white.full' : 'white.slip')

  function over(page: number, beside: boolean): ReactElement | null {
    if (arranging === undefined || loaded === null || (!still && !active)) return null
    const { sheet } = arranging
    return (
      <>
        {moved?.page !== page || lift === null ? null : <Lifted of={loaded} page={page} lift={lift} by={by} scale={scale} paper={paper} />}
        {laid(page, beside).map(({ band, lit, top, bottom, number }) => {
          const { key, label } = band.white
          const from = bottom - top < LEAST ? (top + bottom - LEAST) / 2 : top
          return (
            <div
              key={key}
              className="paper-white"
              data-white={key}
              data-lit={lit ? 'true' : undefined}
              style={{ left: px(sheet.margins.left, scale), top: `${String(from)}px`, height: `${String(Math.max(LEAST, bottom - top))}px` }}
              onPointerEnter={(event) => (event.pointerType === 'mouse' ? point(key) : undefined)}
              onPointerLeave={() => point(null)}
            >
              {!lit ? null : (
                <>
                  <span
                    aria-hidden="true"
                    className="paper-hatch"
                    style={{ width: `${String(inside)}px`, top: `${String(top - from)}px`, height: `${String(bottom - top)}px` }}
                  />
                  {/* Pulled, its number is at the pointer, where the eye is. */}
                  {number === null || pull?.pointer != null ? null : (
                    <span
                      className="paper-measure"
                      style={{ left: `${String(inside)}px`, top: `${String(number - from)}px` }}
                      onPointerDown={(event) => event.stopPropagation()}
                      onClick={(event) => event.stopPropagation()}
                      onDoubleClick={(event) => event.stopPropagation()}
                      onFocus={() => setTyped(key)}
                      onBlur={() => {
                        setTyped(null)
                        setBegun(null)
                      }}
                    >
                      <Measure
                        key={begun?.key === key ? 'begun' : 'now'}
                        label={t('white.inMillimetres', { white: label })}
                        millimetres={tall(band.white)}
                        begin={begun?.key === key ? begun.millimetres : undefined}
                        note={pull?.key === key && moves?.key === key ? full : null}
                        typing={(to) =>
                          show(to === null || to > whiteRange(arranging.report, band.white).most ? null : { key, millimetres: to, pointer: null })
                        }
                        set={(to) => set(key, to)}
                        leave={() => paper.current?.focus({ preventScroll: true })}
                      />
                    </span>
                  )}
                </>
              )}
            </div>
          )
        })}
      </>
    )
  }

  return {
    over,
    tag:
      pull?.pointer == null ? null : (
        <PointerTag
          at={pull.pointer}
          says={`${measured(pull.millimetres, locale)} ${editorText(locale)('unit.mm')}`}
          more={moves?.key === pull.key ? full : null}
          lands
        />
      ),
    numbers: (page) =>
      laid(page, true).flatMap(({ number }) =>
        number === null
          ? []
          : [
              {
                left: (arranging?.sheet.margins.left ?? 0) + inside / scale,
                top: number / scale,
                width: NUMBER.width / scale,
                height: NUMBER.height / scale,
              },
            ],
      ),
    lit: touched !== null,
    take,
    draw,
    rest,
    lower,
    printedAt: (page, y) => {
      if (moved === undefined || lift === null || page !== moved.page || y > lift.foot) return y
      // In the white that has grown nothing is, whatever was printed there.
      return y >= lift.from + by ? y - by : y >= lift.from ? NaN : y
    },
    begins: (place) => {
      const band = bands.find(({ white }) => white.places.includes(place))
      return band === undefined ? undefined : () => setBegun({ key: band.white.key, millimetres: roomier(tall(band.white)) })
    },
    active,
  }
}
