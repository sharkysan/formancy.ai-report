import { RenderRefusal } from '@formancy/report-runtime'
import { markParagraph, PARAGRAPH, type DrawnTexts } from './texts.js'

/**
 * Where each component landed (0102), read as a signing place is (0071,
 * `places.ts`): from the pages pdfmake drew, never from where its hook says
 * a node starts, which inside a kept block is where the block starts.
 *
 * As it is built, the node that draws a block carries the component it
 * prints (`SUBJECT`, `content.ts`), and after it, outward, every section
 * with no frame it stands in, which prints nothing of its own and flows as
 * its blocks; a table's cell carries its column too (`table.ts`), and the
 * QR-bill's slip its part (`definition.ts`): pdfmake reads no such
 * property. Asked for boxes, the final pass's definition is
 * walked once before pdfmake lays it out (`markBoxes`): every word, image,
 * SVG and vector a node draws is given the subjects whose nodes enclose it,
 * the innermost first (`BOX_MARK`) -- a word through its run, whose own
 * properties pdfmake copies onto every word it breaks it into, and a text
 * of one string made one run for it; an image, an SVG and a vector each on
 * itself, which pdfmake copies with it wherever it moves it
 * (`pdfmake.test.ts` pins both). Nothing marked is printed: the PDF is the
 * one `renderPdf` draws (`boxes-drawn.test.ts`). Once the PDF is written, every
 * page is read (`readBoxes`): a subject's box on a page is the smallest
 * rectangle around everything it and the subjects inside it drew there --
 * a word's line's height and its own width, an image's and an SVG's box, a
 * vector's extent with half its stroke -- and its depth how many subjects
 * enclose it. A mark on an item it cannot measure is refused, never
 * reported at a guess.
 *
 * What pdfmake draws on its own carries no mark: a table's rules and
 * fills, a framed section's frame and fill. A subject is found only where
 * it drew something: an empty paragraph, a spacer and a page break have no
 * box.
 */

/** What a box is the drawing of: a component, one column of a table, or the QR-bill's slip. */
export type BoxSubject = { readonly component: string; readonly column?: string } | { readonly part: 'paymentPart' }

/** Where a subject drew on one page, from 1: the rectangle around everything it drew there, in points from the page's top-left corner, and how many subjects enclose it. */
export interface DrawnBox {
  readonly subject: BoxSubject
  readonly page: number
  readonly depth: number
  readonly box: { readonly left: number; readonly top: number; readonly width: number; readonly height: number }
}

/** What `renderPdfWithBoxes` gives: the PDF `renderPdf` gives, where each subject landed on it, and where each paragraph stands and how it is set (0122). */
export interface PdfWithBoxes extends DrawnTexts {
  readonly pdf: Uint8Array
  readonly boxes: readonly DrawnBox[]
}

/** The property a node carries, as it is built, for the subject it draws. */
export const SUBJECT = 'reportSubject'

/** The property a drawn word, image, SVG or vector carries, where boxes are asked for: the subjects whose nodes enclose it, the innermost first. */
export const BOX_MARK = 'reportBoxes'

type Chain = readonly BoxSubject[]
type Node = Record<string, unknown>

const isNode = (value: unknown): value is Node => typeof value === 'object' && value !== null && !Array.isArray(value)

/**
 * Marks, in place, everything `content` draws with the subjects whose
 * nodes enclose it, `outer` around them all: in place, because what checks
 * a render's words holds the very nodes pdfmake measures.
 */
export function markBoxes(content: unknown, outer: Chain = []): void {
  if (Array.isArray(content)) {
    for (const each of content) markBoxes(each, outer)
    return
  }
  if (!isNode(content)) return
  const own = content[SUBJECT] as BoxSubject | readonly BoxSubject[] | undefined
  const chain = own === undefined ? outer : [...(Array.isArray(own) ? (own as readonly BoxSubject[]) : [own as BoxSubject]), ...outer]
  const text = content['text']
  if (chain.length > 0) {
    if (typeof text === 'string' && text !== '') content['text'] = [{ text, [BOX_MARK]: chain }]
    else if (Array.isArray(text)) markRuns(text, chain)
    const [nearest] = chain
    if (content[PARAGRAPH] === true && Array.isArray(text) && nearest !== undefined && 'component' in nearest) markParagraph(text, nearest.component)
    if ('image' in content || 'svg' in content) content[BOX_MARK] = chain
    const canvas = content['canvas']
    if (Array.isArray(canvas)) for (const vector of canvas) if (isNode(vector)) vector[BOX_MARK] = chain
  }
  markBoxes(content['stack'], chain)
  markBoxes(content['columns'], chain)
  const table = content['table']
  if (isNode(table) && Array.isArray(table['body'])) for (const row of table['body']) markBoxes(row, chain)
}

/** Marks a text's runs, in place: a run of a plain string made one that carries the mark, which pdfmake copies onto every word of it. */
function markRuns(runs: unknown[], chain: Chain): void {
  runs.forEach((run, index) => {
    if (typeof run === 'string') {
      if (run !== '') runs[index] = { text: run, [BOX_MARK]: chain }
    } else if (isNode(run)) {
      run[BOX_MARK] = chain
      if (Array.isArray(run['text'])) markRuns(run['text'], chain)
    }
  })
}

interface Extent {
  readonly left: number
  readonly top: number
  readonly right: number
  readonly bottom: number
}

/** A page as pdfmake 0.3.11 hands it to PDFKit's document, as far as a box is read from it. */
interface DrawnPage {
  readonly items: readonly { readonly type: string; readonly item: Node }[]
}

const isPages = (value: unknown): value is readonly DrawnPage[] => Array.isArray(value)

/** A subject's key among a page's boxes. */
const keyOf = (subject: BoxSubject): string =>
  JSON.stringify('part' in subject ? ['part', subject.part] : ['component', subject.component, subject.column ?? null])

/**
 * Where each subject marked by `markBoxes` landed on the pages pdfmake drew
 * into `document`: a box for each page it drew on, by page, then depth,
 * then top, then left.
 */
export function readBoxes(document: object): DrawnBox[] {
  const pages: unknown = Reflect.get(document, '_pdfMakePages')
  if (!isPages(pages)) throw new RenderRefusal('unsupported', 'pdfmake handed over no pages to read where each component landed')
  const found = new Map<string, { subject: BoxSubject; page: number; depth: number; extent: Extent }>()
  const add = (page: number, mark: unknown, extent: Extent): void => {
    const chain = mark as Chain
    chain.forEach((subject, index) => {
      const key = `${page} ${keyOf(subject)}`
      const was = found.get(key)
      found.set(key, {
        subject,
        page,
        depth: chain.length - 1 - index,
        extent:
          was === undefined
            ? extent
            : {
                left: Math.min(was.extent.left, extent.left),
                top: Math.min(was.extent.top, extent.top),
                right: Math.max(was.extent.right, extent.right),
                bottom: Math.max(was.extent.bottom, extent.bottom),
              },
      })
    })
  }
  pages.forEach((page, index) => {
    for (const { type, item } of page.items) {
      if (type === 'line') {
        for (const word of wordsOf(item)) add(index + 1, word.mark, word.extent)
      } else if (item[BOX_MARK] !== undefined) {
        add(index + 1, item[BOX_MARK], extentOf(type, item))
      }
    }
  })
  return [...found.values()]
    .map(({ subject, page, depth, extent }) => ({
      subject,
      page,
      depth,
      box: { left: extent.left, top: extent.top, width: extent.right - extent.left, height: extent.bottom - extent.top },
    }))
    .sort((a, b) => a.page - b.page || a.depth - b.depth || a.box.top - b.box.top || a.box.left - b.box.left)
}

/** The marked words of a line pdfmake drew: each its own width from where the line places it, and the line's height from the line's top. */
function wordsOf(line: Node): { readonly mark: unknown; readonly extent: Extent }[] {
  const inlines = line['inlines']
  if (!Array.isArray(inlines)) return []
  const marked = inlines.filter((inline): inline is Node => isNode(inline) && inline[BOX_MARK] !== undefined)
  if (marked.length === 0) return []
  const height = Math.max(0, ...inlines.map((inline: Node) => (typeof inline['height'] === 'number' ? inline['height'] : 0)))
  const x = measured(line['x'] ?? 0, 'a line')
  const y = measured(line['y'] ?? 0, 'a line')
  return marked.map((inline) => {
    const left = x + measured(inline['x'], 'a word')
    return { mark: inline[BOX_MARK], extent: { left, top: y, right: left + measured(inline['width'], 'a word'), bottom: y + height } }
  })
}

/** The extent of an image, an SVG or a vector pdfmake drew, as its renderer draws it; anything else marked is refused. */
function extentOf(type: string, item: Node): Extent {
  if (type === 'image' || type === 'svg') {
    const cover = item['cover']
    const [width, height] = isNode(cover) ? [cover['width'], cover['height']] : [item['_width'], item['_height']]
    return box(item['x'], item['y'], width, height, `an ${type}`)
  }
  if (type === 'vector') {
    const half = typeof item['lineWidth'] === 'number' ? item['lineWidth'] / 2 : 0
    const widened = ({ left, top, right, bottom }: Extent): Extent => ({ left: left - half, top: top - half, right: right + half, bottom: bottom + half })
    switch (item['type']) {
      case 'rect':
        return widened(box(item['x'], item['y'], item['w'], item['h'], 'a rectangle'))
      case 'line':
        return widened(
          around([
            [item['x1'], item['y1']],
            [item['x2'], item['y2']],
          ]),
        )
      case 'polyline':
        return widened(around(Array.isArray(item['points']) ? item['points'].map((point: Node) => [point['x'], point['y']]) : []))
      case 'ellipse': {
        const [x, y, r1, r2] = [item['x'], item['y'], item['r1'], item['r2']].map((value) => measured(value, 'an ellipse')) as [number, number, number, number]
        return widened({ left: x - r1, top: y - r2, right: x + r1, bottom: y + r2 })
      }
    }
  }
  throw new RenderRefusal(
    'unsupported',
    `pdfmake drew a marked ${type} ${typeof item['type'] === 'string' ? item['type'] : ''} whose extent is not read, and where a component landed is never reported at a guess`,
  )
}

function box(x: unknown, y: unknown, width: unknown, height: unknown, what: string): Extent {
  const [left, top, across, down] = [x, y, width, height].map((value) => measured(value, what)) as [number, number, number, number]
  return { left, top, right: left + across, bottom: top + down }
}

function around(points: readonly (readonly unknown[])[]): Extent {
  if (points.length === 0)
    throw new RenderRefusal('unsupported', 'pdfmake drew a marked line of no points, and where a component landed is never reported at a guess')
  const xs = points.map(([x]) => measured(x, 'a line'))
  const ys = points.map(([, y]) => measured(y, 'a line'))
  return { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) }
}

/** A number pdfmake placed something by, or a refusal naming `what`. */
function measured(value: unknown, what: string): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  throw new RenderRefusal(
    'unsupported',
    `pdfmake placed ${what} at ${String(value)}, which is no place on the page, and where a component landed is never reported at a guess`,
  )
}

/**
 * The box a point on `page` selects, in points from its top-left corner:
 * of the boxes there that hold it, each widened by `slop` points on every
 * side, the smallest -- the innermost -- and of two as large the one more
 * subjects enclose; undefined where none holds it. A box the play alone
 * reaches is taken only where it lies inside the innermost box that holds
 * the point itself, as a rule inside a frame does: the play is for a
 * click that just misses something thin, and a line beside the one
 * clicked, a little shorter, never takes the click from it.
 */
export function boxAt(boxes: readonly DrawnBox[], page: number, x: number, y: number, slop = 0): DrawnBox | undefined {
  const onPage = boxes.filter((each) => each.page === page)
  const holding = innermost(onPage.filter(({ box }) => holds(box, x, y, 0)))
  return innermost(onPage.filter(({ box }) => holds(box, x, y, slop) && (holding === undefined || inside(box, holding.box))))
}

type Box = DrawnBox['box']

/**
 * How far, in points, an edge may stand past the edge of the box it lies
 * in: a box's width is its right edge less its left, so the edge added
 * back can be a rounding error past where it was read, never more.
 */
const ADDED_BACK = 1e-9

const holds = (box: Box, x: number, y: number, slop: number): boolean =>
  x >= box.left - slop && x <= box.left + box.width + slop && y >= box.top - slop && y <= box.top + box.height + slop

const inside = (inner: Box, outer: Box): boolean =>
  inner.left >= outer.left - ADDED_BACK &&
  inner.top >= outer.top - ADDED_BACK &&
  inner.left + inner.width <= outer.left + outer.width + ADDED_BACK &&
  inner.top + inner.height <= outer.top + outer.height + ADDED_BACK

/** The smallest of `boxes`, and of two as large the one more subjects enclose. */
const innermost = (boxes: readonly DrawnBox[]): DrawnBox | undefined => {
  const area = ({ box }: DrawnBox): number => box.width * box.height
  return boxes.reduce<DrawnBox | undefined>(
    (best, each) => (best === undefined || area(each) < area(best) || (area(each) === area(best) && each.depth > best.depth) ? each : best),
    undefined,
  )
}
