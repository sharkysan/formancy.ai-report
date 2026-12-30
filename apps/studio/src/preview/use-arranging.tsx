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
import { endsOn, withEnds } from './page-ends.js'
import { nearestMark, placeMarks, seatsOf, spansOf } from './page-places.js'
import type { PlaceMark, Rect, Seat } from './page-places.js'
import type { DrawnBox } from '@formancy/report-render-pdf/browser'
import type { Loaded } from './paper-page.js'
import type { TextFont } from '@formancy/report-builder-core'
import type { Arranging, Movable } from '../questions/arranging.js'
import { Glyph, InsertChoice } from '../questions/insert-choice.js'
import { barPlace, PartBar, useBarWords } from './part-bar.js'
import type { BarPlace } from './part-bar.js'
import { EDGE, follow } from './follow.js'
import type { Point } from './follow.js'
import { PointerTag } from './pointer-tag.js'
import { useStudioText } from '../text/text.js'
import { useBarStays } from './use-bar-stays.js'
import { useEdges } from './use-edges.js'
import { useWhites } from './use-whites.js'
import { WindowPane } from './window-pane.js'
import { asidesOf, NOTHING } from './asides.js'
import { measuredOf, saidOn } from './measured.js'
import type { Aside } from './asides.js'
import { flankAt, flanksOf, isOn } from './sides.js'
import { GRIP } from '../questions/glyphs.js'
import type { BoxSubject } from '@formancy/report-render-pdf/browser'

/** How far up or down the pointer goes with a part before it is a drag and no click, in CSS pixels: a hand that shakes, or marks a word, moves nothing. */
const TAKEN = 8
/** How far to the side a part goes before it is one that goes beside another, in CSS pixels, and no less than a third of its way up or down: a hand that takes it down drifts. */
const ASIDE = 60
/** How far the hand goes, once it has let go, before the bar is drawn, in CSS pixels. */
const RESTS = 12
/** A place's button, in CSS pixels. */
const PLUS = 24
/** How far left of a part its grip begins, in pixels. */
const GRIPS = 24
/** The least scale the page is worked on at, in CSS pixels a point: under it, a phone's, the buttons stand over each other and the bar over the amounts, and the list does the same. */
const LEAST = 0.75

/** The first page any of the components `own` is drawn on. */
const firstPage = (boxes: readonly DrawnBox[], own: ReadonlySet<string>): number | undefined =>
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
  /** What is said under its name: beside what it lands, or why it does not. */
  readonly says: string | null
  readonly aside: Aside | null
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
  /** What is said at the pointer, over the pages. */
  readonly tag: ReactElement | null
  /** Told where the pointer is on a page, in points. */
  readonly hover: (page: number, x: number, y: number) => void
  /** What the press before a click was on, where it was on the grip of the part under the pointer. */
  readonly gripped: () => BoxSubject | undefined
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
  const { t, locale } = useStudioText()
  const [calm, setCalm] = useState(false)
  /** The part the pointer is on, by its key. */
  const [on, setOn] = useState<string | null>(null)
  const words = useBarWords()
  const [choosing, setChoosing] = useState<number | null>(null)
  const [stays, setStays] = useBarStays()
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
  // A page's end somebody put there prints nothing, and is pressed and pulled as whatever does.
  const ends = shown ? endsOn(arranging, loaded.boxes) : []
  const drawn = withEnds(loaded?.boxes ?? [], ends)
  const spans = shown ? spansOf(arranging.blocks, drawn, arranging.sheet, arranging.whites) : new Map<string, never>()
  const marks = shown ? placeMarks(arranging.places, spans, arranging.sheet, arranging.ends, arranging.windowed) : []

  /** The buttons of the places of `page`. */
  const seatsOn = (page: number): readonly Seat[] =>
    seatsOf(
      marks.filter((mark) => mark.page === page),
      { scale, margin, size: PLUS },
    )

  /** The page under the pointer and how far down it, in points. */
  function under(x: number, y: number): { readonly page: number; readonly x: number; readonly y: number } | null {
    for (const page of paper.current?.querySelectorAll<HTMLElement>('[data-page]') ?? []) {
      const box = page.getBoundingClientRect()
      if (y >= box.top && y <= box.bottom && x >= box.left - EDGE && x <= box.right + EDGE)
        return { page: Number(page.dataset['page']), x: (x - box.left) / scale, y: (y - box.top) / scale }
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
   * with it (0137); at any other it is let go at the violet line. Taken to
   * the side it lands beside the part it is level with, at an upright line,
   * or, level with none, at that side of the room it has (0138).
   */
  function take(part: Movable, start: Point): void {
    if (arranging === undefined || loaded === null || !inOrder) return
    setOn(null)
    const { mayGo, blocks } = arranging
    const may = new Set(mayGo(part.key))
    const stands = blocks.indexOf(part.block)
    const white = (part.own ?? part.over)?.key
    // As they are seen now, a white drawn and not printed yet with them. What goes along with the hand from here on is no measure
    // for it: the next place went down as fast as the part did, and was never reached.
    const places = marks.map((mark) => ({ ...mark, y: mark.y + whites.lower(mark.page, mark.y) }))
    const flanks = flanksOf(blocks, loaded.boxes).map(({ ink, ...flank }) => ({ ...flank, ink: { ...ink, top: ink.top + whites.lower(flank.page, ink.top) } }))
    const own = flanks.find(({ key }) => key === part.key)
    const row = flanks.filter(({ block }) => block === own?.block)
    const whole = arranging.sheet.width - arranging.sheet.margins.left - arranging.sheet.margins.right
    const widths = measuredOf(loaded, saidOn(paper.current, scale), (id) => arranging.movable(id)?.width?.room.width ?? whole)
    // Nothing stands beside a page's end.
    const asideAt = arranging.ends.has(part.block.key) ? () => NOTHING : asidesOf(part, flanks, arranging, widths, t)
    let over: PlaceMark | null = null
    let aside: Aside | null = null
    let drawn = false
    stop.current = follow(paper.current, start, {
      taken: TAKEN,
      way: 'both',
      moved: (at, by) => {
        const point = under(at.x, at.y)
        const near = point === null ? null : nearestMark(places, point.page, point.y)
        const across = Math.abs(at.x - start.x)
        // Past the foot of the paper it goes on as it was. Beside others it is out of their row once the pointer is.
        const level = point !== null && flankAt(row, point.page, own?.ink.left ?? 0, point.y) !== null
        const here = near === null ? drawn : (near.place.index === stands || near.place.index === stands + 1) && (!part.inRow || level)
        const found = point === null ? null : asideAt(point, across >= Math.max(ASIDE, Math.abs(by) / 3), here)
        aside = found?.aside ?? null
        const refused = aside === null && found !== null && found.says !== null
        // On its way to the side it takes no white along: the page went up and down under it.
        drawn = aside === null && !refused && here && white !== undefined && Math.abs(by) >= TAKEN && across < Math.max(ASIDE, Math.abs(by))
        // What cannot be beside a part lands nowhere, and says why: it said so, and landed over a table.
        // Level with its row it stays in that: a small pull to the side put it on a line of its own.
        const stays = part.inRow && level
        const refuses = near !== null && !may.has(near.place.index) && near.place.index !== stands && near.place.index !== stands + 1
        over = aside === null && !refused && !drawn && !stays && near !== null && may.has(near.place.index) && inSight(near) ? near : null
        if (drawn) whites.draw(white as string, by, at)
        else whites.rest(false)
        setDrag(
          drawn
            ? null
            : {
                part,
                at,
                over,
                aside,
                says: found?.says ?? (over !== null ? landsAt(part, over.place.index) : stays ? t('beside.there') : refuses ? t('pull.notHere') : null),
              },
        )
      },
      ended: (drop) => {
        setDrag(null)
        whites.rest(drop && drawn)
        if (!drop || drawn) return
        const goal = aside?.goal
        if (goal !== undefined && 'to' in goal) arranging.beside(part.key, goal.to, goal.side, goal.printed)
        else if (goal !== undefined) arranging.align(part.key, goal.align)
        else if (over !== null) arranging.move(part.key, over.place.index)
      },
      spent,
    })
  }

  /** Where a part lands at the place `index`, said by what is over it, or under it at the top; itself is no neighbour of its own. */
  function landsAt(part: Movable, index: number): string | null {
    const [over, under] = [arranging?.blocks[index - 1], arranging?.blocks[index]]
    const names = (over ?? under)?.names.filter((name) => (over ?? under) !== part.block || name !== part.name) ?? []
    return names.length === 0
      ? null
      : t(over === undefined ? 'lands.over' : 'lands.under', { name: new Intl.ListFormat(locale, { type: 'conjunction' }).format(names) })
  }

  /** Until the hand has gone somewhere the bar is not drawn: it opened under it, and the next press took the part off the page. */
  function rested(): void {
    let from: Point | null = null
    const move = ({ clientX: x, clientY: y }: PointerEvent): void => {
      from ??= { x, y }
      if (Math.hypot(x - from.x, y - from.y) < RESTS) return
      stop()
    }
    const stop = (): void => {
      window.removeEventListener('pointermove', move)
      setCalm(false)
    }
    setCalm(true)
    window.addEventListener('pointermove', move)
    window.addEventListener('keydown', stop, { once: true })
  }

  /** The click a browser sends after this is no press on the page. */
  function spent(): void {
    rested()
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

  const edges = useEdges({
    loaded,
    scale,
    arranging: shown ? arranging : undefined,
    now: latest,
    still: drag === null && choosing === null && !writing && !whites.active,
    paper,
    spent,
  })

  /** Why what is pulled at a point of `page` does not move; null where there is nothing to say. */
  function whyFast(subject: BoxSubject | undefined, page: number, y: number): string | null {
    if (arranging === undefined || loaded === null) return null
    const slip = loaded.boxes.find((box) => 'part' in box.subject && box.page === page)?.box.top
    const spansHere = [...spans.values()]
    const last = Math.max(0, ...spansHere.filter(({ to }) => to.page === page).map(({ to }) => to.bottom))
    if (slip !== undefined && y > last) return t('pull.slip')
    const first = Math.min(...spansHere.filter(({ from }) => from.page === page).map(({ from }) => from.top))
    // The free space in a row is the row's, and nobody's part.
    const once = subject !== undefined && 'component' in subject && arranging.blocks.some(({ draws }) => draws.includes(subject.component))
    return !once && (subject !== undefined || (y < first && arranging.report.regions.pageHeader.length > 0)) ? t('pull.everyPage') : null
  }

  /** What the last press was on, where it was on a part's grip and on nothing the page prints. */
  const onGrip = useRef<BoxSubject | undefined>(undefined)
  /** What a press on the grip of the part under the pointer is on, the first thing of that part. */
  const gripped = (): BoxSubject | undefined => {
    const part = on === null || busy || choosing !== null || writing ? undefined : arranging?.blocks.flatMap(({ parts }) => parts).find(({ key }) => key === on)
    const first = part?.holds[0]?.id
    return first === undefined ? undefined : { component: first }
  }

  const press: OnPage['press'] = (event, subject, page, y) => {
    const held = subject ?? gripped()
    onGrip.current = subject === undefined ? held : undefined
    const component = held !== undefined && 'component' in held ? held.component : undefined
    stood.current = choosing !== null || writing
    // What lies over the page is pressed for itself.
    if (writing || (event.target instanceof Element && event.target.closest('button, .paper-bar, .paper-choice') !== null)) return
    if (!shown || event.button !== 0 || event.pointerType !== 'mouse') return
    const start = { x: event.clientX, y: event.clientY }
    const white = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-white]')?.dataset['white'] : undefined
    const edge = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-edge]')?.dataset['edge'] : undefined
    const part = component === undefined ? null : arranging.movable(component)
    if (edge !== undefined) edges.take(edge, start)
    else if (white !== undefined) whites.take(white, start)
    else if (part !== null && inOrder) take(part, start)
    else {
      // Pulled where nothing moves, or not yet, it was asked what should stand there, or nothing was said.
      const why = inOrder ? whyFast(subject, page, y) : t('pull.wait')
      stop.current = follow(paper.current, start, {
        taken: TAKEN,
        way: 'both',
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
    if (arranging === undefined || loaded === null) return null
    const pane = page === 1 && arranging.window !== null ? <WindowPane side={arranging.window} scale={scale} /> : null
    // On a phone the page is not worked on, and shows what was chosen all the same.
    if (!shown) return pane
    const { sheet, open } = arranging
    const inPage = { left: `${String(sheet.margins.left * scale)}px`, width: `${String((sheet.width - sheet.margins.left - sheet.margins.right) * scale)}px` }
    const at =
      open === null || drag !== null || choosing !== null || writing || calm || whites.active || edges.active
        ? null
        : stays?.key !== open.key
          ? barOn(page, open, whites.numbers(page))
          : stays.page === page
            ? stays.at
            : null
    return (
      <div
        className="paper-tools"
        data-busy={busy ? 'true' : undefined}
        data-waits={inOrder ? undefined : 'true'}
        data-dragging={drag === null ? undefined : 'true'}
        data-drawing={whites.active ? 'true' : undefined}
        data-pulled={calm ? 'true' : undefined}
      >
        {pane}
        {edges.active ? null : whites.over(page, at?.beside !== false)}
        {edges.over(page)}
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
        {drag?.aside?.page !== page ? null : (
          <>
            {drag.aside.ghost === null ? null : <span aria-hidden="true" className="paper-ghost" style={placed(drag.aside.ghost)} />}
            <span
              aria-hidden="true"
              className="paper-upright"
              style={{
                left: `${String(drag.aside.line.x * scale)}px`,
                top: `${String(drag.aside.line.top * scale)}px`,
                height: `${String(drag.aside.line.height * scale)}px`,
              }}
            />
          </>
        )}
        {ends.map(({ key, page: on, box }) =>
          on !== page ? null : (
            <span key={key} aria-hidden="true" className="paper-end" style={placed(box)}>
              <b>{t('place.pageBreak')}</b>
            </span>
          ),
        )}
        {hovered(page)}
        {drag === null ? null : faded(page, drag.part)}
        {/* While words are written the bar would stand over them. */}
        {at === null || open === null || (!at.beside && whites.lit) ? null : (
          <PartBar
            open={open}
            place={at}
            move={(place) => {
              setStays(null)
              arranging.move(open.key, place)
            }}
            align={(align) => {
              setStays(null)
              arranging.align(open.key, align)
            }}
            font={fontIn(open)}
            write={(change) => {
              const font = latest?.font
              if (font == null) return
              setStays({ page, key: open.key, at })
              arranging.setFont(font.id, change)
            }}
            remove={() => {
              arranging.remove(open.key)
              paper.current?.focus({ preventScroll: true })
            }}
            take={(start) => take(open, start)}
          />
        )}
      </div>
    )
  }

  /** What is said at the pointer: over every page, or on the second it stood behind the sheet. */
  const tag =
    drag !== null ? (
      <PointerTag at={drag.at} says={drag.part.whole} more={drag.says} lands={drag.over !== null || drag.aside !== null} />
    ) : fast !== null ? (
      <PointerTag at={fast.at} says={fast.why} lands={false} />
    ) : (
      whites.tag
    )

  /** Told where the pointer is on `page`, in points, or that it has left. */
  function hover(page: number, x: number, y: number): void {
    const flanks = loaded === null || !shown || writing ? [] : flanksOf(arranging.blocks, drawn).filter((each) => each.page === page)
    // Its grip stands beside it: on the way there it was gone, and the press asked what should stand beside the address.
    const flank = flanks.find((each) => each.key === on && isOn(each, x, y, GRIPS / scale)) ?? flanks.find((each) => isOn(each, x, y))
    setOn(flank?.key ?? null)
  }

  /** The part the pointer is on, ringed, with a grip beside it: nothing said that it can be taken. */
  function hovered(page: number): ReactElement | null {
    if (on === null || busy || drag !== null || choosing !== null || writing || whites.active || edges.active || loaded === null || arranging === undefined)
      return null
    const flank = flanksOf(arranging.blocks, drawn).find(({ key }) => key === on)
    if (flank === undefined || flank.page !== page || arranging.open?.key === on) return null
    return (
      <span aria-hidden="true" className="paper-hover" style={placed(flank.ink)}>
        <Glyph path={GRIP} />
      </span>
    )
  }

  /** Where the components `own` drew on `page`. */
  function boxesOf(own: readonly string[], page: number): readonly Rect[] {
    return drawn.flatMap(({ subject, page: at, box }) => (at === page && 'component' in subject && own.includes(subject.component) ? [box] : []))
  }

  /** What is in the hand, paler where it still stands: all that goes with it. */
  function faded(page: number, part: Movable): ReactElement | null {
    const boxes = boxesOf(part.inRow ? part.holds : part.block.draws, page)
    return boxes.length === 0 ? null : <span aria-hidden="true" className="paper-held" style={placed(around(boxes))} />
  }

  const placed = ({ left, top, width, height }: Rect): CSSProperties => ({
    left: `${String(left * scale)}px`,
    top: `${String(top * scale)}px`,
    width: `${String(width * scale)}px`,
    height: `${String(height * scale)}px`,
  })

  /** How the text of `open` that is asked about is written by now; null where that is none of its. */
  function fontIn(open: Movable): TextFont | null {
    const font = latest?.font ?? null
    return font !== null && open.holds.includes(font.id) ? font.now : null
  }

  /** Where the bar of `open` stands, where `page` is the one it stands on; `numbers` are the white's, in the margin beside it. */
  function barOn(page: number, open: Movable, numbers: readonly Rect[]): BarPlace | null {
    if (arranging === undefined || loaded === null) return null
    const { sheet } = arranging
    const own = new Set(open.holds)
    const boxes = boxesOf(open.holds, page)
    // White somebody named draws nothing: the bar stands at the place it is.
    const span = boxes.length === 0 && open.own !== null ? spans.get(open.block.key) : undefined
    // On the page that is read, where it runs over several.
    const on = span?.from.page ?? (boxesOf(open.holds, current).length > 0 ? current : firstPage(drawn, own))
    if (on !== page) return null
    const part = span === undefined ? around(boxes) : { left: sheet.margins.left, top: span.from.top, width: 0, height: span.to.bottom - span.from.top }
    const printed = drawn.filter(({ subject }) => !('component' in subject && own.has(subject.component)))
    return barPlace(
      part,
      words,
      { aligns: open.aligned !== null, font: fontIn(open) !== null },
      { printed, beside: [...numbers, ...edges.boxes(page)], page, sheet, scale },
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

  const seen = loaded === null || ends.length === 0 ? loaded : { ...loaded, boxes: drawn }
  return {
    over,
    press,
    gripped: () => onGrip.current,
    dragged: () => ended.current,
    drawing: whites.active || edges.active,
    near,
    loaded: seen,
    printedAt: whites.printedAt,
    tag,
    hover,
  }
}
