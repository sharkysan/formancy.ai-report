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
import type { Workspace } from '../workspace.js'

/**
 * The question on the logo (0155), in German: already printed on the letter
 * paper, No or Yes. Yes marks the preview and offers the two PDFs; Word
 * stays the mail print's, with the logo. The paper itself is jsdom's stand-in;
 * what the two PDFs print is `letter-paper.test.ts`.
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
const offered = studioStarters(starters).filter(({ id }) => id === 'invoice')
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

function mount(): void {
  const kept = studioImages(images)
  workspace = createWorkspace(offered, { locale: 'de-CH', images: kept.store, assets: kept.resolve })
  render(<Studio starters={offered} workspace={workspace} images={kept.resolve} locale="de-CH" opensWith="questions" />)
}

const list = (): HTMLElement => screen.getByRole('region', { name: t('questions.heading') })
const preview = (): HTMLElement => screen.getByRole('region', { name: t('preview') })

describe('the logo on letter paper', () => {
  // A question nobody sees is one nobody can answer; asked of another part it would be of a picture that is no letterhead.
  test('is asked on the logo, No at first, and Yes marks the letterhead on the preview', async () => {
    mount()
    const user = userEvent.setup()
    await user.click(within(list()).getByRole('button', { name: /^Logo/ }))
    const asked = within(list()).getByRole('group', { name: t('letter.which') })
    expect(
      within(asked)
        .getByRole('button', { name: t('letter.no') })
        .getAttribute('aria-pressed'),
    ).toBe('true')
    expect(within(list()).queryByText(t('letter.says'))).toBeNull()
    await user.click(within(asked).getByRole('button', { name: t('letter.yes') }))
    expect(
      within(asked)
        .getByRole('button', { name: t('letter.yes') })
        .getAttribute('aria-pressed'),
    ).toBe('true')
    expect(within(list()).getByText(t('letter.says'))).toBeTruthy()
    await waitFor(() => expect(preview().querySelector('.paper-letterhead')?.textContent).toBe(t('letter.marked')))
  })

  // One PDF for both uses would print the logo onto paper that already has it, or leave a mailed invoice without it.
  test('offers a PDF to email, a PDF for letter paper, and Word as the mail print', async () => {
    mount()
    await waitFor(() => expect(within(preview()).getByRole('link', { name: t('download.mail') })).toBeTruthy())
    expect(within(preview()).getByRole('link', { name: t('download.paper') })).toBeTruthy()
    expect(within(preview()).getByRole('link', { name: t('download.word') })).toBeTruthy()
    expect(within(preview()).queryByRole('link', { name: t('download.pdf') })).toBeNull()
  })
})
