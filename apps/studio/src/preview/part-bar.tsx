/**
 * The small bar at the part that is open on the page (0136): a grip, up,
 * down and off the page. In words where they cover nothing the page prints,
 * in signs where only those do, and else in the page's margin, one sign
 * under another.
 */
import type { CSSProperties, ReactElement } from 'react'
import type { DrawnBox } from '@formancy/report-render-pdf/browser'
import { barAt } from './page-places.js'
import type { Rect, Sheet } from './page-places.js'
import type { Movable } from '../questions/arranging.js'
import { sizeStep } from '@formancy/report-builder-core'
import type { FontChange, TextFont } from '@formancy/report-builder-core'
import { ALIGNMENTS } from '@formancy/report-spec'
import type { Alignment } from '@formancy/report-spec'
import { ALIGN, BIN, DOWN, GRIP, UP } from '../questions/glyphs.js'
import { Glyph } from '../questions/insert-choice.js'
import { useStudioText } from '../text/text.js'

/** The bar, in CSS pixels: how tall it is, and how wide its words make it, a little over what they take, so that it is never found room it overflows. */
const BAR = { height: 36, sign: 46, letter: 8 }
/** And of signs alone: how tall it is, how wide each, and how clear of the words it stands, in points. */
const SIGNS = { height: 30, width: 29, air: 2 }
/** One sign's height in the margin. */
const ONE = 29

/** How the bar is drawn, and where on its page. */
export interface BarPlace {
  readonly form: 'words' | 'signs' | 'margin'
  readonly style: CSSProperties
  /** Whether the numbers in the margin have room beside it; else they are there one at a time. */
  readonly beside: boolean
}

/** Three more signs, for where the part stands in the room it has, and three for how its text is written. */
const ALIGNS = 3
const FONT = 3

/** Where the bar of `words` stands at `part` of `page`, clear of what the page has `printed` and of `beside`, the numbers in its margin, all of it in points. */
export function barPlace(
  part: Rect,
  words: readonly string[],
  { aligns, font }: { readonly aligns: boolean; readonly font: boolean },
  { printed, beside, page, sheet, scale }: { printed: readonly DrawnBox[]; beside: readonly Rect[]; page: number; sheet: Sheet; scale: number },
): BarPlace {
  const taken = [...printed, ...beside.map((box): DrawnBox => ({ subject: { component: '' }, page, depth: 0, box }))]
  const more = (aligns ? ALIGNS : 0) + (font ? FONT : 0)
  const forms = [
    { form: 'words', width: BAR.height + more * SIGNS.width + words.reduce((sum, word) => sum + BAR.sign + word.length * BAR.letter, 0), height: BAR.height },
    { form: 'signs', width: (words.length + 1 + more) * SIGNS.width, height: SIGNS.height, air: SIGNS.air },
  ] as const
  for (const { form, width, height, ...clear } of forms) {
    const found = barAt(part, { width: width / scale, height: height / scale }, taken, page, sheet, clear)
    if (found !== null) return { form, style: { left: `${String(found.left * scale)}px`, top: `${String(found.top * scale)}px` }, beside: true }
  }
  // Between the numbers over and under a part that is tall enough, and else in their place.
  const middle = part.top + part.height / 2
  const top = Math.max(part.top, ...beside.filter((number) => number.top < middle).map((number) => number.top + number.height + 2))
  const next = Math.min(sheet.height, ...beside.filter((number) => number.top >= middle).map((number) => number.top))
  const room = top + ((words.length + 1 + more) * ONE) / scale <= next
  return { form: 'margin', style: { right: '4px', top: `${String((room ? top : part.top) * scale)}px` }, beside: room }
}

/** What is said on the bar, in its order. */
export const useBarWords = (): readonly [up: string, down: string, remove: string] => {
  const { t } = useStudioText()
  return [t('part.up'), t('part.down'), t('part.remove')]
}

export function PartBar({
  open,
  place: { form, style },
  font = null,
  move,
  align,
  write,
  remove,
  take,
}: {
  readonly open: Movable
  readonly place: BarPlace
  readonly move: (place: number) => void
  readonly align: (align: Alignment) => void
  /** How the text of it that is asked about is written (0145), and changing that. */
  readonly font?: TextFont | null
  readonly write: (change: FontChange) => void
  readonly remove: () => void
  /** The part is taken by its grip, at a point of the window. */
  readonly take: (start: { readonly x: number; readonly y: number }) => void
}): ReactElement {
  const { t } = useStudioText()
  const [up, down, off] = useBarWords()
  const alone = form !== 'words'
  const act = (label: string, path: string, run: (() => void) | null): ReactElement => (
    <button
      type="button"
      aria-label={alone ? label : undefined}
      title={alone ? label : undefined}
      aria-disabled={run === null ? true : undefined}
      onClick={(event) => {
        event.stopPropagation()
        run?.()
      }}
    >
      <Glyph path={path} />
      {alone ? null : label}
    </button>
  )

  /** A letter for a sign, as every word processor has it. */
  const sign = (label: string, letter: ReactElement, run: (() => void) | null, pressed?: boolean): ReactElement => (
    <button
      key={label}
      type="button"
      className="paper-align paper-letter"
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      aria-disabled={run === null ? true : undefined}
      onClick={(event) => {
        event.stopPropagation()
        run?.()
      }}
    >
      {letter}
    </button>
  )
  return (
    <div
      role="group"
      aria-label={t('part.bar', { name: open.name })}
      className="paper-bar"
      data-form={form}
      style={style}
      onClick={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
    >
      <span
        className="paper-grip"
        title={t('part.drag')}
        onPointerDown={(event) => {
          if (event.button !== 0) return
          event.preventDefault()
          event.stopPropagation()
          take({ x: event.clientX, y: event.clientY })
        }}
      >
        <Glyph path={GRIP} />
      </span>
      {act(up, UP, open.up === null ? null : () => move(open.up ?? 0))}
      {act(down, DOWN, open.down === null ? null : () => move(open.down ?? 0))}
      {open.aligned === null
        ? null
        : ALIGNMENTS.map((each) => (
            <button
              key={each}
              type="button"
              className="paper-align"
              aria-label={t(`align.${each}`)}
              title={t(`align.${each}`)}
              aria-pressed={open.aligned === each}
              onClick={(event) => {
                event.stopPropagation()
                align(each)
              }}
            >
              <Glyph path={ALIGN[each]} />
            </button>
          ))}
      {font === null ? null : (
        <>
          {[false, true].map((larger) => {
            const to = sizeStep(font.size, larger)
            return sign(
              t(larger ? 'font.larger' : 'font.smaller'),
              <span data-large={larger ? 'true' : undefined}>A</span>,
              to === undefined ? null : () => write({ size: to }),
            )
          })}
          {sign(t('font.bold'), <b>{t('font.boldSign')}</b>, () => write({ bold: !font.bold }), font.bold)}
        </>
      )}
      {act(alone && open.holds.length > 1 ? t('part.removeAll') : off, BIN, remove)}
    </div>
  )
}
