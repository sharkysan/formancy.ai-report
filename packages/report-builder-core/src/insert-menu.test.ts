/**
 * The insert menu (0109): every kind in one group, opened and closed by the
 * editor, and out of the way once it has done its work.
 */
import { COMPONENT_KINDS } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import type { ReportEditor } from './editor.js'
import type { ImageStore } from './image-store.js'
import { menuStep } from './insert-menu.js'
import { ADD_IMAGE_ICON, KIND_ICONS } from './kind-icons.js'
import { SCENARIO_PNG } from './scenario-images.js'
import { editorOver, richReport } from './test-support.js'
import { EDITOR_LOCALES } from './text.js'

const menu = (editor: ReportEditor) => editor.state().insert
const opened = () => {
  const over = editorOver()
  expect(over.editor.dispatch({ type: 'openInsert' })).toEqual({ ok: true })
  expect(menu(over.editor).open).toBe(true)
  return over
}

describe('the insert menu', () => {
  // A kind in no group could be inserted by nobody, and one in two would be
  // two items a person takes for two things.
  test('holds every kind once, by what a person is after, and starts closed', () => {
    const { editor } = editorOver()
    const { open, groups } = menu(editor)
    expect(open).toBe(false)
    expect(groups.map(({ label, entries }) => `${label}: ${entries.map((entry) => entry.label).join(', ')}`)).toEqual([
      'Text and images: Text, Image',
      'Data: Table, Chart',
      'Layout: Columns, Section, Keep together, Line, Rectangle, Spacer, Page break',
      'Codes and signatures: QR code, EPC payment code, Signing place',
    ])
    expect(groups.flatMap(({ entries }) => entries.map(({ kind }) => kind)).toSorted()).toEqual([...COMPONENT_KINDS].toSorted())
    expect(groups.every(({ entries }) => entries.every((entry) => editor.state().palette.includes(entry)))).toBe(true)
  })

  // The menu teaches the outline's icons: a kind drawn one way here and
  // another there would teach nothing, and two kinds drawn alike would tell
  // a person that a row is what it is not.
  test('draws each kind by the icon its rows in the outline have, and no two alike', () => {
    const { editor } = opened()
    const { groups, addIcon } = menu(editor)
    expect(groups.flatMap(({ entries }) => entries).every((entry) => entry.icon === KIND_ICONS[entry.kind])).toBe(true)
    expect(addIcon).toBe(ADD_IMAGE_ICON)
    expect(new Set([...Object.values(KIND_ICONS), ADD_IMAGE_ICON]).size).toBe(Object.keys(KIND_ICONS).length + 1)
  })

  test('names its groups in every language', () => {
    for (const locale of EDITOR_LOCALES) {
      const { editor } = editorOver(richReport(), { locale })
      expect(new Set(menu(editor).groups.map(({ label }) => label)).size, locale).toBe(4)
    }
  })

  // Left open, it would stand over the place chooser, which stands where it
  // does, or over the outline row just inserted.
  test('closes once a kind is placed by the keyboard, dropped or let go of, and once something is selected', () => {
    const chosen = opened()
    chosen.editor.dispatch({ type: 'startDrag', subject: { kind: 'text' }, via: 'keyboard' })
    expect(menu(chosen.editor).open).toBe(false)

    // A browser ends a drag whose source is gone, so a pointer's keeps it until it is over.
    const dropped = opened()
    dropped.editor.dispatch({ type: 'startDrag', subject: { kind: 'text' } })
    expect(menu(dropped.editor).open).toBe(true)
    dropped.editor.dispatch({ type: 'updateDrag', over: 0 })
    dropped.editor.dispatch({ type: 'drop' })
    expect(menu(dropped.editor).open).toBe(false)

    for (const end of ['cancelDrag', 'drop'] as const) {
      const { editor } = opened()
      editor.dispatch({ type: 'startDrag', subject: { kind: 'text' } })
      editor.dispatch({ type: end })
      expect(menu(editor).open, end).toBe(false)
    }

    const { editor } = opened()
    editor.dispatch({ type: 'select', id: 'intro' })
    expect(menu(editor).open).toBe(false)
  })

  // An image is added to be inserted: closed under the person's hand, the
  // menu would have to be opened again for the item beside the one pressed.
  test('stays while an image is added, and draws Add image… in its first group alone', async () => {
    const kept: ImageStore = { keep: () => Promise.resolve({ ok: true }) }
    const { editor } = editorOver(richReport(), { images: kept })
    expect(menu(editor).groups.map(({ addsImage }) => addsImage)).toEqual([true, false, false, false])
    editor.dispatch({ type: 'openInsert' })
    await editor.addImage({ name: 'mark.png', size: SCENARIO_PNG.length, arrayBuffer: () => Promise.resolve(SCENARIO_PNG.slice().buffer) })
    expect(menu(editor).open).toBe(true)
    expect(menu(editorOver().editor).groups.some(({ addsImage }) => addsImage)).toBe(false)
  })

  // What cannot be inserted yet says why and leaves the menu as it was, for
  // the next try.
  test('stays for a kind the report cannot hold yet, and closes when told to', () => {
    const { editor } = editorOver({
      ...richReport(),
      assets: [],
      datasets: {},
      aggregates: [],
      regions: { reportHeader: [], pageHeader: [], body: [], pageFooter: [], summary: [] },
    })
    editor.dispatch({ type: 'openInsert' })
    expect(editor.dispatch({ type: 'startDrag', subject: { kind: 'chart' }, via: 'keyboard' })).toMatchObject({ ok: false, code: 'unavailable' })
    expect(menu(editor).open).toBe(true)
    editor.dispatch({ type: 'closeInsert' })
    expect(menu(editor).open).toBe(false)
  })

  test('walks round with the arrows, and to its ends with Home and End', () => {
    expect(['ArrowDown', 'ArrowUp', 'Home', 'End'].map((key) => menuStep(key, 0, 14))).toEqual([1, 13, 0, 13])
    expect(menuStep('ArrowDown', 13, 14)).toBe(0)
    expect(menuStep('Tab', 3, 14)).toBeUndefined()
  })
})
