/**
 * "Window in the C5 envelope" (0141), asked of the customer's address as an
 * office thinks of it: none, at the left or at the right, and never a
 * millimetre. What it brings with it is report-builder-core's; what cannot
 * be chosen says why, and what to do, under the buttons.
 */
import { useId, useLayoutEffect, useRef } from 'react'
import type { ReactElement } from 'react'
import { editorText } from '@formancy/report-builder-core'
import type { PagePart, ReportEditor, WindowQuestion } from '@formancy/report-builder-core'
import { useStudioText } from '../text/text.js'

const SIDES = [null, 'left', 'right'] as const

export function EnvelopeWindow({
  editor,
  part,
  asked,
  crowded,
  labelled,
}: {
  readonly editor: ReportEditor
  readonly part: PagePart
  readonly asked: WindowQuestion
  /** Whether the page is not printed for what stands over it. */
  readonly crowded: boolean
  /** Whether the page shown has a label over it that the final one has not. */
  readonly labelled: boolean
}): ReactElement {
  const { t, locale } = useStudioText()
  const id = useId()
  const words = editorText(locale)
  const group = useRef<HTMLDivElement>(null)
  /** Where the buttons were as one was pressed: what stood under the address goes over it in the list, and they went out of sight. */
  const pressed = useRef<number | null>(null)
  useLayoutEffect(() => {
    const [own, was] = [group.current, pressed.current]
    pressed.current = null
    if (own === null || was === null) return
    const by = own.getBoundingClientRect().top - was
    const list = own.closest('.questions-list')
    if (list !== null && list.scrollHeight > list.clientHeight + 1) list.scrollTop += by
    else if (by !== 0) window.scrollBy(0, by)
  }, [asked.side])
  const whyNot = (side: (typeof SIDES)[number]) => (side === null || side === asked.side ? null : asked[side])
  // One reason for both is said once.
  const reasons = [...new Set(SIDES.map(whyNot))].filter((why) => why !== null)
  return (
    <div className="part-window" ref={group}>
      <p id={`${id}-of`}>{t('window.which')}</p>
      <div role="group" aria-labelledby={`${id}-of`} className="part-aligns">
        {SIDES.map((side) => {
          const why = whyNot(side)
          return (
            <button
              key={side ?? 'none'}
              type="button"
              className="tool"
              aria-pressed={asked.side === side}
              aria-disabled={why === null ? undefined : true}
              aria-describedby={why === null ? undefined : `${id}-${why}`}
              onClick={() => {
                if (asked.side === side) return
                pressed.current = group.current?.getBoundingClientRect().top ?? null
                editor.dispatch({ type: 'setWindow', key: part.key, side })
              }}
            >
              {t(side === null ? 'window.none' : `window.${side}`)}
            </button>
          )
        })}
      </div>
      {reasons.map((why) => (
        <small key={why} id={`${id}-${why}`}>
          {words(why)}
        </small>
      ))}
      {crowded ? (
        <p className="wrong" data-severity="error">
          {words('window.over')}
        </p>
      ) : asked.side === null ? null : (
        <small>{t(asked.seen ? 'window.seen' : labelled ? 'window.final' : 'window.says')}</small>
      )}
      {asked.smaller === null ? null : (
        <button
          type="button"
          className="tool"
          onClick={() => {
            if (asked.smaller === null) return
            editor.dispatch({ type: 'resizeImage', id: asked.smaller.id, larger: false })
            // Small enough, the button goes, and took the keyboard with it.
            requestAnimationFrame(() => {
              if (document.activeElement === document.body) group.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus()
            })
          }}
        >
          {t('window.smaller', { name: asked.smaller.name })}
        </button>
      )}
    </div>
  )
}
