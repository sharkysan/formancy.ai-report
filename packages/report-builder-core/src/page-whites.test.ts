import { emptyReport, mmToPt, validateReport } from '@formancy/report-spec'
import type { Component, ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { pageBlocks } from './page-blocks.js'
import { pageWhites } from './page-whites.js'
import { editorOver, richReport } from './test-support.js'

/**
 * The white between two things on the page as one measure (0137): what a
 * reader sees between them, however many spacers the report makes it of,
 * set in millimetres and never left in two pieces.
 */

const text = (id: string, words: string, more: object = {}): Component => ({ id, kind: 'text', content: [{ kind: 'text', text: words }], ...more })
const gap = (id: string, height: number, more: object = {}): Component => ({ id, kind: 'spacer', height, ...more })
const rule = (id: string): Component => ({ id, kind: 'line', thickness: 0.75, color: '#000000' })

function page(regions: Partial<ReportDefinition['regions']>): ReportDefinition {
  const rich = richReport()
  const base = emptyReport('page', 'Page', 'en')
  const { datasets, parameters, styles, aggregates } = rich
  const report: ReportDefinition = { ...base, datasets, parameters, styles, aggregates, regions: { ...base.regions, ...regions } }
  const outcome = validateReport(report)
  if (!outcome.valid) throw new Error(outcome.errors.map(({ code, path }) => `${code} ${path}`).join(', '))
  return report
}

const table = richReport().regions.body.find(({ kind }) => kind === 'table') as Component
/** A sender, an address, the table under white of both regions, a rule in the white under it, the terms, and thanks right under them. */
const letter = (): ReportDefinition =>
  page({
    reportHeader: [text('sender', 'Formancy'), gap('sender-gap', 18), text('customer', 'Meier'), gap('head-gap', 20)],
    body: [gap('body-gap', 5), table],
    summary: [gap('rule-gap', 10), rule('rule'), gap('terms-gap', 6), text('terms', 'Payable in 30 days'), text('thanks', 'Thank you'), gap('last', 30)],
  })

/** The upper margin of the paper. */
const MARGIN = mmToPt(20)

const over = (report: ReportDefinition) => {
  const { editor, session } = editorOver(report)
  const whites = () => pageWhites(session.document(), editor.state(), pageBlocks(editor.state()), 'en')
  const said = () => whites().map(({ key, height, places }) => `${String(height)} over ${key} at ${places.join(' ')}`)
  return { editor, session, whites, said }
}

describe('the white of a page', () => {
  // Counted by the spacer, the one over the table was 5 where a reader sees
  // 25, and the 20 of the region before it was nobody's.
  test('is one measure between two things, wherever its spacers stand, none among them, and a rule parts it in two', () => {
    expect(over(letter()).said()).toEqual([
      `${String(MARGIN)} over sender at 0`,
      '18 over customer at 1',
      `25 over ${table.id} at 2`,
      '13 over rule at 3',
      '9 over terms at ',
      '0 over thanks at 4',
    ])
  })

  // The number said 0 beside 20 mm of paper, and 2.1 mm were left where it had been set to none.
  test('holds what the print leaves of itself: the paper’s margin over the first, some around a rule, and some under a first page’s own header', () => {
    const leasts = (regions: Partial<ReportDefinition['regions']>) =>
      over(page(regions))
        .whites()
        .map(({ key, least, edge }) => [key, least, edge])
    expect(
      over(letter())
        .whites()
        .map(({ least }) => least),
    ).toEqual([MARGIN, 0, 0, 3, 3, 0])
    const [head, sender, terms] = [text('head', 'Page'), text('sender', 'Formancy'), text('terms', 'Terms')]
    expect(leasts({ firstPageHeader: [sender], pageHeader: [head], summary: [terms] })).toEqual([
      ['sender', MARGIN, true],
      ['terms', 6, false],
    ])
    // Under a header the report prints on every page nobody knows how far down the first is, but by the print.
    expect(leasts({ pageHeader: [head], summary: [terms] })).toEqual([['terms', 6, false]])
    expect(leasts({ firstPageHeader: [], pageHeader: [head], summary: [terms] })).toEqual([['terms', MARGIN, true]])
  })

  test('is called by what it stands between, and the first by the paper’s edge', () => {
    const labels = over(letter())
      .whites()
      .map(({ label }) => label)
    expect(labels.slice(0, 2)).toEqual(['Space from the paper’s top edge to “Formancy”', 'Space between “Formancy” and “Meier”'])
    expect(labels[4]).toBe('Space between “Line” and “Payable in 30 days”')
  })

  // Put there by somebody, white has a name and is a part of the page: read
  // as a thing among the others, 10 stood where a reader saw 16.
  test('takes in white somebody named, which is a part of the page of its own', () => {
    const { said } = over(page({ summary: [text('terms', 'Terms'), gap('mine', 10, { name: 'Air' }), gap('gap', 6), text('thanks', 'Thanks')] }))
    expect(said()).toEqual([`${String(MARGIN)} over terms at 0`, '16 over thanks at 1 2'])
  })

  // The white over the customer's name moves the invoice's number beside it too, and what is in a frame is the frame's.
  test('is over what stands beside each other as one, and none of what is in a part', () => {
    const address: Component = {
      id: 'top',
      kind: 'columns',
      columns: [
        { width: 'fill', components: [text('customer', 'Meier'), gap('inside', 9), text('city', 'Bern')] },
        { width: 'fill', components: [text('title', 'Invoice')] },
      ],
    }
    const { whites } = over(page({ reportHeader: [text('sender', 'Formancy'), gap('gap', 18), address] }))
    expect(whites().map(({ key, height, draws }) => [key, height, draws.length])).toEqual([
      ['sender', MARGIN, 1],
      ['top', 18, 5],
    ])
  })

  // What is said to be between two parts would be the end of one page and the start of the next.
  test('is none before a page’s end, and after it begins the page', () => {
    const report = page({ summary: [text('terms', 'Terms'), gap('foot', 10), { id: 'end', kind: 'pageBreak' }, gap('head', 6), text('thanks', 'Thanks')] })
    expect(
      over(report)
        .whites()
        .map(({ key, height, begins, label }) => [key, height, begins, label]),
    ).toEqual([
      ['terms', MARGIN, true, 'Space from the paper’s top edge to “Terms”'],
      ['thanks', MARGIN + 6, true, 'Space from the paper’s top edge to “Thanks”'],
    ])
  })
})

describe('white set', () => {
  // Two spacers of which one was set left a reader with the other on top: 15 typed, 22 printed.
  test('is one spacer of that height, in one undo step, and what is selected stays so', () => {
    const { editor, session, said } = over(letter())
    const before = session.document()
    editor.dispatch({ type: 'select', id: 'terms' })
    expect(editor.dispatch({ type: 'setWhite', key: table.id, millimetres: 15 }).ok).toBe(true)
    expect(said()[2]).toBe(`${String(mmToPt(15))} over ${table.id} at 2`)
    expect([session.document().regions.reportHeader.at(-1)?.id, session.document().regions.body.map(({ id }) => id)]).toEqual(['head-gap', [table.id]])
    expect([editor.state().selection, editor.state().status.text]).toEqual([{ id: 'terms' }, 'Space: 15 mm.'])
    editor.dispatch({ type: 'undo' })
    expect(session.document()).toEqual(before)
  })

  test('is put where there was none, and taken away with none', () => {
    const { editor, session } = over(letter())
    const ids = () => session.document().regions.summary.map(({ id, kind }) => (kind === 'spacer' ? kind : id))
    editor.dispatch({ type: 'setWhite', key: 'thanks', millimetres: 7.5 })
    expect(ids()).toEqual(['spacer', 'rule', 'spacer', 'terms', 'spacer', 'thanks', 'spacer'])
    expect(editor.state().status.text).toBe('Space: 7.5 mm.')
    editor.dispatch({ type: 'setWhite', key: 'thanks', millimetres: 0 })
    expect(ids()).toEqual(['spacer', 'rule', 'spacer', 'terms', 'thanks', 'spacer'])
    expect(editor.state().status.text).toBe('No space there any more.')
    // Under a rule there is a millimetre at the least, and to the tenth it is said in that is none of anybody's.
    expect(editor.dispatch({ type: 'setWhite', key: 'terms', millimetres: 1.1 }).ok).toBe(true)
    expect(ids()).toEqual(['spacer', 'rule', 'terms', 'thanks', 'spacer'])
  })

  // The part "Air" in the list would have said 10 mm beside the 16 the page showed, or been left over with nothing in it.
  test('is held by the white somebody named, which goes with none, and with it what was selected', () => {
    const { editor, session } = over(page({ summary: [text('terms', 'Terms'), gap('gap', 6), gap('mine', 10, { name: 'Air' }), text('thanks', 'Thanks')] }))
    editor.dispatch({ type: 'select', id: 'mine' })
    editor.dispatch({ type: 'setWhite', key: 'thanks', millimetres: 20 })
    expect(session.document().regions.summary[1]).toMatchObject({ id: 'mine', height: mmToPt(20) })
    expect([session.document().regions.summary.length, editor.state().selection]).toEqual([3, { id: 'mine' }])
    editor.dispatch({ type: 'setWhite', key: 'thanks', millimetres: 0 })
    expect([session.document().regions.summary.map(({ id }) => id), editor.state().selection]).toEqual([['terms', 'thanks'], null])
  })

  test('is refused where it is no measure, more than a page has room for, or over nothing, and changes nothing', () => {
    const { editor, session } = over(letter())
    const before = session.document()
    for (const millimetres of [-1, Number.NaN, Infinity]) expect(editor.dispatch({ type: 'setWhite', key: 'terms', millimetres }).ok).toBe(false)
    const refused = (key: string, millimetres: number): string => {
      const outcome = editor.dispatch({ type: 'setWhite', key, millimetres })
      return outcome.ok ? '' : outcome.message
    }
    expect(refused('thanks', 400)).toBe('There is room for 257 mm at the most.')
    expect(refused('sender', 15)).toBe('There are 20 mm here at the least.')
    for (const key of ['last', 'city', '']) expect(editor.dispatch({ type: 'setWhite', key, millimetres: 5 }).ok).toBe(false)
    expect(session.document()).toBe(before)
  })
})
