import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { EDITOR_LOCALES, editorText } from '@formancy/report-builder-core'
import type { EditorLocale } from '@formancy/report-builder-core'
import { STARTER_IMAGES, STARTERS } from '@formancy/report-corpus'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import axe from 'axe-core'
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import { studioImages } from './images/image-store.js'
import { decodeStarters, encodeStarters } from './starters/codec.js'
import { studioStarters } from './starters/starters.js'
import { starterLabel, starterShows } from './starters/words.js'
import { Studio } from './studio.js'
import { LANGUAGES, studioText } from './text/text.js'
import { createWorkspace } from './workspace.js'
import type { Workspace } from './workspace.js'

/**
 * The Studio in the languages its editor speaks (0114): the bar, the
 * Preview and the builder, in either framework, all in the one the bar
 * says, and what a person has open as it stood when they changed it.
 *
 * Elements are found by role and accessible name; the page's language is
 * read from its root element, which no role answers for, and what is drawn
 * is the whole page's text, to find a word left in English. PDF.js draws no
 * page in jsdom, so its document is stood in for.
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

const { starters, images } = decodeStarters(encodeStarters(STARTERS, STARTER_IMAGES))
const listed = studioStarters(starters)
const invoice = listed[0] as (typeof listed)[number]
let workspace: Workspace | undefined

beforeAll(() => {
  // jsdom has no object URLs; the download link needs one.
  URL.createObjectURL = () => 'blob:studio-test'
  URL.revokeObjectURL = () => undefined
})

afterEach(() => {
  cleanup()
  workspace?.dispose()
})

function mount(locale: EditorLocale): void {
  const served = new DOMParser().parseFromString(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'index.html'), 'utf8'), 'text/html')
  document.documentElement.lang = served.documentElement.lang
  document.title = served.title
  const kept = studioImages(images)
  workspace = createWorkspace(listed, { locale, images: kept.store })
  const root = document.createElement('div')
  root.id = 'root'
  render(<Studio starters={listed} workspace={workspace} images={kept.resolve} locale={locale} />, { container: document.body.appendChild(root) })
}

const editor = (locale: EditorLocale): HTMLElement => screen.getByRole('region', { name: editorText(locale)('editor.label') })
const nameOf = (locale: EditorLocale): string => LANGUAGES.find((language) => language.locale === locale)?.name ?? ''

/** The page in `locale`, printed: every part of it that names itself, found by the name it has in that language. */
async function inOne(locale: EditorLocale): Promise<void> {
  const s = studioText(locale)
  const t = editorText(locale)
  expect(document.documentElement.lang).toBe(locale)
  expect(screen.getByRole('combobox', { name: s('language') })).toHaveProperty('value', locale)
  expect(
    within(screen.getByRole('combobox', { name: s('starter') }))
      .getAllByRole('option')
      .map(({ textContent }) => textContent),
  ).toEqual(listed.map((starter) => starterLabel(starter, locale)))
  // Testing Library reads the page's no-break spaces as spaces.
  expect(screen.getByText(s('shows', { what: starterShows(invoice, locale) }).replaceAll('\u00a0', ' '))).toBeTruthy()
  const preview = within(editor(locale)).getByRole('region', { name: s('preview') })
  await waitFor(
    () => expect(within(preview).getByRole('status').textContent).toBe(s('status.says', { render: s('render.preview'), stands: s('status.upToDate') })),
    {
      timeout: 20_000,
    },
  )
  expect(within(preview).getByRole('checkbox', { name: s('final') })).toBeTruthy()
  expect(await within(preview).findByRole('link', { name: s('download.pdf') })).toBeTruthy()
  expect(within(editor(locale)).getByRole('tree', { name: t('pane.outline') })).toBeTruthy()
}

describe('the Studio in another language', () => {
  // One part left in the language before is a screen in two languages: the
  // bar, the Preview and the builder change together, in either framework,
  // and the edit made before stands, still selected and still to be undone.
  test('changes the bar, the Preview and the builder at once, and keeps what is open, in React and in Angular', async () => {
    const user = userEvent.setup()
    mount('en')
    await inOne('en')
    const words = 'Rechnung Nr. 7'
    await user.click(within(editor('en')).getByRole('treeitem', { name: 'Rechnung' }))
    const text = within(editor('en')).getByRole('textbox', { name: editorText('en')('field.text') })
    await user.clear(text)
    await user.type(text, words)
    await user.tab()
    const language = screen.getByRole('combobox', { name: 'Language' })
    await user.selectOptions(language, nameOf('de-CH'))
    await inOne('de-CH')
    // The control a person used is where the keyboard still is.
    expect(document.activeElement).toBe(screen.getByRole('combobox', { name: 'Sprache' }))
    expect(within(editor('de-CH')).getByRole('treeitem', { name: words, selected: true })).toBeTruthy()

    await user.click(screen.getByRole('radio', { name: 'Angular' }))
    await waitFor(() => expect(document.querySelector('report-builder')).not.toBeNull(), { timeout: 20_000 })
    await waitFor(() => expect(within(editor('de-CH')).getByRole('treeitem', { name: words, selected: true })).toBeTruthy(), { timeout: 20_000 })
    await user.selectOptions(screen.getByRole('combobox', { name: 'Sprache' }), nameOf('fr-CH'))
    await inOne('fr-CH')
    await user.click(within(editor('fr-CH')).getByRole('button', { name: editorText('fr-CH')('action.undo') }))
    await waitFor(() => expect(within(editor('fr-CH')).getByRole('treeitem', { name: 'Rechnung', selected: true })).toBeTruthy())
  }, 90_000)

  // A starter opened after the change is made for the first time: opened in
  // the language the page began in, it would undo the choice there alone.
  test('opens a starter in the language the page is in', async () => {
    const user = userEvent.setup()
    mount('en')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Language' }), nameOf('fr-CH'))
    await user.selectOptions(screen.getByRole('combobox', { name: studioText('fr-CH')('starter') }), 'quotation')
    expect(editor('fr-CH')).toBeTruthy()
    expect(screen.queryByRole('region', { name: editorText('en')('editor.label') })).toBeNull()
  })

  // Longer words and another pronunciation are what a translation brings to
  // a page: axe over it whole, opened in each.
  test.each(EDITOR_LOCALES)(
    'opens in %s with nothing for axe to find',
    async (locale) => {
      mount(locale)
      await inOne(locale)
      const { violations } = await axe.run(document, { rules: { 'color-contrast': { enabled: false } } })
      expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html).join(' ')}`)).toEqual([])
    },
    60_000,
  )
})
