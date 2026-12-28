/**
 * How wide the words on the page are (0138), read from what PDF.js laid over
 * it: what a column needs for its words to stand on one line, and for none
 * of them to be broken.
 */
import { ptToMm } from '@formancy/report-spec'
import type { PrintedWidth } from '@formancy/report-builder-core'
import type { Rect } from './page-places.js'
import type { Loaded } from './paper-page.js'

/** A piece of a line as it is printed on a page, in points: its middle, how wide it is and what it says. */
export interface Said {
  readonly page: number
  readonly x: number
  readonly y: number
  readonly width: number
  readonly text: string
}

/** What a word that just fits is given more, in points: a line as wide as its column breaks. */
const SLACK = 3
/** How much of the last line of a broken text is taken to be filled. */
const LAST = 0.7

/** Every piece of a line on `paper`, drawn at `scale`; none where nothing is laid over the pages yet. */
export function saidOn(paper: HTMLElement | null, scale: number): readonly Said[] {
  return [...(paper?.querySelectorAll<HTMLElement>('[data-page]') ?? [])].flatMap((sheet) => {
    const corner = sheet.getBoundingClientRect()
    const page = Number(sheet.dataset['page'])
    return [...sheet.querySelectorAll<HTMLElement>('.paper-text span')].flatMap((line): Said[] => {
      const box = line.getBoundingClientRect()
      const [x, y] = [(box.left + box.width / 2 - corner.left) / scale, (box.top + box.height / 2 - corner.top) / scale]
      return line.textContent === '' ? [] : [{ page, x, y, width: box.width / scale, text: line.textContent }]
    })
  })
}

/** How wide the widest word is in `at` on `page`, in points, by the share of its line it takes; 0 where none is found. A no-break space ends no word. */
export function widestIn(said: readonly Said[], page: number, { left, top, width, height }: Rect): number {
  return said.reduce((most, each) => {
    if (each.page !== page || each.x < left || each.x > left + width || each.y < top || each.y > top + height) return most
    const longest = Math.max(...each.text.split(/[ \t\n]+/).map((word) => word.length))
    return Math.max(most, (each.width * Math.min(longest + 1, each.text.length)) / each.text.length)
  }, 0)
}

/** How wide each text that drew on one page is, by its component's id; `roomOf` says how wide the column is that it is printed in. */
export function measuredOf({ boxes, texts }: Loaded, said: readonly Said[], roomOf: (id: string) => number): Readonly<Record<string, PrintedWidth>> {
  const ids = [...new Set(texts.map(({ component }) => component))]
  return Object.fromEntries(
    ids.flatMap((id): [string, PrintedWidth][] => {
      const [own, ...more] = boxes.filter(({ subject }) => 'component' in subject && subject.component === id)
      if (own === undefined || more.length > 0) return []
      const word = widestIn(said, own.page, own.box)
      const lines = texts.filter(({ component }) => component === id).reduce((sum, text) => sum + text.lines.length, 0)
      // A line that had room for another word was ended on purpose.
      const broken = lines > 1 && ptToMm(roomOf(id) - own.box.width - word) < 1
      const line = own.box.width * (broken ? lines - 1 + LAST : 1) + SLACK
      return [[id, { line, ...(word === 0 ? {} : { word: word + SLACK }) }]]
    }),
  )
}
