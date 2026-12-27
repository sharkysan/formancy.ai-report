import { STARTER_CUSTOMERS, STARTER_IMAGES, STARTERS } from '@formancy/report-corpus'
import { walkComponents } from '@formancy/report-spec'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import axe from 'axe-core'
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { studioImages } from '../images/image-store.js'
import { decodeStarters, encodeStarters } from '../starters/codec.js'
import { studioStarters } from '../starters/starters.js'
import { Studio } from '../studio.js'
import { studioText } from '../text/text.js'
import { createWorkspace } from '../workspace.js'
import type { Opened, Workspace } from '../workspace.js'

/**
 * The page rearranged by whoever adapts it (0136), in German: something new
 * put on it, a part moved and taken off, from the page and from the list.
 * Found by role and accessible name. jsdom lays nothing out, so the paper is
 * given a width, and a drag its points, by the scale the page says it is
 * drawn at; where these are on the screen is the browser gate's.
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
const t = studioText('de-CH')
let workspace: Workspace | undefined

beforeAll(() => {
  URL.createObjectURL = () => 'blob:studio-test'
  URL.revokeObjectURL = () => undefined
})
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(900)
})
afterEach(() => {
  vi.restoreAllMocks()
  cleanup()
  workspace?.dispose()
})

function mount(id: string): Opened {
  const offered = studioStarters(starters).filter((starter) => starter.id === id)
  const kept = studioImages(images)
  workspace = createWorkspace(offered, { locale: 'de-CH', images: kept.store, assets: kept.resolve })
  render(<Studio starters={offered} workspace={workspace} images={kept.resolve} locale="de-CH" opensWith="questions" />)
  return workspace.open(id)
}

const list = (): HTMLElement => screen.getByRole('region', { name: t('questions.heading') })
const part = (name: RegExp): HTMLElement => within(list()).getByRole('button', { name })
const paper = (): Promise<HTMLElement> => screen.findByRole('region', { name: t('pdf.paper') })
const summary = ({ session }: Opened): readonly string[] => session.document().regions.summary.map(({ kind, id }) => (kind === 'text' ? id : kind))
const kinds = ({ session }: Opened): readonly string[] => walkComponents(session.document()).map(({ component }) => component.kind)

describe('something new', () => {
  // "I cannot add anything, or place it on the page": the one view that
  // shows the page had no way to put a word on it.
  test('is put on the page at the "+" that was pressed, by the keyboard alone, and undone as one step', async () => {
    const opened = mount('invoice')
    const user = userEvent.setup()
    const before = opened.session.document()
    const plus = await within(await paper()).findByRole('button', { name: 'Nach «Zahlungsfrist» einfügen' })
    await waitFor(() => expect(plus.closest('.paper-tools')?.getAttribute('data-busy')).toBeNull())
    plus.focus()
    await user.keyboard('{Enter}')
    const menu = screen.getByRole('menu', { name: t('place.what') })
    expect(document.activeElement).toBe(within(menu).getByRole('menuitem', { name: t('place.text') }))
    expect((await axe.run(document.body, { rules: { 'color-contrast': { enabled: false } } })).violations.map(({ id }) => id)).toEqual([])
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}')
    expect(kinds(opened).filter((kind) => kind === 'line')).toHaveLength(1)
    expect(part(/^Linie/).getAttribute('aria-expanded')).toBe('true')
    expect(within(list()).getByText('Linie eingefügt.')).toBeTruthy()
    expect(screen.queryByRole('menu')).toBeNull()
    // With the keyboard on nothing at all, as a press on the page leaves it, the keys are the page's own.
    ;(document.activeElement as HTMLElement).blur()
    await user.keyboard('{Control>}z{/Control}')
    expect(opened.session.document()).toEqual(before)
  })

  test('is put under a part from the list, and Escape gives the keyboard back', async () => {
    const opened = mount('invoice')
    const user = userEvent.setup()
    await user.click(part(/^Zahlungsfrist/))
    const below = within(list()).getByRole('button', { name: t('part.below') })
    await user.click(below)
    await user.keyboard('{Escape}')
    expect([screen.queryByRole('menu'), document.activeElement]).toEqual([null, below])
    expect(part(/^Zahlungsfrist/).getAttribute('aria-expanded')).toBe('true')
    await user.click(below)
    await user.click(screen.getByRole('menuitem', { name: t('place.text') }))
    expect(summary(opened).slice(-3)).toEqual(['terms', 'spacer', 'text'])
    expect(part(/^Neuer Text/).getAttribute('aria-expanded')).toBe('true')
    // Ready to be typed over: left as it is, it would be sent to a customer, and is marked until it is not.
    const words = within(list()).getByRole('textbox', { name: t('questions.text') })
    await waitFor(() => expect([document.activeElement, String(document.getSelection())]).toEqual([words, 'Neuer Text']))
    expect(part(/^Neuer Text/).textContent).toContain(t('questions.look'))
    // Nothing is said of what is on no print yet.
    expect(part(/^Neuer Text/).textContent).not.toContain(t('questions.notPrinted'))
  })

  // A blank report was a dead end: no part in the list, and nothing on the page.
  test('is what a page with nothing on it offers at once', async () => {
    const opened = mount('blank')
    const user = userEvent.setup()
    await user.click(within(list()).getByRole('menuitem', { name: t('place.text') }))
    expect(opened.session.document().regions.reportHeader).toMatchObject([{ kind: 'text' }])
    // In the language of whoever begins it: a letter begun in German said "New text", and dated itself in English.
    expect([part(/^Neuer Text/).getAttribute('aria-expanded'), opened.session.document().locale]).toEqual(['true', 'de-CH'])
  })
})

describe('a part as a whole', () => {
  test('goes up and off the page from the list, and each is said', async () => {
    const opened = mount('invoice')
    const user = userEvent.setup()
    await user.click(part(/^Zahlungsfrist/))
    const acts = within(within(list()).getByRole('group', { name: '«Zahlungsfrist» verschieben oder entfernen' }))
    // Under it stands the payment part, which goes nowhere.
    expect(acts.getByRole('button', { name: t('part.down') }).getAttribute('aria-disabled')).toBe('true')
    await user.click(acts.getByRole('button', { name: t('part.up') }))
    expect(within(list()).getByText('«Zahlungsfrist» steht jetzt unter «Adresse des Kunden und Angaben zur Rechnung».')).toBeTruthy()
    expect(summary(opened)).not.toContain('terms')
    await user.click(within(list()).getByRole('button', { name: t('part.remove') }))
    expect(within(list()).getByText('«Zahlungsfrist» entfernt.')).toBeTruthy()
    expect(within(list()).queryByRole('button', { name: /^Zahlungsfrist/ })).toBeNull()
    // Nothing is open, so that a press too many takes nothing more, and the keyboard is on what stands there now.
    expect(within(list()).queryByRole('button', { expanded: true })).toBeNull()
    await waitFor(() => expect(document.activeElement?.closest('.part')).not.toBeNull())
  })

  test('of the payment is offered neither', async () => {
    mount('invoice')
    const user = userEvent.setup()
    await user.click(part(/^Zahlteil/))
    expect(within(list()).queryByRole('button', { name: t('part.up') })).toBeNull()
  })

  // Taken by the mouse and let go where the line shows: over the table.
  test('is dragged on the page to the place nearest the pointer, and Escape lets it go where it was', async () => {
    const opened = mount('invoice')
    const before = opened.session.document()
    const shown = await paper()
    await waitFor(() => expect(shown.querySelector('.paper-tools:not([data-busy])')).not.toBeNull())
    const page = within(shown).getByRole('group', { name: 'Seite 1 von 1' })
    const scale = Number(page.style.getPropertyValue('--total-scale-factor'))
    vi.spyOn(page, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 595.28 * scale, 841.89 * scale))
    const tops = [...shown.querySelectorAll<HTMLElement>('.paper-plus')].map((plus) => Number.parseFloat(plus.style.top) + 12)
    const from = ((tops.at(-1) ?? 0) + (tops.at(-2) ?? 0)) / 2
    const drag = (to: number, end: () => void): void => {
      fireEvent.pointerDown(page, { button: 0, pointerType: 'mouse', clientX: 70 * scale, clientY: from })
      fireEvent.pointerMove(window, { clientX: 90 * scale, clientY: to })
      end()
    }
    // A hand that shakes, a word marked across, and a part brought back to where it stands move nothing: each put it over the table.
    for (const to of [from + 6, from, from + 14]) drag(to, () => fireEvent.pointerUp(window))
    expect(opened.session.document()).toBe(before)
    drag(tops.at(-3) ?? 0, () => fireEvent.keyDown(window, { key: 'Escape' }))
    fireEvent.pointerUp(window)
    expect(opened.session.document()).toBe(before)
    drag(tops.at(-3) ?? 0, () => {
      expect(shown.querySelector('[data-lands]')).not.toBeNull()
      fireEvent.pointerUp(window)
    })
    expect(summary(opened)).not.toContain('terms')
    expect(within(list()).getByText('«Zahlungsfrist» steht jetzt unter «Adresse des Kunden und Angaben zur Rechnung».')).toBeTruthy()
  })
})

test('Delete takes the open part off, but not from a field, and not the payment part', async () => {
  const opened = mount('invoice')
  const user = userEvent.setup()
  await user.click(part(/^Zahlungsfrist/))
  await user.click(within(list()).getByRole('textbox', { name: t('questions.text') }))
  await user.keyboard('{Delete}')
  expect(summary(opened)).toContain('terms')
  part(/^Zahlungsfrist/).focus()
  await user.keyboard('{Delete}')
  expect(summary(opened)).not.toContain('terms')
  await user.click(part(/^Zahlteil/))
  part(/^Zahlteil/).focus()
  await user.keyboard('{Delete}')
  expect(opened.session.document().paymentPart).toBeDefined()
})

// Whoever arrives at the Studio first found no way to whose page it is.
test('the bar leads to the legal notice and to what the site keeps', () => {
  mount('invoice')
  const legal = screen.getByRole('navigation', { name: t('legal') })
  expect(
    within(legal)
      .getAllByRole('link')
      .map((link) => link.getAttribute('href')),
  ).toEqual(['https://formancy.ai/legal/', 'https://formancy.ai/privacy/'])
})
