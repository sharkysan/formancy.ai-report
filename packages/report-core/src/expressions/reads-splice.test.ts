import { describe, expect, test, vi } from 'vitest'
import { memberPieces, PARAMETER_NAMES } from './reads.js'

/**
 * `memberPieces` behind a splice that misplaces a mark. Upstream's
 * `rewritePath` checks its own result by parsing it again, and no source
 * is known that makes it misplace one, so this file stands a misplacing
 * one in, wrapping the real one, once for each way a mark may be
 * misplaced: the one way to show the backstop holding is to make it run
 * (0095).
 */

/** How the stand-in misplaces the mark it writes for `params.tail`: not at all, a mark written into a string as well, or one read left unmarked. */
const misplacing = vi.hoisted((): { way: 'none' | 'extra' | 'left' } => ({ way: 'none' }))

/** `source` with `inserted` put in at the first `at` and `taken` characters taken out there: one place alone, on purpose. */
function spliced(source: string, at: string, inserted: string, taken: number): string {
  const index = source.indexOf(at)
  return index === -1 ? source : source.slice(0, index) + inserted + source.slice(index + taken)
}

vi.mock('@formancy/expressions', async (original) => {
  const actual = await original<typeof import('@formancy/expressions')>()
  return {
    ...actual,
    rewritePath: (source: string, from: string, to: string) => {
      if (from !== 'params.tail' || misplacing.way === 'none') return actual.rewritePath(source, from, to)
      // The first read alone marked, the one after it left as written.
      if (misplacing.way === 'left') return { ok: true, changed: true, source: spliced(source, from, to, from.length) }
      // A mark written inside the first string, after its opening quote, besides the one at the read.
      const rewritten = actual.rewritePath(source, from, to)
      return rewritten.ok ? { ...rewritten, source: spliced(rewritten.source, '"', `"${to}`, 1) } : rewritten
    },
  }
})

describe('memberPieces behind a splice that misplaces a mark', () => {
  // Cut at a mark written into a string, a piece would end inside the
  // string and the next begin inside it, and the string be read inside
  // out; a read left unmarked would be read as no read, and its default
  // never printed where it stands. Either is caught by the parser
  // counting the marks and reading the spliced source afresh, and the
  // source is said not to be placed, so that its text fails closed.
  test.each([
    ['a mark written into a string as well as at the read', 'extra', '"ab" + params.tail + "cd"'],
    ['a read of a parameter left unmarked beside one marked', 'left', '"ab" + params.tail + "cd" + params.tail'],
  ] as const)('places nothing where the splice leaves %s', (_what, way, source) => {
    misplacing.way = 'none'
    expect(memberPieces(source, PARAMETER_NAMES)).toBeDefined()
    misplacing.way = way
    expect(memberPieces(source, PARAMETER_NAMES)).toBeUndefined()
  })
})
