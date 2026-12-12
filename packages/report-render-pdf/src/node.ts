import { assetDigest, type ResolvedDocument } from '@formancy/report-runtime'
import { engine } from './node-engine.js'
import type { RenderOptions } from './options.js'
import type { PdfWithPlaces } from './places.js'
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
  const { pdf, places } = await render(engine, document, options, true)
  return { pdf, places, digest: assetDigest(pdf) }
}
