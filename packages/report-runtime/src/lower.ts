/**
 * A report's components lowered to the document's blocks, region by region.
 *
 * Every component is read in the report's scope: its condition first, and a
 * component whose condition does not hold prints nothing, nor does anything
 * inside it. Then its style (`styles.ts`), and then what it is. A kind maps
 * to a block through a table over every kind, so a kind added to the format
 * without a way down does not compile.
 *
 * The report header is the start of the body and the summary its end, so
 * the document has three regions: the page header and footer, repeated on
 * every page, and the body; and a fourth where the report gives page 1 a
 * header of its own, which page 1 prints in the page header's place
 * (0060).
 */
import { blankText } from '@formancy/report-spec'
import type { Component, ComponentKind, OptionalRegionName, RegionName, SigningPlaceComponent } from '@formancy/report-spec'
import type { Block, Inline, TextStyle } from './document.js'
import { imageBlock } from './images.js'
import { encodedText, runOf } from './inlines.js'
import { chartBlock } from './lower-chart.js'
import { epcQrCodeBlock } from './lower-epc-qr-code.js'
import { tableBlock } from './lower-table.js'
import { holds, reportScope } from './render-context.js'
import type { Render, Scope } from './render-context.js'
import { styled } from './styles.js'

/** The document's regions, lowered. */
export interface LoweredRegions {
  /** Present exactly when the report has a first page header: what its components print, an empty list for none. */
  readonly firstPageHeader?: readonly Block[]
  readonly pageHeader: readonly Block[]
  readonly pageFooter: readonly Block[]
  readonly body: readonly Block[]
}

/** What one component is lowered with: where it is, the report scope, and its resolved style. */
interface At {
  readonly render: Render
  readonly scope: Scope
  readonly path: string
  readonly style: TextStyle | undefined
}

type Lowerer<K extends ComponentKind> = (component: Extract<Component, { kind: K }>, at: At) => Block | undefined

/** `value` under `key` when it is defined: the document writes only what is set. */
const optional = <K extends string, V>(key: K, value: V | undefined): { [P in K]?: V } => (value === undefined ? {} : ({ [key]: value } as { [P in K]: V }))

const LOWER: { readonly [K in ComponentKind]: Lowerer<K> } = {
  text: (text, { render, scope, path, style }) => {
    const runs = text.content.flatMap((inline, index) => runOf(render, scope, inline, `${path}/content/${index}`, { componentId: text.id }) ?? [])
    return { kind: 'paragraph', runs, ...optional('style', style), ...(text.keepWithNext === true ? { keepWithNext: true } : {}) }
  },
  image: (image, { render, path }) => imageBlock(render, image, path),
  qrCode: (code, { render, scope, path }) => {
    const text = encodedText(render, scope, code.content, path, code.id)
    return text === undefined ? undefined : { kind: 'qrCode', id: code.id, text, size: code.size, errorCorrection: code.errorCorrection }
  },
  epcQrCode: (code, { render, scope, path }) => epcQrCodeBlock(render, scope, code, path),
  line: (line) => ({ kind: 'rule', thickness: line.thickness, ...optional('color', line.color) }),
  rectangle: (rectangle) => ({
    kind: 'rectangle',
    width: rectangle.width,
    height: rectangle.height,
    ...optional('fill', rectangle.fill),
    ...optional('stroke', rectangle.stroke),
  }),
  spacer: (spacer) => ({ kind: 'spacer', height: spacer.height }),
  columns: (columns, { render, path, style }) => ({
    kind: 'columns',
    columns: columns.columns.map((slot, index) => ({
      width: slot.width,
      blocks: blocksOf(render, slot.components, `${path}/columns/${index}/components`, style),
    })),
  }),
  section: (section, { render, path, style }) => ({
    kind: 'section',
    blocks: blocksOf(render, section.components, `${path}/components`, style),
    ...optional('border', section.border),
    ...optional('fill', section.fill),
    ...optional('padding', section.padding),
  }),
  table: (table, { render, path, style }) => tableBlock(render, table, path, style),
  chart: (chart, { render, path, style }) => chartBlock(render, chart, path, style),
  // Its signer is named in a final render alone (0071), as an e-invoice's XML is written in one alone (0027).
  signingPlace: (place, { render, scope, path, style }) => ({
    kind: 'signingPlace',
    id: place.id,
    ...(render.preview ? {} : { signer: place.signer }),
    mark: place.mark,
    width: place.width,
    height: place.height,
    caption: captionOf(render, scope, place, path),
    ...optional('style', style),
  }),
  pageBreak: () => ({ kind: 'pageBreak' }),
  keepTogether: (kept, { render, path, style }) => ({ kind: 'keepTogether', blocks: blocksOf(render, kept.components, `${path}/components`, style) }),
}

/**
 * The runs the signing place `place`, at `path`, prints under its rule,
 * each resolved as a paragraph's in its place. A final render refuses a
 * caption its values leave printing nothing, by report-spec's
 * `blankText`, the rule the validator holds a written caption to
 * (0100): the place it sends would say nobody who signs. A preview, whose
 * place names no signer, prints it.
 */
function captionOf(render: Render, scope: Scope, place: SigningPlaceComponent, path: string): Inline[] {
  const runs = place.caption.flatMap((inline, index) => runOf(render, scope, inline, `${path}/caption/${index}`, { componentId: place.id }) ?? [])
  if (render.preview || runs.length < place.caption.length || !blankText(runs.map((run) => ('text' in run ? run.text : '')).join(''))) return runs
  render.problems.error({
    stage: 'resolve',
    code: 'blank-caption',
    path: `${path}/caption`,
    message: `component ${place.id}: its caption prints nothing but white space and characters that show as nothing once its values are read, so nothing under its rule says who signs or dates there`,
    componentId: place.id,
  })
  return runs
}

/** `component`, at `path`, as the block it prints; undefined when it prints nothing, or could not be lowered, which is recorded. */
function blockOf(render: Render, component: Component, path: string, inherited: TextStyle | undefined): Block | undefined {
  const scope = reportScope(render, render.totals.report)
  if (component.visibleWhen !== undefined && holds(render, scope, `${path}/visibleWhen/cel`) !== true) return undefined
  const style = styled(render, scope, inherited, component.style, component.styleWhen, `${path}/styleWhen`)
  const block = (LOWER[component.kind] as Lowerer<ComponentKind>)(component, { render, scope, path, style })
  // Every block names the component it prints (0101), here once for every kind.
  return block === undefined ? undefined : { ...block, id: component.id }
}

/** The components of the list at `path`, in order, as the blocks they print. */
function blocksOf(render: Render, components: readonly Component[], path: string, inherited: TextStyle | undefined): Block[] {
  return components.flatMap((component, index) => blockOf(render, component, `${path}/${index}`, inherited) ?? [])
}

/** A region every report holds, lowered. */
function region(render: Render, name: Exclude<RegionName, OptionalRegionName>): Block[] {
  return blocksOf(render, render.report.regions[name], `/regions/${name}`, undefined)
}

/** Every region of `render`'s report, lowered: the report header, body and summary as the one body. */
export function lowerRegions(render: Render): LoweredRegions {
  const own = render.report.regions.firstPageHeader
  return {
    ...(own === undefined ? {} : { firstPageHeader: blocksOf(render, own, '/regions/firstPageHeader', undefined) }),
    pageHeader: region(render, 'pageHeader'),
    pageFooter: region(render, 'pageFooter'),
    body: [...region(render, 'reportHeader'), ...region(render, 'body'), ...region(render, 'summary')],
  }
}
