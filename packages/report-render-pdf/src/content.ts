import type { CanvasLine, Content, CustomTableLayout } from 'pdfmake/interfaces.js'
import type { Block, Columns, Image, ImageAsset, Inline, Paragraph, Rectangle, Rule, Section, SigningPlace, TextStyle } from '@formancy/report-runtime'
import { SUBJECT } from './boxes.js'
import { base64 } from './bytes.js'
import { startsOnPage, type Build, type Fields } from './build.js'
import { chartContent } from './chart-content.js'
import { epcContent } from './epc.js'
import type { FaceWanted } from './host-fonts.js'
import { PLACE_MARK } from './places.js'
import { qrContent } from './qr.js'
import { isShifted, loweredLineHeight } from './shifted.js'
import { DEFAULT_SIZE, textProperties } from './style.js'
import { PARAGRAPH } from './texts.js'
import { svgContent } from './svg-content.js'
import { tableContent } from './table.js'
import { columnWidths } from './widths.js'
import { MAX_WORD_LINES } from './words.js'

/**
 * The document's blocks as pdfmake content (`build.ts` says what a build
 * accumulates, and in which mode).
 *
 * Most blocks are one pdfmake node each. A section is its blocks: in a stack
 * of their own when it has no frame, as though it were not there, and in a
 * table of one cell when it has one, whose borders pdfmake draws around the
 * part of it on each page. A columns block is pdfmake's columns, with its own
 * gap between each two, and none where it has none.
 */

/** Space above and below a rule's line. A rule block takes its line and both. */
export const RULE_GAP = 3

/** The weight a rectangle's outline is drawn at, inside its box: the table rules' weight. */
export const OUTLINE = 0.5

/** The weight a signing place's rule is drawn at along its box's foot (0071): the table rules' weight. */
export const SIGNING_RULE = OUTLINE

/** How far a node may start below the top of what it sits under and still be first there: rounding, not layout. */
const AT_TOP = 0.5

/** Where a list of blocks stands. */
interface Scope {
  /** The width the blocks are laid out across. */
  readonly width: number
  /** No rule may break inside: a keep-together block, a page region, a column. */
  readonly kept: boolean
  /** Where a page's first line of these blocks would start: the body's top, below every frame around them; on page 1, `Build.firstShift` lower. */
  readonly top: number
  /** The page fields' values, in a page region pdfmake draws on every page; none in page 1's own header (0060), which holds none. */
  readonly fields?: Fields
  /** Whether its text nodes are recorded for the word check: not a page region's in the last pass, which pdfmake builds anew for each page and a measuring pass has checked. */
  readonly record: boolean
}

/**
 * Content for the body's blocks, laid out `width` wide, or a page region's
 * when `region` is given: kept, so that no rule breaks it and no node of it
 * gets an id, with the values of its page fields where it has them -- page
 * 1's own header (0060) has none, and is a page region all the same.
 */
export function contentOf(blocks: readonly Block[], build: Build, width: number, region?: { readonly fields?: Fields }): Content[] {
  const record = region === undefined || build.mode === 'measure'
  if (region === undefined) return sequence(blocks, build, { width, kept: false, top: build.bodyTop, record })
  return sequence(blocks, build, { width, kept: true, top: 0, record, ...(region.fields === undefined ? {} : { fields: region.fields }) })
}

/** Border and padding on each side of a section: what it takes from the width, and from a page's height above and below. */
export function frameOf(section: Section): number {
  return (section.border?.thickness ?? 0) + (section.padding ?? 0)
}

/** A section with neither border, fill nor padding is its blocks and nothing more. */
function framed(section: Section): boolean {
  return section.border !== undefined || section.fill !== undefined || (section.padding ?? 0) > 0
}

/** A block as it flows, and the ids of the sections with no frame it stood in, the innermost first. */
interface Flowing {
  readonly block: Block
  readonly within: readonly string[]
}

/**
 * The blocks with every section that has no frame replaced by its blocks,
 * which flow as though they stood in its place; each still names the
 * sections it stood in, so that a box is reported around them (0102).
 */
function unframed(blocks: readonly Block[], within: readonly string[] = []): Flowing[] {
  return blocks.flatMap((block) =>
    block.kind === 'section' && !framed(block) ? unframed(block.blocks, block.id === undefined ? within : [block.id, ...within]) : [{ block, within }],
  )
}

/**
 * The blocks' content. Outside a kept scope, a keep-with-next paragraph
 * breaks to the next page when the block it is kept with does not start on
 * its page -- unless it is first on its page already, where a break would
 * leave the page empty and the paragraph no better kept on the next.
 */
function sequence(given: readonly Block[], build: Build, scope: Scope): Content[] {
  const flowing = unframed(given)
  const blocks = flowing.map(({ block }) => block)
  const contents = flowing.map(({ block, within }) => blockContent(block, within, build, scope))
  if (build.mode !== 'render' || scope.kept) return contents
  blocks.forEach((block, index) => {
    if (block.kind !== 'paragraph' || block.keepWithNext !== true) return
    const anchor = keptWith(blocks, contents, index)
    if (anchor === undefined) return
    anchor.id ??= `kept-${build.next++}`
    const ids = new Set([anchor.id])
    const own = build.next++
    ;(contents[index] as Anchor).headlineLevel = own
    build.rules.set(own, (node, queries) => {
      const { top, pageNumber } = node.startPosition
      // Page 1's body starts below its own header where it has one (0060), and a node first there is first on its page.
      const first = scope.top + (pageNumber === 1 ? build.firstShift : 0)
      return top > first + AT_TOP && !startsOnPage(queries, ids, pageNumber)
    })
  })
  return contents
}

/** A node of the content the renderer builds, as far as a rule needs to know it: always an object, every table cell and column included. */
interface Anchor {
  readonly text?: unknown
  readonly image?: unknown
  /** A QR code or an EPC QR code, or a chart's marks: what the renderer draws as an SVG (`qr.ts`, `epc.ts`, `chart-content.ts`). */
  readonly svg?: unknown
  readonly stack?: readonly Anchor[]
  readonly columns?: readonly Anchor[]
  /** A table, its rows as pdfmake takes them: `headerRows` of them first, which pdfmake repeats on every page the table continues on. */
  readonly table?: { readonly headerRows?: number; readonly body: readonly (readonly Anchor[])[] }
  /** A keep-together block in the PDF's pass, or a chart: laid out where it starts and moved whole. */
  readonly unbreakable?: boolean
  id?: string
  headlineLevel?: number
}

/**
 * The first node of `node` that prints text, or an image or a QR code when
 * no text comes first: where pdfmake records the content's start. Of a
 * table, the first of its body rows' cells, and of its header rows' only
 * where none of those prints: pdfmake writes the page each repetition of
 * a table's header stands on into the start of the header's cells, so
 * that one says the table starts on the last page it reaches
 * (`pdfmake.test.ts`), and a heading kept with it moved to the next page
 * whenever the table ran past its own. Of an unbreakable node -- a
 * keep-together block, a chart -- the first that prints text wherever it
 * stands in it, a table's header first, and an image or an SVG only where
 * none does: pdfmake records where each of its nodes starts on the page
 * its layout began on, and corrects that page, once it moves the node to
 * the next, for text with an id alone (`pdfmake.test.ts`); a chart paints
 * its marks before its first word; and no header repeats inside a block
 * that moves whole.
 */
function anchorOf(node: Anchor): Anchor | undefined {
  if (node.unbreakable === true) return firstOf(node, printsText) ?? firstOf(node, prints)
  const inner = node.table === undefined ? innerOf(node) : bodyFirst(node.table)
  if (inner === undefined) return prints(node) ? node : undefined
  for (const each of inner) {
    const anchor = anchorOf(each)
    if (anchor !== undefined) return anchor
  }
  return undefined
}

/** The nodes `node` holds, in the order pdfmake lays them out: a stack's, columns', or a table's cells, row by row; none for a leaf. */
const innerOf = (node: Anchor): readonly Anchor[] | undefined => node.stack ?? node.columns ?? node.table?.body.flat()

/** A table's cells, row by row, its body rows' before its header rows', which pdfmake repeats on every page the table continues on. */
function bodyFirst({ headerRows = 0, body }: NonNullable<Anchor['table']>): readonly Anchor[] {
  return [...body.slice(headerRows), ...body.slice(0, headerRows)].flat()
}

/** The first node of `node`, itself or one it holds, in the order pdfmake lays them out, that `takes`. */
function firstOf(node: Anchor, takes: (leaf: Anchor) => boolean): Anchor | undefined {
  const inner = innerOf(node)
  if (inner === undefined) return takes(node) ? node : undefined
  for (const each of inner) {
    const found = firstOf(each, takes)
    if (found !== undefined) return found
  }
  return undefined
}

/** Whether `leaf` prints text: a paragraph's text is an array of runs, and the renderer keeps nothing with a paragraph that prints nothing. */
const printsText = (leaf: Anchor): boolean => (typeof leaf.text === 'string' ? leaf.text.trim() !== '' : Array.isArray(leaf.text))

/** Whether `leaf` prints text, an image or an SVG. */
const prints = (leaf: Anchor): boolean => printsText(leaf) || leaf.image !== undefined || leaf.svg !== undefined

/**
 * Where the block a keep-with-next paragraph at `index` stays with starts:
 * the anchor of the next block that prints text, an image, a QR code or a
 * chart, past spacers, rules, rectangles and other keep-with-next paragraphs, so
 * that a run of headings moves as one. None when a page break or the end of
 * the list comes first: a heading over nothing is not kept with anything.
 */
function keptWith(blocks: readonly Block[], contents: readonly Content[], index: number): Anchor | undefined {
  for (let next = index + 1; next < blocks.length; next++) {
    const block = blocks[next]!
    if (block.kind === 'pageBreak') return undefined
    const anchor = block.kind === 'paragraph' && block.keepWithNext === true ? undefined : anchorOf(contents[next] as Anchor)
    if (anchor !== undefined) return anchor
  }
  return undefined
}

/**
 * What `block` draws, carrying the component it prints where it names one
 * and then the sections with no frame it stands `within` (0102): here
 * once for every kind, a property pdfmake reads none of, which `boxes.ts`
 * hands down to everything the node draws where boxes are asked for. Set
 * on the node itself, which the word check holds.
 */
function blockContent(block: Block, within: readonly string[], build: Build, scope: Scope): Content {
  const content = drawnContent(block, build, scope)
  const subjects = [...(block.id === undefined ? [] : [block.id]), ...within].map((component) => ({ component }))
  if (subjects.length > 0) Object.assign(content as object, { [SUBJECT]: subjects })
  return content
}

function drawnContent(block: Block, build: Build, scope: Scope): Content {
  switch (block.kind) {
    case 'paragraph':
      return paragraphContent(block, build, scope)
    case 'table':
      return tableContent(block, build, scope)
    case 'image':
      return imageContent(block, build)
    case 'qrCode':
      // check.ts encodes every QR code before anything is built.
      return qrContent(build.codes.get(block)!, block.size)
    case 'epcQrCode':
      // And every EPC QR code.
      return epcContent(build.codes.get(block)!, block)
    case 'rule':
      return ruleContent(block, scope.width)
    case 'rectangle':
      return rectangleContent(block)
    // An empty stack, never empty text: pdfmake lays out empty text as one
    // line of the default size, which would add 11.7pt to every spacer and
    // to the top of the page after every break. At the foot of a page with
    // less room than it asks for, a spacer moves to the next page and starts
    // there, without the space.
    case 'spacer':
      return { stack: [], margin: [0, block.height, 0, 0] }
    case 'pageBreak':
      return { stack: [], pageBreak: 'before' }
    case 'keepTogether':
      return { stack: sequence(block.blocks, build, { ...scope, kept: true }), unbreakable: build.mode === 'render' }
    case 'columns':
      return columnsContent(block, build, scope)
    case 'section':
      return sectionContent(block, build, scope)
    case 'chart':
      return chartContent(block, build)
    case 'signingPlace':
      return signingPlaceContent(block, build, scope)
  }
}

function paragraphContent(paragraph: Paragraph, build: Build, scope: Scope): Content {
  const style = paragraph.style ?? {}
  const content = {
    [PARAGRAPH]: true,
    text: paragraph.runs.length === 0 ? '' : paragraph.runs.map((run) => inline(run, scope.fields, () => build.lineOf(runFace(paragraph.style, run)))),
    alignment: style.align ?? 'left',
    ...textProperties(style, { size: DEFAULT_SIZE }, build.familyOf),
  }
  // check.ts walks every paragraph, and records where it stands, before anything is built.
  const at = build.paths.get(paragraph) as string
  if (scope.record) build.words.push({ node: content, width: scope.width, lines: MAX_WORD_LINES, what: at, subject: at })
  if (scope.record && paragraph.runs.some(isShifted)) build.shifted.push({ node: content, width: scope.width, subject: at })
  return content
}

/**
 * A signing place (0071), one unbreakable stack in every pass, as a chart
 * is: the box's room, a canvas as tall as the box whose line is stroked
 * along its foot, as wide as the box, half its weight inside the box and
 * half below it, which the canvas's margin takes; then the caption,
 * `RULE_GAP` under the rule, laid out as wide as the box. The rule carries
 * the place's mark (`places.ts`), which pdfmake copies with it wherever it
 * moves it, and by which the place is read from the pages it drew.
 */
function signingPlaceContent(place: SigningPlace, build: Build, scope: Scope): Content {
  const style = place.style ?? {}
  const half = SIGNING_RULE / 2
  const caption = {
    [PARAGRAPH]: true,
    text: place.caption.map((run) => inline(run, undefined, () => build.lineOf(runFace(place.style, run)))),
    alignment: style.align ?? 'left',
    ...textProperties(style, { size: DEFAULT_SIZE }, build.familyOf),
    margin: [0, RULE_GAP, scope.width - place.width, 0] as [number, number, number, number],
  }
  // check.ts refuses a place in a page region, so its caption is the body's, built once a pass and recorded in every one.
  build.words.push({ node: caption, width: place.width, lines: MAX_WORD_LINES, what: `the caption of the signing place ${place.id}`, subject: place.id })
  // check.ts gives every place its mark before anything is built.
  const rule = {
    type: 'line',
    x1: 0,
    y1: place.height,
    x2: place.width,
    y2: place.height,
    lineWidth: SIGNING_RULE,
    lineColor: style.color ?? '#000000',
    [PLACE_MARK]: build.places.get(place)!,
  }
  return { stack: [{ canvas: [rule as CanvasLine], margin: [0, 0, 0, half] }, caption], unbreakable: true }
}

/**
 * The face a paragraph's run prints in, as `inline` hands it to pdfmake:
 * the paragraph's token and slant, and the run's own weight where it sets
 * one, which pdfmake sets over the paragraph's; a page field prints in the
 * paragraph's own face. check.ts holds a run's text to this face, and
 * bound.ts counts the paragraph's least line by it.
 */
export function runFace(style: TextStyle | undefined, run: Inline): FaceWanted {
  return { token: style?.font, bold: ('text' in run ? run.bold : undefined) ?? style?.bold ?? false, italic: style?.italic ?? false }
}

/** pdfmake's own property for a run set below or above the line (0061), which sets it at the size and the move the document states. */
const SHIFT = { subscript: { sub: true }, superscript: { sup: true } } as const

/** A run as pdfmake takes it; one set below the line asks for its line's room, `lineOf` being the line of the face it prints in (`shifted.ts`). */
function inline(run: Inline, fields: Fields | undefined, lineOf: () => number): { text: string; bold?: boolean; sub?: true; sup?: true; lineHeight?: number } {
  if ('text' in run)
    return {
      text: run.text,
      ...(run.bold === undefined ? {} : { bold: run.bold }),
      ...(run.baseline === undefined ? {} : SHIFT[run.baseline]),
      ...(run.baseline === 'subscript' ? { lineHeight: loweredLineHeight(lineOf()) } : {}),
    }
  // The renderer refuses a page field outside the page header and footer before building anything, page 1's own header among them.
  if (fields === undefined) throw new Error(`a ${run.field} field outside the page header and footer`)
  return { text: String(fields[run.field]) }
}

/**
 * An image in its box, which the layout reserves whole. An SVG is drawn in
 * the box itself, by pdfmake's SVG converter, which fits and centres it
 * (`svg-content.ts`). For a PNG or a JPEG, `cover` is pdfmake's own: the box
 * clipped, the image scaled to fill it and centred. `contain` is drawn at
 * the size the box allows at the image's proportions, read from its pixels,
 * and centred in the box by margins that make up the rest of it.
 */
function imageContent(image: Image, build: Build): Content {
  // The asset checks read every image's asset before anything is built.
  const checked = build.assets.get(image.asset)!
  if (checked.kind === 'vector') return svgContent(image, checked)
  const key = imageKey(image.asset, build)
  if (image.fit === 'cover') return { image: key, cover: { width: image.width, height: image.height, align: 'center', valign: 'center' } }
  const scale = Math.min(image.width / checked.width, image.height / checked.height)
  const [width, height] = [checked.width * scale, checked.height * scale]
  const [x, y] = [(image.width - width) / 2, (image.height - height) / 2]
  return { image: key, width, height, margin: [x, y, image.width - width - x, y] }
}

function imageKey(asset: ImageAsset, build: Build): string {
  const known = build.imageKeys.get(asset)
  if (known !== undefined) return known
  const key = `image${build.imageKeys.size}`
  build.imageKeys.set(asset, key)
  build.images[key] = `data:${asset.mediaType};base64,${base64(asset.bytes)}`
  return key
}

/**
 * pdfmake makes a canvas as tall as its lowest point and strokes a line half
 * its width to either side: the line half its width down, and the other half
 * of it in the margin below.
 */
function ruleContent(rule: Rule, width: number): Content {
  const half = rule.thickness / 2
  return {
    canvas: [{ type: 'line', x1: 0, y1: half, x2: width, y2: half, lineWidth: rule.thickness, lineColor: rule.color ?? '#000000' }],
    margin: [0, RULE_GAP, 0, RULE_GAP + half],
  }
}

/**
 * A rectangle's box, exactly: its outline is stroked inside it, half the
 * weight in from each edge, and the canvas, as tall as its lowest point,
 * takes the rest of the box in a margin. A box no wider or taller than two
 * outlines is all outline, and is filled with the outline's colour.
 */
function rectangleContent(rectangle: Rectangle): Content {
  const { width, height, fill, stroke } = rectangle
  if (stroke === undefined || Math.min(width, height) <= 2 * OUTLINE) {
    const color = stroke ?? fill
    return {
      canvas: color === undefined ? [] : [{ type: 'rect', x: 0, y: 0, w: width, h: height, color, lineWidth: 0 }],
      margin: [0, 0, 0, color === undefined ? height : 0],
    }
  }
  const half = OUTLINE / 2
  return {
    canvas: [
      {
        type: 'rect',
        x: half,
        y: half,
        w: width - OUTLINE,
        h: height - OUTLINE,
        lineWidth: OUTLINE,
        lineColor: stroke,
        ...(fill === undefined ? {} : { color: fill }),
      },
    ],
    margin: [0, 0, 0, half],
  }
}

/** Columns at the widths worked out here, never pdfmake's `'*'`, which a long word widens past the page (`widths.ts`). */
function columnsContent(columns: Columns, build: Build, scope: Scope): Content {
  const { gap = 0 } = columns
  const widths = columnWidths(
    columns.columns.map((slot) => slot.width),
    scope.width - gap * (columns.columns.length - 1),
  )
  return {
    columns: columns.columns.map((slot, index) => {
      const width = widths[index]!
      return { width, stack: sequence(slot.blocks, build, { ...scope, width, kept: true }) }
    }),
    columnGap: gap,
  }
}

/**
 * A section with a frame is a table of one cell: pdfmake draws its border
 * and fill around the part of it on each page, and lays out its blocks
 * inside the padding as it lays out the body, tables with their repeated
 * headers and page breaks included.
 */
function sectionContent(section: Section, build: Build, scope: Scope): Content {
  const frame = frameOf(section)
  const border = section.border?.thickness ?? 0
  const color = section.border?.color ?? '#000000'
  const padding = section.padding ?? 0
  const fill = section.fill
  const layout: CustomTableLayout = {
    hLineWidth: () => border,
    vLineWidth: () => border,
    hLineColor: () => color,
    vLineColor: () => color,
    paddingLeft: () => padding,
    paddingRight: () => padding,
    paddingTop: () => padding,
    paddingBottom: () => padding,
    ...(fill === undefined ? {} : { fillColor: () => fill }),
  }
  const width = scope.width - 2 * frame
  const inner = sequence(section.blocks, build, { ...scope, width, top: scope.top + frame })
  return { table: { widths: [width], body: [[{ stack: inner }]] }, layout }
}
