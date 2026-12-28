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
import { nearestMark, placeMarks, seatsOf, spansOf } from './page-places.js'
import type { PlaceMark, Rect, Seat } from './page-places.js'
import type { Loaded } from './paper-page.js'
import type { Arranging, Movable } from '../questions/arranging.js'
import { Glyph, InsertChoice } from '../questions/insert-choice.js'
import { barPlace, PartBar, useBarWords } from './part-bar.js'
import type { BarPlace } from './part-bar.js'
import { EDGE, follow } from './follow.js'
import type { Point } from './follow.js'
import { PointerTag } from './pointer-tag.js'
import { useStudioText } from '../text/text.js'
import { useWhites } from './use-whites.js'
import type { BoxSubject } from '@formancy/report-render-pdf/browser'

/** How far up or down the pointer goes with a part before it is a drag and no click, in CSS pixels: a hand that shakes, or marks a word, moves nothing. */
const TAKEN = 8
/** A place's button, in CSS pixels. */
const PLUS = 24
/** The least scale the page is worked on at, in CSS pixels a point: under it, a phone's, the buttons stand over each other and the bar over the amounts, and the list does the same. */
const LEAST = 0.75

/** The first page any of the components `own` is drawn on. */
const firstPage = ({ boxes }: Loaded, own: ReadonlySet<string>): number | undefined =>
  boxes.find(({ subject }) => 'component' in subject && own.has(subject.component))?.page

/** The smallest rectangle around `boxes`. */
function around(boxes: readonly Rect[]): Rect {
  const [left, top] = [Math.min(...boxes.map((box) => box.left)), Math.min(...boxes.map((box) => box.top))]
  const [right, bottom] = [Math.max(...boxes.map((box) => box.left + box.width)), Math.max(...boxes.map((box) => box.top + box.height))]
  return { left, top, width: right - left, height: bottom - top }
}

interface Drag {
  readonly part: Movable
  readonly at: Point
  /** Where it lands if it is let go; null where that is where it stands, and where nothing takes it. */
  readonly over: PlaceMark | null
}

export interface OnPage {
  /** What lies over `page`. */
  readonly over: (page: number) => ReactElement | null
  /** The print that is on the page: of what is opened after it nothing is drawn yet. */
  readonly loaded: Loaded | null
  /** Where on that print the point is that is seen `y` points down `page`. */
  readonly printedAt: (page: number, y: number) => number
  /** Told of the pointer going down on a page, at what is there, and how far down it, in points. */
  readonly press: (event: ReactPointerEvent<HTMLElement>, subject: BoxSubject | undefined, page: number, y: number) => void
  /** Whether the click that follows was the end of a drag, or closed what stood open. */
  readonly dragged: () => boolean
  /** Whether white is being drawn: what stands under it is not where it was printed. */
  readonly drawing: boolean
  /** Asks what should stand at the place nearest to a point of the page `page`, `y` points down it: a press on its white. */
  readonly near: (page: number, y: number) => void
}

export function useArranging({
  loaded: given,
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
  const words = useBarWords()
  const [choosing, setChoosing] = useState<number | null>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  /** What is said where something is pulled that does not move. */
  const [fast, setFast] = useState<{ readonly at: Point; readonly why: string } | null>(null)
  const ended = useRef(false)
  /** Whether something stood open as the pointer went down: the press closed it, and asks nothing new. */
  const stood = useRef(false)
  // While the page is printed anew, its places are those of the page that is still there: of the next they would stand in the
  // middle of a table. That is there once it is drawn, not once it is open, and once it is of the report as it is.
  const [settled, setSettled] = useState({ arranging: latest, loaded: given })
  const fits = !printing && given?.report === latest?.report
  if (fits && (settled.loaded !== given || settled.arranging !== latest)) setSettled({ arranging: latest, loaded: given })
  const { arranging, loaded } = fits ? { arranging: latest, loaded: given } : settled
  const busy = !fits
  /** Whether what stands on the page stands there in the order it has by now: a part in the hand goes where it is let go. */
  const inOrder =
    latest !== undefined && arranging !== undefined && latest.blocks.map(({ key }) => key).join() === arranging.blocks.map(({ key }) => key).join()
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

  /**
   * A part taken by the mouse. As long as the place nearest to the pointer
   * is where it stands, it goes up and down there, and the white over it
   * with it (0137); at any other it is let go at the violet line.
   */
  function take(part: Movable, start: Point): void {
    if (arranging === undefined || !inOrder) return
    const may = new Set(arranging.mayGo(part.block.key))
    const stands = arranging.blocks.indexOf(part.block)
    const white = (part.own ?? part.over)?.key
    let over: PlaceMark | null = null
    let drawn = false
    stop.current = follow(paper.current, start, {
      taken: TAKEN,
      moved: (at, by) => {
        const page = under(at.x, at.y)
        const near = page === null ? null : nearestMark(seen.current, page.page, page.y)
        // Past the foot of the paper it goes on as it was.
        const here = near === null ? drawn : near.place.index === stands || near.place.index === stands + 1
        drawn = here && white !== undefined
        over = near !== null && may.has(near.place.index) && inSight(near) ? near : null
        if (drawn) whites.draw(white as string, by, at)
        else whites.rest(false)
        setDrag(drawn ? null : { part, at, over })
      },
      ended: (drop) => {
        setDrag(null)
        whites.rest(drop && drawn)
        if (drop && !drawn && over !== null) arranging.move(part.key, over.place.index)
      },
      spent,
    })
  }

  /** The click a browser sends after this is no press on the page. */
  function spent(): void {
    ended.current = true
    setTimeout(() => {
      ended.current = false
    }, 0)
  }

  const whites = useWhites({
    loaded,
    scale,
    arranging: shown ? arranging : undefined,
    now: latest,
    still: drag === null && choosing === null && !writing,
    paper,
    spent,
  })

  /** The places as they are seen, for the hand that pulls, whatever is printed meanwhile. */
  const seen = useRef<readonly PlaceMark[]>([])
  useEffect(() => {
    seen.current = marks.map((mark) => ({ ...mark, y: mark.y + whites.lower(mark.page, mark.y) }))
  })

  /** Why what is pulled at a point of `page` does not move; null where there is nothing to say. */
  function whyFast(subject: BoxSubject | undefined, page: number, y: number): string | null {
    if (arranging === undefined || loaded === null) return null
    const slip = loaded.boxes.find((box) => 'part' in box.subject && box.page === page)?.box.top
    const spansHere = [...spans.values()]
    const last = Math.max(0, ...spansHere.filter(({ to }) => to.page === page).map(({ to }) => to.bottom))
    if (slip !== undefined && y > last) return t('pull.slip')
    const first = Math.min(...spansHere.filter(({ from }) => from.page === page).map(({ from }) => from.top))
    return subject !== undefined || (y < first && arranging.report.regions.pageHeader.length > 0) ? t('pull.everyPage') : null
  }

  const press: OnPage['press'] = (event, subject, page, y) => {
    const component = subject !== undefined && 'component' in subject ? subject.component : undefined
    stood.current = choosing !== null || writing
    if (writing) return
    if (!shown || event.button !== 0 || event.pointerType !== 'mouse') return
    const start = { x: event.clientX, y: event.clientY }
    const white = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-white]')?.dataset['white'] : undefined
    const part = component === undefined ? null : arranging.movable(component)
    if (white !== undefined) whites.take(white, start)
    else if (part !== null) take(part, start)
    else {
      // Pulled where nothing moves, it was asked what should stand there, or nothing was said.
      const why = whyFast(subject, page, y)
      stop.current = follow(paper.current, start, {
        taken: TAKEN,
        moved: (at) => setFast(why === null ? null : { at, why }),
        ended: () => setFast(null),
        spent,
      })
    }
  }

  /** Opens the white at the place `index` to be made taller, where there is some to set. */
  function spaceAt(index: number): (() => void) | undefined {
    const begin = whites.begins(index)
    return begin === undefined
      ? undefined
      : () => {
          setChoosing(null)
          begin()
        }
  }

  function over(page: number): ReactElement | null {
    if (!shown) return null
    const { sheet, open } = arranging
    const inPage = { left: `${String(sheet.margins.left * scale)}px`, width: `${String((sheet.width - sheet.margins.left - sheet.margins.right) * scale)}px` }
    const at = open === null || drag !== null || choosing !== null || writing || whites.active ? null : barOn(page, open, whites.numbers(page))
    return (
      <div
        className="paper-tools"
        data-busy={busy ? 'true' : undefined}
        data-dragging={drag === null ? undefined : 'true'}
        data-drawing={whites.active ? 'true' : undefined}
      >
        {whites.over(page, at?.beside !== false)}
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
                    space={spaceAt(place.index)}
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
        {at === null || open === null || (!at.beside && whites.lit) ? null : (
          <PartBar
            open={open}
            place={at}
            move={(place) => arranging.move(open.key, place)}
            remove={() => {
              arranging.remove(open.key)
              paper.current?.focus({ preventScroll: true })
            }}
            take={(start) => take(open, start)}
          />
        )}
        {drag === null || page !== 1 ? null : <PointerTag at={drag.at} says={drag.part.whole} lands={drag.over !== null} />}
        {fast === null || page !== 1 ? null : <PointerTag at={fast.at} says={fast.why} lands={false} />}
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
    return boxes.length === 0 ? null : <span aria-hidden="true" className="paper-held" style={placed(around(boxes))} />
  }

  const placed = ({ left, top, width, height }: Rect): CSSProperties => ({
    left: `${String(left * scale)}px`,
    top: `${String(top * scale)}px`,
    width: `${String(width * scale)}px`,
    height: `${String(height * scale)}px`,
  })

  /** Where the bar of `open` stands, where `page` is the one it stands on; `numbers` are the white's, in the margin beside it. */
  function barOn(page: number, open: Movable, numbers: readonly Rect[]): BarPlace | null {
    if (arranging === undefined || loaded === null) return null
    const { sheet } = arranging
    const own = new Set(open.holds)
    const boxes = boxesOf(open.holds, page)
    // White somebody named draws nothing: the bar stands at the place it is.
    const span = boxes.length === 0 && open.own !== null ? spans.get(open.block.key) : undefined
    // On the page that is read, where it runs over several.
    const on = span?.from.page ?? (boxesOf(open.holds, current).length > 0 ? current : firstPage(loaded, own))
    if (on !== page) return null
    const part = span === undefined ? around(boxes) : { left: sheet.margins.left, top: span.from.top, width: 0, height: span.to.bottom - span.from.top }
    const printed = loaded.boxes.filter(({ subject }) => !('component' in subject && own.has(subject.component)))
    return barPlace(part, words, { printed, beside: numbers, page, sheet, scale })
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

  return { over, press, dragged: () => ended.current, drawing: whites.active, near, loaded, printedAt: whites.printedAt }
}
