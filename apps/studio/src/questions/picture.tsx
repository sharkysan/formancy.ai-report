/**
 * What a picture on the page asks (0135): another in its place, and a
 * little larger or smaller. The file goes to the editor, which knows it by
 * its bytes and keeps it where the page keeps its images (0033); the new
 * one stands where the old one stood, in one undo step.
 */
import { useId, useRef, useState } from 'react'
import type { ReactElement } from 'react'
import type { EditorState, ReportEditor } from '@formancy/report-builder-core'
import { componentAt } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import { letterheadIds } from '../preview/letter-paper.js'
import { useStudioText } from '../text/text.js'
import { LetterPaper } from './letter-paper.js'
import { Size } from './size.js'

export function Picture({
  editor,
  state,
  report,
  id,
  onPaper,
  setOnPaper,
}: {
  readonly editor: ReportEditor
  readonly state: EditorState
  readonly report: ReportDefinition
  readonly id: string
  readonly onPaper: boolean
  readonly setOnPaper: (onPaper: boolean) => void
}): ReactElement {
  const { t } = useStudioText()
  const why = useId()
  const input = useRef<HTMLInputElement>(null)
  const [refused, setRefused] = useState<string | null>(null)
  const component = componentAt(report, id)?.component
  const { store, accept, adding, unavailable } = state.images
  const own = component?.kind === 'image' && component.source.kind === 'asset'
  return (
    <div className="picture">
      {!own ? (
        <p className="aside">{t('picture.fromData')}</p>
      ) : !store ? null : (
        <>
          <button
            type="button"
            className="tool"
            data-first="true"
            aria-disabled={state.can.addImage ? undefined : true}
            aria-describedby={why}
            onClick={() => {
              setRefused(null)
              if (editor.dispatch({ type: 'chooseImage' }).ok) input.current?.click()
            }}
          >
            {t(adding === null ? 'picture.exchange' : 'picture.exchanging')}
          </button>
          <small id={why}>{unavailable ?? t('picture.kinds')}</small>
          <input
            ref={input}
            type="file"
            hidden
            accept={accept}
            onChange={(event) => {
              const chosen = event.currentTarget
              const file = chosen.files?.[0]
              // Cleared, so that the same file chosen again is a change again.
              chosen.value = ''
              if (file !== undefined)
                void editor
                  .addImage(file, id)
                  .then((outcome) =>
                    setRefused(outcome.ok ? null : `${outcome.message} ${/\.svg$/i.test(file.name) ? `${t('picture.tryPng')} ` : ''}${t('picture.stays')}`),
                  )
            }}
          />
          {refused === null ? null : (
            <p role="alert" className="wrong" data-severity="error">
              {refused}
            </p>
          )}
        </>
      )}
      <Size editor={editor} report={report} id={id} stepped={() => setRefused(null)} />
      {letterheadIds(report).includes(id) ? <LetterPaper onPaper={onPaper} setOnPaper={setOnPaper} /> : null}
    </div>
  )
}
