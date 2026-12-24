/**
 * A sentence's field in Angular (0118): what the browser does to an element it
 * edits, and what a person copies, takes back and composes in it. What both
 * builders do from the keyboard is the shared scenarios'; a caret past a
 * value in one press is the browser's own, which the Studio's gate drives.
 *
 * It reads the DOM where the tree has no answer: which element a word
 * stands in, which characters are values, and what is drawn lowered.
 */
import { TestBed } from '@angular/core/testing'
import { createReportEditor, scenarioReport } from '@formancy/report-builder-core'
import type { EditorAction } from '@formancy/report-builder-core'
import { setTitle } from '@formancy/report-core'
import { componentAt } from '@formancy/report-spec'
import type { ReportDefinition, TextComponent } from '@formancy/report-spec'
import { fireEvent, screen } from '@testing-library/angular'
import { afterEach, describe, expect, test } from 'vitest'
import { mountBuilder } from './test-mount'
import { sessionOver } from './test-support'
import { selectText, valueOf } from './test-user'

// This package runs vitest without globals, so Angular's own per-test cleanup is not registered.
afterEach(() => TestBed.resetTestingModule())

/** Pressed as a browser presses it, the keyboard moved to it and the click at once: Testing Library's own events draw what each changed first. */
const pressing = async (name: string): Promise<void> => {
  const button = screen.getByRole('button', { name })
  button.focus()
  button.click()
}

/** The introduction selected in a builder over `addressed()`, its field focused, and how to leave it. */
async function opened() {
  const session = sessionOver(addressed())
  const editor = createReportEditor(session)
  const { settle } = await mountBuilder(editor)
  editor.dispatch({ type: 'select', id: 'intro' })
  await settle()
  box().focus()
  return {
    session: Object.assign(session, { setTitle: () => void session.apply((report) => setTitle(report, 'Changed'), { label: 'Title' }) }),
    editor: async (action: () => EditorAction): Promise<void> => {
      editor.dispatch(action())
      await settle()
    },
    settle,
    leave: async (): Promise<void> => {
      screen.getByRole('button', { name: 'Zoom in' }).focus()
      await settle()
    },
  }
}

/** The introduction, with a customer's name in it and a parameter it may take. */
function addressed(): ReportDefinition {
  const report = scenarioReport()
  const body = report.regions.body.map((component) =>
    component.id === 'intro' && component.kind === 'text' ? { ...component, content: [{ kind: 'text' as const, text: 'Dear ' }, CUSTOMER] } : component,
  )
  return {
    ...report,
    datasets: { header: { id: 'visit', fields: [{ id: 'customer', type: 'string', label: 'Customer', nullable: false }] } },
    parameters: [{ id: 'visitor', type: 'string', label: 'Visitor', required: true }],
    regions: { ...report.regions, body },
  }
}
const CUSTOMER = { kind: 'field', field: { dataset: 'header', field: 'customer' } } as const
const VISITOR = { kind: 'parameter', parameter: 'visitor' } as const
const box = (): HTMLElement => screen.getByRole('textbox', { name: 'Text' })
const content = (report: ReportDefinition): unknown => (componentAt(report, 'intro')?.component as TextComponent).content

/** `html` as the browser leaves the field after an edit of its own, the caret at its end. */
function edited(html: string): void {
  box().innerHTML = html
  document.getSelection()?.selectAllChildren(box())
  document.getSelection()?.collapseToEnd()
  fireEvent.input(box())
}
const paste = (plain: string): boolean =>
  fireEvent.paste(box(), { clipboardData: { getData: (type: string) => (type === 'text/plain' ? plain : '<b>not read</b>') } })
const chip = (): string => box().querySelector('[data-letter]')?.outerHTML ?? ''

describe('a sentence', () => {
  // A browser wraps a new line, a paste and Ctrl+B in elements of its own,
  // each its own way. Kept, they would stand in the field and print
  // nothing; read wrongly, two lines would become one.
  test('is what was typed, whatever elements the browser left it in', async () => {
    const { session, leave } = await opened()
    edited(`Dear ${chip()}<div>and <b>all</b><br>of you</div>`)
    expect(valueOf(box())).toBe('Dear [Customer]\nand all\nof you')
    expect(box().querySelector('div, b')).toBeNull()
    await leave()
    expect(content(session.document())).toEqual([{ kind: 'text', text: 'Dear ' }, CUSTOMER, { kind: 'text', text: '\nand all\nof you' }])
  })

  // Pressed at the end of a line, Enter has to be seen: a browser gives the
  // new line no room unless a break follows it, which is no line of its own.
  test('takes Enter for a line break, and gives the new line room', async () => {
    const { session, leave } = await opened()
    selectText(box(), 6, 6)
    expect(fireEvent.keyDown(box(), { key: 'Enter' })).toBe(false)
    expect(box().lastChild?.nodeName).toBe('BR')
    await leave()
    expect(content(session.document())).toEqual([{ kind: 'text', text: 'Dear ' }, CUSTOMER, { kind: 'text', text: '\n' }])
  })

  // The clipboard holds words alone: pasted as those, a value cut to be
  // moved would be the word "Customer", and print for everyone.
  test('gives a value copied out of it back as that value, and other text as words', async () => {
    const { session, leave } = await opened()
    selectText(box(), 5, 6)
    fireEvent.copy(box())
    const plain = document.getSelection()?.toString() ?? ''
    expect(plain).toBe('Customer')
    selectText(box(), 0, 0)
    expect(paste(plain)).toBe(false)
    expect(valueOf(box())).toBe('[Customer]Dear [Customer]')
    selectText(box(), 1, 1)
    paste(', the Customer\r\n')
    await leave()
    expect(content(session.document())).toEqual([CUSTOMER, { kind: 'text', text: ', the Customer\nDear ' }, CUSTOMER])
  })

  // The browser's undo knows nothing of what was drawn, and the report's
  // would take back a step a person in the middle of a word did not mean.
  test('takes back a paste with Ctrl+Z, makes it again with Ctrl+Y, and leaves the report’s steps alone', async () => {
    const { session, leave } = await opened()
    session.setTitle()
    selectText(box(), 6, 6)
    paste(' and all')
    expect(fireEvent.keyDown(box(), { key: 'z', ctrlKey: true })).toBe(false)
    expect(valueOf(box())).toBe('Dear [Customer]')
    fireEvent.keyDown(box(), { key: 'z', ctrlKey: true })
    expect(session.document().title).toBe('Changed')
    fireEvent.keyDown(box(), { key: 'y', ctrlKey: true })
    expect(valueOf(box())).toBe('Dear [Customer] and all')
    fireEvent.keyDown(box(), { key: 'Z', metaKey: true })
    fireEvent.keyDown(box(), { key: 'Z', metaKey: true, shiftKey: true })
    expect(valueOf(box())).toBe('Dear [Customer] and all')
    fireEvent.keyDown(box(), { key: 'Escape' })
    expect(valueOf(box())).toBe('Dear [Customer]')
    await leave()
    expect(content(session.document())).toEqual([{ kind: 'text', text: 'Dear ' }, CUSTOMER])
  })

  // An accent, a Chinese word or a phone's keyboard composes in the
  // field's own text: drawn anew meanwhile, half a word is lost.
  test('is not drawn while an input method composes in it, and is once that is done', async () => {
    const { editor, leave, settle } = await opened()
    fireEvent.compositionStart(box())
    edited(`Dear ${chip()}<b>´</b>`)
    await editor(() => ({ type: 'zoomIn' }))
    expect(box().querySelector('b')).not.toBeNull()
    fireEvent.compositionEnd(box())
    await settle()
    expect(box().querySelector('b')).toBeNull()
    expect(valueOf(box())).toBe('Dear [Customer]´')
    await leave()
  })

  // Another part of the state -- a zoom, a render's end -- says something
  // new while a person types: drawn from the report, their words would go.
  test('keeps what is being typed while something else changes', async () => {
    const { editor } = await opened()
    edited(`Dear ${chip()}, hello`)
    await editor(() => ({ type: 'zoomIn' }))
    expect(valueOf(box())).toBe('Dear [Customer], hello')
  })

  // Each browser takes a value among words its own way, and one took the
  // letter after it too: the arrows, Backspace and Delete are the field's
  // own there, and the browser's beside words.
  test('goes past a value in one press, and takes one whole', async () => {
    const { session, leave } = await opened()
    selectText(box(), 6, 6)
    expect(fireEvent.keyDown(box(), { key: 'ArrowLeft' })).toBe(false)
    expect(fireEvent.keyDown(box(), { key: 'ArrowLeft' })).toBe(true)
    expect(fireEvent.keyDown(box(), { key: 'ArrowRight', shiftKey: true })).toBe(false)
    expect(document.getSelection()?.toString()).toBe('Customer')
    expect(fireEvent.keyDown(box(), { key: 'ArrowLeft', shiftKey: true })).toBe(false)
    expect(document.getSelection()?.toString()).toBe('')
    fireEvent.keyDown(box(), { key: 'Delete' })
    expect(valueOf(box())).toBe('Dear ')
    fireEvent.keyDown(box(), { key: 'z', ctrlKey: true })
    selectText(box(), 6, 6)
    fireEvent.keyDown(box(), { key: 'Backspace' })
    await leave()
    expect(content(session.document())).toEqual([{ kind: 'text', text: 'Dear ' }])
  })

  // A value dragged is dropped as its words by the browser.
  test('lets nothing be dragged out of it or dropped into it', async () => {
    await opened()
    expect(fireEvent.dragStart(box())).toBe(false)
    expect(fireEvent.drop(box())).toBe(false)
  })

  // Pressing the button leaves the field, which writes it, each value's
  // letter given anew, and acts at once, before anything is drawn again:
  // the digit picked out before must still be the one lowered.
  test('lowers what is selected in words just typed, and shows it lowered', async () => {
    const { session, settle } = await opened()
    selectText(box(), 0, 0)
    fireEvent.click(screen.getByRole('button', { name: 'Insert a value into Text' }))
    await settle()
    fireEvent.click(screen.getByRole('menuitem', { name: 'Parameter: Visitor' }))
    await settle()
    edited(`${box().innerHTML}, H2O`)
    selectText(box(), 10, 11)
    await pressing('Text, subscript')
    await settle()
    expect(content(session.document())).toEqual([
      VISITOR,
      { kind: 'text', text: 'Dear ' },
      CUSTOMER,
      { kind: 'text', text: ', H' },
      { kind: 'text', text: '2', baseline: 'subscript' },
      { kind: 'text', text: 'O' },
    ])
    expect(box().querySelector('sub')?.textContent).toBe('2')
  })

  // Opened by its arrow, the menu is one stop, as Insert's is, and says
  // what may be put in; a caret elsewhere puts it there.
  test('puts in what its menu’s keys reach, where the caret was', async () => {
    const { session, leave, settle } = await opened()
    selectText(box(), 0, 0)
    const button = screen.getByRole('button', { name: 'Insert a value into Text' })
    button.focus()
    fireEvent.keyDown(button, { key: 'ArrowDown' })
    await settle()
    const items = screen.getAllByRole('menuitem')
    expect(items.map((item) => item.textContent)).toEqual(['Customer', 'Parameter: Visitor'])
    expect(document.activeElement).toBe(items[0])
    fireEvent.keyDown(items[0] as HTMLElement, { key: 'End' })
    expect(document.activeElement).toBe(items[1])
    fireEvent.click(items[1] as HTMLElement)
    await settle()
    expect(screen.queryByRole('menu')).toBeNull()
    expect(document.activeElement).toBe(box())
    await leave()
    expect(content(session.document())).toEqual([VISITOR, { kind: 'text', text: 'Dear ' }, CUSTOMER])
  })
})
