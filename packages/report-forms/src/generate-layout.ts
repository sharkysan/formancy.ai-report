/**
 * The outline of a report generated from a form laid out in the format
 * (0045): the form's title over the body, a line of label and value for
 * each answer, a section for each group, the table under its repeater's
 * label, and the page's number and count in the footer. Nothing is
 * positioned: the body flows, and what the format prints of a value is the
 * runtime's to decide -- a date in the report's locale, a decimal to its
 * places.
 *
 * The page is A4, portrait unless the table has more columns than a
 * portrait page gives `MIN_COLUMN_WIDTH` each, and landscape up to as many
 * as a landscape page gives; a table of more is refused (`generate.ts`).
 *
 * A signature's mark and a file field's photos are images of the header in
 * boxes of fixed size (0070): the mark's of its box's proportions, as wide
 * as the page's line at the most and `MAX_MARK_HEIGHT` high, under the
 * line that prints a typed name, and hidden where one was typed; the
 * photos two to a row, each half the line less `PHOTO_GAP`, four by three,
 * each shown where the count reaches its place. A box is worked out in
 * whole hundredths of a point, the unit a length is stored in, and stands
 * a hundredth inside the line: the renderer works the line out from the
 * paper and the margins, and finds 481.8999… where report-spec's
 * `printableArea` says 481.9, so a box of the line's very width would be
 * refused as wider than it.
 *
 * Every id is the next of its kind -- `line-3`, `section-1` -- so the same
 * outline is laid out alike every time, and no id is made of a key the
 * format's syntax for ids would refuse. Every style declared is used, and
 * nothing printed is empty, so the editor warns of nothing in a draft.
 */
import { MAX_TABLE_COLUMNS, printableArea } from '@formancy/report-spec'
import type { Component, DatasetRole, Inline, Orientation, PageSettings, PrintStyle, Regions, TableColumn, TextComponent } from '@formancy/report-spec'
import type { Planned } from './generate-fields.js'
import type { MediaBlock } from './generate-media.js'
import type { Block } from './generate-walk.js'

/** A generated report's margins: 20 mm a side, as report-spec's empty report has them. */
export const MARGIN = 56.69

/** The page a generated report stands on, `orientation` as its table asks. */
export function pageOf(orientation: Orientation): PageSettings {
  return { size: 'A4', orientation, margins: { top: MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN } }
}

/**
 * The narrowest a generated table's column is, in points, its padding
 * included. The renderer breaks no word in a cell and refuses one wider
 * than its column, the header's included (0011); inside its 4 pt of
 * padding a side, a column of 80 pt holds a heading word of 72 pt in the
 * header's Roboto Medium at 9 pt -- `Massnahmenplan`, 71.7 pt,
 * `Verantwortlich` 58.8 pt -- and not `Zusammenfassung`, 77.8 pt.
 * Measured with fontkit from the renderer's font file, and held on the
 * PDF at the most columns each orientation gives and one more
 * (`generate-print.test.ts`), on 22 October 2026. The generator holds no
 * font, so a wider word, or an answer of one, is still the renderer's to
 * refuse.
 */
export const MIN_COLUMN_WIDTH = 80

/** The most columns a table of a generated report has standing `orientation`: as many as its page gives `MIN_COLUMN_WIDTH`, and no more than a table holds. */
export function columnsOn(orientation: Orientation): number {
  return Math.min(MAX_TABLE_COLUMNS, Math.floor(printableArea(pageOf(orientation)).width / MIN_COLUMN_WIDTH))
}

const STYLES = {
  title: { id: 'title', size: 16, bold: true },
  heading: { id: 'heading', size: 11, bold: true },
  footer: { id: 'footer', size: 8, align: 'center' },
} as const satisfies Readonly<Record<string, PrintStyle>>

/** What an empty table prints instead of rows: a dash, the same in every language. */
const EMPTY = '–'

/** The next id of each kind, in the order the layout asks for them. */
class Ids {
  readonly #next = new Map<string, number>()

  of(kind: string): string {
    const next = (this.#next.get(kind) ?? 0) + 1
    this.#next.set(kind, next)
    return `${kind}-${next}`
  }
}

const text = (value: string): Inline => ({ kind: 'text', text: value })

/** A label as its line starts: a colon after it, unless it ends in one or asks a question. A review finds a line by it, to relabel (0048). */
export const labelled = (label: string): string => (/[:?]$/.test(label) ? `${label} ` : `${label}: `)

/**
 * What prints `planned`'s value where `role`'s fields are read: a yes or a
 * no as a box, by an expression that reads the field by its id in brackets,
 * which any field key is in CEL, `in` and `true` among them; a date and an
 * instant in the report's locale; a decimal to its places.
 */
function valueOf(planned: Planned, role: DatasetRole): Inline {
  const { field, prints } = planned
  const ref = { dataset: role, field: field.id }
  if (prints === 'box') {
    const read = `${role === 'header' ? 'header' : 'row'}["${field.id}"]`
    return { kind: 'expression', expression: { cel: `${read} == true ? "[x]" : ${read} == false ? "[ ]" : ""` } }
  }
  if (prints === 'date') return { kind: 'field', field: ref, format: { kind: 'date', style: 'medium' } }
  if (prints === 'plain') return { kind: 'field', field: ref }
  return { kind: 'field', field: ref, format: { kind: 'number', scale: prints.scale, grouping: true } }
}

/**
 * The line of the header's answer `planned`: its label, and its value. An
 * answer that may be missing leaves its place empty, and says so
 * (`whenMissing`, 0113): "Remarks:" with nothing after it is what a form
 * nobody wrote in reads as, and what the author would otherwise be warned
 * of, line by line. A box prints nothing itself where there is no answer.
 */
function answerLine(planned: Planned, id: string): TextComponent {
  const value = valueOf(planned, 'header')
  const blank = value.kind === 'field' && planned.field.nullable
  return { id, kind: 'text', content: [text(labelled(planned.line)), value], ...(blank ? { whenMissing: { kind: 'blank' } } : {}) }
}

/** The highest a signature's mark is drawn, in points: about five lines, room for a hand's mark and no more (0070). */
export const MAX_MARK_HEIGHT = 60

/** The room between two photos of a row, in points. */
export const PHOTO_GAP = 12

/** A length of `hundredths` of a point, as a box states it. */
const points = (hundredths: number): number => hundredths / 100

/** The room a box has on a line `width` wide, in whole hundredths of a point: a hundredth inside the line. */
const room = (width: number): number => Math.round(width * 100) - 1

/** The box of a mark of `ratio`, width to height, on a line `width` wide: as wide as the room where that is no higher than `MAX_MARK_HEIGHT`, and that high otherwise. */
export function markBox(ratio: number, width: number): { readonly width: number; readonly height: number } {
  const wide = room(width)
  return wide / ratio <= MAX_MARK_HEIGHT * 100
    ? { width: points(wide), height: points(Math.floor(wide / ratio)) }
    : { width: points(Math.floor(MAX_MARK_HEIGHT * 100 * ratio)), height: MAX_MARK_HEIGHT }
}

/** The image of the header's field `planned`, in a box `width` by `height`, shown where `when` holds. */
function imageOf(planned: Planned, size: { readonly width: number; readonly height: number }, when: string, ids: Ids, kind: string): Component {
  const field = { dataset: 'header' as const, field: planned.field.id }
  return { id: ids.of(kind), kind: 'image', source: { kind: 'field', field }, ...size, fit: 'contain', visibleWhen: { cel: when } }
}

/** The components a signature or a file field of photos lays out as, on a line `width` wide. */
function mediaComponents(block: MediaBlock, width: number, ids: Ids): Component[] {
  const line = (planned: Planned): Component => ({ ...answerLine(planned, ids.of('line')), keepWithNext: true })
  if (block.kind === 'signature')
    return [line(block.typed), imageOf(block.drawn, markBox(block.ratio, width), `header["${block.typed.field.id}"] == null`, ids, 'signature')]
  const side = Math.floor((room(width) - PHOTO_GAP * 100) / 2)
  const size = { width: points(side), height: points(Math.floor((side * 3) / 4)) }
  // A count the version proves always there is no null the compiler lets a condition ask after.
  const count = `header["${block.count.field.id}"]`
  const reaches = (place: number): string => (block.count.field.nullable ? `${count} != null && ${count} >= ${place}` : `${count} >= ${place}`)
  const photo = (index: number): Component[] => {
    const planned = block.places[index]
    return planned === undefined ? [] : [imageOf(planned, size, reaches(index + 1), ids, 'photo')]
  }
  const rows: Component[] = []
  for (let index = 0; index < block.places.length; index += 2)
    rows.push({
      id: ids.of('photos'),
      kind: 'columns',
      columns: [
        { width: points(side + PHOTO_GAP * 100), components: photo(index) },
        { width: 'fill', components: photo(index + 1) },
      ],
    })
  return [line(block.count), ...rows]
}

/** The components a body's blocks lay out as, on a line `width` wide, and the table's columns where it has one. */
function componentsOf(blocks: readonly Block[], detail: readonly Planned[], width: number, ids: Ids): Component[] {
  const heading = (label: string): Component => ({ id: ids.of('heading'), kind: 'text', style: STYLES.heading.id, keepWithNext: true, content: [text(label)] })
  return blocks.flatMap((block): Component[] => {
    switch (block.kind) {
      case 'line':
        return [answerLine(block.planned, ids.of('line'))]
      case 'section': {
        if (block.flat) return [heading(block.heading), ...componentsOf(block.blocks, detail, width, ids)]
        const id = ids.of('section')
        return [{ id, kind: 'section', components: [heading(block.heading), ...componentsOf(block.blocks, detail, width, ids)] }]
      }
      case 'signature':
      case 'photos':
        return mediaComponents(block, width, ids)
      case 'table': {
        const columns = detail.map((planned, index): TableColumn => ({
          id: `column-${index + 1}`,
          header: planned.field.label,
          width: 'fill',
          align: planned.field.type === 'integer' || planned.field.type === 'decimal' ? 'right' : 'left',
          value: valueOf(planned, 'detail'),
        }))
        return [
          ...(block.heading === undefined ? [] : [heading(block.heading)]),
          { id: 'table', kind: 'table', dataset: 'detail', columns, emptyText: EMPTY, repeatHeader: true },
        ]
      }
    }
  })
}

/** How many components `components` hold, those in sections and in columns included, as a region counts them. */
export function counted(components: readonly Component[]): number {
  return components.reduce((sum, component) => {
    if (component.kind === 'section') return sum + 1 + counted(component.components)
    if (component.kind === 'columns') return sum + 1 + component.columns.reduce((slots, slot) => slots + counted(slot.components), 0)
    return sum + 1
  }, 0)
}

/** The regions and the styles of a report titled `title`, of `blocks` and the table's `detail`, on a line `width` wide. */
export function laidOut(
  title: string,
  blocks: readonly Block[],
  detail: readonly Planned[],
  width: number,
): { readonly regions: Regions; readonly styles: readonly PrintStyle[] } {
  const body = componentsOf(blocks, detail, width, new Ids())
  // A section is headed, flat or not, and holds every other section and any table in it.
  const headed = blocks.some((block) => block.kind === 'section' || (block.kind === 'table' && block.heading !== undefined))
  return {
    regions: {
      reportHeader: [{ id: 'title', kind: 'text', style: STYLES.title.id, content: [text(title)] }],
      pageHeader: [],
      body,
      pageFooter: [{ id: 'page-number', kind: 'text', style: STYLES.footer.id, content: [{ kind: 'pageNumber' }, text(' / '), { kind: 'pageCount' }] }],
      summary: [],
    },
    styles: [STYLES.title, ...(headed ? [STYLES.heading] : []), STYLES.footer],
  }
}
