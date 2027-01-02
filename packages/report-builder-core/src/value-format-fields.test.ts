import { updateColumn } from '@formancy/report-core'
import { componentAt } from '@formancy/report-spec'
import type { TableComponent, TextComponent } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import type { EditorOutcome } from './model-actions.js'
import type { PropertyField } from './model-properties.js'
import { invoicedScenarioReport } from './scenario-e-invoice.js'
import { billedReport, editorOver, richReport } from './test-support.js'

/**
 * How a value in a sentence, and a table column, print (0157): the fields
 * a chart already has, offered only where they fit the type, a format the
 * choices do not know held as it stands, and an e-invoice refusal on the
 * field in report-core's sentence.
 */

function ok(outcome: EditorOutcome): void {
  if (!outcome.ok) throw new Error(`refused: ${outcome.code} ${outcome.message}`)
}

function field(fields: readonly PropertyField[], key: string): PropertyField {
  const found = fields.find((candidate) => candidate.key === key)
  if (found === undefined) throw new Error(`no field ${key} among ${fields.map((candidate) => candidate.key).join(', ')}`)
  return found
}

const labels = (fields: readonly PropertyField[]): string[] => fields.map((candidate) => candidate.label)

describe('how a value prints', () => {
  test('names the value, offers what fits a date, and takes a long date back in one undo', () => {
    const report = richReport()
    const dated = {
      id: 'intro',
      kind: 'text' as const,
      content: [{ kind: 'parameter' as const, parameter: 'from', format: { kind: 'date' as const, style: 'medium' as const } }],
    }
    const { editor, session } = editorOver({
      ...report,
      regions: { ...report.regions, body: report.regions.body.map((component) => (component.id === 'intro' ? dated : component)) },
    })
    ok(editor.dispatch({ type: 'select', id: 'intro' }))
    const fields = editor.state().properties.fields
    expect(field(fields, '/content/0/format/printedAs')).toMatchObject({ label: 'From printed as', value: 'date:medium' })
    expect(field(fields, '/content/0/format/printedAs').options?.map((option) => option.label)).toEqual(['Unchanged', 'Short date', 'Medium date', 'Long date'])
    ok(editor.dispatch({ type: 'setProperty', key: '/content/0/format/printedAs', value: 'date:long' }))
    expect((componentAt(session.document(), 'intro')?.component as TextComponent).content[0]).toMatchObject({ format: { kind: 'date', style: 'long' } })
    ok(editor.dispatch({ type: 'undo' }))
    expect((componentAt(session.document(), 'intro')?.component as TextComponent).content[0]).toMatchObject({ format: { kind: 'date', style: 'medium' } })
  })

  test('offers capitals only for a text, and a number or an amount for a decimal', () => {
    const { editor } = editorOver()
    ok(editor.dispatch({ type: 'select', id: 'title' }))
    expect(field(editor.state().properties.fields, '/content/1/format/printedAs').options?.map((option) => option.label)).toEqual([
      'Unchanged',
      'Capitals',
      'Small letters',
    ])
    ok(editor.dispatch({ type: 'select', id: 'lines', column: 'amount' }))
    expect(field(editor.state().properties.fields, '/value/format/printedAs').options?.map((option) => option.label)).toEqual(['Unchanged', 'Number', 'Amount'])
    ok(editor.dispatch({ type: 'setProperty', key: '/value/format/printedAs', value: 'number' }))
    expect(labels(editor.state().properties.fields)).toEqual(expect.arrayContaining(['Amount printed as', 'Decimal places', 'Group digits']))
    expect(field(editor.state().properties.fields, '/value/format/scale').value).toBe('2')
  })

  test('keeps a format the choices do not know as the report holds it', () => {
    const report = richReport()
    const held = { kind: 'number' as const, scale: 2, grouping: false }
    const next = updateColumn(report, 'lines', 'amount', { value: { kind: 'field', field: { dataset: 'detail', field: 'amount' }, format: held } })
    if (!next.ok) throw new Error(next.message)
    const { editor } = editorOver(next.report)
    ok(editor.dispatch({ type: 'select', id: 'lines', column: 'amount' }))
    expect(field(editor.state().properties.fields, '/value/format/printedAs')).toMatchObject({ value: 'held' })
    expect(field(editor.state().properties.fields, '/value/format/printedAs').options?.map((option) => option.label)).toContain('As the report holds it')
    expect(field(editor.state().properties.fields, '/value/format/scale').value).toBe('2')
  })

  test('shows an e-invoice refusal on Decimal places, in the core’s sentence', () => {
    const { editor, session } = editorOver(invoicedScenarioReport())
    ok(editor.dispatch({ type: 'select', id: 'lines', column: 'amount' }))
    ok(editor.dispatch({ type: 'setProperty', key: '/value/format/scale', value: '1' }))
    expect(field(editor.state().properties.fields, '/value/format/scale').error).toContain('prints it at 1 places')
    expect(field(editor.state().properties.fields, '/value').error).toBeUndefined()
    expect((componentAt(session.document(), 'lines')?.component as TableComponent).columns.find((column) => column.id === 'amount')?.value).toMatchObject({
      format: { scale: 1 },
    })
  })

  test('offers a table’s total no format field, and a payment part’s amount none', () => {
    const { editor } = editorOver(richReport())
    ok(editor.dispatch({ type: 'select', id: 'lines' }))
    expect(
      editor
        .state()
        .properties.fields.map((candidate) => candidate.key)
        .some((key) => key.includes('/format')),
    ).toBe(false)
    const billed = editorOver(billedReport())
    ok(billed.editor.dispatch({ type: 'select', part: 'paymentPart' }))
    expect(
      billed.editor
        .state()
        .properties.fields.map((candidate) => candidate.key)
        .some((key) => key.includes('/format')),
    ).toBe(false)
  })
})
