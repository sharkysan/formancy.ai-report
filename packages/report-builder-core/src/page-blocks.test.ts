import { emptyReport, validateReport } from '@formancy/report-spec'
import type { Component, ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { blockOf, pageBlocks, pageMoves, pagePlaces, placesFor } from './page-blocks.js'
import { chosen, png, recordingStore } from './image-test-support.js'
import { pageParts } from './questions.js'
import { editorOver, richReport } from './test-support.js'

/**
 * The page rearranged by somebody who never saw its outline (0136): what
 * moves as one, where it may go, and that nothing is left behind or lost.
 */

const text = (id: string, words: string, more: object = {}): Component => ({ id, kind: 'text', content: [{ kind: 'text', text: words }], ...more })
const gap = (id: string, height = 12): Component => ({ id, kind: 'spacer', height })

/** An invoice's page: a sender, an address beside the facts, the table under white of its own, the terms and thanks. */
function page(): ReportDefinition {
  const rich = richReport()
  const table = rich.regions.body.find(({ kind }) => kind === 'table') as Component
  const base = emptyReport('page', 'Page', 'en')
  const report: ReportDefinition = {
    ...base,
    datasets: rich.datasets,
    parameters: rich.parameters,
    styles: rich.styles,
    aggregates: rich.aggregates,
    regions: {
      ...base.regions,
      reportHeader: [
        text('sender', 'Formancy'),
        gap('sender-gap', 18),
        {
          id: 'top',
          kind: 'columns',
          columns: [
            { width: 'fill', components: [text('customer', 'Meier'), text('city', 'Bern')] },
            { width: 'fill', components: [text('title', 'Invoice')] },
          ],
        },
        gap('head-gap', 20),
      ],
      body: [table],
      summary: [gap('terms-gap', 10), text('terms', 'Payable in 30 days'), text('thanks', 'Thank you')],
      pageFooter: [text('footer', 'Formancy AG')],
    },
  }
  const outcome = validateReport(report)
  if (!outcome.valid) throw new Error(outcome.errors.map(({ code, path }) => `${code} ${path}`).join(', '))
  return report
}

const blocksOf = (report: ReportDefinition) => pageBlocks(editorOver(report).editor.state())
/** The page from its top: each block's first component that is no white, after the white over it, in points. */
const rhythm = ({ regions }: ReportDefinition): readonly string[] => {
  let white = 0
  return [...regions.reportHeader, ...regions.body, ...regions.summary].flatMap((component) => {
    if (component.kind === 'spacer') {
      white += component.height
      return []
    }
    const said = `${String(white)} ${component.id}`
    white = 0
    return [said]
  })
}
const orderOf = ({ regions }: ReportDefinition): readonly string[] =>
  [regions.reportHeader, regions.body, regions.summary].map((list) => list.map(({ id }) => id).join(' '))

describe('the blocks of a page', () => {
  // The address dragged from beside the facts leaves half a letterhead;
  // the white over a part left behind is a hole where it was.
  test('are what stands under each other, each with the white over it, and what stands beside each other is one', () => {
    expect(blocksOf(page()).map(({ ids, names }) => [ids.join(' '), names.join('|')])).toEqual([
      ['sender', 'Formancy'],
      ['sender-gap top', 'Meier|Invoice'],
      [page().regions.body[0]?.id, blocksOf(page())[2]?.names[0]],
      ['terms-gap terms', 'Payable in 30 days'],
      ['thanks', 'Thank you'],
    ])
  })

  test('have a place before, between and after them, called by what is over it', () => {
    const places = pagePlaces(blocksOf(page()), 'en')
    expect(places).toHaveLength(6)
    expect([places[0]?.label, places[2]?.label, places[5]?.label]).toEqual([
      'Insert before “Formancy”',
      'Insert after “Meier and Invoice”',
      'Insert after “Thank you”',
    ])
    // A page with nothing on it was a dead end: no part, and nothing to press.
    expect(pagePlaces(blocksOf(emptyReport('blank', 'Blank', 'en')), 'en').map(({ label }) => label)).toEqual(['Insert something here'])
  })
})

describe('a block moved', () => {
  // The white went with what was moved: a sentence put over another stuck to
  // the table, and the gap stood between the two.
  test('leaves the page’s white where it was, and what is selected in it stays selected, in one undo step', () => {
    const { editor, session } = editorOver(page())
    const before = session.document()
    editor.dispatch({ type: 'select', id: 'terms' })
    expect(rhythm(before).slice(-2)).toEqual(['10 terms', '0 thanks'])
    expect(editor.dispatch({ type: 'moveOnPage', key: 'terms', place: 5 }).ok).toBe(true)
    expect(rhythm(session.document()).slice(-2)).toEqual(['10 thanks', '0 terms'])
    expect(editor.state().selection).toEqual({ id: 'terms' })
    expect(editor.state().status.text).toBe('“Payable in 30 days” stands under “Thank you” now.')
    expect(editor.dispatch({ type: 'undo' }).ok).toBe(true)
    expect(session.document()).toEqual(before)
  })

  // A person sees one page and no regions: "up" from under the table went
  // nowhere, since the summary ended there; and what was under it stuck to
  // the table, which now stood over it.
  test('goes over the table into the region before it, and back, and nothing sticks to the table', () => {
    const { editor, session } = editorOver(page())
    const table = page().regions.body[0]?.id
    const moves = pageMoves(session.document(), pageBlocks(editor.state()), 'terms')
    expect(moves?.up).toBe(2)
    editor.dispatch({ type: 'moveOnPage', key: 'terms', place: moves?.up ?? -1 })
    expect(rhythm(session.document())).toEqual(['0 sender', '18 top', '20 terms', `10 ${String(table)}`, '12 thanks'])
    expect(session.document().regions.reportHeader.some(({ id }) => id === 'terms')).toBe(true)
    const back = pageMoves(session.document(), pageBlocks(editor.state()), 'terms')
    editor.dispatch({ type: 'moveOnPage', key: 'terms', place: back?.down ?? -1 })
    expect(rhythm(session.document()).slice(2)).toEqual([`20 ${String(table)}`, '10 terms', '12 thanks'])
  })

  test('is found by anything in it, and by none of the white', () => {
    const blocks = blocksOf(page())
    expect(blockOf(blocks, 'city')?.key).toBe('top')
    expect(blockOf(blocks, 'head-gap')).toBeUndefined()
    expect(blockOf(blocks, 'footer')).toBeUndefined()
  })

  test('is offered no place the report refuses it, nor the two it stands between', () => {
    const report = page()
    const blocks = blocksOf(report)
    expect(placesFor(report, blocks, 'sender')).not.toContain(0)
    expect(placesFor(report, blocks, 'sender')).not.toContain(1)
    for (const place of placesFor(report, blocks, 'sender')) {
      const { editor } = editorOver(report)
      expect([place, editor.dispatch({ type: 'moveOnPage', key: 'sender', place }).ok]).toEqual([place, true])
    }
    const { editor, session } = editorOver(report)
    const before = session.document()
    for (const place of [0, 1, -1, 7, 0.5]) expect(editor.dispatch({ type: 'moveOnPage', key: 'sender', place }).ok).toBe(false)
    expect(session.document()).toBe(before)
    expect(pageMoves(report, blocks, 'sender')?.up).toBeNull()
  })
})

describe('something new on the page', () => {
  test('stands at the place, with as much white over it as what follows has, and is selected', () => {
    const { editor, session } = editorOver(page())
    const before = session.document()
    expect(editor.dispatch({ type: 'insertOnPage', kind: 'text', place: 3 }).ok).toBe(true)
    const [white, added] = session.document().regions.summary
    expect(white).toMatchObject({ kind: 'spacer', height: 10 })
    expect(added).toMatchObject({ kind: 'text' })
    expect(editor.state().selection).toEqual({ id: added?.id })
    expect(orderOf(session.document())[2]?.endsWith(' terms-gap terms thanks')).toBe(true)
    editor.dispatch({ type: 'undo' })
    expect(session.document()).toEqual(before)
  })

  // Put between the address and the table it landed under the table's white:
  // tight on the table, with a hole over it.
  test('between two regions leaves the white over what follows where it is', () => {
    const { editor, session } = editorOver(page())
    editor.dispatch({ type: 'insertOnPage', kind: 'text', place: 2 })
    const header = session.document().regions.reportHeader.map(({ kind, id }) => (id === 'head-gap' ? id : kind))
    expect(header).toEqual(['text', 'spacer', 'columns', 'spacer', 'text', 'head-gap'])
  })

  test('goes first and last, and on a page with nothing on it', () => {
    const { editor, session } = editorOver(page())
    editor.dispatch({ type: 'insertOnPage', kind: 'text', place: 0 })
    expect(
      session
        .document()
        .regions.reportHeader.map(({ kind }) => kind)
        .slice(0, 3),
    ).toEqual(['text', 'spacer', 'text'])
    editor.dispatch({ type: 'insertOnPage', kind: 'text', place: pageBlocks(editor.state()).length })
    expect(session.document().regions.summary.at(-1)).toMatchObject({ kind: 'text' })
    const blank = editorOver(emptyReport('blank', 'Blank', 'en'))
    expect(blank.editor.dispatch({ type: 'insertOnPage', kind: 'text', place: 0 }).ok).toBe(true)
    expect(blank.session.document().regions.reportHeader.map(({ kind }) => kind)).toEqual(['text'])
  })

  // A line and white are in no list of the page's parts: put there by
  // somebody, they could never be found, moved or taken away again.
  test('that prints no words has a name, and is a part of the page', () => {
    const { editor } = editorOver(page())
    for (const kind of ['line', 'spacer'] as const) editor.dispatch({ type: 'insertOnPage', kind, place: 5 })
    const names = pageParts(editor.state()).page.map(({ name }) => name)
    expect(names.slice(-2).toSorted()).toEqual(['Line', 'Spacer'])
    expect(editor.state().status.text).toBe('Inserted Spacer.')
  })

  test('is refused where there is no such place or kind, and changes nothing', () => {
    const { editor, session } = editorOver(page())
    const before = session.document()
    expect(editor.dispatch({ type: 'insertOnPage', kind: 'text', place: 6 }).ok).toBe(false)
    expect(editor.dispatch({ type: 'insertOnPage', kind: 'chart' as 'text', place: 0 }).ok).toBe(false)
    expect(session.document()).toBe(before)
  })
})

describe('a picture put on the page', () => {
  // Added to the report first and inserted after, as the builder says to, it
  // was two steps, and "Picture" was greyed until the first was done.
  test('is declared and stands at the place in one undo step, in its own proportions, selected', async () => {
    const { editor, session } = editorOver(page(), { images: recordingStore() })
    const before = session.document()
    expect((await editor.addImage(chosen('stamp.png', png(4, 1)), { place: 5 })).ok).toBe(true)
    const image = session.document().regions.summary.at(-1)
    expect(image).toMatchObject({ kind: 'image', source: { kind: 'asset', asset: 'stamp' } })
    expect(image?.kind === 'image' ? Math.round((image.width / image.height) * 10) / 10 : 0).toBeCloseTo(4, 0)
    expect(editor.state().selection).toEqual({ id: image?.id })
    editor.dispatch({ type: 'undo' })
    expect(session.document()).toEqual(before)
    expect((await editor.addImage(chosen('stamp.png', png(4, 1)), { place: 9 })).ok).toBe(false)
    expect(session.document()).toEqual(before)
  })
})

describe('a part taken off the page', () => {
  // The next one was selected, and stood open where the button had been: a
  // second press took that too.
  test('leaves its white to what follows, and nothing selected', () => {
    const { editor, session } = editorOver(page())
    editor.dispatch({ type: 'select', id: 'terms' })
    expect(editor.dispatch({ type: 'removeFromPage', key: 'terms' }).ok).toBe(true)
    expect(rhythm(session.document()).slice(-2)).toEqual([`20 ${String(page().regions.body[0]?.id)}`, '10 thanks'])
    expect([editor.state().selection, editor.state().status.text]).toEqual([null, '“Payable in 30 days” removed.'])
  })

  // "Remove" at the address took the invoice's number and date with it.
  test('from beside another leaves the other where it is', () => {
    const { editor, session } = editorOver(page())
    editor.dispatch({ type: 'removeFromPage', key: 'customer' })
    const block = session.document().regions.reportHeader.find(({ id }) => id === 'top')
    expect(block).toMatchObject({ columns: [{ components: [] }, { components: [{ id: 'title' }] }] })
    expect(editor.dispatch({ type: 'removeFromPage', key: 'title' }).ok).toBe(true)
    expect(orderOf(session.document())[0]).toBe('sender head-gap')
  })
})
