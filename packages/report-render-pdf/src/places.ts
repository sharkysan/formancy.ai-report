import { assetDigest, RenderRefusal, type SigningMark, type SigningPlace } from '@formancy/report-runtime'

/**
 * Where each signing place landed (0071), read from the pages pdfmake drew
 * and never from where its hook says a node starts.
 *
 * pdfmake reports every node inside an unbreakable block where the block
 * starts, and corrects a moved block's page for a text line with an id
 * alone (`pdfmake.test.ts`), so a place inside a kept block, or one moved
 * to the next page, would be reported where it is not. What pdfmake draws
 * is where everything is: it hands PDFKit's document the pages it laid out
 * before it draws them, `_pdfMakePages`, each vector where it is drawn and
 * with its own properties, in a block moved whole as well
 * (`pdfmake.test.ts` pins both). The renderer marks each place's rule, a
 * vector, with the place's index (`content.ts`), and reads every page once
 * the PDF is written, in the final pass's `finish`: a place's page is its
 * page's index and one, its left and right the rule's ends, its foot the
 * line the rule runs along, its page's size that page's, and its box's
 * top the foot less its height, its width and height the place's own. A
 * rule the pages hold other than once, or drawn otherwise than a place's
 * -- an end that is no number, a rule that slopes, one not as long as its
 * box is wide -- is refused, and never reported at a guess.
 */

/** The property a place's rule carries, a vector pdfmake copies with its own properties: the place's index among the document's. */
export const PLACE_MARK = 'signingPlace'

/** Where a place landed on the PDF: its page, from 1, that page's size and its box, in points from the page's top-left corner, where pdfmake drew them. */
export interface PlaceOnPage {
  readonly id: string
  /** The role that signs, a field key such as `tenant`, which a host maps to a person when it sends. */
  readonly signer: string
  readonly mark: SigningMark
  readonly page: number
  readonly pageWidth: number
  readonly pageHeight: number
  readonly box: { readonly left: number; readonly top: number; readonly width: number; readonly height: number }
}

/** What `renderPdfWithPlaces` gives: the PDF `renderPdf` gives, where each place that names a signer landed on it, the PDF's SHA-256, and the places' SHA-256, both by report-spec's `assetDigest`. */
export interface PdfWithPlaces {
  readonly pdf: Uint8Array
  readonly places: readonly PlaceOnPage[]
  readonly digest: string
  readonly placesDigest: string
}

/** The SHA-256 of `places` as JSON, so a host that changes a place after the render while keeping the PDF's digest is seen. */
export function digestOfPlaces(places: readonly PlaceOnPage[]): string {
  return assetDigest(new TextEncoder().encode(JSON.stringify(places)))
}

/** A page as pdfmake 0.3.11 hands it to PDFKit's document, as far as a place is read from it. */
interface DrawnPage {
  readonly pageSize: { readonly width: number; readonly height: number }
  readonly items: readonly { readonly type: string; readonly item: Readonly<Record<string, unknown>> }[]
}

/** A rule as pdfmake drew it, its ends as pdfmake holds them, and the page it drew it on. */
interface DrawnRule {
  readonly page: number
  readonly size: DrawnPage['pageSize']
  readonly x1: unknown
  readonly y1: unknown
  readonly x2: unknown
  readonly y2: unknown
}

/** How far, in points, a rule's length may stand from its box's width and still be its rule: PDFKit writes six decimals. */
const RULE_TOLERANCE = 0.01

/** pdfmake's pages, an array of them, as far as it is read here: what each holds is read item by item, and a mark is a number or none. */
const isPages = (value: unknown): value is readonly DrawnPage[] => Array.isArray(value)

/**
 * Where each of `places` landed on the pages pdfmake drew into `document`,
 * the place at index `n` marked `n`: every place found exactly once, and
 * those that name a signer reported -- a preview's name none (0071) -- by
 * page, then top, then left.
 */
export function readPlaces(document: object, places: readonly SigningPlace[]): PlaceOnPage[] {
  const pages: unknown = Reflect.get(document, '_pdfMakePages')
  if (!isPages(pages)) throw new RenderRefusal('unsupported', 'pdfmake handed over no pages to read where the signing places landed', places[0]?.id)
  const found = places.map((): DrawnRule[] => [])
  pages.forEach((page, index) => {
    for (const { type, item } of page.items) {
      const mark = item[PLACE_MARK]
      if (type === 'vector' && typeof mark === 'number')
        found[mark]?.push({ page: index + 1, size: page.pageSize, x1: item['x1'], y1: item['y1'], x2: item['x2'], y2: item['y2'] })
    }
  })
  const landed = places.flatMap((place, index): PlaceOnPage[] => {
    const rules = found[index]!
    if (rules.length !== 1)
      throw new RenderRefusal(
        'unsupported',
        `the rule of the signing place ${place.id} is on the pages pdfmake drew ${rules.length === 0 ? 'nowhere' : `${rules.length} times`}, and where a place landed is never reported at a guess`,
        place.id,
      )
    const [{ page, size }] = rules as [DrawnRule]
    const { left, foot } = ruleOf(place, rules[0]!)
    if (place.signer === undefined) return []
    return [
      {
        id: place.id,
        signer: place.signer,
        mark: place.mark,
        page,
        pageWidth: size.width,
        pageHeight: size.height,
        box: { left, top: foot - place.height, width: place.width, height: place.height },
      },
    ]
  })
  return landed.sort((a, b) => a.page - b.page || a.box.top - b.box.top || a.box.left - b.box.left)
}

/**
 * Where `place`'s rule runs, as `content.ts` draws it: from its left end
 * to its right along one line across the page, as long as the box is wide.
 * Any other line is refused, naming the place.
 */
function ruleOf(place: SigningPlace, { x1, y1, x2, y2 }: DrawnRule): { readonly left: number; readonly foot: number } {
  const refused = (message: string): RenderRefusal => new RenderRefusal('unsupported', `the rule of the signing place ${place.id} ${message}`, place.id)
  if (!finite(x1) || !finite(y1) || !finite(x2) || !finite(y2))
    throw refused(`runs from ${String(x1)}, ${String(y1)} to ${String(x2)}, ${String(y2)}, which is no line on the page`)
  if (y2 !== y1) throw refused(`slopes from ${y1} to ${y2} pt down the page, and a place's rule runs along its box's foot`)
  const length = x2 - x1
  if (Math.abs(length - place.width) > RULE_TOLERANCE) throw refused(`is ${Math.round(length * 100) / 100} pt long, and its box ${place.width} pt wide`)
  return { left: x1, foot: y1 }
}

/** Whether one end of a rule, as pdfmake holds it, is a number on the page. */
function finite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}
