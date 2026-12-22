/**
 * A signing place (0071): where it may stand, its signer and mark, the
 * least its box may be, what its caption may read, and how many a report
 * holds. Its box is held to the page by the components' own rule, as a
 * rectangle's is; an e-invoice's refusal of a place is
 * `validate-e-invoice-report.ts`'s, which reads every place this counts.
 */
import { blankText } from './blank.js'
import { fieldKey, oneOf } from './check.js'
import type { ComponentBase } from './components.js'
import type { RegionName } from './definition.js'
import { MAX_SIGNING_PLACES, MIN_SIGNING_PLACE } from './limits.js'
import { at } from './pointer.js'
import { SIGNING_MARKS } from './signing-place.js'
import type { SigningPlaceComponent } from './signing-place.js'
import type { Ctx } from './validate-context.js'
import { readInlines } from './validate-inline.js'
import type { Inline } from './values.js'

export const SIGNING_PLACE_REQUIRED = ['signer', 'mark', 'width', 'height', 'caption'] as const

/** The regions drawn on every page, or on page 1 before the pages are counted: a place there is no one place on one page. */
const PAGE_REGIONS: readonly RegionName[] = ['pageHeader', 'pageFooter', 'firstPageHeader']

/** A side of the box, already held to the page, held to `MIN_SIGNING_PLACE`. */
function atLeast(c: Ctx, length: number | undefined, path: string): number | undefined {
  if (length === undefined || length >= MIN_SIGNING_PLACE) return length
  c.f.report(path, 'out-of-range', `a signing place's box is at least ${MIN_SIGNING_PLACE} points a side, room for a mark, and this is ${length}`)
  return undefined
}

/**
 * Whether a caption written in literal runs alone prints nothing, by
 * `blankText`, reported at `path` when it does (0100). A caption that
 * reads a field or a parameter is the data's, which a final render holds
 * once it is read; one of no runs is `too-few`'s.
 */
function writtenBlank(c: Ctx, caption: readonly Inline[], path: string): boolean {
  const written = caption.length > 0 && caption.every((run) => run.kind === 'text')
  if (!written || !blankText(caption.map((run) => (run.kind === 'text' ? run.text : '')).join(''))) return false
  c.f.report(
    path,
    'blank-caption',
    'its caption prints nothing but white space and characters that show as nothing, so nothing under its rule says who signs or dates there',
  )
  return true
}

/** A place, counted against `MAX_SIGNING_PLACES` wherever it stands, and reported where it may not. */
function count(c: Ctx, path: string, region: RegionName): void {
  c.signingPlaces.push(path)
  if (c.signingPlaces.length > MAX_SIGNING_PLACES)
    c.f.report(
      path,
      'too-many',
      `a report holds at most ${MAX_SIGNING_PLACES} signing places, counting those inside containers, and this is place ${c.signingPlaces.length}`,
    )
  if (PAGE_REGIONS.includes(region))
    c.f.report(
      path,
      'misplaced-signing-place',
      `the ${region} prints on every page, or on page 1 before the pages are counted, so a signing place there is no one place; it stands where it prints once`,
    )
}

export function readSigningPlace(
  c: Ctx,
  o: Record<string, unknown>,
  path: string,
  region: RegionName,
  base: ComponentBase | undefined,
  box: { readonly width: number | undefined; readonly height: number | undefined },
): SigningPlaceComponent | undefined {
  count(c, path, region)
  const signer = fieldKey(c.f, o.signer, at(path, 'signer'))
  const mark = oneOf(c.f, o.mark, at(path, 'mark'), SIGNING_MARKS)
  const width = atLeast(c, box.width, at(path, 'width'))
  const height = atLeast(c, box.height, at(path, 'height'))
  const caption = readInlines(c, o.caption, at(path, 'caption'), { region, reads: 'report', caption: true }, 1)
  const blank = caption !== undefined && writtenBlank(c, caption, at(path, 'caption'))
  if (base === undefined || signer === undefined || mark === undefined || width === undefined || height === undefined || caption === undefined || blank)
    return undefined
  return { ...base, kind: 'signingPlace', signer, mark, width, height, caption }
}

/** Reports every place in a report that carries an e-invoice, which none of its parties signs (0071). */
export function checkNoSigningPlace(c: Ctx): void {
  for (const place of c.signingPlaces) {
    c.f.report(
      place,
      'signing-place-in-e-invoice',
      'an invoice is signed by none of its parties, so a report that carries an e-invoice holds no signing place; a report that carries none may',
    )
  }
}
