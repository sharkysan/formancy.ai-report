/**
 * What every writer of this package holds a render to before it writes a
 * byte of it (0072, 0091): one render, its places and its PDF's digest,
 * refused the same way whichever service it is written for. Two writers
 * of one input share their refusals, so that a render one refuses the
 * other never writes.
 *
 * A render is held to being one before anything is read from it, and each
 * place to being one a final render reports: a role that is a field key,
 * an id that is an identifier and no other place's, a mark the writer
 * writes something for, a page from 1 of a size, and a box of numbers from
 * 0 within that page. A place is held to its page's size, and never to the
 * PDF's pages, which nothing here reads. The digest shows that the bytes
 * are the ones the render names. The PDF of a final render of named
 * places holds their binding, and the document's, which the renderer
 * wrote (0151): a host that swaps the places or the document and keeps
 * the PDF is refused. A host that rewrites the PDF and computes every
 * digest again is not seen, so a host hands the render over as
 * `renderPdfWithPlaces` returned it.
 */
import { assetDigest, DOCUMENT_MARK, documentBinding, holdsBinding, isFieldKey, isIdentifier, PLACES_MARK, placesBinding } from '@formancy/report-spec'
import { utf8Bytes } from './texts.js'
import type { SigningMark } from '@formancy/report-spec'
import { SigningRefusal } from './refusal.js'
import type { RenderWithPlaces, ReportedPlace } from './render.js'

/**
 * How a writer says what it writes of a place, in the refusals of a place
 * it cannot write: each writer's own words, so that a check shared says
 * what the writer said before it was shared (0072).
 */
export interface PlaceWords {
  /** What it writes for a place's mark, `tab` or `field`: a mark it has none for is refused. */
  readonly written: string
  /** Why a place's id is an identifier of a report's, after "and". */
  readonly id: string
  /** Why a place's id is its own, after "and". */
  readonly ownId: string
}

/** A place of the render held to being one a final render reports, and what its writer writes for its mark. */
export interface HeldPlace<Written> {
  readonly place: ReportedPlace
  readonly written: Written
}

/** `render` held to being one before anything is read from it: a PDF of bytes, a list of places and a digest of text. */
export function renderShape(render: unknown): asserts render is RenderWithPlaces {
  const refused = (message: string): SigningRefusal => new SigningRefusal('invalid-render', `the render is not one renderPdfWithPlaces gives: ${message}`)
  if (typeof render !== 'object' || render === null) throw refused('it is no object')
  const { pdf, places, digest } = render as Partial<Record<keyof RenderWithPlaces, unknown>>
  if (!(pdf instanceof Uint8Array)) throw refused('its PDF is no bytes')
  if (!Array.isArray(places)) throw refused('its places are no list')
  if (typeof digest !== 'string') throw refused('its digest is no text')
}

/**
 * Each role the render's places name, in the order of its first place,
 * with its places in their order, each beside what `marks` says its
 * writer writes for its mark: refused where there is no place, or a place
 * is no place a final render reports, in the writer's own `words`. `marks` is typed by every mark
 * report-spec has, so that a mark added there does not compile in a writer
 * until it is given something to write, and a mark the table lacks at run
 * time -- a writer built against one release of report-spec and run
 * against a later one -- is refused rather than written as another's.
 */
export function placesByRole<Written>(
  places: readonly unknown[],
  marks: Readonly<Record<SigningMark, Written>>,
  words: PlaceWords,
): ReadonlyMap<string, readonly HeldPlace<Written>[]> {
  if (places.length === 0)
    throw new SigningRefusal(
      'no-place',
      'the render reports no signing place, so there is nowhere to sign: a preview reports none, and so does a report that holds none',
    )
  const roles = new Map<string, HeldPlace<Written>[]>()
  const ids = new Set<string>()
  for (const given of places) {
    const held = heldPlace(given, ids, marks, words)
    const placed = roles.get(held.place.signer) ?? []
    roles.set(held.place.signer, placed)
    placed.push(held)
  }
  return roles
}

/** `place` held to being one a final render reports, its id kept in `ids`, beside what `marks` writes for its mark. */
function heldPlace<Written>(place: unknown, ids: Set<string>, marks: Readonly<Record<SigningMark, Written>>, words: PlaceWords): HeldPlace<Written> {
  const refused = (message: string): SigningRefusal => new SigningRefusal('invalid-place', message)
  if (typeof place !== 'object' || place === null) throw refused("a place of the render is no object, and no render's place is one")
  const given: Partial<Record<keyof ReportedPlace, unknown>> = place
  const { id, signer, mark, page } = given
  if (typeof signer !== 'string' || !isFieldKey(signer))
    throw refused('a place names a signer that is no role: a role is a field key, which the host maps to a person, and a person is never named in a report')
  const of = `a place of the role ${signer}`
  if (typeof id !== 'string' || !isIdentifier(id)) throw refused(`${of} has an id that is no identifier of a report's, and ${words.id}`)
  if (ids.has(id)) throw refused(`${of} has the id of another place, and ${words.ownId}`)
  ids.add(id)
  if (typeof mark !== 'string' || !Object.hasOwn(marks, mark))
    throw refused(`${of} has a mark this writer has no ${words.written} for: a place is signed or dated`)
  if (typeof page !== 'number' || !Number.isSafeInteger(page) || page < 1) throw refused(`${of} stands on no page from 1`)
  const { pageWidth, pageHeight, box } = boxOnPage(given, of)
  return { place: { id, signer, mark: mark as SigningMark, page, pageWidth, pageHeight, box }, written: marks[mark as SigningMark] }
}

/**
 * A place's page's size and its box, in points from the page's top-left
 * corner: refused where its page has no size, or its box is no box of
 * numbers from 0 or reaches past its page's right edge or its foot.
 */
function boxOnPage(
  { pageWidth, pageHeight, box }: Partial<Record<keyof ReportedPlace, unknown>>,
  of: string,
): Pick<ReportedPlace, 'pageWidth' | 'pageHeight' | 'box'> {
  const refused = (message: string): SigningRefusal => new SigningRefusal('invalid-place', `${of} ${message}`)
  const length = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0
  if (!length(pageWidth) || !length(pageHeight) || pageWidth === 0 || pageHeight === 0) throw refused('stands on a page of no size, in points')
  if (typeof box !== 'object' || box === null) throw refused('has no box')
  const { left, top, width, height } = box as Partial<Record<keyof ReportedPlace['box'], unknown>>
  if (!length(left) || !length(top) || !length(width) || !length(height))
    throw refused("has a box that is no position from 0, the page's top-left corner, and no size, in points")
  if (left + width > pageWidth) throw refused("has a box that reaches past its page's right edge")
  if (top + height > pageHeight) throw refused("has a box that reaches past its page's foot")
  return { pageWidth, pageHeight, box: { left, top, width, height } }
}

/** Refused where the PDF's SHA-256 is not the render's digest: its bytes were swapped or changed after the render. */
export function sameDigest(pdf: Uint8Array, digest: string): void {
  if (assetDigest(pdf) !== digest)
    throw new SigningRefusal(
      'other-pdf',
      "the PDF's SHA-256 is not the render's digest: its bytes were swapped or changed after the render, and the render is sent as renderPdfWithPlaces returned it",
    )
}

/**
 * Refused where the PDF does not hold the binding of `places`: the places
 * were not the ones the renderer read from those bytes, or the PDF is not
 * a final render of named places (0151). Called after `sameDigest`.
 */
export function boundPlaces(pdf: Uint8Array, places: readonly ReportedPlace[]): void {
  if (!holdsBinding(pdf, PLACES_MARK, placesBinding(places)))
    throw new SigningRefusal(
      'unbound-places',
      'the PDF does not hold the binding of the places the render reports: the places were not read from those bytes, and the render is sent as renderPdfWithPlaces returned it',
    )
}

/**
 * Refused where the PDF does not hold the binding of `document`: the
 * document is not the one the renderer drew those bytes of (0151). Called
 * after `sameDigest`.
 */
export function boundDocument(pdf: Uint8Array, document: unknown): void {
  let binding: string
  try {
    binding = documentBinding(document)
  } catch {
    throw new SigningRefusal('invalid-document', 'the document is not one the runtime resolves: it is not plain data a binding can be written of')
  }
  if (!holdsBinding(pdf, DOCUMENT_MARK, binding))
    throw new SigningRefusal(
      'unbound-document',
      'the PDF does not hold the binding of the document the render was drawn of: another document was handed over, and the render is sent as renderPdfWithPlaces returned it',
    )
}

/**
 * Refused where the render named its places' digest and the places are not
 * those: a place moved after the render while the PDF's digest was kept.
 * A render that names no places digest is a host's of an earlier renderer,
 * and is left to the PDF's digest alone.
 */
export function samePlaces(places: readonly unknown[], placesDigest: unknown): void {
  if (placesDigest === undefined) return
  if (typeof placesDigest !== 'string')
    throw new SigningRefusal('invalid-render', 'the render is not one renderPdfWithPlaces gives: its places digest is no text')
  if (assetDigest(utf8Bytes(JSON.stringify(places))) !== placesDigest)
    throw new SigningRefusal(
      'other-places',
      "the places' SHA-256 is not the render's places digest: a place was moved after the render, and the render is sent as renderPdfWithPlaces returned it",
    )
}
