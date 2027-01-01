import { STARTER_CUSTOMERS, STARTER_IMAGES, STARTERS } from '@formancy/report-corpus'
import { MAX_TEXT_LENGTH, componentAt, walkComponents } from '@formancy/report-spec'
import type { TextComponent } from '@formancy/report-spec'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import { studioImages } from '../images/image-store.js'
import { decodeStarters, encodeStarters } from '../starters/codec.js'
import { studioStarters } from '../starters/starters.js'
import { createWorkspace } from '../workspace.js'
import type { Opened, Workspace } from '../workspace.js'
import type { PreviewOutcome, PreviewRequest } from './pipeline.js'
import { PreviewPane } from './preview-pane.js'

/**
 * A text's words written on the Preview's paper (0123): a starter resolved
 * and drawn by the real pipeline, over a PDF.js stand-in and a canvas that
 * gives every character one width, since jsdom has neither. Where the words
 * stand, and that they break as the PDF does, is the browser gate's
 * (`scripts/gate-on-paper.mjs`); here is when they open, what they write
 * and when they go. The words over the page are found by their role and
 * name; that they still lie there, once written, by their class, since they
 * are inert then and in no accessibility tree.
 */

const seen = vi.hoisted(() => ({ outcomes: [] as unknown[], held: null as Promise<void> | null }))

vi.mock('./pipeline.js', async (importOriginal) => {
  const pipeline = await importOriginal<typeof import('./pipeline.js')>()
  return {
    ...pipeline,
    preview: async (request: PreviewRequest, signal: AbortSignal): Promise<PreviewOutcome> => {
      const outcome = await pipeline.preview(request, signal)
      await seen.held
      seen.outcomes.push(outcome)
      return outcome
    },
  }
})
vi.mock('./pdf-document.js', () => ({
  loadPdf: () => ({
    promise: Promise.resolve({
      pageCount: 2,
      pageSize: () => Promise.resolve({ width: 595.28, height: 841.89 }),
      drawPage: () => ({ done: Promise.resolve(), cancel: () => undefined }),
    }),
    destroy: () => undefined,
  }),
}))

const { starters, images } = decodeStarters(
  encodeStarters(
    STARTERS.map((starter) => ({ ...starter, customers: STARTER_CUSTOMERS[starter.id] ?? [] })),
    STARTER_IMAGES,
  ),
)
const kept = studioImages(images)
let workspace: Workspace | undefined

beforeAll(() => {
  URL.createObjectURL = () => 'blob:on-paper'
  URL.revokeObjectURL = () => undefined
  const context = {
    font: '',
    fontKerning: '',
    textRendering: '',
    measureText: (text: string) => ({ width: text.length * 512 }),
    getImageData: () => ({ data: [255, 255, 255, 255] }),
  }
  HTMLCanvasElement.prototype.getContext = (() => context) as unknown as typeof HTMLCanvasElement.prototype.getContext
  // jsdom loads no font: a face is loaded as soon as it is asked for.
  vi.stubGlobal(
    'FontFace',
    class {
      load(): Promise<unknown> {
        return Promise.resolve(this)
      }
    },
  )
  Object.defineProperty(document, 'fonts', { configurable: true, value: new Set() })
})
afterEach(() => {
  cleanup()
  workspace?.dispose()
  seen.outcomes.length = 0
  seen.held = null
})

async function opened(id: string): Promise<Opened> {
  workspace = createWorkspace(studioStarters(starters), { images: kept.store, assets: kept.resolve })
  const over = workspace.open(id)
  render(<PreviewPane id="preview" place="beside" opened={over} images={kept.resolve} select={() => undefined} />)
  await waitFor(() => expect(screen.getByRole('region', { name: 'PDF pages' }).getAttribute('aria-busy')).toBe('false'))
  return over
}
const select = ({ editor }: Opened, id: string): void => act(() => void editor.dispatch({ type: 'select', id }))
const tool = (): HTMLElement => screen.getByRole('button', { name: 'Write on the page' })
const why = (): string => document.getElementById(tool().getAttribute('aria-describedby') ?? '')?.textContent ?? ''
const words = (): HTMLElement | null => screen.queryByRole('textbox', { name: /, on the page$/ })
/** `more` typed after the words, as a browser reports it: user-event types into no element the browser edits. */
function type(more: string): void {
  const box = words()!
  const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT)
  let last = walker.nextNode() as Text
  for (let next = walker.nextNode(); next !== null; next = walker.nextNode()) last = next as Text
  last.data += more
  document.getSelection()?.collapse(last, last.data.length)
  fireEvent.input(box)
}
const press = (key: string, held: { readonly ctrlKey?: boolean } = {}): void => void fireEvent.keyDown(document.activeElement!, { key, ...held })
const lies = (): boolean => document.querySelector('.paper-writing') !== null
const content = ({ session }: Opened, id: string): TextComponent['content'] => (componentAt(session.document(), id)!.component as TextComponent).content

describe('a text written on the paper', () => {
  // The old words came back for as long as the page took to be drawn: a
  // person who wrote "2027" saw "2026" again, and wrote it once more.
  test('is one step of the report, and lies over the old words until the page has the new ones', async () => {
    const user = userEvent.setup()
    const over = await opened('quotation')
    select(over, 'terms')
    await user.click(tool())
    await waitFor(() => expect(words()).not.toBeNull())
    expect(document.activeElement).toBe(words())
    expect(words()!.textContent).toBe('Zahlbar innert 30 Tagen netto.')
    let print = (): void => undefined
    seen.held = new Promise((resolve) => (print = resolve))
    type(' Danke.')
    press('Enter', { ctrlKey: true })
    expect(content(over, 'terms')).toEqual([{ kind: 'text', text: 'Zahlbar innert 30 Tagen netto. Danke.' }])
    expect(document.activeElement).toBe(screen.getByRole('region', { name: 'PDF pages' }))
    await waitFor(() => expect(screen.getByRole('region', { name: 'PDF pages' }).getAttribute('aria-busy')).toBe('true'))
    expect(lies()).toBe(true)
    expect(document.querySelector<HTMLElement>('.paper-writing')!.inert).toBe(true)
    print()
    await waitFor(() => expect(lies()).toBe(false))
    act(() => void over.editor.dispatch({ type: 'undo' }))
    expect(content(over, 'terms')).toEqual([{ kind: 'text', text: 'Zahlbar innert 30 Tagen netto.' }])
  })

  test('is written when the keyboard goes elsewhere, and left as it was with Escape', async () => {
    const over = await opened('quotation')
    select(over, 'terms')
    act(() => screen.getByRole('region', { name: 'PDF pages' }).focus())
    press('Enter')
    await waitFor(() => expect(words()).not.toBeNull())
    type('!')
    press('Escape')
    expect(lies()).toBe(false)
    expect(content(over, 'terms')).toEqual([{ kind: 'text', text: 'Zahlbar innert 30 Tagen netto.' }])
    press('Enter')
    await waitFor(() => expect(words()).not.toBeNull())
    type('!')
    act(() => screen.getByRole('button', { name: 'Fit width' }).focus())
    expect(content(over, 'terms')).toEqual([{ kind: 'text', text: 'Zahlbar innert 30 Tagen netto.!' }])
  })

  // Refused and closed, what a person typed would be gone, and nothing said.
  test('stays open with what was typed where the report refuses it, and says why', async () => {
    const user = userEvent.setup()
    const over = await opened('quotation')
    select(over, 'terms')
    await user.click(tool())
    await waitFor(() => expect(words()).not.toBeNull())
    type(' more'.repeat(MAX_TEXT_LENGTH / 5))
    press('Enter', { ctrlKey: true })
    expect(words()!.getAttribute('aria-invalid')).toBe('true')
    expect(document.getElementById(words()!.getAttribute('aria-describedby')!)!.textContent).not.toBe('')
    expect(document.activeElement).toBe(words())
    press('Escape')
    expect(lies()).toBe(false)
  })

  test('opens at a double click, and says why where this customer reads another text', async () => {
    const over = await opened('flat-handover')
    const page = screen.getAllByRole('group', { name: /^Page 1 of/ })[0]!
    const scale = Number(page.style.getPropertyValue('--total-scale-factor'))
    const printed = seen.outcomes.at(-1) as Extract<PreviewOutcome, { kind: 'printed' }>
    const at = printed.texts.find(({ component }) => component === 'flat')!
    const point = { clientX: (at.left + 10) * scale, clientY: (at.lines[0]!.top + 5) * scale }
    fireEvent.doubleClick(page, point)
    await waitFor(() => expect(words()).not.toBeNull())
    expect(over.editor.state().selection).toEqual({ id: 'flat' })
    expect(words()!.textContent).toBe('Beispielweg 14, 3000 Bern, 2. Obergeschoss links')
    fireEvent.keyDown(words()!, { key: 'Escape' })
    await userEvent.setup().selectOptions(screen.getByRole('combobox', { name: 'Example' }), 'Mia Frei')
    await waitFor(() => expect(seen.outcomes).toHaveLength(2))
    await waitFor(() => expect(screen.getByRole('region', { name: 'PDF pages' }).getAttribute('aria-busy')).toBe('false'))
    fireEvent.doubleClick(page, point)
    expect((await screen.findByRole('alert')).textContent).toBe('This customer does not read this text as it is written here. It is edited in the properties.')
    expect(words()).toBeNull()
    // Said of that text alone.
    select(over, 'title')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  test('is opened on a larger page, where its letters were too small to write in', async () => {
    const user = userEvent.setup()
    const over = await opened('quotation')
    const scale = (): number => Number(screen.getAllByRole('group', { name: /^Page 1 of/ })[0]!.style.getPropertyValue('--total-scale-factor'))
    for (let press = 0; press < 6; press++) await user.click(screen.getByRole('button', { name: 'Zoom out' }))
    expect(scale()).toBeLessThan(1)
    select(over, 'terms')
    await user.click(tool())
    await waitFor(() => expect(words()).not.toBeNull())
    // Its words are set in ten points, which 83 % makes eleven pixels of.
    expect(scale()).toBeCloseTo(0.83 * (4 / 3), 9)
  })

  test('is not offered of what is no text, of nothing, and in another language than the report’s own', async () => {
    const over = await opened('payment-reminder')
    expect([tool().getAttribute('aria-disabled'), why()]).toEqual(['true', 'Select a text first.'])
    // Opened in English, the reminder prints in English, which is not the
    // report's own: writing on the paper is then refused for that reason
    // before it is refused as no text. The report's own language is shown
    // first, so that a table is refused as no text.
    act(() => void over.editor.dispatch({ type: 'setLanguage', locale: 'de-CH' }))
    const table = [...walkComponents(over.session.document())].map(({ component }) => component).find(({ kind }) => kind === 'table')!
    select(over, table.id)
    expect(why()).toBe('This is no text. It is edited in the properties.')
    act(() => void over.editor.dispatch({ type: 'setLanguage', locale: 'fr-CH' }))
    const text = over.editor.state().canvas.boxes.find(({ kind }) => kind === 'text')!
    select(over, text.id)
    expect(why()).toBe('Only the report’s own language is written on the page. The words of this one are in the properties.')
  })
})
