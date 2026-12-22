/**
 * The toolbar as Angular draws it (0103): the core's groups, named, and the
 * switch between the views told by the window whether it shows one pane at
 * a time. Which tools stand where is report-builder-core's
 * (`toolbar.test.ts`); the keys are `keyboard.test.ts`'s.
 *
 * jsdom has no `matchMedia`, so the window here is given one that answers
 * the query a builder asks and changes its answer on demand.
 */
import { TestBed } from '@angular/core/testing'
import { ONE_PANE, toolGroups } from '@formancy/report-builder-core'
import { screen, within } from '@testing-library/angular'
import { computeAccessibleDescription } from 'dom-accessibility-api'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { mountScenarioBuilder } from './test-mount'
import { click } from './test-user'

afterEach(() => {
  TestBed.resetTestingModule()
  vi.unstubAllGlobals()
})

const views = (): (string | null)[] =>
  within(screen.getByRole('group', { name: 'Views' }))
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
  test('draws the core’s groups, each named and holding its own tools', async () => {
    const { editor } = await mountScenarioBuilder()
    const drawn = within(screen.getByRole('toolbar', { name: 'Report tools' }))
      .getAllByRole('group')
      .map((group) => [group.getAttribute('aria-label'), within(group).getAllByRole('button')] as const)
    const groups = toolGroups(editor.state(), false)
    expect(drawn.map(([name]) => name)).toEqual(groups.map((group) => group.label))
    for (const [at, group] of groups.entries()) {
      expect(drawn[at]?.[1]).toEqual(group.tools.map((tool) => screen.getByRole('button', { name: tool.label })))
    }
    expect(within(screen.getByRole('group', { name: 'Zoom' })).getByRole('status', { name: 'Zoom' }).textContent).toBe('100%')
  })

  // An icon says nothing to a screen reader and little to a pointer: its
  // title says the tool's name to both, and once there is an edit to undo
  // the button keeps its name and the title says which.
  test('names a tool drawn as an icon by its title, and keeps the name once the title says more', async () => {
    const { editor, settle } = await mountScenarioBuilder()
    const undo = screen.getByRole('button', { name: 'Undo' })
    expect(undo.textContent.trim()).toBe('')
    expect(undo.title).toBe('Undo')
    expect(undo.hasAttribute('aria-label')).toBe(false)
    click(screen.getByRole('treeitem', { name: 'Introduction' }))
    await settle()
    click(screen.getByRole('button', { name: 'Duplicate' }))
    await settle()
    expect(screen.getByRole('button', { name: 'Undo' })).toBe(undo)
    expect(computeAccessibleDescription(undo)).toBe(`Undo: ${editor.state().history.undoLabel ?? ''}`)
  })
})

describe('the switch between the views', () => {
  // On a phone one pane is drawn, and a switch saying all of them are on
  // would send a screen reader looking for those that are not there. Wider,
  // as a tablet is turned, they stand beside each other again.
  test('is on for the one pane drawn in a window that shows one at a time, and follows the window', async () => {
    const narrow = windowThat(true)
    const { editor, settle } = await mountScenarioBuilder()
    expect(views()).toEqual(['true', 'false', 'false', 'false', 'false'])
    editor.dispatch({ type: 'openPanel', panel: 'diagnostics' })
    await settle()
    expect(views()).toEqual(['false', 'false', 'false', 'false', 'true'])
    narrow.turn(false)
    await settle()
    expect(views()).toEqual(['true', 'true', 'true', 'true', 'true'])
  })

  // The host's page outlives the builder: a listener left on its window is
  // called for as long as the page is open, into a view that is gone.
  test('leaves nothing listening on the window once the builder is gone', async () => {
    const narrow = windowThat(false)
    await mountScenarioBuilder()
    expect(narrow.listeners.size).toBeGreaterThan(0)
    TestBed.resetTestingModule()
    expect(narrow.listeners.size).toBe(0)
  })
})
