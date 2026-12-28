/**
 * The preview of a session's current document, kept current: every edit
 * asks for a render, the scheduler runs the latest once the edits stop
 * (`latest.ts`), and what it delivers is shown until the next one arrives.
 * It prints in the language the builder shows, the editor's, which either
 * framework's builder chooses and the switch between them keeps (0063).
 *
 * Or, while a change held for review is shown, the report its accepted
 * rows leave, the review's `after` (0095): one report at a time, through
 * the same scheduler and the same pipeline, so a row accepted or left out
 * renders again once the toggles stop, as an edit does, and the Word file
 * beside the PDF is the one written of the report shown.
 */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { DataMode, ImageResolver } from '@formancy/report-runtime'
import type { ReportDefinition } from '@formancy/report-spec'
import type { StudioStarter } from '../starters/codec.js'
import type { Opened } from '../workspace.js'
import { latest } from './latest.js'
import type { Latest } from './latest.js'
import type { PreviewOutcome, PreviewRequest } from './pipeline.js'

/**
 * How long a render waits for the next edit. Chosen, not measured: longer
 * than the gap between keys when a person types a title, so a word renders
 * once rather than once a letter, and short enough that the preview follows
 * a pause.
 */
export const PREVIEW_DELAY = 400

export interface Shown {
  readonly outcome: PreviewOutcome
  /** The report it is a print of. */
  readonly report: ReportDefinition
  readonly mode: DataMode
  /** Of the report a change held for review would leave, not applied, rather than of the session's document. */
  readonly changed: boolean
}

/** A render asked for: the pipeline's request, and whether its report is the one a held change would leave. */
interface Asked {
  readonly request: PreviewRequest
  readonly changed: boolean
}

export interface PreviewState {
  /** The latest outcome delivered; null until the first. */
  readonly shown: Shown | null
  /** A render is waiting or running: what is shown is of an earlier document, of the other mode, or of the other report. */
  readonly rendering: boolean
  /** A render that failed rather than refused: a fault in the page, said as one. */
  readonly fault: string | null
}

/**
 * `starter`: the one opened, with the data of the sample customer whose
 * page is printed (0119). `after`: the report a change held for review would leave, null while
 * none is held with a row accepted; printed in the document's place unless
 * `asIs`, the person's choice of the report as it is.
 */
export function usePreview(
  opened: Opened,
  starter: StudioStarter,
  images: ImageResolver,
  mode: DataMode,
  after: ReportDefinition | null,
  asIs: boolean,
): PreviewState {
  const { session, editor } = opened
  const document = useSyncExternalStore(session.subscribe, session.document)
  const locale = useSyncExternalStore(editor.subscribe, () => editor.state().languages.edited)
  const changed = after !== null && !asIs
  const report = changed ? after : document
  const [state, setState] = useState<PreviewState>({ shown: null, rendering: true, fault: null })
  const renders = useRef<Latest<Asked> | null>(null)
  /** What the last render asked for was of: whose data, its mode, whether it was of a change, and the person's choice. */
  const asked = useRef<{ readonly starter: StudioStarter; readonly mode: DataMode; readonly changed: boolean; readonly asIs: boolean } | null>(null)

  useEffect(() => {
    const made = latest<Asked, Shown>({
      delay: PREVIEW_DELAY,
      // The runtime and the renderer -- pdfmake and its fonts, most of the
      // Studio's bytes -- load with the first render, not with the page.
      run: async (asked, signal) => {
        const { preview } = await import('./pipeline.js')
        return { outcome: await preview(asked.request, signal), report: asked.request.report, mode: asked.request.mode, changed: asked.changed }
      },
      deliver: (shown) => setState({ shown, rendering: false, fault: null }),
      fail: (error) => setState((now) => ({ ...now, rendering: false, fault: error instanceof Error ? error.message : String(error) })),
    })
    renders.current = made
    return () => {
      made.dispose()
      renders.current = null
      asked.current = null
    }
  }, [])

  useEffect(() => {
    // The first render, a switch between preview and final, another
    // customer's page, and the report
    // as it stands once a change shown goes -- applied, discarded, or its
    // last row left out -- run at once: nothing follows them to wait for.
    // An edit waits for the next, and so do a row accepted or left out
    // while another stays, and the switch between the report as it is and
    // with the accepted changes, whose arrows move the choice: passed
    // through and back, it renders once.
    const was = asked.current
    const now = was === null || was.mode !== mode || was.starter !== starter || (was.changed && !changed && was.asIs === asIs)
    asked.current = { starter, mode, changed, asIs }
    setState((then) => (then.rendering ? then : { ...then, rendering: true }))
    renders.current?.request({ request: { report, starter, mode, images, creationDate: new Date().toISOString(), locale }, changed }, { now })
  }, [report, changed, asIs, starter, mode, images, locale])

  return state
}
