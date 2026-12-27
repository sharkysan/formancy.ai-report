/**
 * The page worked on where it is printed (0136): "+" in its margin at every
 * place, a small bar at the part that is open, and a part taken by the
 * mouse and let go at the violet line that shows where it lands. What may
 * go where is report-builder-core's to say; where it is seen is the
 * render's (`page-places.ts`).
 *
 * Drawn only where the paper is large enough to be worked on, over the page
 * the report prints now: while a newer one is on its way, nothing is
 * pressed on the old. On a phone the list beside it does the same.
 */
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactElement, RefObject } from 'react'
import { barAt, nearestMark, placeMarks, seatsOf, spansOf, whiteOf } from './page-places.js'
import type { PlaceMark, Rect, Seat } from './page-places.js'
import type { Loaded } from './paper-page.js'
import type { Arranging, Movable } from '../questions/arranging.js'
import { BIN, DOWN, GRIP, UP } from '../questions/glyphs.js'
import { Glyph, InsertChoice } from '../questions/insert-choice.js'
import { useStudioText } from '../text/text.js'

/** How far up or down the pointer goes with a part before it is a drag and no click, in CSS pixels: a hand that shakes, or marks a word, moves nothing. */
const TAKEN = 8
/** The bar, in CSS pixels: how tall it is, and how wide by its words, a little over what they take, so that it is never found room it overflows. */
const BAR = { height: 36, sign: 46, letter: 8 }
/** A place's button, in CSS pixels. */
const PLUS = 24
/** The least scale the page is worked on at, in CSS pixels a point: under it, a phone's, the buttons stand over each other and the bar over the amounts, and the list does the same. */
const LEAST = 0.75
/** How near the paper's edge a drag scrolls it, and how far at a time. */
const EDGE = 48
const SCROLL = 9

/** The first page any of the components `own` is drawn on. */
const firstPage = ({ boxes }: Loaded, own: ReadonlySet<string>): number | undefined =>
  boxes.find(({ subject }) => 'component' in subject && own.has(subject.component))?.page

interface Drag {
  readonly part: Movable
  readonly x: number
  readonly y: number
  /** Where it lands if it is let go; null where that is where it stands, and where nothing takes it. */
  readonly over: PlaceMark | null
}

export interface OnPage {
  /** What lies over `page`. */
  readonly over: (page: number) => ReactElement | null
  /** Told of the pointer going down on a page, at the component there. */
  readonly press: (event: ReactPointerEvent<HTMLElement>, component: string | undefined) => void
  /** Whether the click that follows was the end of a drag, or closed what stood open. */
  readonly dragged: () => boolean
  /** Asks what should stand at the place nearest to a point of the page `page`, `y` points down it: a press on its white. */
  readonly near: (page: number, y: number) => void
}

export function useArranging({
  loaded,
  scale,
  busy: printing,
  arranging: latest,
  current,
  paper,
  writing,
  written,
}: {
  readonly loaded: Loaded | null
  readonly scale: number
  readonly busy: boolean
  readonly arranging: Arranging | undefined
  /** The page most in view. */
  readonly current: number
  readonly paper: RefObject<HTMLElement | null>
  /** Whether a text stands open to be written. */
  readonly writing: boolean
  /** Something new stands on the page, to be written once it is printed: its id. */
  readonly written: (id: string) => void
}): OnPage {
  const { t } = useStudioText()
  const [choosing, setChoosing] = useState<number | null>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const ended = useRef(false)
  /** Whether something stood open as the pointer went down: the press closed it, and asks nothing new. */
  const stood = useRef(false)
  // While the page is printed anew, its places are those of the page that is still there: of the next they would stand in the middle of a table.
  const [settled, setSettled] = useState({ arranging: latest, loaded })
  // Of another report than the page there is of, they wait for its print; what is open on it does not.
  const same = settled.arranging?.report === latest?.report
  if (!printing && settled.arranging !== latest && (same || settled.loaded !== loaded)) setSettled({ arranging: latest, loaded })
  const busy = printing || !same
  const arranging = busy ? settled.arranging : latest
  const stop = useRef<(() => void) | null>(null)
  useEffect(() => () => stop.current?.(), [])

  const margin = (arranging?.sheet.margins.left ?? 0) * scale
  const shown = arranging !== undefined && loaded !== null && scale >= LEAST
  const spans = shown ? spansOf(arranging.blocks, loaded.boxes, arranging.sheet, arranging.whites) : new Map<string, never>()
  const marks = shown ? placeMarks(arranging.places, spans, arranging.sheet) : []

  /** The buttons of the places of `page`. */
  const seatsOn = (page: number): readonly Seat[] =>
    seatsOf(
      marks.filter((mark) => mark.page === page),
      { scale, margin, size: PLUS },
    )

  /** The page under the pointer and how far down it, in points. */
  function under(x: number, y: number): { readonly page: number; readonly y: number } | null {
    for (const page of paper.current?.querySelectorAll<HTMLElement>('[data-page]') ?? []) {
      const box = page.getBoundingClientRect()
      if (y >= box.top && y <= box.bottom && x >= box.left - EDGE && x <= box.right + EDGE)
        return { page: Number(page.dataset['page']), y: (y - box.top) / scale }
    }
    return null
  }

  /** Whether the line at `mark` is seen on the paper: a part is let go nowhere nobody sees. */
  function inSight({ page, y }: PlaceMark): boolean {
    const seen = paper.current?.getBoundingClientRect()
    const sheet = paper.current?.querySelector(`[data-page="${String(page)}"]`)?.getBoundingClientRect()
    if (seen === undefined || sheet === undefined) return false
    const at = sheet.top + y * scale
    return seen.height === 0 || (at >= seen.top && at <= seen.bottom)
  }

  function take(part: Movable, start: { readonly x: number; readonly y: number }): void {
    if (arranging === undefined || busy) return
    const may = new Set(arranging.mayGo(part.block.key))
    let now: Drag | null = null
    let at = start
    let frame = 0
    const show = (): void => {
      const page = under(at.x, at.y)
      const near = page === null ? null : nearestMark(marks, page.page, page.y)
      now = { part, ...at, over: near !== null && may.has(near.place.index) && inSight(near) ? near : null }
      setDrag(now)
    }
    // Held near an edge it was taken towards, the paper goes on, moved or not.
    const roll = (): void => {
      const element = paper.current
      const box = element?.getBoundingClientRect()
      if (now !== null && element != null && box !== undefined) {
        const way = at.y < box.top + EDGE && at.y < start.y ? -1 : at.y > box.bottom - EDGE && at.y > start.y ? 1 : 0
        const before = element.scrollTop
        if (way !== 0) element.scrollTop += way * SCROLL
        if (element.scrollTop !== before) show()
      }
      frame = requestAnimationFrame(roll)
    }
    const move = (event: PointerEvent): void => {
      if (now === null && Math.abs(event.clientY - start.y) < TAKEN) return
      at = { x: event.clientX, y: event.clientY }
      show()
    }
    const end = (drop: boolean): void => {
      stop.current?.()
      const last = now
      setDrag(null)
      if (last === null) return
      spent()
      if (drop && last.over !== null) arranging.move(part.key, last.over.place.index)
    }
    const up = (): void => end(true)
    const cancel = (): void => end(false)
    const key = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') cancel()
    }
    stop.current = () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', cancel)
      window.removeEventListener('keydown', key)
      stop.current = null
    }
    frame = requestAnimationFrame(roll)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', cancel)
    window.addEventListener('keydown', key)
  }

  /** The click a browser sends after this is no press on the page. */
  function spent(): void {
    ended.current = true
    setTimeout(() => {
      ended.current = false
    }, 0)
  }

  const press: OnPage['press'] = (event, component) => {
    stood.current = choosing !== null || writing
    if (writing) return
    if (!shown || component === undefined || event.button !== 0 || event.pointerType !== 'mouse') return
    const part = arranging.movable(component)
    if (part !== null) take(part, { x: event.clientX, y: event.clientY })
  }

  function over(page: number): ReactElement | null {
    if (!shown) return null
    const { sheet, open } = arranging
    const inPage = { left: `${String(sheet.margins.left * scale)}px`, width: `${String((sheet.width - sheet.margins.left - sheet.margins.right) * scale)}px` }
    return (
      <div className="paper-tools" data-busy={busy ? 'true' : undefined} data-dragging={drag === null ? undefined : 'true'}>
        {seatsOn(page).map(({ mark: { place, y }, left, top }) => {
          const chosen = choosing === place.index
          return (
            <div key={place.index} className="paper-spot" data-chosen={chosen ? 'true' : undefined}>
              <button
                type="button"
                className="paper-plus"
                data-place={place.index}
                aria-label={place.label}
                title={place.label}
                aria-haspopup="menu"
                aria-expanded={chosen}
                style={{ left: `${String(left)}px`, top: `${String(top)}px` }}
                onClick={(event) => {
                  event.stopPropagation()
                  setChoosing(chosen ? null : place.index)
                }}
                onDoubleClick={(event) => event.stopPropagation()}
              >
                <Glyph path="M8 3.5v9M3.5 8h9" />
              </button>
              <span aria-hidden="true" className="paper-line" style={{ ...inPage, top: `${String(y * scale)}px` }} />
              {!chosen ? null : (
                <div className="paper-choice-at" style={{ left: inPage.left, top: `${String(y * scale + PLUS / 2)}px` }}>
                  <InsertChoice
                    arranging={arranging}
                    place={place.index}
                    close={(back) => {
                      setChoosing(null)
                      if (back) paper.current?.querySelector<HTMLElement>(`[data-place="${String(place.index)}"]`)?.focus()
                    }}
                    inserted={(id) => {
                      setChoosing(null)
                      paper.current?.focus({ preventScroll: true })
                      if (id !== null) written(id)
                    }}
                  />
                </div>
              )}
            </div>
          )
        })}
        {drag?.over?.page !== page ? null : (
          <span aria-hidden="true" className="paper-line" data-lands="true" style={{ ...inPage, top: `${String(drag.over.y * scale)}px` }} />
        )}
        {drag === null ? null : faded(page, drag.part)}
        {/* While words are written the bar would stand over them. */}
        {open === null || drag !== null || choosing !== null || writing ? null : bar(page, open)}
        {drag === null || page !== 1 ? null : (
          <span
            aria-hidden="true"
            className="paper-taken"
            data-lands={drag.over === null ? undefined : 'true'}
            style={{ left: `${String(drag.x + 12)}px`, top: `${String(Math.min(drag.y + 12, window.innerHeight - 40))}px` }}
          >
            {drag.part.whole}
          </span>
        )}
      </div>
    )
  }

  /** Where the components `own` drew on `page`. */
  function boxesOf(own: readonly string[], page: number): readonly Rect[] {
    return (loaded?.boxes ?? []).flatMap(({ subject, page: at, box }) =>
      at === page && 'component' in subject && own.includes(subject.component) ? [box] : [],
    )
  }

  /** What is in the hand, paler where it still stands: all that goes with it. */
  function faded(page: number, part: Movable): ReactElement | null {
    const boxes = boxesOf(part.block.draws, page)
    if (boxes.length === 0) return null
    const [left, top] = [Math.min(...boxes.map((box) => box.left)), Math.min(...boxes.map((box) => box.top))]
    const [right, bottom] = [Math.max(...boxes.map((box) => box.left + box.width)), Math.max(...boxes.map((box) => box.top + box.height))]
    return <span aria-hidden="true" className="paper-held" style={placed({ left, top, width: right - left, height: bottom - top })} />
  }

  const placed = ({ left, top, width, height }: Rect): CSSProperties => ({
    left: `${String(left * scale)}px`,
    top: `${String(top * scale)}px`,
    width: `${String(width * scale)}px`,
    height: `${String(height * scale)}px`,
  })

  function bar(page: number, open: Movable): ReactElement | null {
    if (arranging === undefined || loaded === null) return null
    const { sheet } = arranging
    const own = new Set(open.holds)
    const boxes = boxesOf(open.holds, page)
    const white = arranging.whites.has(open.block.key) ? whiteOf(open.block, arranging.blocks, spans, sheet) : undefined
    // On the page that is read, where it runs over several.
    const on = white?.page ?? (boxesOf(open.holds, current).length > 0 ? current : firstPage(loaded, own))
    if (on !== page) return null
    const left = Math.min(...boxes.map((box) => box.left))
    const top = Math.min(...boxes.map((box) => box.top))
    const part = white ?? {
      left,
      top,
      width: Math.max(...boxes.map((box) => box.left + box.width)) - left,
      height: Math.max(...boxes.map((box) => box.top + box.height)) - top,
    }
    const others = loaded.boxes.filter(({ subject }) => !('component' in subject && own.has(subject.component)))
    const words = [t('part.up'), t('part.down'), t('part.remove')]
    const width = BAR.height + words.reduce((sum, word) => sum + BAR.sign + word.length * BAR.letter, 0)
    const found = barAt(part, { width: width / scale, height: BAR.height / scale }, others, page, sheet)
    const at =
      found === null
        ? { right: '4px', top: `${String(part.top * scale)}px` }
        : { left: `${String(found.left * scale)}px`, top: `${String(found.top * scale)}px` }
    const act = (label: string, path: string, run: (() => void) | null): ReactElement => (
      <button
        type="button"
        aria-label={found === null ? label : undefined}
        title={found === null ? label : undefined}
        aria-disabled={run === null ? true : undefined}
        onClick={(event) => {
          event.stopPropagation()
          run?.()
        }}
      >
        <Glyph path={path} />
        {found === null ? null : label}
      </button>
    )
    const { up, down } = open
    const band = white === undefined ? null : <span aria-hidden="true" className="paper-white" style={placed(white)} />
    return (
      <>
        {band}
        <div role="group" aria-label={t('part.acts', { name: open.name })} className="paper-bar" data-narrow={found === null ? 'true' : undefined} style={at}>
          <span
            className="paper-grip"
            title={t('part.drag')}
            onPointerDown={(event) => {
              if (event.button !== 0) return
              event.preventDefault()
              event.stopPropagation()
              take(open, { x: event.clientX, y: event.clientY })
            }}
          >
            <Glyph path={GRIP} />
          </span>
          {act(t('part.up'), UP, up === null ? null : () => arranging.move(open.key, up))}
          {act(t('part.down'), DOWN, down === null ? null : () => arranging.move(open.key, down))}
          {act(t('part.remove'), BIN, () => {
            arranging.remove(open.key)
            paper.current?.focus({ preventScroll: true })
          })}
        </div>
      </>
    )
  }

  const near = (page: number, y: number): void => {
    if (!shown || stood.current) return
    // A press beside what is open closes it, as anywhere; the next asks what should stand there.
    if (arranging.chosen) arranging.close()
    // Of the places with a button: the choice opens under it, and gives the keyboard back to it.
    else if (!busy)
      setChoosing(
        nearestMark(
          seatsOn(page).map(({ mark }) => mark),
          page,
          y,
        )?.place.index ?? null,
      )
  }

  return { over, press, dragged: () => ended.current, near }
}
