/**
 * A value typed by hand (0120): found by what a host's sample customers
 * have printed, and exchanged for the value that prints it, in one step.
 */
import type { Inline, ReportDefinition, TextComponent } from '@formancy/report-spec'
import { componentAt } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import type { EditorAction } from './model-actions.js'
import type { SampleCustomer, SampleValue } from './samples.js'
import { editorOver, richReport } from './test-support.js'

const customer: Inline = { kind: 'field', field: { dataset: 'header', field: 'customer' } }
const from: Inline = { kind: 'parameter', parameter: 'from', format: { kind: 'date', style: 'long' } }
const text = (words: string, baseline?: 'subscript'): Inline => ({ kind: 'text', text: words, ...(baseline === undefined ? {} : { baseline }) })

const reader = (name: string, values: readonly SampleValue[]): SampleCustomer => ({
  name,
  read: () => ({ ok: true, texts: new Map([['intro', { kind: 'printed', text: name, missing: [] }]]), values }),
})
const MIA = [
  { run: customer, text: 'Mia Frei' },
  { run: from, text: '31.\u00a0Januar 2027' },
]
const TWO = [
  reader('Mia', MIA),
  reader('Jonas', [
    { run: customer, text: 'Jonas Brändli' },
    { run: from, text: '1.\u00a0Mai 2027' },
  ]),
]

/** The introduction of the rich report as `content`, selected, for the sample `customers`. */
function writing(content: readonly Inline[], customers: readonly SampleCustomer[] = TWO, more: Partial<ReportDefinition> = {}) {
  const report = richReport()
  const body = report.regions.body.map((component) => (component.id === 'intro' && component.kind === 'text' ? { ...component, content } : component))
  const over = editorOver({ ...report, ...more, regions: { ...report.regions, body } }, { samples: customers })
  over.editor.dispatch({ type: 'select', id: 'intro' })
  const typed = () => over.editor.state().properties.samples?.typed ?? []
  const intro = () => (componentAt(over.session.document(), 'intro')?.component as TextComponent).content
  return { ...over, typed, intro }
}

describe('a value typed by hand', () => {
  // The page a person looks at is right, and wrong for everyone else.
  test('is said, with the value that would print it', () => {
    const { typed } = writing([text('Dear Mia Frei, until 31. Januar 2027.')])
    expect(typed().map(({ says, use }) => [says, use.label])).toEqual([
      ['“Mia Frei” is typed here, so every customer reads it.', 'Use the value “Customer”'],
      ['“31. Januar 2027” is typed here, so every customer reads it.', 'Use the value “From”'],
    ])
  })

  // Put in as another format's, the date would no longer read as typed.
  test('is exchanged in one step for the value, in the format that prints what was typed', () => {
    const { editor, session, typed, intro } = writing([text('Dear Mia Frei, until 31. Januar 2027 H'), text('2', 'subscript'), text('O')])
    const [name, date] = typed()
    expect(editor.dispatch(date?.use.action as EditorAction)).toEqual({ ok: true })
    expect(intro()).toEqual([text('Dear Mia Frei, until '), from, text(' H'), text('2', 'subscript'), text('O')])
    expect(editor.state().status.text).toBe('Text: what was typed is a value now.')
    expect(editor.state().history.undoLabel).toBe('Use a value for typed text')
    expect(typed().map(({ says }) => says)).toEqual(['“Mia Frei” is typed here, so every customer reads it.'])
    editor.dispatch({ type: 'undo' })
    expect(session.canUndo()).toBe(false)
    // The keyboard goes to the words, since the button it stood on goes.
    expect(name?.use.then).toEqual({ group: '/content' })
  })

  // Two fields of one label: "Use the value Name" would leave a person to
  // try which of the two it is, and the menu of values likewise.
  test('is named as the data’s pane names it, two fields of one label told apart', () => {
    const report = richReport()
    const { header } = report.datasets
    if (header === undefined) throw new Error('the rich report has a header')
    const fields = [...header.fields, { id: 'tenant', type: 'string', label: 'Customer', nullable: false } as const]
    const tenant: Inline = { kind: 'field', field: { dataset: 'header', field: 'tenant' } }
    const read = [reader('Mia', [{ run: tenant, text: 'Mia Frei' }]), reader('Jonas', [{ run: tenant, text: 'Jonas' }])]
    const { editor, typed } = writing([text('Dear Mia Frei')], read, { datasets: { ...report.datasets, header: { ...header, fields } } })
    expect(typed().map(({ use }) => use.label)).toEqual(['Use the value “Customer (tenant)”'])
    const [sentence] = editor.state().properties.fields
    expect(sentence?.sentence?.insert?.offered.map(({ label }) => label)).toEqual([
      'Customer (customer)',
      'Customer (tenant)',
      'Parameter: From',
      'Total: total',
    ])
  })

  // Of the sender's town, a customer's own; of a value all of them share;
  // inside a longer word: said each time, nobody would read the one that counts.
  test.each([
    ['a short word', 'Formancy, Köln', [{ run: customer, text: 'Köln' }], [{ run: customer, text: 'Bonn' }]],
    ['a small number', 'Payable in 30 days', [{ run: customer, text: '30' }], [{ run: customer, text: '60' }]],
    ['a value they share', 'For Mia Frei', MIA, MIA],
    ['a part of a word', 'The Mia Freis', MIA, [{ run: customer, text: 'Jonas' }]],
    ['one customer’s, with nobody to tell it from', 'For Mia Frei', MIA, null],
  ] as const)('is not %s', (_, words, one, other) => {
    const customers = [reader('one', one), ...(other === null ? [] : [reader('other', other)])]
    expect(writing([text(words)], customers).typed()).toEqual([])
  })

  // The longest value there is the one that was typed: of "Mia Frei-Keller"
  // the shorter name would leave "-Keller" behind it.
  test('is the longest that stands there, a value already put in among the words', () => {
    const longer = reader('longer', [{ run: from, text: 'Mia Frei-Keller' }])
    const { typed } = writing([customer, text(' and Mia Frei-Keller')], [...TWO, longer])
    expect(typed().map(({ says }) => says)).toEqual(['“Mia Frei-Keller” is typed here, so every customer reads it.'])
  })

  // A translation's words are kept by the report's own: a value there would be the report's, in every language.
  test('is said in the report’s own language alone', () => {
    const { editor, typed } = writing([text('Dear Mia Frei')], TWO, { translations: [{ locale: 'fr-CH', words: [], expressions: [] }] })
    expect(typed()).toHaveLength(1)
    editor.dispatch({ type: 'setLanguage', locale: 'fr-CH' })
    editor.dispatch({ type: 'select', id: 'intro' })
    expect(typed()).toEqual([])
  })

  // An action held across an edit is of a sentence that is no more.
  test('is not exchanged in another text than it was typed in', () => {
    const { editor, session, typed } = writing([text('Dear Mia Frei')])
    const { action } = typed()[0]?.use ?? {}
    editor.dispatch({ type: 'setProperty', key: '/content', value: 'Hello Mia Frei' })
    const { revision } = editor.state()
    expect(editor.dispatch(action as EditorAction)).toMatchObject({ ok: false, code: 'invalid-value' })
    editor.dispatch({ type: 'select', id: 'gap' })
    expect(editor.dispatch(action as EditorAction)).toMatchObject({ ok: false, code: 'not-found' })
    expect(session.revision()).toBe(revision)
  })
})
