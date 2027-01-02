/**
 * The PDF the renderer wrote, shown by PDF.js on white paper: each page a
 * canvas with PDF.js's text layer over it, so the text can be selected,
 * copied and found with the browser's search; page navigation, zoom, and the
 * very bytes the pages were drawn from, to download, with the e-invoice's
 * XML the same render wrote, where it wrote one (0065), and its Word file,
 * or a note of why the writer wrote none (0068). The paper says it is
 * busy (`aria-busy`) until the newest PDF is drawn, which the browser gate
 * and the README pictures wait for.
 *
 * The paper is the document's, not the room's: white, drawn by PDF.js from
 * the PDF, and no rule of the Studio's reaches inside it (the stylesheets
 * exclude `.paper *`), so what is shown is what prints. But for one mark:
 * what the builder has selected is outlined over the page, where the
 * renderer says it landed (0102), in the room's violet -- over the
 * drawing, never in it, so that every download is still the PDF's bytes.
 *
 * A click on a page selects what was printed there: the innermost
 * component, table column or slip whose box holds the point, as the
 * renderer's `boxAt` chooses, a few pixels of play around a thin rule
 * inside what the point is on, never around the line beside it. A
 * click that ends a selection of text selects nothing; the keyboard's way
 * to a component is the builder's outline, as ever. A double click opens a
 * text's words where they print (0123, `use-paper-writing.tsx`), as Enter on
 * the paper and the viewer's tool do of the text selected.
 *
 * It opens at fit width, at the top of the first page; a document that
 * carries a QR-bill opens with its slip in view, at the foot of its last
 * page (0090). That is the first PDF alone, and only while the person has
 * chosen no zoom: after it, nothing moves the paper but the person.
 */
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ReactElement } from 'react'
import { editorText, formatZoom, PX_PER_PT, zoomedIn, zoomedOut } from '@formancy/report-builder-core'
import type { Selection } from '@formancy/report-builder-core'
import { boxAt } from '@formancy/report-render-pdf/browser'
import type { BoxSubject, DrawnBox, DrawnFace, DrawnText } from '@formancy/report-render-pdf/browser'
import type { ReportDefinition } from '@formancy/report-spec'
import type { PdfLoading } from './pdf-document.js'
import type { WordFile } from './pipeline.js'
import { pageOf, STUDIO_TEXT, useStudioText } from '../text/text.js'
import type { StudioText } from '../text/text.js'
import { Page } from './paper-page.js'
import type { Loaded } from './paper-page.js'
import { fontKey } from '../questions/font.js'
import { toNew } from '../questions/part-acts.js'
import { LetterPaperLinks, LetterPaperMark, paperScale } from './letter-paper-view.js'
import { SaveLink } from './save-link.js'
import { useArranging } from './use-arranging.js'
import { usePaperWriting } from './use-paper-writing.js'
import type { Arranging } from '../questions/arranging.js'
import type { PaperWriter } from './use-paper-writing.js'
import { billScroll, billZoom, fitZoom, slipHeight } from './view.js'

/** Which pages of `of` have been drawn at `zoom`: the paper is busy until every one has. */
interface Drawn {
  readonly of: Loaded | null
  readonly zoom: number
  readonly pages: ReadonlySet<number>
}

/** The name of the paper in English: the region the pages lie in, which scrolls, so the keyboard can stop on it. */
export const PAPER_NAME = STUDIO_TEXT.en['pdf.paper']

/** No boxes: one array, so that a viewer given none does not open its PDF again at every render. */
const NO_BOXES: readonly DrawnBox[] = []
const NO_TEXTS: readonly DrawnText[] = []
const NO_FACES: ReadonlyMap<string, DrawnFace> = new Map()

/** The CSS pixels of play a click has around a box: a rule a point thick, at fit width on a phone, is under half a pixel high. */
const PICK_SLOP = 4

/** Whether `subject` is what `selected` names: the same component and column, or the same part. */
const isSelected = (subject: BoxSubject, selected: Selection): boolean =>
  'part' in selected
    ? 'part' in subject && subject.part === selected.part
    : 'component' in subject && subject.component === selected.id && subject.column === selected.column

/** The media type Word registered for a .docx, which a browser saves the file as. */
const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

/** How large a page is drawn at the most beside the questions: a letter's size on a desk, and a little more. */
const QUIET_ZOOM = 1.15

/** The paper's width less its padding: the room a page is fitted to. */
const roomOf = (paper: HTMLElement): number => paper.clientWidth - 2 * parseFloat(getComputedStyle(paper).paddingInlineStart || '0')

/** The CSS pixels of the paper's padding below its last page. */
const paddingBelow = (paper: HTMLElement): number => parseFloat(getComputedStyle(paper).paddingBlockEnd || '0')

/** Why a render has no Word file, in the writer's own sentence where it refused the report; nothing where it wrote one. */
function noWordFile(word: WordFile, t: StudioText): string | undefined {
  if (word.kind === 'written') return undefined
  return word.kind === 'refused' ? word.refusal.message : t('word.failed', { reason: word.message })
}

/** A button that keeps focus when it has nothing to do, and says so, as the builder's tools do. */
function Tool({
  label,
  onPress,
  unavailable,
  pressed,
  describedBy,
}: {
  label: string
  onPress: () => void
  unavailable?: boolean
  pressed?: boolean
  describedBy?: string | undefined
}): ReactElement {
  return (
    <button
      type="button"
      className="tool"
      aria-disabled={unavailable === true ? true : undefined}
      aria-pressed={pressed}
      aria-describedby={describedBy}
      onClick={() => (unavailable === true ? undefined : onPress())}
    >
      {label}
    </button>
  )
}

/** A download the viewer offers: the object URL of `content` while there is some, made once and let go of when it changes or the viewer goes. */
function useObjectUrl(content: BlobPart | undefined, type: string): string | undefined {
  const url = useMemo(() => (content === undefined ? undefined : URL.createObjectURL(new Blob([content], { type }))), [content, type])
  useEffect(() => () => (url === undefined ? undefined : URL.revokeObjectURL(url)), [url])
  return url
}

/**
 * `pdf` is drawn, and offered as `name`.pdf; `xml`, an e-invoice's XML
 * written by the same render, is offered beside it as `name`.xml; and
 * `word`, the Word file of the document `pdf` was drawn from, after them
 * as `name`.docx, or, where the writer wrote none, a note that says why.
 * `bill` says the document carries a QR-bill, which the paper opens at.
 * `boxes` are where each component landed on `pdf`, from the render
 * that drew it: `selected`, the builder's selection, is outlined where it
 * landed, and `pick` is told of what a click on a page selects; `texts` and
 * `faces` are where its paragraphs stand and what they print in, and
 * `writer` what the builder lends for the selected one's words to be
 * written there (0123).
 * `onLoaded` is told of each PDF, by its bytes, once PDF.js has opened it
 * and it is the one the pages and every download hold, so that what the
 * host says of the paper is said of that PDF and not of a newer one still
 * opening.
 */
export function PdfView({
  pdf,
  xml,
  word,
  name,
  stale,
  stopped = false,
  bill = false,
  boxes = NO_BOXES,
  texts = NO_TEXTS,
  faces = NO_FACES,
  report,
  selected = null,
  pick,
  writer,
  arranging,
  quiet = false,
  onLoaded,
  letterPaper = false,
  letterPdf,
  lettering = false,
  held = null,
}: {
  pdf: Uint8Array
  boxes?: readonly DrawnBox[]
  texts?: readonly DrawnText[]
  faces?: ReadonlyMap<string, DrawnFace>
  /** The report `pdf` is a print of: what is worked on over the page is of that one, until the next is printed. */
  report?: ReportDefinition
  selected?: Selection | null
  pick?: (subject: BoxSubject) => void
  writer?: PaperWriter
  /** What the page is worked on with, for whoever adapts it (0136): places, a bar at the open part, and dragging. */
  arranging?: Arranging | undefined
  /** Fewer tools, for whoever adapts a page and does not study it (0133): no zoom, and the pages' only where there are several. */
  quiet?: boolean
  xml?: string | undefined
  word: WordFile
  name: string
  /** A newer print is on its way, or the report as it stands came to none. */
  stale: boolean
  /** The latter: nothing is on its way, and what is on the paper is the last that could be printed. */
  stopped?: boolean
  bill?: boolean
  onLoaded?: (pdf: Uint8Array) => void
  /** Beside the parts (0155): two PDFs, the one to email and the one for letter paper. */
  letterPaper?: boolean
  /** The letter-paper PDF; the mail PDF while it is the same print, or still on its way. */
  letterPdf?: Uint8Array | undefined
  /** A letter-paper print is on its way. */
  lettering?: boolean
  /** Where the letterhead stands on the mail print, marked when it is already on the paper. */
  held?: { readonly left: number; readonly top: number; readonly width: number; readonly height: number } | null
}): ReactElement {
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [failed, setFailed] = useState<string | null>(null)
  const [zoom, setZoom] = useState<number | 'fit'>('fit')
  const [room, setRoom] = useState(0)
  const [current, setCurrent] = useState(1)
  const [drawn, setDrawn] = useState<Drawn>({ of: null, zoom: 0, pages: new Set() })
  const { t, locale } = useStudioText()
  /** The builder's words, for a tool it has too. */
  const builder = editorText(locale)
  const paper = useRef<HTMLDivElement>(null)
  const note = useId()
  const cannot = useId()
  /** Whether the paper still opens as 0090 has it: until its first PDF is on it, or the person chooses a zoom before. */
  const opening = useRef(true)
  /** Set as the first PDF of a document with a QR-bill arrives: the paper opens at the slip once that PDF is laid out, and never again. */
  const toBill = useRef(false)
  /** Whether the PDF on the paper came beside the page's parts: the builder taking their place opens at the slip, as where the paper is drawn anew. */
  const besideParts = useRef(false)
  const choose = (next: number | 'fit'): void => {
    opening.current = false
    setZoom(next)
  }
  const enlarge = useCallback((to: number): void => {
    opening.current = false
    setZoom(to)
  }, [])
  /**
   * The PDF.js document on the paper, let go of only once a newer one is
   * there in its place, or the paper goes. Until then the paper redraws it
   * whenever its width changes -- a side pane hidden, a pane chosen on a
   * phone -- and a document let go of as soon as a newer PDF arrived threw
   * at that redraw, taking the whole Studio with it.
   */
  const onPaper = useRef<PdfLoading | null>(null)
  const pageDrawn = useCallback((of: Loaded, at: number, page: number): void => {
    setDrawn((now) => ({ of, zoom: at, pages: new Set([...(now.of === of && now.zoom === at ? now.pages : []), page]) }))
  }, [])

  useEffect(() => () => onPaper.current?.destroy(), [])

  // The host's latest word for it, read when a PDF is opened: a load is not
  // begun again because the host drew itself again.
  const told = useRef(onLoaded)
  useEffect(() => {
    told.current = onLoaded
  })

  // PDF.js loads with the first PDF, not with the page.
  useEffect(() => {
    let live = true
    let loading: PdfLoading | undefined
    import('./pdf-document.js')
      .then(({ loadPdf }) => {
        if (!live) return undefined
        loading = loadPdf(pdf)
        return loading.promise
      })
      .then(async (document) => {
        if (document === undefined) return
        const sizes = await Promise.all(Array.from({ length: document.pageCount }, (_, index) => document.pageSize(index + 1)))
        if (!live) return
        const replaced = onPaper.current
        onPaper.current = loading ?? null
        toBill.current = bill && (opening.current || (besideParts.current && !quiet))
        besideParts.current = quiet
        opening.current = false
        setLoaded({ pdf: document, sizes, from: pdf, boxes, texts, faces, report, xml, word })
        setFailed(null)
        setCurrent((page) => Math.min(page, sizes.length))
        told.current?.(pdf)
        // A draw of it still on its way rejects, and is not said to be drawn.
        replaced?.destroy()
      })
      .catch((error: unknown) => {
        if (live) setFailed(error instanceof Error ? error.message : String(error))
      })
    return () => {
      live = false
      // One still loading is let go of; the one on the paper stays there until another replaces it.
      if (loading !== onPaper.current) loading?.destroy()
    }
  }, [pdf, boxes, texts, faces, report, xml, word, bill, quiet])

  // The paper's width, for Fit width: measured once laid out, and again
  // whenever the pane changes size. One out of sight, as a phone's is
  // behind another pane, has no width, and keeps the one it had: taken for
  // a width, it drew every page at full size where nobody saw it, and for a
  // frame after the pane came back a text opened at that size.
  useLayoutEffect(() => {
    const element = paper.current
    if (element === null) return undefined
    const measure = (): void => {
      if (element.clientWidth > 0) setRoom(roomOf(element))
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  // The bytes the pages on the paper were drawn from, not the newest the
  // renderer delivered: between the two, Download PDF gave a PDF the
  // preview did not show yet. The XML is the one that render wrote, for the
  // same reason, as UTF-8, the encoding its declaration names and a
  // Factur-X PDF embeds it in; and the Word file the one written of the
  // document those pages were drawn from, or that render's reason for none.
  const from = loaded?.from
  const url = useObjectUrl(
    useMemo(() => from?.slice().buffer, [from]),
    'application/pdf',
  )
  const paperBytes = letterPdf ?? from
  const paperUrl = useObjectUrl(
    useMemo(() => paperBytes?.slice().buffer, [paperBytes]),
    'application/pdf',
  )
  const xmlUrl = useObjectUrl(loaded?.xml, 'application/xml')
  const docx = loaded?.word.kind === 'written' ? loaded.word.docx : undefined
  const wordUrl = useObjectUrl(
    useMemo(() => docx?.slice().buffer, [docx]),
    DOCX,
  )
  const noWord = loaded === null ? undefined : noWordFile(loaded.word, t)

  const pages = loaded?.sizes.length ?? 0
  const widest = Math.max(0, ...(loaded?.sizes.map((size) => size.width) ?? []))
  const fitted = fitZoom(room, widest)
  // On a wide screen a page as wide as the room shows half of itself, and here nothing makes it smaller.
  const shown = zoom !== 'fit' ? zoom : quiet ? Math.min(fitted, QUIET_ZOOM) : fitted
  // Busy from the moment a newer render is on its way until PDF.js has the
  // newest PDF and has drawn every page of it at the zoom shown: what is on
  // the paper is, until then, an earlier document, or none.
  const settled = loaded !== null && loaded.from === pdf && drawn.of === loaded && drawn.zoom === shown && drawn.pages.size === pages
  const busy = stale || !settled
  // What the links hold is of the PDF on the paper: from an edit until the print it asked for is there, that is the one before.
  const late = stale || loaded?.from !== pdf

  // The first PDF of a document with a QR-bill opens at the slip (0090),
  // decided once that PDF is laid out, its downloads among the tools --
  // which wrap a narrow pane's tools onto a second row and take the
  // paper's height. Where the slip is taller than what the paper shows at
  // fit width, the zoom it fits at is set and the decision made again at
  // it; then the paper is scrolled to the slip. All of it before the
  // browser paints, at once and not smoothly: nothing moves on the screen,
  // and no motion is made. A paper with no height is out of sight, and
  // opens as any other.
  //
  // Fit width was measured on the empty paper. Where scrollbars take room,
  // as Chrome's do on Windows, the pages just laid out give it a vertical
  // one, which narrows it under pages fitted to the width before; those
  // overflow it sideways, and the horizontal scrollbar that adds takes the
  // height the slip is fitted to. The observer fits the width again only
  // after this effect, too late for a decision made once: so the width is
  // measured here first and, where it is narrower, fitted again before the
  // decision. Only narrower, so that a scrollbar that comes and goes with
  // the fit cannot loop.
  useLayoutEffect(() => {
    const element = paper.current
    if (!toBill.current || loaded === null || element === null) return
    if (element.clientHeight > 0) {
      const width = roomOf(element)
      if (width < room) {
        setRoom(width)
        return
      }
      const at = billZoom(shown, element.clientHeight - paddingBelow(element))
      if (at !== shown) {
        setZoom(at)
        return
      }
      element.scrollTop = billScroll(element, paddingBelow(element), slipHeight(shown))
    }
    toBill.current = false
  }, [loaded, shown, room])

  // Which page is "current" follows the scrolling too: the page most in view,
  // so Next page after scrolling goes on from what the person is reading.
  useEffect(() => {
    const element = paper.current
    if (element === null || loaded === null || typeof IntersectionObserver === 'undefined') return undefined
    const seen = new Map<number, number>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) seen.set(Number((entry.target as HTMLElement).dataset['page']), entry.intersectionRatio)
        const [page, ratio] = [...seen].reduce((best, each) => (each[1] > best[1] ? each : best), [1, 0])
        if (ratio > 0) setCurrent(page)
      },
      { threshold: [0, 0.25, 0.5, 0.75, 1] },
    )
    for (const page of element.querySelectorAll('[data-page]')) observer.observe(page)
    return () => observer.disconnect()
  }, [loaded, shown])

  // The boxes of the PDF on the paper, not of a newer one PDF.js is still opening.
  const marked = loaded === null || selected === null ? [] : loaded.boxes.filter(({ subject }) => isSelected(subject, selected))
  // Beside the questions, what is chosen in the list is brought into sight on the paper, where it stands past its edge:
  // the paper's own scroll alone, so that on a phone, where the page is under the list, the window stays where it is.
  const chosen = marked[0]
  const chosenAt = chosen === undefined ? undefined : `${String(chosen.page)} ${String(chosen.box.top)}`
  useEffect(() => {
    const element = paper.current
    // Not while a newer print is on its way: what was moved is still seen where it was, and the paper went back there.
    if (!quiet || busy || chosenAt === undefined || element === null) return
    const seen = element.getBoundingClientRect()
    const boxes = [...element.querySelectorAll('.paper-mark')].map((mark) => mark.getBoundingClientRect())
    const [first] = boxes
    // What runs over pages is in sight where any of it is: a press on its second page went back to the first.
    if (first === undefined || boxes.some((box) => box.top < seen.bottom - 48 && box.bottom > seen.top + 24)) return
    element.scrollTop += first.top - seen.top - seen.height / 3
  }, [quiet, busy, chosenAt])
  const writing = usePaperWriting({ on: loaded, scale: shown * PX_PER_PT, busy, writer, paper, enlarge, sheet: arranging?.sheet })
  const onPage = useArranging({
    loaded,
    scale: shown * PX_PER_PT,
    busy,
    arranging,
    current,
    paper,
    writing: writing.open !== null,
    written: (id) => {
      // It is in the list at once, and on the page a second later: what is typed meanwhile is typed there, and stays there.
      const field = (): HTMLElement | null => document.querySelector('.part[data-open="true"] [role="textbox"]')
      let first: string | null = null
      toNew(() => (first = field()?.textContent ?? null))
      writing.begin(id, () => first === null || field()?.textContent === first)
    },
  })
  // Of the page as it is seen: while a white is drawn, what stands under it is further down than it was printed.
  const at = (page: number, x: number, y: number): BoxSubject | undefined => {
    const seen = onPage.loaded ?? loaded
    return seen === null ? undefined : boxAt(seen.boxes, page, x, onPage.printedAt(page, y), PICK_SLOP / (shown * PX_PER_PT))?.subject
  }
  const point = (page: number, x: number, y: number, mouse: boolean): void => {
    if (onPage.dragged()) return
    const subject = at(page, x, y)
    const grip = subject === undefined && mouse ? onPage.gripped() : undefined
    if (grip !== undefined) {
      pick?.(grip)
      return
    }
    if (subject === undefined) {
      // Pressed on white, whoever adapts a page wants something there.
      if (mouse) onPage.near(page, y)
      return
    }
    pick?.(subject)
    // Whoever adapts a page writes where they pressed (0136): on a phone a touch selects, and the words are typed in the list.
    if (arranging !== undefined && mouse && 'component' in subject && subject.column === undefined) writing.offer(subject.component, page, { x, y })
  }
  // The first click of the two selected it, unless it ended a selection of the page's text, as the second always does.
  const write = (page: number, x: number, y: number): void => {
    const subject = at(page, x, y)
    if (subject === undefined || !('component' in subject) || subject.column !== undefined) return
    pick?.(subject)
    writing.ask(subject.component, page, { x, y })
  }
  const whyNot = writing.refused ?? writing.why

  function go(page: number): void {
    setCurrent(page)
    paper.current?.querySelector(`[data-page="${String(page)}"]`)?.scrollIntoView({ block: 'start' })
  }

  return (
    <div className="viewer" data-stale={stale} data-arranging={arranging === undefined ? undefined : 'true'}>
      <div className="viewer-tools">
        {quiet && pages <= 1 ? null : (
          <div role="group" aria-label={t('pdf.pages')} className="tool-group">
            <Tool label={t('pdf.previous')} unavailable={current <= 1} onPress={() => go(current - 1)} />
            <span className="tool-value">{pages === 0 ? '' : pageOf(locale, current, pages)}</span>
            <Tool label={t('pdf.next')} unavailable={current >= pages} onPress={() => go(current + 1)} />
          </div>
        )}
        {quiet ? null : (
          <div role="group" aria-label={t('pdf.zoom')} className="tool-group">
            <Tool label={builder('action.zoomOut')} unavailable={zoomedOut(shown) === shown} onPress={() => choose(zoomedOut(shown))} />
            <span className="tool-value">{formatZoom(shown, locale)}</span>
            <Tool label={builder('action.zoomIn')} unavailable={zoomedIn(shown) === shown} onPress={() => choose(zoomedIn(shown))} />
            <Tool label={t('pdf.fit')} pressed={zoom === 'fit'} onPress={() => choose('fit')} />
          </div>
        )}
        {/* Beside the parts a click on the words opens them (0136). */}
        {writer === undefined || arranging !== undefined || (quiet && writing.why !== undefined && writing.refused === null) ? null : (
          <div className="tool-group">
            <Tool
              label={t('write.tool')}
              unavailable={writing.why !== undefined}
              describedBy={whyNot === undefined ? undefined : cannot}
              onPress={() => (writer.component === null ? undefined : writing.ask(writer.component, current))}
            />
            <span id={cannot} hidden>
              {whyNot === undefined ? '' : t(`write.${whyNot}`)}
            </span>
            {/* Said where words were asked for that are not written here. */}
            {writing.refused === null ? null : (
              <p role="alert" className="write-refused">
                {t(`write.${writing.refused}`)}
              </p>
            )}
          </div>
        )}
        {url === undefined ? null : letterPaper ? (
          <LetterPaperLinks mail={url} paper={paperUrl} name={name} printing={late} lettering={lettering} stopped={stopped} />
        ) : (
          <SaveLink className="tool download" href={url} file={`${name}.pdf`} printing={late} stopped={stopped}>
            {t('download.pdf')}
          </SaveLink>
        )}
        {url === undefined || xmlUrl === undefined ? null : (
          <SaveLink className="tool" href={xmlUrl} file={`${name}.xml`} printing={late} stopped={stopped}>
            {t('download.xml')}
          </SaveLink>
        )}
        {url === undefined || wordUrl === undefined ? null : (
          <SaveLink className="tool" href={wordUrl} file={`${name}.docx`} printing={late} stopped={stopped}>
            {t('download.word')}
          </SaveLink>
        )}
        {/* Named by its own words: a note takes no name from what it holds,
            and a test, the gate and a screen reader's list find it by one. */}
        {noWord === undefined ? null : (
          <p role="note" id={note} aria-labelledby={note} className="word-note">
            {quiet ? t(arranging?.signs === true ? 'word.noneSigned' : 'word.noneHere') : t('word.none', { reason: noWord })}
          </p>
        )}
      </div>
      {failed === null ? null : (
        <p role="alert" className="problem-box">
          {t('pdf.failed', { reason: failed })}
        </p>
      )}
      {/* A region, and a tab stop: the pages scroll inside it, and a
          keyboard scrolls what it can stop on (axe's scrollable-region-focusable). */}
      <div
        ref={paper}
        className="paper"
        role="region"
        aria-label={t('pdf.paper')}
        tabIndex={0}
        aria-busy={busy}
        onKeyDown={(event) => {
          const font = arranging?.font ?? null
          const change = font === null ? null : fontKey(event, font.now)
          if (font !== null && change !== null) {
            event.preventDefault()
            arranging?.setFont(font.id, change)
            return
          }
          if (event.key !== 'Enter' || event.target !== event.currentTarget || writer?.component == null) return
          event.preventDefault()
          writing.ask(writer.component, current)
        }}
      >
        {loaded === null
          ? null
          : loaded.sizes.map((_, index) => (
              <Page
                key={index}
                loaded={loaded}
                number={index + 1}
                zoom={shown}
                drawn={pageDrawn}
                // Its words open, the text is ringed by them; and while it moves with the white over it, the ring would stay behind.
                marks={onPage.drawing ? [] : marked.filter(({ page }) => page === index + 1 && page !== writing.open?.page)}
                point={point}
                write={write}
                press={
                  arranging === undefined
                    ? undefined
                    : (event, page, x, y) => {
                        onPage.press(event, at(page, x, y), page, y)
                      }
                }
                hover={arranging === undefined ? undefined : onPage.hover}
                tools={onPage.over(index + 1)}
                over={writing.over(index + 1)}
                held={held === null || index !== 0 ? null : <LetterPaperMark box={held} scale={paperScale(shown)} />}
              />
            ))}
        {onPage.tag}
      </div>
    </div>
  )
}
