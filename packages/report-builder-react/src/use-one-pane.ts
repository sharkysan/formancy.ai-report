/**
 * Whether the window shows one pane at a time: its answer to the query
 * report-builder.css draws one by, followed as the window is resized, so
 * that the toolbar's switch says which panes are shown (0103).
 *
 * Asked of the window rather than of the panes: which are drawn is the
 * stylesheet's, and a pane says nothing when a width hides it. On a server,
 * and in a page with no `matchMedia`, the answer is the panes beside each
 * other; a browser that takes a server's markup over corrects it at once.
 */
import { useSyncExternalStore } from 'react'
import { ONE_PANE } from '@formancy/report-builder-core'

const query = (): MediaQueryList | null => (typeof window.matchMedia === 'function' ? window.matchMedia(ONE_PANE) : null)

function subscribe(changed: () => void): () => void {
  const list = query()
  list?.addEventListener('change', changed)
  return () => list?.removeEventListener('change', changed)
}

export function useOnePane(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => query()?.matches ?? false,
    () => false,
  )
}
