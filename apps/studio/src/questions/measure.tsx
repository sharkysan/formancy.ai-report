/**
 * A white's height as a number to type, in millimetres (0137): on the page
 * beside the white itself, and in the list under the part. The arrows go a
 * millimetre up and down, Enter and leaving it take what stands there, and
 * Escape gives back what was. What is typed is told as it is typed, so that
 * the page moves with it; what is no number is taken for none.
 */
import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent, ReactElement } from 'react'
import { editorText } from '@formancy/report-builder-core'
import { useStudioText } from '../text/text.js'

/** What "Spacing" chosen at a place makes of the white there, `millimetres` tall now, for somebody to type another number over. */
export const roomier = (millimetres: number): number => Math.round(millimetres) + 5

/** What somebody typed, in millimetres; null where it is no measure. Comma or point, with its unit or without, and centimetres where they are said. */
export function measureOf(typed: string): number | null {
  const [, number, unit] = /^\s*(\d+(?:[.,]\d*)?)\s*(mm|cm)?\s*$/i.exec(typed) ?? []
  return number === undefined ? null : Number(number.replace(',', '.')) * (unit?.toLowerCase() === 'cm' ? 10 : 1)
}

/** `millimetres` as it is written, to a tenth. */
export const measured = (millimetres: number, locale: string): string => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(millimetres)

export function Measure({
  millimetres,
  label,
  id,
  begin,
  note: says = null,
  typing,
  set,
  leave,
}: {
  /** How tall it is now. */
  readonly millimetres: number
  /** What it is called, where nothing seen names it. */
  readonly label?: string
  readonly id?: string
  /** What it opens with, chosen whole and not taken yet; it takes the keyboard. */
  readonly begin?: number | undefined
  /** What comes of what is typed, said under it. */
  readonly note?: string | null
  /** Told of what is being typed; null once it is nothing, taken or given back. */
  readonly typing?: ((millimetres: number | null) => void) | undefined
  /** Takes it; why not, or null. */
  readonly set: (millimetres: number) => string | null
  /** Escape was pressed. */
  readonly leave?: (() => void) | undefined
}): ReactElement {
  const { locale } = useStudioText()
  const note = useId()
  const field = useRef<HTMLInputElement>(null)
  // Read as it is left, which Escape does before anything is drawn again.
  const now = useRef<string | null>(begin === undefined ? null : measured(begin, locale))
  const [draft, setDraft] = useState(now.current)
  const [why, setWhy] = useState<string | null>(null)
  const write = (next: string | null): void => {
    now.current = next
    setDraft(next)
    setWhy(null)
    typing?.(next === null ? null : measureOf(next))
  }
  const first = useRef(() => (begin === undefined ? undefined : typing?.(begin)))
  useEffect(() => {
    if (now.current === null) return
    field.current?.focus({ preventScroll: true })
    field.current?.select()
    first.current()
  }, [])
  const take = (): void => {
    if (now.current === null) return
    const to = measureOf(now.current)
    // Left as it was, nothing is done: a tenth typed back is no edit of the hundredth it stood for.
    const refused = to === null || measured(to, locale) === measured(millimetres, locale) ? null : set(to)
    if (refused === null) {
      now.current = null
      setDraft(null)
      if (to === null || measured(to, locale) === measured(millimetres, locale)) typing?.(null)
    } else setWhy(refused)
  }
  const keys = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Enter') {
      event.preventDefault()
      take()
      event.currentTarget.select()
    } else if (event.key === 'Escape') {
      event.stopPropagation()
      write(null)
      leave?.()
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault()
      const from = measureOf(event.currentTarget.value) ?? millimetres
      write(measured(Math.max(0, event.key === 'ArrowUp' ? Math.floor(from) + 1 : Math.ceil(from) - 1), locale))
    }
  }
  return (
    <span className="measure">
      <input
        ref={field}
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        aria-label={label}
        aria-invalid={why === null ? undefined : true}
        aria-describedby={why === null ? undefined : note}
        // Taken, there is nothing in it to undo: the keys for that are the page's.
        data-taken={draft === null ? 'true' : undefined}
        value={draft ?? measured(millimetres, locale)}
        onChange={(event) => write(event.target.value)}
        onKeyDown={keys}
        onBlur={take}
        onFocus={(event) => event.currentTarget.select()}
      />
      <span aria-hidden="true">{editorText(locale)('unit.mm')}</span>
      {says === null || why !== null ? null : <small data-note="true">{says}</small>}
      {why === null ? null : (
        <small role="alert" id={note}>
          {why}
        </small>
      )}
    </span>
  )
}
