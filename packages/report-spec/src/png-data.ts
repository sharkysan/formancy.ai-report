/**
 * Whether a PNG's image data inflates to the scanlines its header promises
 * (0149). `imageHeader` reads the chunks and leaves the inflate to print;
 * a keep and an add that stop there keep bytes the renderer would refuse.
 * The inflate is pako's, the same library the PDF reader already uses, so
 * this package still has no Node and no DOM. It stops at the scanlines the
 * header promises, so a stream that would inflate past them is refused
 * without writing the rest.
 *
 * A JPEG's entropy-coded scan is still not decoded: nothing here is a JPEG
 * decoder, and a corrupt scan inside a well-formed JPEG still reaches print.
 */
import { Inflate } from 'pako'
import type { PngHeader } from './image-header.js'

/** Adam7's seven passes: the first column and row of each, and the steps between them. */
const ADAM7 = [
  [0, 0, 8, 8],
  [4, 0, 8, 8],
  [0, 4, 4, 8],
  [2, 0, 4, 4],
  [0, 2, 2, 4],
  [1, 0, 2, 2],
  [0, 1, 1, 2],
] as const

/** The scanlines of each pass: the bytes of one, its filter byte included, and how many there are. */
function scanlines(header: PngHeader): { readonly bytes: number; readonly count: number }[] {
  const passes = header.interlaced
    ? ADAM7.map(([x, y, dx, dy]) => [Math.ceil((header.width - x) / dx), Math.ceil((header.height - y) / dy)] as const)
    : [[header.width, header.height] as const]
  return passes
    .filter(([width, height]) => width > 0 && height > 0)
    .map(([width, height]) => ({ bytes: 1 + Math.ceil((width * header.bitsPerPixel) / 8), count: height }))
}

/** The bytes the image data inflates to, as the header promises. */
export function pngInflatedLength(header: PngHeader): number {
  return scanlines(header).reduce((total, row) => total + row.bytes * row.count, 0)
}

/** The private sentinel `onData` throws once the scanlines are past, which pako lets through its `push`. */
const PAST_THE_SCANLINES = new Error('past the scanlines')

/** pako's Inflate, stopped once it would write more than the header's scanlines. */
class ScanlineInflate extends Inflate {
  private written = 0
  private readonly expected: number

  constructor(expected: number) {
    super()
    this.expected = expected
  }

  override onData(chunk: Uint8Array<ArrayBuffer>): void {
    this.written += chunk.length
    if (this.written > this.expected) throw PAST_THE_SCANLINES
    super.onData(chunk)
  }
}

/** `data` inflated to exactly `expected` bytes, or `undefined` where it does not inflate, is shorter, or would be longer. */
function inflatedTo(data: Uint8Array<ArrayBuffer>, expected: number): Uint8Array | undefined {
  const inflater = new ScanlineInflate(expected)
  try {
    inflater.push(data, true)
  } catch {
    return undefined
  }
  if (inflater.err !== 0) return undefined
  const result = inflater.result
  return result instanceof Uint8Array && result.length === expected ? result : undefined
}

/**
 * Whether `header`'s image data inflates to exactly the scanlines it
 * promises, each starting with a filter type PNG defines. False for data
 * that does not inflate, that is shorter or longer, or that names a filter
 * PNG does not define.
 */
export function pngScanlinesHold(header: PngHeader): boolean {
  const inflated = inflatedTo(header.data, pngInflatedLength(header))
  if (inflated === undefined) return false
  const rows = scanlines(header)
  let offset = 0
  for (const row of rows) {
    for (let index = 0; index < row.count; index++, offset += row.bytes) {
      if ((inflated[offset] ?? 5) > 4) return false
    }
  }
  return true
}
