import { STARTER_CUSTOMERS, STARTER_IMAGES, STARTERS } from '@formancy/report-corpus'
import { componentAt } from '@formancy/report-spec'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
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
 * The questions beside the page (0133), in German, as somebody in an office
 * has them: the parts of the offer by their names, what each says today,
 * and an answer given in one of them, over the editor the builder shows.
 *
 * Found by role and accessible name. PDF.js draws no page in jsdom, so its
 * document is stood in for; what the list says of a text is still the
 * renderer's own print.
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
const offers = studioStarters(starters).filter(({ id }) => id === 'quotation')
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

function mount(): Opened {
  const kept = studioImages(images)
  workspace = createWorkspace(offers, { locale: 'de-CH', images: kept.store, assets: kept.resolve })
  render(<Studio starters={offers} workspace={workspace} images={kept.resolve} locale="de-CH" opensWith="questions" />)
  return workspace.open('quotation')
}

const list = (): HTMLElement => screen.getByRole('region', { name: t('questions.heading') })
const part = (name: string | RegExp): HTMLElement => within(list()).getByRole('button', { name })

/** `more` typed after the words of `box`, as a browser reports it: user-event types into no element the browser edits. */
function type(box: HTMLElement, more: string): void {
  const last = document.createTreeWalker(box, NodeFilter.SHOW_TEXT).nextNode() as Text
  last.data += more
  document.getSelection()?.collapse(last, last.data.length)
  fireEvent.input(box)
}

describe('the questions beside the page', () => {
  // The outline of the same offer has nineteen rows, "Spalten (addresses)"
  // among them. What an office looks for is what it would call it.
  test('list the page’s parts by name, each with what it says today for the customer shown', async () => {
    mount()
    await waitFor(() => expect(part(/^Gültigkeit/).textContent).toContain('Diese Offerte ist gültig bis 14. November 2026.'))
    const names = within(list())
      .getAllByRole('heading', { level: 3 })
      .map((heading) => heading.querySelector('.part-name')?.textContent)
      .filter((name) => name !== undefined)
    expect(names).toEqual([
      'Ganze Seite',
      'Logo',
      'Absender',
      'Adresse des Kunden',
      'Angaben zur Offerte',
      'Positionen und Total',
      'Gültigkeit',
      'Zahlungsfrist',
      'Kopfzeile',
      'Seitenzahl',
    ])
    expect(part(/^Adresse des Kunden/).textContent).toContain('Bäckerei Müller AG · z. Hd. Herr Peter Kühni')
    expect(screen.queryByRole('tree')).toBeNull()
    await userEvent.selectOptions(screen.getByRole('combobox', { name: t('customer') }), 'Restaurant Sonne')
    await waitFor(() => expect(part(/^Gültigkeit/).textContent).toContain('17. Januar 2027'))
  })

  // Named by what the page says, a text that is not on this customer's page
  // was called "not printed", as every other such one.
  test('call a part nobody named by its words, also where this customer reads none of it', async () => {
    const { session } = mount()
    await waitFor(() => expect(part(/^Gültigkeit/).textContent).toContain('14. November'))
    const { editor } = workspace!.open('quotation')
    act(() => {
      editor.dispatch({ type: 'select', id: 'terms' })
      editor.dispatch({ type: 'setProperty', key: '/name', value: '' })
    })
    await waitFor(() => expect(part('Zahlbar innert 30 Tagen netto.')).toBeTruthy())
    act(() => void editor.dispatch({ type: 'setProperty', key: '/visibleWhen', value: 'false' }))
    await waitFor(() => expect(part(/^Zahlbar innert 30 Tagen netto\./).textContent).toContain(t('questions.notPrinted')))
    expect(session.document().regions.summary).toHaveLength(3)
  })

  // An emoji keeps the whole document from being printed. The page went away,
  // and what stood in its place was the renderer's own sentence, in English.
  test('keep the last page that printed, and mark the part whose character does not', async () => {
    mount()
    const user = userEvent.setup()
    await waitFor(() => expect(part(/^Zahlungsfrist/).textContent).toContain('Zahlbar innert'))
    await screen.findByRole('region', { name: t('pdf.paper') })
    await user.click(part(/^Zahlungsfrist/))
    const sentence = within(list()).getByRole('textbox', { name: t('questions.text') })
    sentence.focus()
    type(sentence, ' Danke 👍')
    fireEvent.blur(sentence)
    await waitFor(() => expect(within(screen.getByRole('region', { name: t('preview') })).getByRole('alert').textContent).toBe(t('questions.stoppedLast')))
    expect(screen.getByRole('region', { name: t('pdf.paper') })).toBeTruthy()
    expect(part(/^Zahlungsfrist/).textContent).toContain(t('questions.look'))
    expect(within(list()).getByText(t('questions.character', { character: '👍' }))).toBeTruthy()
    expect(part(/^Gültigkeit/).textContent).toContain('14. November 2026')
    expect(document.body.textContent).not.toContain('U+1F44D')
    await user.click(screen.getByRole('button', { name: t('questions.undo') }))
    await waitFor(() => expect(screen.queryByText(t('questions.stoppedLast'))).toBeNull())
  })

  // The value that may be missing is named, and what the chosen answer does
  // stands under it. Asked of a value the data always has, an answer would
  // promise what never happens: a null there refuses the document.
  test('ask what prints when a value is missing, by its name, and of no value that is always there', async () => {
    const { session, editor } = mount()
    const user = userEvent.setup()
    await user.click(part(/^Gültigkeit/))
    const asked = within(list()).getByRole('group', { name: t('missing.one', { name: 'Gültig bis' }) })
    const chosen = () =>
      within(asked)
        .getAllByRole<HTMLInputElement>('radio')
        .map(({ checked }) => checked)
    expect(chosen()).toEqual([true, false, false, false])
    expect(asked.textContent).toContain(t('missing.says.refuse'))
    await user.click(within(asked).getByRole('radio', { name: t('missing.replace') }))
    expect(componentAt(session.document(), 'validity')?.component).toMatchObject({ whenMissing: { kind: 'replace' } })
    expect(
      within(asked)
        .getByRole('textbox', { name: t('missing.says.replace') })
        .getAttribute('aria-invalid'),
    ).toBeNull()
    expect(within(list()).getByRole('status').textContent).toBe(t('questions.changed', { name: 'Gültigkeit' }))
    act(() => void editor.dispatch({ type: 'select', id: 'customer' }))
    expect(within(list()).getByRole('textbox', { name: t('questions.text') })).toBeTruthy()
    expect(within(list()).queryByRole('radio')).toBeNull()
  })

  // One of the three sample customers has no date: the list says so where it
  // is, and what a person answers there is seen on that customer's page.
  test('mark the part that lacks something of the customer shown', async () => {
    mount()
    await waitFor(() => expect(part(/^Gültigkeit/).textContent).toContain('14. November'))
    expect(part(/^Gültigkeit/).textContent).not.toContain(t('questions.lacks'))
    await userEvent.selectOptions(screen.getByRole('combobox', { name: t('customer') }), 'Stiftung für Wohnen und Arbeiten im Alter Bümpliz')
    await waitFor(() => expect(part(/^Gültigkeit/).textContent).toContain(t('questions.lacks')))
    await userEvent.click(part(/^Gültigkeit/))
    await userEvent.click(within(list()).getByRole('radio', { name: t('missing.omit') }))
    await waitFor(() => expect(part(/^Gültigkeit/).textContent).toContain(t('questions.notPrinted')))
  })

  // Somebody typed 20 for 30, and the page beside them went on saying 30:
  // had it not been taken? It is, once they pause, and all of it is one step.
  test('take what is typed after a pause, and one visit to a field as one step', async () => {
    const { session, editor } = mount()
    const user = userEvent.setup()
    await user.click(part(/^Zahlungsfrist/))
    const sentence = within(list()).getByRole('textbox', { name: t('questions.text') })
    const terms = () => {
      const found = componentAt(session.document(), 'terms')?.component
      return found?.kind === 'text' && found.content[0]?.kind === 'text' ? found.content[0].text : ''
    }
    sentence.focus()
    type(sentence, ' Danke')
    await waitFor(() => expect(terms()).toBe('Zahlbar innert 30 Tagen netto. Danke'))
    expect(document.activeElement).toBe(sentence)
    type(sentence, ' sehr.')
    await waitFor(() => expect(terms()).toBe('Zahlbar innert 30 Tagen netto. Danke sehr.'))
    fireEvent.blur(sentence)
    act(() => void editor.dispatch({ type: 'undo' }))
    expect(terms()).toBe('Zahlbar innert 30 Tagen netto.')
    expect(editor.state().history.canUndo).toBe(false)
  })

  // One draft, one undo: an answer here is the edit the builder shows, and
  // whoever changes to them stands where they were.
  test('take an answer as the edit it is in the builder, and open it on the same part', async () => {
    const { session } = mount()
    const user = userEvent.setup()
    await user.click(part(/^Zahlungsfrist/))
    expect(part(/^Zahlungsfrist/).getAttribute('aria-expanded')).toBe('true')
    const sentence = within(list()).getByRole('textbox', { name: t('questions.text') })
    sentence.focus()
    type(sentence, ' Danke.')
    fireEvent.blur(sentence)
    const said = () => {
      const terms = componentAt(session.document(), 'terms')?.component
      return terms?.kind === 'text' ? terms.content : []
    }
    await waitFor(() => expect(JSON.stringify(said())).toContain('Danke.'))
    await waitFor(() => expect(part(/^Zahlungsfrist/).textContent).toContain('Danke.'))
    await user.click(screen.getByRole('radio', { name: t('view.settings') }))
    expect((await screen.findByRole('treeitem', { selected: true })).textContent).toContain('Zahlungsfrist')
    await user.click(screen.getByRole('radio', { name: t('view.questions') }))
    await user.click(screen.getByRole('button', { name: t('questions.undo') }))
    expect(JSON.stringify(said())).not.toContain('Danke.')
  })

  // "Our customers need not see the unit": a tick, and the column that holds
  // a total says why it stays.
  test('hide a column of the table by its tick, and say why another stays', async () => {
    mount()
    const user = userEvent.setup()
    await user.click(part(/^Positionen und Total/))
    await user.click(within(list()).getByRole('checkbox', { name: 'Einheit' }))
    expect(part(/^Positionen und Total/).textContent).toContain('5 von 6 Spalten')
    const held = within(list()).getByRole('checkbox', { name: 'Betrag' })
    expect(held.getAttribute('aria-disabled')).toBe('true')
    await user.click(held)
    expect(part(/^Positionen und Total/).textContent).toContain('5 von 6 Spalten')
    expect((held as HTMLInputElement).checked).toBe(true)
  })

  // A part of several texts, one of them chosen, and nothing asked of a logo but which it is.
  test('open a part of several texts on the one chosen', async () => {
    const { editor } = mount()
    const user = userEvent.setup()
    await user.click(part(/^Angaben zur Offerte/))
    await waitFor(() => expect(within(list()).getByRole('button', { name: 'Datum: 15.10.2026' })).toBeTruthy())
    await user.click(within(list()).getByRole('button', { name: 'Datum: 15.10.2026' }))
    expect(editor.state().selection).toEqual({ id: 'quoted-on' })
    expect(document.activeElement).toBe(within(list()).getByRole('button', { name: 'Datum: 15.10.2026' }))
    await user.click(part(/^Angaben zur Offerte/))
    expect(part(/^Angaben zur Offerte/).getAttribute('aria-expanded')).toBe('false')
  })

  test('have nothing axe finds, closed and open', async () => {
    mount()
    await waitFor(() => expect(part(/^Gültigkeit/).textContent).toContain('14. November'))
    const checked = async () =>
      (await axe.run(document.body, { rules: { 'color-contrast': { enabled: false } } })).violations.map(({ id, nodes }) => [id, nodes[0]?.html])
    expect(await checked()).toEqual([])
    await userEvent.click(part(/^Gültigkeit/))
    expect(await checked()).toEqual([])
  })
})
