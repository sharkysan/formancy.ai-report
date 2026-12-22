/**
 * The toolbar as React draws it (0103): the core's groups, named, and the
 * switch between the views told by the window whether it shows one pane at
 * a time. Which tools stand where is report-builder-core's
 * (`toolbar.test.ts`); the keys are `keyboard.test.tsx`'s.
 *
 * jsdom has no `matchMedia`, so the window here is given one that answers
 * the query a builder asks and changes its answer on demand.
 */
import { createReportEditor, editorText, ONE_PANE, scenarioReport, toolGroups } from '@formancy/report-builder-core'
import { act, cleanup, render, screen, within } from '@testing-library/react'
import { computeAccessibleDescription } from 'dom-accessibility-api'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { ReportBuilder } from './report-builder.js'
import { mount, sessionOver } from './test-support.js'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const t = editorText('en')
const views = (): (string | null)[] =>
  within(screen.getByRole('group', { name: t('toolbar.views') }))
    .getAllByRole('button')
    .map((button) => button.getAttribute('aria-pressed'))

/** A window whose answer to `ONE_PANE` is `narrow`, and what listens for it to change. */
function windowThat(narrow: boolean): { readonly turn: (to: boolean) => void; readonly listeners: Set<() => void> } {
  const listeners = new Set<() => void>()
  let matches = narrow
  vi.stubGlobal('matchMedia', (query: string) => {
    if (query !== ONE_PANE) throw new Error(`asked ${query}, not ${ONE_PANE}`)
    return {
      get matches() {
        return matches
      },
      addEventListener: (_: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
    }
  })
  return {
    turn: (to) => {
      matches = to
      for (const listener of listeners) listener()
    },
    listeners,
  }
}

describe('the toolbar', () => {
  // The groups are what a person, and a screen reader, finds a tool by: one
  // the core gives and this does not draw, or draws in another group, is a
  // tool that moved in one builder alone.
  test('draws the core’s groups, each named and holding its own tools', () => {
    const { editor } = mount(scenarioReport())
    const toolbar = screen.getByRole('toolbar', { name: t('toolbar.label') })
    const drawn = within(toolbar)
      .getAllByRole('group')
      .map((group) => [group.getAttribute('aria-label'), within(group).getAllByRole('button')] as const)
    const groups = toolGroups(editor.state(), false)
    expect(drawn.map(([name]) => name)).toEqual(groups.map((group) => group.label))
    for (const [at, group] of groups.entries()) {
      expect(drawn[at]?.[1]).toEqual(group.tools.map((tool) => screen.getByRole('button', { name: tool.label })))
    }
    expect(within(screen.getByRole('group', { name: t('zoom.label') })).getByRole('status', { name: t('zoom.label') }).textContent).toBe('100%')
  })

  // An icon says nothing to a screen reader and little to a pointer: its
  // title says the tool's name to both, and once there is an edit to undo
  // the button keeps its name and the title says which.
  test('names a tool drawn as an icon by its title, and keeps the name once the title says more', async () => {
    const { editor, user } = mount(scenarioReport())
    const undo = screen.getByRole('button', { name: t('action.undo') })
    expect(undo.textContent).toBe('')
    expect(undo.title).toBe(t('action.undo'))
    expect(undo.hasAttribute('aria-label')).toBe(false)
    await user.click(screen.getByRole('treeitem', { name: 'Introduction' }))
    await user.click(screen.getByRole('button', { name: t('action.duplicate') }))
    expect(screen.getByRole('button', { name: t('action.undo') })).toBe(undo)
    expect(computeAccessibleDescription(undo)).toBe(t('action.undoWhat', { label: editor.state().history.undoLabel ?? '' }))
  })
})

describe('the switch between the views', () => {
  // On a phone one pane is drawn, and a switch saying all of them are on
  // would send a screen reader looking for those that are not there. Wider,
  // as a tablet is turned, they stand beside each other again.
  test('is on for the one pane drawn in a window that shows one at a time, and follows the window', () => {
    const narrow = windowThat(true)
    const { editor } = mount(scenarioReport())
    expect(views()).toEqual(['true', 'false', 'false', 'false', 'false'])
    act(() => void editor.dispatch({ type: 'openPanel', panel: 'diagnostics' }))
    expect(views()).toEqual(['false', 'false', 'false', 'false', 'true'])
    act(() => narrow.turn(false))
    expect(views()).toEqual(['true', 'true', 'true', 'true', 'true'])
  })

  // The host's page outlives the builder: a listener left on its window is
  // called for as long as the page is open, into a component that is gone.
  test('leaves nothing listening on the window once the builder is gone', () => {
    const narrow = windowThat(false)
    const view = render(<ReportBuilder editor={createReportEditor(sessionOver(scenarioReport()))} />)
    expect(narrow.listeners.size).toBeGreaterThan(0)
    view.unmount()
    expect(narrow.listeners.size).toBe(0)
  })
})
