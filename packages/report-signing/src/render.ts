/**
 * The render an envelope is written of, as a type of this package's own
 * (0072): what report-render-pdf's `renderPdfWithPlaces` gives (0071), as
 * far as a writer reads it. The renderer is not a dependency, so that a
 * host that writes envelopes installs no pdfmake, no PDFKit and no
 * ECharts to do it; the install gate holds the renderer's result to this
 * type with `skipLibCheck` off, so a change to either that parts them
 * fails there.
 */
import type { SigningMark } from '@formancy/report-spec'

/**
 * Where a place landed, as the renderer reports it: its id, the role that
 * signs there, its mark, its page from 1, that page's width and height,
 * and its box, in points from the page's top-left corner. The writer holds
 * the box to its page; it cannot hold the page to the PDF, which it does
 * not read.
 */
export interface ReportedPlace {
  readonly id: string
  /** A role, written as a field key -- `owner`, `tenant` -- which the host maps to a person. */
  readonly signer: string
  readonly mark: SigningMark
  readonly page: number
  readonly pageWidth: number
  readonly pageHeight: number
  readonly box: { readonly left: number; readonly top: number; readonly width: number; readonly height: number }
}

/**
 * A final render and the places it reports: the PDF's bytes, where each
 * place that names a signer landed on them, and the PDF's SHA-256, written
 * `sha256:` and 64 lower-case hexadecimal digits. The digest shows that
 * the bytes are the ones the render named, so a PDF swapped or changed
 * after the render while its digest is kept is refused; a host that
 * changes the PDF and computes its digest again is not seen, so a host
 * hands the render over as `renderPdfWithPlaces` returned it.
 */
export interface RenderWithPlaces {
  readonly pdf: Uint8Array
  readonly places: readonly ReportedPlace[]
  readonly digest: string
  /** The SHA-256 of the places as JSON, where the renderer named them; checked when present. */
  readonly placesDigest?: string
}
