/** How large a picture, a chart or a code is, a step at a time (0135, 0139): whoever wants it a little larger knows no measure for it. */
import { useId } from 'react'
import type { ReactElement } from 'react'
import { editorText, imageSteps } from '@formancy/report-builder-core'
import type { ReportEditor } from '@formancy/report-builder-core'
import type { ReportDefinition } from '@formancy/report-spec'
import { useStudioText } from '../text/text.js'

export function Size({
  editor,
  report,
  id,
  steps = imageSteps(report, id),
  stepped,
}: {
  readonly editor: ReportEditor
  readonly report: ReportDefinition
  readonly id: string
  /** Which way it may go, where more is known of it than its room. */
  readonly steps?: { readonly larger: boolean; readonly smaller: boolean } | undefined
  /** Told as it is stepped: what was said of it before is over. */
  readonly stepped?: () => void
}): ReactElement {
  const { t, locale } = useStudioText()
  const end = useId()
  const step = (larger: boolean): ReactElement => (
    <button
      type="button"
      className="tool"
      aria-disabled={(larger ? steps.larger : steps.smaller) ? undefined : true}
      aria-describedby={(larger ? steps.larger : steps.smaller) ? undefined : end}
      onClick={() => {
        stepped?.()
        editor.dispatch({ type: 'resizeImage', id, larger })
      }}
    >
      {t(larger ? 'picture.larger' : 'picture.smaller')}
    </button>
  )
  return (
    <>
      <div role="group" aria-label={t('picture.size')} className="picture-size">
        <span aria-hidden="true">{t('picture.size')}</span>
        {step(false)}
        {step(true)}
      </div>
      {steps.larger && steps.smaller ? null : <small id={end}>{editorText(locale)(steps.larger ? 'image.smallest' : 'image.largest')}</small>}
    </>
  )
}
