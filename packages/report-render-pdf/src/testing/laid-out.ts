import type { TDocumentDefinitions } from 'pdfmake/interfaces.js'
import type { Engine } from '../engine.js'
import { paragraphLines, type LineAlign, type ParagraphLine } from '../lines.js'

/**
 * The lines pdfmake laid a render's texts out in, read from the pages it
 * hands PDFKit's document (`_pdfMakePages`, which `pdfmake.test.ts` pins),
 * and beside them what `paragraphLines` says of the same runs at the same
 * width, measured in the very faces pdfmake opened (0121).
 *
 * Each run of a definition is given the number of its text and its own, two
 * properties pdfmake copies onto every word it breaks the run into, as it
 * copies a box's mark (`boxes.ts`). A chart's words are left out: each is
 * placed whole, by the chart's own drawing.
 */

const TEXT = 'testText'
const RUN = 'testRun'

type Node = Record<string, unknown>
const isNode = (value: unknown): value is Node => typeof value === 'object' && value !== null && !Array.isArray(value)

/** A face as PDFKit opened it: its width of a text, and fontkit's font, whose bytes are those the render embeds a subset of. */
export interface PrintedFace {
  widthOfString(text: string, size: number): number
  readonly font: { readonly postscriptName: string; readonly unitsPerEm: number; readonly stream: { readonly buffer: Uint8Array } }
}

interface Word {
  readonly text: string
  readonly x: number
  readonly width: number
  readonly alignment: string
  readonly fontSize: number
  readonly font: PrintedFace
  readonly [TEXT]?: number
  readonly [RUN]?: number
}

interface Drawn {
  readonly x: number
  readonly maxWidth: number
  readonly inlines: readonly Word[]
}

/** One line as compared: what it prints of which run, and where each piece stands, from where its line's text starts on the page. */
export interface ComparedLine {
  readonly pieces: readonly { readonly run: number; readonly text: string; readonly x: number; readonly width: number }[]
  /** Where its text starts, from the start of its paragraph's first line. */
  readonly x: number
}

/** A text of a render: its lines as pdfmake laid them out, once or on each page that repeats them, and as the rule says them. */
export interface LaidOutText {
  readonly runs: readonly string[]
  readonly width: number
  readonly align: LineAlign
  readonly drawn: readonly ComparedLine[]
  readonly said: readonly ComparedLine[]
  readonly lines: readonly ParagraphLine[]
}

/** A width the rule asked for: of a text, in the face and at the size its run prints in. */
export interface AskedWidth {
  readonly text: string
  readonly face: PrintedFace
  readonly size: number
}

/** The texts of a render, collected by the engine `collecting` wraps. */
export class LaidOut {
  private texts: string[][] = []
  private drawn: Drawn[] = []
  /** Every width the rule has asked for, of every render read. */
  readonly asked: AskedWidth[] = []

  /** `real`, its final pass read into this. */
  collecting(real: Engine): Engine {
    return {
      ...real,
      run: (definition, host, finish) => {
        if (finish === undefined) return real.run(definition, host)
        this.texts = []
        this.drawn = []
        this.mark(definition)
        return real.run(definition, host, (document) => {
          for (const page of Reflect.get(document, '_pdfMakePages') as readonly { items: readonly { type: string; item: Drawn }[] }[])
            for (const { type, item } of page.items) if (type === 'line' && item.inlines.some((word) => word[TEXT] !== undefined)) this.drawn.push(item)
          return finish(document)
        })
      },
    }
  }

  private mark(definition: TDocumentDefinitions): void {
    const parts = definition as unknown as Node
    this.walk(parts['content'])
    for (const key of ['header', 'footer', 'background']) {
      const part = parts[key]
      if (typeof part !== 'function') this.walk(part)
      else
        parts[key] = (...of: unknown[]): unknown => {
          const drawn: unknown = (part as (...of: unknown[]) => unknown)(...of)
          this.walk(drawn)
          return drawn
        }
    }
  }

  private walk(content: unknown): void {
    if (Array.isArray(content)) {
      for (const each of content) this.walk(each)
      return
    }
    if (!isNode(content)) return
    const text = content['text']
    // A chart's word is placed whole, and never broken (`chart-content.ts`).
    if ((typeof text === 'string' || Array.isArray(text)) && content['noWrap'] !== true) {
      const runs: unknown[] = typeof text === 'string' ? [text] : text
      const index = this.texts.length
      const marked = runs.map((run, at) => {
        const node: Node = isNode(run) ? run : { text: run }
        if (typeof node['text'] !== 'string') throw new Error('a run within a run, which no text of the renderer holds')
        return { ...node, [TEXT]: index, [RUN]: at }
      })
      this.texts.push(marked.map((run) => (run as unknown as { text: string }).text))
      content['text'] = marked
    }
    this.walk(content['stack'])
    this.walk(content['columns'])
    const table = content['table']
    if (isNode(table) && Array.isArray(table['body'])) for (const row of table['body']) this.walk(row)
  }

  /** Every text the render laid out, in the order they were built; one pdfmake laid out nowhere is left out. */
  read(): LaidOutText[] {
    const lines = new Map<number, Drawn[]>()
    for (const line of this.drawn) {
      const index = line.inlines[0]![TEXT]!
      lines.set(index, [...(lines.get(index) ?? []), line])
    }
    return [...lines].map(([index, drawn]) => {
      const runs = this.texts[index]!
      const words = drawn.flatMap((line) => line.inlines)
      const faces = runs.map((_, run) => words.find((word) => word[RUN] === run)!)
      const { maxWidth: width } = drawn[0]!
      const align = drawn[0]!.inlines[0]!.alignment as LineAlign
      const said = paragraphLines(
        runs.map((text) => ({ text })),
        width,
        align,
        (text, run) => {
          const { font: face, fontSize: size } = faces[run]!
          this.asked.push({ text, face, size })
          return face.widthOfString(text, size)
        },
      )
      return {
        runs,
        width,
        align,
        lines: said,
        drawn: drawn.map((line) => ({
          x: line.x - drawn[0]!.x,
          pieces: line.inlines.flatMap((word) => (word.text === '' ? [] : [{ run: word[RUN]!, text: word.text, x: word.x, width: word.width }])),
        })),
        said: said.map((line) => ({
          x: line.x - said[0]!.x,
          pieces: line.pieces.map(({ run, text, x, width: own }) => ({ run, text, x: x - line.x, width: own })),
        })),
      }
    })
  }
}
