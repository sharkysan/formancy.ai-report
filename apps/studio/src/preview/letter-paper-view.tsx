/**
 * The two PDFs beside the parts, and the mark over the letterhead already
 * on the paper (0155). The mail PDF is the one the paper shows; the
 * letter-paper PDF is the other print, offered beside it. Word stays the
 * mail print's.
 */
import type { ReactElement } from 'react'
import { PX_PER_PT } from '@formancy/report-builder-core'
import { useStudioText } from '../text/text.js'
import { SaveLink } from './save-link.js'

export function LetterPaperLinks({
  mail,
  paper,
  name,
  printing,
  lettering,
  stopped,
}: {
  readonly mail: string
  readonly paper: string | undefined
  readonly name: string
  readonly printing: boolean
  readonly lettering: boolean
  readonly stopped: boolean
}): ReactElement {
  const { t } = useStudioText()
  return (
    <>
      <SaveLink className="tool download" href={mail} file={`${name}.pdf`} printing={printing} stopped={stopped}>
        {t('download.mail')}
      </SaveLink>
      {paper === undefined ? null : (
        <SaveLink className="tool download" href={paper} file={`${name}-letter-paper.pdf`} printing={printing || lettering} stopped={stopped}>
          {t('download.paper')}
        </SaveLink>
      )}
    </>
  )
}

/** The dashed frame over the letterhead of page 1, named at its right. */
export function LetterPaperMark({
  box,
  scale,
}: {
  readonly box: { readonly left: number; readonly top: number; readonly width: number; readonly height: number }
  readonly scale: number
}): ReactElement {
  const { t } = useStudioText()
  return (
    <span
      aria-hidden="true"
      className="paper-letterhead"
      style={{
        left: `${String((box.left - 4) * scale)}px`,
        top: `${String((box.top - 4) * scale)}px`,
        width: `${String((box.width + 8) * scale)}px`,
        height: `${String((box.height + 8) * scale)}px`,
        fontSize: `${String(Math.max(8, 12 * scale))}px`,
      }}
    >
      {t('letter.marked')}
    </span>
  )
}

/** The scale a page is drawn at: zoom times the CSS pixels of a point. */
export const paperScale = (zoom: number): number => zoom * PX_PER_PT
