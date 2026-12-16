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

/** `changes`: the report a change held for review would leave, printed in the document's place; null for the document. */
export function usePreview(opened: Opened, images: ImageResolver, mode: DataMode, changes: ReportDefinition | null): PreviewState {
  const { session, starter, editor } = opened
  const document = useSyncExternalStore(session.subscribe, session.document)
  const locale = useSyncExternalStore(editor.subscribe, () => editor.state().languages.edited)
  const changed = changes !== null
  const report = changes ?? document
  const [state, setState] = useState<PreviewState>({ shown: null, rendering: true, fault: null })
  const renders = useRef<Latest<Asked> | null>(null)
  const lastMode = useRef<DataMode | null>(null)

  useEffect(() => {
    const made = latest<Asked, Shown>({
      delay: PREVIEW_DELAY,
      // The runtime and the renderer -- pdfmake and its fonts, most of the
      // Studio's bytes -- load with the first render, not with the page.
      run: async (asked, signal) => {
        const { preview } = await import('./pipeline.js')
        return { outcome: await preview(asked.request, signal), mode: asked.request.mode, changed: asked.changed }
      },
      deliver: (shown) => setState({ shown, rendering: false, fault: null }),
      fail: (error) => setState((now) => ({ ...now, rendering: false, fault: error instanceof Error ? error.message : String(error) })),
    })
    renders.current = made
    return () => {
      made.dispose()
      renders.current = null
      lastMode.current = null
    }
  }, [])

  useEffect(() => {
    // The first render, and a switch between preview and final, run at once;
    // an edit waits for the next, and so do a row accepted or left out and
    // the switch between the report as it is and with the accepted changes,
    // whose arrows move the choice: passed through and back, it renders once.
    const now = lastMode.current !== mode
    lastMode.current = mode
    setState((was) => (was.rendering ? was : { ...was, rendering: true }))
    renders.current?.request({ request: { report, starter, mode, images, creationDate: new Date().toISOString(), locale }, changed }, { now })
  }, [report, changed, starter, mode, images, locale])

  return state
}
