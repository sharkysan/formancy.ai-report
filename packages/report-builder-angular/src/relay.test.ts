/**
 * A model's turn a person carries, as the Angular builder draws it (0087):
 * every name it gives the catalogue's, in each language the editor
 * speaks; Copy writing the clipboard and sending the request nowhere --
 * every Copy pressed with `fetch`, `XMLHttpRequest`, `navigator.sendBeacon`
 * and `window.open` spied, none called (formancy.ai 0160) -- and, refused
 * by the browser, the request's text selected and the live region saying
 * so; Use it anyway drawn only after a paste with no object and gone once
 * the paste is edited; the chat's link; and a turn arriving taking the
 * keyboard to Copy, where one found waiting leaves it where it was. The
 * React builder's relay.test.tsx holds it to the same.
 *
 * The report and the relay are the shared scenario's that carries a turn
 * by hand. Found by role and accessible name, but for three reads of the
 * DOM: which text the request box has selected, which element has the
 * keyboard, and the link's `target` and `rel`, which no role says. jsdom
 * has no clipboard: each test gives it one, a stand-in that keeps what it
 * is given, or one that refuses.
 */
import { TestBed } from '@angular/core/testing'
import { BUILDER_SCENARIOS, createReportEditor, EDITOR_LOCALES, editorText, scenarioModel } from '@formancy/report-builder-core'
import type { BuilderScenario, EditorLocale, ReportEditor, TranslationRelay } from '@formancy/report-builder-core'
import { screen, waitFor, within } from '@testing-library/angular'
import { computeAccessibleDescription } from 'dom-accessibility-api'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { mountBuilder } from './test-mount'
import type { Mounted } from './test-mount'
import { sessionOver } from './test-support'
import { click, fill } from './test-user'

afterEach(() => {
  TestBed.resetTestingModule()
  vi.restoreAllMocks()
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined })
})

const scenario = BUILDER_SCENARIOS.find((candidate) => candidate.model !== undefined && 'relay' in candidate.model) as BuilderScenario

/** A clipboard that keeps what it is given, or one that refuses every write as a browser over plain http does. */
function clipboard(refuses = false): { readonly held: () => string } {
  let held = ''
  const writeText = vi.fn(async (text: string) => {
    if (refuses) throw new DOMException('denied', 'NotAllowedError')
    held = text
  })
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
  return { held: () => held }
}

/** The builder over the scenario's report in `locale`, its relay asked for French, until the turn is drawn. */
async function carrying(locale: EditorLocale = 'en'): Promise<Mounted & { readonly region: HTMLElement }> {
  const t = editorText(locale)
  const script = scenarioModel(scenario)
  const editor = createReportEditor(sessionOver(scenario.report()), { locale, ...(script === undefined ? {} : { model: script.model }) })
  const builder = await mountBuilder(editor)
  editor.dispatch({ type: 'setLanguage', locale: 'fr-CH' })
  await builder.settle()
  click(screen.getByRole('button', { name: t('translation.ask', { count: 4 }) }))
  await waitFor(() => expect(editor.state().translation?.relay).not.toBeNull())
  await builder.settle()
  return { ...builder, region: screen.getByRole('region', { name: t('relay.title') }) }
}

/** The turn the editor shows. */
function turnOf(editor: ReportEditor): TranslationRelay {
  const relay = editor.state().translation?.relay
  if (relay === null || relay === undefined) throw new Error('no turn is shown')
  return relay
}

/** The language the scenario asks for, as each editor names it. */
const nameOf = (locale: EditorLocale): string => new Intl.DisplayNames(locale, { type: 'language', languageDisplay: 'standard' }).of('fr-CH') ?? 'fr-CH'

/** Every way a page could send the request somewhere, spied: jsdom has no `sendBeacon`, and may have no `fetch`. */
function spiedSends() {
  const sendBeacon = vi.fn(() => true)
  Object.defineProperty(navigator, 'sendBeacon', { configurable: true, value: sendBeacon })
  if (typeof globalThis.fetch !== 'function')
    Object.defineProperty(globalThis, 'fetch', { configurable: true, writable: true, value: () => Promise.reject(new Error('no request may be made')) })
  return {
    fetch: vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('no request may be made')),
    open: vi.spyOn(XMLHttpRequest.prototype, 'open'),
    sendBeacon,
    window: vi.spyOn(window, 'open').mockReturnValue(null),
  }
}

describe('a model’s turn carried by hand, in Angular', () => {
  // A word the builder wrote itself is one the Swiss German and Swiss
  // French editors say in English, or not at all: every name here is read
  // from the catalogue, not from the state the builder draws.
  for (const locale of EDITOR_LOCALES) {
    test(`${locale}: names the turn, its boxes, its buttons and its live region in the catalogue’s words`, async () => {
      clipboard()
      const t = editorText(locale)
      const { editor, region } = await carrying(locale)
      const copy = within(region).getByRole('button', { name: t('relay.copy') })
      expect(computeAccessibleDescription(copy)).toBe(`${t('relay.turn', { attempt: 1, limit: 3 })} ${t('relay.first')}`)
      const request = within(region).getByRole<HTMLTextAreaElement>('textbox', { name: t('relay.request') })
      expect(request.value).toBe(turnOf(editor).copy.text)
      expect(request.readOnly).toBe(true)
      expect(within(region).getByRole<HTMLTextAreaElement>('textbox', { name: t('relay.answer') }).value).toBe('')
      expect(
        within(region)
          .getByRole('button', { name: t('relay.check') })
          .getAttribute('aria-disabled'),
      ).toBe('true')
      expect(within(region).getByRole('status', { name: t('relay.title') }).textContent).toBe('')
      expect(region.textContent).toContain(t('relay.leaves.translation', { language: nameOf(locale) }))
      expect(within(region).queryByRole('button', { name: t('relay.anyway') })).toBeNull()
    })
  }

  // The chat is the host's, opened in a new tab, carrying nothing of the
  // request: a prompt in an address is a prompt in a history and a log.
  test('links to the chat the host names, in a new tab, carrying nothing of the request', async () => {
    clipboard()
    const t = editorText('en')
    const { editor, region } = await carrying()
    const chat = scenario.model !== undefined && 'relay' in scenario.model ? scenario.model.chat : undefined
    const link = within(region).getByRole<HTMLAnchorElement>('link', { name: t('relay.open', { name: chat?.name ?? '' }) })
    expect(link.getAttribute('href')).toBe(chat?.href)
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('rel')).toBe('noopener noreferrer')
    expect(link.getAttribute('href')).not.toContain('?')
    expect(turnOf(editor).copy.text).not.toContain(chat?.href ?? 'no chat')
  })

  // A Copy that opened the chat itself, or posted the request elsewhere,
  // would send a report's words on the person's behalf: every Copy is
  // pressed -- the request, then on a retry what was wrong and the whole
  // request -- and nothing is sent anywhere.
  test('Copy writes the clipboard and sends the request nowhere, on the first turn and on a retry', async () => {
    const sends = spiedSends()
    const board = clipboard()
    const t = editorText('en')
    const { editor, region, settle } = await carrying()
    click(within(region).getByRole('button', { name: t('relay.copy') }))
    await waitFor(() => expect(board.held()).toBe(turnOf(editor).copy.text))
    await settle()
    expect(within(region).getByRole('status', { name: t('relay.title') }).textContent).toBe(t('relay.copied'))
    fill(within(region).getByRole('textbox', { name: t('relay.answer') }), JSON.stringify({ into: 'de-CH', words: {}, expressions: {} }))
    await settle()
    click(within(region).getByRole('button', { name: t('relay.check') }))
    await waitFor(() => expect(editor.state().translation?.relay?.turn).toBe(2))
    await settle()
    click(screen.getByRole('button', { name: t('relay.copyFollowUp') }))
    await waitFor(() => expect(board.held()).toBe(turnOf(editor).copy.text))
    click(screen.getByRole('button', { name: t('relay.copyAll') }))
    await waitFor(() => expect(board.held()).toBe(turnOf(editor).copyAll?.text))
    expect(sends.fetch).not.toHaveBeenCalled()
    expect(sends.open).not.toHaveBeenCalled()
    expect(sends.sendBeacon).not.toHaveBeenCalled()
    expect(sends.window).not.toHaveBeenCalled()
  })

  // Over plain http, or with the permission denied, the clipboard refuses:
  // the person copies by hand, and is told so, the text selected for them.
  test('a refused clipboard selects the request’s text in its box and says so', async () => {
    clipboard(true)
    const t = editorText('en')
    const { editor, region, settle } = await carrying()
    click(within(region).getByRole('button', { name: t('relay.copy') }))
    await waitFor(() => expect(within(region).getByRole('status', { name: t('relay.title') }).textContent).toBe(t('relay.copyRefused')))
    await settle()
    const box = within(region).getByRole<HTMLTextAreaElement>('textbox', { name: t('relay.request') })
    expect(document.activeElement).toBe(box)
    expect([box.selectionStart, box.selectionEnd]).toEqual([0, turnOf(editor).copy.text.length])
    // Refused again, nothing of the state changes, and the text is selected all the same.
    box.setSelectionRange(0, 0)
    click(within(region).getByRole('button', { name: t('relay.copy') }))
    await waitFor(() => expect([box.selectionStart, box.selectionEnd]).toEqual([0, box.value.length]))
  })

  // A copy that caught the chat's sentence and not its code block costs
  // a paste: Use it anyway is offered for it alone, and once the paste is
  // edited it has not been checked, so it goes.
  test('draws Use it anyway only after a paste with no object, and not once the paste is edited', async () => {
    clipboard()
    const t = editorText('en')
    const { region, settle } = await carrying()
    const answer = within(region).getByRole('textbox', { name: t('relay.answer') })
    fill(answer, 'Here is the French you asked for.')
    await settle()
    expect(within(region).queryByRole('button', { name: t('relay.anyway') })).toBeNull()
    click(within(region).getByRole('button', { name: t('relay.check') }))
    await settle()
    expect(within(region).getByRole('button', { name: t('relay.anyway') })).toBeTruthy()
    expect(within(region).getByRole('status', { name: t('relay.title') }).textContent).toBe(t('relay.noObject'))
    fill(answer, 'Here is the French you asked for!')
    await settle()
    expect(within(region).queryByRole('button', { name: t('relay.anyway') })).toBeNull()
    expect(within(region).getByRole('status', { name: t('relay.title') }).textContent).toBe('')
    // Checked again and used anyway, the paste is the run's answer: the model is told, and its next turn asks for what was wrong.
    click(within(region).getByRole('button', { name: t('relay.check') }))
    await settle()
    click(within(region).getByRole('button', { name: t('relay.anyway') }))
    await waitFor(() => expect(screen.getByRole('button', { name: t('relay.copyFollowUp') })).toBeTruthy())
  })

  // The turn's host is drawn with the part whether or not a turn waits, so
  // that it tells a turn found from one arriving; while none waits it must
  // take no room in the part's row, where React's builder draws nothing,
  // or the two builders' parts would stand apart by a gap. Read from the
  // DOM: a hidden element is in no accessibility tree.
  test('keeps the turn’s host hidden, with no hook and no name, while no turn waits', async () => {
    clipboard()
    const t = editorText('en')
    const { editor, settle, region } = await carrying()
    expect(region.hasAttribute('hidden')).toBe(false)
    editor.dispatch({ type: 'stopTranslation' })
    await settle()
    const part = screen.getByRole('group', { name: t('translation.label') })
    const hosts = [...part.children].filter((child) => child.localName === 'section' && !child.hasAttribute('data-report-part') && child !== region)
    expect(hosts).toEqual([])
    expect(region.hasAttribute('hidden')).toBe(true)
    expect(region.hasAttribute('data-report-part')).toBe(false)
    expect(region.hasAttribute('aria-label')).toBe(false)
    expect(region.children).toHaveLength(0)
  })

  // The page waits on the person from the moment a turn arrives, and
  // nothing else says so: the keyboard goes to Copy. A turn found waiting
  // when the part is drawn again -- the pane hidden and shown -- is no
  // news, and the keyboard stays where the person put it (formancy.ai 0163).
  test('takes the keyboard to Copy for a turn that arrives, and leaves it for one found waiting', async () => {
    clipboard()
    const t = editorText('en')
    const { editor, settle } = await carrying()
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: t('relay.copy') })))
    editor.dispatch({ type: 'hidePanel', panel: 'properties' })
    await settle()
    expect(screen.queryByRole('region', { name: t('relay.title') })).toBeNull()
    const tool = screen.getByRole('toolbar', { name: t('toolbar.label') }).querySelector<HTMLElement>('button')
    tool?.focus()
    editor.dispatch({ type: 'openPanel', panel: 'properties' })
    await settle()
    expect(screen.getByRole('region', { name: t('relay.title') })).toBeTruthy()
    expect(document.activeElement).toBe(tool)
  })

  // The properties shown from the toolbar take the keyboard to their
  // first field: their form's, the report's title, never a box of the turn
  // that stands above it in the pane, and never Copy, for a turn found.
  test('shown again from the toolbar, puts the keyboard on the form’s first field, not on the turn above it', async () => {
    clipboard()
    const t = editorText('en')
    const { editor, settle } = await carrying()
    editor.dispatch({ type: 'hidePanel', panel: 'properties' })
    await settle()
    click(within(screen.getByRole('toolbar', { name: t('toolbar.label') })).getByRole('button', { name: t('pane.properties') }))
    await settle()
    expect(screen.getByRole('region', { name: t('relay.title') })).toBeTruthy()
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('textbox', { name: t('field.title') })))
  })
})
