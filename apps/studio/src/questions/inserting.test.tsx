import { STARTER_CUSTOMERS, STARTER_IMAGES, STARTERS } from '@formancy/report-corpus'
import { componentAt, walkComponents } from '@formancy/report-spec'
import type { Component } from '@formancy/report-spec'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import axe from 'axe-core'
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { codeFault } from './code.js'
import { studioImages } from '../images/image-store.js'
import { decodeStarters, encodeStarters } from '../starters/codec.js'
import { studioStarters } from '../starters/starters.js'
import { Studio } from '../studio.js'
import { studioText } from '../text/text.js'
import { createWorkspace } from '../workspace.js'
import type { Opened, Workspace } from '../workspace.js'

/**
 * A code, a chart, a further table and a new page, put on the page by
 * whoever adapts it (0139), in German, found by role and accessible name.
 * The page's end is ink of nobody's, and is read from the drawing: where it
 * stands on a screen is the browser gate's.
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
const paper = (): Promise<HTMLElement> => screen.findByRole('region', { name: t('pdf.paper') })
const last = ({ session }: Opened, kind: Component['kind']): Component | undefined =>
  walkComponents(session.document())
    .map(({ component }) => component)
    .findLast((component) => component.kind === kind)

/** Puts `what` under the part `under`, from the list, and gives the menu as it was. */
async function put(under: RegExp, what: string): Promise<void> {
  const user = userEvent.setup()
  await user.click(part(under))
  await user.click(within(list()).getByRole('button', { name: t('part.below') }))
  await user.click(screen.getByRole('menuitem', { name: what }))
}

describe('a code', () => {
  // Left as it is put there, it would lead a firm's customers to this site.
  test('asks where it leads, and is marked until somebody said', async () => {
    const opened = mount('invoice')
    const user = userEvent.setup()
    await put(/^Zahlungsfrist/, t('place.qrCode'))
    expect(part(/^QR-Code/).textContent).toContain(t('questions.look'))
    expect(within(list()).getByText(t('code.stillNew'))).toBeTruthy()
    const says = within(list()).getByRole<HTMLInputElement>('textbox', { name: t('code.says') })
    // The keyboard is where it is written, and what is there goes with the first letter.
    await waitFor(() => expect([document.activeElement, says.selectionEnd]).toEqual([says, says.value.length]))
    // Emptied, it printed a code no phone reads anything from; and an address without its beginning is words to some of them.
    await user.clear(says)
    await user.tab()
    expect(within(list()).getByText(t('code.empty'))).toBeTruthy()
    expect(part(/^QR-Code/).textContent).toContain(t('questions.look'))
    await user.type(says, 'www.beispiel.ch/zahlen{Enter}')
    expect(within(list()).getByText(t('code.bare'))).toBeTruthy()
    await user.click(within(list()).getByRole('button', { name: t('code.complete') }))
    await waitFor(() => expect(last(opened, 'qrCode')).toMatchObject({ content: [{ kind: 'text', text: 'https://www.beispiel.ch/zahlen' }] }))
    for (const fault of ['code.stillNew', 'code.empty', 'code.bare'] as const) expect(within(list()).queryByText(t(fault))).toBeNull()
    expect(part(/^QR-Code/).textContent).toContain('https://www.beispiel.ch/zahlen')
    await user.click(within(list()).getByRole('button', { name: t('picture.larger') }))
    expect((await axe.run(list(), { rules: { 'color-contrast': { enabled: false } } })).violations.map(({ id }) => id)).toEqual([])
  })
})

// "htps://" and "https:/" were printed as they were typed, and no phone opened them.
test.each([
  ['www.beispiel.ch', 'code.bare'],
  ['beispiel.ch/zahlen', 'code.bare'],
  ['htps://www.beispiel.ch', 'code.mistyped'],
  ['https:/www.beispiel.ch', 'code.mistyped'],
  ['http:www.beispiel.ch', 'code.mistyped'],
  ['https://www.beispiel.ch', null],
  ['http://beispiel.ch', null],
  ['Rechnung 731, Danke', null],
  ['mailto:info@beispiel.ch', null],
  ['  ', 'code.empty'],
] as const)('a code of "%s" is %s', (words, fault) => {
  expect(codeFault(words, false)).toBe(fault)
})

describe('a chart', () => {
  test('begins as one the rows have room for, and is asked what it shows, by what and in which form', async () => {
    const opened = mount('invoice')
    const user = userEvent.setup()
    await put(/^Positionen und Total/, t('place.chart'))
    expect(last(opened, 'chart')).toMatchObject({
      chart: 'pie',
      title: 'Betrag nach Beschreibung',
      category: { field: { field: 'description' } },
      series: [{ of: { field: 'amount' } }],
    })
    await waitFor(() => expect(document.activeElement).toBe(within(list()).getByRole('combobox', { name: t('chart.shows') })))
    expect(part(/^Diagramm/).textContent).toContain('Betrag, aufgeteilt nach Beschreibung')
    const asked = within(list())
      .getAllByRole('combobox')
      .map((select) => (select as HTMLSelectElement).labels[0]?.textContent)
    expect(asked).toEqual([t('chart.shows'), t('chart.by'), t('chart.form')])
    await user.selectOptions(within(list()).getByRole('combobox', { name: t('chart.shows') }), 'Anzahl Einträge')
    await user.selectOptions(within(list()).getByRole('combobox', { name: t('chart.by') }), 'Einheit')
    expect(last(opened, 'chart')).toMatchObject({ category: { field: { field: 'unit' } }, series: [{ fn: 'count' }], title: 'Anzahl nach Einheit' })
    expect(part(/^Diagramm/).textContent).toContain('Anzahl Einträge, aufgeteilt nach Einheit')
  })

  // A chart put on wrote its words in the reminder's language alone, and French,
  // Italian and English lacked them, so a visitor looking at one of those
  // languages met a Preview that refused the page (0153).
  test('keeps the words of every language the reminder declares', async () => {
    mount('payment-reminder')
    await put(/^Zahlungsaufforderung/, t('place.chart'))
    expect(within(list()).queryByText(/^In .* fehlen dazu noch die Wörter/)).toBeNull()
    expect(list().querySelectorAll('.wrong')).toHaveLength(0)
  })

  // "Kleiner wäre es kaum noch zu erkennen", of bars half a page wide.
  test('says that it is the names that keep it from being smaller', async () => {
    mount('invoice')
    const user = userEvent.setup()
    await put(/^Positionen und Total/, t('place.chart'))
    await user.selectOptions(within(list()).getByRole('combobox', { name: t('chart.form') }), 'Balken')
    const smaller = within(list()).getByRole('button', { name: 'Kleiner' })
    expect(smaller.getAttribute('aria-disabled')).toBe('true')
    expect(document.getElementById(smaller.getAttribute('aria-describedby') ?? '')?.textContent).toBe('Noch kleiner haben die Namen darunter keinen Platz.')
  }, 15000)

  // "So lässt sich die Seite nicht drucken", and nothing said what to do about it.
  test('that has no room says so, and is given one it has room in', async () => {
    const opened = mount('quotation')
    const user = userEvent.setup()
    await put(/^Positionen und Total/, t('place.chart'))
    await user.selectOptions(within(list()).getByRole('combobox', { name: t('chart.by') }), 'Beschreibung')
    expect(await within(list()).findByText(t('chart.names'), {}, { timeout: 9000 })).toBeTruthy()
    await user.click(within(list()).getByRole('button', { name: 'Als Balken nach «Artikel» zeigen' }))
    expect(last(opened, 'chart')).toMatchObject({ chart: 'bar', category: { field: { field: 'article' } } })
  }, 15000)
})

describe('a further table', () => {
  test('is asked which columns it shows, each by its heading', async () => {
    const opened = mount('invoice')
    const user = userEvent.setup()
    await put(/^Zahlungsfrist/, t('place.table'))
    expect(within(list()).getByText(t('table.further'))).toBeTruthy()
    const ticks = within(list())
      .getAllByRole('checkbox')
      .map((tick) => (tick as HTMLInputElement).labels?.[0]?.textContent)
    expect(ticks).toEqual(['Artikel', 'Beschreibung', 'Menge', 'Einheit', 'Preis', 'Betrag'])
    await user.click(within(list()).getByRole('checkbox', { name: 'Betrag' }))
    expect(part(/^Tabelle/).textContent).toContain('5 von 6')
    expect(last(opened, 'table')).toMatchObject({ columns: expect.arrayContaining([expect.objectContaining({ id: 'amount', visibleWhen: { cel: 'false' } })]) })
  })
})

describe('a new page', () => {
  test('is seen on the paper where it begins, pressed there and pulled on', async () => {
    const opened = mount('invoice')
    await put(/^Positionen und Total/, t('place.pageBreak'))
    const order = (): readonly string[] => opened.session.document().regions.summary.flatMap(({ kind, id }) => (kind === 'spacer' ? [] : [id]))
    expect([...opened.session.document().regions.body, ...opened.session.document().regions.summary].map(({ kind }) => kind)).toContain('pageBreak')
    expect(within(list()).getByText(t('questions.newPage'))).toBeTruthy()
    const shown = await paper()
    const end = await waitFor(() => {
      const found = shown.querySelector<HTMLElement>('.paper-tools:not([data-busy]) .paper-end')
      if (found === null) throw new Error('no end of a page is drawn')
      return found
    })
    expect(end.textContent).toBe(t('place.pageBreak'))
    const page = within(shown).getByRole('group', { name: 'Seite 1 von 2' })
    const scale = Number(page.style.getPropertyValue('--total-scale-factor'))
    vi.spyOn(page, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 595.28 * scale, 841.89 * scale))
    const y = Number.parseFloat(end.style.top) + 8
    fireEvent.click(part(/^Neue Seite/))
    expect(part(/^Neue Seite/).getAttribute('aria-expanded')).toBe('false')
    fireEvent.pointerDown(page, { button: 0, pointerType: 'mouse', clientX: 300 * scale, clientY: y })
    fireEvent.pointerUp(window)
    fireEvent.click(page, { clientX: 300 * scale, clientY: y })
    await waitFor(() => expect(part(/^Neue Seite/).getAttribute('aria-expanded')).toBe('true'))
    expect(order()).toContain('terms')
  })

  // Pressed where it cannot go, it was a grey word and nothing more.
  test('says why it cannot begin at the head of the page', async () => {
    mount('invoice')
    await put(/^Logo/, t('place.pageBreak'))
    const why = 'Das geht erst weiter unten, nach «Adresse des Kunden und Angaben zur Rechnung».'
    expect(screen.getByText(why)).toBeTruthy()
    expect(screen.getByRole('menuitem', { name: t('place.pageBreak'), description: why })).toBeTruthy()
    // Said as the pointer or the keyboard comes to it, and no longer once it goes on.
    const user = userEvent.setup()
    await user.hover(screen.getByRole('menuitem', { name: t('place.text') }))
    expect(screen.queryByText(why)).toBeNull()
    expect(componentAt(workspace?.open('invoice').session.document() ?? STARTERS[0]!.report, 'page-break')).toBeUndefined()
  })
})
