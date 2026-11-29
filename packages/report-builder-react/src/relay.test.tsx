/**
 * A model's turn a person carries, as the React builder draws it (0087):
 * every name it gives the catalogue's, in each language the editor
 * speaks; Copy writing the clipboard and sending the request nowhere --
 * every Copy pressed with `fetch`, `XMLHttpRequest`, `navigator.sendBeacon`
 * and `window.open` spied, none called (formancy.ai 0160) -- and, refused
 * by the browser, the request's text selected and the live region saying
 * so; Use it anyway drawn only after a paste with no object and gone once
 * the paste is edited; the chat's link; and a turn arriving taking the
 * keyboard to Copy, where one found waiting leaves it where it was.
 *
 * The report and the relay are the shared scenario's that carries a turn
 * by hand. Found by role and accessible name, but for three reads of the
 * DOM: which text the request box has selected, which element has the
 * keyboard, and the link's `target` and `rel`, which no role says. The
 * clipboard is user-event's, which `userEvent.setup()` puts in jsdom.
 */
import { BUILDER_SCENARIOS, EDITOR_LOCALES, editorText, scenarioModel } from '@formancy/report-builder-core'
import type { BuilderScenario, TranslationRelay } from '@formancy/report-builder-core'
import { act, cleanup, screen, waitFor, within } from '@testing-library/react'
import { computeAccessibleDescription } from 'dom-accessibility-api'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { mount } from './test-support.js'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const scenario = BUILDER_SCENARIOS.find((candidate) => candidate.model !== undefined && 'relay' in candidate.model) as BuilderScenario

/** The builder over the scenario's report, its relay asked for French, until the turn is drawn. */
async function carrying(locale: (typeof EDITOR_LOCALES)[number] = 'en') {
  const t = editorText(locale)
  const mounted = mount(scenario.report(), locale, undefined, undefined, scenarioModel(scenario))
  act(() => void mounted.editor.dispatch({ type: 'setLanguage', locale: 'fr-CH' }))
  await mounted.user.click(screen.getByRole('button', { name: t('translation.ask', { count: 4 }) }))
  const region = await screen.findByRole('region', { name: t('relay.title') })
  return { ...mounted, t, region }
}

/** The turn the editor shows. */
const turnOf = (editor: { state(): { readonly translation: { readonly relay: TranslationRelay | null } | null } }): TranslationRelay => {
  const relay = editor.state().translation?.relay
  if (relay === null || relay === undefined) throw new Error('no turn is shown')
  return relay
}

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

describe('a model’s turn carried by hand, in React', () => {
  // A word the builder wrote itself is one the Swiss German and Swiss
  // French editors say in English, or not at all: every name here is read
  // from the catalogue, not from the state the builder draws.
  for (const locale of EDITOR_LOCALES) {
    test(`${locale}: names the turn, its boxes, its buttons and its live region in the catalogue’s words`, async () => {
      const { editor, t, region } = await carrying(locale)
      const turn = turnOf(editor)
      const copy = within(region).getByRole('button', { name: t('relay.copy') })
      expect(computeAccessibleDescription(copy)).toBe(`${t('relay.turn', { attempt: 1, limit: 3 })} ${t('relay.first')}`)
      expect(within(region).getByRole<HTMLTextAreaElement>('textbox', { name: t('relay.request') }).value).toBe(turn.copy.text)
      expect(within(region).getByRole<HTMLTextAreaElement>('textbox', { name: t('relay.request') }).readOnly).toBe(true)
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
    const { editor, t, region } = await carrying()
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
    const { editor, user, t, region } = await carrying()
    await user.click(within(region).getByRole('button', { name: t('relay.copy') }))
    expect(await navigator.clipboard.readText()).toBe(turnOf(editor).copy.text)
    await waitFor(() => expect(within(region).getByRole('status', { name: t('relay.title') }).textContent).toBe(t('relay.copied')))
    const answer = within(region).getByRole('textbox', { name: t('relay.answer') })
    await user.type(
      answer,
      JSON.stringify({ into: 'de-CH', words: {}, expressions: {} }).replace(/[{[]/g, (opening) => opening.repeat(2)),
    )
    await user.click(within(region).getByRole('button', { name: t('relay.check') }))
    const retry = await screen.findByRole('button', { name: t('relay.copyFollowUp') })
    await user.click(retry)
    expect(await navigator.clipboard.readText()).toBe(turnOf(editor).copy.text)
    await user.click(screen.getByRole('button', { name: t('relay.copyAll') }))
    expect(await navigator.clipboard.readText()).toBe(turnOf(editor).copyAll?.text)
    expect(sends.fetch).not.toHaveBeenCalled()
    expect(sends.open).not.toHaveBeenCalled()
    expect(sends.sendBeacon).not.toHaveBeenCalled()
    expect(sends.window).not.toHaveBeenCalled()
  })

  // Over plain http, or with the permission denied, the clipboard refuses:
  // the person copies by hand, and is told so, the text selected for them.
  test('a refused clipboard selects the request’s text in its box and says so', async () => {
    const { editor, user, t, region } = await carrying()
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new DOMException('denied', 'NotAllowedError'))
    await user.click(within(region).getByRole('button', { name: t('relay.copy') }))
    const box = within(region).getByRole<HTMLTextAreaElement>('textbox', { name: t('relay.request') })
    await waitFor(() => expect(within(region).getByRole('status', { name: t('relay.title') }).textContent).toBe(t('relay.copyRefused')))
    expect(document.activeElement).toBe(box)
    expect([box.selectionStart, box.selectionEnd]).toEqual([0, turnOf(editor).copy.text.length])
    // Refused again, nothing of the state changes, and the text is selected all the same.
    box.setSelectionRange(0, 0)
    await user.click(within(region).getByRole('button', { name: t('relay.copy') }))
    await waitFor(() => expect([box.selectionStart, box.selectionEnd]).toEqual([0, box.value.length]))
  })

  // A copy that caught the chat's sentence and not its code block costs
  // a paste: Use it anyway is offered for it alone, and once the paste is
  // edited it has not been checked, so it goes.
  test('draws Use it anyway only after a paste with no object, and not once the paste is edited', async () => {
    const { user, t, region } = await carrying()
    const answer = within(region).getByRole('textbox', { name: t('relay.answer') })
    expect(within(region).queryByRole('button', { name: t('relay.anyway') })).toBeNull()
    await user.type(answer, 'Here is the French you asked for.')
    expect(within(region).queryByRole('button', { name: t('relay.anyway') })).toBeNull()
    await user.click(within(region).getByRole('button', { name: t('relay.check') }))
    expect(await within(region).findByRole('button', { name: t('relay.anyway') })).toBeTruthy()
    expect(within(region).getByRole('status', { name: t('relay.title') }).textContent).toBe(t('relay.noObject'))
    await user.type(answer, '!')
    expect(within(region).queryByRole('button', { name: t('relay.anyway') })).toBeNull()
    expect(within(region).getByRole('status', { name: t('relay.title') }).textContent).toBe('')
    // Checked again and used anyway, the paste is the run's answer: the model is told, and its next turn asks for what was wrong.
    await user.click(within(region).getByRole('button', { name: t('relay.check') }))
    await user.click(await within(region).findByRole('button', { name: t('relay.anyway') }))
    expect(await screen.findByRole('button', { name: t('relay.copyFollowUp') })).toBeTruthy()
  })

  // The page waits on the person from the moment a turn arrives, and
  // nothing else says so: the keyboard goes to Copy. A turn found waiting
  // when the part is drawn again -- the pane hidden and shown -- is no
  // news, and the keyboard stays where the person put it (formancy.ai 0163).
  test('takes the keyboard to Copy for a turn that arrives, and leaves it for one found waiting', async () => {
    const { editor, t } = await carrying()
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: t('relay.copy') })))
    act(() => void editor.dispatch({ type: 'hidePanel', panel: 'properties' }))
    expect(screen.queryByRole('region', { name: t('relay.title') })).toBeNull()
    const tool = screen.getByRole('toolbar', { name: t('toolbar.label') }).querySelector<HTMLElement>('button')
    act(() => tool?.focus())
    act(() => void editor.dispatch({ type: 'openPanel', panel: 'properties' }))
    expect(await screen.findByRole('region', { name: t('relay.title') })).toBeTruthy()
    expect(document.activeElement).toBe(tool)
  })

  // The properties shown from the toolbar take the keyboard to their
  // first field: their form's, the report's title, never a box of the turn
  // that stands above it in the pane, and never Copy, for a turn found.
  test('shown again from the toolbar, puts the keyboard on the form’s first field, not on the turn above it', async () => {
    const { editor, user, t } = await carrying()
    act(() => void editor.dispatch({ type: 'hidePanel', panel: 'properties' }))
    await user.click(within(screen.getByRole('toolbar', { name: t('toolbar.label') })).getByRole('button', { name: t('pane.properties') }))
    expect(await screen.findByRole('region', { name: t('relay.title') })).toBeTruthy()
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('textbox', { name: t('field.title') })))
  })
})

/** The language the scenario asks for, as each editor names it. */
function nameOf(locale: (typeof EDITOR_LOCALES)[number]): string {
  return new Intl.DisplayNames(locale, { type: 'language', languageDisplay: 'standard' }).of('fr-CH') ?? 'fr-CH'
}
