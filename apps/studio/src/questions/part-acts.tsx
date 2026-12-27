/**
 * What can be done with a part as a whole, under what it asks (0136): up,
 * down, something new below it, and off the page. The same acts the page
 * has, for the keyboard, and for a phone, where the page is under the list
 * and too small to be worked on.
 */
import { useRef, useState } from 'react'
import type { ReactElement } from 'react'
import { focusWhenDrawn } from '../focus.js'
import { useStudioText } from '../text/text.js'
import type { Arranging, Movable } from './arranging.js'
import { Glyph, InsertChoice } from './insert-choice.js'
import { BELOW, BIN, DOWN, UP } from './glyphs.js'

/** The keyboard on what is new in the list: its words, all of them chosen, or where it has none, its name; then `there`. */
export function toNew(there?: () => void): void {
  // Drawn by the next frame: until then the part that was open before is.
  requestAnimationFrame(() =>
    focusWhenDrawn(() => {
      const part = document.querySelector('.part[data-open="true"]')
      const words = part?.querySelector<HTMLElement>('[role="textbox"]')
      if (part !== null) {
        queueMicrotask(() => {
          if (words != null) document.getSelection()?.selectAllChildren(words)
          there?.()
        })
      }
      return words ?? part?.querySelector<HTMLElement>('h3 > button') ?? null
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

export function PartActs({ arranging, part }: { readonly arranging: Arranging; readonly part: Movable }): ReactElement {
  const { t } = useStudioText()
  const [choosing, setChoosing] = useState(false)
  const below = useRef<HTMLButtonElement>(null)
  const at = arranging.blocks.indexOf(part.block)
  return (
    <div className="part-acts">
      <div role="group" aria-label={t('part.acts', { name: part.name })}>
        <button
          type="button"
          className="tool"
          aria-disabled={part.up === null ? true : undefined}
          onClick={() => (part.up === null ? undefined : arranging.move(part.key, part.up))}
        >
          <Glyph path={UP} />
          {t('part.up')}
        </button>
        <button
          type="button"
          className="tool"
          aria-disabled={part.down === null ? true : undefined}
          onClick={() => (part.down === null ? undefined : arranging.move(part.key, part.down))}
        >
          <Glyph path={DOWN} />
          {t('part.down')}
        </button>
        <button ref={below} type="button" className="tool" aria-expanded={choosing} onClick={() => setChoosing(!choosing)}>
          <Glyph path={BELOW} />
          {t('part.below')}
        </button>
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
      {!choosing ? null : (
        <InsertChoice
          arranging={arranging}
          place={at + 1}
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
