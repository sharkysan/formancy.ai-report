/**
 * The page edited on itself, in React (0108): a double click opens a box's
 * words, the keyboard's way in and out, and an edge a pointer draws. What
 * both builders do is the shared scenarios'; here is what this one's
 * events have to carry.
 */
import { BUILDER_SCENARIOS } from '@formancy/report-builder-core'
import type { ReportDefinition } from '@formancy/report-spec'
import { componentAt } from '@formancy/report-spec'
import { act, cleanup, fireEvent, screen, within } from '@testing-library/react'
import { computeAccessibleDescription } from 'dom-accessibility-api'
import { afterEach, describe, expect, test } from 'vitest'
import { mount } from './test-support.js'

afterEach(cleanup)

/** A builder over the first scenario's report that holds a text and a table. */
function open() {
  for (const scenario of BUILDER_SCENARIOS) {
    const { editor, session, user, view } = mount(scenario.report())
    const { boxes } = editor.state().canvas
    const text = boxes.find((box) => box.kind === 'text')
    const table = boxes.find((box) => box.kind === 'table')
    if (text !== undefined && table !== undefined) return { editor, session, text, table, user }
    view.unmount()
  }
  throw new Error('no scenario has a text and a table')
}

const wordsOf = (report: ReportDefinition, id: string): unknown => {
  const component = componentAt(report, id)?.component
  return component?.kind === 'text' ? component.content.map((run) => (run.kind === 'text' ? run.text : run.kind)) : undefined
}

describe('words typed on the page', () => {
  test('open with a double click, take the keyboard, and are written with Ctrl+Enter', async () => {
    const { editor, session, text, user } = open()
    await user.dblClick(screen.getByRole('img', { name: text.label }))
    const frame = screen.getByRole('group', { name: `Write in ${text.label}` })
    const word = within(frame).getAllByRole('textbox')[0] as HTMLElement
    expect(document.activeElement).toBe(word)
    await user.clear(word)
    await user.type(word, 'Hello{Control>}{Enter}{/Control}')
    expect(screen.queryByRole('group', { name: /^Write in/ })).toBeNull()
    expect(wordsOf(session.document(), text.id)).toContain('Hello')
    expect(document.activeElement).toBe(screen.getByRole('treeitem', { selected: true }))
    expect(editor.state().history.canUndo).toBe(true)
  })

  // Escape that wrote what was typed would leave nothing that gives up.
  test('open with F2 from the outline, and Escape gives back what the report holds', async () => {
    const { session, editor, text, user } = open()
    const before = session.document()
    act(() => void editor.dispatch({ type: 'select', id: text.id }))
    act(() => screen.getByRole('treeitem', { selected: true }).focus())
    await user.keyboard('{F2}')
    const frame = screen.getByRole('group', { name: /^Write in/ })
    await user.type(within(frame).getAllByRole('textbox')[0] as HTMLElement, 'xyz')
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('group', { name: /^Write in/ })).toBeNull()
    expect(session.document()).toBe(before)
    expect(document.activeElement).toBe(screen.getByRole('treeitem', { selected: true }))
  })

  // Leaving is not giving up: the properties write what a field held when it
  // is left, and so does the page.
  test('left for another control, are written, and the keyboard stays where it went', async () => {
    const { session, text, user } = open()
    await user.dblClick(screen.getByRole('img', { name: text.label }))
    const word = within(screen.getByRole('group', { name: /^Write in/ })).getAllByRole('textbox')[0] as HTMLElement
    await user.clear(word)
    await user.type(word, 'Left')
    const to = screen.getByRole('button', { name: 'Zoom in' })
    act(() => to.focus())
    expect(screen.queryByRole('group', { name: /^Write in/ })).toBeNull()
    expect(wordsOf(session.document(), text.id)).toContain('Left')
    expect(document.activeElement).toBe(to)
  })

  // Pressed on the bare page the keyboard goes to nothing, and a frame left
  // open there would write into a text nobody is typing in.
  test('left for nothing, are written and closed', async () => {
    const { session, text, user } = open()
    await user.dblClick(screen.getByRole('img', { name: text.label }))
    const word = within(screen.getByRole('group', { name: /^Write in/ })).getAllByRole('textbox')[0] as HTMLElement
    await user.clear(word)
    await user.type(word, 'Gone')
    act(() => word.blur())
    expect(screen.queryByRole('group', { name: /^Write in/ })).toBeNull()
    expect(wordsOf(session.document(), text.id)).toContain('Gone')
  })

  test('refused, stay open with why', async () => {
    const { session, table, editor, user } = open()
    const column = editor.state().canvas.boxes.find((box) => box.id === table.id && box.column !== undefined)
    const before = session.document()
    await user.dblClick(screen.getByRole('img', { name: column?.label ?? '' }))
    const word = within(screen.getByRole('group', { name: /^Write in/ })).getByRole('textbox')
    await user.clear(word)
    await user.type(word, `${'x'.repeat(20)}`)
    fireEvent.change(word, { target: { value: 'x'.repeat(200_000) } })
    await user.keyboard('{Enter}')
    const again = within(screen.getByRole('group', { name: /^Write in/ })).getByRole('textbox')
    expect(again.getAttribute('aria-invalid')).toBe('true')
    expect(computeAccessibleDescription(again)).not.toBe('')
    expect(session.document()).toBe(before)
  })
})

describe('an edge', () => {
  test('is drawn by the mouse, says its width on the way, and leaves one step', () => {
    const { editor, session, table } = open()
    act(() => void editor.dispatch({ type: 'select', id: table.id }))
    const before = session.document()
    const edge = (): HTMLElement => screen.getAllByRole('separator')[0] as HTMLElement
    fireEvent.pointerDown(edge(), { button: 0, clientX: 100, pointerType: 'mouse' })
    fireEvent.pointerMove(window, { clientX: 120 })
    fireEvent.pointerMove(window, { clientX: 140 })
    expect(edge().textContent).toMatch(/^[\d.]+ mm$/)
    expect(session.document()).toBe(before)
    fireEvent.pointerUp(window, { clientX: 140 })
    expect(edge().textContent).toBe('')
    expect(session.document()).not.toBe(before)
    session.undo()
    expect(session.document()).toEqual(before)
    expect(session.canUndo()).toBe(false)
  })

  test('let go of with Escape, leaves the report as it was', () => {
    const { editor, session, table } = open()
    act(() => void editor.dispatch({ type: 'select', id: table.id }))
    const before = session.document()
    fireEvent.pointerDown(screen.getAllByRole('separator')[0] as HTMLElement, { button: 0, clientX: 100, pointerType: 'mouse' })
    fireEvent.pointerMove(window, { clientX: 140 })
    fireEvent.keyDown(document.body, { key: 'Escape' })
    fireEvent.pointerUp(window, { clientX: 140 })
    expect(session.document()).toBe(before)
  })
})
