import { STARTER_CUSTOMERS, STARTER_IMAGES, STARTERS } from '@formancy/report-corpus'
import { componentAt, mmToPt, ptToMm, walkComponents } from '@formancy/report-spec'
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
    const tops = [...shown.querySelectorAll<HTMLElement>('.paper-plus[data-place]')].map((plus) => Number.parseFloat(plus.style.top) + 12)
    const from = ((tops.at(-1) ?? 0) + (tops.at(-2) ?? 0)) / 2
    const drag = (to: number, end: () => void): void => {
      fireEvent.pointerDown(page, { button: 0, pointerType: 'mouse', clientX: 70 * scale, clientY: from })
      fireEvent.pointerMove(window, { clientX: 90 * scale, clientY: to })
      end()
    }
    // A hand that shakes, a word marked across, and a part brought back to where it stood move nothing: each put it over the table.
    for (const to of [from + 6, from]) drag(to, () => fireEvent.pointerUp(window))
    drag(tops.at(-3) ?? 0, () => {
      fireEvent.pointerMove(window, { clientX: 90 * scale, clientY: from + 1 })
      fireEvent.pointerUp(window)
    })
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

describe('the space between two parts', () => {
  /** How much white the report has over the payment term, in points. */
  const overTerms = ({ session }: Opened): number =>
    session
      .document()
      .regions.summary.slice(
        0,
        session.document().regions.summary.findIndex(({ id }) => id === 'terms'),
      )
      .reduce((sum, component) => sum + (component.kind === 'spacer' ? component.height : 0), 0)
  const LABEL = 'Abstand zwischen «Positionen und Total» und «Zahlungsfrist», in Millimetern'

  // The one way to it was a spacer nobody can see, in an outline, in points.
  test('is typed in millimetres in the list, with a comma or an arrow, taken by Enter, and given back by Escape', async () => {
    const opened = mount('invoice')
    const user = userEvent.setup()
    await user.click(part(/^Zahlungsfrist/))
    const field = within(list()).getByRole<HTMLInputElement>('textbox', { name: t('space.over') })
    // Under it stands the payment part, at the foot of its page whatever is over it.
    expect([field.value, within(list()).queryByRole('textbox', { name: t('space.under') })]).toEqual(['4.2', null])
    const before = opened.session.document()
    await user.click(field)
    await user.keyboard('40{Escape}')
    // Left and entered as it is, the hundredth it stands for stays: 12 points are 4.23 millimetres.
    await user.keyboard('{Enter}')
    expect([field.value, opened.session.document()]).toEqual(['4.2', before])
    expect(part(/^Zahlungsfrist/).getAttribute('aria-expanded')).toBe('true')
    await user.clear(field)
    await user.type(field, '7,5{Enter}')
    expect([overTerms(opened), field.value]).toEqual([mmToPt(7.5), '7.5'])
    expect(within(list()).getByText('Abstand: 7.5 mm.')).toBeTruthy()
    await user.keyboard('{ArrowUp}{ArrowUp}{ArrowDown}{Enter}')
    expect(overTerms(opened)).toBe(mmToPt(8))
    // The field gave its number back, the page did not, and leaving the field set the old one as something new.
    await user.keyboard('{Control>}z{/Control}')
    expect([overTerms(opened), field.value]).toEqual([mmToPt(7.5), '7.5'])
    expect((await axe.run(list(), { rules: { 'color-contrast': { enabled: false } } })).violations.map(({ id }) => id)).toEqual([])
  })

  // What no page has room for was refused where the list says nothing of it.
  test('says why it takes no more than a page has room for, and takes no word for a number', async () => {
    const opened = mount('invoice')
    const user = userEvent.setup()
    await user.click(part(/^Zahlungsfrist/))
    const field = within(list()).getByRole<HTMLInputElement>('textbox', { name: t('space.over') })
    const before = opened.session.document()
    await user.clear(field)
    await user.type(field, '400{Enter}')
    expect(within(list()).getByRole('alert').textContent).toBe('Es ist Platz für höchstens 257 mm.')
    expect(field.getAttribute('aria-invalid')).toBe('true')
    await user.clear(field)
    await user.type(field, 'viel{Enter}')
    expect([field.value, within(list()).queryByRole('alert'), opened.session.document()]).toEqual(['4.2', null, before])
    // A ruler has both, and "1.5 cm" was dropped without a word.
    await user.clear(field)
    await user.type(field, '1,5 cm{Enter}')
    expect([field.value, overTerms(opened)]).toEqual(['15', mmToPt(15)])
  })

  test('is drawn on the page by its white in whole millimetres, its number at the pointer, in one step, and Escape lets it be', async () => {
    const opened = mount('invoice')
    const before = opened.session.document()
    const shown = await paper()
    await waitFor(() => expect(shown.querySelector('.paper-tools:not([data-busy])')).not.toBeNull())
    const page = within(shown).getByRole('group', { name: 'Seite 1 von 1' })
    const scale = Number(page.style.getPropertyValue('--total-scale-factor'))
    // White prints nothing, and is found by nobody but a pointer: the list has the same for the keyboard.
    const white = shown.querySelector('[data-white="terms"]') as HTMLElement
    const drag = (millimetres: number, end: () => void): void => {
      fireEvent.pointerDown(white, { button: 0, pointerType: 'mouse', clientX: 300, clientY: 500 })
      fireEvent.pointerMove(window, { clientX: 300, clientY: 500 + mmToPt(millimetres) * scale })
      end()
    }
    drag(0.5, () => fireEvent.pointerUp(window))
    drag(20, () => {
      expect(within(shown).getByText('24 mm')).toBeTruthy()
      fireEvent.keyDown(window, { key: 'Escape' })
    })
    // The button let go after it is a click on the page, which asked what should stand there.
    await new Promise((after) => setTimeout(after, 5))
    fireEvent.pointerUp(window)
    fireEvent.click(white)
    expect([opened.session.document(), screen.queryByRole('menu')]).toEqual([before, null])
    drag(20, () => fireEvent.pointerUp(window))
    expect(overTerms(opened)).toBe(mmToPt(24))
    fireEvent.click(within(list()).getByRole('button', { name: t('questions.undo') }))
    expect(opened.session.document()).toEqual(before)
  })

  // "Pull, then correct": for a second after the first the page looked ready, and took nothing.
  test('is pulled again at once, before the first is printed, and goes on from where it is seen', async () => {
    const opened = mount('invoice')
    const shown = await paper()
    await waitFor(() => expect(shown.querySelector('.paper-tools:not([data-busy])')).not.toBeNull())
    const scale = Number(within(shown).getByRole('group', { name: 'Seite 1 von 1' }).style.getPropertyValue('--total-scale-factor'))
    const pull = (millimetres: number): string | null => {
      fireEvent.pointerDown(shown.querySelector('[data-white="terms"]') as HTMLElement, { button: 0, pointerType: 'mouse', clientX: 300, clientY: 500 })
      fireEvent.pointerMove(window, { clientX: 300, clientY: 500 + mmToPt(millimetres) * scale })
      const says = shown.querySelector('.paper-taken')?.textContent ?? null
      fireEvent.pointerUp(window)
      return says
    }
    expect([pull(20), pull(-10), pull(5)]).toEqual(['24 mm', '14 mm', '19 mm'])
    expect(shown.querySelector('.paper-tools[data-busy]')).not.toBeNull()
    expect(overTerms(opened)).toBe(mmToPt(19))
  })

  // On the quotation the white over its first line is every page's: it was pulled again and again, and said nothing.
  test('says why, where what is pulled does not move', async () => {
    mount('quotation')
    const shown = await paper()
    await waitFor(() => expect(shown.querySelector('.paper-tools:not([data-busy])')).not.toBeNull())
    const page = within(shown).getByRole('group', { name: 'Seite 1 von 1' })
    vi.spyOn(page, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 900, 1270))
    fireEvent.pointerDown(page, { button: 0, pointerType: 'mouse', clientX: 300, clientY: 20 })
    fireEvent.pointerMove(window, { clientX: 300, clientY: 60 })
    expect(within(shown).getByText(t('pull.everyPage'))).toBeTruthy()
    fireEvent.pointerUp(window)
    fireEvent.click(page, { clientX: 300, clientY: 60 })
    expect([within(shown).queryByText(t('pull.everyPage')), screen.queryByRole('menu')]).toEqual([null, null])
  })

  // Whoever wants the sentence lower takes the sentence: it sprang back, and "it cannot be done".
  test('is what a part pulled a little changes, as long as no other place is nearer', async () => {
    const opened = mount('invoice')
    const shown = await paper()
    await waitFor(() => expect(shown.querySelector('.paper-tools:not([data-busy])')).not.toBeNull())
    const page = within(shown).getByRole('group', { name: 'Seite 1 von 1' })
    const scale = Number(page.style.getPropertyValue('--total-scale-factor'))
    vi.spyOn(page, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 595.28 * scale, 841.89 * scale))
    const tops = [...shown.querySelectorAll<HTMLElement>('.paper-plus[data-place]')].map((plus) => Number.parseFloat(plus.style.top) + 12)
    const from = ((tops.at(-1) ?? 0) + (tops.at(-2) ?? 0)) / 2
    fireEvent.pointerDown(page, { button: 0, pointerType: 'mouse', clientX: 70 * scale, clientY: from })
    fireEvent.pointerMove(window, { clientX: 90 * scale, clientY: from + mmToPt(20) * scale })
    expect(within(shown).getByText('24 mm')).toBeTruthy()
    fireEvent.pointerUp(window)
    expect([overTerms(opened), summary(opened).at(-1)]).toEqual([mmToPt(24), 'terms'])
  })

  // The margin a letterhead needs is the paper's white over the logo: it answered in eight pixels, and said 0 under it.
  test('is over the first part what stands between it and the paper’s edge', async () => {
    const opened = mount('invoice')
    const user = userEvent.setup()
    await user.click(part(/^Logo/))
    const field = within(list()).getByRole<HTMLInputElement>('textbox', { name: t('space.edge') })
    expect(field.value).toBe('20')
    await user.clear(field)
    await user.type(field, '45{Enter}')
    expect(opened.session.document().regions.reportHeader[0]).toMatchObject({ kind: 'spacer', height: mmToPt(25) })
    await user.clear(field)
    await user.type(field, '10{Enter}')
    expect(within(list()).getByRole('alert').textContent).toBe('Hier bleiben mindestens 20 mm.')
  })

  test('is a number at the open part on the page too, called by what it is between', async () => {
    const opened = mount('invoice')
    const user = userEvent.setup()
    await user.click(part(/^Zahlungsfrist/))
    const field = await within(await paper()).findByRole<HTMLInputElement>('textbox', { name: LABEL })
    await user.clear(field)
    await user.type(field, '12{Enter}')
    expect(overTerms(opened)).toBe(mmToPt(12))
  })

  // "Spacing" put a part nobody can see on the page, beside the white that was there: two numbers for one gap.
  test('is what "Abstand" opens at a place, a little more than it was, for a number to be typed', async () => {
    const opened = mount('invoice')
    const user = userEvent.setup()
    const shown = await paper()
    const plus = await within(shown).findByRole('button', { name: 'Nach «Positionen und Total» einfügen' })
    await waitFor(() => expect(plus.closest('.paper-tools')?.getAttribute('data-busy')).toBeNull())
    const spacers = kinds(opened).filter((kind) => kind === 'spacer').length
    await user.click(plus)
    await user.click(screen.getByRole('menuitem', { name: t('place.spacer') }))
    const field = within(shown).getByRole<HTMLInputElement>('textbox', { name: LABEL })
    expect([document.activeElement, field.value, overTerms(opened)]).toEqual([field, '9', 12])
    await user.keyboard('15{Enter}')
    expect([overTerms(opened), kinds(opened).filter((kind) => kind === 'spacer').length]).toEqual([mmToPt(15), spacers])
    // Under the last there is nothing it could be over.
    await user.click(within(shown).getByRole('button', { name: 'Nach «Zahlungsfrist» einfügen' }))
    expect(screen.queryByRole('menuitem', { name: t('place.spacer') })).toBeNull()
  })

  test('is opened under a part from the list as well', async () => {
    const opened = mount('invoice')
    const user = userEvent.setup()
    await user.click(part(/^Positionen und Total/))
    await user.click(within(list()).getByRole('button', { name: t('part.below') }))
    await user.click(screen.getByRole('menuitem', { name: t('place.spacer') }))
    const field = within(list()).getByRole<HTMLInputElement>('textbox', { name: t('space.under') })
    expect([document.activeElement, field.value]).toEqual([field, '9'])
    // Left by the keyboard, it is taken.
    await user.tab()
    expect([overTerms(opened), componentAt(opened.session.document(), 'summary-gap') === undefined]).toEqual([mmToPt(9), false])
  })
})

describe('parts beside each other', () => {
  /** What stands in the invoice's head, a row as its columns' widths and what is in them, white left out. */
  const head = ({ session }: Opened): readonly string[] =>
    session
      .document()
      .regions.reportHeader.flatMap((component) =>
        component.kind === 'spacer'
          ? []
          : component.kind === 'columns'
            ? [
                component.columns
                  .map(
                    ({ width, components }) =>
                      `${width === 'fill' ? 'rest' : String(Math.round(ptToMm(width)))} ${components.map(({ id }) => id).join() || '-'}`,
                  )
                  .join(' | '),
              ]
            : [component.id],
      )

  // The report's own word for it is a columns block, in an outline, with a width in points.
  test('are put so from the list, their widths typed, and taken apart, all by the keyboard', async () => {
    const opened = mount('invoice')
    const user = userEvent.setup()
    await user.click(part(/^Logo/))
    expect(within(list()).queryByRole('textbox', { name: t('row.width') })).toBeNull()
    within(list()).getByRole('button', { name: 'Rechts neben «Absender»' }).focus()
    await user.keyboard('{Enter}')
    // The sender keeps its one line: it is more than half the page.
    const [first] = head(opened)
    expect(first).toMatch(/^1\d\d sender \| rest logo$/)
    expect(within(list()).getByText('«Logo» steht jetzt neben «Absender».')).toBeTruthy()
    const width = within(list()).getByRole<HTMLInputElement>('textbox', { name: t('row.width') })
    // The button went with it, and left the keyboard on nothing.
    await waitFor(() => expect(document.activeElement).toBe(width))
    expect(part(/^Absender/).textContent).toContain('neben Logo')
    await user.clear(width)
    await user.type(width, '50{Enter}')
    // Of the last it is the edge at its left that goes.
    expect(head(opened)[0]).toBe('115 sender | rest logo')
    await user.clear(width)
    await user.type(width, '168{Enter}')
    expect(within(list()).getByRole('alert').textContent).toBe('Hier passen 15 bis 155 mm.')
    await user.keyboard('{Escape}')
    const at = within(list()).getByRole('group', { name: 'Wo «Logo» steht' })
    await user.click(within(at).getByRole('button', { name: t('align.right') }))
    expect(within(at).getByRole('button', { pressed: true }).textContent).toBe(t('align.right'))
    expect((await axe.run(list(), { rules: { 'color-contrast': { enabled: false } } })).violations.map(({ id }) => id)).toEqual([])
    await user.click(within(list()).getByRole('button', { name: t('part.up') }))
    expect(head(opened).slice(0, 2)).toEqual(['rest - | 15 logo', 'sender'])
  })

  test('are put so by the mouse, at the line beside the part it is level with, and Escape lets them be', async () => {
    const opened = mount('invoice')
    const before = opened.session.document()
    const shown = await paper()
    await waitFor(() => expect(shown.querySelector('.paper-tools:not([data-busy])')).not.toBeNull())
    const page = within(shown).getByRole('group', { name: 'Seite 1 von 1' })
    const scale = Number(page.style.getPropertyValue('--total-scale-factor'))
    vi.spyOn(page, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 595.28 * scale, 841.89 * scale))
    const [, afterLogo = 0, afterSender = 0, afterTop = 0] = [...shown.querySelectorAll<HTMLElement>('.paper-plus[data-place]')].map(
      (plus) => Number.parseFloat(plus.style.top) + 12,
    )
    const drag = (x: number, y: number, end: () => void): void => {
      fireEvent.pointerDown(page, { button: 0, pointerType: 'mouse', clientX: 70 * scale, clientY: 70 * scale })
      fireEvent.pointerMove(window, { clientX: x * scale, clientY: y })
      end()
    }
    const level = (afterLogo + afterSender) / 2
    drag(480, level, () => {
      expect(within(shown).getByText('rechts neben «Absender»')).toBeTruthy()
      expect(shown.querySelector('.paper-upright, .paper-ghost')).not.toBeNull()
      fireEvent.keyDown(window, { key: 'Escape' })
    })
    fireEvent.pointerUp(window)
    expect(opened.session.document()).toBe(before)
    // Beside a table nothing stands: it says so, and lands nowhere. It said so, and stood over the table.
    drag(480, afterTop + 60 * scale, () => {
      expect(within(shown).getByText('Eine Tabelle braucht die ganze Breite. Daneben steht nichts.')).toBeTruthy()
      fireEvent.pointerUp(window)
    })
    expect(opened.session.document()).toBe(before)
    // Let go in the middle of what is free beside it, it stands there; near the sender, right beside it.
    drag(480, level, () => fireEvent.pointerUp(window))
    expect(head(opened)[0]).toMatch(/^1\d\d sender \| rest place-1$/)
    fireEvent.click(within(list()).getByRole('button', { name: t('questions.undo') }))
    await waitFor(() => expect(shown.querySelector('.paper-tools:not([data-busy])')).not.toBeNull())
    drag(405, level, () => fireEvent.pointerUp(window))
    expect(head(opened)[0]).toMatch(/^1\d\d sender \| rest logo$/)
  })

  // Nothing said that a part can be taken; the bar opened under the hand that had just let go, its bin where the next
  // press fell; and a second pull, before the first was printed, went for one of another part.
  test('one under the mouse shows a grip, says where it lands, and leaves the hand alone once it is let go', async () => {
    const opened = mount('invoice')
    const shown = await paper()
    const ready = (): Promise<void> => waitFor(() => expect(shown.querySelector('.paper-tools:not([data-busy])')).not.toBeNull())
    await ready()
    const page = within(shown).getByRole('group', { name: 'Seite 1 von 1' })
    const scale = Number(page.style.getPropertyValue('--total-scale-factor'))
    vi.spyOn(page, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 595.28 * scale, 841.89 * scale))
    const at = { pointerType: 'mouse', clientX: 70 * scale, clientY: 70 * scale }
    fireEvent.pointerMove(page, at)
    expect(shown.querySelector('.paper-hover svg')).not.toBeNull()
    fireEvent.pointerMove(page, { ...at, clientX: 5 })
    expect(shown.querySelector('.paper-hover')).toBeNull()

    const foot = Math.max(...[...shown.querySelectorAll<HTMLElement>('.paper-plus[data-place]')].map((plus) => Number.parseFloat(plus.style.top) + 12))
    fireEvent.pointerDown(page, { ...at, button: 0 })
    fireEvent.pointerMove(window, { clientX: 74 * scale, clientY: foot })
    const tag = within(shown).getByText('unter «Zahlungsfrist»')
    // Drawn over every page: inside the first one it lay behind the second.
    expect(tag.closest('.paper-page')).toBeNull()
    // Opened in the list, which stands over the page where there is no room beside it, it took the page from under the hand.
    const shows = vi.fn()
    HTMLElement.prototype.scrollIntoView = shows
    fireEvent.pointerUp(window)
    expect(summary(opened)).toContain('image')
    await waitFor(() => expect(part(/^Logo/).getAttribute('aria-expanded')).toBe('true'))
    expect(shows).not.toHaveBeenCalled()
    Reflect.deleteProperty(HTMLElement.prototype, 'scrollIntoView')

    // At once again: the page is not the report's yet, and it says so.
    const moved = opened.session.document()
    fireEvent.pointerDown(page, { ...at, button: 0, clientY: 150 * scale })
    fireEvent.pointerMove(window, { clientX: 300 * scale, clientY: 150 * scale })
    const waits = within(shown).queryByText(t('pull.wait'))
    fireEvent.pointerUp(window)
    expect([waits === null, opened.session.document()]).toEqual([false, moved])
    await ready()
    expect(within(shown).queryByRole('button', { name: t('part.remove') })).toBeNull()
    fireEvent.pointerMove(window, { clientX: 300, clientY: 300 })
    fireEvent.pointerMove(window, { clientX: 320, clientY: 300 })
    expect(within(shown).getByRole('button', { name: t('part.remove') })).toBeTruthy()
  })

  // A pull of a finger's width to the side put the address on a line of its own, and the facts under it.
  test('stay beside each other as one is pulled a little to the side', async () => {
    const opened = mount('invoice')
    const before = opened.session.document()
    const shown = await paper()
    await waitFor(() => expect(shown.querySelector('.paper-tools:not([data-busy])')).not.toBeNull())
    const page = within(shown).getByRole('group', { name: 'Seite 1 von 1' })
    const scale = Number(page.style.getPropertyValue('--total-scale-factor'))
    vi.spyOn(page, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 595.28 * scale, 841.89 * scale))
    const [, , over = 0, under = 0] = [...shown.querySelectorAll<HTMLElement>('.paper-plus[data-place]')].map((plus) => Number.parseFloat(plus.style.top) + 12)
    const y = over + (under - over) / 4
    fireEvent.pointerDown(page, { button: 0, pointerType: 'mouse', clientX: 70 * scale, clientY: y })
    fireEvent.pointerMove(window, { clientX: 70 * scale + 40, clientY: y })
    expect(shown.querySelector('.paper-taken')?.textContent).toBe('Adresse des KundenSteht schon dort.')
    fireEvent.pointerUp(window)
    expect(opened.session.document()).toBe(before)
  })

  // "Pull the logo to the right" is what anybody does who wants it at the right.
  test('one pulled to the side by itself stands there', async () => {
    const opened = mount('invoice')
    const shown = await paper()
    await waitFor(() => expect(shown.querySelector('.paper-tools:not([data-busy])')).not.toBeNull())
    const page = within(shown).getByRole('group', { name: 'Seite 1 von 1' })
    const scale = Number(page.style.getPropertyValue('--total-scale-factor'))
    vi.spyOn(page, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 595.28 * scale, 841.89 * scale))
    fireEvent.pointerDown(page, { button: 0, pointerType: 'mouse', clientX: 70 * scale, clientY: 70 * scale })
    fireEvent.pointerMove(window, { clientX: 500 * scale, clientY: 74 * scale })
    expect(within(shown).getByText(t('align.right'))).toBeTruthy()
    fireEvent.pointerUp(window)
    expect(head(opened)[0]).toBe('rest - | 15 logo')
    expect(within(list()).getByText('«Logo» steht jetzt rechts.')).toBeTruthy()
  })

  test('have an edge between them that the mouse pulls, both widths said', async () => {
    const opened = mount('invoice')
    const shown = await paper()
    await waitFor(() => expect(shown.querySelector('.paper-tools:not([data-busy])')).not.toBeNull())
    const page = within(shown).getByRole('group', { name: 'Seite 1 von 1' })
    const scale = Number(page.style.getPropertyValue('--total-scale-factor'))
    const edge = shown.querySelector('[data-edge]') as HTMLElement
    fireEvent.pointerDown(edge, { button: 0, pointerType: 'mouse', clientX: 400, clientY: 300 })
    fireEvent.pointerMove(window, { clientX: 400 - mmToPt(13) * scale, clientY: 302 })
    const said = [...shown.querySelectorAll('.paper-span')].map((span) => span.textContent)
    fireEvent.pointerUp(window)
    expect(said).toEqual(['90 mm', '80 mm'])
    expect(head(opened).at(-1)).toBe('rest recipient | 80 invoice-facts')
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
