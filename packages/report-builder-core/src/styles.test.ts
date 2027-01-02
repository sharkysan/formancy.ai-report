/**
 * The report's styles in the properties (0156): a list after the languages,
 * each style with where it is used, add, change and delete, a used style
 * deleted only after a replacement, a name changed in one step, and a
 * style Anpassen made for one text under a heading of its own. Every edit
 * goes through report-core and is one undo step.
 */
import { emptyReport } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import type { EditorState } from './model.js'
import type { EditorOutcome } from './model-actions.js'
import type { PropertyGroup } from './model-properties.js'
import { editorOver } from './test-support.js'

function ok(outcome: EditorOutcome): void {
  expect(outcome).toEqual({ ok: true })
}

const header = (field: string) => ({ dataset: 'header' as const, field })

/** The invoice's address on three texts, as the starter has it. */
function invoice(): ReportDefinition {
  return {
    ...emptyReport('invoice', 'Invoice', 'en'),
    styles: [
      { id: 'title', size: 16, bold: true },
      { id: 'address', size: 10 },
      { id: 'grand', size: 10.5, bold: true },
      { id: 'sender', size: 8, color: '#555555' },
    ],
    datasets: {
      header: {
        id: 'invoice',
        fields: [
          { id: 'customer', type: 'string', label: 'Customer', nullable: false },
          { id: 'street', type: 'string', label: 'Street', nullable: false },
          { id: 'buildingNumber', type: 'string', label: 'Building number', nullable: false },
          { id: 'postcode', type: 'string', label: 'Postcode', nullable: false },
          { id: 'city', type: 'string', label: 'Town', nullable: false },
          { id: 'issuedOn', type: 'date', label: 'Date', nullable: false },
        ],
      },
    },
    regions: {
      reportHeader: [
        { id: 'customer', kind: 'text', style: 'address', content: [{ kind: 'field', field: header('customer') }] },
        {
          id: 'street',
          kind: 'text',
          style: 'address',
          content: [
            { kind: 'field', field: header('street') },
            { kind: 'text', text: ' ' },
            { kind: 'field', field: header('buildingNumber') },
          ],
        },
        {
          id: 'city',
          kind: 'text',
          style: 'address',
          content: [
            { kind: 'field', field: header('postcode') },
            { kind: 'text', text: ' ' },
            { kind: 'field', field: header('city') },
          ],
        },
        {
          id: 'issued',
          kind: 'text',
          content: [{ kind: 'field', field: header('issuedOn'), format: { kind: 'date', style: 'medium' } }],
        },
        { id: 'title', kind: 'text', style: 'title', content: [{ kind: 'text', text: 'Invoice' }] },
        { id: 'terms', kind: 'text', content: [{ kind: 'text', text: 'Payment within 30 days.' }] },
      ],
      pageHeader: [],
      body: [],
      pageFooter: [],
      summary: [],
    },
  }
}

function groups(state: EditorState): PropertyGroup[] {
  return state.properties.rows.flatMap((row) => ('group' in row ? [row.group] : []))
}

function group(state: EditorState, key: string): PropertyGroup | undefined {
  return groups(state).find((candidate) => candidate.key === key)
}

function field(state: EditorState, key: string) {
  return state.properties.fields.find((candidate) => candidate.key === key)
}

describe('the report’s styles', () => {
  // Without a list, a person can pick a style on a text and never change
  // what it prints, which is the gap 0156 fills.
  test('stand after the languages, each with how many places use it', () => {
    const { editor } = editorOver(invoice())
    const keys = groups(editor.state()).map(({ key }) => key)
    expect(keys.indexOf('/styles')).toBeGreaterThan(keys.indexOf('/translations'))
    expect(group(editor.state(), '/styles/address')?.label).toContain('address')
    expect(group(editor.state(), '/styles/address')?.label).toMatch(/3/)
    const jumps = group(editor.state(), '/styles/address')?.actions.filter((action) => action.action.type === 'select') ?? []
    expect(jumps.map((action) => action.action)).toEqual([
      { type: 'select', id: 'customer' },
      { type: 'select', id: 'street' },
      { type: 'select', id: 'city' },
    ])
  })

  // The three places are shown before the size changes, so that whoever
  // makes the address smaller sees every line that will follow.
  test('show the three places of address before it is made smaller, and one undo takes it back', () => {
    const { editor, session } = editorOver(invoice())
    expect(group(editor.state(), '/styles/address')?.actions.filter((action) => action.action.type === 'select')).toHaveLength(3)
    ok(editor.dispatch({ type: 'openStyle', id: 'address' }))
    expect(field(editor.state(), '/styles/address/size')?.value).toBe('10')
    ok(editor.dispatch({ type: 'setProperty', key: '/styles/address/size', value: '8' }))
    expect(session.document().styles.find(({ id }) => id === 'address')?.size).toBe(8)
    expect(session.document().regions.reportHeader.filter((component) => component.kind === 'text' && component.style === 'address')).toHaveLength(3)
    ok(editor.dispatch({ type: 'undo' }))
    expect(session.document().styles.find(({ id }) => id === 'address')?.size).toBe(10)
    expect(session.canUndo()).toBe(false)
  })

  // A put cannot rename: without updating every user, the old id is gone
  // and the session refuses the report.
  test('rename a style in one step: the new name, every user, the old style gone', () => {
    const { editor, session } = editorOver(invoice())
    ok(editor.dispatch({ type: 'openStyle', id: 'address' }))
    ok(editor.dispatch({ type: 'setProperty', key: '/styles/address/id', value: 'postal' }))
    expect(session.document().styles.map(({ id }) => id)).toContain('postal')
    expect(session.document().styles.map(({ id }) => id)).not.toContain('address')
    expect(session.document().regions.reportHeader.filter((component) => 'style' in component && component.style === 'postal')).toHaveLength(3)
    ok(editor.dispatch({ type: 'undo' }))
    expect(session.document().styles.map(({ id }) => id)).toContain('address')
    expect(session.document().regions.reportHeader.filter((component) => 'style' in component && component.style === 'address')).toHaveLength(3)
  })

  // An unused style asked about would make every delete a question nobody
  // needs. A used one deleted without a replacement leaves unknown-style.
  test('deletes an unused style without a question, and a used one only after a replacement', () => {
    const unused = invoice()
    const { editor, session } = editorOver({
      ...unused,
      styles: [...unused.styles, { id: 'spare', size: 7 }],
    })
    ok(editor.dispatch({ type: 'askRemoveStyle', id: 'spare' }))
    expect(session.document().styles.some(({ id }) => id === 'spare')).toBe(false)
    expect(group(editor.state(), '/styles/spare')).toBeUndefined()

    const used = editorOver(invoice())
    ok(used.editor.dispatch({ type: 'askRemoveStyle', id: 'address' }))
    expect(used.session.document().styles.some(({ id }) => id === 'address')).toBe(true)
    expect(field(used.editor.state(), '/styles/address/replacement')).toBeDefined()
    ok(used.editor.dispatch({ type: 'setProperty', key: '/styles/address/replacement', value: '' }))
    ok(used.editor.dispatch({ type: 'replaceStyle' }))
    expect(used.session.document().styles.some(({ id }) => id === 'address')).toBe(false)
    expect(used.session.document().regions.reportHeader.find((component) => component.id === 'customer')?.style).toBeUndefined()
    ok(used.editor.dispatch({ type: 'undo' }))
    expect(used.session.document().styles.some(({ id }) => id === 'address')).toBe(true)
    expect(used.session.document().regions.reportHeader.find((component) => component.id === 'customer')?.style).toBe('address')
  })

  // Anpassen mints a style for one text. Mixed with the template's styles
  // it looks like a style the template declared, and a person would change
  // the wrong one.
  test('lists a style Anpassen made for one text under a heading of its own', () => {
    const { editor, session } = editorOver(invoice())
    ok(editor.dispatch({ type: 'select', id: 'terms' }))
    ok(editor.dispatch({ type: 'setFont', id: 'terms', change: { bold: true } }))
    ok(editor.dispatch({ type: 'select', id: null }))
    expect(session.document().styles.some(({ id }) => id === 'text-bold')).toBe(true)
    const made = group(editor.state(), '/styles-page')
    expect(made).toBeDefined()
    expect(group(editor.state(), '/styles/text-bold')?.label).toContain('text-bold')
    expect(
      groups(editor.state())
        .map(({ key }) => key)
        .indexOf('/styles/text-bold'),
    ).toBeGreaterThan(
      groups(editor.state())
        .map(({ key }) => key)
        .indexOf('/styles-page'),
    )
  })

  // Die Schrift and die Textausrichtung are feminine: their empty choice
  // is Keine. Der Stil is masculine, so a replacement of none stays Keiner.
  // French agrees with la police and l'alignement. A dash is not a word.
  test('says Keine for an empty font and alignment, and Keiner where the choice is a style', () => {
    const empty = (locale: 'de-CH' | 'fr-CH' | 'en') => {
      const { editor } = editorOver(invoice(), { locale })
      ok(editor.dispatch({ type: 'openStyle', id: 'address' }))
      const font = field(editor.state(), '/styles/address/font')?.options?.[0]?.label
      const align = field(editor.state(), '/styles/address/align')?.options?.[0]?.label
      ok(editor.dispatch({ type: 'askRemoveStyle', id: 'address' }))
      const style = field(editor.state(), '/styles/address/replacement')?.options?.[0]?.label
      return { font, align, style }
    }
    expect(empty('de-CH')).toEqual({ font: 'Keine', align: 'Keine', style: 'Keiner' })
    expect(empty('fr-CH')).toEqual({ font: 'Aucune', align: 'Aucun', style: 'Aucun' })
    expect(empty('en')).toEqual({ font: 'None', align: 'None', style: 'None' })
  })

  // Add puts a style the session accepts, and the list is the report's,
  // so a reload would show it.
  test('adds a style in one undo step', () => {
    const { editor, session } = editorOver(invoice())
    ok(editor.dispatch({ type: 'addStyle' }))
    expect(session.document().styles.some(({ id }) => id === 'fresh')).toBe(true)
    expect(session.document().styles.length).toBe(5)
    ok(editor.dispatch({ type: 'undo' }))
    expect(session.document().styles.length).toBe(4)
  })
})
