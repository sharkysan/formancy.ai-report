/**
 * The "+" at the head and the foot of a page (0153): in the paper's own
 * margin, so that it does not stand on the one before the first part.
 * A billed last page has none at the foot.
 */
import type { ReactElement, RefObject } from 'react'
import { firstPageTop } from '@formancy/report-builder-core'
import type { RunningRegion } from '@formancy/report-builder-core'
import type { DrawnBox } from '@formancy/report-render-pdf/browser'
import type { Arranging } from '../questions/arranging.js'
import { Glyph } from '../questions/insert-choice.js'
import { RunningChoice } from '../questions/running-choice.js'
import { useStudioText } from '../text/text.js'
import { runningSeat } from './page-places.js'

export interface RunningSpot {
  readonly region: RunningRegion
  readonly y: number
  readonly place: number
  readonly label: string
}

export interface RunningChoiceAt {
  readonly region: RunningRegion
  readonly place: number
  readonly y: number
}

/** The "+" at the head and the foot of `page`. */
export function runningSpots(
  arranging: Arranging | undefined,
  boxes: readonly DrawnBox[],
  page: number,
  whatAbove: string,
  whatBelow: string,
): readonly RunningSpot[] {
  if (arranging === undefined) return []
  const { report, sheet } = arranging
  const last = Math.max(1, ...boxes.map(({ page: at }) => at), page)
  const header: RunningRegion = page === 1 && firstPageTop(report) === 'own' ? 'firstPageHeader' : 'pageHeader'
  // In the paper's own margin, so that this "+" does not stand on the one before the first part of the page.
  const spots: RunningSpot[] = [{ region: header, y: Math.max(8, sheet.margins.top / 2), place: (report.regions[header] ?? []).length, label: whatAbove }]
  const billedLast = report.paymentPart !== undefined && page === last
  if (!billedLast) {
    const slip = boxes.find((box) => 'part' in box.subject && box.page === page)?.box.top
    const footY = slip !== undefined ? slip - 9 : sheet.height - sheet.margins.bottom / 2
    spots.push({ region: 'pageFooter', y: footY, place: report.regions.pageFooter.length, label: whatBelow })
  }
  return spots
}

export function RunningPaper({
  arranging,
  boxes,
  page,
  scale,
  margin,
  plus,
  left,
  seats,
  paper,
  choosing,
  setChoosing,
  written,
}: {
  readonly arranging: Arranging
  readonly boxes: readonly DrawnBox[]
  readonly page: number
  readonly scale: number
  readonly margin: number
  readonly plus: number
  readonly left: string
  readonly seats: readonly { readonly left: number; readonly top: number }[]
  readonly paper: RefObject<HTMLElement | null>
  readonly choosing: RunningChoiceAt | null
  readonly setChoosing: (next: RunningChoiceAt | null) => void
  readonly written: (id: string) => void
}): ReactElement {
  const { t } = useStudioText()
  const across = Math.max(4, margin - plus) / 2
  return (
    <>
      {runningSpots(arranging, boxes, page, t('running.whatAbove'), t('running.whatBelow')).flatMap(({ region, y, place, label }) => {
        const top = runningSeat(y, across, { scale, size: plus, height: arranging.sheet.height }, seats, region === 'pageFooter' ? 'down' : 'up')
        if (top === null) return []
        const chosen = choosing?.region === region
        return (
          <div key={region} className="paper-spot" data-chosen={chosen ? 'true' : undefined} data-running={region}>
            <button
              type="button"
              className="paper-plus"
              data-running={region}
              aria-label={label}
              title={label}
              aria-haspopup="menu"
              aria-expanded={chosen}
              style={{ left: `${String(across)}px`, top: `${String(top)}px` }}
              onClick={(event) => {
                event.stopPropagation()
                setChoosing(chosen ? null : { region, place, y })
              }}
              onDoubleClick={(event) => event.stopPropagation()}
            >
              <Glyph path="M8 3.5v9M3.5 8h9" />
            </button>
            {!chosen ? null : (
              <div className="paper-choice-at" style={{ left, top: `${String(top + plus)}px` }}>
                <RunningChoice
                  editor={arranging.editor}
                  state={arranging.state}
                  report={arranging.report}
                  region={region}
                  place={place}
                  close={() => setChoosing(null)}
                  inserted={(id) => {
                    setChoosing(null)
                    paper.current?.focus({ preventScroll: true })
                    if (id !== null) written(id)
                  }}
                />
              </div>
            )}
          </div>
        )
      })}
    </>
  )
}
