import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { accountText, PRINTED_BLOCKS } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'

/**
 * report-spec's `LOOK_ALIKES` held to what a face draws (0095): every
 * character of every block a report prints, Basic Latin aside, that a
 * face a report prints in draws with the very outline of a Latin letter
 * or digit is read by `accountText` as that letter or digit, so an
 * account written with it is found. The faces are Roboto, which the
 * renderer prints a report's own words in, from the pdfmake the corpus
 * pins at the renderer's version; Liberation Sans 2.1.5, a QR-bill's
 * slip's, from the renderer's own `fonts` directory, read by its path,
 * as report-render-docx's tests read it, since the corpus depends on no
 * renderer; and Liberation Serif and Mono 2.1.5, the corpus's host
 * fonts. A look-alike that is not the same outline -- a Cyrillic Ze for a
 * 3 -- is the table's own, and nothing here holds it; a face a host maps
 * may draw others alike.
 *
 * A glyph's outline is read from the face's own tables by this file's
 * walk: the character map's format 4 subtable, which holds every block a
 * report prints, and each glyph's bytes in `glyf`, a glyph made of one
 * other at no offset and no scale read as that other, as Liberation
 * draws most Greek and Cyrillic capitals.
 */

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROBOTO = path.join(path.dirname(createRequire(import.meta.url).resolve('pdfmake/package.json')), 'fonts', 'Roboto')

/** The faces a report prints in, each of whose look-alikes is held. */
const FACES = [
  ...['Roboto-Regular.ttf', 'Roboto-Medium.ttf', 'Roboto-Italic.ttf', 'Roboto-MediumItalic.ttf'].map((file) => path.join(ROBOTO, file)),
  ...['LiberationSans-Regular.ttf', 'LiberationSans-Bold.ttf'].map((file) => path.join(HERE, '..', '..', 'report-render-pdf', 'fonts', file)),
  ...[
    'LiberationSerif-Regular.ttf',
    'LiberationSerif-Bold.ttf',
    'LiberationSerif-Italic.ttf',
    'LiberationSerif-BoldItalic.ttf',
    'LiberationMono-Regular.ttf',
    'LiberationMono-Bold.ttf',
  ].map((file) => path.join(HERE, 'fixtures', 'host-fonts', file)),
] as const

/** The Latin letters and digits an account is written with. */
const LATIN = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'

/** A composite glyph's flags: its arguments are words, another component follows, and three kinds of scale. */
const [WORDS, MORE, SCALE, XY_SCALE, TWO_BY_TWO] = [0x0001, 0x0020, 0x0008, 0x0040, 0x0080]

/** Of a TrueType face: the glyph each code point of the Basic Multilingual Plane maps to, and each glyph's outline as a key two equal outlines share. */
function readFace(file: string): { readonly glyphOf: ReadonlyMap<number, number>; readonly outline: (glyph: number) => string } {
  const bytes = new Uint8Array(readFileSync(file))
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const tables = new Map<string, number>()
  for (let index = 0; index < view.getUint16(4); index++) {
    const at = 12 + 16 * index
    tables.set(String.fromCharCode(...bytes.subarray(at, at + 4)), view.getUint32(at + 8))
  }
  const table = (tag: string): number => tables.get(tag) ?? Number.NaN
  const longOffsets = view.getInt16(table('head') + 50) === 1
  const loca = (glyph: number): number => (longOffsets ? view.getUint32(table('loca') + 4 * glyph) : view.getUint16(table('loca') + 2 * glyph) * 2)
  const glyphOf = new Map<number, number>()
  const cmap = table('cmap')
  for (let index = 0; index < view.getUint16(cmap + 2); index++) {
    const record = cmap + 4 + 8 * index
    const at = cmap + view.getUint32(record + 4)
    if (view.getUint16(record) !== 3 || view.getUint16(record + 2) !== 1 || view.getUint16(at) !== 4) continue
    const doubled = view.getUint16(at + 6)
    for (let segment = 0; segment < doubled / 2; segment++) {
      const end = view.getUint16(at + 14 + 2 * segment)
      const start = view.getUint16(at + 16 + doubled + 2 * segment)
      const delta = view.getInt16(at + 16 + 2 * doubled + 2 * segment)
      const rangeAt = at + 16 + 3 * doubled + 2 * segment
      const range = view.getUint16(rangeAt)
      for (let point = start; point <= end && point !== 0xffff; point++) {
        const indexed = range === 0 ? point : view.getUint16(rangeAt + range + 2 * (point - start))
        const glyph = range !== 0 && indexed === 0 ? 0 : (indexed + delta) & 0xffff
        if (glyph !== 0) glyphOf.set(point, glyph)
      }
    }
  }
  const outline = (glyph: number): string => {
    const [start, end] = [loca(glyph), loca(glyph + 1)]
    if (start === end) return 'empty'
    const at = table('glyf') + start
    const whole = bytes.subarray(at, table('glyf') + end)
    if (view.getInt16(at) >= 0) return `simple ${Buffer.from(whole.subarray(10)).toString('hex')}`
    const flags = view.getUint16(at + 10)
    const [dx, dy] = (flags & WORDS) !== 0 ? [view.getInt16(at + 14), view.getInt16(at + 16)] : [view.getInt8(at + 14), view.getInt8(at + 15)]
    const alone = (flags & (MORE | SCALE | XY_SCALE | TWO_BY_TWO)) === 0 && dx === 0 && dy === 0
    return alone ? outline(view.getUint16(at + 12)) : `composite ${Buffer.from(whole).toString('hex')}`
  }
  return { glyphOf, outline }
}

/** Of one face: how many of the Latin letters and digits it maps to a glyph with an outline, and each character of every block a report prints, Basic Latin aside, that it draws with the outline of one, with each letter or digit, in capitals, it draws it as. */
interface FaceLookAlikes {
  readonly drawn: number
  readonly found: ReadonlyMap<number, readonly string[]>
}

/** Each face's look-alikes, by its file. */
function lookAlikes(): ReadonlyMap<string, FaceLookAlikes> {
  return new Map(
    FACES.map((file) => {
      const { glyphOf, outline } = readFace(file)
      const latin = new Map<string, string[]>()
      let drawn = 0
      for (const character of LATIN) {
        const glyph = glyphOf.get(character.codePointAt(0) as number)
        if (glyph === undefined) continue
        const key = outline(glyph)
        if (key !== 'empty') drawn++
        latin.set(key, [...(latin.get(key) ?? []), character.toUpperCase()])
      }
      const found = new Map<number, readonly string[]>()
      for (const { from, to } of PRINTED_BLOCKS) {
        for (let point = Math.max(from, 0x80); point <= to; point++) {
          const glyph = glyphOf.get(point)
          const as = glyph === undefined ? undefined : latin.get(outline(glyph))
          if (as !== undefined) found.set(point, as)
        }
      }
      return [file, { drawn, found }] as const
    }),
  )
}

describe('a look-alike of a Latin letter or digit', () => {
  // A character drawn exactly as a Latin letter or digit is copied as
  // one by a person paying from the page; read as itself, it would be
  // dropped with the other scripts' letters, and an account written with
  // it never found. One that two faces draw as two letters -- a Latin
  // capital iota, an I upright and an l in italics -- is read as one of
  // them, and either reads as a 1 where a digit stands.
  test('is read as a letter or digit a face draws it as, in every block a report prints', () => {
    const faces = lookAlikes()
    const found = new Map<number, Set<string>>()
    for (const [file, face] of faces) {
      // A face whose map or outlines were read as nothing would hold
      // nothing of its own, and the other faces would hide it: each
      // draws every Latin letter and digit, and the Greek and Cyrillic
      // capitals that look like Latin ones as those.
      expect(face.drawn, path.basename(file)).toBe(LATIN.length)
      expect(face.found.size, path.basename(file)).toBeGreaterThan(0)
      for (const [point, as] of face.found) found.set(point, new Set([...(found.get(point) ?? []), ...as]))
    }
    for (const [point, as] of found) {
      expect([...as], `U+${point.toString(16).toUpperCase()}`).toContain(accountText(String.fromCodePoint(point)))
    }
  })
})
