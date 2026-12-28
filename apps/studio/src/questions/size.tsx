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
  /** Which way it may go, where more is known of it than its room, and whether it is a chart's names that keep it from being smaller, or an envelope's window from being larger. */
  readonly steps?:
    { readonly larger: boolean; readonly smaller: boolean; readonly names?: boolean; readonly window?: boolean; readonly beside?: string } | undefined
  /** Told as it is stepped: what was said of it before is over. */
  readonly stepped?: () => void
}): ReactElement {
  const { t, locale } = useStudioText()
  const end = useId()
  const why = {
    larger: steps.larger ? null : steps.window === true ? 'image.window' : 'image.largest',
    smaller: steps.smaller ? null : steps.names === true ? 'image.names' : 'image.smallest',
  } as const
  const step = (way: 'larger' | 'smaller'): ReactElement => (
    <button
      type="button"
      className="tool"
      aria-disabled={why[way] === null ? undefined : true}
      aria-describedby={why[way] === null ? undefined : `${end}${way}`}
      onClick={() => {
        stepped?.()
        editor.dispatch({ type: 'resizeImage', id, larger: way === 'larger' })
      }}
    >
      {t(`picture.${way}`)}
    </button>
  )
  const said = (way: 'larger' | 'smaller'): ReactElement | null =>
    why[way] === null ? null : (
      <small id={`${end}${way}`}>
        {why[way] === 'image.window' && steps.beside !== undefined
          ? editorText(locale)('image.windowBeside', { name: steps.beside })
          : editorText(locale)(why[way])}
      </small>
    )
  return (
    <>
      <div role="group" aria-label={t('picture.size')} className="picture-size">
        <span aria-hidden="true">{t('picture.size')}</span>
        {step('smaller')}
        {step('larger')}
      </div>
      {said('smaller')}
      {said('larger')}
    </>
  )
}
