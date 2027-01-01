/**
 * What can be done with a part of every page (0153): up, down, something
 * new below it, and off the head or the foot. Down at the last of the
 * head, and up at the first of the foot, stay there.
 */
import { useId, useRef, useState } from 'react'
import type { ReactElement } from 'react'
import type { EditorState, PagePart, ReportEditor, RunningRegion } from '@formancy/report-builder-core'
import { runningMoves } from '@formancy/report-builder-core'
import type { ReportDefinition } from '@formancy/report-spec'
import { focusWhenDrawn } from '../focus.js'
import { useStudioText } from '../text/text.js'
import { Glyph } from './insert-choice.js'
import { BELOW, BIN, DOWN, UP } from './glyphs.js'
import { toNew } from './part-acts.js'
import { RunningChoice } from './running-choice.js'

export function RunningActs({
  editor,
  state,
  report,
  part,
  region,
}: {
  readonly editor: ReportEditor
  readonly state: EditorState
  readonly report: ReportDefinition
  readonly part: PagePart
  readonly region: RunningRegion
}): ReactElement {
  const { t } = useStudioText()
  const [choosing, setChoosing] = useState(false)
  const below = useRef<HTMLButtonElement>(null)
  const moves = runningMoves(state, part.key)
  const id = useId()
  return (
    <div className="part-acts">
      <div role="group" aria-label={t('part.acts', { name: part.name })}>
        <button
          type="button"
          className="tool"
          aria-disabled={moves?.up == null ? true : undefined}
          onClick={() => (moves?.up == null ? undefined : editor.dispatch({ type: 'moveOnRunning', key: part.key, place: moves.up }))}
        >
          <Glyph path={UP} />
          {t('part.up')}
        </button>
        <button
          type="button"
          className="tool"
          aria-disabled={moves?.down == null ? true : undefined}
          onClick={() => (moves?.down == null ? undefined : editor.dispatch({ type: 'moveOnRunning', key: part.key, place: moves.down }))}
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
          onClick={() => {
            editor.dispatch({ type: 'removeFromRunning', key: part.key })
          }}
        >
          <Glyph path={BIN} />
          {t('part.remove')}
        </button>
      </div>
      <small id={id} className="part-stays">
        {t('running.stays')}
      </small>
      {!choosing ? null : (
        <RunningChoice
          editor={editor}
          state={state}
          report={report}
          region={region}
          place={(moves?.at ?? 0) + 1}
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

/** The keyboard on a part after one is taken off. */
export function afterRemoved(): void {
  requestAnimationFrame(() => focusWhenDrawn(() => document.querySelector<HTMLElement>('.part[data-open="true"] h3 > button, .parts-title')))
}
