/**
 * What a test of the page does whoever's firm it opens: PDF.js draws nothing
 * in jsdom, so the canvas is stood in for and the bytes it was handed are
 * kept, to be read back (0003); and what the page says is waited for.
 */
import { readPdf } from '@formancy/report-corpus'
import { cleanup, screen, waitFor } from '@testing-library/react'
import axe from 'axe-core'
import { afterEach, beforeEach, expect, vi } from 'vitest'
import type { PdfLoading } from '../../studio/src/preview/pdf-document.js'

export const laid: { sheets: Uint8Array[]; /** Whether a sheet's texts are laid over it, as PDF.js lays them, for what is tinted there. */ texts: boolean } = {
  sheets: [],
  texts: false,
}
/** What stands in for the Studio's `pdf-document.ts`: a test mocks that module with it. */
export const pdfDocument = {
  loadPdf: (bytes: Uint8Array): PdfLoading => {
    laid.sheets.push(bytes)
    return {
      promise: Promise.resolve({
        pageCount: 1,
        pageSize: () => Promise.resolve({ width: 595, height: 842 }),
        drawPage: (_page: number, _scale: number, _canvas: HTMLCanvasElement, text: HTMLElement) => ({
          done: laid.texts
            ? readPdf(bytes).then(({ pages }) => {
                text.append(...pages.flatMap(({ items }) => items.map((item) => Object.assign(document.createElement('span'), { textContent: item.text }))))
              })
            : Promise.resolve(),
          cancel: () => {},
        }),
      }),
      destroy: () => {},
    }
  },
}

/** A text as somebody types it: one plain space for any, and one plain hyphen. */
export const plain = (text: string): string => text.replaceAll(/\s+/g, ' ').replaceAll('\u2011', '-')
/** The bytes of the sheet that lies there now. */
export function sheetNow(): Uint8Array {
  const bytes = laid.sheets.at(-1)
  if (bytes === undefined) throw new Error('nothing was printed')
  return bytes
}
/** Every text of the sheet that lies there now. */
export const onPaper = async (): Promise<string> => plain((await readPdf(sheetNow())).pages.flatMap((page) => page.items.map((item) => item.text)).join('\n'))
export const settled = (name: string | RegExp) =>
  waitFor(() => expect(screen.getByRole('document', { name })).toHaveProperty('ariaBusy', 'false'), { timeout: 30_000 })
/** A live region that says so: each is on the page before it speaks, which is what a screen reader hears. */
export const said = (text: string | RegExp) =>
  waitFor(
    () => {
      const found = screen
        .getAllByRole('status')
        .find(({ textContent }) => (typeof text === 'string' ? plain(textContent).includes(text) : text.test(plain(textContent))))
      if (found === undefined)
        throw new Error(
          `nothing says ${String(text)}: ${screen
            .getAllByRole('status')
            .map(({ textContent }) => textContent)
            .join(' | ')}`,
        )
      return found
    },
    { timeout: 30_000 },
  )

/** Stands in for what jsdom lacks, before each case of the file that calls it, and clears away after. */
export function onThePage(): void {
  beforeEach(() => {
    laid.sheets.length = 0
    laid.texts = false
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe(): void {}
        disconnect(): void {}
      },
    )
    // jsdom's hands out bytes of another realm than the page's, which PDFKit takes for the path of a file to embed; a browser has one realm.
    vi.stubGlobal(
      'TextEncoder',
      class {
        encode = (text: string): Uint8Array => Uint8Array.from(Buffer.from(text, 'utf8'))
      },
    )
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(800)
    window.scrollTo = vi.fn()
    Element.prototype.scrollIntoView = vi.fn()
    URL.createObjectURL = vi.fn(() => 'blob:sheet')
    URL.revokeObjectURL = vi.fn()
  })
  afterEach(() => {
    cleanup()
    sessionStorage.clear()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })
}

export const noProblem = async (): Promise<void> => {
  // Contrast is the browser's to read: jsdom lays nothing out.
  const { violations } = await axe.run(document.body, { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } })
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html).join(' ')}`)).toEqual([])
}
