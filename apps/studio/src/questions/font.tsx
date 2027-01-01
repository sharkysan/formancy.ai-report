/**
 * How a text is written (0145): its size, bold, italic and its colour, under
 * its words, for that text alone. The size goes through those a word
 * processor offers, a press at a time, and takes any other typed; Enter and
 * leaving it take what stands there, and Escape gives back what was.
 */
import { useEffect, useId, useRef, useState } from 'react'
import type { ReactElement } from 'react'
import { editorText, fontOf, isPale, sizeStep } from '@formancy/report-builder-core'
import type { FontChange, ReportEditor, TextFont } from '@formancy/report-builder-core'
import type { ReportDefinition } from '@formancy/report-spec'
import type { ListedFont } from '../faces/listed.js'
import { useStudioText } from '../text/text.js'
import { BlockFace } from './block-face.js'
import { called } from './colours.js'
import type { Offer } from './colours.js'

/** A size as somebody types it, with a point or a comma; NaN for what is none. */
const sizeOf = (typed: string): number => (/^\s*\d+(?:[.,]\d*)?\s*$/.test(typed) ? Number(typed.replace(',', '.')) : Number.NaN)

/** What Ctrl+B or Ctrl+I, or the Mac's own, changes of a text written as `now`; null for any other key. */
export function fontKey(
  { key, ctrlKey, metaKey, altKey, shiftKey }: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'>,
  now: TextFont | null,
): FontChange | null {
  if (now === null || altKey || shiftKey || ctrlKey === metaKey) return null
  const pressed = key.toLowerCase()
  return pressed === 'b' ? { bold: !now.bold } : pressed === 'i' ? { italic: !now.italic } : null
}

export function Font({
  editor,
  report,
  id,
  name,
  others,
  offers,
  listed,
  keepFont,
  now,
  trialOf,
  ownFace,
}: {
  readonly editor: ReportEditor
  readonly report: ReportDefinition
  readonly id: string
  readonly name: string
  /** The other texts of its part: it says then that it is this one's alone, and may be taken for them. */
  readonly others: readonly string[]
  readonly offers: readonly Offer[]
  readonly listed: readonly ListedFont[]
  readonly keepFont: (digest: string, bytes: Uint8Array) => void
  readonly now: () => ReportDefinition
  readonly trialOf?: ((report: ReportDefinition) => Promise<'printed' | 'missing-character' | 'unprinted'>) | undefined
  readonly ownFace: () => Promise<Uint8Array | undefined>
}): ReactElement | null {
  const { t, locale } = useStudioText()
  const box = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const [why, setWhy] = useState<string | null>(null)
  const picker = useRef<HTMLInputElement>(null)
  const font = fontOf(report, id)
  const change = (to: FontChange): string | null => {
    const outcome = editor.dispatch({ type: 'setFont', id, change: to })
    return outcome.ok ? null : outcome.message
  }
  // The browser's own chooser tells of every colour passed on the way: taken is the one it is closed with, one step to undo.
  const chosen = useRef(change)
  const color = font?.color
  useEffect(() => {
    chosen.current = change
  })
  // Given what the text has, whatever changed it: the box stays the one the keyboard is in.
  useEffect(() => {
    if (picker.current !== null && color !== undefined) picker.current.value = color
  }, [color])
  useEffect(() => {
    const input = picker.current
    const take = (): void => void chosen.current({ color: input?.value ?? '' })
    input?.addEventListener('change', take)
    return () => input?.removeEventListener('change', take)
  }, [])
  if (font === null) return null

  const shown = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(font.size)
  const take = (): void => {
    if (draft === null) return
    const size = sizeOf(draft)
    const refused = draft.trim() === '' || draft === shown ? null : Number.isNaN(size) ? editorText(locale)('input.number') : change({ size })
    setWhy(refused)
    if (refused === null) setDraft(null)
  }
  const step = (larger: boolean): void => {
    const to = sizeStep(font.size, larger)
    setDraft(null)
    setWhy(null)
    if (to !== undefined) change({ size: to })
  }
  const stepper = (larger: boolean): ReactElement => (
    <button
      type="button"
      aria-label={t(larger ? 'font.larger' : 'font.smaller')}
      title={t(larger ? 'font.larger' : 'font.smaller')}
      aria-disabled={sizeStep(font.size, larger) === undefined ? true : undefined}
      onClick={() => step(larger)}
    >
      <span aria-hidden="true" data-large={larger ? 'true' : undefined}>
        A
      </span>
    </button>
  )
  const alike = others.every((other) => {
    const theirs = fontOf(report, other)
    return theirs !== null && theirs.size === font.size && theirs.bold === font.bold && theirs.italic === font.italic && theirs.color === font.color
  })
  const own = offers.some(({ color }) => color === font.color)
  const says = ({ color, ofLogo }: Offer): string => (ofLogo ? t('colour.ofLogo', { colour: t(called(color)) }) : t(called(color)))
  return (
    <div role="group" aria-label={t('font.of', { name })} className="font">
      <span aria-hidden="true">{t('font')}</span>
      <BlockFace editor={editor} report={report} id={id} now={now} listed={listed} keepFont={keepFont} trialOf={trialOf} ownFace={ownFace} />
      <div className="font-row">
        <span className="font-size">
          {stepper(false)}
          <input
            type="text"
            inputMode="decimal"
            autoComplete="off"
            aria-label={t('font.size')}
            aria-invalid={why === null ? undefined : true}
            aria-describedby={why === null ? undefined : box}
            value={draft ?? shown}
            onChange={(event) => {
              setDraft(event.target.value)
              setWhy(null)
            }}
            onBlur={take}
            onFocus={(event) => event.currentTarget.select()}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                take()
              } else if (event.key === 'Escape') {
                event.stopPropagation()
                setDraft(null)
                setWhy(null)
              } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
                event.preventDefault()
                step(event.key === 'ArrowUp')
              }
            }}
          />
          {stepper(true)}
        </span>
        <button type="button" className="tool" aria-pressed={font.bold} onClick={() => change({ bold: !font.bold })}>
          <b aria-hidden="true">{t('font.boldSign')}</b>
          {t('font.bold')}
        </button>
        <button type="button" className="tool" aria-pressed={font.italic} onClick={() => change({ italic: !font.italic })}>
          <i aria-hidden="true">{t('font.italicSign')}</i>
          {t('font.italic')}
        </button>
      </div>
      {why === null ? null : (
        <small role="alert" id={box}>
          {why}
        </small>
      )}
      <div className="font-row">
        {offers.map((offer) => (
          <button
            key={offer.color}
            type="button"
            className="font-colour"
            aria-label={says(offer)}
            title={says(offer)}
            aria-pressed={offer.color === font.color}
            onClick={() => change({ color: offer.color })}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <circle cx="12" cy="12" r="12" fill={offer.color} />
            </svg>
          </button>
        ))}
        <label className="tool font-other" data-pressed={own ? undefined : 'true'}>
          {own ? null : (
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <circle cx="12" cy="12" r="11" fill={font.color} stroke="currentColor" />
            </svg>
          )}
          {t('font.other')}
          <input ref={picker} type="color" defaultValue={font.color} />
        </label>
      </div>
      {isPale(font.color) ? <small className="font-pale">{t('font.pale')}</small> : null}
      {others.length === 0 ? null : (
        <div className="font-row font-alone">
          <small>{t('font.alone')}</small>
          <button
            type="button"
            className="tool"
            aria-disabled={alike ? true : undefined}
            onClick={() => (alike ? undefined : void editor.dispatch({ type: 'copyFont', id, to: others }))}
          >
            {t('font.toAll')}
          </button>
        </div>
      )}
    </div>
  )
}
