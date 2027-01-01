import { assetDigest, type ResolvedDocument } from '@formancy/report-runtime'
import { engine } from './browser-engine.js'
import type { RenderOptions } from './options.js'
import type { PdfWithBoxes } from './boxes.js'
import type { PdfWithPlaces } from './places.js'
import { columnNeeds as needsOf } from './column-needs.js'
import type { ColumnNeeds } from './widths.js'
import { render } from './render.js'

export { REFUSAL_CODES, RenderRefusal } from '@formancy/report-runtime'
export type { RefusalCode, ResolvedDocument } from '@formancy/report-runtime'
export { MAX_RENDER_PAGES, type RenderOptions } from './options.js'
export { boxAt, type BoxSubject, type DrawnBox, type PdfWithBoxes } from './boxes.js'
export type { DrawnFace, DrawnLine, DrawnRun, DrawnText, DrawnTexts } from './texts.js'
export type { PdfWithPlaces, PlaceOnPage } from './places.js'
export type { ColumnNeeds } from './widths.js'

/**
 * The renderer in a browser: pdfmake's browser build, its fonts virtual
 * files and every address denied, Liberation Sans a chunk of its own that
 * only a document with a bill or a captioned code loads -- the engine,
 * `browser-engine.ts`'s -- behind the same renderer as the Node entry
 * (`render.ts`).
 */

/**
 * Renders `document` to a PDF in a browser, or rejects with a
 * `RenderRefusal` saying why it was not printed, exactly as the Node entry
 * does: the same refusals, the same pages.
 */
export async function renderPdf(document: ResolvedDocument, options: RenderOptions): Promise<Uint8Array> {
  return (await render(engine, document, options)).pdf
}

/**
 * Renders `document` in a browser as `renderPdf` does, and says where each
 * signing place that names a signer landed, with the PDF's SHA-256, exactly
 * as the Node entry's `renderPdfWithPlaces` does (0071).
 */
export async function renderPdfWithPlaces(document: ResolvedDocument, options: RenderOptions): Promise<PdfWithPlaces> {
  const { pdf, places } = await render(engine, document, options, 'places')
  return { pdf, places, digest: assetDigest(pdf), placesDigest: assetDigest(new TextEncoder().encode(JSON.stringify(places))) }
}

/**
 * The PDF `renderPdf` draws, and where each component landed on it (0102,
 * `boxes.ts`): for each component that drew something, each table column
 * and the QR-bill's slip, every page it drew on and the box around what it
 * drew there, which a viewer selects a component by. The same render, its
 * last pass read as the PDF is written.
 */
export async function renderPdfWithBoxes(document: ResolvedDocument, options: RenderOptions): Promise<PdfWithBoxes> {
  const { pdf, boxes, drawn } = await render(engine, document, options, 'boxes')
  return { pdf, boxes, ...drawn }
}

/**
 * How narrow each column of `document`'s tables may be, in points, by the
 * table's id and the column's (0148, `column-needs.ts`): what a word is held
 * to when it is rendered, asked before, in the faces and sizes the document
 * prints in. Nothing is laid out, and no page is made.
 */
export async function columnNeeds(document: ResolvedDocument): Promise<ColumnNeeds> {
  return needsOf(engine, document)
}
