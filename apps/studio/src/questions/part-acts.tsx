/**
 * What can be done with a part as a whole, under what it asks (0136): its
 * space over and under it in millimetres (0137), up, down, something new
 * below it, and off the page. The same acts the page
 * has, for the keyboard, and for a phone, where the page is under the list
 * and too small to be worked on.
 */
import { useId, useRef, useState } from 'react'
import type { ReactElement } from 'react'
import { ALIGNMENTS, ptToMm } from '@formancy/report-spec'
import type { PageWhite } from '@formancy/report-builder-core'
import { focusWhenDrawn } from '../focus.js'
import { useStudioText } from '../text/text.js'
import type { Arranging, Movable } from './arranging.js'
import { Glyph, InsertChoice } from './insert-choice.js'
import { ALIGN, BELOW, BESIDE, BIN, DOWN, UP } from './glyphs.js'
import { Measure, roomier } from './measure.js'

/** The keyboard on what is new in the list: its words, all of them chosen, or where it has none, its name; then `there`. */
export function toNew(there?: () => void): void {
  // Drawn by the next frame: until then the part that was open before is.
  requestAnimationFrame(() =>
    focusWhenDrawn(() => {
      const part = document.querySelector('.part[data-open="true"]')
      const words = part?.querySelector<HTMLElement>('[role="textbox"]')
      // What has no sentence begins with its first question: where a code leads, what a chart shows, a table's first tick.
      const first = part?.querySelector<HTMLInputElement | HTMLSelectElement>('.asked :is(input, select, textarea)')
      if (part !== null) {
        queueMicrotask(() => {
          if (words != null) document.getSelection()?.selectAllChildren(words)
          else if (first instanceof HTMLInputElement && first.type === 'text') first.select()
          there?.()
        })
      }
      return words ?? first ?? part?.querySelector<HTMLElement>('h3 > button') ?? null
    }),
  )
}

/** The keyboard on the part that stands where the one at `at` stood, or on the last: what was pressed is gone with it. */
function toNeighbour(at: number): void {
  requestAnimationFrame(() =>
    focusWhenDrawn(() => {
      const names = [...document.querySelectorAll<HTMLElement>('.parts > .part h3 > button')]
      return names[Math.min(at, names.length - 1)] ?? document.querySelector<HTMLElement>('.parts-none [role="menuitem"]')
    }),
  )
}

/** The space over and under a part, each the page's own white and said by what it is to the part. */
function Spaces({
  arranging,
  part,
  begun,
  ended,
}: {
  readonly arranging: Arranging
  readonly part: Movable
  /** Whether the space under it is about to be made taller. */
  readonly begun: boolean
  readonly ended: () => void
}): ReactElement | null {
  const { t } = useStudioText()
  const id = useId()
  const ask = (white: PageWhite | null, called: string, begins = false): ReactElement | null => {
    if (white === null) return null
    const millimetres = ptToMm(white.height)
    return (
      <div onBlur={begins ? ended : undefined}>
        <label htmlFor={`${id}-${white.key}`}>{called}</label>
        <Measure
          key={begins ? 'begun' : 'now'}
          id={`${id}-${white.key}`}
          millimetres={millimetres}
          begin={begins ? roomier(millimetres) : undefined}
          set={(to) => arranging.space(white.key, to)}
        />
      </div>
    )
  }
  if (part.own !== null) return <div className="part-spaces">{ask(part.own, t('space.own'))}</div>
  if (part.over === null && part.under === null && part.width === null && !part.byWindow) return null
  const last = arranging.blocks.at(-1) === part.block
  return (
    <div className="part-spaces">
      {ask(part.over, t(part.over?.edge === true ? 'space.edge' : 'space.over'))}
      {ask(part.under, t('space.under'), begun)}
      {part.width === null ? null : (
        <div className="part-width">
          <label htmlFor={`${id}-width`}>{t('row.width')}</label>
          <Measure id={`${id}-width`} millimetres={part.width.millimetres} set={part.width.set} />
        </div>
      )}
      {part.byWindow ? <p>{t('space.window')}</p> : null}
      {last && arranging.report.paymentPart !== undefined ? <p>{t('space.slip')}</p> : null}
    </div>
  )
}

/** Left, middle and right, for what has room beside it. */
function Aligns({ arranging, part }: { readonly arranging: Arranging; readonly part: Movable }): ReactElement | null {
  const { t } = useStudioText()
  if (part.aligned === null) return null
  return (
    <div role="group" aria-label={t('align.of', { name: part.name })} className="part-aligns">
      <span aria-hidden="true">{t('align.which')}</span>
      {ALIGNMENTS.map((align) => (
        <button key={align} type="button" className="tool" aria-pressed={part.aligned === align} onClick={() => arranging.align(part.key, align)}>
          <Glyph path={ALIGN[align]} />
          {t(`align.${align}`)}
        </button>
      ))}
    </div>
  )
}

/** Putting it beside the part over or under it, where the report takes it there: with a mouse it is pulled. */
function Besides({ arranging, part }: { readonly arranging: Arranging; readonly part: Movable }): ReactElement | null {
  const { t } = useStudioText()
  const at = arranging.blocks.indexOf(part.block)
  if (part.inRow || part.own !== null) return null
  const beside = [arranging.blocks[at - 1]?.parts.at(-1), arranging.blocks[at + 1]?.parts[0]].flatMap((to) =>
    to === undefined || arranging.notBeside(part.key, to.key) !== null ? [] : [to],
  )
  return beside.length === 0 ? null : (
    <>
      {beside.map((to) => (
        <button
          key={to.key}
          type="button"
          className="tool"
          onClick={({ nativeEvent }) => {
            arranging.beside(part.key, to.key, 'right')
            // The button goes with the part being by itself: the keyboard is on what there is to say next. A finger's comes up
            // over half the page for a field, and nobody asked for it.
            const touched = nativeEvent instanceof PointerEvent && nativeEvent.pointerType === 'touch'
            requestAnimationFrame(() => focusWhenDrawn(() => document.querySelector<HTMLElement>(touched ? '.part[data-open] h3 button' : '.part-width input')))
          }}
        >
          <Glyph path={BESIDE} />
          {t('beside.put', { name: to.name })}
        </button>
      ))}
    </>
  )
}

export function PartActs({ arranging, part }: { readonly arranging: Arranging; readonly part: Movable }): ReactElement {
  const { t } = useStudioText()
  const id = useId()
  const [choosing, setChoosing] = useState(false)
  const [spacing, setSpacing] = useState(false)
  const below = useRef<HTMLButtonElement>(null)
  const at = arranging.blocks.indexOf(part.block)
  /** Why an arrow does nothing here, where an envelope's window is why (0141). */
  const stays = part.inWindow ? t('part.inWindow') : part.crowds ? t('part.crowds') : null
  return (
    <div className="part-acts">
      <Spaces arranging={arranging} part={part} begun={spacing} ended={() => setSpacing(false)} />
      <Aligns arranging={arranging} part={part} />
      <div role="group" aria-label={t('part.acts', { name: part.name })}>
        <button
          type="button"
          className="tool"
          aria-disabled={part.up === null ? true : undefined}
          aria-describedby={stays === null ? undefined : `${id}-stays`}
          onClick={() => (part.up === null ? undefined : arranging.move(part.key, part.up))}
        >
          <Glyph path={UP} />
          {t('part.up')}
        </button>
        <button
          type="button"
          className="tool"
          aria-disabled={part.down === null ? true : undefined}
          aria-describedby={part.inWindow ? `${id}-stays` : undefined}
          onClick={() => (part.down === null ? undefined : arranging.move(part.key, part.down))}
        >
          <Glyph path={DOWN} />
          {t('part.down')}
        </button>
        <button ref={below} type="button" className="tool" aria-expanded={choosing} onClick={() => setChoosing(!choosing)}>
          <Glyph path={BELOW} />
          {t('part.below')}
        </button>
        <Besides arranging={arranging} part={part} />
        <button
          type="button"
          className="tool"
          onClick={(event) => {
            const own = event.currentTarget.closest('.part')
            const at = [...document.querySelectorAll('.parts > .part')].indexOf(own as Element)
            arranging.remove(part.key)
            toNeighbour(at)
          }}
        >
          <Glyph path={BIN} />
          {t('part.remove')}
        </button>
      </div>
      {stays === null ? null : (
        <small id={`${id}-stays`} className="part-stays">
          {stays}
        </small>
      )}
      {!choosing ? null : (
        <InsertChoice
          arranging={arranging}
          place={at + 1}
          space={
            part.under === null
              ? undefined
              : () => {
                  setChoosing(false)
                  setSpacing(true)
                }
          }
          close={(back) => {
            setChoosing(false)
            if (back) below.current?.focus()
          }}
          inserted={() => {
            setChoosing(false)
            toNew()
          }}
        />
      )}
    </div>
  )
}
