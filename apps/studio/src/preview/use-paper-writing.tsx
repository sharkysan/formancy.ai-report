/**
 * What stands open to be written on the paper (0123): asked for by a double
 * click on a text, by Enter on the paper or by the viewer's tool, opened
 * once the page is the report as it stands and its faces are loaded, and
 * closed when the words are left -- at once where nothing was written, and
 * else once the page is drawn with them.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactElement, RefObject } from 'react'
import type { DrawnFace, DrawnText } from '@formancy/report-render-pdf/browser'
import type { SentenceSetting } from '@formancy/report-builder-core'
import type { Inline } from '@formancy/report-spec'
import { PX_PER_PT } from '@formancy/report-builder-core'
import { useStudioText } from '../text/text.js'
import { PaperWriting } from './paper-writing.js'
import { loadFaces } from './print-faces.js'
import { setting, standingOf, zoomToWrite } from './writable.js'
import type { NotWritable, SentenceField } from './writable.js'

/** What the builder lends the paper: the text selected, its words, and what becomes of them. */
export interface PaperWriter {
  /** The component selected, or null where nothing or a part of the report is. */
  readonly component: string | null
  /** What the builder calls it: "Text: Greeting". */
  readonly name: string
  readonly field: SentenceField | undefined
  /** Why it is not written on the paper, where that is known before the paper is looked at. */
  readonly why: NotWritable | undefined
  /** What its values print for the customer whose page it is; undefined where they read it otherwise than it is written. */
  readonly prints: (component: string) => SentenceSetting['printed'] | undefined
  /** Writes its words: whether the report took them. */
  readonly commit: (value: string) => boolean
}

/** What a page counter prints where the text stands, which the renderer writes and no customer's data holds. */
const counterOf = (run: Inline, { text, pages }: Pick<Open, 'text' | 'pages'>): string | undefined =>
  run.kind === 'pageNumber' ? String(text.page) : run.kind === 'pageCount' ? String(pages) : undefined

/** A point of a page, in points from its top-left corner. */
type Point = { readonly x: number; readonly y: number }

interface Asked {
  readonly component: string
  readonly page: number | undefined
  readonly at: Point | null
}

interface Open {
  readonly text: DrawnText
  readonly printed: SentenceSetting['printed']
  readonly faces: ReadonlyMap<string, DrawnFace>
  readonly pages: number
  readonly ground: string
  readonly at: Point | null
  readonly written: boolean
}

/** What the paper holds: the print's texts and faces, of the PDF drawn on it. */
export interface OnPaper {
  readonly sizes: readonly unknown[]
  readonly texts: readonly DrawnText[]
  readonly faces: ReadonlyMap<string, DrawnFace>
}

/** The canvas the widths are measured on, the page's own and drawn nowhere. */
const measuring = (): CanvasRenderingContext2D | null => document.createElement('canvas').getContext('2d')

/** The colour `text` is printed on, read from the page's drawing at the end of its first line where no word stands, white where it cannot be. */
function groundOf(paper: HTMLElement, { page, left, width, align, lines }: DrawnText, scale: number): string {
  const canvas = paper.querySelector<HTMLCanvasElement>(`[data-page="${String(page)}"] canvas`)
  const context = canvas?.getContext('2d')
  const [first] = lines
  if (canvas == null || context == null || first === undefined || canvas.clientWidth === 0) return '#fff'
  const pixels = (canvas.width / canvas.clientWidth) * scale
  const x = align === 'left' ? left + width - 0.5 : left + 0.5
  const [red, green, blue] = context.getImageData(Math.floor(x * pixels), Math.floor((first.top + 0.5) * pixels), 1, 1).data
  return `rgb(${String(red)} ${String(green)} ${String(blue)})`
}

export function usePaperWriting({
  on,
  scale,
  busy,
  writer,
  paper,
  enlarge,
}: {
  /** What is on the paper, or null while nothing is. */
  readonly on: OnPaper | null
  readonly scale: number
  /** Whether the paper is yet to show the report as it stands. */
  readonly busy: boolean
  readonly writer: PaperWriter | undefined
  readonly paper: RefObject<HTMLElement | null>
  /** Draws the pages at `zoom`. */
  readonly enlarge: (zoom: number) => void
}): {
  /** Asks for the words of `component`, on `page` where it stands on more than one, the caret `at` a point of it. */
  readonly ask: (component: string, page?: number, at?: Point) => void
  /** Why what is selected is not written on the paper; undefined where it is. */
  readonly why: NotWritable | undefined
  /** Why what was asked for last did not open. */
  readonly refused: NotWritable | null
  /** The text whose words stand open. */
  readonly open: DrawnText | null
  /** What lies over `page`. */
  readonly over: (page: number) => ReactElement | null
} {
  const { t } = useStudioText()
  const [asked, setAsked] = useState<Asked | null>(null)
  const [open, setOpen] = useState<Open | null>(null)
  const [refusal, setRefusal] = useState<{ readonly component: string; readonly why: NotWritable } | null>(null)
  const changed = useRef(false)
  const context = useRef<CanvasRenderingContext2D | null>(null)
  const component = writer?.component ?? null

  const stands = on === null || component === null ? 'nowhere' : standingOf(on.texts, component)
  const why = writer?.why ?? (typeof stands === 'string' ? stands : undefined)

  const ask = useCallback((of: string, page?: number, at?: Point): void => {
    setRefusal(null)
    setAsked({ component: of, page, at: at ?? null })
  }, [])

  // Asked for, it opens once the page shows the report as it stands: over an older one its words would stand elsewhere.
  useEffect(() => {
    if (asked === null || on === null || writer === undefined) return undefined
    // A component no outline holds is not selected, and has no words here.
    if (component !== asked.component) return setAsked(null)
    if (busy) return undefined
    const text = standingOf(on.texts, asked.component, asked.page)
    const no = writer.why ?? (typeof text === 'string' ? text : undefined)
    const printed = no === undefined ? writer.prints(asked.component) : undefined
    if (no !== undefined || printed === undefined || typeof text === 'string') {
      setAsked(null)
      setRefusal({ component: asked.component, why: no ?? 'otherwise' })
      return undefined
    }
    // Larger first, and opened once the page is drawn so: nobody writes in letters three pixels tall.
    const larger = zoomToWrite(text, scale / PX_PER_PT, PX_PER_PT)
    if (larger !== undefined) {
      enlarge(larger)
      return undefined
    }
    let live = true
    void loadFaces(on.faces).then(() => {
      if (!live) return
      setAsked(null)
      changed.current = false
      setOpen({
        text,
        printed,
        faces: on.faces,
        pages: on.sizes.length,
        ground: paper.current === null ? '#fff' : groundOf(paper.current, text, scale),
        at: asked.at,
        written: false,
      })
    })
    return () => {
      live = false
    }
  }, [asked, on, busy, writer, component, scale, paper, enlarge])

  // Written, it stays over the old words until the page has the new ones, or will not have them.
  const awaited = useRef(false)
  const written = open?.written === true
  useEffect(() => {
    if (!written) awaited.current = false
    else if (busy) awaited.current = true
    else if (awaited.current) setOpen(null)
  }, [written, busy])

  const set = useMemo(() => {
    if (open === null) return undefined
    context.current ??= measuring()
    return context.current === null ? undefined : setting(open.text, open.faces, scale, context.current)
  }, [open, scale])

  const field = writer?.field
  const elsewhere = open !== null && (component !== open.text.component || field === undefined)
  if (elsewhere) setOpen(null)

  function over(page: number): ReactElement | null {
    if (open === null || open.text.page !== page || set === undefined || field === undefined || writer === undefined) return null
    return (
      <PaperWriting
        key={open.text.component}
        text={open.text}
        scale={scale}
        look={set.look}
        setting={{ printed: (run) => counterOf(run, open) ?? open.printed(run), lay: set.lay }}
        field={field}
        names={{ words: t('write.words', { name: writer.name }), insert: t('write.insert') }}
        ground={open.ground}
        at={open.at}
        written={open.written}
        commit={(value) => {
          const taken = writer.commit(value)
          changed.current ||= taken
          return taken
        }}
        leave={(kept) => {
          setOpen(changed.current ? { ...open, written: true } : null)
          if (kept) paper.current?.focus()
        }}
      />
    )
  }
  // Said of what was asked for, until something else is selected.
  const refused = refusal !== null && refusal.component === component ? refusal.why : null
  return { ask, why, refused, open: open?.text ?? null, over }
}
