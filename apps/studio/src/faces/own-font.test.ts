// @vitest-environment node
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readFont } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { font } from '../../../../packages/report-spec/src/font-test-support.js'
import { ownFont } from './own-font.js'

/**
 * A font a person brings for the whole page: read by report-spec's
 * `readFont` and by nothing else, so that a file the renderer would refuse
 * is refused here, with the same code, before the page is written in it.
 */
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..')
const liberation = (file: string): Uint8Array => Uint8Array.from(readFileSync(join(root, 'packages', 'report-render-pdf', 'fonts', file)))

describe('a font a person brings', () => {
  // A WOFF taken as a TrueType file would be kept, mapped, and refused at print, after the page had changed.
  test('is refused as readFont refuses it, a WOFF among them, and nothing of it is kept', () => {
    const woff = Uint8Array.from([0x77, 0x4f, 0x46, 0x46, 0, 1, 0, 0, ...new Array<number>(40).fill(0)])
    expect(readFont(woff)).toMatchObject({ ok: false, code: 'format', format: 'woff' })
    expect(ownFont(woff)).toEqual({ ok: false, refusal: readFont(woff) })
    expect(ownFont(new Uint8Array([0, 1, 2, 3]))).toMatchObject({ ok: false, refusal: { code: 'not-a-font' } })
  })

  // The format maps four faces. A file that is not bold or italic is the
  // only face there is, and the page would otherwise refuse to print bold.
  test('stands for every face the file is not, and says which of bold and italic are missing', () => {
    const regular = ownFont(liberation('LiberationSans-Regular.ttf'))
    expect(regular.ok).toBe(true)
    if (!regular.ok) return
    expect(regular.missingBold).toBe(true)
    expect(regular.missingItalic).toBe(true)
    expect(new Set(Object.values(regular.faces))).toEqual(new Set([regular.digest]))
    const bold = ownFont(liberation('LiberationSans-Bold.ttf'))
    expect(bold.ok && [bold.missingBold, bold.missingItalic]).toEqual([false, true])
  })

  // A page in a font that maps only A and B is refused at print; the trial
  // print is of that, and this is the font that has no character the invoice uses.
  test('reads a TrueType file the reader accepts, including one that maps few characters', () => {
    const probe = ownFont(font())
    expect(probe.ok).toBe(true)
    if (!probe.ok) return
    expect(readFont(probe.bytes).ok).toBe(true)
    expect(probe.font.characters.has('A'.charCodeAt(0))).toBe(true)
    expect(probe.font.characters.has('R'.charCodeAt(0))).toBe(false)
  })
})
