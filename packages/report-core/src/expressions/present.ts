/**
 * What a condition proves is there, for the warning of a text that may
 * print a gap (0113): the members that are not null wherever it holds.
 *
 * `@formancy/expressions` keeps its tree to itself, so this reads the
 * source, and only the form that is sure: a conjunction, at its top or in
 * brackets, one of whose parts is a member compared with null and nothing
 * else. Whatever it does not follow -- a choice, an alternative, a string
 * written raw or over lines, a comment -- it proves nothing by, so that a
 * gap is warned of once too often and never once too little.
 */

/** A member compared with null, and nothing around it. */
const PRESENT = /^(?:([a-z]+\.\w+)\s*!=\s*null|null\s*!=\s*([a-z]+\.\w+))$/
/** A string opened where it may hide a quote, a bracket or an operator from a reading a character at a time: written raw, or over lines. */
const RAW = /(?:^|\W)[rRbB]{1,2}$/

/** The parts `source` joins with `&&` at its top, or the one inside the brackets around it; undefined for a source of any other form. */
function conjuncts(source: string): readonly string[] | undefined {
  const parts: string[] = []
  let depth = 0
  let from = 0
  let quote: string | undefined
  for (let at = 0; at < source.length; at++) {
    const char = source[at] as string
    if (quote !== undefined) {
      if (char === '\\') at++
      else if (char === quote) quote = undefined
    } else if (char === '"' || char === "'") {
      if (source.startsWith(char.repeat(3), at) || RAW.test(source.slice(0, at))) return undefined
      quote = char
    } else if (source.startsWith('//', at)) return undefined
    else if ('([{'.includes(char)) depth++
    else if (')]}'.includes(char)) {
      if (--depth < 0) return undefined
    } else if (depth === 0 && (char === '?' || source.startsWith('||', at))) return undefined
    else if (depth === 0 && source.startsWith('&&', at)) {
      parts.push(source.slice(from, at))
      from = at + 2
      at++
    }
  }
  return depth === 0 && quote === undefined ? [...parts, source.slice(from)] : undefined
}

/** The members `cel` compares with null, each named as an expression reads it, `header.contact`, that are not null wherever it holds; none where it cannot be sure. */
export function provenPresent(cel: string): ReadonlySet<string> {
  const proven = new Set<string>()
  const read = (source: string): void => {
    const text = source.trim()
    const parts = conjuncts(text)
    if (parts === undefined) return
    if (parts.length > 1) return parts.forEach(read)
    const member = PRESENT.exec(text)
    if (member !== null) proven.add((member[1] ?? member[2]) as string)
    else if (text.startsWith('(') && text.endsWith(')') && conjuncts(text.slice(1, -1)) !== undefined) read(text.slice(1, -1))
  }
  read(cel)
  return proven
}
