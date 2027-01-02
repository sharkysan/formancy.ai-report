import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { STARTER_CUSTOMERS, STARTER_IMAGES, STARTERS } from '@formancy/report-corpus'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import { reportIn } from '@formancy/report-spec'
import { studioImages } from './images/image-store.js'
import { decodeStarters, encodeStarters } from './starters/codec.js'
import { prepareStudio } from './starters/prepare.js'
import { studioStarters } from './starters/starters.js'
import { Studio } from './studio.js'
import { studioText } from './text/text.js'
import { createWorkspace } from './workspace.js'
import type { Workspace } from './workspace.js'
import type { EditorLocale } from '@formancy/report-builder-core'

/**
 * The invoice, the payment reminder and the product data sheet in the
 * language the Studio is in: what a visitor reads on the paper and in the
 * list of parts, and what stays when they change a word or a size and then
 * the language.
 *
 * Found by role and accessible name. PDF.js draws no page in jsdom, so its
 * document is stood in for; whose firm the Preview was asked to print is
 * read from the request, and what the list names is the buttons.
 */

vi.mock('./preview/pdf-document.js', () => ({
  loadPdf: () => ({
    promise: Promise.resolve({
      pageCount: 1,
      pageSize: () => Promise.resolve({ width: 595.28, height: 841.89 }),
      drawPage: () => ({ done: Promise.resolve(), cancel: () => undefined }),
    }),
    destroy: () => undefined,
  }),
}))

const seen = vi.hoisted(() => ({ firms: [] as string[], customers: [] as string[], locales: [] as (string | undefined)[] }))

vi.mock('./preview/pipeline.js', async (importOriginal) => {
  const pipeline = await importOriginal<typeof import('./preview/pipeline.js')>()
  return {
    ...pipeline,
    preview: async (request: Parameters<typeof pipeline.preview>[0], signal: AbortSignal) => {
      const header = request.starter.data.header as { customer?: string } | undefined
      const printed = request.locale === undefined ? request.report : reportIn(request.report, request.locale)
      const regions = printed.regions
      const sender = [...(regions.firstPageHeader ?? []), ...regions.reportHeader, ...regions.pageHeader].find((component) => component.id === 'sender')
      const line = sender !== undefined && sender.kind === 'text' ? sender.content.map((run) => ('text' in run ? run.text : '')).join('') : ''
      seen.firms.push(line)
      seen.customers.push(header?.customer ?? '')
      seen.locales.push(request.locale)
      return pipeline.preview(request, signal)
    },
  }
})

const { starters, images } = decodeStarters(
  encodeStarters(prepareStudio(STARTERS.map((starter) => ({ ...starter, customers: STARTER_CUSTOMERS[starter.id] ?? [] }))), STARTER_IMAGES),
)
const listed = studioStarters(starters)
let workspace: Workspace | undefined

beforeAll(() => {
  URL.createObjectURL = () => 'blob:visitor-language'
  URL.revokeObjectURL = () => undefined
})

afterEach(() => {
  cleanup()
  workspace?.dispose()
  seen.firms.length = 0
  seen.customers.length = 0
  seen.locales.length = 0
})

function mount(locale: EditorLocale): ReturnType<typeof userEvent.setup> {
  const served = new DOMParser().parseFromString(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'index.html'), 'utf8'), 'text/html')
  document.documentElement.lang = served.documentElement.lang
  document.title = served.title
  const kept = studioImages(images)
  workspace = createWorkspace(listed, { locale, images: kept.store, assets: kept.resolve })
  const root = document.createElement('div')
  root.id = 'root'
  render(<Studio starters={listed} workspace={workspace} images={kept.resolve} locale={locale} opensWith="questions" />, {
    container: document.body.appendChild(root),
  })
  return userEvent.setup()
}

const list = (locale: EditorLocale): HTMLElement => screen.getByRole('region', { name: studioText(locale)('questions.heading') })

describe('the examples in the visitor’s language', () => {
  // A French visitor who meets the invoice in German reads a page the bar
  // does not speak, with a firm in Zollikofen the French sample does not bill.
  test.each([
    ['fr-CH', 'fr-CH', 'Formancy Technique du Bâtiment SA', 'Boulangerie Favre SA', 'Expéditeur', 'Indications de la facture', 'Section paiement'] as const,
    ['en', 'en-CH', 'Formancy Building Services AG', 'Riverside Coffee Roasters AG', 'Sender', 'Invoice details', 'Payment part'] as const,
    ['de-CH', 'de-CH', 'Formancy Haustechnik AG', 'Bäckerei Müller AG', 'Absender', 'Angaben zur Rechnung', 'Zahlteil'] as const,
  ])(
    'opens the invoice in %s with that language’s parties, and names its parts in the same language',
    async (studio, printed, firm, customer, sender, facts, bill) => {
      mount(studio)
      await waitFor(() => expect(seen.locales.at(-1)).toBe(printed), { timeout: 20_000 })
      expect(seen.firms.at(-1)).toContain(firm)
      expect(seen.customers.at(-1)).toBe(customer)
      expect(within(list(studio)).getByRole('button', { name: new RegExp(`^${sender}`) })).toBeTruthy()
      expect(within(list(studio)).getByRole('button', { name: new RegExp(`^${facts}`) })).toBeTruthy()
      expect(within(list(studio)).getByRole('button', { name: new RegExp(bill) })).toBeTruthy()
    },
  )

  // The reminder and the data sheet already have the words. Opening them
  // in German while the bar is French left "Mahnung" under "Rappel".
  test.each([
    ['payment-reminder', 'fr-CH', 'Factures échues'] as const,
    ['payment-reminder', 'en', 'Overdue invoices'] as const,
    ['product-data-sheet', 'fr-CH', 'Caractéristiques techniques'] as const,
    ['product-data-sheet', 'en', 'Technical data'] as const,
  ])('opens %s in %s, still from the firm in Zollikofen', async (id, studio, part) => {
    const user = mount(studio)
    await user.selectOptions(screen.getByRole('combobox', { name: studioText(studio)('starter') }), id)
    await waitFor(() => expect(seen.locales.at(-1)).toBe(studio === 'en' ? 'en-CH' : studio), { timeout: 20_000 })
    expect(seen.firms.at(-1)).toContain('Formancy Haustechnik AG')
    expect(within(list(studio)).getByRole('button', { name: new RegExp(part) })).toBeTruthy()
    expect(workspace?.open(id).editor.state().languages.edited).toBe(studio === 'en' ? 'en-CH' : studio)
  })

  // A starter that has only German words stays German: translating it by
  // opening would invent words nobody wrote.
  test('leaves a German-only starter in German, and an English-only starter in English', async () => {
    const user = mount('fr-CH')
    await user.selectOptions(screen.getByRole('combobox', { name: studioText('fr-CH')('starter') }), 'quotation')
    expect(workspace?.open('quotation').editor.state().languages.edited).toBe('de-CH')
    await user.selectOptions(screen.getByRole('combobox', { name: studioText('fr-CH')('starter') }), 'service-inspection')
    expect(workspace?.open('service-inspection').editor.state().languages.edited).toBe('en-GB')
  })

  // Words stay in the language they were written in: a French title changed
  // is still that change when French is chosen again, and German shows the
  // German title, not the French words.
  test('keeps a word changed in one language, and a size changed for every language, across a language switch', async () => {
    const user = mount('fr-CH')
    await waitFor(() => expect(seen.locales.at(-1)).toBe('fr-CH'), { timeout: 20_000 })
    await user.click(within(list('fr-CH')).getByRole('button', { name: /^Indications de la facture/ }))
    await waitFor(() => expect(within(list('fr-CH')).getByRole('button', { name: 'Facture' })).toBeTruthy(), { timeout: 20_000 })
    await user.click(within(list('fr-CH')).getByRole('button', { name: 'Facture' }))
    const title = await waitFor(() => within(list('fr-CH')).getByRole('textbox', { name: studioText('fr-CH')('questions.text') }), { timeout: 20_000 })
    await user.clear(title)
    await user.type(title, 'Facture janvier')
    await user.tab()
    await waitFor(() => expect(within(list('fr-CH')).getByRole('button', { name: 'Facture janvier' })).toBeTruthy(), { timeout: 20_000 })
    expect(
      workspace
        ?.open('invoice')
        .session.document()
        .translations?.find((each) => each.locale === 'fr-CH')
        ?.words.find((each) => each.word === 'Rechnung')?.text,
    ).toBe('Facture janvier')
    await user.click(within(list('fr-CH')).getByRole('button', { name: studioText('fr-CH')('font.larger') }))
    await user.selectOptions(screen.getByRole('combobox', { name: studioText('fr-CH')('language') }), 'Deutsch')
    await waitFor(() => expect(seen.locales.at(-1)).toBe('de-CH'), { timeout: 20_000 })
    await waitFor(() => expect(seen.firms.at(-1)).toContain('Formancy Haustechnik AG'), { timeout: 20_000 })
    expect(seen.customers.at(-1)).toBe('Bäckerei Müller AG')
    const facts = (locale: EditorLocale, name: RegExp): HTMLElement => within(list(locale)).getByRole('button', { name })
    if (facts('de-CH', /^Angaben zur Rechnung/).getAttribute('aria-expanded') !== 'true') await user.click(facts('de-CH', /^Angaben zur Rechnung/))
    await waitFor(() => expect(within(list('de-CH')).getByRole('button', { name: 'Rechnung' })).toBeTruthy(), { timeout: 20_000 })
    expect(within(list('de-CH')).queryByRole('button', { name: 'Facture janvier' })).toBeNull()
    expect(
      workspace
        ?.open('invoice')
        .session.document()
        .styles.find((style) => style.id === 'title')?.size,
    ).toBeGreaterThan(16)
    expect(
      workspace
        ?.open('invoice')
        .session.document()
        .translations?.find((each) => each.locale === 'fr-CH')
        ?.words.find((each) => each.word === 'Rechnung')?.text,
    ).toBe('Facture janvier')
    await user.selectOptions(screen.getByRole('combobox', { name: studioText('de-CH')('language') }), 'Français')
    await waitFor(() => expect(seen.locales.at(-1)).toBe('fr-CH'), { timeout: 20_000 })
    if (facts('fr-CH', /^Indications de la facture/).getAttribute('aria-expanded') !== 'true') await user.click(facts('fr-CH', /^Indications de la facture/))
    await waitFor(() => expect(within(list('fr-CH')).getByRole('button', { name: 'Facture janvier' })).toBeTruthy(), { timeout: 20_000 })
  })
})
