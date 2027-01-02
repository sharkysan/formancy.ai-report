/**
 * What expressions read, by name, asked of the parser as the compiler asks
 * it (`compile-site.ts`): the paths `referencedPaths` gives, taken apart by
 * `pathParts`. The diagnostics ask it to know what nothing reads
 * (`unused.ts`), and the command that removes a field with its readers to
 * know what does (`readers.ts`), so the two cannot disagree on what an
 * expression reads. An expression that does not parse reads nothing it
 * can be credited with; its own diagnostic says why.
 */
import { parse, referencedPaths, rewritePath } from '@formancy/expressions'
import type { DatasetRole } from '@formancy/report-spec'
import { pathParts } from './compile-site.js'
import { markFor } from './spans.js'

/** The name an expression reads each dataset's fields under: `header.<id>`, `row.<id>`. */
export const READ_AS: { readonly [R in DatasetRole]: 'header' | 'row' } = { header: 'header', detail: 'row' }

/**
 * The names an expression reads an aggregate under: over every detail row,
 * over the rows its table prints (0062), and over its group's. One list, so
 * that what counts as using an aggregate and what goes with one removed
 * cannot disagree.
 */
export const AGGREGATE_NAMES: readonly string[] = ['totals', 'table', 'group']

/** The name an expression reads a parameter under, `params.<id>`: one list, so that what counts as using a parameter and what follows one declared otherwise (`reach-reads.ts`) cannot disagree. */
export const PARAMETER_NAMES: readonly string[] = ['params']

/** What expressions read, by name: the members read, or 'all' where one reads the whole map. */
export type Reads = ReadonlyMap<string, ReadonlySet<string> | 'all'>

/** What the expressions `cels` read between them. */
export function expressionReads(cels: Iterable<string>): Reads {
  const reads = new Map<string, Set<string> | 'all'>()
  for (const cel of cels) {
    const parsed = parse(cel)
    if (!parsed.ok) continue
    for (const path of referencedPaths(parsed.ast)) {
      const { name, member, rest } = pathParts(path)
      const known = reads.get(name)
      // A whole read may read any member; a read by a key that is no
      // identifier reads none, since every member's id is one.
      if (member === undefined && rest === '') reads.set(name, 'all')
      else if (member === undefined) continue
      else if (known === undefined) reads.set(name, new Set([member]))
      else if (known !== 'all') known.add(member)
    }
  }
  return reads
}

/** An expression's source cut at each read of a member: the source between the reads, one piece more than there are reads, and the member each read names, in the order the source reads them. */
export interface MemberPieces {
  readonly pieces: readonly string[]
  readonly members: readonly string[]
}

/**
 * `source` cut at each read of a member of any of `names`, by the
 * parser's own spans: each member's reads spliced by `rewritePath` to a
 * mark of its own, the mark, the member's number and the mark again,
 * which no character of the source holds, and the result cut at the
 * marks. So a read written with a key, an escape, a comment or white
 * space inside it is placed where the source reads it, and a member of
 * another name's member, or a name a comprehension binds, is no read.
 * Undefined where `source` reads one of `names` whole -- by itself, or
 * by a key that is a value -- which may read any member, or where the
 * splice does not place a read the parser names, `(params).tail` among
 * them; and, behind `rewritePath`'s own check, where the spliced source
 * is not exactly the source with each read marked (`marksAreReads`),
 * so that no piece is cut inside a string or a comment. A source that
 * does not parse reads nothing, and is one piece, as is one that does
 * not spell any of `names`, which no read can name otherwise.
 */
export function memberPieces(source: string, names: readonly string[]): MemberPieces | undefined {
  const parsed = names.some((name) => source.includes(name)) ? parse(source) : undefined
  if (parsed?.ok !== true) return { pieces: [source], members: [] }
  const read: { readonly path: string; readonly member: string }[] = []
  for (const path of referencedPaths(parsed.ast)) {
    const { name, member, rest } = pathParts(path)
    if (!names.includes(name)) continue
    if (member === undefined && rest === '') return undefined
    if (member !== undefined && !read.some((known) => known.path === `${name}.${member}`)) read.push({ path: `${name}.${member}`, member })
  }
  const mark = markFor(source)
  let spliced = source
  for (const [index, { path }] of read.entries()) {
    const rewritten = rewritePath(spliced, path, `${mark}${String(index)}${mark}`)
    if (!rewritten.ok || !rewritten.changed) return undefined
    spliced = rewritten.source
  }
  if (!marksAreReads(spliced, mark, read.length, names)) return undefined
  const cut = spliced.split(new RegExp(`${mark}(\\d+)${mark}`))
  return {
    pieces: cut.filter((_, index) => index % 2 === 0),
    members: cut.filter((_, index) => index % 2 === 1).map((index) => (read[Number(index)] as { readonly member: string }).member),
  }
}

/**
 * Whether every mark in `spliced` is a read the parser names, and no read
 * of `names` is left, each counted by the parser: `spliced`, parsed
 * afresh, reads none of `names` whole or by a member; and each of the `members` marks,
 * lengthened by one more mark wherever the parser reads it, lengthens
 * the source by a mark for every time it stands there, so that there are
 * exactly as many marks as reads, a member read twice among them.
 */
function marksAreReads(spliced: string, mark: string, members: number, names: readonly string[]): boolean {
  const parsed = parse(spliced)
  const left = (path: string): boolean => {
    const { name, member, rest } = pathParts(path)
    return names.includes(name) && (member !== undefined || rest === '')
  }
  if (!parsed.ok || referencedPaths(parsed.ast).some(left)) return false
  for (let index = 0; index < members; index += 1) {
    const marked = `${mark}${String(index)}${mark}`
    const counted = rewritePath(spliced, marked, `${marked}${mark}`)
    if (!counted.ok || counted.source.length - spliced.length !== (spliced.split(marked).length - 1) * mark.length) return false
  }
  return true
}

/** Whether `reads` read `id` under any of `names`: by its id, or by reading the name whole. */
export function readsMember(reads: Reads, names: readonly string[], id: string): boolean {
  return names.some((name) => {
    const members = reads.get(name)
    return members === 'all' || members?.has(id) === true
  })
}

/**
 * `source` with each read of `from` under any of `names` written as `to`,
 * by the parser's own `rewritePath`. Undefined where the source reads one
 * of `names` whole, which may read any member, or where a rewrite does not
 * place the read the parser names. A source that does not parse, or that
 * does not read `from`, is returned as it stands.
 */
export function rewriteMember(source: string, names: readonly string[], from: string, to: string): string | undefined {
  if (from === to) return source
  const parsed = names.some((name) => source.includes(name)) ? parse(source) : undefined
  if (parsed?.ok !== true) return source
  const paths: string[] = []
  for (const path of referencedPaths(parsed.ast)) {
    const { name, member, rest } = pathParts(path)
    if (!names.includes(name)) continue
    if (member === undefined && rest === '') return undefined
    if (member === from && !paths.includes(`${name}.${from}`)) paths.push(`${name}.${from}`)
  }
  let next = source
  for (const path of paths) {
    const rewritten = rewritePath(next, path, `${path.slice(0, path.length - from.length)}${to}`)
    if (!rewritten.ok) return undefined
    next = rewritten.source
  }
  return next
}
