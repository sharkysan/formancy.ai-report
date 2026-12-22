/**
 * The fields of the data a report reads, listed to be placed, and what each
 * becomes where it is put (0106): over an editor, since the place, the edit
 * and the selection after it are the editor's.
 */
import { insertColumn } from '@formancy/report-core'
import type { ReportDefinition, TableColumn } from '@formancy/report-spec'
import { componentAt, FIELD_TYPES, MAX_TABLE_COLUMNS, walkComponents } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import type { ReportEditor } from './editor.js'
import type { FieldSubject } from './model-data.js'
import { editorOver, richReport } from './test-support.js'
import { targetBeside, targetNear } from './targets.js'
import { EDITOR_LOCALES, editorText } from './text.js'

const t = editorText('en')
const header = (field: string): FieldSubject => ({ dataset: 'header', field })
const detail = (field: string): FieldSubject => ({ dataset: 'detail', field })

/** `report` with none of its tables. */
function withoutTables(report: ReportDefinition): ReportDefinition {
  const regions = Object.fromEntries(Object.entries(report.regions).map(([region, list]) => [region, list.filter((component) => component.kind !== 'table')]))
  const { aggregates: _aggregates, ...rest } = report
  return { ...rest, aggregates: [], regions: regions as unknown as ReportDefinition['regions'] }
}

/** Starts placing `subject`, and gives the places it is offered. */
function placing(editor: ReportEditor, subject: FieldSubject) {
  expect(editor.dispatch({ type: 'startDrag', subject, via: 'keyboard' })).toEqual({ ok: true })
  return editor.state().dropTargets
}

const tableOf = (editor: ReportEditor, report: ReportDefinition) => {
  const table = walkComponents(report).find(({ component }) => component.kind === 'table')?.component
  if (table?.kind !== 'table') throw new Error('the report has no table')
  const now = componentAt(report, table.id)?.component
  return { id: table.id, columns: now?.kind === 'table' ? now.columns : [], editor }
}

describe('the data’s fields', () => {
  // A person looks for a field by its name and knows it by what it holds; a
  // list of ids would be the contract read aloud.
  test('are listed by the dataset that gives them, each with its label and what it holds', () => {
    const { editor } = editorOver()
    const { groups, empty } = editor.state().data
    expect(empty).toBeNull()
    expect(groups.map(({ dataset, label }) => [dataset, label])).toEqual([
      ['header', 'Once per report'],
      ['detail', 'Once per row'],
    ])
    expect(groups.map(({ fields }) => fields.map(({ label, type }) => `${label}: ${type}`))).toEqual([
      ['Customer: text', 'Signature: image'],
      ['Site: text', 'SKU: text', 'Amount: number'],
    ])
  })

  // A type the format gains without a word for it would be listed as nothing.
  test('have a word for every type the format has, in every language', () => {
    for (const locale of EDITOR_LOCALES) {
      const words = FIELD_TYPES.map((type) => editorText(locale)(`data.type.${type}`))
      expect(new Set(words).size, locale).toBe(FIELD_TYPES.length)
    }
  })

  // Two fields of one label, as a customer's city and a supplier's, are two
  // buttons a screen reader could not tell apart.
  test('with one label are told apart by their ids', () => {
    const report = richReport()
    const fields = report.datasets.header?.fields ?? []
    const twice = {
      ...report,
      datasets: { ...report.datasets, header: { id: 'order-header', fields: [...fields, { id: 'payer', type: 'string', label: 'Customer', nullable: true }] } },
    } as ReportDefinition
    const labels = editorOver(twice)
      .editor.state()
      .data.groups[0]?.fields.map((field) => field.label)
    expect(labels).toEqual(['Customer (customer)', 'Signature', 'Customer (payer)'])
  })

  test('are said to be none for a report that reads no data', () => {
    const { datasets: _datasets, ...rest } = withoutTables(richReport())
    const bare = { ...rest, datasets: {}, regions: { reportHeader: [], pageHeader: [], body: [], pageFooter: [], summary: [] } } as unknown as ReportDefinition
    expect(editorOver(bare).editor.state().data).toEqual({ groups: [], empty: 'This report reads no data.' })
  })
})

describe('a field read once per report', () => {
  // Bound, and not its label typed: a text that says "Customer" prints the
  // word on every customer's letter.
  test('becomes a text that prints it, where it is put, selected, and one undo away', () => {
    const { editor, session } = editorOver()
    const before = session.document()
    const target = placing(editor, header('customer')).at(-1)
    expect(editor.state().drag?.title).toBe(t('places.insert', { kind: 'Customer' }))
    expect(editor.dispatch({ type: 'placeAt', index: target?.index ?? -1 })).toEqual({ ok: true })
    const { selection } = editor.state()
    const id = selection !== null && 'id' in selection ? selection.id : ''
    expect(componentAt(session.document(), id)?.component).toEqual({
      id,
      kind: 'text',
      content: [{ kind: 'field', field: { dataset: 'header', field: 'customer' } }],
    })
    expect(editor.dispatch({ type: 'undo' })).toEqual({ ok: true })
    expect(session.document()).toEqual(before)
  })

  // As the data writes it, a date prints 2026-12-22 on a German invoice.
  test('prints a date in the report’s language, and a number to its places', () => {
    const report = richReport()
    const more = [
      { id: 'issued', type: 'date', label: 'Issued', nullable: false },
      { id: 'sum', type: 'decimal', label: 'Sum', nullable: false, scale: 2 },
      { id: 'pages', type: 'integer', label: 'Pages', nullable: false },
    ]
    const { editor, session } = editorOver({
      ...report,
      datasets: { ...report.datasets, header: { id: 'order-header', fields: [...(report.datasets.header?.fields ?? []), ...more] } },
    } as ReportDefinition)
    const printed = more.map(({ id }) => {
      placing(editor, header(id))
      expect(editor.dispatch({ type: 'placeAt', index: 0 })).toEqual({ ok: true })
      const { selection } = editor.state()
      const component = componentAt(session.document(), selection !== null && 'id' in selection ? selection.id : '')?.component
      return component?.kind === 'text' && component.content[0]?.kind === 'field' ? component.content[0].format : component
    })
    expect(printed).toEqual([{ kind: 'date', style: 'medium' }, { kind: 'number', scale: 2, grouping: true }, undefined])
  })

  test('becomes an image that draws it, where it holds one', () => {
    const { editor, session } = editorOver()
    placing(editor, header('signature'))
    expect(editor.dispatch({ type: 'placeAt', index: 0 })).toEqual({ ok: true })
    const { selection } = editor.state()
    expect(componentAt(session.document(), selection !== null && 'id' in selection ? selection.id : '')?.component).toMatchObject({
      kind: 'image',
      source: { kind: 'field', field: { dataset: 'header', field: 'signature' } },
    })
  })
})

describe('a field read once per row', () => {
  // On the page, outside a table, there is no row to read it of: every place
  // it is offered is between two columns, or at either end.
  test('goes among a table’s columns, at any of its places, titled and aligned as what it holds', () => {
    const { editor, session } = editorOver()
    const { id, columns } = tableOf(editor, session.document())
    const targets = placing(editor, detail('amount'))
    expect(targets.map(({ location }) => location)).toEqual([...columns, null].map((_, column) => ({ table: id, column })))
    expect(targets[1]?.label).toContain(columns[0]?.header)
    expect(editor.dispatch({ type: 'placeAt', index: 1 })).toEqual({ ok: true })
    const now = tableOf(editor, session.document()).columns
    expect(now).toHaveLength(columns.length + 1)
    expect(now[1]).toMatchObject({
      header: 'Amount',
      width: 60,
      align: 'right',
      value: { kind: 'field', field: { dataset: 'detail', field: 'amount' }, format: { kind: 'number', scale: 2, grouping: true } },
    })
    expect(new Set(now.map((column) => column.id)).size).toBe(now.length)
    expect(editor.state().selection).toEqual({ id, column: now[1]?.id })
  })

  // Two columns that fill the rest share it: in a full table a second one
  // left the first too narrow for its own words, and the renderer refuses a
  // word its column does not hold.
  test('leaves the column that fills the rest room for a word, and is narrower for it', () => {
    const report = richReport()
    const wide = JSON.parse(JSON.stringify(report)) as ReportDefinition
    const { editor, session } = editorOver(wide)
    const { columns } = tableOf(editor, session.document())
    const room = editor.state().canvas.boxes.find((box) => box.kind === 'table')?.pt.width ?? 0
    const fixed = columns.reduce((sum, column) => sum + (column.width === 'fill' ? 0 : column.width), 0)
    const fills = columns.filter((column) => column.width === 'fill').length
    let taken = fixed
    for (;;) {
      placing(editor, detail('sku'))
      expect(editor.dispatch({ type: 'placeAt', index: 0 })).toEqual({ ok: true })
      const width = tableOf(editor, session.document()).columns[0]?.width
      if (typeof width !== 'number') throw new Error('the column fills the rest')
      taken += width
      if (width < 64) {
        // The last that fits is narrowed to leave the rest its room, or is as narrow as a column is made.
        expect(width === 36 || room - taken >= fills * 96).toBe(true)
        break
      }
      expect(room - taken).toBeGreaterThanOrEqual(fills * 96)
    }
  })

  // A report with no table has nowhere for a column: the field brings the
  // table it is printed in, rather than be refused everywhere.
  test('brings a table of that one column into a report that has none', () => {
    const { editor, session } = editorOver(withoutTables(richReport()))
    expect(placing(editor, detail('sku')).every(({ location }) => 'region' in location)).toBe(true)
    expect(editor.dispatch({ type: 'placeAt', index: 0 })).toEqual({ ok: true })
    expect(tableOf(editor, session.document()).columns).toMatchObject([{ header: 'SKU', value: { kind: 'field', field: { dataset: 'detail', field: 'sku' } } }])
  })

  // A table prints no image (the format's rule), so a drag that started
  // would find no place and never say why.
  test('that holds an image is listed and says why it cannot be placed', () => {
    const report = richReport()
    const detailFields = report.datasets.detail?.fields ?? []
    const photos = {
      ...report,
      datasets: {
        ...report.datasets,
        detail: { id: 'order-lines', fields: [...detailFields, { id: 'photo', type: 'image', label: 'Photo', nullable: true }] },
      },
    } as ReportDefinition
    const { editor } = editorOver(photos)
    const reason = t('data.rowImage', { name: 'Photo' })
    expect(editor.state().data.groups[1]?.fields.at(-1)).toMatchObject({ label: 'Photo', unavailable: reason })
    expect(editor.dispatch({ type: 'startDrag', subject: detail('photo'), via: 'pointer' })).toEqual({ ok: false, code: 'unavailable', message: reason })
    expect(editor.state().drag).toBeNull()
  })

  // At the format's bound a column more is refused, so a full table is no
  // place: offering it would end every drop there in a refusal.
  test('is offered no place in a table that is full', () => {
    const { editor, session } = editorOver()
    const { id, columns } = tableOf(editor, session.document())
    // Filled by a host, a point wide each, since a column of a field's own width would leave the page before the table is full.
    const more = Array.from({ length: MAX_TABLE_COLUMNS - columns.length }, (_, at) => ({ ...(columns[0] as TableColumn), id: `more-${String(at)}`, width: 1 }))
    for (const column of more) expect(session.apply((report) => insertColumn(report, id, 0, column), { label: 'a host’s edit' })).toMatchObject({ ok: true })
    expect(placing(editor, detail('sku'))).toEqual([])
    expect(editor.state().drag?.nowhere).toBe(t('places.none', { name: 'SKU' }))
  })
})

describe('the places between a table’s columns', () => {
  // The line a person sees is upright, so the nearest one is found across the
  // table; measured down, as a component's place is, every column's line is
  // equally near.
  test('are found by how far across the table the pointer is, and only over it', () => {
    const { editor } = editorOver()
    const targets = placing(editor, detail('amount'))
    const [first, second] = targets
    if (first === undefined || second === undefined) throw new Error('the table offers no two places')
    expect(first.px.height).toBeGreaterThan(first.px.width)
    const y = first.px.y + first.px.height / 2
    expect(targetNear(targets, { x: first.px.x + 1, y })).toBe(0)
    expect(targetNear(targets, { x: second.px.x - 1, y })).toBe(1)
    expect(targetNear(targets, { x: second.px.x, y: first.px.y - 40 })).toBeNull()
  })

  // Over the outline a column's row is a place too, by its key: its table's
  // id is every column's.
  test('are found beside a column’s outline row', () => {
    const { editor } = editorOver()
    const targets = placing(editor, detail('amount'))
    const key = targets[1]?.afterId ?? ''
    expect(targetBeside(targets, key, 'before')).toBe(0)
    expect(targetBeside(targets, key, 'after')).toBe(1)
  })
})

describe('a field being placed', () => {
  // Undone from under the drag, a field the report no longer reads would
  // drop as a component bound to nothing.
  test('is let go of once the report no longer has it', () => {
    const report = richReport()
    const fields = report.datasets.header?.fields ?? []
    const wider = {
      ...report,
      datasets: { ...report.datasets, header: { id: 'order-header', fields: [...fields, { id: 'town', type: 'string', label: 'Town', nullable: true }] } },
    }
    const { editor, session } = editorOver(wider as ReportDefinition)
    placing(editor, header('town'))
    expect(session.apply(() => ({ ok: true, report }), { label: 'a host’s edit' })).toMatchObject({ ok: true })
    expect(editor.state().drag).toBeNull()
  })

  test('that the report does not have is refused, and nothing dragged', () => {
    const { editor } = editorOver()
    expect(editor.dispatch({ type: 'startDrag', subject: header('nobody'), via: 'pointer' })).toMatchObject({ ok: false, code: 'not-found' })
    expect(editor.state().drag).toBeNull()
  })
})
