import { near } from './check-chart-read.js'
import type { Page } from './check-page.js'
import type { PlacedChart } from './drawings.js'
import { normalise, type ExpectedChart } from './fixture.js'
import type { PdfTextItem } from './read-pdf.js'

/**
 * A category's name that a bar or a line chart breaks over lines (0140),
 * read as the one word it is: its lines, each a run of its own to PDF.js,
 * put together where they are what a reader takes for one name -- in one
 * face, one under another by no more than half a line, centred on one
 * middle, and in their order the name's own words, all of them and none
 * twice. Lines that are anything else stay the runs they are, and the
 * checks say of each that it is none of the chart's words.
 */

/** Of a line's height: how far under one line of a name the next may begin. */
const LEADING = 0.5

const middle = ({ x, width }: PdfTextItem): number => x + width / 2

/** Whether `next` is the line under `line` of one name. */
const under = (line: PdfTextItem, next: PdfTextItem): boolean =>
  next.font === line.font &&
  next.angle === line.angle &&
  near(next.height, line.height) &&
  near(middle(next), middle(line)) &&
  next.top >= line.bottom - 0.1 &&
  next.top - line.bottom <= LEADING * line.height

/** The runs of `items` that say `name` over two lines or more, from the first; none where it stands on one, or nowhere. */
function linesOf(items: readonly PdfTextItem[], name: string): readonly PdfTextItem[] {
  const from = (rest: string, over: PdfTextItem | undefined): readonly PdfTextItem[] | undefined => {
    for (const item of items) {
      if (over !== undefined && !under(over, item)) continue
      const text = normalise(item.text)
      if (text === '' || text === name) continue
      if (rest === text) return over === undefined ? undefined : [item]
      if (!rest.startsWith(`${text} `)) continue
      const after = from(rest.slice(text.length + 1), item)
      if (after !== undefined) return [item, ...after]
    }
    return undefined
  }
  return from(name, undefined) ?? []
}

/** `lines` as the one run a reader takes them for, in the box around them. */
function whole(lines: readonly PdfTextItem[], name: string): PdfTextItem {
  const [first] = lines as readonly [PdfTextItem]
  const [x, right] = [Math.min(...lines.map((line) => line.x)), Math.max(...lines.map((line) => line.x + line.width))]
  const [top, bottom] = [first.top, lines.at(-1)!.bottom]
  return { ...first, text: name, x, width: right - x, top, bottom, height: bottom - top }
}

const inside = (item: PdfTextItem, { box }: PlacedChart): boolean =>
  middle(item) >= box.x && middle(item) <= box.x + box.width && item.top >= box.top && item.bottom <= box.bottom + 1

/** `pages` with each name a chart of `charts` breaks over lines as one run, where its first line stands. */
export function withWholeNames(pages: readonly Page[], charts: readonly ExpectedChart[]): readonly Page[] {
  return pages.map((each) => {
    let { items } = each.page
    for (const placed of each.charts) {
      const names = charts.find(({ id }) => id === placed.id)?.categories ?? []
      for (const name of names.map(normalise).filter((label) => label.includes(' '))) {
        const lines = linesOf(
          items.filter((item) => inside(item, placed)),
          name,
        )
        if (lines.length === 0) continue
        items = items.flatMap((item) => (item === lines[0] ? [whole(lines, name)] : lines.includes(item) ? [] : [item]))
      }
    }
    return items === each.page.items ? each : { ...each, page: { ...each.page, items } }
  })
}
