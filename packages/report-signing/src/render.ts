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
 * signs there, its mark, its page from 1 and its box's top-left corner, in
 * points from the page's top-left corner. The renderer reports each page's
 * size and the box's size too, which no writer here reads.
 */
export interface ReportedPlace {
  readonly id: string
  /** A role, written as a field key -- `owner`, `tenant` -- which the host maps to a person. */
  readonly signer: string
  readonly mark: SigningMark
  readonly page: number
  readonly box: { readonly left: number; readonly top: number }
}

/**
 * A final render and the places it reports: the PDF's bytes, where each
 * place that names a signer landed on them, and the PDF's SHA-256, written
 * `sha256:` and 64 lower-case hexadecimal digits, which ties the places to
 * the bytes they were read from.
 */
export interface RenderWithPlaces {
  readonly pdf: Uint8Array
  readonly places: readonly ReportedPlace[]
  readonly digest: string
}
