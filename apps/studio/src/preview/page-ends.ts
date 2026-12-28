/**
 * Where a page ends because somebody put an end there (0139). A print has
 * no ink for it, and whoever looks for "New page" on the paper found
 * nothing to press or to pull: it is given a box of its own, under what is
 * printed last before it, which the page's tools take for any other.
 */
import type { PageBlock } from '@formancy/report-builder-core'
import type { DrawnBox } from '@formancy/report-render-pdf/browser'
import { spansOf } from './page-places.js'
import type { Rect, Sheet, Whites } from './page-places.js'

/** How far under the last thing on its page an end is drawn, and how tall it is, in points. */
const [UNDER, TALL] = [6, 15]

export interface PageEnd {
  readonly key: string
  readonly page: number
  readonly box: Rect
}

/** Where each of `ends`, by the keys of their blocks, is drawn on the paper; none for one with nothing printed before it. */
export function endsOn(
  {
    blocks,
    whites,
    sheet,
    ends,
  }: { readonly blocks: readonly PageBlock[]; readonly whites: Whites; readonly sheet: Sheet; readonly ends: ReadonlySet<string> },
  boxes: readonly DrawnBox[],
): readonly PageEnd[] {
  if (ends.size === 0) return []
  const spans = spansOf(blocks, boxes, sheet, whites)
  return blocks.flatMap(({ key }, at): PageEnd[] => {
    if (!ends.has(key)) return []
    const over = blocks.slice(0, at).findLast((block) => spans.has(block.key))
    const foot = over === undefined ? undefined : spans.get(over.key)?.to
    if (foot === undefined) return []
    // On a page that is full it stands in the margin under it.
    const top = Math.min(foot.bottom + UNDER, sheet.height - TALL - 4)
    const { left, right } = sheet.margins
    return [{ key, page: foot.page, box: { left, top, width: sheet.width - left - right, height: TALL } }]
  })
}

/** `boxes` with one for each of `ends`, as though it had been printed. */
export const withEnds = (boxes: readonly DrawnBox[], ends: readonly PageEnd[]): readonly DrawnBox[] =>
  ends.length === 0 ? boxes : [...boxes, ...ends.map(({ key, page, box }) => ({ subject: { component: key }, page, depth: 0, box }))]
