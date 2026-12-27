/**
 * What a picture on the page asks (0135): another in its place, and a
 * little larger or smaller. The file goes to the editor, which knows it by
 * its bytes and keeps it where the page keeps its images (0033); the new
 * one stands where the old one stood, in one undo step.
 */
import { useId, useRef, useState } from 'react'
import type { ReactElement } from 'react'
import { editorText, imageSteps } from '@formancy/report-builder-core'
import type { EditorState, ReportEditor } from '@formancy/report-builder-core'
import { componentAt } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import { useStudioText } from '../text/text.js'

export function Picture({
  editor,
  state,
  report,
  id,
}: {
  readonly editor: ReportEditor
  readonly state: EditorState
  readonly report: ReportDefinition
  readonly id: string
}): ReactElement {
  const { t, locale } = useStudioText()
  const why = useId()
  const end = useId()
  const input = useRef<HTMLInputElement>(null)
  const [refused, setRefused] = useState<string | null>(null)
  const component = componentAt(report, id)?.component
  const steps = imageSteps(report, id)
  const { store, accept, adding, unavailable } = state.images
  const own = component?.kind === 'image' && component.source.kind === 'asset'
  const step = (larger: boolean): ReactElement => (
    <button
      type="button"
      className="tool"
      aria-disabled={(larger ? steps.larger : steps.smaller) ? undefined : true}
      aria-describedby={(larger ? steps.larger : steps.smaller) ? undefined : end}
      onClick={() => {
        setRefused(null)
        editor.dispatch({ type: 'resizeImage', id, larger })
      }}
    >
      {t(larger ? 'picture.larger' : 'picture.smaller')}
    </button>
  )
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
      <div role="group" aria-label={t('picture.size')} className="picture-size">
        <span aria-hidden="true">{t('picture.size')}</span>
        {step(false)}
        {step(true)}
      </div>
      {steps.larger && steps.smaller ? null : <small id={end}>{editorText(locale)(steps.larger ? 'image.smallest' : 'image.largest')}</small>}
    </div>
  )
}
