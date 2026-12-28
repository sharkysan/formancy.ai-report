import { componentAt, emptyReport, mmToPt, validateReport } from '@formancy/report-spec'
import type { ColumnsComponent, Component, Inline, ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import type { ReportEditor } from './editor.js'
import { imageSteps } from './image-size.js'
import { pageBlocks, pageMoves, placesFor } from './page-blocks.js'
import { besideWhy, rowEdges } from './page-rows.js'
import { pageWhites } from './page-whites.js'
import { windowQuestion } from './page-window.js'
import { pageParts } from './questions.js'
import type { PagePart } from './questions.js'
import { editorOver, richReport } from './test-support.js'

/**
 * The address in an envelope's window (0141), asked as an office thinks of
 * it: none, at the left or at the right, and never a millimetre. On an
 * invoice as the starters lay one out; that every starter with an address
 * is asked, and nothing else of it, is the Studio's to hold, which has them.
 */

const field = (id: string): Inline => ({ kind: 'field', field: { dataset: 'header', field: id } })
const text = (id: string, content: readonly Inline[], more: object = {}): Component => ({ id, kind: 'text', content, ...more })
const words = (said: string): Inline => ({ kind: 'text', text: said })
const gap = (id: string, height: number): Component => ({ id, kind: 'spacer', height })
const LOGO: Component = {
  id: 'logo',
  kind: 'image',
  name: 'Logo',
  source: { kind: 'asset', asset: 'logo' },
  fit: 'contain',
  width: 42.52,
  height: 42.52,
}
const SENDER = text('sender', [words('Formancy Haustechnik AG · Industriestrasse 7 · 3052 Zollikofen')], { style: 'small', name: 'Sender' })
const ADDRESS: Component = {
  id: 'recipient',
  kind: 'section',
  name: 'Customer address',
  components: [text('customer', [field('customer')]), text('street', [field('street')]), text('city', [field('postcode'), words(' '), field('city')])],
}
const FACTS: Component = {
  id: 'facts',
  kind: 'section',
  name: 'Invoice facts',
  components: [
    text('title', [words('Invoice')]),
    text('number', [words('Number: '), field('number')]),
    text('issued-on', [words('Date: '), field('issuedOn')]),
  ],
}
const TABLE = richReport().regions.body.find(({ kind }) => kind === 'table') as Component

/** An invoice on A4 with margins of 20 mm: its letterhead, the address beside its facts, and the table. */
function invoice(regions: Partial<ReportDefinition['regions']> = {}): ReportDefinition {
  const rich = richReport()
  const base = emptyReport('invoice', 'Invoice', 'en')
  const { parameters, aggregates, assets } = rich
  const strings = ['customer', 'street', 'postcode', 'city', 'number'].map((id) => ({ id, type: 'string', label: id, nullable: false }) as const)
  const report: ReportDefinition = {
    ...base,
    page: { ...base.page, margins: { top: 56.69, right: 56.69, bottom: 56.69, left: 56.69 } },
    datasets: {
      ...rich.datasets,
      header: {
        id: 'invoice',
        fields: [...strings, { id: 'issuedOn', type: 'date', label: 'Issued on', nullable: false }, ...rich.datasets.header!.fields.slice(1)],
      },
    },
    parameters,
    aggregates,
    assets,
    styles: [{ id: 'small', size: 8 }, ...rich.styles.filter(({ id }) => id !== 'small')],
    regions: {
      ...base.regions,
      reportHeader: [
        LOGO,
        gap('logo-gap', 12),
        SENDER,
        gap('sender-gap', 12),
        {
          id: 'addresses',
          kind: 'columns',
          columns: [
            { width: 'fill', components: [ADDRESS] },
            { width: 190, components: [FACTS] },
          ],
        },
        gap('head-gap', 18),
      ],
      body: [TABLE],
      ...regions,
    },
  }
  const outcome = validateReport(report)
  if (!outcome.valid) throw new Error(outcome.errors.map(({ code, path, message }) => `${code} ${path} ${message}`).join(', '))
  return report
}

const over = (report: ReportDefinition) => {
  const { editor, session } = editorOver(report)
  return { editor, now: () => session.document() }
}
const partOf = (editor: ReportEditor, id: string): PagePart => pageParts(editor.state()).page.find(({ holds }) => holds.some((node) => node.id === id))!
const asked = (editor: ReportEditor, report: ReportDefinition, id = 'customer') => windowQuestion(report, partOf(editor, id))
const rowOf = (report: ReportDefinition): ColumnsComponent => componentAt(report, 'addresses')?.component as ColumnsComponent
/** What stands in each column of the address's row, by the first id in it, and how wide it is. */
const columnsOf = (report: ReportDefinition): string[] => {
  const first = (component: Component | undefined): string =>
    component === undefined ? 'room' : component.kind === 'section' ? first(component.components[0]) : component.id
  return rowOf(report).columns.map(({ width, components }) => `${first(components[0])} ${String(width)}`)
}
const window = (editor: ReportEditor, side: 'left' | 'right' | null) => editor.dispatch({ type: 'setWindow', key: partOf(editor, 'customer').key, side })
const heights = (report: ReportDefinition, ...ids: string[]): (number | undefined)[] =>
  ids.map((id) => {
    const component = componentAt(report, id)?.component
    return component?.kind === 'spacer' ? component.height : undefined
  })

describe('which part is asked', () => {
  // Asked of the invoice's facts as well, somebody put the number of the
  // invoice in the window; asked of none, nobody finds the choice.
  test('the lines of the page’s head that print words of the header, and nothing else', () => {
    const { editor, now } = over(invoice())
    const parts = pageParts(editor.state()).page
    expect(parts.filter((part) => windowQuestion(now(), part) !== null).map(({ name }) => name)).toEqual(['Customer address'])
    // Lines that say what they are, "Number: " or "Site: ", are a form's.
    const labelled = over(invoice({ reportHeader: [text('one', [words('Customer: '), field('customer')]), text('two', [words('Site: '), field('street')])] }))
    expect(pageParts(labelled.editor.state()).page.filter((part) => windowQuestion(labelled.now(), part) !== null)).toEqual([])
    // Down in the body it is an address still, and says where one stands in a window: the buttons were gone, and nobody knew why.
    const moved = over(invoice({ reportHeader: [SENDER], body: [ADDRESS, TABLE] }))
    expect(asked(moved.editor, moved.now())).toMatchObject({ side: null, left: 'window.place', right: 'window.place' })
    expect(window(moved.editor, 'left')).toMatchObject({ ok: false, code: 'unavailable' })
  })

  test('says the side it is on, and none before one is chosen', () => {
    const { editor, now } = over(invoice())
    expect(asked(editor, now())).toEqual({ side: null, row: null, seen: false, smaller: null, left: null, right: null })
    for (const side of ['left', 'right'] as const) {
      expect(window(editor, side)).toEqual({ ok: true })
      expect(asked(editor, now())).toEqual({ side, row: 'addresses', seen: false, smaller: null, left: null, right: null })
    }
  })
})

describe('the address put in the window', () => {
  // The address is as wide as the window shows from the margin on, and the
  // facts stay where they stood: 19 mm further than the window may show.
  test('at the left, the facts where they are', () => {
    const { editor, now } = over(invoice())
    window(editor, 'left')
    expect(rowOf(now()).envelopeWindow).toBe('left')
    expect(columnsOf(now())).toEqual([`customer ${String(mmToPt(75))}`, 'room fill', 'title 190'])
    expect(validateReport(now()).valid).toBe(true)
  })

  test('at the right, the facts changing sides, and back again', () => {
    const { editor, now } = over(invoice())
    window(editor, 'right')
    expect(columnsOf(now())).toEqual(['title 190', 'room fill', `customer ${String(mmToPt(73))}`])
    expect(validateReport(now()).valid).toBe(true)
    window(editor, 'left')
    expect(columnsOf(now())[0]).toBe(`customer ${String(mmToPt(75))}`)
  })

  // "None" after "right" is what the template was, the white its
  // letterhead gave among it.
  test('and out of it, the row as the template had it', () => {
    const { editor, now } = over(invoice())
    const before = rowOf(now())
    window(editor, 'right')
    expect(window(editor, null)).toEqual({ ok: true })
    expect(rowOf(now())).toEqual(before)
    expect(heights(now(), 'logo-gap')).toEqual([12])
    editor.dispatch({ type: 'undo' })
    editor.dispatch({ type: 'undo' })
    expect(now()).toEqual(invoice())
  })

  // What stands over the address ends over the window's edge, or its foot
  // is seen in it: the white of the letterhead gives the room, and the
  // white right over the address is the window's.
  test('the letterhead moved up out of it by the white in it', () => {
    const { editor, now } = over(invoice())
    expect(heights(now(), 'logo-gap', 'sender-gap')).toEqual([12, 12])
    window(editor, 'left')
    const [gap, over_] = heights(now(), 'logo-gap', 'sender-gap')
    expect(gap).toBeGreaterThan(0)
    expect(gap).toBeLessThan(4)
    expect(over_).toBe(12)
  })

  test('and by that in a first page’s own header', () => {
    const { reportHeader } = invoice().regions
    const { editor, now } = over(invoice({ firstPageHeader: reportHeader.slice(0, 3), reportHeader: reportHeader.slice(4) }))
    window(editor, 'left')
    expect(heights(now(), 'logo-gap')[0]).toBeLessThan(4)
    expect(validateReport(now()).valid).toBe(true)
  })

  // An address by itself is in no row: it gets one, and leaves it again.
  test('by itself, in a row of its own', () => {
    const alone = invoice({ reportHeader: [...invoice().regions.reportHeader.slice(0, 4), ADDRESS] })
    const { editor, now } = over(alone)
    window(editor, 'right')
    const row = now().regions.reportHeader.find((each): each is ColumnsComponent => each.kind === 'columns')
    expect(row?.columns.map(({ components }) => components.length)).toEqual([0, 1])
    expect(window(editor, null)).toEqual({ ok: true })
    expect(now().regions.reportHeader.map(({ id }) => id)).toEqual(alone.regions.reportHeader.map(({ id }) => id))
  })
})

describe('a letterhead with too little white in it', () => {
  // The quotation has a line over its logo: the sender stands in the
  // window over the address, and nobody said so.
  test('is said to be seen in the window, and no more once it is smaller', () => {
    const tall = invoice({ reportHeader: [{ ...LOGO, height: mmToPt(20) }, ...invoice().regions.reportHeader.slice(1)] })
    const { editor, now } = over(tall)
    window(editor, 'left')
    // What to do about it is offered beside it: it was in another part of the list.
    expect(asked(editor, now())).toMatchObject({ side: 'left', seen: true, smaller: { id: 'logo', name: 'Logo' } })
    editor.dispatch({ type: 'resizeImage', id: 'logo', larger: false })
    editor.dispatch({ type: 'resizeImage', id: 'logo', larger: false })
    expect(asked(editor, now())).toMatchObject({ side: 'left', seen: false, smaller: null })
  })
})

describe('why it cannot be', () => {
  const refused = (report: ReportDefinition) => {
    const { editor, now } = over(report)
    const question = asked(editor, now())
    return [question?.left, question?.right]
  }
  const { page } = invoice()

  // Nobody is told that a column is 3 mm too far: what to do is said, or
  // that it is the page.
  test('a page that is no A4 in portrait', () => {
    expect(refused({ ...invoice(), page: { ...page, orientation: 'landscape' } })).toEqual(['window.page', 'window.page'])
    expect(refused({ ...invoice(), page: { ...page, size: 'Letter' } })).toEqual(['window.page', 'window.page'])
  })

  test('a margin the window does not reach', () => {
    const margins = (more: object): ReportDefinition => ({ ...invoice(), page: { ...page, margins: { ...page.margins, ...more } } })
    expect(refused(margins({ left: mmToPt(12) }))).toEqual(['window.margin', null])
    expect(refused(margins({ right: mmToPt(12) }))).toEqual([null, 'window.margin'])
  })

  test('something over it that goes on past where the address begins', () => {
    const tall = invoice({ reportHeader: [{ ...LOGO, height: mmToPt(28) }, ...invoice().regions.reportHeader.slice(1)] })
    expect(refused(tall)).toEqual(['window.over', 'window.over'])
  })

  // The editor refuses what its question says cannot be, in the same words.
  test('said by the act as well', () => {
    const { editor } = over({ ...invoice(), page: { ...page, size: 'Letter' } })
    expect(window(editor, 'left')).toMatchObject({ ok: false, code: 'unavailable', message: expect.stringMatching(/A4/) as string })
  })
})

describe('the page with an address in the window', () => {
  const windowed = () => {
    const opened = over(invoice())
    window(opened.editor, 'left')
    return opened
  }

  // The logo made larger pushed the address out, and the page said nothing
  // or no longer printed.
  test('a picture over it grows no larger than the room there', () => {
    const { editor, now } = windowed()
    expect(imageSteps(now(), 'logo')).toEqual({ larger: false, smaller: true, window: true, beside: 'Sender' })
    expect(editor.dispatch({ type: 'resizeImage', id: 'logo', larger: true })).toMatchObject({
      ok: false,
      message: expect.stringMatching(/envelope/) as string,
    })
    editor.dispatch({ type: 'resizeImage', id: 'logo', larger: false })
    expect(imageSteps(now(), 'logo')).toEqual({ larger: true, smaller: true })
  })

  test('nor is anything put over it, or moved there, that has no room', () => {
    const { editor, now } = windowed()
    const place = pageBlocks(editor.state()).findIndex(({ names }) => names.includes('Customer address'))
    const before = now()
    expect(editor.dispatch({ type: 'insertOnPage', kind: 'signingPlace', place })).toMatchObject({
      ok: false,
      message: expect.stringMatching(/envelope/) as string,
    })
    expect(now()).toBe(before)
    expect(editor.dispatch({ type: 'insertOnPage', kind: 'signingPlace', place: place + 1 })).toMatchObject({ ok: true })
  })

  // The white over the address and under it is the window's: a number of
  // millimetres there would be a wish that prints as nothing.
  test('the white around it is not asked for, and says why', () => {
    const { editor, now } = windowed()
    const whites = pageWhites(now(), editor.state(), pageBlocks(editor.state()), 'en')
    expect(whites.filter((white) => white.window === true).map(({ key }) => key)).toEqual(['addresses', TABLE.id])
    expect(editor.dispatch({ type: 'setWhite', key: 'addresses', millimetres: 30 })).toMatchObject({
      ok: false,
      message: expect.stringMatching(/envelope/) as string,
    })
    // Pulled down, the sender stood in the window, and nobody had said so.
    expect(editor.dispatch({ type: 'setWhite', key: 'sender', millimetres: 2 })).toMatchObject({
      ok: false,
      message: 'There is no more room over the envelope’s window.',
    })
    expect(editor.dispatch({ type: 'resizeImage', id: 'logo', larger: false })).toEqual({ ok: true })
    expect(editor.dispatch({ type: 'setWhite', key: 'sender', millimetres: 3 })).toEqual({ ok: true })
    expect(asked(editor, now())?.seen).toBe(false)
  })

  // Beside the address the window may show the sheet: nothing is put
  // there, and no edge is pulled into it.
  test('nothing is put beside it, and its column has no edge', () => {
    const { editor, now } = windowed()
    const blocks = pageBlocks(editor.state())
    expect(rowEdges(now(), blocks, 'en')).toEqual([])
    expect(besideWhy(now(), blocks, partOf(editor, 'sender').key, partOf(editor, 'customer').key)).toBe('window')
  })

  // The address taken out of its row takes the window with it; left behind,
  // the facts stood 47 mm down for nobody.
  test('the address goes, and the window with it; the facts go, and it stays', () => {
    const one = windowed()
    one.editor.dispatch({ type: 'removeFromPage', key: partOf(one.editor, 'customer').key })
    expect(rowOf(one.now()).envelopeWindow).toBeUndefined()
    const other = windowed()
    other.editor.dispatch({ type: 'removeFromPage', key: partOf(other.editor, 'title').key })
    expect(rowOf(other.now()).envelopeWindow).toBe('left')
    expect(asked(other.editor, other.now())?.side).toBe('left')
  })

  // An arrow pressed to move it a little cancelled the window, and the
  // status spoke of the sender. By the mouse it may leave, and that is said.
  test('stands where the window is: no arrow moves it, and pulled out of it the page says so', () => {
    const { editor, now } = windowed()
    const key = partOf(editor, 'customer').key
    expect(pageMoves(now(), pageBlocks(editor.state()), key)).toEqual({ up: null, down: null })
    const blocks = pageBlocks(editor.state())
    editor.dispatch({ type: 'moveOnPage', key, place: blocks.length })
    expect(editor.state().status.text).toBe(`“Customer address” stands under “${blocks.at(-1)?.names[0] ?? ''}” now, and in no envelope’s window any more.`)
    expect(rowOf(now()).envelopeWindow).toBeUndefined()
    expect(heights(now(), 'logo-gap')).toEqual([12])
  })

  // The facts' arrow was there to be pressed, did nothing and said nothing:
  // over the address they have no room.
  test('no arrow moves anything over it that has no room there, and says so', () => {
    const { editor, now } = windowed()
    const blocks = pageBlocks(editor.state())
    expect(pageMoves(now(), blocks, partOf(editor, 'title').key)).toMatchObject({ up: null, crowds: true })
    expect(pageMoves(now(), blocks, partOf(editor, 'title').key)?.down).not.toBeNull()
    expect(placesFor(now(), blocks, partOf(editor, 'title').key)).not.toContain(blocks.findIndex(({ key }) => key === 'addresses'))
  })

  // The quotation's sender is made of values, as long as they are: reckoned
  // short, its end stood in a window at the right and was said not to.
  test('a line with a value in it is taken for as wide as it may be', () => {
    const sender = text('sender', [field('customer'), words(' · '), field('street')], { style: 'small' })
    const { editor, now } = over(invoice({ reportHeader: [{ ...LOGO, height: mmToPt(20) }, sender, ...invoice().regions.reportHeader.slice(3)] }))
    window(editor, 'right')
    expect(asked(editor, now())).toMatchObject({ side: 'right', seen: true })
  })

  // A logo at the other side of the page is not seen through a window at
  // the left: it was refused to grow all the same, and the reason was untrue.
  test('a picture out of sight of it grows as far as the address leaves it room', () => {
    const { editor, now } = windowed()
    editor.dispatch({ type: 'putBeside', key: 'logo', beside: 'sender', side: 'right', printed: { widths: { sender: { line: mmToPt(100) } }, align: 'right' } })
    expect(imageSteps(now(), 'logo')).toEqual({ larger: true, smaller: true })
    while (imageSteps(now(), 'logo').larger) editor.dispatch({ type: 'resizeImage', id: 'logo', larger: true })
    expect(imageSteps(now(), 'logo')).toEqual({ larger: false, smaller: true, window: true })
    const logo = componentAt(now(), 'logo')?.component
    expect(logo?.kind === 'image' ? logo.height : 0).toBeLessThanOrEqual(mmToPt(27.2))
  })
})

describe('the row where the template is built', () => {
  // The same choice as one field of the row, with all it brings: set by
  // itself, the side was refused for the width of a column.
  test('has the window as a field, and its columns with it', () => {
    const { editor, now } = over(invoice())
    editor.dispatch({ type: 'select', id: 'addresses' })
    const value = () => editor.state().properties.fields.find(({ key }) => key === '/envelopeWindow')?.value
    expect(value()).toBe('')
    expect(editor.dispatch({ type: 'setProperty', key: '/envelopeWindow', value: 'right' })).toEqual({ ok: true })
    expect([value(), columnsOf(now())[2]]).toEqual(['right', `customer ${String(mmToPt(73))}`])
    expect(editor.dispatch({ type: 'setProperty', key: '/envelopeWindow', value: '' })).toEqual({ ok: true })
    expect(rowOf(now())).toEqual(rowOf(invoice()))
  })

  // What cannot be is said by the format, at the field.
  test('is refused at the field where the page has none', () => {
    const { editor, now } = over({ ...invoice(), page: { ...invoice().page, size: 'Letter' } })
    const before = now()
    editor.dispatch({ type: 'select', id: 'addresses' })
    expect(editor.dispatch({ type: 'setProperty', key: '/envelopeWindow', value: 'left' })).toMatchObject({ ok: false, code: 'refused' })
    expect(editor.state().properties.fields.find(({ key }) => key === '/envelopeWindow')?.error).toMatch(/A4/)
    expect(now()).toBe(before)
  })

  // Anywhere else on the page a row may not have one, and is not asked.
  test('and no field elsewhere', () => {
    const [row] = invoice().regions.reportHeader.slice(4, 5)
    const { editor } = over(invoice({ reportHeader: [SENDER], summary: [row!] }))
    editor.dispatch({ type: 'select', id: 'addresses' })
    expect(editor.state().properties.fields.map(({ key }) => key)).not.toContain('/envelopeWindow')
  })
})
