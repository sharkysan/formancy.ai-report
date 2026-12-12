import { describe, expect, test } from 'vitest'
import { imageHeader } from './image-header.js'
import { DATA, ihdr, NONE, pngOf } from './image-test-support.js'
import { withoutImageMetadata } from './image-metadata.js'

/**
 * A PNG's metadata dropped before it reaches a document (0070). PDFKit
 * copies nothing of a PNG but its pixels, its palette and its
 * transparency, but the Word writer packs an image's bytes whole (0068),
 * so an eXIf chunk's position, a tEXt or an iTXt's words, an XMP packet
 * and a tIME would stand in the .docx unseen. The PNG is written again of
 * the chunks that say how its pixels print, each whole and in its order,
 * and of no other. Each fixture is made here from its chunks, and the
 * expected output from the same chunks, so the whole output is compared,
 * byte for byte.
 */

const text = (value: string): Uint8Array => Uint8Array.from([...value].map((character) => character.charCodeAt(0)))
const bytes = (...parts: readonly (Uint8Array | readonly number[])[]): Uint8Array => Uint8Array.from(parts.flatMap((part) => [...part]))

/** The chunks that say how a truecolour PNG's pixels print: its gamma, its chromaticities, its colour space, its profile and its significant bits. */
const GAMA = ['gAMA', bytes([0, 0, 0xb1, 0x8f])] as const
const CHRM = ['cHRM', new Uint8Array(32).fill(7)] as const
const SRGB = ['sRGB', bytes([0])] as const
const ICCP = ['iCCP', bytes(text('ICC'), [0, 0], [0x78, 0x9c, 3, 0])] as const
const SBIT = ['sBIT', bytes([8, 8, 8])] as const
/** The image data, in two chunks, which a decoder reads as one stream. */
const IDAT_1 = ['IDAT', DATA.subarray(0, 3)] as const
const IDAT_2 = ['IDAT', DATA.subarray(3)] as const

/** What a phone, an editor or a camera writes of a PNG and no decoder reads for its pixels. */
const METADATA = [
  ['eXIf', bytes([0x4d, 0x4d, 0, 42, 0, 0, 0, 8], text('GPS 46.9480 7.4474'))],
  ['tEXt', bytes(text('Comment'), [0], text('taken at Hauptstrasse 12'))],
  ['zTXt', bytes(text('Author'), [0, 0], [0x78, 0x9c, 1, 2])],
  ['iTXt', bytes(text('XML:com.adobe.xmp'), [0, 0, 0, 0, 0], text('<x:xmpmeta>Bern</x:xmpmeta>'))],
  ['tIME', bytes([0x07, 0xea, 11, 30, 14, 5, 9])],
  ['pHYs', bytes([0, 0, 0x0b, 0x13, 0, 0, 0x0b, 0x13, 1])],
  ['caBX', text('c2pa manifest')],
] as const

/** What `withoutImageMetadata` writes of `png`, failing the test where it refuses it. */
function written(png: Uint8Array): Uint8Array {
  const result = withoutImageMetadata(png)
  if (!result.ok) throw new Error(`refused ${result.code}: ${result.message}`)
  return result.bytes
}

/** The chunk types of `png`, in their order. */
function typesOf(png: Uint8Array): string[] {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength)
  const types: string[] = []
  for (let offset = 8; offset < png.length; offset += 12 + view.getUint32(offset)) types.push(String.fromCharCode(...png.subarray(offset + 4, offset + 8)))
  return types
}

describe('withoutImageMetadata, of a PNG', () => {
  // A photo's position, the words an editor or a camera wrote of it, its
  // XMP packet, the time it was made and its content credentials reach a
  // Word file, which holds a PNG whole, unless every chunk but those a
  // decoder reads for its pixels is dropped. Those are kept, each whole,
  // in their order, and the image data byte for byte.
  test('drops every chunk but those that say how its pixels print, and keeps each of those whole', () => {
    const kept = [['IHDR', ihdr(8, 8)], GAMA, CHRM, SRGB, ICCP, SBIT] as const
    const png = pngOf([...kept, ...METADATA, IDAT_1, ...METADATA, IDAT_2, ['IEND', NONE]])
    const output = written(png)
    expect([...output]).toEqual([...pngOf([...kept, IDAT_1, IDAT_2, ['IEND', NONE]])])
    for (const [type] of METADATA) {
      expect(typesOf(png), type).toContain(type)
      expect(typesOf(output), type).not.toContain(type)
    }
    const [before, after] = [imageHeader(png), imageHeader(output)]
    expect(before.ok && after.ok && before.mediaType === 'image/png' && after.mediaType === 'image/png' && [...after.data]).toEqual([...DATA])
    expect(after).toEqual(before)
  })

  // A paletted PNG prints from its palette and its transparency: a writer
  // that dropped either would print other colours, or none see-through.
  test('keeps a paletted PNG’s palette and transparency', () => {
    const kept = [['IHDR', ihdr(4, 4, { colour: 3, depth: 8 })], SBIT, ['PLTE', bytes([0, 0, 0, 255, 255, 255])], ['tRNS', bytes([0, 255])]] as const
    const png = pngOf([...kept, ['bKGD', bytes([1])], ...METADATA, ['IDAT', DATA], ['IEND', NONE]])
    expect(typesOf(written(png))).toEqual(['IHDR', 'sBIT', 'PLTE', 'tRNS', 'IDAT', 'IEND'])
    expect([...written(png)]).toEqual([...pngOf([...kept, ['IDAT', DATA], ['IEND', NONE]])])
  })

  // A PNG of nothing but what prints is written as it was.
  test('writes a PNG of nothing but what prints as it was', () => {
    const png = pngOf([['IHDR', ihdr(8, 8)], GAMA, ['IDAT', DATA], ['IEND', NONE]])
    expect([...written(png)]).toEqual([...png])
  })
})
