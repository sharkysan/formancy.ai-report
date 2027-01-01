import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { editorText, SCENARIO_PNG } from '@formancy/report-builder-core'
import { diagnose, wordExpressions } from '@formancy/report-core'
import type { ReportSession } from '@formancy/report-core'
import { STARTER_IMAGES, STARTERS } from '@formancy/report-corpus'
import { reportWords } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import type { PreviewOutcome, PreviewRequest } from './preview/pipeline.js'
import { decodeStarters, encodeStarters } from './starters/codec.js'
import { changeExamples } from './starters/examples.js'
import { studioImages } from './images/image-store.js'
import { studioStarters } from './starters/starters.js'
import { Studio } from './studio.js'
import { violations } from './test-accessible.js'
import { setWidth } from './test-width.js'
import { createWorkspace } from './workspace.js'
import type { Workspace } from './workspace.js'

/**
 * The Studio as a person meets it, in jsdom: both builders, the framework
 * switch over one session, the starter picker, and the Preview pane --
 * found by role and accessible name, with axe over what is on screen.
 *
 * The preview is the real pipeline: the runtime and the renderer's browser
 * entry, which runs in jsdom with the two stream classes test-setup.ts
 * gives it. It is watched, not replaced: each request is recorded on its
 * way through. PDF.js is stood in for, because jsdom has no canvas for it
 * to draw on; what the paper shows is a browser gate's.
 *
 * jsdom's window is 1024 pixels wide, which has no room for the Preview
 * beside the builder: there it stands in the design view's place (0029).
 * A test that needs the room sets the width (test-width.ts), which the
 * matchMedia stand-in in test-setup.ts answers.
 *
 * An image is added as a person adds one (0033): Add image… pressed, and
 * the file handed to the hidden input it opens, which has no role and is
 * found beside the button in the DOM, as the builders' scenarios find it.
 */

/** A report's QR-bill's account as written, its runs joined: what the Preview is asked to print it to. */
const accountOf = vi.hoisted(
  () =>
    (report: { readonly paymentPart?: { readonly account: readonly { readonly kind: string; readonly text?: string }[] } }): string | undefined =>
      report.paymentPart?.account.map((run) => run.text ?? `[${run.kind}]`).join(''),
)

const seen = vi.hoisted(() => ({
  /** Every preview the pane asked for, in order. */
  requests: [] as { readonly id: string; readonly mode: string; readonly title: string; readonly account: string | undefined }[],
  /** What the next previews fail with, as a chunk that did not load does, or nothing. */
  fails: null as Error | null,
  /** How each preview ended -- printed, refused with the runtime's codes, or not drawn with the renderer's -- and the assets its report declared. */
  outcomes: [] as { readonly assets: readonly string[]; readonly kind: string }[],
  /** The language each preview was asked to print in (0063), and how it ended, as `outcomes` says. */
  languages: [] as { readonly locale: string | undefined; readonly kind: string }[],
  /** Each session the workspace opened, and how many subscriptions it has now. */
  subscriptions: new Map<object, number>(),
}))

vi.mock('./preview/pipeline.js', async (importOriginal) => {
  const pipeline = await importOriginal<typeof import('./preview/pipeline.js')>()
  return {
    ...pipeline,
    preview: async (request: PreviewRequest, signal: AbortSignal, options?: { readonly maxPages?: number }): Promise<PreviewOutcome> => {
      seen.requests.push({ id: request.starter.id, mode: request.mode, title: request.report.title, account: accountOf(request.report) })
      if (seen.fails !== null) throw seen.fails
      const outcome = await pipeline.preview(request, signal, options)
      const kind =
        outcome.kind === 'printed'
          ? 'printed'
          : outcome.kind === 'refused'
            ? `refused: ${outcome.errors.map((error) => error.code).join()}`
            : `not drawn: ${outcome.refusal.code}`
      seen.outcomes.push({ assets: request.report.assets.map((asset) => asset.id), kind })
      seen.languages.push({ locale: request.locale, kind })
      return outcome
    },
  }
})

/**
 * Each session counted from outside, as report-builder-core's
 * `countingSession` counts one: the editor reports its own listeners, and
 * this is what reports everything else that holds on to the session.
 */
vi.mock('@formancy/report-core', async (importOriginal) => {
  const core = await importOriginal<typeof import('@formancy/report-core')>()
  return {
    ...core,
    openReportSession: (...args: Parameters<typeof core.openReportSession>): ReturnType<typeof core.openReportSession> => {
      const opening = core.openReportSession(...args)
      if (!opening.ok) return opening
      const { session } = opening
      const counted: ReportSession = {
        ...session,
        subscribe(listener) {
          seen.subscriptions.set(counted, (seen.subscriptions.get(counted) ?? 0) + 1)
          const unsubscribe = session.subscribe(listener)
          let subscribed = true
          return () => {
            if (!subscribed) return
            subscribed = false
            seen.subscriptions.set(counted, (seen.subscriptions.get(counted) ?? 0) - 1)
            unsubscribe()
          }
        },
      }
      seen.subscriptions.set(counted, 0)
      return { ...opening, session: counted }
    },
  }
})

/** A starter's example changes as a test decides them, else as the Studio holds them (0095). */
const decided = vi.hoisted(() => new Map<string, readonly string[]>())

vi.mock('./starters/examples.js', async (importOriginal) => {
  const examples = await importOriginal<typeof import('./starters/examples.js')>()
  return { ...examples, changeExamples: (id: string): readonly string[] => decided.get(id) ?? examples.changeExamples(id) }
})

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
let workspace: Workspace | undefined

beforeAll(() => {
  // jsdom has no object URLs; the download link needs one.
  URL.createObjectURL = () => 'blob:studio-test'
  URL.revokeObjectURL = () => undefined
})

afterEach(() => {
  cleanup()
  workspace?.dispose()
  seen.requests.length = 0
  seen.fails = null
  seen.outcomes.length = 0
  seen.languages.length = 0
  decided.clear()
})

type User = ReturnType<typeof userEvent.setup>
type Framework = 'React' | 'Angular'

/**
 * The Studio where index.html puts it, in a `#root`, under index.html's
 * language and title. Not in a bare container: formancy.ai-data's reason,
 * an element of the page's own with that id would then be the only one.
 */
function mount(): { workspace: Workspace; user: User } {
  const served = new DOMParser().parseFromString(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'index.html'), 'utf8'), 'text/html')
  document.documentElement.lang = served.documentElement.lang
  document.title = served.title
  const listed = studioStarters(starters)
  const kept = studioImages(images)
  workspace = createWorkspace(listed, { images: kept.store })
  const root = document.createElement('div')
  root.id = 'root'
  render(<Studio starters={listed} workspace={workspace} images={kept.resolve} />, { container: document.body.appendChild(root) })
  return { workspace, user: userEvent.setup() }
}

const t = editorText('en')
const editor = (): HTMLElement => screen.getByRole('region', { name: 'Report editor' })
const title = (): HTMLInputElement => within(editor()).getByRole('textbox', { name: 'Title' })
/** The design view, by the name that says it is not the PDF; null while the Preview stands in its place. */
const designView = (): HTMLElement | null => within(editor()).queryByRole('region', { name: t('canvas.label') })
/** The bar's Preview, pressed while the Preview is shown, wherever it stands. */
const toggle = (pressed?: boolean): HTMLElement => screen.getByRole('button', { name: 'Preview', ...(pressed === undefined ? {} : { pressed }) })
/** The toolbar's button for a pane. */
const paneButton = (name: string): HTMLElement => within(within(editor()).getByRole('toolbar', { name: 'Report tools' })).getByRole('button', { name })
/** The editor's Undo or Redo; with `description`, only one that says what it would take back in those words. */
const tool = (name: 'Undo' | 'Redo', description?: string): HTMLElement =>
  within(editor()).getByRole('button', { name, ...(description === undefined ? {} : { description }) })
const available = (button: HTMLElement): boolean => button.getAttribute('aria-disabled') !== 'true'
const picker = (): HTMLElement => screen.getByRole('combobox', { name: 'Starter' })
const subscriptions = (session: ReportSession): number | undefined => seen.subscriptions.get(session)
/** The bar's switch between the languages a report is written in (0063). */
const language = (): HTMLSelectElement => within(editor()).getByRole('combobox', { name: t('language.label') })

/**
 * `report` written in French too: every word, and every expression that
 * prints words, as itself -- each therefore valid where it stands -- but
 * `missing`, which the French lacks.
 */
function frenchBut(report: ReportDefinition, missing: string): ReportDefinition {
  const words = [...new Set(reportWords(report).map(({ text }) => text))].filter((word) => word !== missing)
  const expressions = [...new Set(wordExpressions(report).map(({ cel }) => cel))]
  return {
    ...report,
    translations: [
      { locale: 'fr-CH', words: words.map((word) => ({ word, text: word })), expressions: expressions.map((cel) => ({ cel, expression: { cel } })) },
    ],
  }
}

/**
 * Which framework drew the builder. The one question no role answers: the
 * two builders render the same roles and names, which is what they are for
 * (0012). So it is asked of the element Angular's builder is,
 * `<report-builder>`, which React's never renders.
 */
const drawnBy = (): Framework => (document.querySelector('report-builder') === null ? 'React' : 'Angular')

/**
 * On a phone the builder shows one pane at a time, and jsdom lays nothing
 * out, so it cannot tell that report-builder.css's narrow layout hides
 * every pane but the one the editor's root names: `checkVisibility`
 * answers here as that layout does, until the function returned is
 * called.
 */
function narrowLayout(): () => void {
  Object.defineProperty(Element.prototype, 'checkVisibility', {
    configurable: true,
    value(this: Element): boolean {
      const pane = this.closest('[data-pane]')
      const root = this.closest('[data-report-part="editor"]')
      return pane === null || root === null || pane.getAttribute('data-pane') === root.getAttribute('data-panel')
    },
  })
  return () => Reflect.deleteProperty(Element.prototype, 'checkVisibility')
}

/** The bar's button that opens the starter's example changes (0095). */
const examplesButton = (): HTMLElement => screen.getByRole('button', { name: 'Example changes' })
/** The starter's example changes, their list opened from the bar's button. */
async function examples(user: User): Promise<HTMLElement> {
  await user.click(examplesButton())
  return screen.getByRole('group', { name: 'Example changes' })
}
/** Whether the list of example changes is open, as its button says and as the page holds it. */
const examplesOpen = (): boolean => {
  const said = examplesButton().getAttribute('aria-expanded') === 'true'
  if (said !== (screen.queryByRole('group', { name: 'Example changes' }) !== null)) throw new Error('the button says the list is otherwise than it is')
  return said
}
/** The box a change is described in, in the builder shown. */
const describing = (): HTMLTextAreaElement => within(editor()).getByRole<HTMLTextAreaElement>('textbox', { name: t('change.describe') })

/**
 * Switches the builder by the framework radio, and waits until that
 * framework has drawn the editor, and the Preview shown in its middle
 * (0029): the builder shown draws the Preview there again.
 */
async function show(user: User, framework: Framework): Promise<void> {
  await user.click(screen.getByRole('radio', { name: framework }))
  await waitFor(() => {
    expect(screen.queryByText('Starting the Angular builder…')).toBeNull()
    expect(drawnBy()).toBe(framework)
  })
  await screen.findByRole('region', { name: 'Report editor' })
  if (toggle().getAttribute('aria-pressed') === 'true') await screen.findByRole('checkbox', { name: 'Final' })
}

describe('the Studio', () => {
  // Plan 21's critical test and gate G3, across the two frameworks: edit in
  // Angular, switch to React, undo, switch back, redo. A switch that opened
  // a fresh session, or that dropped the history with the builder, fails on
  // the title or on Undo; a switch that did not switch fails on which
  // framework drew. After every switch the counts are what they were with
  // that builder shown before: an unmounted builder still subscribed to the
  // editor, or an editor made per mount and left on the session, adds one.
  test('edits in Angular, undoes in React and redoes in Angular, over one session', async () => {
    const { workspace: opened, user } = mount()
    await user.selectOptions(picker(), 'Quotation')
    await waitFor(() => expect(title().value).toBe('Offerte'))
    const { session, editor: model } = opened.open('quotation')
    const original = session.document().title
    const edited = `${original} 2026-117`
    const onSession = subscriptions(session)
    const onReact = model.listenerCount()
    expect(onSession).toBeGreaterThan(0)

    await show(user, 'Angular')
    const onAngular = model.listenerCount()
    expect(subscriptions(session)).toBe(onSession)
    await user.clear(title())
    await user.type(title(), edited)
    await user.tab()
    expect(session.document().title).toBe(edited)
    // The Preview in Angular's middle prints the edit made beside it.
    expect(editor().contains(screen.getByRole('region', { name: 'Preview' }))).toBe(true)
    await waitFor(() => expect(seen.requests.at(-1)?.title).toBe(edited))
    // What undo would take back, in the model's words, which each builder
    // says as Undo's description.
    const undoing = editorText('en')('action.undoWhat', { label: model.state().history.undoLabel ?? '(none)' })
    expect(tool('Undo', undoing)).toBeTruthy()

    await show(user, 'React')
    expect(model.listenerCount()).toBe(onReact)
    expect(subscriptions(session)).toBe(onSession)
    expect(title().value).toBe(edited)
    expect(available(tool('Undo', undoing))).toBe(true)
    await user.click(tool('Undo'))
    await waitFor(() => expect(title().value).toBe(original))
    expect(session.document().title).toBe(original)

    await show(user, 'Angular')
    expect(model.listenerCount()).toBe(onAngular)
    expect(subscriptions(session)).toBe(onSession)
    expect(title().value).toBe(original)
    expect(available(tool('Redo'))).toBe(true)
    await user.click(tool('Redo'))
    await waitFor(() => expect(title().value).toBe(edited))
    expect(session.document().title).toBe(edited)
    expect(await violations()).toEqual([])
  })

  // Plan 21's switch with an image (0033): added in Angular, kept by the
  // page, inserted and printed; both steps undone in React, and redone in
  // Angular, where the Preview prints it again from the bytes the page
  // kept. A store given to one framework's builder and not the other's, or
  // lost with the builder, offers no Add image… after the switch; one that
  // let the bytes go on the undo refuses the redo's preview as
  // missing-asset.
  test('adds an image in Angular, undoes it in React and redoes it in Angular, printing it wherever it stands', async () => {
    /** Each preview that neither printed nor gave way to a later one: a render the scheduler cancelled for the next edit is neither. */
    const unprinted = (): string[] =>
      seen.outcomes.filter(({ kind }) => kind !== 'printed' && kind !== 'not drawn: cancelled').map(({ assets, kind }) => `${kind} (${assets.join()})`)
    const { user } = mount()
    await user.selectOptions(picker(), 'blank')
    await screen.findByText('Preview: up to date.')
    await show(user, 'Angular')
    await user.click(within(editor()).getByRole('button', { name: t('pane.palette') }))
    const add = within(editor()).getByRole('menuitem', { name: t('images.add') })
    await user.click(add)
    const input = add.closest('[data-report-part="palette"]')?.querySelector('input[type="file"]')
    if (!(input instanceof HTMLInputElement)) throw new Error('no file input beside Add image…')
    fireEvent.change(input, { target: { files: [new File([Uint8Array.from(SCENARIO_PNG)], 'logo.png', { type: 'image/png' })] } })
    await within(editor()).findByText(t('images.added', { id: 'logo', kind: t('kind.image') }))
    // The menu stays, for the image just added to be inserted (0109).
    expect(document.activeElement).toBe(within(editor()).getByRole('menuitem', { name: t('images.add') }))
    await user.click(within(editor()).getByRole('menuitem', { name: t('kind.image') }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: t('target.inside', { where: t('region.reportHeader') }) }))
    await waitFor(() => expect(seen.outcomes.at(-1)).toEqual({ assets: ['logo'], kind: 'printed' }))
    expect(unprinted()).toEqual([])

    await show(user, 'React')
    // Back at the report's properties, the image is listed, drawn by the image just inserted.
    await user.click(within(editor()).getByRole('button', { name: t('properties.report') }))
    expect(
      within(editor()).getByRole('button', {
        name: t('images.removeOne', { id: 'logo' }),
        description: t('images.inUse', { names: t('label.kindDetail', { kind: t('kind.image'), detail: 'logo' }) }),
      }),
    ).toBeTruthy()
    await user.click(tool('Undo'))
    await user.click(tool('Undo'))
    await waitFor(() => expect(seen.outcomes.at(-1)).toEqual({ assets: [], kind: 'printed' }))
    expect(within(editor()).queryByRole('group', { name: t('images.heading') })).toBeNull()

    await show(user, 'Angular')
    await user.click(tool('Redo'))
    await user.click(tool('Redo'))
    await waitFor(() => expect(seen.outcomes.at(-1)).toEqual({ assets: ['logo'], kind: 'printed' }))
    expect(unprinted()).toEqual([])
    expect(await violations()).toEqual([])
  })

  // Plan 21's switch with the QR-bill selected (0039): its IBAN changed in
  // Angular, where a click on its band in the design view selected it; the
  // bill still selected once React draws the editor, where the change is
  // undone; and redone back in Angular, the Preview, shown again in the
  // design view's place, asked each time to print the account as it
  // stands. A selection of the bill one builder drew and the other did
  // not, or lost with the switch, fails on the selected row; an edit made
  // past the session fails on Undo.
  test('edits the invoice’s QR-bill in Angular, undoes in React and redoes in Angular, the bill selected throughout', async () => {
    const { workspace: opened, user } = mount()
    await user.selectOptions(picker(), 'invoice')
    await screen.findByText('Preview: up to date.')
    const { session } = opened.open('invoice')
    const original = accountOf(session.document())
    const typed = 'CH58 3000 0000 0000 0000 0'
    const bill = (): HTMLElement => within(editor()).getByRole('treeitem', { name: t('canvas.paymentPart'), selected: true })
    const iban = (): HTMLInputElement => within(editor()).getByRole('textbox', { name: t('field.iban') })

    await show(user, 'Angular')
    await user.click(paneButton('Design view'))
    await user.click(within(editor()).getByRole('img', { name: t('canvas.paymentPart') }))
    await waitFor(() => expect(document.activeElement).toBe(bill()))
    await user.clear(iban())
    await user.type(iban(), typed)
    await user.tab()
    expect(accountOf(session.document())).toBe(typed)
    // The Preview back in the design view's place, from the bar, prints the bill as it stands.
    await user.click(toggle(false))
    await waitFor(() => expect(seen.requests.at(-1)?.account).toBe(typed))

    await show(user, 'React')
    expect(bill()).toBeTruthy()
    expect(iban().value).toBe(typed)
    await user.click(tool('Undo', t('action.undoWhat', { label: t('history.change', { field: t('field.iban') }) })))
    await waitFor(() => expect(iban().value).toBe(original))
    expect(accountOf(session.document())).toBe(original)
    await waitFor(() => expect(seen.requests.at(-1)?.account).toBe(original))

    await show(user, 'Angular')
    expect(bill()).toBeTruthy()
    await user.click(tool('Redo'))
    await waitFor(() => expect(iban().value).toBe(typed))
    await waitFor(() => expect(seen.requests.at(-1)?.account).toBe(typed))
    expect(await violations()).toEqual([])
  })

  // The Preview prints in the language the builder shows (0063), which is
  // the editor's, so the switch between frameworks keeps it: French chosen
  // in React is Angular's too; refused by the runtime while a word is
  // missing in it, it prints once the word is written in Angular; and the
  // report's own, chosen again, prints the report's own. A Preview that
  // printed the report's own words under a French switch would show a
  // translator nothing of their work, and one that lost the language with
  // the framework would print another than the builder shows.
  test('previews the language the builder shows, across the framework switch', async () => {
    const { workspace: opened, user } = mount()
    await user.selectOptions(picker(), 'Quotation')
    await screen.findByText('Preview: up to date.')
    const { session } = opened.open('quotation')
    act(() => {
      session.apply((report) => ({ ok: true, report: frenchBut(report, 'Offerte') }), { label: 'Write the quotation in French' })
    })
    await user.selectOptions(language(), 'fr-CH')
    await screen.findByText(/^Preview: not printed/, undefined, { timeout: 5000 })
    expect(seen.languages.at(-1)).toMatchObject({ locale: 'fr-CH', kind: expect.stringMatching(/word-missing/) as string })

    await show(user, 'Angular')
    expect(language().value).toBe('fr-CH')
    expect(title().value).toBe('')
    expect(title().placeholder).toBe('Offerte')
    await user.type(title(), 'Offre')
    await user.tab()
    await waitFor(() => expect(seen.languages.at(-1)).toMatchObject({ locale: 'fr-CH', kind: 'printed' }), { timeout: 5000 })
    await screen.findByText('Preview: up to date.')

    await user.selectOptions(language(), 'de-CH')
    await waitFor(() => expect(seen.languages.at(-1)).toMatchObject({ locale: 'de-CH', kind: 'printed' }), { timeout: 5000 })
    expect(title().value).toBe('Offerte')
    expect(await violations()).toEqual([])
  })

  // The Studio calls no model (0023, 0051): a visitor carries the turn
  // (0087). Asked in React, the turn waits in Angular after the switch,
  // the editor outliving it, and the keyboard stays where the visitor put
  // it; the answer pasted there is read as any model's, reviewed, applied
  // as one step and printed, and undone. Copy, pressed in React, puts the
  // request on the clipboard, and nothing is sent on the way: no fetch, no
  // request, no beacon and no window opened.
  test('carries a model’s turn asked in React through Angular: the request copied, the answer pasted, reviewed, applied and printed', async () => {
    const { workspace: opened, user } = mount()
    await user.selectOptions(picker(), 'Quotation')
    await screen.findByText('Preview: up to date.')
    const { session } = opened.open('quotation')
    const own = session.document().title
    act(() => {
      session.apply((report) => ({ ok: true, report: frenchBut(report, own) }), { label: 'Write the quotation in French but its title' })
    })
    await user.selectOptions(language(), 'fr-CH')
    const part = within(editor()).getByRole('group', { name: t('translation.label') })
    await user.click(within(part).getByRole('button', { name: t('translation.ask', { count: 1 }) }))
    const relay = await within(editor()).findByRole('region', { name: t('relay.title') })
    const copy = within(relay).getByRole('button', { name: t('relay.copy') })
    await waitFor(() => expect(document.activeElement).toBe(copy))
    const request = within(relay).getByRole<HTMLTextAreaElement>('textbox', { name: t('relay.request') }).value
    expect(request).toContain(JSON.stringify(own))
    // From the Copy to the answer checked, every way the page could send the request is watched.
    const sends = [vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))), vi.spyOn(XMLHttpRequest.prototype, 'open'), vi.fn(() => true)]
    vi.stubGlobal('fetch', sends[0])
    Object.defineProperty(navigator, 'sendBeacon', { configurable: true, value: sends[2] })
    const opens = vi.spyOn(window, 'open').mockReturnValue(null)
    // user-event's clipboard, read through its writes: reading it back reads a Blob, which jsdom's FileReader refuses of the Blob test-setup.ts gives the page.
    const writes = vi.spyOn(navigator.clipboard, 'writeText')
    await user.click(copy)
    await waitFor(() => expect(writes).toHaveBeenCalledWith(request))
    expect(
      within(relay)
        .getByRole('link', { name: t('relay.open', { name: 'Claude' }) })
        .getAttribute('href'),
    ).toBe('https://claude.ai/new')

    await show(user, 'Angular')
    const waiting = await within(editor()).findByRole('region', { name: t('relay.title') })
    expect(within(waiting).getByRole<HTMLTextAreaElement>('textbox', { name: t('relay.request') }).value).toBe(request)
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Angular' }))
    const asked = JSON.parse(request.slice(request.lastIndexOf('\n\n{') + 2)) as {
      readonly words: readonly { readonly key: string; readonly source: string }[]
    }
    expect(asked.words.map(({ source }) => source)).toEqual([own])
    const answer = JSON.stringify({ into: 'fr-CH', words: { [asked.words[0]?.key ?? 'w1']: 'Offre' }, expressions: {} })
    await user.type(
      within(waiting).getByRole('textbox', { name: t('relay.answer') }),
      answer.replace(/[{[]/g, (opening) => opening.repeat(2)),
    )
    await user.click(within(waiting).getByRole('button', { name: t('relay.check') }))
    for (const spy of [...sends, opens]) expect(spy).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    const review = await within(editor()).findByRole('region', { name: t('translation.heading', { language: 'French (Switzerland)', count: 1 }) })
    await user.click(within(review).getByRole('button', { name: t('translation.acceptAll') }))
    await user.click(within(review).getByRole('button', { name: t('translation.apply', { count: 1 }) }))
    await waitFor(() => expect(seen.languages.at(-1)).toMatchObject({ locale: 'fr-CH', kind: 'printed' }), { timeout: 5000 })
    expect(session.document().translations?.[0]?.words.find(({ word }) => word === own)?.text).toBe('Offre')
    expect(title().value).toBe('Offre')
    await user.click(tool('Undo'))
    await waitFor(() => expect(title().value).toBe(''))
    expect(await violations()).toEqual([])
  })

  // The Studio opens on the invoice (0082): the picker on it, the bar
  // saying what it shows in the corpus's own words, the builder holding its
  // report and the Preview printing it. A Studio that opened the corpus's
  // first starter would greet a visitor with the service inspection, two
  // pages of sixty check points that look alike; one whose picker named
  // the invoice over another starter's session would print a report the
  // bar does not name. Its problems pane holds one warning, by design: the
  // bill pays SIX's example account (0039), the cost 0082 states; a second
  // would be a starter that opens broken.
  test('opens on the invoice, saying what it shows, and prints it', async () => {
    mount()
    const invoice = starters.find((starter) => starter.id === 'invoice')
    if (invoice === undefined) throw new Error('the corpus has no invoice starter')
    const opening = screen.getByRole<HTMLSelectElement>('combobox', { name: 'Starter', description: `Shows ${invoice.proves}.` })
    expect(opening.value).toBe('invoice')
    expect(within(opening).getByRole<HTMLOptionElement>('option', { selected: true }).textContent).toBe('Invoice')
    expect(title().value).toBe(invoice.report.title)
    const diagnosed = diagnose(invoice.report).map((diagnostic) => `${diagnostic.severity} ${diagnostic.code}`)
    expect(diagnosed).toEqual(['warning example-payment-part'])
    const problems = within(within(editor()).getByRole('list', { name: 'Problems' })).getAllByRole('listitem')
    expect(problems.map((problem) => problem.textContent)).toEqual([expect.stringContaining(diagnose(invoice.report)[0]?.message ?? '(none)')])
    await screen.findByText('Preview: up to date.')
    expect(seen.requests.map(({ id }) => id)).toEqual(seen.requests.map(() => 'invoice'))
    expect(seen.requests.at(-1)).toMatchObject({ id: 'invoice', mode: 'preview', title: invoice.report.title })
  })

  // The picker opens each starter's own session and keeps the others:
  // coming back to a starter finds what was done to it, and the preview is
  // of the starter shown, never the one before. The starter left keeps
  // nothing subscribed: its builder and its preview are gone, and only its
  // editor still follows its session. The picker lists the starter the
  // Studio opens on first, and the corpus's others in its order (0082).
  test('opens each starter, and keeps what was done to the others', async () => {
    const { workspace: opened, user } = mount()
    await user.clear(title())
    await user.type(title(), 'Kept')
    await user.tab()
    await user.selectOptions(picker(), 'Quotation')
    await waitFor(() => expect(title().value).toBe('Offerte'))
    await waitFor(() => expect(seen.requests.at(-1)).toEqual({ id: 'quotation', mode: 'preview', title: 'Offerte' }))
    const left = opened.open('invoice')
    // The workspace still follows the printed language, so that a starter
    // picked again bills the sample of that language; the builder and the
    // preview are gone.
    expect(left.editor.listenerCount()).toBe(1)
    expect(subscriptions(left.session)).toBe(1)
    await user.selectOptions(picker(), 'Invoice')
    await waitFor(() => expect(title().value).toBe('Kept'))
    expect(
      within(picker())
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual([
      'Invoice',
      'Service inspection',
      'Quotation',
      'Grouped equipment',
      'Euro invoice',
      'E-invoice (Factur-X)',
      'E-invoice (XRechnung)',
      'Site visit',
      'Order confirmation',
      'Product data sheet',
      'Payment reminder',
      'Sales report',
      'Flat handover',
      'Blank',
    ])
  })

  // Final runs a final render, which refuses what a preview shows with a
  // warning (0010): the toggle reaches the runtime, and the status says
  // which was printed.
  test('renders final when asked, and says so', async () => {
    const { user } = mount()
    await screen.findByText('Preview: up to date.')
    await user.click(screen.getByRole('checkbox', { name: 'Final' }))
    await screen.findByText('Final render: up to date.')
    expect(seen.requests.at(-1)?.mode).toBe('final')
    // What the switch does, said where it stands and not only in the documents (0110).
    const says = 'A final render refuses data that lacks anything; a preview prints it and says what it lacks.'
    expect(screen.getByRole('checkbox', { name: 'Final', description: says })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Download PDF' }).getAttribute('download')).toBe('invoice.pdf')
    expect(await violations()).toEqual([])
  })

  // A render that fails, a chunk that did not load, leaves the pages of the
  // report before the edit on the paper: a status that went on calling them
  // up to date would have the person send them (0110).
  test('calls the pages of a report whose latest render failed not up to date', async () => {
    const { user } = mount()
    await screen.findByText('Preview: up to date.')
    seen.fails = new Error('the chunk did not load')
    const title = within(editor()).getByRole('textbox', { name: 'Title' })
    await user.type(title, ' 2')
    await user.tab()
    await screen.findByText('Preview: rendering the latest edit…')
    await screen.findByText('Preview: not up to date.')
    expect(screen.getByRole('alert').textContent).toContain('The preview failed: the chunk did not load')
  })

  // What printing found is named for the render it was found by: a final
  // render's refusal listed under "Why the preview was not printed" would
  // send the person looking at the preview, which may print.
  test('names what printing found by the mode that found it', async () => {
    const { user } = mount()
    await user.selectOptions(picker(), 'Grouped equipment')
    await screen.findByText('Preview: up to date.')
    await user.click(within(editor()).getByRole('treeitem', { name: 'Book value' }))
    const condition = within(editor()).getByRole('textbox', { name: 'Show only when' })
    await user.type(condition, 'row.value > 1000')
    await user.tab()
    await screen.findByText('Preview: not printed, 1 problem.')
    expect(screen.getByRole('list', { name: 'Why the preview was not printed' })).toBeTruthy()
    await user.click(screen.getByRole('checkbox', { name: 'Final' }))
    await screen.findByText('Final render: not printed, 1 problem.')
    expect(screen.getByRole('list', { name: 'Why the final render was not printed' })).toBeTruthy()
    expect(screen.queryByRole('list', { name: 'Why the preview was not printed' })).toBeNull()
  })

  // The list of what a render lacks scrolls inside the Preview, at most
  // two fifths of its height, and an e-invoice's preview lists its one
  // warning with no button in it (0027, 0044): a list a keyboard cannot
  // reach would be one it cannot scroll, which axe's
  // scrollable-region-focusable found in the browser gate. It is one tab
  // stop, as the design view is: Tab from Final, before it, lands on it.
  test('makes what a render lacks one tab stop, so a keyboard scrolls it', async () => {
    const { user } = mount()
    await user.selectOptions(picker(), 'E-invoice (Factur-X)')
    await screen.findByText('Preview: up to date, with 1 warning.')
    const lacks = screen.getByRole('list', { name: 'What the preview lacks' })
    expect(within(lacks).queryAllByRole('button')).toEqual([])
    act(() => screen.getByRole('checkbox', { name: 'Final' }).focus())
    await user.tab()
    expect(document.activeElement).toBe(lacks)
    expect(await violations()).toEqual([])
  })

  // Hidden, the Preview gives its place back to the design view and prints
  // nothing while it is away; the bar's toggle, which says whether it is
  // shown, brings it back printing what the session holds now. In the
  // builder's middle the region named Preview is the builder's, which has
  // no id: the toggle names the Preview inside it.
  test('hides the Preview from the bar, and shows it again printing the latest edit', async () => {
    const { user } = mount()
    await screen.findByText('Preview: up to date.')
    const bar = toggle(true)
    const controlled = document.getElementById(bar.getAttribute('aria-controls') ?? '')
    expect(controlled).not.toBeNull()
    expect(screen.getByRole('region', { name: 'Preview' }).contains(controlled)).toBe(true)
    await user.click(bar)
    expect(screen.queryByRole('region', { name: 'Preview' })).toBeNull()
    expect(designView()).not.toBeNull()
    expect(toggle(false)).toBe(bar)
    const asked = seen.requests.length
    await user.clear(title())
    await user.type(title(), 'Hidden while edited')
    await user.tab()
    expect(seen.requests.length).toBe(asked)
    expect(await violations()).toEqual([])
    await user.click(bar)
    await screen.findByText('Preview: up to date.')
    expect(seen.requests.at(-1)?.title).toBe('Hidden while edited')
    expect(toggle(true)).toBe(bar)
  })

  // Decision 0029, the user's "Preview in the middle": in a window with no
  // room beside the builder the PDF stands where the design view stood,
  // the outline and the properties beside it, so a person edits a property
  // and watches what prints change -- in both builders, the same. A PDF
  // under a builder that fills the window, as before, was below the fold.
  for (const framework of ['React', 'Angular'] as const) {
    test(`stands the Preview in the design view’s place in ${framework}, and prints what is edited beside it`, async () => {
      const { user } = mount()
      if (framework === 'Angular') await show(user, 'Angular')
      await screen.findByText('Preview: up to date.')
      const preview = within(editor()).getByRole('region', { name: 'Preview' })
      expect(await within(preview).findByRole('link', { name: 'Download PDF' })).toBeTruthy()
      expect(designView()).toBeNull()
      expect(within(editor()).getByRole('tree', { name: 'Outline' })).toBeTruthy()
      expect(toggle(true)).toBeTruthy()
      await user.clear(title())
      await user.type(title(), 'Watched')
      await user.tab()
      await waitFor(() => expect(seen.requests.at(-1)?.title).toBe('Watched'))
      await within(preview).findByText('Preview: up to date.')
      expect(within(editor()).getByRole('region', { name: 'Preview' })).toBe(preview)
      expect(await violations()).toEqual([])
    })
  }

  // The toolbar's Design view gives the design view its place back, the
  // keyboard going into it, and the Preview goes with nothing printed while
  // away; the bar's Preview, by keyboard, brings it back, keeping the
  // keyboard on itself as a toggle does, and the builder's live region
  // says how to get the design view back.
  test('gives the design view its place back from the toolbar, and the PDF again from the bar', async () => {
    const { user } = mount()
    await screen.findByText('Preview: up to date.')
    await user.click(paneButton('Design view'))
    expect(screen.queryByRole('region', { name: 'Preview' })).toBeNull()
    await waitFor(() => expect(document.activeElement).toBe(designView()))
    const bar = toggle(false)
    const asked = seen.requests.length
    await user.clear(title())
    await user.type(title(), 'Away')
    await user.tab()
    expect(seen.requests.length).toBe(asked)
    bar.focus()
    await user.keyboard('{Enter}')
    expect(toggle(true)).toBe(bar)
    expect(document.activeElement).toBe(bar)
    expect(designView()).toBeNull()
    expect(within(editor()).getByText(t('status.hostViewShown', { view: 'Preview', pane: t('pane.canvas') }))).toBeTruthy()
    await within(editor()).findByText('Preview: up to date.')
    expect(seen.requests.at(-1)?.title).toBe('Away')
  })

  // Past 2052 pixels the design view holds a page beside the Preview and
  // both side panes (0019), and the Preview stands beside the builder,
  // where the toolbar's Design view leaves it and the bar hides and shows
  // it, as before 0029. The window crossing the width moves it into the
  // builder's middle and back, shown all along.
  test('stands the Preview beside the builder past 2052 pixels, and moves it as the window crosses', async () => {
    setWidth(2053)
    const { user } = mount()
    await screen.findByText('Preview: up to date.')
    const beside = screen.getByRole('region', { name: 'Preview' })
    expect(editor().contains(beside)).toBe(false)
    expect(designView()).not.toBeNull()
    await user.click(paneButton('Design view'))
    expect(screen.getByRole('region', { name: 'Preview' })).toBe(beside)
    expect(toggle(true)).toBeTruthy()
    await user.click(toggle(true))
    expect(screen.queryByRole('region', { name: 'Preview' })).toBeNull()
    expect(designView()).not.toBeNull()
    await user.click(toggle(false))
    await screen.findByText('Preview: up to date.')
    expect(editor().contains(screen.getByRole('region', { name: 'Preview' }))).toBe(false)
    act(() => setWidth(2052))
    await within(editor()).findByText('Preview: up to date.')
    expect(editor().contains(screen.getByRole('region', { name: 'Preview' }))).toBe(true)
    expect(designView()).toBeNull()
    expect(toggle(true)).toBeTruthy()
    act(() => setWidth(2053))
    await screen.findByText('Preview: up to date.')
    expect(editor().contains(screen.getByRole('region', { name: 'Preview' }))).toBe(false)
    expect(designView()).not.toBeNull()
  })

  // Angular takes the element it lends the Preview back a render after the
  // editor moves the Preview beside the builder, where the Studio draws it
  // at once: drawn into the element until then, two Previews printed under
  // one id. And the keyboard on the Preview beside the builder goes with it
  // into the middle, onto the region it stands in there, rather than down
  // to the page as its pane goes.
  test('moves the Preview in Angular with one Preview drawn at any moment, and the keyboard with it', async () => {
    setWidth(2052)
    const { user } = mount()
    await show(user, 'Angular')
    await within(editor()).findByText('Preview: up to date.')
    act(() => setWidth(2053))
    expect(document.querySelectorAll('#studio-preview')).toHaveLength(1)
    await waitFor(() => expect(within(editor()).queryByRole('region', { name: 'Preview' })).toBeNull())
    await screen.findByText('Preview: up to date.')
    const fit = within(screen.getByRole('region', { name: 'Preview' })).getByRole('button', { name: 'Fit width' })
    fit.focus()
    act(() => setWidth(2052))
    expect(document.querySelectorAll('#studio-preview').length).toBeLessThanOrEqual(1)
    await waitFor(() => expect(document.activeElement).toBe(within(editor()).getByRole('region', { name: 'Preview' })))
    await within(editor()).findByText('Preview: up to date.')
  })

  // Whether the Preview is shown is the editor's, as its hidden panes are
  // (0029): each starter keeps its own, and one opened for the first time
  // shows its PDF whatever the starter before had.
  test('keeps whether each starter’s Preview is shown', async () => {
    const { user } = mount()
    await screen.findByText('Preview: up to date.')
    await user.click(toggle(true))
    await user.selectOptions(picker(), 'Quotation')
    await waitFor(() => expect(title().value).toBe('Offerte'))
    expect(toggle(true)).toBeTruthy()
    await screen.findByText('Preview: up to date.')
    await user.selectOptions(picker(), 'Invoice')
    expect(toggle(false)).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Preview' })).toBeNull()
  })

  // On a phone the builder shows one pane at a time, and the Preview, shown
  // in the middle, is out of sight while another pane is chosen. The bar's
  // Preview then brings it into sight rather than hiding what nobody sees,
  // and only a press with the Preview in sight hides it. `checkVisibility`,
  // which the bar asks, answers as the narrow layout does (`narrowLayout`).
  test('brings a Preview shown out of sight into view from the bar, rather than hiding it', async () => {
    const restore = narrowLayout()
    try {
      setWidth(390)
      const { user } = mount()
      await screen.findByText('Preview: up to date.')
      const bar = toggle(true)
      const preview = (): HTMLElement | null => document.getElementById(bar.getAttribute('aria-controls') ?? '')
      expect(preview()?.checkVisibility()).toBe(true)
      await user.click(paneButton('Outline'))
      expect(preview()?.checkVisibility()).toBe(false)
      await user.click(bar)
      expect(toggle(true)).toBe(bar)
      expect(preview()?.checkVisibility()).toBe(true)
      await user.click(bar)
      expect(toggle(false)).toBe(bar)
      expect(screen.queryByRole('region', { name: 'Preview' })).toBeNull()
    } finally {
      restore()
    }
  })

  // An example change pressed in the bar's list writes its words into the
  // box a change is described in, through the editor's own action, so
  // whichever builder is shown draws them, closes the list and puts the
  // keyboard on the box; it asks nothing, which Ask, pressed by the
  // visitor, does (0087, 0095). In React, then in Angular over the same
  // editor, the first example's words still there and the second's written
  // over them. A press that wrote one builder's box and not the other's,
  // left the list over the builder or the keyboard in the bar, or asked a
  // model fails here.
  test('writes an example change into the change’s box from the bar, in React and in Angular, the keyboard on the box and nothing asked', async () => {
    const { workspace: opened, user } = mount()
    await screen.findByText('Preview: up to date.')
    const { editor: model } = opened.open('invoice')
    const [first, second] = changeExamples('invoice')
    if (first === undefined || second === undefined) throw new Error('the invoice offers fewer than two example changes')
    const asked = (): boolean => model.state().change?.busy !== false || within(editor()).queryByRole('region', { name: t('relay.title') }) !== null
    await user.click(within(await examples(user)).getByRole('button', { name: first }))
    await waitFor(() => expect(document.activeElement).toBe(describing()))
    expect(describing().value).toBe(first)
    expect(examplesOpen()).toBe(false)
    expect(asked()).toBe(false)

    await show(user, 'Angular')
    expect(describing().value).toBe(first)
    await user.click(within(await examples(user)).getByRole('button', { name: second }))
    await waitFor(() => expect(document.activeElement).toBe(describing()))
    expect(describing().value).toBe(second)
    expect(examplesOpen()).toBe(false)
    expect(model.state().change?.description.value).toBe(second)
    expect(asked()).toBe(false)
    expect(await violations()).toEqual([])
  })

  // On a phone the Studio opens on the Preview's pane, and the box a change
  // is described in stands in the properties' (0029, 0095): an example
  // pressed there brings the properties into sight, and the keyboard goes
  // to the box once it is -- pressed again from the outline, with its words
  // in the box already, too. A press that left another pane shown, or that
  // took the words already there for the box drawn, would put the keyboard
  // on a box nobody sees, which a browser refuses, leaving it in the bar.
  // jsdom focuses it all the same, so what is in sight is read as the
  // keyboard arrives. `checkVisibility` answers as the narrow layout does
  // (`narrowLayout`).
  test('brings the change’s box into sight on a phone before the keyboard goes there', async () => {
    const restore = narrowLayout()
    const inSight: boolean[] = []
    const arriving = (event: FocusEvent): void => {
      if (event.target === describing()) inSight.push(describing().checkVisibility())
    }
    document.addEventListener('focusin', arriving)
    try {
      setWidth(390)
      const { user } = mount()
      await screen.findByText('Preview: up to date.')
      const [example] = changeExamples('invoice')
      if (example === undefined) throw new Error('the invoice offers no example change')
      expect(describing().checkVisibility()).toBe(false)
      await user.click(within(await examples(user)).getByRole('button', { name: example }))
      await waitFor(() => expect(document.activeElement).toBe(describing()))
      expect(describing().value).toBe(example)
      await user.click(paneButton('Outline'))
      expect(describing().checkVisibility()).toBe(false)
      await user.click(within(await examples(user)).getByRole('button', { name: example }))
      await waitFor(() => expect(document.activeElement).toBe(describing()))
      expect(inSight).toEqual([true, true])
    } finally {
      document.removeEventListener('focusin', arriving)
      restore()
    }
  })

  // The examples stand behind one button, their list over the builder, so
  // they add no line to the bar (0095): the button says whether the list is
  // open and which element it is; Escape, on the button or inside the list,
  // closes it and leaves the keyboard on the button; and a press elsewhere,
  // which a browser that focuses no pressed button says by no move of the
  // keyboard, or the keyboard arriving elsewhere, closes it where it
  // stands. A list that stayed open would cover the builder's toolbar a
  // person went back to, and one Escape left open would trap the keyboard
  // in the bar. axe over the page with it open.
  test('opens the example changes from one button, and closes them on Escape, a press elsewhere or the keyboard arriving elsewhere', async () => {
    const { user } = mount()
    await screen.findByText('Preview: up to date.')
    expect(examplesOpen()).toBe(false)
    const list = await examples(user)
    expect(examplesOpen()).toBe(true)
    expect(examplesButton().getAttribute('aria-controls')).toBe(list.id)
    expect(
      within(list)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(changeExamples('invoice'))
    expect(await violations()).toEqual([])

    await user.keyboard('{Escape}')
    expect(examplesOpen()).toBe(false)
    expect(document.activeElement).toBe(examplesButton())

    await user.keyboard('{Enter}')
    expect(examplesOpen()).toBe(true)
    await user.tab()
    expect(document.activeElement).toBe(within(screen.getByRole('group', { name: 'Example changes' })).getAllByRole('button')[0])
    await user.keyboard('{Escape}')
    expect(examplesOpen()).toBe(false)
    expect(document.activeElement).toBe(examplesButton())

    await user.keyboard('{Enter}')
    fireEvent.pointerDown(screen.getByRole('heading', { name: 'Formancy Report Studio' }))
    expect(examplesOpen()).toBe(false)
    expect(document.activeElement).toBe(examplesButton())

    await user.keyboard('{Enter}')
    await user.tab({ shift: true })
    expect(examplesOpen()).toBe(false)
  })

  // Safari, and Firefox on macOS, focus no button a person presses, and a
  // press on one clears the focus where it stood: the keyboard leaves the
  // toggle for nothing between the press and the click. A list that closed
  // as the keyboard left would be gone before the click landed, and the
  // example pressed would write nothing. Made here as such a browser makes
  // it: the press, the toggle's focus cleared, then the click.
  test('writes an example pressed where the press clears the keyboard from the toggle before the click', async () => {
    const { user } = mount()
    await screen.findByText('Preview: up to date.')
    const [example] = changeExamples('invoice')
    if (example === undefined) throw new Error('the invoice offers no example change')
    act(() => examplesButton().focus())
    await user.keyboard('{Enter}')
    const pressed = within(screen.getByRole('group', { name: 'Example changes' })).getByRole('button', { name: example })
    fireEvent.pointerDown(pressed)
    fireEvent.mouseDown(pressed)
    act(() => examplesButton().blur())
    fireEvent.click(pressed)
    await waitFor(() => expect(document.activeElement).toBe(describing()))
    expect(describing().value).toBe(example)
    expect(examplesOpen()).toBe(false)
  })

  // An example pressed closes the list itself, at once, and does not wait
  // for the keyboard to reach the box a frame later: a list left open till
  // then stands over the builder while the box is drawn, and stays open
  // wherever the box is never reached.
  test('closes the example changes as one is pressed, before the keyboard moves', async () => {
    const { user } = mount()
    await screen.findByText('Preview: up to date.')
    const [example] = changeExamples('invoice')
    if (example === undefined) throw new Error('the invoice offers no example change')
    fireEvent.click(within(await examples(user)).getByRole('button', { name: example }))
    expect(examplesOpen()).toBe(false)
    expect(document.activeElement).toBe(examplesButton())
    await waitFor(() => expect(document.activeElement).toBe(describing()))
    expect(describing().value).toBe(example)
  })

  // A starter decided to have no example changes is offered none: a button
  // that opens an empty list would be a stop for a screen reader that says
  // nothing.
  test('offers no example changes for a starter decided to have none', async () => {
    decided.set('invoice', [])
    mount()
    await screen.findByText('Preview: up to date.')
    expect(screen.queryByRole('button', { name: 'Example changes' })).toBeNull()
    expect(screen.queryByText('Example changes')).toBeNull()
  })

  // The first Tab says where the keyboard can go: past the bar, into the
  // builder, which takes focus so the next Tab starts there.
  test('offers a skip link into the builder first', async () => {
    const { user } = mount()
    await user.tab()
    const skip = screen.getByRole('link', { name: 'Skip to the builder' })
    expect(document.activeElement).toBe(skip)
    const target = document.querySelector(skip.getAttribute('href') ?? '')
    expect(target).toBe(screen.getByRole('main'))
    expect(target?.getAttribute('tabindex')).toBe('-1')
  })
})
