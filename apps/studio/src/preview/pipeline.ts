/**
 * The preview: the session's document resolved against the starter's data
 * by the runtime (0010), and drawn by the renderer's browser entry (0011) --
 * the same two calls a host makes, in the page, with nothing decided here.
 *
 * Every way it can end is an outcome, never an exception: printed, refused
 * by the runtime with its errors, or not drawn, with the renderer's refusal.
 * An exception from here is a fault, and the scheduler reports it as one.
 *
 * A printed final render of an e-invoice hands on its XML as well, the one
 * the runtime wrote (0027, 0038), which a host takes from the same resolved
 * document: the Factur-X's, which the PDF embeds as it is, or the
 * XRechnung's, beside its copy (0065).
 *
 * And every printed render hands on the Word file of the document its PDF
 * was drawn from (0068), written by report-render-docx once the PDF is
 * there, or why there is none: the writer's refusal of what belongs to the
 * PDF. Nothing is written of a document the renderer did not draw, so the
 * page limit that bounds the PDF bounds what the writer is handed, on the
 * page's own thread.
 *
 * But for a final render of an e-invoice (0077). Its document is the
 * invoice, which no Word file is: the Word file is written of its copy,
 * the same report resolved once more from the same request with
 * `eInvoice: 'copy'`, which carries no XML and says on every page, in the
 * report's language, that it is not the invoice. The PDF and the XML
 * beside it stay the invoice's. The copy is the drawn document with one
 * line more in each header, and is not drawn here: the page limit holds
 * the invoice it is a copy of.
 *
 * The PDF is drawn by `renderPdfWithBoxes`, the bytes `renderPdf` draws
 * and where each component landed on them, which a click on the paper
 * selects by (0102).
 */
import type { PageFaces } from '@formancy/report-builder-core'
import { columnNeeds, renderPdfWithBoxes } from '@formancy/report-render-pdf/browser'
import type { DrawnBox, DrawnFace, DrawnText, PdfWithBoxes } from '@formancy/report-render-pdf/browser'
import type { ColumnNeeds } from '@formancy/report-render-pdf/browser'
import { RenderRefusal, resolveReport } from '@formancy/report-runtime'
import type { Block, DataMode, ImageResolver, RefusalCode, RenderManifest, ReportDefinition, ResolvedDocument, RuntimeError } from '@formancy/report-runtime'
import { assetDigest } from '@formancy/report-spec'
import { missingCharacter } from '../faces/own-font.js'
import type { StudioStarter } from '../starters/codec.js'

/**
 * The most pages a preview may print. Chosen, not measured: the starters
 * print a few pages each, and the renderer lays a document out on the
 * page's own thread, so an edit that would print hundreds -- a table's rows
 * made tall -- is refused as `too-many-pages` rather than freezing the tab.
 */
export const PREVIEW_PAGE_LIMIT = 40

export interface PreviewRequest {
  readonly report: ReportDefinition
  readonly starter: StudioStarter
  /** `preview` shows what the data lacks with a warning; `final` refuses it (0010). */
  readonly mode: DataMode
  readonly images: ImageResolver
  /** The PDF's creation date: the caller's clock, read once per render. */
  readonly creationDate: string
  /** The language it prints in: the one the builder shows, the report's own or one its translations declare (0063); the report's own when absent. */
  readonly locale?: string
}

export interface NotDrawn {
  readonly code: RefusalCode
  readonly message: string
  /** What the renderer names: an asset, a table's id, or a block's place in the document. */
  readonly subject: string | undefined
}

/**
 * The Word file of a printed render: written; refused by the writer, with
 * its reason; or not written for a fault of the writer's, which is the
 * Word file's alone and never the PDF's beside it.
 */
export type WordFile =
  | { readonly kind: 'written'; readonly docx: Uint8Array }
  | { readonly kind: 'refused'; readonly refusal: NotDrawn }
  | { readonly kind: 'failed'; readonly message: string }

export type PreviewOutcome =
  | {
      readonly kind: 'printed'
      readonly pdf: Uint8Array
      /** Where each component, table column and the QR-bill's slip landed on `pdf` (0102). */
      readonly boxes: readonly DrawnBox[]
      /** Where each paragraph stands on `pdf` and how it is set, and the faces it prints in (0122). */
      readonly texts: readonly DrawnText[]
      readonly faces: ReadonlyMap<string, DrawnFace>
      /** What each run of a component's paragraph says on `pdf`, in the runs' order; a page counter, which the renderer writes, says nothing here. */
      readonly words: ReadonlyMap<string, readonly (string | undefined)[]>
      /** The e-invoice's XML the runtime wrote, as the resolved document holds it: a final render of an e-invoice's alone. */
      readonly xml: string | undefined
      /** The Word file of the document `pdf` was drawn from, or why there is none (0068). */
      readonly word: WordFile
      /** Whether the document carries a QR-bill, whose slip the renderer draws at the foot of its last page (0022): the Preview opens at it (0090). */
      readonly bill: boolean
      readonly manifest: RenderManifest
      readonly warnings: readonly RuntimeError[]
    }
  | { readonly kind: 'refused'; readonly errors: readonly RuntimeError[] }
  | { readonly kind: 'not-drawn'; readonly refusal: NotDrawn }

export async function preview(
  request: PreviewRequest,
  signal: AbortSignal,
  { maxPages = PREVIEW_PAGE_LIMIT }: { readonly maxPages?: number } = {},
): Promise<PreviewOutcome> {
  const { report, starter, mode, images, creationDate, locale } = request
  const options = { mode, parameters: starter.parameters, images, creationDate, ...(locale === undefined ? {} : { locale }) }
  const resolved = resolveReport(report, starter.data, options)
  if (!resolved.ok) return { kind: 'refused', errors: resolved.errors }
  let drawn: PdfWithBoxes
  try {
    drawn = await renderPdfWithBoxes(resolved.document, { maxPages, signal })
  } catch (error) {
    if (!(error instanceof RenderRefusal)) throw error
    return { kind: 'not-drawn', refusal: notDrawn(error) }
  }
  const { document, manifest, warnings } = resolved
  // An e-invoice's Word file is its copy's, resolved from the same request; any other document's is its own.
  const copy = document.eInvoice === undefined ? resolved : resolveReport(report, starter.data, { ...options, eInvoice: 'copy' })
  const word: WordFile = copy.ok ? await wordFile(copy.document) : { kind: 'refused', refusal: noCopy(copy.errors) }
  return {
    kind: 'printed',
    ...drawn,
    words: wordsOf(document),
    xml: document.eInvoice?.xml,
    word,
    bill: document.paymentPart !== undefined,
    manifest,
    warnings,
  }
}

/** Every paragraph of `document` that prints a component, by it: the words of each of its runs. */
function wordsOf(document: ResolvedDocument): ReadonlyMap<string, readonly (string | undefined)[]> {
  const words = new Map<string, readonly (string | undefined)[]>()
  const walk = (blocks: readonly Block[]): void => {
    for (const block of blocks) {
      if (block.kind === 'paragraph' && block.id !== undefined)
        words.set(
          block.id,
          block.runs.map((run) => ('text' in run ? run.text : undefined)),
        )
      else if (block.kind === 'section' || block.kind === 'keepTogether') walk(block.blocks)
      else if (block.kind === 'columns') for (const column of block.columns) walk(column.blocks)
    }
  }
  for (const region of [document.firstPageHeader ?? [], document.pageHeader, document.body, document.pageFooter]) walk(region)
  return words
}

/** Why an e-invoice has no copy to write a Word file of, in the runtime's own sentences: a refusal of the Word file's alone, about the e-invoice. */
const noCopy = (errors: readonly RuntimeError[]): NotDrawn => ({
  code: 'unsupported',
  message: errors.map((error) => error.message).join('; '),
  subject: 'eInvoice',
})

const notDrawn = (refusal: RenderRefusal): NotDrawn => ({ code: refusal.code, message: refusal.message, subject: refusal.subject })

/**
 * `document` as a Word file (0068), beside the PDF already drawn of it.
 * The writer is a chunk of its own, asked for with the first PDF that
 * printed. Whatever it throws that is no refusal, a chunk that did not
 * load among it, is a fault of the Word file's alone: thrown on, it would
 * be the preview's, and the PDF the renderer drew would never be shown.
 */
async function wordFile(document: ResolvedDocument): Promise<WordFile> {
  try {
    const { renderDocx } = await import('@formancy/report-render-docx')
    return { kind: 'written', docx: renderDocx(document) }
  } catch (error) {
    if (error instanceof RenderRefusal) return { kind: 'refused', refusal: notDrawn(error) }
    return { kind: 'failed', message: error instanceof Error ? error.message : String(error) }
  }
}

/**
 * The points each column of `report`'s tables needs for its words, on the
 * starter's data: asked of the report as somebody is about to have it, in
 * another font or another size, before it is changed (0148). None where
 * the report does not print, whose problem the Preview says once it is.
 */
export async function columnsNeeded(report: ReportDefinition, starter: StudioStarter, images: ImageResolver): Promise<ColumnNeeds> {
  const resolved = resolveReport(report, starter.data, { mode: 'preview', parameters: starter.parameters, images, creationDate: new Date().toISOString() })
  return resolved.ok ? columnNeeds(resolved.document) : new Map()
}

/**
 * Whether `report` prints with `images`, once: a font a person brought is
 * tried so before the page is written in it, since a character the face
 * lacks is refused at print and the page would stay unprinted.
 */
export async function pagePrints(
  report: ReportDefinition,
  starter: StudioStarter,
  images: ImageResolver,
): Promise<'printed' | 'missing-character' | 'unprinted'> {
  const outcome = await preview({ report, starter, mode: 'preview', images, creationDate: new Date().toISOString() }, new AbortController().signal)
  if (outcome.kind === 'printed') return 'printed'
  if (outcome.kind === 'not-drawn' && missingCharacter(outcome.refusal.message)) return 'missing-character'
  return 'unprinted'
}

/** The renderer's own upright face, for a word shown in it on the page (0148): it is in no file of the Studio's, so it is read from a print of one word. */
export async function ownFace(): Promise<Uint8Array | undefined> {
  const word: ResolvedDocument = {
    info: { title: 'a word', creationDate: '2000-01-01T00:00:00Z' },
    page: { size: 'A4', orientation: 'portrait', margins: { top: 40, right: 40, bottom: 40, left: 40 } },
    pageHeader: [],
    pageFooter: [],
    // Named, since a print says the faces of what it was asked about.
    body: [{ kind: 'paragraph', id: 'word', runs: [{ text: 'a' }] }],
  }
  const { faces } = await renderPdfWithBoxes(word, { maxPages: 1 })
  return [...faces.values()][0]?.bytes
}

/**
 * The four faces of the renderer's own family, read from a print of each
 * (0152): a text written in Modern on a page that is not, maps them to a
 * token of its own, and the Studio carries no file of Roboto.
 */
export async function modernFaces(keep: (digest: string, bytes: Uint8Array) => void): Promise<PageFaces | undefined> {
  const paragraph = (id: string, run: { readonly text: string; readonly bold?: boolean; readonly italic?: boolean }) => ({
    kind: 'paragraph' as const,
    id,
    runs: [run],
  })
  const word: ResolvedDocument = {
    info: { title: 'a word', creationDate: '2000-01-01T00:00:00Z' },
    page: { size: 'A4', orientation: 'portrait', margins: { top: 40, right: 40, bottom: 40, left: 40 } },
    pageHeader: [],
    pageFooter: [],
    body: [
      paragraph('n', { text: 'a' }),
      paragraph('b', { text: 'a', bold: true }),
      paragraph('i', { text: 'a', italic: true }),
      paragraph('bi', { text: 'a', bold: true, italic: true }),
    ],
  }
  const { faces } = await renderPdfWithBoxes(word, { maxPages: 1 })
  const of = (name: string): string | undefined => {
    const bytes = faces.get(name)?.bytes
    if (bytes === undefined) return undefined
    const digest = assetDigest(bytes)
    keep(digest, bytes)
    return digest
  }
  const normal = of('Roboto-Regular')
  const bold = of('Roboto-Medium')
  const italic = of('Roboto-Italic')
  const boldItalic = of('Roboto-MediumItalic')
  return normal === undefined || bold === undefined || italic === undefined || boldItalic === undefined ? undefined : { normal, bold, italic, boldItalic }
}
