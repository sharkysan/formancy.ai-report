/**
 * "What should stand here?" (0136): the few things an office puts on a
 * page, each by what it is to them, at the place that was pressed. The
 * arrows go from one to the next, Escape closes it, and what else there is
 * is where the template is built, which it says.
 */
import { Fragment, useEffect, useId, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, ReactElement } from 'react'
import type { PageKind } from '@formancy/report-builder-core'
import type { StudioMessage } from '../text/en.js'
import { useStudioText } from '../text/text.js'
import type { Arranging } from './arranging.js'
import { SPACE } from './glyphs.js'

const CALLED: { readonly [K in PageKind]: StudioMessage } = {
  text: 'place.text',
  image: 'place.image',
  line: 'place.line',
  signingPlace: 'place.signingPlace',
  qrCode: 'place.qrCode',
  chart: 'place.chart',
  table: 'place.table',
  pageBreak: 'place.pageBreak',
}

export function Glyph({ path }: { readonly path: string }): ReactElement {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d={path} />
    </svg>
  )
}

export function InsertChoice({
  arranging,
  place,
  space,
  open = false,
  close,
  inserted,
}: {
  readonly arranging: Arranging
  readonly place: number
  /** Makes room there, in millimetres somebody types: the white that is there made taller; undefined where nothing stands under the place. */
  readonly space?: (() => void) | undefined
  /** Whether it stands open of itself, and takes no keyboard as it is drawn: on a page with nothing on it. */
  readonly open?: boolean
  /** Closes it; `back` where the keyboard is to go where it came from. */
  readonly close: (back: boolean) => void
  /** Something new stands there now: its id, null for a picture, whose file came first. */
  readonly inserted: (id: string | null) => void
}): ReactElement {
  const { t } = useStudioText()
  const heading = useId()
  // Which may stand here is asked of the report once, and not at every key.
  const offers = useMemo(() => arranging.offers(place), [arranging, place])
  const box = useRef<HTMLDivElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const [why, setWhy] = useState<string | null>(null)
  /** The kind the pointer or the keyboard is on that cannot stand here: why is said before it is pressed. */
  const [grey, setGrey] = useState<PageKind | null>(null)
  const said = useId()
  const reason = useRef<HTMLElement>(null)
  const cannot = offers.find(({ kind }) => kind === grey)?.unavailable ?? null
  useEffect(() => {
    if (cannot !== null) reason.current?.scrollIntoView?.({ block: 'nearest' })
  }, [cannot])
  const items = (): HTMLButtonElement[] => [...(box.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [])]
  useEffect(() => {
    if (open) return
    items()[0]?.focus({ preventScroll: true })
    box.current?.scrollIntoView?.({ block: 'nearest' })
  }, [open])
  // Pressed anywhere else it goes, and Escape closes it wherever the keyboard is: a page that took the keyboard from it left it standing.
  const closing = useRef(close)
  useEffect(() => {
    closing.current = close
  })
  useEffect(() => {
    if (open) return undefined
    const press = (event: PointerEvent): void => {
      const { target } = event
      // Its own button closes it by itself.
      if (target instanceof Element && !box.current?.contains(target) && target.closest('[aria-expanded="true"]') === null) closing.current(false)
    }
    const key = (event: globalThis.KeyboardEvent): void => {
      if (event.key === 'Escape' && !box.current?.contains(document.activeElement)) closing.current(true)
    }
    document.addEventListener('pointerdown', press)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', press)
      document.removeEventListener('keydown', key)
    }
  }, [open])
  const keys = (event: KeyboardEvent<HTMLElement>): void => {
    if (event.key === 'Escape') {
      event.stopPropagation()
      close(true)
      return
    }
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      // Into the other of the two columns, to what stands level.
      const from = document.activeElement as HTMLElement
      const other = items().filter(({ offsetLeft }) => (event.key === 'ArrowRight' ? offsetLeft > from.offsetLeft : offsetLeft < from.offsetLeft))
      const level = other.toSorted((one, two) => Math.abs(one.offsetTop - from.offsetTop) - Math.abs(two.offsetTop - from.offsetTop))[0]
      event.preventDefault()
      level?.focus()
      return
    }
    const step = { ArrowDown: 1, ArrowUp: -1, Home: -Infinity, End: Infinity }[event.key]
    if (step === undefined) return
    event.preventDefault()
    const all = items()
    const at = all.indexOf(document.activeElement as HTMLButtonElement)
    const to = Number.isFinite(step) ? (at + step + all.length) % all.length : step < 0 ? 0 : all.length - 1
    all[to]?.focus()
  }
  const choose = (kind: PageKind): void => {
    if (kind === 'image') {
      file.current?.click()
      return
    }
    const outcome = arranging.insert(kind, place)
    if ('why' in outcome) setWhy(outcome.why)
    else inserted(outcome.id)
  }
  return (
    <div
      ref={box}
      className="paper-choice"
      onKeyDown={keys}
      onClick={(event) => event.stopPropagation()}
      onBlur={(event) => {
        // Left for somewhere else on the page; for nothing at all, it is the file chooser's, or another window's.
        if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) close(false)
      }}
    >
      <p id={heading}>{t('place.what')}</p>
      <div role="menu" aria-labelledby={heading}>
        {offers.map(({ kind, icon, unavailable }, index) => (
          <Fragment key={kind}>
            <button
              type="button"
              role="menuitem"
              tabIndex={open && index === 0 ? 0 : -1}
              aria-disabled={unavailable === undefined ? undefined : true}
              aria-describedby={kind === grey && cannot !== null ? said : undefined}
              onFocus={() => setGrey(kind)}
              onPointerEnter={() => setGrey(kind)}
              onClick={(event) => {
                // The second half of a double click on the page, which opened this under the pointer, chooses nothing.
                if (event.detail > 1) return
                if (unavailable === undefined) choose(kind)
                else setGrey(kind)
              }}
            >
              <Glyph path={icon} />
              {t(CALLED[kind])}
            </button>
            {kind !== 'line' || space === undefined ? null : (
              <button type="button" role="menuitem" tabIndex={-1} onClick={(event) => (event.detail > 1 ? undefined : space())}>
                <Glyph path={SPACE} />
                {t('place.spacer')}
              </button>
            )}
          </Fragment>
        ))}
      </div>
      {why !== null ? (
        <small role="alert" data-severity="error">
          {why}
        </small>
      ) : (
        <small ref={reason} id={said} data-why={cannot === null ? undefined : 'true'}>
          {cannot ?? t('place.elsewhere')}
        </small>
      )}
      <input
        ref={file}
        type="file"
        hidden
        accept={arranging.accept}
        onChange={(event) => {
          const chosen = event.currentTarget.files?.[0]
          event.currentTarget.value = ''
          if (chosen === undefined) return
          void arranging
            .put(chosen, place)
            .then((refused) =>
              refused === null ? inserted(null) : setWhy(/\.svg$/i.test(chosen.name) ? `${refused.why} ${t('picture.tryPng')}` : refused.why),
            )
        }}
      />
    </div>
  )
}
