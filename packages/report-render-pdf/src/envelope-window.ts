import type { Content } from 'pdfmake/interfaces.js'
import { addressWindow, RenderRefusal, type Block, type ResolvedDocument } from '@formancy/report-runtime'
import { newBuild } from './build.js'
import { contentOf } from './content.js'
import { defaultStyle, type Drawn } from './definition.js'
import type { Engine } from './engine.js'
import type { RenderFonts } from './host-fonts.js'
import { measure, SENTINEL_ROOM } from './measure.js'

/**
 * The row with the address in an envelope's window (0141) put at its
 * height on page 1. pdfmake lays the body out from its top, and has no row
 * that stands at a height of the paper but one drawn free of everything
 * else, which what follows would be printed over. So the height is made of
 * white: what stands over the row is measured, and a spacer of the rest
 * takes the place of the white the report has there; and one under the row
 * keeps what follows below all the window may show.
 *
 * Which row it is, and the heights, are the runtime's (`addressWindow`),
 * as the Word writer has them. What only a layout knows is refused here:
 * something over the row that ends past where it begins, which would be
 * printed over the address or push it out of the window, and an address
 * taller than the window shows. A label of the runtime's own, a preview's
 * or a copy's, is no part of the report: a page that prints without it is
 * not refused for it, and its address stands lower by what is missing.
 */

/** How far two heights measured in one layout may differ and be the same, in points. */
const ROUNDING = 0.01

/** `document` with its row in an envelope's window at its height, under a page 1 whose body begins `bodyTop` points down the paper; `document` itself where it has none. */
export async function placeAddress(engine: Engine, document: ResolvedDocument, checked: Drawn, fonts: RenderFonts, bodyTop: number): Promise<ResolvedDocument> {
  const window = addressWindow(document)
  if (window === undefined) return document
  const { row, index, column, over, top, bottom, clear, label } = window
  const subject = row.id ?? `body[${index}]`
  const refusal = (message: string): RenderRefusal => new RenderRefusal('content-too-large', message, subject)
  const { page } = checked
  const build = newBuild('measure', checked, fonts)
  const stack = (blocks: readonly Block[]): Content => ({ stack: contentOf(blocks, build, page.width) })
  // The address by itself is a row of its own with nothing in the other columns: at the width its column has.
  const address = { ...row, columns: row.columns.map((slot, at) => (at === column ? slot : { ...slot, blocks: [] })) }
  const items = [stack(over), stack([address]), stack([row]), ...(label === undefined ? [] : [stack([label])])]
  const { heights } = await measure(
    engine,
    {
      width: page.paperWidth,
      height: items.length * page.paperHeight + SENTINEL_ROOM * (items.length + 2),
      left: page.margins.left,
      right: page.margins.right,
    },
    items,
    { defaultStyle: defaultStyle(fonts), images: build.images },
    () => refusal("what stands over the address in an envelope's window, or the row it is in, is taller than a page"),
    build,
    fonts.engine,
  )
  const [above, own, whole, labelled = 0] = heights as [number, number, number, number?]
  const free = top - (bodyTop + above)
  if (free + labelled < -ROUNDING)
    throw refusal(`what stands over the address ends ${mm(bodyTop + above)} mm down the page, and an envelope's window shows the address from ${mm(top)} mm on`)
  if (own > bottom - top + ROUNDING) throw refusal(`the address is ${mm(own)} mm tall, and an envelope's window always shows ${mm(bottom - top)} mm of it`)
  return { ...document, body: [...over, ...white(free), row, ...white(clear - top - whole), ...document.body.slice(index + 1)] }
}

/** A spacer `height` tall, the renderer's own, or none where there is none to make. */
const white = (height: number): readonly Block[] => (height > ROUNDING ? [{ kind: 'spacer', height }] : [])

/** Points as millimetres to a tenth, as the window is measured. */
const mm = (points: number): string => ((points * 25.4) / 72).toFixed(1)
