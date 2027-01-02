/**
 * What may stand at the head or the foot of every page (0153): text, a
 * picture, a line and a page number. What prints once is offered grey,
 * with the sentence that says why.
 */
import { Fragment, useEffect, useId, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, ReactElement } from 'react'
import { runningOffers } from '@formancy/report-builder-core'
import type { EditorState, ReportEditor, RunningKind, RunningRegion } from '@formancy/report-builder-core'
import type { ReportDefinition } from '@formancy/report-spec'
import type { StudioMessage } from '../text/en.js'
import { useStudioText } from '../text/text.js'
import { Glyph } from './insert-choice.js'

const CALLED: { readonly [K in RunningKind | 'table' | 'chart' | 'signingPlace' | 'pageBreak']: StudioMessage } = {
  text: 'place.text',
  image: 'place.image',
  line: 'place.line',
  pageNumber: 'place.pageNumber',
  table: 'place.table',
  chart: 'place.chart',
  signingPlace: 'place.signingPlace',
  pageBreak: 'place.pageBreak',
}

export function RunningChoice({
  editor,
  state,
  report,
  region,
  place,
  open = false,
  close,
  inserted,
}: {
  readonly editor: ReportEditor
  readonly state: EditorState
  readonly report: ReportDefinition
  readonly region: RunningRegion
  readonly place: number
  readonly open?: boolean
  readonly close: (back: boolean) => void
  readonly inserted: (id: string | null) => void
}): ReactElement {
  const { t, locale } = useStudioText()
  const heading = useId()
  const offers = useMemo(
    () =>
      runningOffers(report, state.palette, region, locale).flatMap((offer) => {
        if (offer.kind === 'image' && !state.images.store) return []
        return [{ ...offer, unavailable: offer.kind === 'image' ? (state.images.unavailable ?? offer.why) : offer.why }]
      }),
    [report, state.palette, state.images, region, locale],
  )
  const box = useRef<HTMLDivElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const [why, setWhy] = useState<string | null>(null)
  const [grey, setGrey] = useState<string | null>(null)
  const said = useId()
  const cannot = offers.find(({ kind }) => kind === grey)?.unavailable ?? null
  const items = (): HTMLButtonElement[] => [...(box.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [])]
  useEffect(() => {
    if (open) return
    items()[0]?.focus({ preventScroll: true })
    box.current?.scrollIntoView?.({ block: 'nearest' })
  }, [open])
  const closing = useRef(close)
  useEffect(() => {
    closing.current = close
  })
  useEffect(() => {
    if (open) return undefined
    const press = (event: PointerEvent): void => {
      const { target } = event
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
    const step = { ArrowDown: 1, ArrowUp: -1, Home: -Infinity, End: Infinity }[event.key]
    if (step === undefined) return
    event.preventDefault()
    const all = items()
    const at = all.indexOf(document.activeElement as HTMLButtonElement)
    const to = Number.isFinite(step) ? (at + step + all.length) % all.length : step < 0 ? 0 : all.length - 1
    all[to]?.focus()
  }
  const choose = (kind: string): void => {
    if (kind === 'image') {
      file.current?.click()
      return
    }
    const outcome = editor.dispatch({ type: 'insertOnRunning', region, kind, place })
    if (!outcome.ok) setWhy(outcome.message)
    else {
      const selected = editor.state().selection
      inserted(selected !== null && 'id' in selected ? selected.id : null)
    }
  }
  const above = region !== 'pageFooter'
  return (
    <div
      ref={box}
      className="paper-choice"
      onKeyDown={keys}
      onClick={(event) => event.stopPropagation()}
      onBlur={(event) => {
        if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) close(false)
      }}
    >
      <p id={heading}>{t(above ? 'running.whatAbove' : 'running.whatBelow')}</p>
      <div role="menu" aria-labelledby={heading}>
        {offers.map(({ kind, icon, unavailable }, index) => (
          <Fragment key={kind}>
            <button
              type="button"
              role="menuitem"
              tabIndex={open && index === 0 ? 0 : -1}
              aria-disabled={unavailable == null ? undefined : true}
              aria-describedby={kind === grey && cannot !== null ? said : undefined}
              onFocus={() => setGrey(kind)}
              onPointerEnter={() => setGrey(kind)}
              onClick={(event) => {
                if (event.detail > 1) return
                if (unavailable == null) choose(kind)
                else setGrey(kind)
              }}
            >
              <Glyph path={icon} />
              {t(CALLED[kind])}
            </button>
          </Fragment>
        ))}
      </div>
      {why !== null ? (
        <small role="alert" data-severity="error">
          {why}
        </small>
      ) : (
        <small id={said} data-why={cannot === null ? undefined : 'true'}>
          {cannot ?? t('place.onceOnly')}
        </small>
      )}
      <input
        ref={file}
        type="file"
        hidden
        accept={state.images.accept}
        onChange={(event) => {
          const chosen = event.currentTarget.files?.[0]
          event.currentTarget.value = ''
          if (chosen === undefined) return
          void editor.addImage(chosen, { region, place }).then((outcome) => (outcome.ok ? inserted(null) : setWhy(outcome.message)))
        }}
      />
    </div>
  )
}
