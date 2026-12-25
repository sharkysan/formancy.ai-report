/**
 * The sheet: the PDF the page printed, drawn by PDF.js on white paper, every
 * page of it one under the other at the width there is. What a person just
 * changed is tinted where it prints, over the drawing and never in it: the
 * file they download is the renderer's bytes.
 */
import { useEffect, useRef, useState } from 'react'
import type { ReactElement } from 'react'
import type { PdfLoading } from '../../studio/src/preview/pdf-document.js'
import { tint } from './marks.js'
import { useSpeech } from './speech/speech.js'
import type { Lying } from './use-printer.js'

/** The width there is for the paper, as it changes. */
function useWidth(): readonly [(element: HTMLElement | null) => void, number] {
  const [element, setElement] = useState<HTMLElement | null>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    if (element === null) return undefined
    const read = (): void => {
      if (element.clientWidth > 0) setWidth(element.clientWidth)
    }
    read()
    const observer = new ResizeObserver(read)
    observer.observe(element)
    return () => {
      observer.disconnect()
    }
  }, [element])
  return [setElement, width]
}

/** Where the first tinted text stands. */
export interface Found {
  readonly page: number
  readonly at: HTMLElement
}

export interface SheetProps {
  readonly lying: Lying | undefined
  /** Whether a newer sheet is being printed. */
  readonly busy: boolean
  /** Whether it is the side that is up: under an e-invoice's data it is drawn, and nobody sees it. */
  readonly shown?: boolean
  /** How much larger than the room there is the paper is drawn: 1, or more where a phone's is too small to read. */
  readonly enlarged: number
  /** Told once a sheet is drawn and seen, with what is tinted on it. */
  readonly drawn: (lying: Lying, found: Found | undefined) => void
}

export function Sheet({ lying, busy, shown = true, enlarged, drawn: told }: SheetProps): ReactElement {
  const { words } = useSpeech()
  const [room, width] = useWidth()
  const paper = useRef<HTMLDivElement>(null)
  /** What was drawn last, and its pages: another object each time, whichever sheet it is. */
  const [drawn, setDrawn] = useState<{ readonly lying: Lying; readonly pages: readonly HTMLElement[] }>()
  const [failed, setFailed] = useState(false)
  const [tries, setTries] = useState(0)
  useEffect(() => {
    if (lying === undefined || width === 0) return undefined
    let loading: PdfLoading | undefined
    const tasks: { cancel(): void }[] = []
    let gone = false
    const draw = async (): Promise<void> => {
      // PDF.js is a chunk of its own, asked for with the first sheet, as the renderer is.
      const { loadPdf } = await import('../../studio/src/preview/pdf-document.js')
      if (gone) return
      loading = loadPdf(lying.sheet.pdf)
      const pdf = await loading.promise
      const pages: HTMLElement[] = []
      for (let number = 1; number <= pdf.pageCount; number += 1) {
        const size = await pdf.pageSize(number)
        if (gone) return
        const page = document.createElement('div')
        page.className = 'sheet-page'
        const scale = (width * enlarged) / size.width
        page.style.setProperty('--total-scale-factor', String(scale))
        const canvas = document.createElement('canvas')
        const text = document.createElement('div')
        text.className = 'textLayer'
        page.append(canvas, text)
        const task = pdf.drawPage(number, scale, canvas, text)
        tasks.push(task)
        await task.done
        pages.push(page)
      }
      if (gone) return
      // At once, so that the last sheet stands until the next is whole.
      paper.current?.replaceChildren(...pages)
      setFailed(false)
      setDrawn({ lying, pages })
    }
    draw().catch(() => {
      if (gone) return
      // The last sheet is another's by now, and would be taken for this one.
      paper.current?.replaceChildren()
      setFailed(true)
    })
    return () => {
      gone = true
      for (const task of tasks) task.cancel()
      loading?.destroy()
    }
  }, [lying, width, enlarged, tries])
  // Tinted once it stands and is seen: where a text is, only a laid out page says, and one that lies under its data is laid out nowhere.
  useEffect(() => {
    if (drawn === undefined || !shown) return
    const found = tint(drawn.pages, drawn.lying.marks)
    // An enlarged sheet is wider than the room: what matters is on its right, where the amounts are.
    if (enlarged > 1) (found?.at ?? drawn.pages[0]?.querySelector('canvas'))?.scrollIntoView({ block: 'nearest', inline: 'center' })
    told(drawn.lying, found)
  }, [drawn, shown, enlarged, told])
  return (
    <div className="sheet" ref={room} data-enlarged={enlarged > 1}>
      {failed ? (
        <div className="problem-box" role="alert">
          <p>{words.sheet.undrawn}</p>
          <button
            type="button"
            className="tool"
            onClick={() => {
              setFailed(false)
              setTries(tries + 1)
            }}
          >
            {words.again}
          </button>
        </div>
      ) : null}
      <div
        className="paper"
        role="document"
        aria-label={lying?.label ?? words.sheet.sheet}
        aria-busy={busy || (drawn?.lying !== lying && !failed)}
        ref={paper}
      />
    </div>
  )
}
