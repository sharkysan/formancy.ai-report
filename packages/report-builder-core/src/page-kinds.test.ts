import { languageDiagnostics } from '@formancy/report-core'
import { componentAt, emptyReport, mmToPt, ptToMm, reportWords, validateReport } from '@formancy/report-spec'
import type { Component, ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { chartChoices, chartFault, chartFits, chartSteps } from './chart-question.js'
import { imageSteps } from './image-size.js'
import { columnChoices } from './table-columns.js'
import { eInvoiceReport } from './image-test-support.js'
import { pageBlocks } from './page-blocks.js'
import { PAGE_KINDS, pageOffers } from './page-kinds.js'
import { pageParts } from './questions.js'
import { editorOver } from './test-support.js'
import { editorText } from './text.js'

/** A code, a new page, a chart and a further table, put on a page by somebody who never saw its outline (0139). */

const text = (id: string, words: string): Component => ({ id, kind: 'text', content: [{ kind: 'text', text: words }] })
const gap = (id: string, height: number): Component => ({ id, kind: 'spacer', height })
const CHF = { kind: 'currency', currency: { kind: 'code', code: 'CHF' }, scale: 2 } as const
const row = (field: string) => ({ dataset: 'detail', field }) as const

/** An invoice's page: a sender, white, the rows with their total, white, and two sentences. */
function page(more: Partial<ReportDefinition> = {}): ReportDefinition {
  const base = emptyReport('page', 'Page', 'en')
  const report: ReportDefinition = {
    ...base,
    datasets: {
      detail: {
        id: 'lines',
        fields: [
          { id: 'article', type: 'string', label: 'Article', nullable: false },
          { id: 'what', type: 'string', label: 'Description', nullable: false },
          { id: 'many', type: 'decimal', label: 'Quantity', nullable: false, scale: 1 },
          { id: 'amount', type: 'decimal', label: 'Amount', nullable: false, scale: 2 },
        ],
      },
    },
    aggregates: [{ id: 'total', fn: 'sum', of: { kind: 'field', field: row('amount') } }],
    regions: {
      ...base.regions,
      reportHeader: [text('sender', 'Formancy'), gap('sender-gap', 18), text('address', 'Meier')],
      body: [
        gap('table-gap', 14),
        {
          id: 'positions',
          kind: 'table',
          name: 'Items',
          dataset: 'detail',
          columns: [
            { id: 'article', header: 'Article', width: 80, align: 'left', value: { kind: 'field', field: row('article') } },
            { id: 'what', header: 'Description', width: 'fill', align: 'left', value: { kind: 'field', field: row('what') } },
            { id: 'amount', header: 'Amount', width: 90, align: 'right', value: { kind: 'field', field: row('amount'), format: CHF } },
          ],
          sort: [{ field: row('article'), direction: 'asc' }],
          totals: [{ cells: [{ column: 'amount', value: { kind: 'aggregate', aggregate: 'total', over: 'report', format: CHF } }] }],
          emptyText: 'Nothing',
          repeatHeader: true,
        },
      ],
      summary: [gap('terms-gap', 10), text('terms', 'Payable in 30 days'), gap('thanks-gap', 6), text('thanks', 'Thank you')],
    },
    ...more,
  }
  const outcome = validateReport(report)
  if (!outcome.valid) throw new Error(outcome.errors.map(({ code, path }) => `${code} ${path}`).join(', '))
  return report
}

const over = (report = page()) => {
  const { editor, session } = editorOver(report)
  const lines = (): readonly string[] => {
    const { reportHeader, body, summary } = session.document().regions
    return [...reportHeader, ...body, ...summary].map((component) => (component.kind === 'spacer' ? String(component.height) : component.id))
  }
  const offers = (index: number) =>
    Object.fromEntries(pageOffers(session.document(), pageBlocks(editor.state()), editor.state().palette, index, 'en').map(({ kind, why }) => [kind, why]))
  const put = (kind: (typeof PAGE_KINDS)[number], place: number): string | null => {
    const outcome = editor.dispatch({ type: 'insertOnPage', kind, place })
    return outcome.ok ? null : outcome.message
  }
  const selected = (): string => {
    const { selection } = editor.state()
    return selection !== null && 'id' in selection ? selection.id : ''
  }
  const made = () => componentAt(session.document(), selected())?.component
  return { editor, session, lines, offers, put, made, names: () => pageParts(editor.state()).page.map(({ name }) => name) }
}

describe('what may be put at a place', () => {
  // A chart offered in the letter's head was refused once it was chosen, by "nothing was moved".
  test('is said before it is chosen, with where it may stand', () => {
    const { offers } = over()
    expect(Object.keys(offers(1))).toEqual([...PAGE_KINDS])
    expect(offers(1)).toMatchObject({
      text: null,
      qrCode: null,
      chart: 'That can stand further down only, under “Meier”.',
      table: 'That can stand further down only, under “Meier”.',
      pageBreak: 'That can stand further down only, under “Meier”.',
    })
    expect(offers(2)).toMatchObject({ chart: null, table: null, pageBreak: null })
    expect(offers(4)).toMatchObject({ chart: null, table: null, pageBreak: null })
  })

  // A letter reads no rows, and was told to declare a detail dataset with a text, date or number field.
  test('is no chart and no table where the document has no rows', () => {
    const { offers } = over(
      page({ datasets: {}, aggregates: [], regions: { ...emptyReport('a', 'A', 'en').regions, reportHeader: [text('sender', 'Formancy')] } }),
    )
    const none = 'This is made of a list, of items for example, and this document has none.'
    expect(offers(1)).toMatchObject({ chart: none, table: none })
  })

  test('is one table in an e-invoice', () => {
    const { offers, editor } = over(eInvoiceReport())
    expect(offers(pageBlocks(editor.state()).length).table).toBe('An e-invoice has one table, and this is one.')
  })
})

describe('a new page', () => {
  test('begins where it is put, is called so, and is taken off with nothing left behind', () => {
    const { editor, session, lines, put, names } = over()
    const before = session.document()
    expect(put('pageBreak', 4)).toBeNull()
    // The white between the two sentences stays the second's: a page's end needs none.
    expect(lines().slice(-5)).toEqual(['10', 'terms', 'page-break', '6', 'thanks'])
    expect(names()).toEqual(['Formancy', 'Meier', 'Items', 'Payable in 30 days', 'New page', 'Thank you'])
    editor.dispatch({ type: 'removeFromPage', key: 'page-break' })
    expect(session.document().regions).toEqual(before.regions)
  })

  // An empty page is what somebody gets who puts a page's end over the first thing, under the last, or twice.
  test('is refused where one of the two would be empty, and does not go there', () => {
    const { editor, offers, put, lines } = over()
    expect([offers(0).pageBreak, offers(5).pageBreak]).toEqual([
      'Nothing stands over this: the page begins here already.',
      'Nothing stands under this: the new page would be empty.',
    ])
    put('pageBreak', 3)
    expect([offers(3).pageBreak, offers(4).pageBreak]).toEqual(['A new page begins here already.', 'A new page begins here already.'])
    const now = lines()
    expect(editor.dispatch({ type: 'moveOnPage', key: 'page-break', place: 6 }).ok).toBe(false)
    expect(lines()).toEqual(now)
  })

  // Moved, it took the white of the place it came to, and two sentences stood close together where it had been.
  test('takes no white from what it passes', () => {
    const { editor, lines, put } = over()
    put('pageBreak', 3)
    expect(lines().slice(3)).toEqual(['14', 'positions', 'page-break', '10', 'terms', '6', 'thanks'])
    editor.dispatch({ type: 'moveOnPage', key: 'page-break', place: 5 })
    expect(lines().slice(3)).toEqual(['14', 'positions', '10', 'terms', 'page-break', '6', 'thanks'])
  })
  // Between two ends stood a sentence: with that taken off, a page was printed with nothing on it.
  test('goes with the only thing that stood between it and another', () => {
    const { editor, session, put, lines } = over()
    put('pageBreak', 3)
    put('pageBreak', 5)
    expect(lines().filter((id) => id.startsWith('page-break'))).toHaveLength(2)
    editor.dispatch({ type: 'removeFromPage', key: 'terms' })
    expect(lines().filter((id) => id.startsWith('page-break'))).toEqual(['page-break'])
    editor.dispatch({ type: 'undo' })
    expect(lines().filter((id) => id.startsWith('page-break'))).toHaveLength(2)
    // Moved away it leaves none either, and at the end of the page none stays without a slip under it.
    editor.dispatch({ type: 'moveOnPage', key: 'terms', place: 0 })
    editor.dispatch({ type: 'removeFromPage', key: 'thanks' })
    expect(lines().filter((id) => id.startsWith('page-break'))).toEqual([])
    expect(session.document().paymentPart).toBeUndefined()
  })
})

// On the invoice the white over the table stands at the end of the head: a chart put between the two touched the table.
test('what is put over the table has white under it, wherever the page keeps that', () => {
  const base = page()
  const { put, lines } = over(
    page({ regions: { ...base.regions, reportHeader: [...base.regions.reportHeader, gap('head-gap', 20)], body: base.regions.body.slice(1) } }),
  )
  put('chart', 2)
  expect(lines().slice(2, 7)).toEqual(['address', '20', 'chart', '20', 'positions'])
})

// "Table", "Table" and "Table" in the list, one under another.
test('the second of its name has a number behind it', () => {
  const { put, names } = over()
  for (let count = 0; count < 3; count += 1) put('table', 4)
  expect(names().filter((name) => name.startsWith('Table'))).toEqual(['Table 3', 'Table 2', 'Table'])
})

describe('a further table', () => {
  test('prints the rows as the one that is there, every column to be ticked, and no total twice', () => {
    const { session, put, made, editor } = over()
    const [first] = session.document().regions.body.filter(({ kind }) => kind === 'table')
    expect(put('table', 4)).toBeNull()
    const table = made()
    expect(table).toMatchObject({ kind: 'table', name: 'Table', emptyText: 'Nothing', sort: [{ field: row('article'), direction: 'asc' }] })
    expect([table !== undefined && 'columns' in table && table.columns, table !== undefined && 'totals' in table]).toEqual([
      first?.kind === 'table' && first.columns,
      false,
    ])
    expect(editor.dispatch({ type: 'showColumn', id: table?.id ?? '', column: 'amount', shown: false }).ok).toBe(true)
    // "Amount (table/amount)": two tables of the same headings were told apart where there was nothing to tell apart.
    const parts = pageParts(editor.state()).page.flatMap(({ holds }) => holds.filter(({ kind }) => kind === 'table'))
    expect(parts.map((node) => columnChoices(session.document(), node, editorText('en')).map(({ label }) => label))).toEqual([
      ['Article', 'Description', 'Amount'],
      ['Article', 'Description', 'Amount'],
    ])
    expect(editor.state().status.text).toBe('Amount is not printed any more.')
  })
})

// A confirmation of an order has a table of its material, one of its work and one of what came back: put under the
// first, a packing list printed the hours as well.
test('a further table prints the rows of the one it is put under', () => {
  const [items] = page().regions.body.slice(-1)
  if (items?.kind !== 'table') throw new Error('no table')
  const { totals: _, ...plain } = items
  const some = { ...plain, id: 'large', name: 'Large', rowsWhen: { cel: 'row.amount > dec("100")' }, columns: items.columns.slice(0, 2) }
  const base = page()
  const { put, made } = over(page({ regions: { ...base.regions, summary: [some, ...base.regions.summary] } }))
  expect(put('table', 4)).toBeNull()
  expect(made()).toMatchObject({ rowsWhen: some.rowsWhen, columns: some.columns })
  expect(put('table', 3)).toBeNull()
  expect(made()).toMatchObject({ columns: items.columns })
  expect(made()).not.toHaveProperty('rowsWhen')
})

describe('a chart', () => {
  // The quantities by article number, plain, is what the first number and the first word of the rows made of it.
  test('shows what the report adds up, by what its table has most room for, as that prints it', () => {
    const { put, made } = over()
    expect(put('chart', 4)).toBeNull()
    expect(made()).toMatchObject({
      name: 'Chart',
      chart: 'bar',
      width: mmToPt(170),
      category: { field: row('what') },
      series: [{ label: 'Amount', fn: 'sum', of: row('amount') }],
      valueFormat: CHF,
    })
  })

  // Five descriptions under five bars had no room beside each other, and the page was printed no more.
  test('begins as one the customers’ rows have room for', () => {
    const rows = (whats: readonly string[], amount = '10.00') => whats.map((what, at) => ({ article: `R-${String(at)}`, what, many: '1', amount }))
    const words = ['Maintenance of the ventilation, flat rate', 'Filter F7 for the block', 'Working time, technician']
    const { session } = over()
    const report = session.document()
    const [pie, named, bars] = [
      { by: 'what', form: 'pie' },
      { by: 'what', form: 'bar' },
      { by: 'article', form: 'bar' },
    ] as const
    expect(chartFits(report, [rows(words)])).toEqual([pie, named])
    // A word is not broken, and a name of more than three lines is a paragraph (0140): then by what is short.
    expect(chartFits(report, [rows(['Donaudampfschifffahrtsgesellschaftskapitänsmütze', 'Filter', 'Work', 'Way', 'Tape'])])).toEqual([pie, bars])
    expect(chartFits(report, [rows([...words, `${words.join(', ')}, and whatever else there was to be done with all of them`])])).toEqual([pie, bars])
    // A refund is no share of a whole, and more things than there are colours are no pie: bars, by words that stand beside each other.
    expect(chartFits(report, [rows(words, '-5.00')])).toEqual([named])
    const many = Array.from({ length: 9 }, (_, at) => `Something with a long name, number ${String(at)}`)
    expect(chartFits(report, [rows(words), rows(many)])).toEqual([bars])
    expect(chartFits(report, [rows(Array.from({ length: 60 }, (_, at) => `Something ${String(at)}`))])).toEqual([])
    const { editor, made } = over()
    editor.dispatch({ type: 'insertOnPage', kind: 'chart', place: 4, chart: { by: 'article', form: 'bar' } })
    expect(made()).toMatchObject({ chart: 'bar', category: { field: row('article') } })
  })

  // "Too many entries", with three of them: it was a refund. And "make it larger", which it could not be.
  test('says what keeps it from being printed', () => {
    const { editor, session, put, made } = over()
    put('chart', 4)
    const id = made()?.id ?? ''
    const rows = (count: number, what: string, amount = '10.00') =>
      Array.from({ length: count }, (_, at) => ({ article: `R-${String(at)}`, what: `${what} ${String(at)}`, many: '1', amount }))
    const fault = (...of: Parameters<typeof rows>) => chartFault(session.document(), id, [rows(...of)])
    expect(fault(9, 'Maintenance of the ventilation, flat rate')).toBe('names')
    editor.dispatch({ type: 'resizeImage', id, larger: false })
    expect([fault(4, 'Working time'), fault(9, 'Maintenance of the ventilation, flat rate')]).toEqual(['small', 'names'])
    editor.dispatch({ type: 'showChart', id, form: 'pie' })
    expect([fault(3, 'Filter', '-1.00'), fault(9, 'Filter'), fault(3, 'Filter')]).toEqual(['refund', 'many', 'small'])
    expect(chartFault(session.document(), 'terms', [])).toBeNull()
  })

  // On the quotation the very first press of Smaller left a page nobody could print.
  test('is not made so narrow that its names stand beside each other no more', () => {
    const { editor, session, put, made } = over()
    put('chart', 4)
    const id = made()?.id ?? ''
    const steps = (count: number, what: string) =>
      chartSteps(session.document(), id, [Array.from({ length: count }, (_, at) => ({ what: `${what}${String(at)}`, amount: '1.00' }))])
    // "It could hardly be made out any smaller", of a chart half a page wide: it is the names that have no room.
    expect([steps(12, 'A-1001'), steps(3, 'A-1001')]).toMatchObject([
      { smaller: false, names: true },
      { smaller: true, names: false },
    ])
    for (let step = 0; step < 9; step += 1) editor.dispatch({ type: 'resizeImage', id, larger: true })
    expect(steps(3, 'A-1001').larger).toBe(false)
  })

  // A confirmation of an order knows "goods", "service" and "return", and writes each in words: German paper said "goods".
  test('is split by what the page prints, and not by a code of the data', () => {
    const base = page()
    const { detail } = base.datasets
    if (detail === undefined) throw new Error('no rows')
    const coded = { ...detail, fields: [{ id: 'kind', type: 'string' as const, label: 'Kind', nullable: false }, ...detail.fields] }
    const { put, made, session } = over(page({ datasets: { detail: coded } }))
    const rows = [
      { kind: 'goods', article: 'R-1', what: 'A long description of the first of the two', many: '1', amount: '-1.00' },
      { kind: 'service', article: 'R-2', what: 'A long description of the second of the two', many: '1', amount: '2.00' },
    ]
    expect(chartFits(session.document(), [rows])).toEqual([{ by: 'what', form: 'bar' }])
    put('chart', 4)
    expect(chartChoices(session.document(), made()?.id ?? '', editorText('en'))?.by.choices.map(({ value }) => value)).toEqual(['article', 'what'])
  })

  test('as wide as the page it grows on in height', () => {
    const { editor, put, made } = over()
    put('chart', 4)
    const box = (): readonly number[] => {
      const chart = made()
      return chart?.kind === 'chart' ? [chart.width, chart.height].map((side) => Math.round(ptToMm(side))) : []
    }
    const [width, height = 0] = box()
    editor.dispatch({ type: 'resizeImage', id: made()?.id ?? '', larger: true })
    const [after, taller = 0] = box()
    expect([after, Math.abs(taller - height * 1.25) <= 1]).toEqual([width, true])
    // Smaller it keeps the height its words need, and larger again it is first as wide as it was.
    for (let step = 0; step < 5; step += 1) editor.dispatch({ type: 'resizeImage', id: made()?.id ?? '', larger: false })
    const [narrow = 0, low] = box()
    expect([narrow >= 80 && narrow < 100, low]).toEqual([true, 50])
    editor.dispatch({ type: 'resizeImage', id: made()?.id ?? '', larger: true })
    expect(box()).toEqual([Math.round(narrow * 1.25), 50])
  })

  test('is asked what it shows, by what and in which form, and its title says so still', () => {
    const { editor, session, put, made } = over()
    put('chart', 4)
    const id = made()?.id ?? ''
    const asked = () => chartChoices(session.document(), id, editorText('en'))
    // No number is what it is split by: each row had a slice of its own, "Amount by Amount".
    expect(asked()).toEqual({
      shows: {
        choices: [
          { value: 'many', label: 'Quantity' },
          { value: 'amount', label: 'Amount' },
          { value: '#', label: 'Number of entries' },
        ],
        value: 'amount',
      },
      by: {
        choices: [
          { value: 'article', label: 'Article' },
          { value: 'what', label: 'Description' },
        ],
        value: 'what',
      },
      form: { choices: ['Bars', 'Line', 'Pie'].map((label, at) => ({ value: ['bar', 'line', 'pie'][at], label })), value: 'bar' },
    })
    expect(made()).toMatchObject({ title: 'Amount by Description' })
    expect(made()).not.toHaveProperty('valueLabels')
    editor.dispatch({ type: 'showChart', id, shows: 'many', form: 'pie' })
    expect([made(), editor.state().status.text]).toMatchObject([
      {
        chart: 'pie',
        valueLabels: true,
        title: 'Quantity by Description',
        series: [{ label: 'Quantity', of: row('many') }],
        valueFormat: { kind: 'number', scale: 1 },
      },
      'The chart shows: Quantity by Description.',
    ])
    editor.dispatch({ type: 'undo' })
    expect(made()).toMatchObject({ chart: 'bar', title: 'Amount by Description' })
    // A title somebody wrote is theirs.
    editor.dispatch({ type: 'setProperty', key: '/title', value: 'What it went into' })
    editor.dispatch({ type: 'showChart', id, shows: '#', by: 'article' })
    expect(made()).toMatchObject({ title: 'What it went into', series: [{ label: 'Count', fn: 'count' }], category: { field: row('article'), order: 'asc' } })
    expect(editor.dispatch({ type: 'showChart', id, shows: 'article' }).ok).toBe(false)
    expect(editor.dispatch({ type: 'showChart', id, by: 'many' }).ok).toBe(false)
  })

  test('of several series is asked for the rest, and calls each as the table does', () => {
    const { put: draw, made: drawn } = over()
    draw('chart', 4)
    const one = drawn()
    if (one?.kind !== 'chart') throw new Error('no chart')
    const two: Component = { ...one, series: [...one.series, { id: 'more', label: 'More', fn: 'count' }] }
    const report = page({ regions: { ...page().regions, summary: [two] } })
    const asked = chartChoices(report, one.id, editorText('en'))
    expect([asked?.shows, asked?.form.choices.map(({ value }) => value)]).toEqual([null, ['bar', 'line']])
    expect(chartChoices(report, 'nothing', editorText('en'))).toBeNull()
    const base = page()
    const [table] = base.regions.body.slice(-1)
    if (table?.kind !== 'table') throw new Error('no table')
    const called = { ...table, columns: table.columns.map((column) => (column.id === 'amount' ? { ...column, header: 'Price' } : column)) }
    const { put, made } = over(page({ regions: { ...base.regions, body: [called] } }))
    put('chart', 4)
    expect(made()).toMatchObject({ title: 'Price by Description', series: [{ label: 'Price' }] })
  })
})

// A visitor who reads English meets the invoice in English (0153). A part
// put there in the report's own words left that language lacking them, and
// the Preview refused the page they were looking at.
test('a part put on a report in several languages keeps each language whole, and Undo takes the words with it', () => {
  const spoken = page()
  const held = {
    ...spoken,
    translations: [{ locale: 'fr-CH', words: reportWords(spoken).map(({ text }) => ({ word: text, text })), expressions: [] }],
  }
  const { editor, session, put } = over(held)
  expect(put('text', 4)).toBeNull()
  expect(session.document().translations?.[0]?.words).toContainEqual({ word: 'New text', text: 'Nouveau texte' })
  expect(languageDiagnostics(session.document(), 'fr-CH').filter(({ code }) => code === 'word-missing')).toEqual([])
  expect(put('chart', 2)).toBeNull()
  expect(languageDiagnostics(session.document(), 'fr-CH').filter(({ code }) => code === 'word-missing')).toEqual([])
  editor.dispatch({ type: 'undo' })
  editor.dispatch({ type: 'undo' })
  expect(session.document().translations).toEqual(held.translations)
})

describe('a code', () => {
  test('is made larger and smaller, both ways as a square, and never too small to be read', () => {
    const { editor, session, put, made } = over()
    put('qrCode', 1)
    const id = made()?.id ?? ''
    const size = (): number => {
      const code = made()
      return code?.kind === 'qrCode' ? Math.round(ptToMm(code.size)) : 0
    }
    expect(size()).toBe(30)
    editor.dispatch({ type: 'resizeImage', id, larger: true })
    expect(size()).toBe(38)
    for (let step = 0; step < 4; step += 1) editor.dispatch({ type: 'resizeImage', id, larger: false })
    expect([size(), imageSteps(session.document(), id).smaller]).toEqual([15, false])
  })
})
