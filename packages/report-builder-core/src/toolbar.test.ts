/**
 * The toolbar's groups, against the state they are read from (0103): what
 * stands in the bar, in which order, what each tool sends, and which views
 * the switch says are shown. Both builders draw these and decide none of
 * it, so what is wrong here is wrong in both.
 */
import type { TextComponent } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { createReportEditor } from './editor.js'
import type { EditorState } from './model.js'
import { editorOver, richReport, sessionOver } from './test-support.js'
import { EDITOR_LOCALES, editorText } from './text.js'
import { toolGroups } from './toolbar.js'
import type { Tool, ToolGroup } from './toolbar.js'

const t = editorText('en')
const groupOf = (state: EditorState, key: ToolGroup['key'], onePane = false): ToolGroup => {
  const found = toolGroups(state, onePane).find((group) => group.key === key)
  if (found === undefined) throw new Error(`no group ${key}`)
  return found
}
const toolOf = (state: EditorState, key: string): Tool => {
  const found = toolGroups(state, false)
    .flatMap((group) => group.tools)
    .find((tool) => tool.key === key)
  if (found === undefined) throw new Error(`no tool ${key}`)
  return found
}
/** The switch's tools, each by its pane and whether it is on. */
const views = (state: EditorState, onePane: boolean): Record<string, boolean | null> =>
  Object.fromEntries(groupOf(state, 'views', onePane).tools.map((tool) => [tool.key, tool.pressed]))

describe('the toolbar’s groups', () => {
  // One flat run of sixteen equal buttons is what 0103 took apart: the
  // groups, their names and their order are what a person finds a tool by,
  // and an outdent after an indent points its two arrows at each other.
  test('are the history, the selection’s tools, the zoom and the views, in that order', () => {
    const { editor } = editorOver()
    expect(toolGroups(editor.state(), false).map((group) => [group.key, group.label, group.tools.map((tool) => tool.key)])).toEqual([
      ['history', t('toolbar.history'), ['undo', 'redo']],
      ['selection', t('toolbar.selection'), ['moveUp', 'moveDown', 'outdent', 'indent', 'moveTo', 'duplicate', 'delete']],
      ['zoom', t('zoom.label'), ['zoomOut', 'zoomIn', 'zoomReset']],
      ['views', t('toolbar.views'), ['outline', 'data', 'canvas', 'properties', 'diagnostics']],
    ])
  })

  // The groups keep their tools whatever is selected: a group drawn only
  // for a selection would move every tool after it under the pointer, and
  // take the button the keyboard stands on away with the last component.
  test('hold the same tools whatever is selected, unavailable with nothing to act on', () => {
    const { editor } = editorOver()
    const keys = (): string[] => toolGroups(editor.state(), false).flatMap((group) => group.tools.map((tool) => tool.key))
    const before = keys()
    expect(groupOf(editor.state(), 'selection').tools.some((tool) => tool.available)).toBe(false)
    editor.dispatch({ type: 'select', id: 'intro' })
    expect(keys()).toEqual(before)
    expect(toolOf(editor.state(), 'delete').available).toBe(true)
  })

  // A button drawn as an icon alone is a button with no name for a screen
  // reader and none for a pointer: every tool is named in every language,
  // one with an icon by its title. By that alone: an `aria-label` beside a
  // title of the same words makes the title a description, and Chromium's
  // tree said every icon's name twice.
  test('name every tool in every language, an icon’s by its title and once', () => {
    for (const locale of EDITOR_LOCALES) {
      const editor = createReportEditor(sessionOver(richReport()), { locale })
      const tools = toolGroups(editor.state(), false).flatMap((group) => group.tools)
      expect(new Set(tools.map((tool) => tool.label)).size, locale).toBe(tools.length)
      for (const tool of tools) {
        expect(tool.label, `${locale} ${tool.key}`).not.toBe('')
        expect(tool.title, `${locale} ${tool.key}`).toBe(tool.icon === null ? null : tool.label)
        expect(tool.ariaLabel, `${locale} ${tool.key}`).toBeNull()
      }
      editor.dispose()
    }
  })

  // The two tools no picture says plainly keep their words: Move to…, which
  // opens the places, and each view, which is known by its pane's name.
  test('draw an icon for every tool but Move to… and the views', () => {
    const { editor } = editorOver()
    const worded = toolGroups(editor.state(), false).flatMap((group) => group.tools.filter((tool) => tool.icon === null).map((tool) => tool.key))
    expect(worded).toEqual(['moveTo', 'outline', 'data', 'canvas', 'properties', 'diagnostics'])
  })

  // Undo says what it would take back, to a pointer and as the button's
  // description, its own name kept beside it: named by that title, it would
  // be another button after every edit.
  test('say what undo and redo would do once there is something to do', () => {
    const { editor } = editorOver()
    editor.dispatch({ type: 'select', id: 'intro' })
    editor.dispatch({ type: 'duplicate' })
    const { undoLabel } = editor.state().history
    expect(toolOf(editor.state(), 'undo')).toMatchObject({
      available: true,
      title: t('action.undoWhat', { label: undoLabel ?? '' }),
      ariaLabel: t('action.undo'),
    })
    editor.dispatch({ type: 'undo' })
    const { redoLabel } = editor.state().history
    expect(toolOf(editor.state(), 'redo')).toMatchObject({
      available: true,
      title: t('action.redoWhat', { label: redoLabel ?? '' }),
      ariaLabel: t('action.redo'),
    })
  })

  // Move to… opens the chooser for the component selected, and for nothing
  // where none is: a chooser opened for a table's column, which cannot be
  // moved so, would offer places that refuse it.
  test('give Move to… the component selected, and nothing without one', () => {
    const { editor } = editorOver()
    expect(toolOf(editor.state(), 'moveTo')).toMatchObject({ available: false, use: { place: null } })
    editor.dispatch({ type: 'select', id: 'intro' })
    expect(toolOf(editor.state(), 'moveTo')).toMatchObject({ available: true, use: { place: { id: 'intro' } } })
  })

  // The zoom reads between its two steps, as a stepper does.
  test('read the zoom in its group alone', () => {
    const { editor } = editorOver()
    expect(toolGroups(editor.state(), false).map((group) => group.readout)).toEqual([null, null, editor.state().zoomLabel, null])
  })
})

describe('the switch between the views', () => {
  // The problems' pane hidden, or out of sight on a phone, nothing else in
  // the bar says there are any; its button keeps its name, so that what
  // finds it by that still does, and says how many as its description.
  test('counts the problems on their view, in the colour of the worst, and nothing where there are none', () => {
    const clean = editorOver().editor
    expect(toolOf(clean.state(), 'diagnostics')).toMatchObject({ label: t('pane.problems'), title: null, count: null })
    const report = richReport()
    const clock: TextComponent = { id: 'clock', kind: 'text', content: [{ kind: 'expression', expression: { cel: 'string(now())' } }] }
    const broken = createReportEditor(sessionOver({ ...report, regions: { ...report.regions, body: [...report.regions.body, clock] } }), {})
    const problems = broken.state().diagnostics.length
    expect(problems).toBeGreaterThan(0)
    expect(toolOf(broken.state(), 'diagnostics')).toMatchObject({
      label: t('pane.problems'),
      title: t('outline.problems', { count: String(problems) }),
      ariaLabel: null,
      count: { text: String(problems), severity: 'error' },
    })
    const counted = toolGroups(broken.state(), false).flatMap((group) => group.tools.filter((tool) => tool.count !== null).map((tool) => tool.key))
    expect(counted).toEqual(['diagnostics'])
  })

  // Beside each other, every pane not hidden is shown, so the switch says
  // which are: without it, nothing but the gap said what a person hid.
  test('is on for each pane shown, and off for one hidden', () => {
    const { editor } = editorOver()
    expect(views(editor.state(), false)).toEqual({ outline: true, data: true, canvas: true, properties: true, diagnostics: true })
    editor.dispatch({ type: 'hidePanel', panel: 'properties' })
    expect(views(editor.state(), false)).toEqual({ outline: true, data: true, canvas: true, properties: false, diagnostics: true })
    editor.dispatch({ type: 'openPanel', panel: 'properties' })
    expect(views(editor.state(), false).properties).toBe(true)
  })

  // Where one pane shows at a time, the state's `panel` is that pane: a
  // switch with all four on would tell a phone's screen reader that panes
  // it cannot reach are there.
  test('is on for the one pane drawn where one shows at a time', () => {
    const { editor } = editorOver()
    expect(views(editor.state(), true)).toEqual({ outline: true, data: false, canvas: false, properties: false, diagnostics: false })
    editor.dispatch({ type: 'openPanel', panel: 'diagnostics' })
    expect(views(editor.state(), true)).toEqual({ outline: false, data: false, canvas: false, properties: false, diagnostics: true })
  })

  // The host's view stands in the design view's place, so the design view
  // is not shown, at any width, until its tool gives the place back.
  test('is off for the design view while a host’s view stands in its place', () => {
    const editor = createReportEditor(sessionOver(richReport()), { hostView: { name: 'Preview', shown: true, place: 'middle' } })
    expect(views(editor.state(), false).canvas).toBe(false)
    expect(views(editor.state(), true)).toEqual({ outline: false, data: false, canvas: false, properties: false, diagnostics: false })
    editor.dispatch({ type: 'openPanel', panel: 'canvas' })
    expect(views(editor.state(), false).canvas).toBe(true)
    expect(views(editor.state(), true).canvas).toBe(true)
    editor.dispose()
  })

  // Only the views are on or off: `aria-pressed` on Undo would announce a
  // toggle that toggles nothing.
  test('is the one group whose tools are on or off', () => {
    const { editor } = editorOver()
    const toggles = toolGroups(editor.state(), false).filter((group) => group.tools.some((tool) => tool.pressed !== null))
    expect(toggles.map((group) => group.key)).toEqual(['views'])
  })
})
