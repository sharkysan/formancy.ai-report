import { assetDigest, type ResolvedDocument } from '@formancy/report-runtime'
import { engine } from './node-engine.js'
import type { RenderOptions } from './options.js'
import type { PdfWithBoxes } from './boxes.js'
import type { PdfWithPlaces } from './places.js'
import { columnNeeds as needsOf } from './column-needs.js'
import type { ColumnNeeds } from './widths.js'
import { render } from './render.js'

/**
 * Renders `document` to a PDF, or rejects with a `RenderRefusal` saying why
 * it was not printed: `too-many-pages`, `content-too-large`,
 * `invalid-asset`, `cancelled` or `unsupported`. A refused render returns
 * nothing, never a truncated or partial PDF. The same document renders to
 * the same bytes.
 */
export async function renderPdf(document: ResolvedDocument, options: RenderOptions): Promise<Uint8Array> {
  return (await render(engine, document, options)).pdf
}

/**
 * Renders `document` as `renderPdf` does, the same bytes, and says where
 * each signing place that names a signer landed on them (0071) -- by page,
 * then top, then left, read from the pages pdfmake drew -- and names the
 * PDF by its SHA-256, `sha256:` and 64 hexadecimal digits, so that what a
 * host sends for signing is the PDF the places were read from. A preview
 * names no signer, and reports no place.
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
