/**
 * One page of the PDF on the paper: PDF.js's drawing of it with its text
 * layer over it, the outline of what is selected where the renderer says it
 * landed (0102), and what is being written there (0123). A click and a
 * double click are told at their point in points from the page's corner;
 * what they mean is the viewer's.
 */
import { useEffect, useRef } from 'react'
import type { CSSProperties, MouseEvent, PointerEvent, ReactElement } from 'react'
import { PX_PER_PT } from '@formancy/report-builder-core'
import type { DrawnBox, DrawnFace, DrawnText } from '@formancy/report-render-pdf/browser'
import type { ReportDefinition } from '@formancy/report-spec'
import type { LoadedPdf } from './pdf-document.js'
import type { WordFile } from './pipeline.js'
import { pageOf, useStudioText } from '../text/text.js'

interface Size {
  readonly width: number
  readonly height: number
}

/** A PDF opened by PDF.js, with what the render that wrote it said of it. */
export interface Loaded {
  readonly pdf: LoadedPdf
  readonly sizes: readonly Size[]
  /** The bytes PDF.js loaded: what the pages show, and so what Download PDF gives. */
  readonly from: Uint8Array
  /** Where each component landed on `from`, as the render that drew it says: what a click selects by, and the selection is outlined by. */
  readonly boxes: readonly DrawnBox[]
  /** Where each paragraph stands on `from`, and the faces it prints in: what its words are written over it by (0123). */
  readonly texts: readonly DrawnText[]
  readonly faces: ReadonlyMap<string, DrawnFace>
  /** The report `from` is a print of, where the page is worked on (0136). */
  readonly report?: ReportDefinition | undefined
  /** The e-invoice's XML the render of `from` wrote, if it wrote one: what Download XML gives. */
  readonly xml: string | undefined
  /** The Word file the render of `from` wrote, or why it wrote none: what Download Word gives, or the note in its place says. */
  readonly word: WordFile
}

export function Page({
  loaded,
  number,
  zoom,
  drawn,
  marks,
  point,
  write,
  press,
  hover,
  over,
  tools,
  held,
}: {
  loaded: Loaded
  number: number
  zoom: number
  drawn: (of: Loaded, zoom: number, page: number) => void
  /** The boxes on this page that are the selection's. */
  marks: readonly DrawnBox[]
  /** Told of a click on the page, at its point in points from the page's top-left corner, and whether a mouse made it. */
  point: (page: number, x: number, y: number, mouse: boolean) => void
  /** Told of a double click, at the same point. */
  write: (page: number, x: number, y: number) => void
  /** Told of the pointer going down on it, at the same point. */
  press?: ((event: PointerEvent<HTMLElement>, page: number, x: number, y: number) => void) | undefined
  /** Told where a mouse is on the page, at the same point, and with nowhere once it has left. */
  hover?: ((page: number, x: number, y: number) => void) | undefined
  /** What lies over the page: a text's words, being written. */
  over: ReactElement | null
  /** What the page is worked on with (0136). */
  tools?: ReactElement | null
  /** The letterhead already on the paper, marked over the mail print (0155). */
  held?: ReactElement | null
}): ReactElement {
  const { locale } = useStudioText()
  const canvas = useRef<HTMLCanvasElement>(null)
  const text = useRef<HTMLDivElement>(null)
  const size = loaded.sizes[number - 1] ?? { width: 0, height: 0 }
  useEffect(() => {
    if (canvas.current === null || text.current === null) return undefined
    let live = true
    const drawing = loaded.pdf.drawPage(number, zoom * PX_PER_PT, canvas.current, text.current)
    // A draw that is cancelled rejects, or ends having drawn nothing; that is
    // the point of cancelling it, and it is not said to be drawn.
    drawing.done.then(
      () => (live ? drawn(loaded, zoom, number) : undefined),
      () => undefined,
    )
    return () => {
      live = false
      drawing.cancel()
    }
  }, [loaded, number, zoom, drawn])
  const scale = zoom * PX_PER_PT
  const style = {
    width: `${String(Math.floor(size.width * scale))}px`,
    height: `${String(Math.floor(size.height * scale))}px`,
    '--total-scale-factor': String(scale),
    '--scale-round-x': '1px',
    '--scale-round-y': '1px',
  } as CSSProperties
  // A click that ends a selection of the page's text is that selection's, not a pick.
  const at = (event: MouseEvent<HTMLElement>): readonly [number, number] => {
    const corner = event.currentTarget.getBoundingClientRect()
    return [(event.clientX - corner.left) / scale, (event.clientY - corner.top) / scale]
  }
  const mouse = useRef(true)
  const click = (event: MouseEvent<HTMLElement>): void => {
    if (document.getSelection()?.isCollapsed === false) return
    point(number, ...at(event), mouse.current)
  }
  return (
    // A pointer's way to select what printed; the keyboard's is the builder's outline (0102).
    <div
      className="paper-page"
      role="group"
      aria-label={pageOf(locale, number, loaded.sizes.length)}
      data-page={number}
      style={style}
      onPointerDown={(event) => {
        mouse.current = event.pointerType !== 'touch' && event.pointerType !== 'pen'
        press?.(event, number, ...at(event))
      }}
      onPointerMove={(event) => (event.pointerType === 'mouse' ? hover?.(number, ...at(event)) : undefined)}
      onPointerLeave={() => hover?.(number, NaN, NaN)}
      onClick={click}
      onDoubleClick={(event) => write(number, ...at(event))}
    >
      <canvas ref={canvas} aria-hidden="true" />
      {marks.map(({ box }, index) => (
        <div
          key={index}
          className="paper-mark"
          aria-hidden="true"
          style={{
            left: `${String(box.left * scale)}px`,
            top: `${String(box.top * scale)}px`,
            width: `${String(box.width * scale)}px`,
            height: `${String(box.height * scale)}px`,
          }}
        />
      ))}
      <div ref={text} className="paper-text" />
      {over}
      {held}
      {tools}
    </div>
  )
}
