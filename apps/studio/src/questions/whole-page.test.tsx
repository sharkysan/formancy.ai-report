import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { STARTER_CUSTOMERS, STARTER_IMAGES, STARTERS } from '@formancy/report-corpus'
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import axe from 'axe-core'
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import { font } from '../../../../packages/report-spec/src/font-test-support.js'
import { studioImages } from '../images/image-store.js'
import { decodeStarters, encodeStarters } from '../starters/codec.js'
import { studioStarters } from '../starters/starters.js'
import { Studio } from '../studio.js'
import { studioText } from '../text/text.js'
import { createWorkspace } from '../workspace.js'
import type { Opened, Workspace } from '../workspace.js'

/**
 * What the whole page is written in (0148), as somebody chooses it who
 * never heard of a font token: over the invoice, printed by the renderer
 * itself, whose table has a column that "Zwischensumme" just fits.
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
const fonts = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', 'packages', 'report-render-pdf', 'fonts')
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
const button = (group: string, name: string): HTMLElement => within(within(list()).getByRole('group', { name: group })).getByRole('button', { name })
/** How many parts say that something is wrong with them: one from the start, whose account is still an example. A page that is not printed marks another. */
const wrong = (): number => within(list()).queryAllByText(t('questions.look')).length
/** Until the page is printed as the report is, with nothing more wrong. */
const printed = async (): Promise<void> => {
  await waitFor(() => expect(document.querySelector('.paper-tools:not([data-busy])')).not.toBeNull(), { timeout: 25_000 })
  expect(wrong()).toBe(1)
}

describe('the whole page', () => {
  test('is first in the list, says what it is written in, and is asked with nothing selected', async () => {
    const opened = mount()
    expect(within(list()).getAllByRole('heading', { level: 3 })[0]?.textContent).toBe('Ganze SeiteSchrift: Modern, normale Grösse')
    await userEvent.click(within(list()).getByRole('button', { name: /^Zahlungsfrist/ }))
    await userEvent.click(whole())
    expect(whole().getAttribute('aria-expanded')).toBe('true')
    expect(opened.editor.state().selection).toBeNull()
    act(() => void opened.editor.dispatch({ type: 'select', id: 'terms' }))
    expect(whole().getAttribute('aria-expanded')).toBe('false')
  })

  // The invoice at 110 per cent was refused whole: "Zwischensumme" no longer fitted its column, and nobody had touched a column.
  test('is made larger, and prints, its first column as wide as its words need', async () => {
    const opened = mount()
    await printed()
    await userEvent.click(whole())
    const widths = () =>
      opened.session.document().regions.body.flatMap((component) => (component.kind === 'table' ? component.columns.map(({ width }) => width) : []))
    const before = widths()
    await userEvent.click(button(t('whole.size'), 'Grösser'))
    await waitFor(() => expect(opened.session.document().page.textPercent).toBe(110), { timeout: 25_000 })
    expect(whole().textContent).toContain('etwas grösser')
    expect(widths().filter((width, index) => width !== before[index])).toHaveLength(1)
    await printed()
    expect(within(list()).getByText('Alle Texte sind jetzt grösser.')).toBeTruthy()
    await userEvent.click(within(list()).getByRole('button', { name: t('questions.undo') }))
    expect([opened.session.document().page.textPercent, widths()]).toEqual([undefined, before])
  })

  test('is written in another family, whose fonts the page has, and in the first again', async () => {
    const opened = mount()
    await printed()
    await userEvent.click(whole())
    await userEvent.click(button(t('whole.family'), 'Klassisch, wie Times'))
    await waitFor(() => expect(whole().textContent).toContain('Schrift: Klassisch'), { timeout: 25_000 })
    expect(button(t('whole.family'), 'Klassisch, wie Times').getAttribute('aria-pressed')).toBe('true')
    await printed()
    expect(within(list()).getByText('Die Seite hat jetzt die Schrift «Klassisch».')).toBeTruthy()
    await userEvent.click(button(t('whole.family'), 'Modern'))
    await waitFor(() => expect(whole().textContent).toContain('Schrift: Modern'))
    expect(opened.session.document()).toEqual(shown[0]?.report)
  })

  // Pressed one after the other while the first was still being worked out, one of the two was lost.
  test('takes both of two pressed at once, one after the other', async () => {
    const opened = mount()
    await printed()
    await userEvent.click(whole())
    const [serif, smaller] = [button(t('whole.family'), 'Klassisch, wie Times'), button(t('whole.size'), 'Kleiner')]
    act(() => {
      serif.click()
      smaller.click()
    })
    await waitFor(() => expect(opened.session.document().page.textPercent).toBe(90), { timeout: 25_000 })
    await waitFor(() => expect(list().querySelector('[aria-busy]')).toBeNull())
    expect(whole().textContent).toBe('Ganze SeiteSchrift: Klassisch, etwas kleiner')
  })

  test('names everything it asks', async () => {
    mount()
    await userEvent.click(whole())
    const { violations } = await axe.run(list(), { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } })
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html).join(' ')}`)).toEqual([])
  })

  // Without this button a firm cannot put the font of its letters on the list.
  test('asks to add a TrueType file under the three families, and says that its licence is needed', async () => {
    mount()
    await userEvent.click(whole())
    expect(within(list()).getByRole('button', { name: 'Schrift hinzufügen…' })).toBeTruthy()
    expect(within(list()).getByText('Eine feste TrueType-Datei (.ttf). Sie brauchen die Lizenz, sie in PDFs einzubetten.')).toBeTruthy()
    await userEvent.click(within(list()).getByRole('button', { name: 'Schrift hinzufügen…' }))
  })

  // Adding a file used to rewrite the page. The list is for the page and for
  // each block; adding must leave the page as it was.
  test('adds a TrueType file to the list, named as the font names itself, and leaves the page as it was', async () => {
    const opened = mount()
    await printed()
    const before = opened.session.document()
    await userEvent.click(whole())
    const input = list().querySelector<HTMLInputElement>('input[type="file"]')
    expect(input).not.toBeNull()
    await userEvent.upload(input as HTMLInputElement, fileOf('Haus.ttf', Uint8Array.from(readFileSync(join(fonts, 'LiberationSans-Regular.ttf')))))
    await waitFor(() => expect(within(list()).getByRole('button', { name: 'Liberation Sans' })).toBeTruthy(), { timeout: 25_000 })
    expect(button(t('whole.family'), 'Modern').getAttribute('aria-pressed')).toBe('true')
    expect(whole().textContent).toContain('Schrift: Modern')
    expect(within(list()).getByRole('button', { name: 'Schrift hinzufügen…' })).toBeTruthy()
    expect(within(list()).getByText('Liberation Sans steht in der Liste. Die Seite bleibt, wie sie war.')).toBeTruthy()
    expect(opened.session.document()).toEqual(before)
    await printed()
  })

  // A regular file is not bold and not italic. Chosen for the page, those cuts take the face that was given.
  test('writes the page in an added TrueType file, and says when bold or italic is missing', async () => {
    const opened = mount()
    await printed()
    await userEvent.click(whole())
    const input = list().querySelector<HTMLInputElement>('input[type="file"]')
    await userEvent.upload(input as HTMLInputElement, fileOf('Haus.ttf', Uint8Array.from(readFileSync(join(fonts, 'LiberationSans-Regular.ttf')))))
    await waitFor(() => expect(within(list()).getByRole('button', { name: 'Liberation Sans' })).toBeTruthy(), { timeout: 25_000 })
    await userEvent.click(button(t('whole.family'), 'Liberation Sans'))
    await waitFor(() => expect(whole().textContent).toContain('Liberation Sans'), { timeout: 25_000 })
    expect(button(t('whole.family'), 'Liberation Sans').getAttribute('aria-pressed')).toBe('true')
    expect(within(list()).getByText('Fett fehlt. Die Seite nimmt dafür die normale Schrift. Kursiv ebenso, falls es fehlt.')).toBeTruthy()
    await printed()
    expect(opened.session.document().fonts?.sans).toBeDefined()
  })

  // Taken, a WOFF would change the page and fail at print. The page stays, and the refusal is the reader's.
  test('refuses a file that is not a static TrueType font, and leaves the page as it was', async () => {
    const opened = mount()
    await printed()
    const before = opened.session.document()
    await userEvent.click(whole())
    const input = list().querySelector<HTMLInputElement>('input[type="file"]') as HTMLInputElement
    // The field names .ttf; a file the visitor still chose is refused as readFont refuses it.
    await userEvent.upload(input, fileOf('Haus.woff', Uint8Array.from([0x77, 0x4f, 0x46, 0x46, 0, 1, 0, 0, ...new Array<number>(40).fill(0)]), 'font/woff'), {
      applyAccept: false,
    })
    await waitFor(() => expect(within(list()).getByRole('alert').textContent).toMatch(/TrueType|WOFF|Schrift/))
    expect(opened.session.document()).toEqual(before)
    expect(whole().textContent).toContain('Schrift: Modern')
    await userEvent.upload(input, fileOf('Haus.ttf', Uint8Array.from([0, 1, 2, 3])), { applyAccept: false })
    await waitFor(() => expect(within(list()).getByRole('alert').textContent).toMatch(/keine Schrift|TrueType/))
    expect(opened.session.document()).toEqual(before)
  })

  // The renderer refuses a character the face lacks. Taken first, the page would stay unprinted.
  test('leaves the page as it was when a character on it is missing from the font, after a trial print', async () => {
    const opened = mount()
    await printed()
    const before = opened.session.document()
    await userEvent.click(whole())
    const input = list().querySelector<HTMLInputElement>('input[type="file"]') as HTMLInputElement
    await userEvent.upload(input, fileOf('Probe.ttf', font()))
    await waitFor(() => expect(within(list()).getByRole('button', { name: 'Probe Sans' })).toBeTruthy(), { timeout: 10_000 })
    await userEvent.click(within(list()).getByRole('button', { name: 'Probe Sans' }))
    await waitFor(() => expect(within(list()).getByRole('alert').textContent).toContain('In der Schrift fehlt ein Zeichen'), { timeout: 25_000 })
    expect(within(list()).getByRole('alert').textContent).toContain('Die Seite bleibt, wie sie war.')
    expect(within(list()).getByText('Vor dem Übernehmen wird einmal probeweise gedruckt.')).toBeTruthy()
    expect(opened.session.document()).toEqual(before)
    await printed()
  })

  // Chosen, a font of one's own is left only by another family or by Undo. Without that the page would stay in it.
  test('is brought back by Modern, Plain or Classic, and by Undo', async () => {
    const opened = mount()
    await printed()
    const began = opened.session.document()
    await userEvent.click(whole())
    const input = list().querySelector<HTMLInputElement>('input[type="file"]') as HTMLInputElement
    await userEvent.upload(input, fileOf('Haus.ttf', Uint8Array.from(readFileSync(join(fonts, 'LiberationSans-Regular.ttf')))))
    await waitFor(() => expect(within(list()).getByRole('button', { name: 'Liberation Sans' })).toBeTruthy(), { timeout: 25_000 })
    await userEvent.click(button(t('whole.family'), 'Liberation Sans'))
    await waitFor(() => expect(whole().textContent).toContain('Liberation Sans'), { timeout: 25_000 })
    await userEvent.click(button(t('whole.family'), 'Klassisch, wie Times'))
    await waitFor(() => expect(whole().textContent).toContain('Schrift: Klassisch'), { timeout: 25_000 })
    await userEvent.click(button(t('whole.family'), 'Liberation Sans'))
    await waitFor(() => expect(whole().textContent).toContain('Liberation Sans'), { timeout: 25_000 })
    await userEvent.click(within(list()).getByRole('button', { name: t('questions.undo') }))
    await waitFor(() => expect(whole().textContent).toContain('Schrift: Klassisch'), { timeout: 25_000 })
    await userEvent.click(button(t('whole.family'), 'Modern'))
    await waitFor(() => expect(opened.session.document()).toEqual(began), { timeout: 25_000 })
  })
})
