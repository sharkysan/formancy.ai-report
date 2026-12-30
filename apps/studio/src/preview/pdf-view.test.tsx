import { PX_PER_PT } from '@formancy/report-builder-core'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { BoxSubject, DrawnBox } from '@formancy/report-render-pdf/browser'
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import { PAPER_NAME, PdfView } from './pdf-view.js'
import type { WordFile } from './pipeline.js'

/**
 * The viewer's controls, in jsdom, over a PDF.js stand-in: jsdom has no
 * canvas for PDF.js to draw on, so what is held here is what the viewer
 * asks PDF.js for and what it offers the person. Drawing and the text layer
 * are the browser gate's.
 *
 * The selection's mark is hidden from the accessibility tree -- the
 * builder's outline says what is selected -- so where it stands is read
 * from the DOM, its style, as is the scale a page is drawn at, which a
 * click's point is measured by.
 */

/**
 * What the stand-in was asked to draw, by which document -- each load is
 * one, numbered from 1 -- the documents let go of, and the load it is
 * holding back, if any.
 */
const pdfjs = vi.hoisted(() => ({
  drawn: [] as { readonly page: number; readonly zoom: number; readonly document: number }[],
  /** The draws the viewer cancelled, as `drawn` holds them. */
  cancelled: [] as { readonly page: number; readonly zoom: number; readonly document: number }[],
  loads: 0,
  destroyed: [] as number[],
  held: null as Promise<void> | null,
}))

vi.mock('./pdf-document.js', () => ({
  loadPdf: () => {
    pdfjs.loads += 1
    const document = pdfjs.loads
    return {
      promise: (pdfjs.held ?? Promise.resolve()).then(() => ({
        pageCount: 3,
        pageSize: () => Promise.resolve({ width: 595.28, height: 841.89 }),
        drawPage: (page: number, scale: number) => {
          // A page is drawn at so many CSS pixels a point; the cases below speak of the zoom that is, to a hundredth.
          const zoom = Math.round((scale / PX_PER_PT) * 100) / 100
          // As PDF.js's own getPage does, asked of a document let go of: at once, not by rejecting.
          if (pdfjs.destroyed.includes(document)) throw new TypeError("Cannot read properties of null (reading 'sendWithPromise')")
          pdfjs.drawn.push({ page, zoom, document })
          return { done: Promise.resolve(), cancel: () => void pdfjs.cancelled.push({ page, zoom, document }) }
        },
      })),
      destroy: () => {
        pdfjs.destroyed.push(document)
      },
    }
  },
}))

/** Each object URL the viewer made, and the bytes behind it. */
const blobs = new Map<string, Blob>()

beforeAll(() => {
  URL.createObjectURL = (blob: Blob) => {
    const url = `blob:viewer-test-${String(blobs.size + 1)}`
    blobs.set(url, blob)
    return url
  }
  URL.revokeObjectURL = () => undefined
  Element.prototype.scrollIntoView = () => undefined
})

afterEach(() => {
  cleanup()
  pdfjs.drawn.length = 0
  pdfjs.cancelled.length = 0
  pdfjs.loads = 0
  pdfjs.destroyed.length = 0
  pdfjs.held = null
})

const PDF = new Uint8Array([37, 80, 68, 70])
const NEWER = new Uint8Array([37, 80, 68, 70, 45, 50])

/** The bytes Download PDF gives. */
async function downloaded(): Promise<number[]> {
  const href = screen.getByRole('link', { name: 'Download PDF' }).getAttribute('href') ?? ''
  return [...new Uint8Array(await (blobs.get(href) as Blob).arrayBuffer())]
}

/** A render's Word file, as the pipeline hands one on: a zip by its first bytes, and one of a later render. */
const WORD: WordFile = { kind: 'written', docx: new Uint8Array([80, 75, 3, 4]) }
const NEWER_WORD: WordFile = { kind: 'written', docx: new Uint8Array([80, 75, 3, 4, 20, 0]) }
/** What the writer says of an e-invoice in place of a file, as the pipeline hands its refusal on. */
const SENTENCE = 'the report is an e-invoice, which is the PDF/A-3b that embeds its XML; a Word file is no invoice: print the report as a PDF'
const REFUSED: WordFile = { kind: 'refused', refusal: { code: 'unsupported', message: SENTENCE, subject: 'eInvoice' } }

/** What Download Word gives: its type and its bytes. */
async function downloadedWord(): Promise<{ readonly type: string; readonly bytes: number[] }> {
  const blob = blobs.get(screen.getByRole('link', { name: 'Download Word' }).getAttribute('href') ?? '') as Blob
  return { type: blob.type, bytes: [...new Uint8Array(await blob.arrayBuffer())] }
}

/** An e-invoice's XML as the runtime writes one, with its declaration, and one of a later render. */
const XML = '<?xml version="1.0" encoding="UTF-8"?>\n<rsm:CrossIndustryInvoice>Köln</rsm:CrossIndustryInvoice>\n'
const NEWER_XML = XML.replace('Köln', 'Bonn')

/** What Download XML gives: its type, and its bytes read as UTF-8. */
async function downloadedXml(): Promise<{ readonly type: string; readonly text: string }> {
  const blob = blobs.get(screen.getByRole('link', { name: 'Download XML' }).getAttribute('href') ?? '') as Blob
  return { type: blob.type, text: new TextDecoder().decode(await blob.arrayBuffer()) }
}

describe('the PDF viewer', () => {
  // Each page is a group named by its number, so a screen reader can move
  // page by page; every page is drawn, at the zoom shown.
  test('shows every page, named by its number, each drawn', async () => {
    render(<PdfView pdf={PDF} word={WORD} name="quotation" stale={false} />)
    for (const name of ['Page 1 of 3', 'Page 2 of 3', 'Page 3 of 3']) await screen.findByRole('group', { name })
    await waitFor(() => expect(pdfjs.drawn.map((each) => each.page).sort()).toEqual([1, 2, 3]))
  })

  // Next page on the last page, and Previous on the first, have nothing to
  // do: they say so and keep focus, so a keyboard pressing Enter on them
  // stays where it is rather than being dropped on the page.
  test('moves page by page, and keeps focus at either end', async () => {
    const user = userEvent.setup()
    render(<PdfView pdf={PDF} word={WORD} name="quotation" stale={false} />)
    const pages = await screen.findByRole('group', { name: 'Pages' })
    await within(pages).findByText('Page 1 of 3')
    const previous = within(pages).getByRole('button', { name: 'Previous page' })
    expect(previous.getAttribute('aria-disabled')).toBe('true')
    const next = within(pages).getByRole('button', { name: 'Next page' })
    await user.click(next)
    await user.click(next)
    expect(within(pages).getByText('Page 3 of 3')).toBeTruthy()
    expect(next.getAttribute('aria-disabled')).toBe('true')
    await user.click(next)
    expect(document.activeElement).toBe(next)
    expect(within(pages).getByText('Page 3 of 3')).toBeTruthy()
  })

  // The zoom is the design view's steps, said through Intl; Fit width is
  // the zoom it opens at, and is pressed while it holds. jsdom lays nothing
  // out, so the room it measures is none and the fit is 100 %.
  test('zooms by the design view’s steps, from fit width', async () => {
    const user = userEvent.setup()
    render(<PdfView pdf={PDF} word={WORD} name="quotation" stale={false} />)
    const zoom = screen.getByRole('group', { name: 'Zoom' })
    expect(within(zoom).getByRole('button', { name: 'Fit width' }).getAttribute('aria-pressed')).toBe('true')
    expect(within(zoom).getByText('100%')).toBeTruthy()
    await user.click(within(zoom).getByRole('button', { name: 'Zoom in' }))
    expect(within(zoom).getByText('125%')).toBeTruthy()
    expect(within(zoom).getByRole('button', { name: 'Fit width' }).getAttribute('aria-pressed')).toBe('false')
    await waitFor(() => expect(pdfjs.drawn.some((each) => each.zoom === 1.25)).toBe(true))
    await user.click(within(zoom).getByRole('button', { name: 'Fit width' }))
    expect(within(zoom).getByText('100%')).toBeTruthy()
  })

  // The download is the very PDF shown, under the starter's name.
  test('offers the PDF to download', async () => {
    render(<PdfView pdf={PDF} word={WORD} name="quotation" stale={false} />)
    const link = await screen.findByRole('link', { name: 'Download PDF' })
    expect(link.getAttribute('download')).toBe('quotation.pdf')
    expect(await downloaded()).toEqual([...PDF])
  })

  // A final render of an e-invoice wrote its XML (0065): Download XML,
  // after Download PDF and the next stop of the keyboard, gives it under
  // the starter's name, as UTF-8, the encoding its declaration names and
  // the one a Factur-X PDF embeds it in. A render that wrote none -- a
  // preview, a report that is no e-invoice -- offers none, rather than a
  // file of nothing or of another render.
  test('offers the XML an e-invoice’s render wrote beside its PDF, and none where it wrote none', async () => {
    const user = userEvent.setup()
    const { rerender } = render(<PdfView pdf={PDF} xml={XML} word={REFUSED} name="e-invoice" stale={false} />)
    const xml = await screen.findByRole('link', { name: 'Download XML' })
    expect(xml.getAttribute('download')).toBe('e-invoice.xml')
    expect(await downloadedXml()).toEqual({ type: 'application/xml', text: XML })
    screen.getByRole('link', { name: 'Download PDF' }).focus()
    await user.tab()
    expect(document.activeElement).toBe(xml)
    rerender(<PdfView pdf={NEWER} word={REFUSED} name="e-invoice" stale={false} />)
    await waitFor(() => expect(screen.queryByRole('link', { name: 'Download XML' })).toBeNull())
    expect(await downloaded()).toEqual([...NEWER])
  })

  // The XML goes with the PDF it was written beside, as the download does
  // with the pages (below): until PDF.js has drawn a newer render's PDF,
  // Download XML gives the XML of the render on the paper, whose total is
  // the one the person reads there, and the newer one only once it is.
  test('offers the XML of the render it shows, until PDF.js has drawn the newer one', async () => {
    const { rerender } = render(<PdfView pdf={PDF} xml={XML} word={REFUSED} name="e-invoice" stale={false} />)
    await waitFor(() => expect(screen.getByRole('region', { name: PAPER_NAME }).getAttribute('aria-busy')).toBe('false'))
    let release = (): void => undefined
    pdfjs.held = new Promise((resolve) => {
      release = resolve
    })
    rerender(<PdfView pdf={NEWER} xml={NEWER_XML} word={REFUSED} name="e-invoice" stale={false} />)
    expect((await downloadedXml()).text).toBe(XML)
    await act(async () => release())
    await waitFor(() => expect(screen.getByRole('region', { name: PAPER_NAME }).getAttribute('aria-busy')).toBe('false'))
    expect((await downloadedXml()).text).toBe(NEWER_XML)
    expect(await downloaded()).toEqual([...NEWER])
  })

  // The render wrote a Word file of the document its PDF was drawn from
  // (0068): Download Word, after Download PDF and the keyboard's next
  // stop, gives those bytes under the starter's name, as the type Word
  // registered for a .docx, which is what a browser saves it by. A link
  // under another name or type would save a file Word does not open by
  // its name; one before Download PDF would move the download every
  // check and every person finds first.
  test('offers the Word file the render wrote, after Download PDF, under the starter’s name', async () => {
    const user = userEvent.setup()
    render(<PdfView pdf={PDF} word={WORD} name="quotation" stale={false} />)
    const word = await screen.findByRole('link', { name: 'Download Word' })
    expect(word.getAttribute('download')).toBe('quotation.docx')
    expect(await downloadedWord()).toEqual({ type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', bytes: [80, 75, 3, 4] })
    screen.getByRole('link', { name: 'Download PDF' }).focus()
    await user.tab()
    expect(document.activeElement).toBe(word)
    expect(screen.queryByRole('note')).toBeNull()
  })

  // The Word file goes with the PDF it was written beside, as the XML
  // does: until PDF.js has drawn a newer render's PDF, Download Word gives
  // the file of the render on the paper, whose words the person reads
  // there, and the newer one only once it is. Given the newest at once, it
  // would hold an edit the pages do not show yet.
  test('offers the Word file of the render it shows, until PDF.js has drawn the newer one', async () => {
    const { rerender } = render(<PdfView pdf={PDF} word={WORD} name="quotation" stale={false} />)
    await waitFor(() => expect(screen.getByRole('region', { name: PAPER_NAME }).getAttribute('aria-busy')).toBe('false'))
    let release = (): void => undefined
    pdfjs.held = new Promise((resolve) => {
      release = resolve
    })
    rerender(<PdfView pdf={NEWER} word={NEWER_WORD} name="quotation" stale={false} />)
    expect((await downloadedWord()).bytes).toEqual([80, 75, 3, 4])
    await act(async () => release())
    await waitFor(() => expect(screen.getByRole('region', { name: PAPER_NAME }).getAttribute('aria-busy')).toBe('false'))
    expect((await downloadedWord()).bytes).toEqual([80, 75, 3, 4, 20, 0])
    expect(await downloaded()).toEqual([...NEWER])
  })

  // Where the writer refused the report -- what belongs to its PDF (0068)
  // -- there is no file, and a link to none, or to an earlier render's,
  // would hand a person a report with something left out. A note in the
  // link's place says why, in the writer's own sentence, and is named by
  // it; Download XML stays the keyboard's next stop after Download PDF.
  // A render the writer wrote in its place offers the file again, and no
  // note.
  test('says why there is no Word file where the writer refused, in a note and with no link', async () => {
    const user = userEvent.setup()
    const { rerender } = render(<PdfView pdf={PDF} xml={XML} word={REFUSED} name="e-invoice" stale={false} />)
    const note = await screen.findByRole('note', { name: `No Word file: ${SENTENCE}` })
    expect(note.textContent).toBe(`No Word file: ${SENTENCE}`)
    expect(screen.queryByRole('link', { name: 'Download Word' })).toBeNull()
    screen.getByRole('link', { name: 'Download PDF' }).focus()
    await user.tab()
    expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Download XML' }))
    rerender(<PdfView pdf={NEWER} word={WORD} name="e-invoice" stale={false} />)
    await screen.findByRole('link', { name: 'Download Word' })
    expect(screen.queryByRole('note')).toBeNull()
  })

  // A fault of the writer's is the Word file's alone (pipeline.ts): the
  // PDF is shown and offered as it printed, and the note says the writer
  // failed, and how, rather than a refusal it did not make -- a person
  // told the report cannot be a Word file would not look for the defect.
  test('says the writer failed where it did, beside the PDF that printed', async () => {
    render(<PdfView pdf={PDF} word={{ kind: 'failed', message: 'out of memory' }} name="quotation" stale={false} />)
    await screen.findByRole('note', { name: 'No Word file: the writer failed: out of memory' })
    expect(screen.queryByRole('link', { name: 'Download Word' })).toBeNull()
    expect(await downloaded()).toEqual([...PDF])
  })

  // Whoever changes a word and presses at once has it taken by that press, while the links still hold the print before it: the
  // invoice went out with its old terms (found on the live Studio, 30 December 2026). The PDF, the XML and the Word file alike.
  test('saves the print on its way, not the one before it, whichever file is asked for', async () => {
    const saved: string[] = []
    const keep = (event: Event): void => {
      const link = (event.target as Element).closest('a')
      if (link === null || event.defaultPrevented) return
      event.preventDefault()
      saved.push(link.getAttribute('href') ?? '')
    }
    document.addEventListener('click', keep)
    try {
      for (const [name, bytes] of [
        ['Download PDF', [...NEWER]],
        ['Download XML', [...new TextEncoder().encode(NEWER_XML)]],
        ['Download Word', NEWER_WORD.kind === 'written' ? [...NEWER_WORD.docx] : []],
      ] as const) {
        const { rerender, unmount } = render(<PdfView pdf={PDF} xml={XML} word={WORD} name="invoice" stale={false} />)
        await screen.findByRole('group', { name: 'Page 1 of 3' })
        await screen.findByRole('link', { name })
        rerender(<PdfView pdf={PDF} xml={XML} word={WORD} name="invoice" stale={true} />)
        await userEvent.click(screen.getByRole('link', { name }))
        expect(saved, name).toEqual([])
        rerender(<PdfView pdf={NEWER} xml={NEWER_XML} word={NEWER_WORD} name="invoice" stale={false} />)
        await waitFor(() => expect(saved, name).toHaveLength(1))
        expect([...new Uint8Array(await (blobs.get(saved.pop() ?? '') as Blob).arrayBuffer())], name).toEqual(bytes)
        unmount()
      }
    } finally {
      document.removeEventListener('click', keep)
    }
  })

  // A newer PDF arrives before PDF.js has loaded it. Until then the pages
  // on the paper are the older PDF's: a paper that said it was ready, and a
  // download that gave the newer bytes, would hand the person a PDF the
  // preview does not show -- and the browser gate and the README pictures,
  // which wait for the paper to settle, would read the older PDF as the
  // newer one.
  test('is busy, and offers the PDF it shows, until PDF.js has drawn the newer one', async () => {
    const { rerender } = render(<PdfView pdf={PDF} word={WORD} name="quotation" stale={false} />)
    const paper = screen.getByRole('region', { name: PAPER_NAME })
    await waitFor(() => expect(paper.getAttribute('aria-busy')).toBe('false'))
    expect(await downloaded()).toEqual([...PDF])

    let release = (): void => undefined
    pdfjs.held = new Promise((resolve) => {
      release = resolve
    })
    rerender(<PdfView pdf={NEWER} word={WORD} name="quotation" stale={false} />)
    expect(paper.getAttribute('aria-busy')).toBe('true')
    expect(await downloaded()).toEqual([...PDF])

    await act(async () => release())
    await waitFor(() => expect(paper.getAttribute('aria-busy')).toBe('false'))
    expect(await downloaded()).toEqual([...NEWER])
  })

  // Between a newer PDF's arrival and PDF.js having it, the paper still
  // shows the older one, and redraws it whenever its zoom or its width
  // changes -- a side pane hidden beside the Preview in the builder's
  // middle (0029) changes the width. Let go of as the newer arrived, the
  // older threw at that redraw and took the whole Studio down; it is let
  // go of once the newer is on the paper, and the last one when the paper
  // goes.
  test('keeps the PDF it shows until the newer one is on the paper, redrawing it meanwhile', async () => {
    const user = userEvent.setup()
    const { rerender, unmount } = render(<PdfView pdf={PDF} word={WORD} name="quotation" stale={false} />)
    const paper = screen.getByRole('region', { name: PAPER_NAME })
    await waitFor(() => expect(paper.getAttribute('aria-busy')).toBe('false'))

    let release = (): void => undefined
    pdfjs.held = new Promise((resolve) => {
      release = resolve
    })
    rerender(<PdfView pdf={NEWER} word={WORD} name="quotation" stale={false} />)
    await user.click(within(screen.getByRole('group', { name: 'Zoom' })).getByRole('button', { name: 'Zoom in' }))
    await waitFor(() =>
      expect(
        pdfjs.drawn
          .filter((each) => each.document === 1 && each.zoom === 1.25)
          .map((each) => each.page)
          .sort(),
      ).toEqual([1, 2, 3]),
    )
    expect(pdfjs.destroyed).toEqual([])

    await act(async () => release())
    await waitFor(() => expect(paper.getAttribute('aria-busy')).toBe('false'))
    expect(
      pdfjs.drawn
        .filter((each) => each.document === 2)
        .map((each) => each.page)
        .sort(),
    ).toEqual([1, 2, 3])
    expect(pdfjs.destroyed).toEqual([1])
    unmount()
    expect(pdfjs.destroyed).toEqual([1, 2])
  })

  // A newer PDF arriving while the one before it still loads: the one
  // loading is let go of at once, and never reaches the paper.
  test('lets go of a PDF still loading when a newer one arrives', async () => {
    pdfjs.held = new Promise(() => undefined)
    const { rerender } = render(<PdfView pdf={PDF} word={WORD} name="quotation" stale={false} />)
    await waitFor(() => expect(pdfjs.loads).toBe(1))
    pdfjs.held = null
    rerender(<PdfView pdf={NEWER} word={WORD} name="quotation" stale={false} />)
    await waitFor(() => expect(screen.getByRole('region', { name: PAPER_NAME }).getAttribute('aria-busy')).toBe('false'))
    expect(pdfjs.destroyed).toEqual([1])
    expect(new Set(pdfjs.drawn.map((each) => each.document))).toEqual(new Set([2]))
  })

  // The paper scrolls its pages, so the keyboard must be able to stop on
  // it to scroll them (axe's scrollable-region-focusable, WCAG 2.1.1): a
  // region, named, in the tab order.
  test('is a named region the keyboard stops on', async () => {
    render(<PdfView pdf={PDF} word={WORD} name="quotation" stale={false} />)
    const paper = screen.getByRole('region', { name: PAPER_NAME })
    expect(paper.tabIndex).toBe(0)
    await screen.findByRole('group', { name: 'Page 1 of 3' })
  })
})

/**
 * The paper's box, stood in: jsdom lays nothing out, so every element is
 * 0 by 0 and scrolls nothing. Set on the paper alone, found by the name
 * its region has -- the accessibility tree has no word for a box -- and
 * gone after each case. How far the paper is scrolled is read from the
 * DOM too, `scrollTop`, which jsdom keeps as it is set: no role says it.
 */
const BOX = ['clientWidth', 'clientHeight', 'scrollHeight'] as const
function paperBox(box: Readonly<Record<(typeof BOX)[number], number>>): void {
  for (const name of BOX)
    Object.defineProperty(HTMLElement.prototype, name, {
      configurable: true,
      get(this: HTMLElement) {
        return this.getAttribute('aria-label') === PAPER_NAME ? box[name] : 0
      },
    })
}

/**
 * The paper's box where scrollbars take room, as Chrome's do on Windows:
 * `scrollbar` pixels off its width once it holds pages, every one taller
 * than its height, and off its height while a page is wider than that
 * leaves. The pages are found by their role and name; how wide each is,
 * is its style, which no role says, and is read from the DOM.
 */
function paperWithScrollbars({ width, height, scrollHeight, scrollbar }: { width: number; height: number; scrollHeight: number; scrollbar: number }): void {
  const pages = (paper: HTMLElement): HTMLElement[] => within(paper).queryAllByRole('group', { name: /^Page \d+ of \d+$/ })
  const clientWidth = (paper: HTMLElement): number => (pages(paper).length === 0 ? width : width - scrollbar)
  const box: Readonly<Record<(typeof BOX)[number], (paper: HTMLElement) => number>> = {
    clientWidth,
    clientHeight: (paper) => (pages(paper).some((page) => parseFloat(page.style.width) > clientWidth(paper)) ? height - scrollbar : height),
    scrollHeight: () => scrollHeight,
  }
  for (const name of BOX)
    Object.defineProperty(HTMLElement.prototype, name, {
      configurable: true,
      get(this: HTMLElement) {
        return this.getAttribute('aria-label') === PAPER_NAME ? box[name](this) : 0
      },
    })
}

/** 600 pixels of room: fit width puts the stand-in's A4 pages at 75 %, where a slip is 297.6 pixels high. */
const ROOM = 600

describe('the PDF viewer, out of sight', () => {
  afterEach(() => {
    for (const name of BOX) Reflect.deleteProperty(HTMLElement.prototype, name)
    vi.unstubAllGlobals()
  })

  // On a phone the Preview is out of sight behind another pane, and has no
  // width there. Taken for a width, it drew every page at full size where
  // nobody saw it, and the pane came back at that size until it was
  // measured again: a text opened in that moment stayed open in letters
  // three pixels tall (0123), which the browser gate met now and then.
  test('keeps the zoom it had, and draws nothing anew', async () => {
    const measures: (() => void)[] = []
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(measure: () => void) {
          measures.push(measure)
        }
        observe(): void {}
        disconnect(): void {}
      },
    )
    paperBox({ clientWidth: ROOM, clientHeight: 400, scrollHeight: 3000 })
    render(<PdfView pdf={PDF} word={WORD} name="invoice" stale={false} />)
    const paper = screen.getByRole('region', { name: PAPER_NAME })
    await waitFor(() => expect(paper.getAttribute('aria-busy')).toBe('false'))
    const page = within(paper).getByRole('group', { name: /^Page 1 of/ })
    const width = page.style.width
    expect(parseFloat(width)).toBeLessThanOrEqual(ROOM)
    paperBox({ clientWidth: 0, clientHeight: 0, scrollHeight: 0 })
    act(() => measures.forEach((measure) => measure()))
    expect([page.style.width, paper.getAttribute('aria-busy')]).toEqual([width, 'false'])
    paperBox({ clientWidth: ROOM / 2, clientHeight: 400, scrollHeight: 3000 })
    act(() => measures.forEach((measure) => measure()))
    expect(parseFloat(page.style.width)).toBeLessThanOrEqual(ROOM / 2)
  })
})

describe('the PDF viewer, opened on a document with a QR-bill (0090)', () => {
  afterEach(() => {
    for (const name of BOX) Reflect.deleteProperty(HTMLElement.prototype, name)
  })

  const zoomGroup = (): HTMLElement => screen.getByRole('group', { name: 'Zoom' })
  const fitWidth = (): HTMLElement => within(zoomGroup()).getByRole('button', { name: 'Fit width' })
  const settled = async (): Promise<HTMLElement> => {
    const paper = screen.getByRole('region', { name: PAPER_NAME })
    await waitFor(() => expect(paper.getAttribute('aria-busy')).toBe('false'))
    return paper
  }

  // On a wide screen the paper stays where it is as the builder takes the
  // place of the page's parts, over which it opens at its top: so the
  // builder opened on whatever a person had last looked at there, and at
  // every narrower width, where the paper is drawn anew, on the QR-bill.
  test('goes to the bill as the builder takes the place of the parts, and stays where it is put after', async () => {
    paperBox({ clientWidth: ROOM, clientHeight: 400, scrollHeight: 3000 })
    const seen = render(<PdfView pdf={PDF} word={WORD} name="invoice" stale={false} quiet />)
    const paper = await settled()
    expect(paper.scrollTop).toBe(0)
    seen.rerender(<PdfView pdf={PDF} word={WORD} name="invoice" stale={false} bill />)
    await waitFor(() => expect(paper.scrollTop).toBe(3000 - 400))
    paper.scrollTop = 120
    seen.rerender(<PdfView pdf={NEWER} word={WORD} name="invoice" stale={false} bill />)
    await waitFor(() => expect(pdfjs.drawn.some(({ document }) => document === pdfjs.loads)).toBe(true))
    await settled()
    expect(paper.scrollTop).toBe(120)
  })

  // The slip, 105 mm across the foot of the last page, fits the paper's
  // 400 pixels at fit width: the paper opens there, Fit width pressed,
  // scrolled to its end, the slip's foot at the view's. A paper that opened
  // at the top would show a visitor the invoice's head and leave its
  // QR-bill, the reason the Studio opens on it (0082), below the view.
  test('opens scrolled to the bill, at fit width where the slip fits the view', async () => {
    paperBox({ clientWidth: ROOM, clientHeight: 400, scrollHeight: 3000 })
    render(<PdfView pdf={PDF} word={WORD} name="invoice" stale={false} bill />)
    const paper = await settled()
    expect(within(zoomGroup()).getByText('75%')).toBeTruthy()
    expect(fitWidth().getAttribute('aria-pressed')).toBe('true')
    expect(paper.scrollTop).toBe(3000 - 400)
  })

  // 250 pixels of paper hold no 297.6 pixel slip at fit width: the paper
  // opens at the largest zoom that does, 62 %, which Fit width then is not,
  // and scrolled to its end. Fit width and a scroll alone would cut the
  // slip's foot, as they did in a 1280 by 720 window. Every page is drawn
  // at that zoom, and a draw begun at fit width as the PDF was laid out is
  // cancelled: finished, the pages would shrink in front of the person.
  test('opens at the zoom the slip fits at where fit width is too large for the view', async () => {
    paperBox({ clientWidth: ROOM, clientHeight: 250, scrollHeight: 3000 })
    render(<PdfView pdf={PDF} word={WORD} name="invoice" stale={false} bill />)
    const paper = await settled()
    expect(within(zoomGroup()).getByText('62%')).toBeTruthy()
    expect(fitWidth().getAttribute('aria-pressed')).toBe('false')
    expect(pdfjs.drawn.filter((each) => each.zoom === 0.62).map((each) => each.page)).toEqual([1, 2, 3])
    expect(pdfjs.drawn.filter((each) => each.zoom !== 0.62)).toEqual(pdfjs.cancelled)
    expect(paper.scrollTop).toBe(3000 - 250)
  })

  // Fit width is measured on the empty paper. Where scrollbars take room,
  // the pages give it a vertical one, 15 pixels here, so pages fitted to
  // its 600 pixels at 75 % stand wider than the 585 it has left; until
  // the width is fitted again they overflow it sideways, and the
  // horizontal scrollbar that adds takes 15 pixels of the 300 the slip is
  // fitted to. Fitted to that, the invoice opened at 71 %, Fit width not
  // pressed, where at the paper's own width its slip fits at fit width,
  // 73 %. The browser gate cannot see it: Playwright's headless Chromium
  // hides its scrollbars.
  test('fits the width again before the bill where the pages give the paper a scrollbar', async () => {
    paperWithScrollbars({ width: ROOM, height: 300, scrollHeight: 3000, scrollbar: 15 })
    render(<PdfView pdf={PDF} word={WORD} name="invoice" stale={false} bill />)
    const paper = await settled()
    expect(within(zoomGroup()).getByText('73%')).toBeTruthy()
    expect(fitWidth().getAttribute('aria-pressed')).toBe('true')
    expect(paper.scrollTop).toBe(3000 - 300)
  })

  // A document with no QR-bill opens as every PDF did: at fit width, at
  // its top. Opened at the end of its last page, a quotation would hide
  // its head for a slip it does not have.
  test('opens a document without one at its top, at fit width', async () => {
    paperBox({ clientWidth: ROOM, clientHeight: 250, scrollHeight: 3000 })
    render(<PdfView pdf={PDF} word={WORD} name="quotation" stale={false} />)
    const paper = await settled()
    expect(within(zoomGroup()).getByText('75%')).toBeTruthy()
    expect(paper.scrollTop).toBe(0)
  })

  // A paper with no height is drawn out of sight -- a phone's builder
  // showing another pane -- and has no view to fit the slip in: opened at
  // the bill, it would come into sight at half size, scrolled to a slip
  // fitted to nothing.
  test('opens a paper with no height at its top, at fit width', async () => {
    paperBox({ clientWidth: ROOM, clientHeight: 0, scrollHeight: 0 })
    render(<PdfView pdf={PDF} word={WORD} name="invoice" stale={false} bill />)
    const paper = await settled()
    expect(within(zoomGroup()).getByText('75%')).toBeTruthy()
    expect(fitWidth().getAttribute('aria-pressed')).toBe('true')
    expect(paper.scrollTop).toBe(0)
  })

  // The first PDF opens at the bill and nothing after it does: once the
  // person has scrolled, an edit's PDF, Final's, or a zoom they choose
  // leaves the paper where they put it. A viewer that opened every PDF at
  // the bill would pull the page out from under a person reading its head
  // each time they typed.
  test('leaves the paper where the person put it, for every PDF after the first and every zoom', async () => {
    const user = userEvent.setup()
    paperBox({ clientWidth: ROOM, clientHeight: 400, scrollHeight: 3000 })
    const { rerender } = render(<PdfView pdf={PDF} word={WORD} name="invoice" stale={false} bill />)
    const paper = await settled()
    expect(paper.scrollTop).toBe(2600)
    paper.scrollTop = 120
    rerender(<PdfView pdf={NEWER} word={NEWER_WORD} name="invoice" stale={false} bill />)
    await waitFor(() => expect(pdfjs.loads).toBe(2))
    await settled()
    expect(paper.scrollTop).toBe(120)
    await user.click(within(zoomGroup()).getByRole('button', { name: 'Zoom out' }))
    await user.click(fitWidth())
    await settled()
    expect(paper.scrollTop).toBe(120)
    expect(within(zoomGroup()).getByText('75%')).toBeTruthy()
  })

  // A zoom the person chose before the first PDF arrived is theirs: the
  // PDF comes at it, at its top, and is not refitted to the bill or
  // scrolled from under the press. With no page yet, fit width is 100 %,
  // and Zoom in from it 125 %.
  test('keeps a zoom chosen before the first PDF arrived, and opens that PDF at its top', async () => {
    const user = userEvent.setup()
    paperBox({ clientWidth: ROOM, clientHeight: 250, scrollHeight: 3000 })
    let release = (): void => undefined
    pdfjs.held = new Promise((resolve) => {
      release = resolve
    })
    render(<PdfView pdf={PDF} word={WORD} name="invoice" stale={false} bill />)
    await user.click(within(zoomGroup()).getByRole('button', { name: 'Zoom in' }))
    await act(async () => release())
    const paper = await settled()
    expect(within(zoomGroup()).getByText('125%')).toBeTruthy()
    expect(paper.scrollTop).toBe(0)
  })
})

describe('the PDF viewer, clicked and marked where each component landed (0102)', () => {
  const frame: BoxSubject = { component: 'frame' }
  const title: BoxSubject = { component: 'title' }
  const amount: BoxSubject = { component: 'lines', column: 'amount' }
  const slip: BoxSubject = { part: 'paymentPart' }
  /** A section on page 2 with its title inside, a table's column, and the slip on page 3. */
  const BOXES: readonly DrawnBox[] = [
    { subject: frame, page: 2, depth: 0, box: { left: 0, top: 0, width: 300, height: 200 } },
    { subject: title, page: 2, depth: 1, box: { left: 40, top: 100, width: 100, height: 20 } },
    { subject: amount, page: 2, depth: 0, box: { left: 400, top: 300, width: 60, height: 120 } },
    { subject: amount, page: 3, depth: 0, box: { left: 400, top: 40, width: 60, height: 80 } },
    { subject: slip, page: 3, depth: 0, box: { left: 0, top: 544, width: 595.28, height: 297.64 } },
  ]

  /** Page `number` once drawn, the pixels a point is drawn at, and a click at a point on it, in points from its top-left corner. */
  async function pageOf(number: number): Promise<{ readonly page: HTMLElement; readonly scale: number; readonly click: (x: number, y: number) => void }> {
    const page = await screen.findByRole('group', { name: `Page ${String(number)} of 3` })
    const scale = Number(page.style.getPropertyValue('--total-scale-factor'))
    expect(scale).toBeGreaterThan(0)
    return { page, scale, click: (x, y) => fireEvent.click(page, { clientX: x * scale, clientY: y * scale }) }
  }

  /** The marks on `page`, each its box in points, as its style places it. */
  const marksOn = (page: HTMLElement, scale: number): number[][] =>
    [...page.querySelectorAll<HTMLElement>('.paper-mark')].map((mark) =>
      ['left', 'top', 'width', 'height'].map((side) => Math.round((parseFloat(mark.style.getPropertyValue(side)) / scale) * 100) / 100),
    )

  // A click selects what printed there and nothing around it: the title
  // inside its section, the section beside the title, a column's cell, the
  // slip. On paper nothing printed on, or a page the point's box is not on,
  // it selects nothing; a few pixels beside a box still select it, as a
  // rule a point thick is under half a pixel high at fit width on a phone.
  test('tells of the innermost component, column or slip a click lands on, and of nothing where none is', async () => {
    const pick = vi.fn<(subject: BoxSubject) => void>()
    render(<PdfView pdf={PDF} boxes={BOXES} pick={pick} word={WORD} name="quotation" stale={false} />)
    const second = await pageOf(2)
    second.click(60, 110)
    second.click(200, 50)
    second.click(430, 350)
    second.click(500, 500)
    second.click(300 + 3 / second.scale, 50)
    second.click(300 + 5 / second.scale, 50)
    const third = await pageOf(3)
    third.click(100, 600)
    third.click(60, 110)
    expect(pick.mock.calls.map(([subject]) => subject)).toEqual([title, frame, amount, frame, slip])
  })

  // A click that ends a drag over the page's text is the text's: the
  // person is selecting words to copy, and the builder's selection stays.
  test('tells of nothing where the click ends a selection of the page’s text', async () => {
    const pick = vi.fn<(subject: BoxSubject) => void>()
    render(<PdfView pdf={PDF} boxes={BOXES} pick={pick} word={WORD} name="quotation" stale={false} />)
    const second = await pageOf(2)
    const getSelection = vi.spyOn(document, 'getSelection').mockReturnValue({ isCollapsed: false } as globalThis.Selection)
    second.click(60, 110)
    getSelection.mockRestore()
    expect(pick).not.toHaveBeenCalled()
  })

  // What the builder has selected is outlined where it landed, on every
  // page it landed on: a column on both its pages, the slip on the last, a
  // component as itself and not as its column. Nothing selected, or the
  // e-invoice, which prints nowhere, is outlined nowhere.
  test('outlines what the builder has selected where it landed, and nothing else', async () => {
    const { rerender } = render(<PdfView pdf={PDF} boxes={BOXES} selected={{ id: 'lines', column: 'amount' }} word={WORD} name="quotation" stale={false} />)
    const second = await pageOf(2)
    const third = await pageOf(3)
    await waitFor(() => expect(marksOn(second.page, second.scale)).toEqual([[400, 300, 60, 120]]))
    expect(marksOn(third.page, third.scale)).toEqual([[400, 40, 60, 80]])
    rerender(<PdfView pdf={PDF} boxes={BOXES} selected={{ id: 'title' }} word={WORD} name="quotation" stale={false} />)
    expect(marksOn(second.page, second.scale)).toEqual([[40, 100, 100, 20]])
    expect(marksOn(third.page, third.scale)).toEqual([])
    rerender(<PdfView pdf={PDF} boxes={BOXES} selected={{ id: 'lines' }} word={WORD} name="quotation" stale={false} />)
    expect(marksOn(second.page, second.scale)).toEqual([])
    rerender(<PdfView pdf={PDF} boxes={BOXES} selected={{ part: 'paymentPart' }} word={WORD} name="quotation" stale={false} />)
    expect(marksOn(third.page, third.scale)).toEqual([[0, 544, 595.28, 297.64]])
    for (const selected of [null, { part: 'eInvoice' } as const]) {
      rerender(<PdfView pdf={PDF} boxes={BOXES} selected={selected} word={WORD} name="quotation" stale={false} />)
      expect([second, third].flatMap(({ page, scale }) => marksOn(page, scale))).toEqual([])
    }
  })

  // The boxes are the render's that drew the PDF on the paper: a newer PDF
  // still opening has not replaced it, and a mark or a click by the newer
  // one's boxes would stand where the paper shows something else.
  test('marks and picks by the boxes of the PDF on the paper, not of a newer one still opening', async () => {
    const pick = vi.fn<(subject: BoxSubject) => void>()
    const { rerender } = render(<PdfView pdf={PDF} boxes={BOXES} selected={{ id: 'title' }} pick={pick} word={WORD} name="quotation" stale={false} />)
    const second = await pageOf(2)
    await waitFor(() => expect(marksOn(second.page, second.scale)).toEqual([[40, 100, 100, 20]]))
    let release = (): void => undefined
    pdfjs.held = new Promise((resolve) => {
      release = resolve
    })
    const moved: readonly DrawnBox[] = [{ subject: title, page: 2, depth: 0, box: { left: 40, top: 400, width: 100, height: 20 } }]
    rerender(<PdfView pdf={NEWER} boxes={moved} selected={{ id: 'title' }} pick={pick} word={NEWER_WORD} name="quotation" stale={false} />)
    await waitFor(() => expect(pdfjs.loads).toBe(2))
    expect(marksOn(second.page, second.scale)).toEqual([[40, 100, 100, 20]])
    second.click(60, 410)
    expect(pick).not.toHaveBeenCalled()
    await act(async () => release())
    const shown = await pageOf(2)
    await waitFor(() => expect(marksOn(shown.page, shown.scale)).toEqual([[40, 400, 100, 20]]))
    shown.click(60, 410)
    expect(pick.mock.calls).toEqual([[title]])
  })
})
