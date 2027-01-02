import { STARTER_CUSTOMERS, STARTER_IMAGES, STARTERS } from '@formancy/report-corpus'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import { studioImages } from '../images/image-store.js'
import { decodeStarters, encodeStarters } from '../starters/codec.js'
import { studioStarters } from '../starters/starters.js'
import { Studio } from '../studio.js'
import { studioText } from '../text/text.js'
import { createWorkspace } from '../workspace.js'
import type { Opened, Workspace } from '../workspace.js'

/**
 * The head and the foot of every page, beside the page (0153), in German:
 * always listed, filled with what may stand there, moved within the head
 * or the foot, a part taken onto every page, and page 1's own top.
 */

vi.mock('../preview/pdf-document.js', () => ({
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

function mount(id: string): Opened {
  const kept = studioImages(images)
  const listed = studioStarters(starters).filter((starter) => starter.id === id)
  workspace = createWorkspace(listed, { locale: 'de-CH', images: kept.store, assets: kept.resolve })
  render(<Studio starters={listed} workspace={workspace} images={kept.resolve} locale="de-CH" opensWith="questions" />)
  return workspace.open(id)
}

const list = (): HTMLElement => screen.getByRole('region', { name: t('questions.heading') })
const part = (name: string | RegExp): HTMLElement => within(list()).getByRole('button', { name })

describe('Auf jeder Seite', () => {
  test('steht auch auf der Rechnung, die noch keinen Kopf hat, mit Oben und Unten', async () => {
    mount('invoice')
    await waitFor(() => expect(within(list()).getByRole('heading', { name: t('questions.everyPage') })).toBeTruthy())
    expect(within(list()).getByRole('heading', { name: t('running.page1') })).toBeTruthy()
    expect(within(list()).getByRole('heading', { name: t('running.above') })).toBeTruthy()
    expect(within(list()).getByRole('heading', { name: t('running.below') })).toBeTruthy()
    expect(within(list()).getByText(t('running.nothingAbove'))).toBeTruthy()
    expect(within(list()).getByText(t('running.nothingBelow'))).toBeTruthy()
    expect(within(list()).getByText(t('running.slip'))).toBeTruthy()
  })

  test('fragt nach Text, Bild, Linie und Seitenzahl, und lässt grau, was nur einmal steht', async () => {
    mount('invoice')
    const user = userEvent.setup()
    await waitFor(() => expect(within(list()).getByRole('button', { name: t('running.addAbove') })).toBeTruthy())
    await user.click(within(list()).getByRole('button', { name: t('running.addAbove') }))
    const menu = await within(list()).findByRole('menu')
    expect(
      within(menu)
        .getByRole('menuitem', { name: t('place.text') })
        .getAttribute('aria-disabled'),
    ).toBeNull()
    expect(
      within(menu)
        .getByRole('menuitem', { name: t('place.pageNumber') })
        .getAttribute('aria-disabled'),
    ).toBeNull()
    expect(
      within(menu)
        .getByRole('menuitem', { name: t('place.table') })
        .getAttribute('aria-disabled'),
    ).toBe('true')
    expect(within(list()).getByText(t('place.onceOnly'))).toBeTruthy()
  })

  test('öffnet die Kopfzeile der Offerte, und Hinunter wechselt die Seite nicht', async () => {
    const { session } = mount('quotation')
    const user = userEvent.setup()
    await waitFor(() => expect(part(/^Kopfzeile/)).toBeTruthy())
    await user.click(part(/^Kopfzeile/))
    expect(within(list()).getByText(t('running.stays'))).toBeTruthy()
    const down = within(list()).getByRole('button', { name: t('part.down') })
    expect(down.getAttribute('aria-disabled')).toBe('true')
    expect(session.document().regions.pageHeader.map(({ id }) => id)).toEqual(['running-head'])
    expect(session.document().regions.reportHeader.some(({ id }) => id === 'running-head')).toBe(false)
  })

  test('nimmt die Zahlungsfrist auf jede Seite, in den Fuss', async () => {
    const { session } = mount('quotation')
    const user = userEvent.setup()
    await waitFor(() => expect(part(/^Zahlungsfrist/)).toBeTruthy())
    await user.click(part(/^Zahlungsfrist/))
    await user.click(within(list()).getByRole('button', { name: t('running.take') }))
    await waitFor(() => expect(session.document().regions.pageFooter.some(({ id }) => id === 'terms')).toBe(true))
    expect(session.document().regions.summary.some(({ id }) => id === 'terms')).toBe(false)
  })

  test('bietet auf der Auftragsbestätigung die drei Wahlen für Seite 1', async () => {
    mount('order-confirmation')
    await waitFor(() => expect(within(list()).getByRole('group', { name: t('running.page1') })).toBeTruthy())
    const group = within(list()).getByRole('group', { name: t('running.page1') })
    expect(
      within(group)
        .getByRole('button', { name: t('running.same') })
        .getAttribute('aria-pressed'),
    ).toBe('false')
    expect(
      within(group)
        .getByRole('button', { name: t('running.own') })
        .getAttribute('aria-pressed'),
    ).toBe('true')
    expect(
      within(group)
        .getByRole('button', { name: t('running.none') })
        .getAttribute('aria-pressed'),
    ).toBe('false')
  })
})
