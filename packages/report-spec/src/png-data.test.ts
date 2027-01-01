import { describe, expect, test } from 'vitest'
import { imageHeader } from './image-header.js'
import { DATA, ihdr, pngOf, rgbPng } from './image-test-support.js'
import { pngInflatedLength, pngScanlinesHold } from './png-data.js'

/** Adler-32 of `data`, as zlib's checksum. */
function adler32(data: Uint8Array): number {
  let a = 1
  let b = 0
  for (const byte of data) {
    a = (a + byte) % 65521
    b = (b + a) % 65521
  }
  return ((b << 16) | a) >>> 0
}

/** A zlib stream of stored blocks of `raw`. */
function zlibStored(raw: Uint8Array): Uint8Array {
  const out: number[] = [0x78, 0x01]
  for (let at = 0; at < raw.length || at === 0;) {
    const take = Math.min(65535, raw.length - at)
    const last = at + take >= raw.length
    out.push(last ? 0x01 : 0x00, take & 0xff, (take >>> 8) & 0xff, ~take & 0xff, (~take >>> 8) & 0xff)
    for (let i = 0; i < take; i++) out.push(raw[at + i] ?? 0)
    at += take
    if (raw.length === 0) break
  }
  const sum = adler32(raw)
  out.push((sum >>> 24) & 0xff, (sum >>> 16) & 0xff, (sum >>> 8) & 0xff, sum & 0xff)
  return Uint8Array.from(out)
}

describe('a PNG’s image data', () => {
  test('holds where it inflates to the scanlines the header promises', () => {
    const raw = new Uint8Array(8 * (1 + 8 * 3))
    const bytes = pngOf([
      ['IHDR', ihdr(8, 8)],
      ['IDAT', zlibStored(raw)],
      ['IEND', new Uint8Array(0)],
    ])
    const header = imageHeader(bytes)
    expect(header.ok).toBe(true)
    if (!header.ok || header.mediaType !== 'image/png') throw new Error('not a PNG')
    expect(pngInflatedLength(header)).toBe(raw.length)
    expect(pngScanlinesHold(header)).toBe(true)
  })

  test('does not hold where the data does not inflate, or is the dummy the header reader still carries', () => {
    const header = imageHeader(rgbPng())
    expect(header.ok).toBe(true)
    if (!header.ok || header.mediaType !== 'image/png') throw new Error('not a PNG')
    expect(header.data).toEqual(DATA)
    expect(pngScanlinesHold(header)).toBe(false)
  })

  test('does not hold where the data inflates past the scanlines the header promises', () => {
    const raw = new Uint8Array(8 * (1 + 8 * 3) + 1)
    const bytes = pngOf([
      ['IHDR', ihdr(8, 8)],
      ['IDAT', zlibStored(raw)],
      ['IEND', new Uint8Array(0)],
    ])
    const header = imageHeader(bytes)
    expect(header.ok).toBe(true)
    if (!header.ok || header.mediaType !== 'image/png') throw new Error('not a PNG')
    expect(pngScanlinesHold(header)).toBe(false)
  })
})
