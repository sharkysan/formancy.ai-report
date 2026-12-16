import { describe, expect, test } from 'vitest'
import { memberPieces, PARAMETER_NAMES } from './reads.js'

const BACKSLASH = String.fromCharCode(92)

describe('memberPieces', () => {
  // report-core reads a parameter an expression prints as its default in
  // the place the source reads it (0095): an account a literal begins and
  // a default ends is read whole only where the default stands between
  // the right literals, however the read is written.
  test.each([
    ['by its member', '"a" + params.tail + "b"', ['"a" + ', ' + "b"']],
    ['by a key', '"a" + params["tail"] + "b"', ['"a" + ', ' + "b"']],
    ['by a key spelled by an escape', `"a" + params["t${BACKSLASH}x61il"] + "b"`, ['"a" + ', ' + "b"']],
    ['across a comment', '"a" + params // the tail\n.tail + "b"', ['"a" + ', ' + "b"']],
    ['with a member of its own', '"a" + params.tail.size() + "b"', ['"a" + ', '.size() + "b"']],
  ])('places a parameter read %s where the source reads it', (_how, source, pieces) => {
    expect(memberPieces(source, PARAMETER_NAMES)).toEqual({ pieces, members: ['tail'] })
  })

  // Two parameters read in turn print in turn; each read of either is
  // placed, the first read first.
  test('places every read of every parameter in the order the source reads them', () => {
    expect(memberPieces('params.b + "-" + params.a + "-" + params.b', PARAMETER_NAMES)).toEqual({
      pieces: ['', ' + "-" + ', ' + "-" + ', ''],
      members: ['b', 'a', 'b'],
    })
  })

  // A read the parser does not name a parameter by is none: a member of
  // another name's member, a name a comprehension binds, or a key no
  // parameter's id can be.
  test.each([
    ['a member of a member', '"a" + header. params.tail'],
    ['a name a comprehension binds', '[1].map(params, params.tail)'],
    ['a key that is no identifier', 'params["a b"]'],
    ['a source that spells no parameter', '"IBAN " + header.customer'],
    ['a source that does not parse', '"IBAN " + params.tail +'],
  ])('places no read in %s', (_what, source) => {
    expect(memberPieces(source, PARAMETER_NAMES)).toEqual({ pieces: [source], members: [] })
  })

  // A read that may print any parameter's default, or one whose place
  // the splice does not give, cannot be read in place, and is said so,
  // so that the text fails closed rather than reading it after its
  // literals.
  test.each([
    ['by a key the data gives', '"a" + params[header.customer] + "b"'],
    ['whole', 'string(size(params))'],
    ['through parentheses', '"a" + (params).tail'],
  ])('places nothing where the source reads the parameters %s', (_how, source) => {
    expect(memberPieces(source, PARAMETER_NAMES)).toBeUndefined()
  })
})
