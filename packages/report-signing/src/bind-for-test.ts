/**
 * A fake PDF a writer test hands over, with the bindings a final render
 * writes (0149). Production code does not import this: the renderer writes
 * the marks, and a test whose PDF is not a render's writes them here.
 */
import { DOCUMENT_MARK, documentBinding, PLACES_MARK, placesBinding, withBinding } from '@formancy/report-spec'
import type { BoundPlace } from '@formancy/report-spec'

export function boundPdf(pdf: Uint8Array, places: readonly BoundPlace[], document?: unknown): Uint8Array {
  const withPlaces = withBinding(pdf, PLACES_MARK, placesBinding(places))
  if (document === undefined) return withPlaces
  try {
    return withBinding(withPlaces, DOCUMENT_MARK, documentBinding(document))
  } catch {
    // A document the writer will refuse as invalid-document is still a PDF a test hands over.
    return withBinding(withPlaces, DOCUMENT_MARK, documentBinding({ unbound: true }))
  }
}
