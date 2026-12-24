/**
 * Text as wide as the PDF prints it, measured by a browser's canvas (0121).
 *
 * A width of PDFKit 0.19.1's is a whole number of the font's own units, the
 * advances of its glyphs together, brought to the size. So the canvas is
 * asked at a size at which a unit is a pixel, a half or a quarter of one,
 * which no browser rounds, Firefox keeping a width in sixtieths; and what it
 * answers is taken to the nearest unit. Chromium, Firefox and WebKit then
 * give the very number PDFKit does, and a line that is full to the point is
 * full in all four. Asked at the size the text prints at, each answers a
 * little otherwise. Of a font of more than 4096 units to the em, of which
 * none is known here, Firefox is a unit out in a long word.
 *
 * PDFKit lays a text out in parts, each up to a space and with it, so that
 * no letter is kerned against the one across a space; the parts are
 * measured the same way.
 *
 * Two texts are measured otherwise, by a few hundredths of the size, since
 * fontkit kerns there and no browser does: a word that goes from one script
 * to another with no space between, a Greek name after a Latin one, at the
 * change; and a capital before a soft hyphen, which the PDF never prints.
 *
 * It imports nothing, and reads no document: the context, and the faces the
 * page has loaded, are its caller's. `lines-in-browsers.test.ts` holds it
 * to PDFKit in all three.
 */

/** A canvas's 2D context, as far as a width is read from it. */
export interface MeasuringContext {
  font: string
  fontKerning: string
  textRendering: string
  measureText(text: string): { readonly width: number }
}

/** The face a run prints in, as the page has loaded it. */
export interface CanvasFace {
  /** The family the page's `@font-face` names: of the font's own bytes, or a host's as the renderer embeds them (`withoutLayoutTables`). A family the page has not loaded is measured in another, and nothing says so. */
  readonly family: string
  readonly bold: boolean
  readonly italic: boolean
  /** The size it prints at, in points: a run set off the line at its smaller size. */
  readonly size: number
  /** The font's units to the em: Roboto's and Liberation's 2048. */
  readonly unitsPerEm: number
}

/** The largest size a canvas is asked at, in pixels: Firefox sets no text larger than 2000. */
const MAX_ASKED = 1024

/** The pixels a face of `unitsPerEm` units is measured at: its units, halved until they are a size a browser sets. */
function askedAt(unitsPerEm: number): number {
  let pixels = unitsPerEm
  while (pixels > MAX_ASKED) pixels /= 2
  return pixels
}

/** `text` in the parts PDFKit lays it out in, each up to a space and with it, a no-break space on its own: no face of the renderer's kerns a letter against one, and WebKit measures it as the space some do. */
const partsOf = (text: string): readonly string[] => text.match(/[^ \u00a0]* |[^ \u00a0]+|\u00a0/gu) ?? []

/** The width of a text in the face of its run, one of `faces`, in points, as `paragraphLines` asks for it. */
export function measureOnCanvas(context: MeasuringContext, faces: readonly CanvasFace[]): (text: string, run: number) => number {
  return (text, run) => {
    if (text === '') return 0
    const face = faces[run]
    if (face === undefined) throw new Error(`run ${run} has no face to measure it in`)
    const pixels = askedAt(face.unitsPerEm)
    context.fontKerning = 'normal'
    context.textRendering = 'geometricPrecision'
    context.font = `${face.italic ? 'italic' : 'normal'} ${face.bold ? 700 : 400} ${pixels}px "${face.family.replace(/["\\]/gu, '\\$&')}"`
    let wide = 0
    for (const part of partsOf(text)) wide += Math.round((context.measureText(part).width * face.unitsPerEm) / pixels) * (1000 / face.unitsPerEm)
    return wide * (face.size / 1000)
  }
}
