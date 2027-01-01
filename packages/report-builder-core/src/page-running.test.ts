import { emptyReport, validateReport } from '@formancy/report-spec'
import type { Component, ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { firstPageTop, mayTakeOnEveryPage, runningOffers, runningParts } from './page-running.js'
import { pageParts } from './questions.js'
import { billedReport, editorOver, richReport } from './test-support.js'

/**
 * The head and the foot of every page, filled and moved by somebody who
 * adapts a template (0153): what stands there, what may be put there, page
 * 1's own top, and a part that prints once taken onto every page.
 */

function ok(outcome: { readonly ok: boolean; readonly code?: string; readonly message?: string }): void {
  if (!outcome.ok) throw new Error(`refused: ${outcome.code} ${outcome.message}`)
}

const text = (id: string, words: string, more: object = {}): Component => ({ id, kind: 'text', content: [{ kind: 'text', text: words }], ...more })

/** A letter with a running head, a running foot, and a sentence that prints once. */
function letter(): ReportDefinition {
  const base = emptyReport('letter', 'Letter', 'en')
  return {
    ...base,
    regions: {
      ...base.regions,
      pageHeader: [text('running', 'Offer 7')],
      reportHeader: [text('sender', 'Formancy')],
      body: [text('hello', 'Dear customer')],
      summary: [text('terms', 'Payable in 30 days.')],
      pageFooter: [text('page-of', 'Page', { content: [{ kind: 'pageNumber' }] })],
    },
  }
}

const ids = (report: ReportDefinition, region: 'pageHeader' | 'pageFooter' | 'firstPageHeader' | 'summary'): readonly string[] =>
  (report.regions[region] ?? []).map(({ id }) => id)

describe('what stands on every page', () => {
  test('is listed as the head and the foot, even where neither holds anything', () => {
    const blank = emptyReport('blank', 'Blank', 'en')
    const { editor } = editorOver(blank)
    expect(runningParts(editor.state(), 'pageHeader')).toEqual([])
    expect(runningParts(editor.state(), 'pageFooter')).toEqual([])
    expect(pageParts(editor.state()).everyPage).toEqual([])
  })

  test('names the parts of the quotation’s head and foot', () => {
    const { editor } = editorOver(letter())
    expect(runningParts(editor.state(), 'pageHeader').map(({ name }) => name)).toEqual(['Offer 7'])
    expect(runningParts(editor.state(), 'pageFooter').map(({ holds }) => holds.map(({ id }) => id))).toEqual([['page-of']])
  })
})

describe('what may stand on every page', () => {
  test('offers text, a picture, a line and a page number, and greys what prints once', () => {
    const { editor, session } = editorOver(letter())
    const offers = runningOffers(session.document(), editor.state().palette, 'pageHeader', 'en')
    expect(offers.map(({ kind, why }) => [kind, why === null])).toEqual([
      ['text', true],
      ['image', true],
      ['line', true],
      ['pageNumber', true],
      ['table', false],
      ['chart', false],
      ['signingPlace', false],
      ['pageBreak', false],
    ])
    expect(offers.find(({ kind }) => kind === 'table')?.why).toBe('This stands only once on the page, not on every page.')
  })

  test('does not offer a page number on page 1’s own header', () => {
    const report = { ...letter(), regions: { ...letter().regions, firstPageHeader: [text('own', 'Formancy')] } }
    const { editor, session } = editorOver(report)
    const pageNumber = runningOffers(session.document(), editor.state().palette, 'firstPageHeader', 'en').find(({ kind }) => kind === 'pageNumber')
    expect(pageNumber?.why).toBe('A page number stands on every page, from the second where page 1 has a header of its own.')
  })
})

describe('something put on every page', () => {
  test('goes into the head or the foot, is selected, and is one undo step', () => {
    const { editor, session } = editorOver(letter())
    const before = session.document()
    ok(editor.dispatch({ type: 'insertOnRunning', region: 'pageHeader', kind: 'text', place: 1 }))
    expect(ids(session.document(), 'pageHeader')).toHaveLength(2)
    expect(editor.state().selection).toEqual({ id: session.document().regions.pageHeader[1]?.id })
    ok(editor.dispatch({ type: 'insertOnRunning', region: 'pageFooter', kind: 'pageNumber', place: 0 }))
    const numbered = session.document().regions.pageFooter[0]
    expect(numbered?.kind).toBe('text')
    expect(numbered?.kind === 'text' ? numbered.content.map(({ kind }) => kind) : []).toEqual(['text', 'pageNumber', 'text', 'pageCount'])
    expect(validateReport(session.document()).valid).toBe(true)
    editor.dispatch({ type: 'undo' })
    editor.dispatch({ type: 'undo' })
    expect(session.document()).toEqual(before)
  })

  test('a line has a name, so that it is a part of the list', () => {
    const { editor } = editorOver(letter())
    ok(editor.dispatch({ type: 'insertOnRunning', region: 'pageFooter', kind: 'line', place: 1 }))
    expect(runningParts(editor.state(), 'pageFooter').at(-1)?.name).toBe('Line')
  })

  test('is refused where the kind prints once, and changes nothing', () => {
    const { editor, session } = editorOver(letter())
    const before = session.document()
    expect(editor.dispatch({ type: 'insertOnRunning', region: 'pageHeader', kind: 'table', place: 0 }).ok).toBe(false)
    expect(editor.dispatch({ type: 'insertOnRunning', region: 'pageHeader', kind: 'text', place: 9 }).ok).toBe(false)
    expect(session.document()).toBe(before)
  })
})

describe('a part of every page', () => {
  test('moves up and down within its head or its foot, and not onto the page', () => {
    const report: ReportDefinition = {
      ...letter(),
      regions: { ...letter().regions, pageHeader: [text('running', 'Offer 7'), text('firm', 'Formancy')] },
    }
    const { editor, session } = editorOver(report)
    ok(editor.dispatch({ type: 'moveOnRunning', key: 'firm', place: 0 }))
    expect(ids(session.document(), 'pageHeader')).toEqual(['firm', 'running'])
    expect(editor.dispatch({ type: 'moveOnRunning', key: 'firm', place: 9 }).ok).toBe(false)
    expect(ids(session.document(), 'pageHeader')).toEqual(['firm', 'running'])
    expect(session.document().regions.body.map(({ id }) => id)).toEqual(['hello'])
  })

  test('goes, and the last of the head leaves the head empty', () => {
    const { editor, session } = editorOver(letter())
    ok(editor.dispatch({ type: 'removeFromRunning', key: 'running' }))
    expect(session.document().regions.pageHeader).toEqual([])
    expect(editor.state().selection).toBeNull()
  })
})

describe('page 1’s own top', () => {
  test('is the page header, a header of its own, or none', () => {
    expect(firstPageTop(letter())).toBe('same')
    expect(firstPageTop({ ...letter(), regions: { ...letter().regions, firstPageHeader: [text('own', 'Formancy')] } })).toBe('own')
    expect(firstPageTop({ ...letter(), regions: { ...letter().regions, firstPageHeader: [] } })).toBe('none')
  })

  test('chosen as its own, copies the page header without a page number; as none, prints nothing; as the page header, takes the own one away', () => {
    const report: ReportDefinition = {
      ...letter(),
      regions: {
        ...letter().regions,
        pageHeader: [text('running', 'Offer 7'), text('folio', '1', { content: [{ kind: 'pageNumber' }] })],
      },
    }
    const { editor, session } = editorOver(report)
    ok(editor.dispatch({ type: 'setFirstPageTop', choice: 'own' }))
    expect(firstPageTop(session.document())).toBe('own')
    expect(session.document().regions.firstPageHeader?.map(({ kind }) => kind)).toEqual(['text'])
    expect(session.document().regions.firstPageHeader?.[0]?.id).not.toBe('running')
    expect(validateReport(session.document()).valid).toBe(true)
    ok(editor.dispatch({ type: 'setFirstPageTop', choice: 'none' }))
    expect(session.document().regions.firstPageHeader).toEqual([])
    ok(editor.dispatch({ type: 'setFirstPageTop', choice: 'same' }))
    expect(session.document().regions.firstPageHeader).toBeUndefined()
    expect(session.document().regions.pageHeader.map(({ id }) => id)).toEqual(['running', 'folio'])
  })
})

describe('a part that prints once', () => {
  test('is taken onto every page, into the foot, and stays selected', () => {
    const { editor, session } = editorOver(letter())
    expect(mayTakeOnEveryPage(session.document(), 'terms')).toBe(true)
    expect(mayTakeOnEveryPage(session.document(), 'running')).toBe(false)
    ok(editor.dispatch({ type: 'takeOnEveryPage', key: 'terms' }))
    expect(ids(session.document(), 'summary')).toEqual([])
    expect(ids(session.document(), 'pageFooter')).toContain('terms')
    expect(editor.state().selection).toEqual({ id: 'terms' })
    expect(pageParts(editor.state()).everyPage.map(({ holds }) => holds[0]?.id)).toContain('terms')
  })

  test('a sender in the report header goes into the head', () => {
    const { editor, session } = editorOver(letter())
    ok(editor.dispatch({ type: 'takeOnEveryPage', key: 'sender' }))
    expect(ids(session.document(), 'pageHeader')).toContain('sender')
    expect(session.document().regions.reportHeader.map(({ id }) => id)).toEqual([])
  })

  test('a table, a chart and a signing place stay where they print once', () => {
    const rich = richReport()
    expect(mayTakeOnEveryPage(rich, 'lines')).toBe(false)
    expect(mayTakeOnEveryPage(rich, 'sales')).toBe(false)
    expect(mayTakeOnEveryPage(rich, 'customer-signs')).toBe(false)
    const { editor, session } = editorOver(rich)
    const before = session.document()
    expect(editor.dispatch({ type: 'takeOnEveryPage', key: 'lines' }).ok).toBe(false)
    expect(session.document()).toBe(before)
  })
})

describe('a report with a payment part', () => {
  test('still takes a foot, which the format leaves off the last page', () => {
    const { editor, session } = editorOver(billedReport())
    ok(editor.dispatch({ type: 'insertOnRunning', region: 'pageFooter', kind: 'text', place: session.document().regions.pageFooter.length }))
    expect(session.document().regions.pageFooter.length).toBeGreaterThan(0)
    expect(validateReport(session.document()).valid).toBe(true)
  })
})
