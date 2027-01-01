/**
 * The page's parts, for a list beside the page that somebody who adapts a
 * template twice a year reads (0132): what stands on the page from top to
 * bottom, each by the name a person gave it (0126), or else by its words.
 *
 * Read from the state the builders draw, so it is the outline's rows in
 * another order and grouping, and never a second reading of the report:
 *
 * - what is one part to a reader is one: a component somebody named, with
 *   everything in it, what stands in one column of a columns block, and
 *   texts side by side, a total's word and its amount, and a heading with
 *   what it leads, as the report itself says by keeping the two together; a
 *   section or a kept block nobody named is only what it holds, or one part
 *   where a heading opens it;
 * - what has nothing to ask -- a spacer, a line, a rectangle, a page
 *   break -- is in none, and a column of nothing else is no part; but for
 *   one with a name, which somebody put there and will look for (0136);
 * - what prints on every page stands apart, after what prints once.
 */
import type { DiagnosticSeverity } from '@formancy/report-core'
import type { ComponentKind, RegionName } from '@formancy/report-spec'
import type { EditorState, OutlineNode, ReportLevelPart } from './model.js'
import type { PropertyField } from './model-properties.js'

/** One part of the page. */
export interface PagePart {
  /** Unique among the parts: the key of its outline row, or of the first row it stands for. */
  readonly key: string
  readonly name: string
  /** Whether a person gave it that name (0126); else it is the first words in it. */
  readonly named: boolean
  /** The path its kind's icon is drawn from. */
  readonly icon: string
  /** What of it a person can be asked about, as the outline's rows, in the order they print; none for a part of the report's own level. */
  readonly holds: readonly OutlineNode[]
  /** The components it is made of, each whole, by their ids: what goes when it is removed (0136). */
  readonly made: readonly string[]
  /** Set for a part of the report's own level, the QR-bill or the e-invoice, by which it is selected. */
  readonly part?: ReportLevelPart
  /** Whether what is selected is in it. */
  readonly selected: boolean
  /** The diagnostics about anything in it. */
  readonly problems: number
  /** The worst of them, when there are any. */
  readonly severity?: DiagnosticSeverity
}

export interface PageParts {
  /** What prints once, in the order it stands on the page, the first page's own header first and the QR-bill last. */
  readonly page: readonly PagePart[]
  /** What prints at the head and the foot of every page. */
  readonly everyPage: readonly PagePart[]
}

/** The regions that print once, in the order they stand. */
export const ONCE: readonly RegionName[] = ['firstPageHeader', 'reportHeader', 'body', 'summary']
const EVERY_PAGE: readonly RegionName[] = ['pageHeader', 'pageFooter']

/** The kinds that ask nothing of whoever adapts a page: white, a rule and where a page ends. */
const SILENT: ReadonlySet<string> = new Set<ComponentKind>(['spacer', 'line', 'rectangle', 'pageBreak'])

/** Whether `node` is no part to a reader: white, a rule or a page's end that nobody named. */
export const isSilent = ({ kind, name }: OutlineNode): boolean => SILENT.has(kind) && name === null

/** The kinds that hold components, and print nothing a person would look for. */
const HOLDERS: ReadonlySet<string> = new Set<ComponentKind>(['columns', 'section', 'keepTogether'])

/** Every row of `nodes` and under them. */
const all = (nodes: readonly OutlineNode[]): OutlineNode[] => nodes.flatMap((node) => [node, ...all(node.children)])

/** What can be asked about in `nodes`: every component that holds none and is not silent, in order. */
const asked = (nodes: readonly OutlineNode[]): OutlineNode[] =>
  nodes.flatMap((node) => (HOLDERS.has(node.kind) ? asked(node.children) : isSilent(node) ? [] : [node]))

/** `nodes` as one part, called by `named`, or by the first thing in it; none where it has nothing to ask. */
function together(nodes: readonly OutlineNode[], named?: OutlineNode): PagePart[] {
  const holds = asked(nodes)
  const called = named ?? holds[0]
  if (called === undefined || holds.length === 0) return []
  const rows = all(nodes)
  const problems = rows.reduce((sum, row) => sum + row.problems, 0)
  return [
    {
      key: called.key,
      name: called.name ?? called.label,
      named: called.name !== null,
      icon: (holds[0] as OutlineNode).icon,
      holds,
      made: nodes.map(({ id }) => id),
      selected: rows.some(({ selected }) => selected),
      problems,
      ...(problems === 0 ? {} : { severity: rows.some(({ severity }) => severity === 'error') ? 'error' : 'warning' }),
    },
  ]
}

/** `parts` with what is wrong with the frame around them, a condition of its own, on the first: no row of the list is the frame's. */
function framed(frame: OutlineNode, [first, ...rest]: PagePart[]): PagePart[] {
  if (first === undefined) return []
  if (frame.problems === 0) return [first, ...rest]
  return [{ ...first, problems: first.problems + frame.problems, severity: first.severity === 'error' ? 'error' : (frame.severity ?? 'warning') }, ...rest]
}

/** Whether `block` is one line to a reader: texts side by side, one a column at most, and none a person named, nor framed to be told apart (0138). */
function isLine({ children }: OutlineNode): boolean {
  const holds = asked(children)
  return (
    children.every((child) => isSilent(child) || child.kind === 'text') &&
    holds.length === children.filter((child) => !isSilent(child)).length &&
    new Set(holds.map(({ slot }) => slot)).size === holds.length &&
    holds.every(({ kind, name }) => kind === 'text' && name === null)
  )
}

/** The parts of a columns block nobody named: one a column, or what a person named in it, each its own; one for a line. */
function slotsOf(block: OutlineNode): PagePart[] {
  if (isLine(block)) return together(block.children)
  return [...new Set(block.children.map(({ slot }) => slot))].flatMap((slot) => {
    const stack = block.children.filter((child) => child.slot === slot)
    return stack.some(({ name }) => name !== null) ? partsOf(stack) : together(stack)
  })
}

/** Where the part that a heading at `from` of `nodes` opens ends: past what it leads, or past itself where that is nothing or a person named it. */
export function endOf(nodes: readonly OutlineNode[], from: number): number {
  let at = from
  while (nodes[at]?.leads === true) {
    let next = at + 1
    for (let over = nodes[next]; over !== undefined && isSilent(over); over = nodes[next]) next += 1
    const led = nodes[next]
    if (led === undefined || all([led]).some(({ name }) => name !== null)) break
    at = next
  }
  return at + 1
}

/** The parts `nodes` are: one for a component somebody named, for each that holds none and for a heading with what it leads, and for a nameless frame, what it holds. */
export function partsOf(nodes: readonly OutlineNode[]): PagePart[] {
  const parts: PagePart[] = []
  for (let at = 0; at < nodes.length;) {
    const node = nodes[at] as OutlineNode
    const end = node.name !== null ? at + 1 : endOf(nodes, at)
    if (node.name !== null) parts.push(...together([node], node))
    else if (end > at + 1 || !HOLDERS.has(node.kind) || opensWithHeading(node)) parts.push(...together(nodes.slice(at, end)))
    else parts.push(...framed(node, node.kind === 'columns' ? slotsOf(node) : partsOf(node.children)))
    at = end
  }
  return parts
}

/** Whether `frame` is a section or a kept block that a heading opens, with no part in it a person named. */
const opensWithHeading = (frame: OutlineNode): boolean =>
  frame.kind !== 'columns' && asked(frame.children)[0]?.leads === true && !all(frame.children).some(({ name }) => name !== null)

/** The parts of the page `state` edits. */
export function pageParts({ outline, outlineParts }: Pick<EditorState, 'outline' | 'outlineParts'>): PageParts {
  const of = (regions: readonly RegionName[]): PagePart[] => regions.flatMap((region) => partsOf(outline.find((each) => each.region === region)?.nodes ?? []))
  const own = outlineParts.map(({ part, key, label, icon, selected, problems, severity }): PagePart => ({
    key,
    name: label,
    named: false,
    icon,
    holds: [],
    made: [],
    part,
    selected,
    problems,
    ...(severity === undefined ? {} : { severity }),
  }))
  return { page: [...of(ONCE), ...own], everyPage: of(EVERY_PAGE) }
}

/**
 * What of each kind's fields is asked beside the page, by the field's key:
 * its words, and what stands there when a value or a row is missing. A
 * table over every kind, so that a new one is decided here and not left
 * out unseen; none where nothing is asked, a designer's measures among
 * it, which stand where the template is built alone, as how a
 * value among the words is written is. The words of the language the page
 * is in are asked, the report's own as one sentence and another's a run.
 */
const ASKED: { readonly [K in OutlineNode['kind']]: readonly string[] } = {
  text: ['/content', '/whenMissing', '/whenMissing/content'],
  image: ['/source'],
  table: ['/emptyText'],
  tableColumn: ['/header'],
  // What it shows, by what and in which form is asked by a table of its own (`chart-question.ts`).
  chart: ['/title', '/emptyText'],
  signingPlace: ['/caption'],
  // The one piece of a code that is all literal; one with a value in it is put together where the template is built.
  qrCode: ['/content/0/text'],
  // A payment asks by a table of its own (`payment-question.ts`).
  epcQrCode: [],
  columns: [],
  section: [],
  keepTogether: [],
  // White is asked for as the page's measure, all of it at once and not by the spacer (0137).
  spacer: [],
  line: [],
  rectangle: [],
  pageBreak: [],
}

/** The fields of a component's form that are asked beside the page, each the very field the properties have, in the order they are asked. */
export function askedFields(kind: OutlineNode['kind'], fields: readonly PropertyField[]): readonly PropertyField[] {
  const asked = ASKED[kind].flatMap((key) => fields.filter((field) => field.key === key))
  // Another language's words stand as a field a run (0118): asked here as
  // the sentence of the report's own is, so that a visitor who reads that
  // language can change them beside the page.
  if (kind !== 'text' || asked.some(({ key }) => key === '/content')) return asked
  const runs = fields.filter(({ key }) => /^\/content\/\d+\/text$/.test(key))
  return [...runs, ...asked]
}
