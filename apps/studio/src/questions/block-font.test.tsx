import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { STARTER_CUSTOMERS, STARTER_IMAGES, STARTERS } from '@formancy/report-corpus'
import { componentAt } from '@formancy/report-spec'
import type { PrintStyle } from '@formancy/report-spec'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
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
 * The font of one text (0152): a closed line under its words, opened only
 * when tapped, and a choice that changes that text and no other.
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
const fonts = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'packages', 'report-corpus', 'src', 'fixtures', 'host-fonts')
const fileOf = (name: string, bytes: Uint8Array, type = 'font/ttf'): File => new File([Uint8Array.from(bytes)], name, { type })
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
  render(
    <Studio
      starters={shown}
      workspace={workspace}
      images={kept.resolve}
      keepFont={kept.font}
      keepOwn={kept.own}
      yours={kept.yours}
      cuts={kept.cuts}
      locale="de-CH"
      opensWith="questions"
    />,
  )
  return workspace.open('invoice')
}

const list = (): HTMLElement => screen.getByRole('region', { name: t('questions.heading') })
const whole = (): HTMLElement => within(list()).getByRole('button', { name: /^Ganze Seite/ })
const styleOf = ({ session }: Opened, id: string): PrintStyle | undefined => {
  const report = session.document()
  return report.styles.find((style) => style.id === componentAt(report, id)?.component.style)
}
const printed = async (): Promise<void> => {
  await waitFor(() => expect(document.querySelector('.paper-tools:not([data-busy])')).not.toBeNull(), { timeout: 25_000 })
}

async function title(): Promise<Opened> {
  const opened = mount()
  await userEvent.click(within(list()).getByRole('button', { name: /^Angaben zur Rechnung/ }))
  await waitFor(() => expect(within(list()).getByRole('button', { name: 'Nummer: R-2026-0731' })).toBeTruthy(), { timeout: 20_000 })
  return opened
}

async function addSans(): Promise<void> {
  await userEvent.click(whole())
  const input = list().querySelector<HTMLInputElement>('input[type="file"]') as HTMLInputElement
  await userEvent.upload(input, fileOf('Haus.ttf', Uint8Array.from(readFileSync(join(fonts, 'LiberationSerif-Regular.ttf')))))
  await waitFor(() => expect(within(list()).getByRole('button', { name: 'Liberation Serif' })).toBeTruthy(), { timeout: 25_000 })
}

describe('the font of one text', () => {
  // A list under every block was too high. Closed, the line says what the text uses.
  test('shows one closed line that it is written as the page, and opens the list only when that line is tapped', async () => {
    await title()
    const line = within(list()).getByRole('button', { name: 'Schrift: Wie die Seite' })
    expect(line.getAttribute('aria-expanded')).toBe('false')
    expect(within(list()).queryByRole('button', { name: 'Wie die Seite' })).toBeNull()
    await userEvent.click(line)
    expect(line.getAttribute('aria-expanded')).toBe('true')
    expect(within(list()).getByRole('button', { name: 'Wie die Seite' })).toBeTruthy()
    expect(within(list()).getByRole('button', { name: 'Modern' })).toBeTruthy()
    await userEvent.click(line)
    expect(line.getAttribute('aria-expanded')).toBe('false')
    expect(within(list()).queryByRole('button', { name: 'Wie die Seite' })).toBeNull()
  })

  test('names everything the open list asks', async () => {
    await title()
    await userEvent.click(within(list()).getByRole('button', { name: 'Schrift: Wie die Seite' }))
    const { violations } = await axe.run(list(), { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } })
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html).join(' ')}`)).toEqual([])
  })

  // Choosing a listed font used to rewrite the page. Only this text may change.
  test('writes this text in a listed font, and leaves the rest of the page as it was', async () => {
    const opened = await title()
    await printed()
    await addSans()
    await userEvent.click(within(list()).getByRole('button', { name: /^Angaben zur Rechnung/ }))
    await userEvent.click(within(list()).getByRole('button', { name: 'Schrift: Wie die Seite' }))
    await userEvent.click(within(list()).getByRole('button', { name: 'Liberation Serif' }))
    await waitFor(() => expect(within(list()).getByRole('button', { name: 'Schrift: Liberation Serif' })).toBeTruthy(), { timeout: 25_000 })
    expect(within(list()).getByRole('button', { name: 'Schrift: Liberation Serif' }).getAttribute('aria-expanded')).toBe('false')
    expect(styleOf(opened, 'title')?.font).toBe('face-1')
    expect(styleOf(opened, 'terms')?.font).toBeUndefined()
    expect(opened.session.document().fonts?.sans).toBeUndefined()
    await printed()
  })

  test('lets a second text choose the same uploaded file, without uploading it again', async () => {
    const opened = await title()
    await printed()
    await addSans()
    await userEvent.click(within(list()).getByRole('button', { name: /^Angaben zur Rechnung/ }))
    await userEvent.click(within(list()).getByRole('button', { name: 'Schrift: Wie die Seite' }))
    await userEvent.click(within(list()).getByRole('button', { name: 'Liberation Serif' }))
    await waitFor(() => expect(styleOf(opened, 'title')?.font).toBe('face-1'), { timeout: 25_000 })
    await userEvent.click(within(list()).getByRole('button', { name: /^Zahlungsfrist/ }))
    await userEvent.click(within(list()).getByRole('button', { name: 'Schrift: Wie die Seite' }))
    await userEvent.click(within(list()).getByRole('button', { name: 'Liberation Serif' }))
    await waitFor(() => expect(styleOf(opened, 'terms')?.font).toBe('face-1'), { timeout: 25_000 })
    expect(styleOf(opened, 'title')?.font).toBe('face-1')
    expect(Object.keys(opened.session.document().fonts ?? {})).toEqual(['face-1'])
    await printed()
  })

  test('gives a text back to the page font', async () => {
    const opened = await title()
    await printed()
    await addSans()
    await userEvent.click(within(list()).getByRole('button', { name: /^Angaben zur Rechnung/ }))
    await userEvent.click(within(list()).getByRole('button', { name: 'Schrift: Wie die Seite' }))
    await userEvent.click(within(list()).getByRole('button', { name: 'Liberation Serif' }))
    await waitFor(() => expect(styleOf(opened, 'title')?.font).toBe('face-1'), { timeout: 25_000 })
    await userEvent.click(within(list()).getByRole('button', { name: 'Schrift: Liberation Serif' }))
    await userEvent.click(within(list()).getByRole('button', { name: 'Wie die Seite' }))
    await waitFor(() => expect(within(list()).getByRole('button', { name: 'Schrift: Wie die Seite' })).toBeTruthy(), { timeout: 25_000 })
    expect(styleOf(opened, 'title')?.font).toBeUndefined()
    await printed()
  })
})
