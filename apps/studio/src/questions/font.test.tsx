import { STARTER_CUSTOMERS, STARTER_IMAGES, STARTERS } from '@formancy/report-corpus'
import { componentAt } from '@formancy/report-spec'
import type { PrintStyle } from '@formancy/report-spec'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import axe from 'axe-core'
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import { studioImages } from '../images/image-store.js'
import { decodeStarters, encodeStarters } from '../starters/codec.js'
import { studioStarters } from '../starters/starters.js'
import { Studio } from '../studio.js'
import { studioText } from '../text/text.js'
import { createWorkspace } from '../workspace.js'
import type { Opened, Workspace } from '../workspace.js'

/**
 * How a text of the page is written (0145), by somebody who adapts an
 * invoice and never heard of a style. Found by role and accessible name;
 * how it prints is `preview/printed-font.test.ts`'s.
 */
vi.mock('../preview/pdf-document.js', () => ({
  loadPdf: () => ({
    promise: Promise.resolve({
      pageCount: 1,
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
const shown = studioStarters(starters).filter(({ id }) => id === 'invoice')
const t = studioText('de-CH')
let workspace: Workspace | undefined

beforeAll(() => {
  URL.createObjectURL = () => 'blob:studio-test'
  URL.revokeObjectURL = () => undefined
})
afterEach(() => {
  cleanup()
  workspace?.dispose()
})

function mount(): Opened {
  const kept = studioImages(images)
  workspace = createWorkspace(shown, { locale: 'de-CH', images: kept.store, assets: kept.resolve })
  render(<Studio starters={shown} workspace={workspace} images={kept.resolve} locale="de-CH" opensWith="questions" />)
  return workspace.open('invoice')
}

const list = (): HTMLElement => screen.getByRole('region', { name: t('questions.heading') })
const font = (name: string) => within(within(list()).getByRole('group', { name: t('font.of', { name }) }))
const size = (name: string): HTMLInputElement => font(name).getByRole<HTMLInputElement>('textbox', { name: t('font.size') })
/** The style of the text that prints `words`. */
const styleOf = ({ session }: Opened, id: string): PrintStyle | undefined => {
  const report = session.document()
  return report.styles.find((style) => style.id === componentAt(report, id)?.component.style)
}
/** The invoice's facts opened, on their first text, the title. */
async function facts(): Promise<Opened> {
  const opened = mount()
  await userEvent.click(within(list()).getByRole('button', { name: /^Angaben zur Rechnung/ }))
  await waitFor(() => expect(within(list()).getByRole('button', { name: 'Nummer: R-2026-0731' })).toBeTruthy(), { timeout: 20_000 })
  return opened
}

describe('how a text is written', () => {
  // The first thing whoever adapts an invoice looks for, and no view of the Studio had it.
  test('is made larger, a press at a time, and undone', async () => {
    const opened = await facts()
    expect(size('Rechnung').value).toBe('16')
    await userEvent.click(font('Rechnung').getByRole('button', { name: t('font.larger') }))
    expect(size('Rechnung').value).toBe('18')
    expect(
      opened.session
        .document()
        .styles.filter(({ size: each }) => each === 18)
        .map(({ id }) => id),
    ).toEqual(['title'])
    expect(opened.editor.state().status.text).toBe('Die Schrift ist jetzt 18 Punkt gross.')
    await userEvent.click(within(list()).getByRole('button', { name: t('questions.undo') }))
    expect(size('Rechnung').value).toBe('16')
  })

  // "10,5" is how a size is typed here, and the refusal of a number nobody prints in stands where it was typed.
  test('takes a size typed, with a comma too, and says why it takes none', async () => {
    const opened = await facts()
    await userEvent.clear(size('Rechnung'))
    await userEvent.type(size('Rechnung'), '20,5{Enter}')
    expect(styleOf(opened, 'title')?.size ?? opened.session.document().styles.find(({ size: each }) => each === 20.5)?.size).toBe(20.5)
    await userEvent.clear(size('Rechnung'))
    await userEvent.type(size('Rechnung'), '200{Enter}')
    expect(font('Rechnung').getByRole('alert').textContent).toBe('Eine Schriftgrösse geht von 4 bis 96.')
    await userEvent.type(size('Rechnung'), '{Escape}')
    expect(font('Rechnung').queryByRole('alert')).toBeNull()
    expect(size('Rechnung').value).toBe('20.5')
    await userEvent.clear(size('Rechnung'))
    await userEvent.type(size('Rechnung'), 'gross{Enter}')
    expect(font('Rechnung').getByRole('alert').textContent).toBe('Geben Sie eine Zahl ein.')
  })

  test('is bold, italic and in the logo’s blue, each pressed as it is', async () => {
    const opened = await facts()
    const button = (name: string) => font('Rechnung').getByRole('button', { name })
    expect([button('Fett'), button('Kursiv'), button('Schwarz')].map((each) => each.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'true'])
    await userEvent.click(button('Fett'))
    await userEvent.click(button('Kursiv'))
    await userEvent.click(button('Blau, aus Ihrem Logo'))
    expect([button('Fett'), button('Kursiv'), button('Schwarz'), button('Blau, aus Ihrem Logo')].map((each) => each.getAttribute('aria-pressed'))).toEqual([
      'false',
      'true',
      'false',
      'true',
    ])
    expect(opened.session.document().styles.find(({ id }) => id === 'title')).toEqual({ id: 'title', size: 16, italic: true, color: '#1f4e79' })
  })

  // The browser's own chooser tells of every colour the hand passes: one step to undo is the one it is closed with. And yellow on
  // white paper is read by nobody.
  test('takes any other colour, and says of a pale one that it is hard to read', async () => {
    const opened = await facts()
    const other = font('Rechnung').getByLabelText<HTMLInputElement>(t('font.other'))
    fireEvent.input(other, { target: { value: '#ffee00' } })
    expect(opened.session.document().styles.find(({ id }) => id === 'title')?.color).toBeUndefined()
    fireEvent(other, new Event('change', { bubbles: true }))
    expect(opened.session.document().styles.find(({ id }) => id === 'title')?.color).toBe('#ffee00')
    expect(font('Rechnung').getByText(t('font.pale'))).toBeTruthy()
    // And another after it, which was taken for nothing: only the first ever chosen came to the page.
    await userEvent.click(font('Rechnung').getByRole('button', { name: 'Rot' }))
    expect(other.isConnected).toBe(true)
    fireEvent.input(other, { target: { value: '#008040' } })
    fireEvent(other, new Event('change', { bubbles: true }))
    expect(opened.session.document().styles.find(({ id }) => id === 'title')?.color).toBe('#008040')
  })

  // A part of several texts asks each for itself: taken for the part's, "larger" was expected of all of its lines, and an address made
  // larger line by line kept one between two others as it was.
  test('says that it is one line’s alone where others stand with it, and is taken for them in one press', async () => {
    const opened = await facts()
    expect(font('Rechnung').getByText('Gilt nur für diese Zeile.')).toBeTruthy()
    await userEvent.click(font('Rechnung').getByRole('button', { name: 'Kursiv' }))
    await userEvent.click(font('Rechnung').getByRole('button', { name: 'Für alle Zeilen' }))
    expect(['title', 'number', 'issued-on', 'due-on'].map((id) => [styleOf(opened, id)?.size, styleOf(opened, id)?.italic])).toEqual(Array(4).fill([16, true]))
    expect(within(list()).getByText('Alle Zeilen haben jetzt dieselbe Schrift.')).toBeTruthy()
    // Pressed again there is nothing to do, and the keyboard stays where it is.
    expect(font('Rechnung').getByRole('button', { name: 'Für alle Zeilen' }).getAttribute('aria-disabled')).toBe('true')
    await userEvent.click(within(list()).getByRole('button', { name: /^Zahlungsfrist/ }))
    expect(within(list()).queryByText('Gilt nur für diese Zeile.')).toBeNull()
  })

  // Whoever knows a word processor presses Ctrl+B with the hand on the words, and nothing happened.
  test('is bold and italic by the keys every word processor has', async () => {
    const opened = await facts()
    const words = within(list()).getByRole('textbox', { name: t('questions.text') })
    fireEvent.keyDown(words, { key: 'b', ctrlKey: true })
    fireEvent.keyDown(words, { key: 'I', metaKey: true })
    expect([styleOf(opened, 'title')?.bold, styleOf(opened, 'title')?.italic]).toEqual([undefined, true])
    // Others have the letter too: AltGr on a Swiss keyboard is Ctrl and Alt.
    fireEvent.keyDown(words, { key: 'b', ctrlKey: true, altKey: true })
    fireEvent.keyDown(words, { key: 'b' })
    expect(styleOf(opened, 'title')?.bold).toBeUndefined()
  })

  test('names everything it asks', async () => {
    await facts()
    const { violations } = await axe.run(list(), { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } })
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html).join(' ')}`)).toEqual([])
  })
})

describe('on the page', () => {
  /** The paper with its one page, laid where jsdom lays nothing, once it is printed, and a point of it. */
  async function paper() {
    const shown = await screen.findByRole('region', { name: t('pdf.paper') })
    const ready = (): Promise<void> => waitFor(() => expect(shown.querySelector('.paper-tools:not([data-busy])')).not.toBeNull(), { timeout: 20_000 })
    await ready()
    const page = within(shown).getByRole('group', { name: 'Seite 1 von 1' })
    const scale = Number(page.style.getPropertyValue('--total-scale-factor'))
    vi.spyOn(page, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 595.28 * scale, 841.89 * scale))
    const at = (x: number, y: number) => ({ pointerType: 'mouse', button: 0, clientX: x * scale, clientY: y * scale })
    const bar = (): HTMLElement => within(shown).getByRole('group', { name: '«Angaben zur Rechnung» auf dem Blatt' })
    return { shown, ready, page, at, bar }
  }

  // "Larger" is pressed again and again. The second press fell through the bar while the page was printed, and closed the part; and
  // once it was printed the bar had moved, so that the next one fell on white.
  test('is made larger press after press, with the bar where the hand is', async () => {
    const opened = await facts()
    const { ready, bar } = await paper()
    const stood = bar().getAttribute('style')
    const larger = (): HTMLElement => within(bar()).getByRole('button', { name: 'Grösser' })
    for (const _ of [18, 20, 22, 24, 28, 32]) fireEvent.click(larger())
    expect(styleOf(opened, 'title')?.size).toBe(32)
    await ready()
    expect(bar().getAttribute('style')).toBe(stood)
    fireEvent.pointerMove(larger())
    expect(bar().getAttribute('style')).toBe(stood)
    fireEvent.pointerMove(document.body)
    expect(bar().getAttribute('style')).not.toBe(stood)
    // What is not pressed yet, for it is where the last print has it, takes the press all the same.
    fireEvent.click(bar())
    expect(
      within(list())
        .getByRole('button', { name: /^Angaben zur Rechnung/ })
        .getAttribute('aria-expanded'),
    ).toBe('true')
    // The bin is the whole part's, beside signs that are one line's.
    expect(within(bar()).getByRole('button', { name: 'Ganzen Teil entfernen' })).toBeTruthy()
  })

  test('is bold by the keyboard on the paper too', async () => {
    const opened = await facts()
    const { shown } = await paper()
    fireEvent.keyDown(shown, { key: 'b', ctrlKey: true })
    expect(styleOf(opened, 'title')?.bold).toBeUndefined()
  })

  // The grip beside an address went as the mouse reached it, and the press there asked what should stand beside the address.
  test('a part is opened by its grip', async () => {
    mount()
    const { shown, page, at } = await paper()
    fireEvent.pointerMove(page, at(70, 140))
    expect(shown.querySelector('.paper-hover svg')).not.toBeNull()
    fireEvent.pointerMove(page, at(48, 150))
    expect(shown.querySelector('.paper-hover svg')).not.toBeNull()
    fireEvent.pointerDown(page, at(48, 150))
    fireEvent.pointerUp(window)
    fireEvent.click(page, at(48, 150))
    expect(
      within(list())
        .getByRole('button', { name: /^Adresse des Kunden/ })
        .getAttribute('aria-expanded'),
    ).toBe('true')
    expect(within(shown).queryByRole('menu')).toBeNull()
  })

  // On a phone the list is over the page: a second tap on the same words drew their ring again, and what they ask stayed out of sight.
  test('what is pressed again is shown in the list again', async () => {
    mount()
    const { page, at } = await paper()
    const shows = vi.fn()
    HTMLElement.prototype.scrollIntoView = shows
    const tap = (): void => {
      fireEvent.pointerDown(page, { ...at(360, 157), pointerType: 'touch' })
      fireEvent.pointerUp(window)
      fireEvent.click(page, at(360, 157))
    }
    tap()
    await waitFor(() => expect(shows).toHaveBeenCalled())
    expect((shows.mock.contexts.at(-1) as HTMLElement).textContent).toContain('Nummer: ')
    shows.mockClear()
    tap()
    expect(shows).toHaveBeenCalledOnce()
    Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView')
  })
})
