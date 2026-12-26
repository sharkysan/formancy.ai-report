import type { ReportDefinition, TableComponent } from '@formancy/report-spec'
import { componentAt } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import type { EditorOutcome } from './model-actions.js'
import type { OutlineNode, OutlineRegion } from './model.js'
import { columnChoices } from './table-columns.js'
import { eInvoiceReport } from './image-test-support.js'
import { editorOver, richReport } from './test-support.js'
import { EDITOR_LOCALES, editorText } from './text.js'
import type { EditorLocale } from './text.js'

/** A table's columns as ticks, and the tick as one step (0132). */

function ok(outcome: EditorOutcome): void {
  if (!outcome.ok) throw new Error(`refused: ${outcome.code} ${outcome.message}`)
}

const tableIn = (report: ReportDefinition, id = 'lines'): TableComponent => componentAt(report, id)?.component as TableComponent

/** The ticks of `id`, as the editor's words say them. */
/** The outline's row of the component `id`. */
function rowOf(outline: readonly OutlineRegion[], id: string): OutlineNode {
  const walk = (nodes: readonly OutlineNode[]): OutlineNode | undefined =>
    nodes.flatMap((node) => (node.id === id && node.column === undefined ? [node] : (walk(node.children) ?? [])))[0]
  const found = outline.map(({ nodes }) => walk(nodes)).find((node) => node !== undefined)
  if (found === undefined) throw new Error(`no row ${id}`)
  return found
}

function ticks(report: ReportDefinition, id = 'lines', locale: EditorLocale = 'en') {
  const { editor } = editorOver(report, { locale })
  return columnChoices(report, rowOf(editor.state().outline, id), editorText(locale))
}

describe('a table’s columns, shown or not', () => {
  // A total stands in a cell of a column and hides with it: offered as a
  // tick, "Amount" would take the invoice's total off the page of whoever
  // did not want the amounts.
  test('are offered but where a total stands, where a condition decides, and where the table would show none', () => {
    const report = richReport()
    const totals = new Set(
      [...(tableIn(report).totals ?? []), ...(tableIn(report).group === undefined ? [] : [tableIn(report).group?.footer].flat())].flatMap(
        (row) => row?.cells.map(({ column }) => column) ?? [],
      ),
    )
    expect(totals.size).toBeGreaterThan(0)
    const all = ticks(report)
    expect(all.map(({ column }) => column)).toEqual(tableIn(report).columns.map(({ id }) => id))
    for (const { column, available, note, shown } of all) {
      const conditioned = tableIn(report).columns.find(({ id }) => id === column)?.visibleWhen !== undefined
      expect([column, shown, available]).toEqual([column, true, !conditioned && !totals.has(column)])
      expect([column, note]).toEqual([
        column,
        conditioned ? 'This column shows only under a condition.' : totals.has(column) ? 'The totals stand in this column.' : null,
      ])
    }
    // The last one shown is kept; hidden ones can always come back.
    const bare = {
      ...tableIn(report),
      totals: undefined,
      group: undefined,
      columns: tableIn(report)
        .columns.slice(0, 2)
        .map(({ visibleWhen: _w, ...column }, at) => (at === 0 ? column : { ...column, visibleWhen: { cel: 'false' } })),
    }
    const alone = { ...report, regions: { ...report.regions, body: [JSON.parse(JSON.stringify(bare))] } } as ReportDefinition
    expect(ticks(alone).map(({ shown, available, note }) => [shown, available, note])).toEqual([
      [true, false, 'A table shows at least one column.'],
      [false, true, null],
    ])
    expect(columnChoices(report, rowOf(editorOver(report).editor.state().outline, 'intro'), editorText('en'))).toEqual([])
  })

  // Hidden and shown again, a report is the one it was, to its hash: a
  // condition left behind would show in "all settings" as one somebody
  // wrote. One step each way, whatever is selected.
  test('are hidden and shown again by one undo step each, and leave nothing behind', () => {
    const report = richReport()
    const { column, label } = ticks(report).find(({ available }) => available) ?? { column: '', label: '' }
    const { editor, session } = editorOver(report)
    ok(editor.dispatch({ type: 'select', id: 'intro' }))
    ok(editor.dispatch({ type: 'showColumn', id: 'lines', column, shown: false }))
    expect(tableIn(session.document()).columns.find(({ id }) => id === column)?.visibleWhen).toEqual({ cel: 'false' })
    expect([editor.state().status.text, editor.state().selection]).toEqual([`${label} is not printed any more.`, { id: 'intro' }])
    ok(editor.dispatch({ type: 'showColumn', id: 'lines', column, shown: true }))
    expect(session.document()).toEqual(report)
    ok(editor.dispatch({ type: 'undo' }))
    ok(editor.dispatch({ type: 'undo' }))
    expect(session.document()).toEqual(report)
    expect(session.canUndo()).toBe(false)
  })

  // Sent all the same, by a page of an older build: refused with the
  // sentence, the report as it was.
  test('refuse what is not offered, saying why, and an e-invoice’s own columns in the validator’s words', () => {
    const report = richReport()
    const { editor, session } = editorOver(report)
    const held = ticks(report).find(({ note }) => note !== null)
    expect(editor.dispatch({ type: 'showColumn', id: 'lines', column: held?.column ?? '', shown: false })).toMatchObject({
      ok: false,
      code: 'unavailable',
      message: held?.note,
    })
    expect(editor.dispatch({ type: 'showColumn', id: 'lines', column: 'nothing', shown: false })).toMatchObject({ ok: false, code: 'not-found' })
    expect(session.document()).toEqual(report)
    const invoice = eInvoiceReport()
    const table = invoice.regions.body.find(({ kind }) => kind === 'table') as TableComponent
    const opened = editorOver(invoice)
    const named = ticks(invoice, table.id)
      .filter(({ available }) => available)
      .map(({ column }) => opened.editor.dispatch({ type: 'showColumn', id: table.id, column, shown: false }))
    expect(named.some((outcome) => !outcome.ok && outcome.code === 'refused')).toBe(true)
  })

  // A note left in English would be the one sentence of a German page a
  // person cannot read.
  test('are said in each language', () => {
    expect(new Set(EDITOR_LOCALES.map((locale) => ticks(richReport(), 'lines', locale).find(({ note }) => note !== null)?.note)).size).toBe(
      EDITOR_LOCALES.length,
    )
  })
})
