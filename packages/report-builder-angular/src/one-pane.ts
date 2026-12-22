/**
 * Whether the window shows one pane at a time: its answer to the query
 * report-builder.css draws one by, followed as the window is resized, so
 * that the toolbar's switch says which panes are shown (0103).
 *
 * Asked of the window rather than of the panes: which are drawn is the
 * stylesheet's, and a pane says nothing when a width hides it. On a server,
 * and in a page with no `matchMedia`, the answer is the panes beside each
 * other.
 */
import { DestroyRef, DOCUMENT, inject, signal } from '@angular/core'
import type { Signal } from '@angular/core'
import { ONE_PANE } from '@formancy/report-builder-core'

/** The window's answer, for as long as the view that called this lives. Call it in an injection context. */
export function injectOnePane(): Signal<boolean> {
  const view = inject(DOCUMENT).defaultView
  const list = typeof view?.matchMedia === 'function' ? view.matchMedia(ONE_PANE) : null
  const onePane = signal(list?.matches ?? false)
  const changed = (): void => onePane.set(list?.matches ?? false)
  list?.addEventListener('change', changed)
  inject(DestroyRef).onDestroy(() => list?.removeEventListener('change', changed))
  return onePane.asReadonly()
}
