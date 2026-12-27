import { STARTER_CUSTOMERS, STARTER_IMAGES, STARTERS } from '@formancy/report-corpus'
import { updateComponent } from '@formancy/report-core'
import { componentAt } from '@formancy/report-spec'
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react'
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
 * The account a payment reaches and the firm's mark, asked beside the page
 * (0135), in German, as whoever sets the invoice up for their own firm
 * meets them. Found by role and accessible name, but for the file input
 * the picture's button opens, which is hidden from everybody (0033).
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
const NEW = 'CH93 0076 2011 6238 5295 7'
let workspace: Workspace | undefined

beforeAll(() => {
  URL.createObjectURL = () => 'blob:studio-test'
  URL.revokeObjectURL = () => undefined
})

afterEach(() => {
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
const iban = (): HTMLInputElement => within(list()).getByRole('textbox', { name: t('payment.iban') })
/** The words of the text `id` written over, as a person does it where the template is built. */
const workspaceEdit = (session: Opened['session'], id: string, words: string): void => {
  act(() => void session.apply((report) => updateComponent(report, id, 'text', { content: [{ kind: 'text', text: words }] })))
}
const account = ({ session }: Opened): unknown => session.document().paymentPart?.account

describe('the account a bill pays', () => {
  // The first thing the Studio showed was a bill marked "Bitte ansehen",
  // which nobody could mend where it stood; and an ordinary IBAN, typed
  // where the template is built, took the whole page away.
  test('is changed where the page is, once the new one has been seen beside the old, and the page still prints', async () => {
    const opened = mount('invoice')
    const user = userEvent.setup()
    await screen.findByRole('region', { name: t('pdf.paper') })
    await user.click(part(/^Zahlteil/))
    const before = opened.session.document()
    await user.clear(iban())
    await user.type(iban(), 'ch9300762011623852957')
    expect(opened.session.document()).toBe(before)
    const change = within(list())
      .getByRole('button', { name: t('payment.take') })
      .closest('.account-change') as HTMLElement
    expect(change.textContent).toContain('CH44 3199 9123 0008 8901 2')
    expect(change.textContent).toContain(NEW)
    expect(change.textContent).toContain('QR-Referenz')
    expect((await axe.run(document.body, { rules: { 'color-contrast': { enabled: false } } })).violations.map(({ id }) => id)).toEqual([])
    await user.click(within(list()).getByRole('button', { name: t('payment.take') }))
    expect(account(opened)).toEqual([{ kind: 'text', text: NEW }])
    expect(opened.session.document().paymentPart?.reference).toBeUndefined()
    expect([iban().value, document.activeElement]).toEqual([NEW, iban()])
    await waitFor(() =>
      expect(
        within(screen.getByRole('region', { name: t('preview') }))
          .getByRole('status')
          .getAttribute('data-calm'),
      ).toBe('true'),
    )
    expect(screen.queryByText(t('questions.stoppedLast'))).toBeNull()
    await user.click(screen.getByRole('button', { name: t('questions.undo') }))
    expect(opened.session.document()).toEqual(before)
    expect(iban().value).toBe('CH44 3199 9123 0008 8901 2')
  })

  test('is told to be wrong once it is long enough or left, and Escape brings the old one back', async () => {
    const opened = mount('invoice')
    const user = userEvent.setup()
    await user.click(part(/^Zahlteil/))
    await user.clear(iban())
    await user.type(iban(), 'CH93 0076')
    expect(within(list()).queryByRole('alert')).toBeNull()
    await user.tab()
    expect(within(list()).getByRole('alert').textContent).toMatch(/noch nicht vollständig/)
    await user.click(iban())
    await user.type(iban(), ' 2011 6238 5295 8')
    expect(within(list()).getByRole('alert').textContent).toMatch(/Kontoauszug/)
    expect(iban().getAttribute('aria-invalid')).toBe('true')
    await user.keyboard('{Enter}')
    expect([account(opened), document.activeElement]).toEqual([[{ kind: 'text', text: 'CH44 3199 9123 0008 8901 2' }], iban()])
    await user.keyboard('{Escape}')
    expect([iban().value, within(list()).queryByRole('alert')]).toEqual(['CH44 3199 9123 0008 8901 2', null])
    expect(part(/^Zahlteil/).getAttribute('aria-expanded')).toBe('true')
  })

  // A paste and a return, and every invoice paid an account nobody had read
  // beside the old one.
  test('is not taken by the Enter that ends it, which leads to the button', async () => {
    const opened = mount('invoice')
    const user = userEvent.setup()
    await user.click(part(/^Zahlteil/))
    await user.clear(iban())
    await user.type(iban(), `${NEW}{Enter}`)
    expect(account(opened)).toEqual([{ kind: 'text', text: 'CH44 3199 9123 0008 8901 2' }])
    expect(document.activeElement).toBe(within(list()).getByRole('button', { name: t('payment.take') }))
    await user.keyboard('{Enter}')
    expect(account(opened)).toEqual([{ kind: 'text', text: NEW }])
    expect(within(list()).getByText('Neue IBAN übernommen. Sie gilt nur in dieser Vorlage.')).toBeTruthy()
  })

  // Called away with the new account typed, somebody came back to the old
  // one, saved the PDF and sent it: nothing had said that it was not taken.
  test('waits, and says so on its part and over the page, until it is taken or given up', async () => {
    const opened = mount('invoice')
    const user = userEvent.setup()
    await user.click(part(/^Zahlteil/))
    await user.clear(iban())
    await user.type(iban(), NEW)
    await user.click(part(/^Logo/))
    expect(part(/^Zahlteil/).textContent).toContain(t('payment.waits'))
    expect(within(screen.getByRole('region', { name: t('preview') })).getByText(t('payment.waitsOnPage'))).toBeTruthy()
    await user.click(screen.getByRole('radio', { name: t('view.settings') }))
    await user.click(screen.getByRole('radio', { name: t('view.questions') }))
    await user.click(part(/^Zahlteil/))
    expect(iban().value).toBe(NEW)
    await user.click(within(list()).getByRole('button', { name: t('payment.keep') }))
    expect(iban().value).toBe('CH44 3199 9123 0008 8901 2')
    expect(screen.queryByText(t('payment.waitsOnPage'))).toBeNull()
    expect(opened.session.canUndo()).toBe(false)
  })

  // An ordinary IBAN and then the QR-IBAN again: the bill was given SIX's
  // example reference, which no bank can match to an invoice.
  test('of the QR kind, typed back, has the reference back that went', async () => {
    const opened = mount('invoice')
    const user = userEvent.setup()
    const before = opened.session.document()
    await user.click(part(/^Zahlteil/))
    for (const next of [NEW, 'CH44 3199 9123 0008 8901 2']) {
      await user.clear(iban())
      await user.type(iban(), `${next}{Enter}`)
      await user.keyboard('{Enter}')
    }
    expect(opened.session.document()).toEqual(before)
  })

  // Whose account it is, is typed as any words are; the amount and who pays
  // are read from each invoice's data, and are said to be.
  test('stands beside whose it is and the message, and what the data gives is not asked', async () => {
    const { session } = mount('invoice')
    const user = userEvent.setup()
    await user.click(part(/^Zahlteil/))
    const names = within(list())
      .getAllByRole('textbox')
      .map((box) => (box as HTMLInputElement).labels?.[0]?.textContent)
    expect(names).toEqual(['iban', 'name', 'street', 'number', 'postcode', 'town', 'message'].map((word) => t(`payment.${word}` as 'payment.iban')))
    expect(list().textContent).toContain(t('payment.rest'))
    const town = within(list()).getByRole('textbox', { name: t('payment.town') })
    await user.clear(town)
    await user.type(town, 'Bern')
    await user.tab()
    expect(session.document().paymentPart?.creditor.town).toEqual([{ kind: 'text', text: 'Bern' }])
    // Refused, it is told what is wrong with it alone, and that the page has what stood there.
    await user.clear(town)
    await user.tab()
    expect(within(list()).getByText('Das darf nicht leer sein.')).toBeTruthy()
    expect(within(list()).getByText(t('questions.notTaken'))).toBeTruthy()
    expect(session.document().paymentPart?.creditor.town).toEqual([{ kind: 'text', text: 'Bern' }])
  })

  // An e-invoice names the account its QR code pays, and the page prints it
  // beside the code: two reviews found the code paying the new account over
  // a line with the old one, and nothing said.
  test('is one with the QR code’s and with the line that prints it, and is asked its bank’s BIC', async () => {
    const { session } = mount('e-invoice')
    const user = userEvent.setup()
    await user.click(part(/^E-Rechnung/))
    await user.clear(iban())
    await user.type(iban(), 'DE89370400440532013000{Enter}')
    const bic = within(list()).getByRole('textbox', { name: t('payment.bicNew') })
    expect(document.activeElement).toBe(bic)
    // One field for the bank's code while it is asked: the old one's stood under it, and two said two things.
    expect(within(list()).queryByRole('textbox', { name: t('payment.bic') })).toBeNull()
    await user.click(within(list()).getByRole('button', { name: t('payment.take') }))
    expect(within(list()).getByRole('alert').textContent).toMatch(/BIC der Bank/)
    await user.type(bic, 'cobadeffxxx')
    expect(list().textContent).toContain('Gleichzeitig ändern sich: der QR-Code und die Angaben im Text.')
    await user.keyboard('{Enter}{Enter}')
    const page = JSON.stringify(session.document())
    expect([page.includes('DE83'), page.match(/DE89 3704 0044 0532 0130 00/g)?.length, page.match(/COBADEFFXXX/g)?.length]).toEqual([false, 3, 3])
    expect(JSON.stringify(componentAt(session.document(), 'payment-code')?.component)).toContain('DE89 3704')
  })

  // The line is words, and typed over it the code went on paying the old
  // account.
  test('is led to from the line that prints it, and a line with another is marked', async () => {
    const { session } = mount('euro-invoice')
    const user = userEvent.setup()
    await user.click(part(/^Bankverbindung/))
    // The account comes first where a part holds one, and not the heading over it.
    expect(iban()).toBeTruthy()
    await user.click(within(list()).getByRole('button', { name: /^IBAN: DE/ }))
    expect(list().textContent).toContain(t('payment.line'))
    await user.click(within(list()).getByRole('button', { name: t('payment.toAccount') }))
    await waitFor(() => expect(document.activeElement).toBe(iban()))
    workspaceEdit(session, 'paid-iban', 'IBAN: DE89 3704 0044 0532 0130 00')
    expect((await within(list()).findByText(t('questions.look'))).closest('button')?.textContent).toContain('Bankverbindung')
    // Said where the PDF is saved too: whoever saves it looks there and not at the list.
    expect(within(screen.getByRole('region', { name: t('preview') })).getByText(new RegExp(t('payment.lineDiffers')))).toBeTruthy()
  })
})

describe('the firm’s mark', () => {
  // The editor said the new one was added and to insert it: whoever did had
  // two logos.
  test('is another where it stood, one step, and larger by a step', async () => {
    const { session } = mount('invoice')
    const user = userEvent.setup()
    await user.click(part(/^Logo/))
    expect(within(list()).getByRole('button', { name: t('picture.exchange') })).toBeTruthy()
    const before = session.document()
    const input = document.querySelector<HTMLInputElement>('.picture input[type="file"]')
    const mark = new File(['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#b3261e"/></svg>'], 'neu.svg', {
      type: 'image/svg+xml',
    })
    await user.upload(input as HTMLInputElement, mark)
    const logo = () => {
      const component = componentAt(session.document(), 'logo')?.component
      return component?.kind === 'image' && component.source.kind === 'asset' ? [component.source.asset, component.width] : []
    }
    await waitFor(() => expect(logo()[0]).toBe('neu'))
    expect(session.document().assets.map(({ id }) => id)).toEqual(['neu'])
    await user.click(within(list()).getByRole('button', { name: t('picture.larger') }))
    expect(Number(logo()[1])).toBeGreaterThan(42.52)
    await user.click(screen.getByRole('button', { name: t('questions.undo') }))
    await user.click(screen.getByRole('button', { name: t('questions.undo') }))
    expect(session.document()).toEqual(before)
  })

  test('stays where the file chosen is no picture, and says why', async () => {
    const { session } = mount('invoice')
    const user = userEvent.setup({ applyAccept: false })
    await user.click(part(/^Logo/))
    const before = session.document()
    await user.upload(document.querySelector<HTMLInputElement>('.picture input[type="file"]') as HTMLInputElement, new File(['Hallo'], 'brief.txt'))
    expect((await within(list()).findByRole('alert')).textContent).toMatch(/brief\.txt/)
    expect(session.document()).toBe(before)
  })
})
