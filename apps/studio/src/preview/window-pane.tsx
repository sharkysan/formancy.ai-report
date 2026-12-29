/**
 * The envelope's window on the sheet (0141), dashed, while its address or
 * something over that is open: what will be read through it, and how far
 * the letterhead may come down. Drawn where it is with the sheet in the
 * middle of its play, as the post measures it; on a phone without its
 * name, which the page is too small for.
 */
import type { ReactElement } from 'react'
import { ENVELOPE_WINDOW } from '@formancy/report-spec'
import type { EnvelopeWindow } from '@formancy/report-spec'
import { useStudioText } from '../text/text.js'

export function WindowPane({ side, scale }: { readonly side: EnvelopeWindow; readonly scale: number }): ReactElement {
  const { t } = useStudioText()
  const [across, down] = [ENVELOPE_WINDOW[side].pane, ENVELOPE_WINDOW.pane]
  const px = (points: number): string => `${String(points * scale)}px`
  return (
    <span
      aria-hidden="true"
      className="paper-pane"
      style={{ left: px(across.from), top: px(down.from), width: px(across.to - across.from), height: px(down.to - down.from) }}
    >
      {scale < 0.75 ? null : t('window.pane')}
    </span>
  )
}
