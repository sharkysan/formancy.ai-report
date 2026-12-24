import { RenderRefusal, type BaselineShift } from '@formancy/report-runtime'
import type { LineAlign } from './lines.js'

/**
 * Where each paragraph stands on the pages, and how it is set (0122): what
 * a page needs to set the same words in the same place, in the face, at the
 * size and in the colour they print in, and to break their lines with
 * `paragraphLines` (0121).
 *
 * Read as a box is (0102, `boxes.ts`), from the lines pdfmake drew and
 * never worked out again: a line knows the width it had, where it stands
 * and the words on it, and each word the face PDFKit opened for it, its
 * size and its colour. A node that prints a component's paragraph says so
 * as it is built (`PARAGRAPH`, `content.ts`); marked for boxes, each of its
 * runs is given its place in it, which pdfmake copies onto every word.
 *
 * A face is named by its PostScript name, which no two faces of a render
 * share (`face-identity.ts`), and handed over once, in the very bytes the
 * PDF embeds a subset of: Roboto's own, a host's without its layout
 * tables. A page that loads those measures and draws what prints.
 */

/** The property a paragraph's node carries as it is built: that its runs are a paragraph's, in order. */
export const PARAGRAPH = 'reportParagraph'

/** The properties a paragraph's run carries, where boxes are asked for: which paragraph of the render, whose component, and which run of it. */
export const RUN_MARK = 'reportRun'

export interface RunMark {
  readonly paragraph: ParagraphMark
  readonly run: number
}

/** A paragraph of a definition: one object a node, so that two that print one component are told apart. */
export interface ParagraphMark {
  readonly component: string
  readonly runs: number
}

/** How a run of a paragraph prints: the face by its PostScript name, its size in points as it prints, its colour, and whether it is set below or above the line. */
export interface DrawnRun {
  readonly face: string
  readonly size: number
  readonly color: string
  readonly baseline?: BaselineShift
}

/** A line of a paragraph on a page, in points from the page's top: its top, how tall it is, and how far below its top its baseline stands. */
export interface DrawnLine {
  readonly top: number
  readonly height: number
  readonly baseline: number
}

/** A component's paragraph as it stands on one page, in points from the page's top-left corner. */
export interface DrawnText {
  readonly component: string
  readonly page: number
  /** Where a line of it may start, and how wide it may be. */
  readonly left: number
  readonly width: number
  readonly align: LineAlign
  /** How many of its lines stand on pages before this one. */
  readonly before: number
  readonly lines: readonly DrawnLine[]
  /** Each of the paragraph's runs, in its order: one that prints nothing on the page too. */
  readonly runs: readonly DrawnRun[]
}

/** A face a text prints in: its units to the em, and the bytes the PDF embeds a subset of. */
export interface DrawnFace {
  readonly unitsPerEm: number
  readonly bytes: Uint8Array
}

/** What a render says of its paragraphs: each on each page it stands on, and the faces they print in, by PostScript name. */
export interface DrawnTexts {
  readonly texts: readonly DrawnText[]
  readonly faces: ReadonlyMap<string, DrawnFace>
}

type Node = Record<string, unknown>
const isNode = (value: unknown): value is Node => typeof value === 'object' && value !== null && !Array.isArray(value)

/** Gives each of a paragraph's runs its place in it, in place, as `boxes.ts` marks them. */
export function markParagraph(runs: readonly unknown[], component: string): void {
  const paragraph: ParagraphMark = { component, runs: runs.length }
  runs.forEach((node, run) => {
    if (isNode(node)) node[RUN_MARK] = { paragraph, run } satisfies RunMark
  })
}

/** A line as pdfmake 0.3.11 draws it, and a word of it with the face PDFKit opened, as far as a text is read from them (`pdfmake.test.ts`). */
interface LaidLine {
  readonly x: number
  readonly y: number
  readonly maxWidth: number
  readonly inlines: readonly LaidWord[]
  getWidth(): number
  getHeight(): number
  getAscenderHeight(): number
}

interface LaidWord {
  readonly alignment: LineAlign
  readonly fontSize: number
  readonly color: string
  readonly sub?: boolean
  readonly sup?: boolean
  readonly font: { readonly font: { readonly postscriptName: string; readonly unitsPerEm: number; readonly stream: { readonly buffer: Uint8Array } } }
  readonly [RUN_MARK]?: RunMark
}

/** How far into its room a line of `wide` stands. */
const indentOf = (align: LineAlign, room: number, wide: number): number => (align === 'left' ? 0 : align === 'right' ? room - wide : (room - wide) / 2)

/** Each paragraph marked by `markParagraph`, on each page pdfmake drew it on into `document`, by page and then in the order it was drawn. */
export function readTexts(document: object): DrawnTexts {
  const pages = Reflect.get(document, '_pdfMakePages') as readonly { readonly items: readonly { readonly type: string; readonly item: LaidLine }[] }[]
  const faces = new Map<string, DrawnFace>()
  const looks = new Map<ParagraphMark, Map<number, DrawnRun>>()
  const drawn = new Map<ParagraphMark, Map<number, LaidLine[]>>()
  for (const [index, { items }] of pages.entries()) {
    for (const { type, item } of items) {
      const mark = type === 'line' ? item.inlines[0]?.[RUN_MARK] : undefined
      if (mark === undefined) continue
      const { paragraph } = mark
      const look = looks.get(paragraph) ?? new Map<number, DrawnRun>()
      looks.set(paragraph, look)
      for (const word of item.inlines) {
        const { postscriptName: face, unitsPerEm, stream } = word.font.font
        if (!faces.has(face)) faces.set(face, { unitsPerEm, bytes: stream.buffer })
        const run = (word[RUN_MARK] as RunMark).run
        if (!look.has(run)) look.set(run, { face, size: word.fontSize, color: word.color, ...shiftOf(word) })
      }
      const on = drawn.get(paragraph) ?? new Map<number, LaidLine[]>()
      drawn.set(paragraph, on)
      on.set(index + 1, [...(on.get(index + 1) ?? []), item])
    }
  }
  const texts = [...drawn].flatMap(([paragraph, on]) => {
    const look = looks.get(paragraph)
    const runs = Array.from({ length: paragraph.runs }, (_, run) => look?.get(run)).filter((run) => run !== undefined)
    // A run pdfmake drew no word of would give every run after it another's face.
    if (runs.length !== paragraph.runs)
      throw new RenderRefusal(
        'unsupported',
        `pdfmake drew ${runs.length} of the ${paragraph.runs} runs of ${paragraph.component}, and how a text is set is never reported at a guess`,
        paragraph.component,
      )
    let before = 0
    return [...on].map(([page, lines]): DrawnText => {
      const [first] = lines as [LaidLine]
      const align = first.inlines[0]!.alignment
      const text: DrawnText = {
        component: paragraph.component,
        page,
        left: first.x - indentOf(align, first.maxWidth, first.getWidth()),
        width: first.maxWidth,
        align,
        before,
        lines: lines.map((line) => ({ top: line.y, height: line.getHeight(), baseline: line.getAscenderHeight() })),
        runs,
      }
      before += lines.length
      return text
    })
  })
  return { texts: texts.sort((a, b) => a.page - b.page), faces }
}

const shiftOf = ({ sub, sup }: LaidWord): { readonly baseline?: BaselineShift } =>
  sub === true ? { baseline: 'subscript' } : sup === true ? { baseline: 'superscript' } : {}
