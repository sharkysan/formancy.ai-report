import { RenderRefusal, type SigningMark, type SigningPlace } from '@formancy/report-runtime'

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
 * top the foot less its height. A rule the pages hold other than once is
 * refused, and never reported at a guess.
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

/** What `renderPdfWithPlaces` gives: the PDF `renderPdf` gives, where each place that names a signer landed on it, and the PDF's SHA-256, by report-spec's `assetDigest`. */
export interface PdfWithPlaces {
  readonly pdf: Uint8Array
  readonly places: readonly PlaceOnPage[]
  readonly digest: string
}

/** A page as pdfmake 0.3.11 hands it to PDFKit's document, as far as a place is read from it. */
interface DrawnPage {
  readonly pageSize: { readonly width: number; readonly height: number }
  readonly items: readonly { readonly type: string; readonly item: Readonly<Record<string, unknown>> }[]
}

/** A rule as pdfmake drew it, and the page it drew it on. */
interface DrawnRule {
  readonly page: number
  readonly size: DrawnPage['pageSize']
  readonly x1: number
  readonly x2: number
  readonly y1: number
}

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
        found[mark]?.push({ page: index + 1, size: page.pageSize, x1: Number(item['x1']), x2: Number(item['x2']), y1: Number(item['y1']) })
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
    if (place.signer === undefined) return []
    const [{ page, size, x1, x2, y1 }] = rules as [DrawnRule]
    return [
      {
        id: place.id,
        signer: place.signer,
        mark: place.mark,
        page,
        pageWidth: size.width,
        pageHeight: size.height,
        box: { left: x1, top: y1 - place.height, width: x2 - x1, height: place.height },
      },
    ]
  })
  return landed.sort((a, b) => a.page - b.page || a.box.top - b.box.top || a.box.left - b.box.left)
}
