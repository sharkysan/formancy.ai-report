/**
 * The page edited on itself, in Angular (0108): a double click opens a
 * box's words, the keyboard's way in and out, and an edge a pointer draws.
 * What both builders do is the shared scenarios'; here is what this one's
 * events have to carry.
 */
import { TestBed } from '@angular/core/testing'
import { BUILDER_SCENARIOS, createReportEditor } from '@formancy/report-builder-core'
import type { ReportDefinition } from '@formancy/report-spec'
import { componentAt } from '@formancy/report-spec'
import { fireEvent, screen, within } from '@testing-library/angular'
import { computeAccessibleDescription } from 'dom-accessibility-api'
import { afterEach, describe, expect, test } from 'vitest'
import { mountBuilder } from './test-mount'
import { sessionOver } from './test-support'
import { press } from './test-user'

afterEach(() => {
  TestBed.resetTestingModule()
})

/** A builder over the first scenario's report that holds a text and a table. */
async function open() {
  for (const scenario of BUILDER_SCENARIOS) {
    const session = sessionOver(scenario.report())
    const editor = createReportEditor(session)
    const { boxes } = editor.state().canvas
    const text = boxes.find((box) => box.kind === 'text')
    const table = boxes.find((box) => box.kind === 'table')
    if (text === undefined || table === undefined) continue
    const { settle } = await mountBuilder(editor)
    return { editor, session, text, table, settle }
  }
  throw new Error('no scenario has a text and a table')
}

const frame = (): HTMLElement | null => screen.queryByRole('group', { name: /^Write in/ })
const firstWord = (): HTMLElement => within(frame() as HTMLElement).getAllByRole('textbox')[0] as HTMLElement
/** `text` typed over what `field` holds: a sentence's words, which the browser edits (0118), or a column's header in its input. */
const typeInto = (field: HTMLElement, text: string): void => {
  if (field instanceof HTMLInputElement) field.value = text
  else field.textContent = text
  fireEvent.input(field)
}
const wordsOf = (report: ReportDefinition, id: string): unknown => {
  const component = componentAt(report, id)?.component
  return component?.kind === 'text' ? component.content.map((run) => (run.kind === 'text' ? run.text : run.kind)) : undefined
}
const selectedRow = (): HTMLElement => screen.getByRole('treeitem', { selected: true })

describe('words typed on the page', () => {
  test('open with a double click, take the keyboard, and are written with Ctrl+Enter', async () => {
    const { session, text, settle } = await open()
    fireEvent.dblClick(screen.getByRole('img', { name: text.label }))
    await settle()
    expect(document.activeElement).toBe(firstWord())
    typeInto(firstWord(), 'Hello')
    fireEvent.keyDown(firstWord(), { key: 'Enter', ctrlKey: true })
    await settle()
    expect(frame()).toBeNull()
    expect(wordsOf(session.document(), text.id)).toContain('Hello')
    expect(document.activeElement).toBe(selectedRow())
  })

  // Escape that wrote what was typed would leave nothing that gives up.
  test('open with F2 from the outline, and Escape gives back what the report holds', async () => {
    const { session, editor, text, settle } = await open()
    const before = session.document()
    editor.dispatch({ type: 'select', id: text.id })
    await settle()
    selectedRow().focus()
    press('F2')
    await settle()
    expect(document.activeElement).toBe(firstWord())
    typeInto(firstWord(), 'xyz')
    fireEvent.keyDown(firstWord(), { key: 'Escape' })
    await settle()
    expect(frame()).toBeNull()
    expect(session.document()).toBe(before)
    expect(document.activeElement).toBe(selectedRow())
  })

  // Leaving is not giving up: the properties write what a field held when it
  // is left, and so does the page.
  test('left for another control, are written, and the keyboard stays where it went', async () => {
    const { session, text, settle } = await open()
    fireEvent.dblClick(screen.getByRole('img', { name: text.label }))
    await settle()
    typeInto(firstWord(), 'Left')
    const to = screen.getByRole('button', { name: 'Zoom in' })
    to.focus()
    await settle()
    expect(frame()).toBeNull()
    expect(wordsOf(session.document(), text.id)).toContain('Left')
    expect(document.activeElement).toBe(to)
  })

  // Pressed on the bare page the keyboard goes to nothing, and a frame left
  // open there would write into a text nobody is typing in.
  test('left for nothing, are written and closed', async () => {
    const { session, text, settle } = await open()
    fireEvent.dblClick(screen.getByRole('img', { name: text.label }))
    await settle()
    typeInto(firstWord(), 'Gone')
    firstWord().blur()
    await settle()
    expect(frame()).toBeNull()
    expect(wordsOf(session.document(), text.id)).toContain('Gone')
  })

  test('refused, stay open with why', async () => {
    const { session, table, editor, settle } = await open()
    const column = editor.state().canvas.boxes.find((box) => box.id === table.id && box.column !== undefined)
    const before = session.document()
    fireEvent.dblClick(screen.getByRole('img', { name: column?.label ?? '' }))
    await settle()
    typeInto(firstWord(), 'x'.repeat(200_000))
    fireEvent.keyDown(firstWord(), { key: 'Enter' })
    await settle()
    expect(firstWord().getAttribute('aria-invalid')).toBe('true')
    expect(computeAccessibleDescription(firstWord())).not.toBe('')
    expect(session.document()).toBe(before)
  })
})

describe('an edge', () => {
  const edge = (): HTMLElement => screen.getAllByRole('separator')[0] as HTMLElement

  test('is drawn by the mouse, says its width on the way, and leaves one step', async () => {
    const { editor, session, table, settle } = await open()
    editor.dispatch({ type: 'select', id: table.id })
    await settle()
    const before = session.document()
    fireEvent.pointerDown(edge(), { button: 0, clientX: 100, pointerType: 'mouse' })
    fireEvent.pointerMove(window, { clientX: 120 })
    fireEvent.pointerMove(window, { clientX: 140 })
    await settle()
    expect(edge().textContent).toMatch(/^[\d.]+ mm$/)
    expect(session.document()).toBe(before)
    fireEvent.pointerUp(window, { clientX: 140 })
    await settle()
    expect(edge().textContent).toBe('')
    expect(session.document()).not.toBe(before)
    session.undo()
    expect(session.document()).toEqual(before)
    expect(session.canUndo()).toBe(false)
  })

  test('let go of with Escape, leaves the report as it was', async () => {
    const { editor, session, table, settle } = await open()
    editor.dispatch({ type: 'select', id: table.id })
    await settle()
    const before = session.document()
    fireEvent.pointerDown(edge(), { button: 0, clientX: 100, pointerType: 'mouse' })
    fireEvent.pointerMove(window, { clientX: 140 })
    fireEvent.keyDown(document.body, { key: 'Escape' })
    fireEvent.pointerUp(window, { clientX: 140 })
    await settle()
    expect(session.document()).toBe(before)
  })
})
