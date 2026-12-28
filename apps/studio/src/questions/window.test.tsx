import { STARTER_CUSTOMERS, STARTER_IMAGES, STARTERS } from '@formancy/report-corpus'
import { componentAt } from '@formancy/report-spec'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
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
 * "Window in the envelope" (0141), in German, as somebody in an office is
 * asked it: three buttons at the customer's address, by the keyboard and by
 * their names, and what the rest of the page says of it. Where things stand
 * on the paper is the prints' (`printed-window.test.ts`) and the browser
 * gate's.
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
const asked = (): HTMLElement => within(list()).getByRole('group', { name: 'Fenster im Couvert C5' })
const side = (name: string): HTMLElement => within(asked()).getByRole('button', { name })
const pressed = (): string[] =>
  within(asked())
    .getAllByRole('button')
    .filter((button) => button.getAttribute('aria-pressed') === 'true')
    .map((button) => button.textContent)
const windowOf = ({ session }: Opened): string | undefined => {
  const row = componentAt(session.document(), 'addresses')?.component
  return row?.kind === 'columns' ? row.envelopeWindow : undefined
}

describe('the window of the envelope', () => {
  // Whoever prints an invoice knows the envelope and no millimetre: asked
  // for a distance, nobody got the address into it.
  test('is asked of the address, chosen by the keyboard, said, and undone as one step', async () => {
    const opened = mount('invoice')
    const user = userEvent.setup()
    const before = opened.session.document()
    await user.click(part(/^Adresse des Kunden/))
    expect(pressed()).toEqual(['Keines'])
    side('Links').focus()
    await user.keyboard('{Enter}')
    expect([windowOf(opened), pressed()]).toEqual(['left', ['Links']])
    expect(within(list()).getByText('«Adresse des Kunden» steht jetzt im Fenster links.')).toBeTruthy()
    expect(within(list()).getByText(t('window.says'))).toBeTruthy()
    expect((await axe.run(document.body, { rules: { 'color-contrast': { enabled: false } } })).violations.map(({ id }) => id)).toEqual([])
    // Its place is the window's: no other "left" and "right" is offered, nor a number that would do nothing.
    expect(within(list()).queryByRole('group', { name: t('align.of', { name: 'Adresse des Kunden' }) })).toBeNull()
    expect(within(list()).queryByLabelText(t('space.over'))).toBeNull()
    await user.click(screen.getByRole('button', { name: t('questions.undo') }))
    expect(opened.session.document()).toEqual(before)
    expect(pressed()).toEqual(['Keines'])
  })

  test('is asked of nothing else on the page', async () => {
    mount('invoice')
    const user = userEvent.setup()
    for (const name of [/^Logo/, /^Absender/, /^Angaben zur Rechnung/, /^Positionen/]) {
      await user.click(part(name))
      expect(within(list()).queryByRole('group', { name: 'Fenster im Couvert C5' }), String(name)).toBeNull()
    }
  })

  // The number that is not there any more, and the logo that grows no
  // larger, are said to be the window's: a button that does nothing is
  // taken for one that is broken.
  test('is why a space beside it is not asked, and why the logo grows no larger', async () => {
    mount('invoice')
    const user = userEvent.setup()
    await user.click(part(/^Adresse des Kunden/))
    await user.click(side('Rechts'))
    await user.click(part(/^Absender/))
    expect(within(list()).getByText(t('space.window'))).toBeTruthy()
    expect(within(list()).queryByLabelText(t('space.under'))).toBeNull()
    await user.click(part(/^Logo/))
    const why = (): string | null | undefined => {
      const larger = within(list()).getByRole('button', { name: t('picture.larger') })
      expect(larger.getAttribute('aria-disabled')).toBe('true')
      return document.getElementById(larger.getAttribute('aria-describedby') ?? '')?.textContent
    }
    expect(why()).toBe('Grösser hat es über dem Couvertfenster keinen Platz.')
    // At the right of the sender it is out of sight of a window at the left: the way out is said where there is one.
    await user.click(part(/^Adresse des Kunden/))
    await user.click(side('Links'))
    await user.click(part(/^Logo/))
    expect(why()).toBe('Grösser hat es über dem Couvertfenster keinen Platz. Neben «Absender» hat es mehr.')
    await user.click(within(list()).getByRole('button', { name: 'Rechts neben «Absender»' }))
    expect(
      within(list())
        .getByRole('button', { name: t('picture.larger') })
        .getAttribute('aria-disabled'),
    ).toBeNull()
  })

  // The quotation has a line over its logo, and too little white to move
  // the sender out: said to stand alone, the address did not.
  test('says what is seen in it beside the address', async () => {
    mount('quotation')
    const user = userEvent.setup()
    await user.click(part(/^Adresse des Kunden/))
    await user.click(side('Links'))
    expect(within(list()).getByText(t('window.seen'))).toBeTruthy()
    expect(within(list()).queryByText(t('window.says'))).toBeNull()
    // And what mends it stands there, and goes once it has.
    const smaller = (): HTMLElement | null => within(list()).queryByRole('button', { name: '«Logo» verkleinern' })
    while (smaller() !== null) await user.click(smaller() as HTMLElement)
    // The button that is gone does not take the keyboard with it.
    await waitFor(() => expect(document.activeElement).toBe(side('Links')))
    expect(within(list()).getByText(t('window.says'))).toBeTruthy()
  })

  // An XRechnung's page is headed as a copy in every render, which moves
  // the letterhead down: the address was said to stand alone, and did not.
  test('counts the note over an XRechnung, and says of a Factur-X that the final one has none', async () => {
    mount('e-invoice-xrechnung')
    const user = userEvent.setup()
    await user.click(part(/^Adresse des Kunden/))
    await user.click(side('Links'))
    expect(within(list()).getByText(t('window.seen'))).toBeTruthy()
    cleanup()
    workspace?.dispose()
    mount('e-invoice')
    await user.click(part(/^Adresse des Kunden/))
    await user.click(side('Links'))
    expect(within(list()).getByText(t('window.final'))).toBeTruthy()
  })

  // Somebody who comes back sees in the list that a window is set, and
  // which, without opening anything.
  test('is said in the row of the address, open or not, and no arrow moves it', async () => {
    mount('invoice')
    const user = userEvent.setup()
    await user.click(part(/^Adresse des Kunden/))
    await user.click(side('Rechts'))
    for (const name of [t('part.up'), t('part.down')]) {
      const arrow = within(list()).getByRole('button', { name })
      expect(arrow.getAttribute('aria-disabled')).toBe('true')
      expect(document.getElementById(arrow.getAttribute('aria-describedby') ?? '')?.textContent).toBe(t('part.inWindow'))
    }
    // The facts beside it have no room over the window: their arrow did nothing, and said nothing.
    await user.click(part(/^Angaben zur Rechnung/))
    const up = within(list()).getByRole('button', { name: t('part.up') })
    expect(document.getElementById(up.getAttribute('aria-describedby') ?? '')?.textContent).toBe(t('part.crowds'))
    await user.click(part(/^Adresse des Kunden/))
    await user.click(part(/^Adresse des Kunden/))
    expect(part(/^Adresse des Kunden/).textContent).toContain('neben Angaben zur Rechnung, im Fenster rechts')
  })

  // What cannot be chosen says why, once, and is told to whoever hears the page.
  test('says why there is none', async () => {
    const opened = mount('quotation')
    const user = userEvent.setup()
    opened.session.apply((report) => ({ ok: true, report: { ...report, page: { ...report.page, size: 'Letter' } } }))
    await user.click(part(/^Adresse des Kunden/))
    const why = 'Das Couvertfenster gibt es nur für A4 im Hochformat.'
    await waitFor(() => expect(within(list()).getAllByText(why)).toHaveLength(1))
    for (const name of ['Links', 'Rechts']) {
      expect(side(name).getAttribute('aria-disabled')).toBe('true')
      expect(document.getElementById(side(name).getAttribute('aria-describedby') ?? '')?.textContent).toBe(why)
    }
    await user.click(side('Links'))
    expect(windowOf(opened)).toBeUndefined()
  })
})
