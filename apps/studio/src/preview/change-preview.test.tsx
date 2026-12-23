import type { EditorOutcome, ReportEditor } from '@formancy/report-builder-core'
import { readDocx, STARTER_IMAGES, STARTERS } from '@formancy/report-corpus'
import type { ReactElement } from 'react'
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import { studioImages } from '../images/image-store.js'
import { decodeStarters, encodeStarters } from '../starters/codec.js'
import { studioStarters } from '../starters/starters.js'
import { violations } from '../test-accessible.js'
import { createWorkspace } from '../workspace.js'
import type { Opened, Workspace } from '../workspace.js'
import type { PreviewOutcome, PreviewRequest } from './pipeline.js'
import { PreviewPane } from './preview-pane.js'
import { PREVIEW_DELAY } from './use-preview.js'

/**
 * The Preview of a change a person described in words, held for review
 * (0095): while a row is accepted, the report the accepted rows leave,
 * printed first and said as not applied, and the report as it is one
 * press away; one render at a time, through the pipeline every render
 * takes. In jsdom, through the editor: the change is asked of the Studio's
 * own relay and answered as a visitor pastes an answer, since no builder
 * draws the part yet.
 *
 * The preview is the real pipeline, watched on its way through: what each
 * render was asked to print is what these cases hold. PDF.js is stood in
 * for, as in the Studio's own suite: jsdom has no canvas for it. A case
 * holds it back from opening a PDF, as a slow one does, to see what the
 * Preview says of the paper meanwhile.
 */

const seen = vi.hoisted(() => ({
  /** Every render the pane asked for, in order: its mode, and the title and margins of the report it printed. */
  requests: [] as { readonly mode: string; readonly title: string; readonly margins: object }[],
}))

vi.mock('./pipeline.js', async (importOriginal) => {
  const pipeline = await importOriginal<typeof import('./pipeline.js')>()
  return {
    ...pipeline,
    preview: (request: PreviewRequest, signal: AbortSignal, options?: { readonly maxPages?: number }): Promise<PreviewOutcome> => {
      seen.requests.push({ mode: request.mode, title: request.report.title, margins: request.report.page.margins })
      return pipeline.preview(request, signal, options)
    },
  }
})

/** How many PDFs the viewer asked PDF.js to open, and the wait a case holds each new one back by, if any. */
const pdfjs = vi.hoisted(() => ({ loads: 0, held: null as Promise<void> | null }))

vi.mock('./pdf-document.js', () => ({
  loadPdf: () => {
    pdfjs.loads += 1
    return {
      promise: (pdfjs.held ?? Promise.resolve()).then(() => ({
        pageCount: 1,
        pageSize: () => Promise.resolve({ width: 595.28, height: 841.89 }),
        drawPage: () => ({ done: Promise.resolve(), cancel: () => undefined }),
      })),
      destroy: () => undefined,
    }
  },
}))

const { starters, images } = decodeStarters(encodeStarters(STARTERS, STARTER_IMAGES))
let workspace: Workspace | undefined
/** Each object URL the viewer made, and the bytes behind it: what a download gives. */
const blobs = new Map<string, Blob>()

beforeAll(() => {
  // jsdom has no object URLs; the download links need them.
  URL.createObjectURL = (blob: Blob) => {
    const url = `blob:change-preview-test-${String(blobs.size + 1)}`
    blobs.set(url, blob)
    return url
  }
  URL.revokeObjectURL = () => undefined
})

afterEach(() => {
  cleanup()
  workspace?.dispose()
  seen.requests.length = 0
  pdfjs.held = null
})

/** A starter's Preview, beside where a builder would stand, over the Studio's own editor and relay, once it printed as `printed` says. */
async function previewOf(id: string, printed = 'Preview: up to date.') {
  const listed = studioStarters(starters)
  const kept = studioImages(images)
  workspace = createWorkspace(listed, { images: kept.store })
  const opened = workspace.open(id)
  /** The Preview drawn again, as the Studio draws it when it moves across the window's width or is shown again. */
  const drawn = (): ReactElement => <PreviewPane id="preview" place="beside" opened={opened} images={kept.resolve} select={() => undefined} />
  render(drawn())
  await waitFor(() => expect(status()).toBe(printed))
  return { opened, drawn, user: userEvent.setup(), own: opened.session.document().title }
}

const status = (): string => screen.getByRole('status').textContent
/** The title of the Word file Download Word gives, read back by the corpus's reader, not the writer. */
async function wordTitle(): Promise<string | undefined> {
  const blob = blobs.get(screen.getByRole('link', { name: 'Download Word' }).getAttribute('href') ?? '') as Blob
  return readDocx(new Uint8Array(await blob.arrayBuffer())).title
}
const shown = (): HTMLElement | null => screen.queryByRole('group', { name: 'Report shown' })
const radio = (name: 'With the accepted changes' | 'As it is'): HTMLInputElement => within(shown() as HTMLElement).getByRole('radio', { name })
/** Every text the status takes while `during` runs and once it settles, as a screen reader's live region would hear it. */
async function statusesWhile(during: () => Promise<void>): Promise<string[]> {
  const element = screen.getByRole('status')
  const heard = [element.textContent]
  const observer = new MutationObserver(() => heard.push(element.textContent))
  observer.observe(element, { childList: true, characterData: true, subtree: true })
  try {
    await during()
  } finally {
    observer.disconnect()
  }
  return heard
}

/**
 * Whether the render `action` asks for is asked at once: recorded with no
 * wait of `PREVIEW_DELAY` set on its way, the wait an edit makes for the
 * next one.
 */
async function askedAtOnce(action: () => void): Promise<boolean> {
  const before = seen.requests.length
  const waits = vi.spyOn(globalThis, 'setTimeout')
  try {
    action()
    await waitFor(() => expect(seen.requests.length).toBe(before + 1))
    return !waits.mock.calls.some(([, delay]) => delay === PREVIEW_DELAY)
  } finally {
    waits.mockRestore()
  }
}

/** A step as a model writes it. */
const step = (command: string, ...args: unknown[]) => ({ command, args })
/** An action dispatched as a builder dispatches one, inside `act`: the pane follows the editor as it follows anything it holds. */
const dispatch = (editor: ReportEditor, action: Parameters<ReportEditor['dispatch']>[0]): EditorOutcome => {
  let outcome: EditorOutcome | undefined
  act(() => {
    outcome = editor.dispatch(action)
  })
  return outcome as EditorOutcome
}

/** A change described and asked of the relay, its turn answered with `steps` as a visitor pastes an answer: the editor holding it for review. */
async function reviewed({ editor }: Opened, steps: readonly unknown[]): Promise<void> {
  dispatch(editor, { type: 'editChangeDescription', text: 'Number the quotation and give it room at the top.' })
  let run: Promise<EditorOutcome> = Promise.resolve({ ok: true })
  act(() => {
    run = editor.askChange()
  })
  await waitFor(() => expect(editor.state().change?.relay).not.toBeNull())
  dispatch(editor, { type: 'editRelayAnswer', text: JSON.stringify({ steps }) })
  dispatch(editor, { type: 'answerRelay' })
  await act(async () => expect(await run).toEqual({ ok: true }))
}

describe('the Preview of a change held for review', () => {
  // The review is for seeing the report the accepted rows leave before it
  // is applied (0095's decision 5): printed first, said as not applied,
  // with the report as it is one press of the keyboard away, the switch
  // named for axe and a screen reader. Nothing is offered while no row is
  // accepted, when both would print the same. Until the other report is
  // on the paper, the status names the one that is: said by the choice, it
  // would call the change's PDF the report as it is.
  test('prints the report the accepted rows leave first, said as not applied, and the report as it is one press away', async () => {
    const { opened, user, own } = await previewOf('quotation')
    await reviewed(opened, [step('setTitle', `${own} 2026-117`)])
    expect(shown()).toBeNull()
    dispatch(opened.editor, { type: 'acceptChange', key: 's1', accepted: true })
    expect(radio('With the accepted changes').checked).toBe(true)
    await waitFor(() => expect(status()).toBe('Preview with the accepted changes, not applied: up to date.'))
    expect(seen.requests.at(-1)).toMatchObject({ mode: 'preview', title: `${own} 2026-117` })
    expect(opened.session.document().title).toBe(own)

    act(() => radio('With the accepted changes').focus())
    await user.keyboard('{ArrowLeft}')
    expect(radio('As it is').checked).toBe(true)
    expect(status()).toBe('Preview with the accepted changes, not applied: rendering the latest edit…')
    await waitFor(() => expect(status()).toBe('Preview: up to date.'))
    expect(seen.requests.at(-1)).toMatchObject({ title: own })
    await user.keyboard('{ArrowRight}')
    await waitFor(() => expect(status()).toBe('Preview with the accepted changes, not applied: up to date.'))
    expect(seen.requests.at(-1)).toMatchObject({ title: `${own} 2026-117` })
    expect(await violations()).toEqual([])
  })

  // A toggle changes the report shown, which renders again once the
  // toggles stop, as an edit does: one render for two rows accepted
  // together, not one each. With every row taken back the switch goes and
  // the report as it stands prints; a review held again shows its
  // accepted rows first, whatever was shown last.
  test('renders a toggle once the toggles stop, and the report as it stands once none is accepted', async () => {
    const { opened, user, own } = await previewOf('quotation')
    const { page } = opened.session.document()
    const top = page.margins.top
    await reviewed(opened, [step('setTitle', `${own} 2026-117`), step('setPage', { ...page, margins: { ...page.margins, top: top + 10 } })])
    const before = seen.requests.length
    dispatch(opened.editor, { type: 'acceptChange', key: 's1', accepted: true })
    dispatch(opened.editor, { type: 'acceptChange', key: 's2', accepted: true })
    await waitFor(() => expect(status()).toBe('Preview with the accepted changes, not applied: up to date.'))
    expect(seen.requests.slice(before)).toEqual([{ mode: 'preview', title: `${own} 2026-117`, margins: { ...page.margins, top: top + 10 } }])

    await user.click(radio('As it is'))
    await waitFor(() => expect(status()).toBe('Preview: up to date.'))
    dispatch(opened.editor, { type: 'acceptChange', key: 's1', accepted: false })
    dispatch(opened.editor, { type: 'acceptChange', key: 's2', accepted: false })
    expect(shown()).toBeNull()
    dispatch(opened.editor, { type: 'acceptChange', key: 's2', accepted: true })
    expect(radio('With the accepted changes').checked).toBe(true)
    await waitFor(() => expect(seen.requests.at(-1)).toMatchObject({ title: own, margins: { top: top + 10 } }))
  })

  // A final render prints the report shown, and the Word file beside it
  // is the one the same render wrote of it, the report as it is once that
  // is shown: the pipeline is the one every render takes, asked of the
  // report shown. A Word file written of the session's document beside a
  // PDF of the change would download a report the paper does not show.
  test('renders final what is shown, its Word file beside it, through the one pipeline', async () => {
    const { opened, user, own } = await previewOf('quotation')
    await reviewed(opened, [step('setTitle', `${own} 2026-117`)])
    dispatch(opened.editor, { type: 'acceptChange', key: 's1', accepted: true })
    await waitFor(() => expect(status()).toBe('Preview with the accepted changes, not applied: up to date.'))
    await user.click(screen.getByRole('checkbox', { name: 'Final' }))
    await waitFor(() => expect(status()).toBe('Final render with the accepted changes, not applied: up to date.'))
    expect(seen.requests.at(-1)).toEqual({ mode: 'final', title: `${own} 2026-117`, margins: opened.session.document().page.margins })
    await waitFor(async () => expect(await wordTitle()).toBe(`${own} 2026-117`))

    await user.click(radio('As it is'))
    await waitFor(() => expect(status()).toBe('Final render: up to date.'))
    await waitFor(async () => expect(await wordTitle()).toBe(own))
  })

  // What a render of the change found is named for that render, as a
  // final render's is (0044): a warning listed as what the preview lacks
  // would send the person to the report as it is. And an e-invoice's
  // change is written into Word as its copy, by the one pipeline that
  // decides so for any render (0077), of the report shown.
  test('names what a render of the change lacks by the change, and writes an e-invoice’s change as its copy', async () => {
    const facturX = starters.find((starter) => starter.report.eInvoice?.kind === 'facturX')
    if (facturX === undefined) throw new Error('the corpus has no Factur-X starter')
    const { opened, user, own } = await previewOf(facturX.id, 'Preview: up to date, with 1 warning.')
    await reviewed(opened, [step('setTitle', `${own} 2026-117`)])
    dispatch(opened.editor, { type: 'acceptChange', key: 's1', accepted: true })
    await waitFor(() => expect(status()).toBe('Preview with the accepted changes, not applied: up to date, with 1 warning.'))
    expect(screen.getByRole('list', { name: 'What the preview with the accepted changes lacks' })).toBeTruthy()
    expect(screen.queryByRole('list', { name: 'What the preview lacks' })).toBeNull()
    await user.click(screen.getByRole('checkbox', { name: 'Final' }))
    await waitFor(() => expect(status()).toBe('Final render with the accepted changes, not applied: up to date.'))
    await waitFor(async () => expect(await wordTitle()).toBe(`${own} 2026-117`))
    expect(screen.getByRole('link', { name: 'Download XML' })).toBeTruthy()
  })

  // A review held while the person edits the report is of the report the
  // model answered, and what it prints lacks the edit: the Preview says
  // so, and no longer once the edit is undone. The report shown is the
  // same, so the edit prints nothing new while it is shown; the report as
  // it is, which holds the edit, is said as itself.
  test('says the report shown lacks an edit made since the model answered, until it is undone', async () => {
    const { opened, user, own } = await previewOf('quotation')
    const { left } = opened.session.document().page.margins
    await reviewed(opened, [step('setTitle', `${own} 2026-117`)])
    dispatch(opened.editor, { type: 'acceptChange', key: 's1', accepted: true })
    await waitFor(() => expect(status()).toBe('Preview with the accepted changes, not applied: up to date.'))
    const before = seen.requests.length
    act(() => {
      const widened = opened.session.apply(
        (report) => ({ ok: true, report: { ...report, page: { ...report.page, margins: { ...report.page.margins, left: left + 1 } } } }),
        { label: 'Widen the left margin' },
      )
      expect(widened.ok).toBe(true)
    })
    const lacking = 'Preview with the accepted changes, not applied: up to date. It lacks what was edited since the model answered.'
    await waitFor(() => expect(status()).toBe(lacking))
    expect(seen.requests.length).toBe(before)
    await user.click(radio('As it is'))
    await waitFor(() => expect(status()).toBe('Preview: up to date.'))
    expect(seen.requests.at(-1)).toMatchObject({ title: own, margins: { left: left + 1 } })
    await user.click(radio('With the accepted changes'))
    await waitFor(() => expect(status()).toBe(lacking))
    const shownAgain = seen.requests.length
    dispatch(opened.editor, { type: 'undo' })
    await waitFor(() => expect(status()).toBe('Preview with the accepted changes, not applied: up to date.'))
    expect(seen.requests.length).toBe(shownAgain)
  })

  // The choice is the Preview's own, as Final is: a Preview drawn again
  // while a change is held, as one moved across the window's width is,
  // shows the change first, whatever the one before showed. One that
  // opened on the report as it is would hide the view the review is for.
  test('shows the change first in a Preview drawn again while it is held', async () => {
    const { opened, drawn, user, own } = await previewOf('quotation')
    await reviewed(opened, [step('setTitle', `${own} 2026-117`)])
    dispatch(opened.editor, { type: 'acceptChange', key: 's1', accepted: true })
    await user.click(radio('As it is'))
    await waitFor(() => expect(status()).toBe('Preview: up to date.'))
    cleanup()
    render(drawn())
    expect(radio('With the accepted changes').checked).toBe(true)
    await waitFor(() => expect(status()).toBe('Preview with the accepted changes, not applied: up to date.'))
    expect(seen.requests.at(-1)).toMatchObject({ title: `${own} 2026-117` })
  })

  // The status and every download name the render on the paper, not the
  // newest one delivered: PDF.js opens a PDF after the renderer wrote it,
  // and until it has, the pages, Download PDF and Download Word are still
  // the earlier render's. Said by the render delivered, the status would
  // call the change's pages the report as it is while a download gave the
  // change -- and so would a final render's pages be called a preview.
  test('names the report on the paper, and downloads it, while PDF.js opens the next', async () => {
    const { opened, user, own } = await previewOf('quotation')
    await reviewed(opened, [step('setTitle', `${own} 2026-117`)])
    dispatch(opened.editor, { type: 'acceptChange', key: 's1', accepted: true })
    await waitFor(() => expect(status()).toBe('Preview with the accepted changes, not applied: up to date.'))
    await waitFor(async () => expect(await wordTitle()).toBe(`${own} 2026-117`))
    let open = (): void => undefined
    pdfjs.held = new Promise((resolve) => {
      open = resolve
    })
    const loads = pdfjs.loads
    await user.click(radio('As it is'))
    // The report as it is delivered, and handed to PDF.js, which has not opened it.
    await waitFor(() => expect(pdfjs.loads).toBe(loads + 1))
    expect(status()).toBe('Preview with the accepted changes, not applied: rendering the latest edit…')
    expect(await wordTitle()).toBe(`${own} 2026-117`)
    act(() => open())
    await waitFor(() => expect(status()).toBe('Preview: up to date.'))
    expect(await wordTitle()).toBe(own)

    pdfjs.held = new Promise((resolve) => {
      open = resolve
    })
    await user.click(screen.getByRole('checkbox', { name: 'Final' }))
    await waitFor(() => expect(pdfjs.loads).toBe(loads + 2))
    expect(status()).toBe('Preview: rendering the latest edit…')
    act(() => open())
    await waitFor(() => expect(status()).toBe('Final render: up to date.'))
  })

  // A render that printed nothing takes its PDF off the paper: the next
  // PDF opens on an empty paper, and what is said of it is never the PDF
  // that stood there before. A narrowed column the renderer will not draw
  // stands between two PDFs here; were the first still said to be on the
  // paper, the status would call the empty paper the report from before
  // the change.
  test('says nothing of a PDF a render that printed none took off the paper', async () => {
    const { opened, user } = await previewOf('quotation')
    await reviewed(opened, [step('updateColumn', 'positions', 'quantity', { width: 8 })])
    dispatch(opened.editor, { type: 'acceptChange', key: 's1', accepted: true })
    await waitFor(() => expect(status()).toBe('Preview with the accepted changes, not applied: not printed, 1 problem.'))
    expect(screen.queryByRole('link', { name: 'Download PDF' })).toBeNull()
    pdfjs.held = new Promise(() => undefined)
    const loads = pdfjs.loads
    await user.click(radio('As it is'))
    await waitFor(() => expect(pdfjs.loads).toBe(loads + 1))
    expect(status()).toBe('Preview: up to date.')
  })

  // A change that goes -- applied, discarded, or every row left out --
  // leaves the paper with nothing to wait for: the report as it stands is
  // asked for at once, not after the wait an edit makes, which kept a
  // render of the change on the paper for no reason. And a render of it
  // is said as not applied only while the review is held: after Apply the
  // paper still holds it until the report as it stands prints, and is
  // never called not applied, which it is no longer.
  test('asks for the report as it stands at once when a change goes, and never says an applied one is not applied', async () => {
    const { opened, own } = await previewOf('quotation')
    const notApplied = 'Preview with the accepted changes, not applied: up to date.'
    await reviewed(opened, [step('setTitle', `${own} 2026-117`)])
    dispatch(opened.editor, { type: 'acceptChange', key: 's1', accepted: true })
    await waitFor(() => expect(status()).toBe(notApplied))
    expect(await askedAtOnce(() => dispatch(opened.editor, { type: 'acceptChange', key: 's1', accepted: false }))).toBe(true)
    await waitFor(() => expect(status()).toBe('Preview: up to date.'))

    dispatch(opened.editor, { type: 'acceptChange', key: 's1', accepted: true })
    await waitFor(() => expect(status()).toBe(notApplied))
    expect(await askedAtOnce(() => dispatch(opened.editor, { type: 'discardChange' }))).toBe(true)
    await waitFor(() => expect(status()).toBe('Preview: up to date.'))

    await reviewed(opened, [step('setTitle', `${own} 2026-117`)])
    dispatch(opened.editor, { type: 'acceptChange', key: 's1', accepted: true })
    await waitFor(() => expect(status()).toBe(notApplied))
    const heard = await statusesWhile(async () => {
      expect(await askedAtOnce(() => expect(dispatch(opened.editor, { type: 'applyChange' })).toEqual({ ok: true }))).toBe(true)
      expect(shown()).toBeNull()
      await waitFor(() => expect(status()).toBe('Preview: up to date.'))
    })
    expect(heard.slice(1).filter((text) => text.includes('not applied'))).toEqual([])
    expect(seen.requests.at(-1)).toMatchObject({ title: `${own} 2026-117` })
    expect(opened.session.document().title).toBe(`${own} 2026-117`)
  })
})
