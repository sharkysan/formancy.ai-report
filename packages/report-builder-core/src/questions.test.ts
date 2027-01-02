import type { Component, ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import type { EditorOutcome } from './model-actions.js'
import type { PagePart } from './questions.js'
import { askedFields, pageParts } from './questions.js'
import { billedReport, editorOver, richReport } from './test-support.js'

/** The letter with a French translation of `words`. */
function inFrench(words: Readonly<Record<string, string>>): ReportDefinition {
  const report = letter()
  return {
    ...report,
    translations: [
      {
        locale: 'fr-CH',
        words: Object.entries(words).map(([word, written]) => ({ word, text: written })),
        expressions: [],
      },
    ],
  }
}

/**
 * The page's parts, as somebody who adapts a template twice a year looks
 * for them (0132): what stands on the page from top to bottom, each by its
 * name, and what is one part to a reader one row.
 */

function ok(outcome: EditorOutcome): void {
  if (!outcome.ok) throw new Error(`refused: ${outcome.code} ${outcome.message}`)
}

const text = (id: string, words: string, more: object = {}): Component => ({ id, kind: 'text', content: [{ kind: 'text', text: words }], ...more })

/** A letter: a sender, an address beside a title, a sentence of a frame nobody named, one kept with a heading by a name, and what stands on every page. */
function letter(): ReportDefinition {
  const report = richReport()
  return {
    ...report,
    regions: {
      firstPageHeader: [text('sender', 'Formancy')],
      pageHeader: [text('running', 'Offer 7')],
      reportHeader: [
        { id: 'gap', kind: 'spacer', height: 12 },
        {
          id: 'top',
          kind: 'columns',
          columns: [
            {
              width: 'fill',
              components: [{ id: 'address', kind: 'section', name: 'Customer’s address', components: [text('customer', 'Meier'), text('city', 'Bern')] }],
            },
            { width: 'fill', components: [text('title', 'Offer'), text('number', 'No. 7'), { id: 'rule', kind: 'line', thickness: 1 }] },
            { width: 20, components: [] },
          ],
        },
      ],
      body: [
        { id: 'frame', kind: 'section', components: [text('intro', 'Dear customer'), text('thanks', 'Thank you')] },
        { id: 'break', kind: 'pageBreak' },
        { id: 'closing', kind: 'keepTogether', name: 'Validity', components: [text('heading', 'How long'), text('valid', 'Until May')] },
      ],
      summary: [],
      pageFooter: [text('footer', 'Page')],
    },
  } as unknown as ReportDefinition
}

const said = (parts: readonly PagePart[]) => parts.map(({ name, holds }) => [name, holds.map(({ id }) => id)])

describe('the parts of a page', () => {
  // The list is read beside the page: a part out of its order, a spacer
  // with nothing to ask, or an address of four rows is a list nobody finds
  // anything in.
  test('stand in the order they print, a name or a stack one part, and what asks nothing left out', () => {
    const parts = pageParts(editorOver(letter()).editor.state())
    expect(said(parts.page)).toEqual([
      ['Formancy', ['sender']],
      ['Customer’s address', ['customer', 'city']],
      ['Offer', ['title', 'number']],
      ['Dear customer', ['intro']],
      ['Thank you', ['thanks']],
      ['Validity', ['heading', 'valid']],
    ])
    expect(said(parts.everyPage)).toEqual([
      ['Offer 7', ['running']],
      ['Page', ['footer']],
    ])
  })

  // "Defects" over a table called "Table" was two parts, the second of no use
  // to anybody. The report itself says which words lead what follows them.
  test('take a heading and what it leads for one part, a frame it opens whole', () => {
    const report = letter()
    const kept = { keepWithNext: true }
    const lines = {
      ...report,
      regions: {
        ...report.regions,
        body: [
          text('defects', 'Defects', kept),
          { id: 'white', kind: 'spacer', height: 6 },
          text('found', 'What we found', kept),
          text('list', 'A crack'),
          text('after', 'Thank you'),
          { id: 'meters', kind: 'section', components: [text('heading', 'Meters', kept), text('power', 'Power: 7'), text('water', 'Water: 9')] },
          text('own', 'Kept', kept),
          text('called', 'Signed', { name: 'Signature' }),
          text('last', 'Nothing follows', kept),
        ],
      },
    } as unknown as ReportDefinition
    expect(said(pageParts(editorOver(lines).editor.state()).page).slice(3)).toEqual([
      ['Defects', ['defects', 'found', 'list']],
      ['Thank you', ['after']],
      ['Meters', ['heading', 'power', 'water']],
      // What a person named is a part of its own, whatever stands over it.
      ['Kept', ['own']],
      ['Signature', ['called']],
      ['Nothing follows', ['last']],
    ])
  })

  // A total is a word and an amount beside it: two parts each made the
  // e-invoice's page a list of 28, every second one called "[expression]".
  test('take texts that stand side by side on one line for one part, and nothing else', () => {
    const beside = (id: string, ...components: Component[]) => ({
      id,
      kind: 'columns',
      columns: components.map((component) => ({ width: 'fill', components: [component] })),
    })
    const report = letter()
    const lines = {
      ...report,
      regions: {
        ...report.regions,
        body: [
          beside('net', text('net-label', 'Net'), text('net-amount', '100.00')),
          beside('due', text('due-label', 'Due'), text('due-amount', '107.70', { name: 'Amount due' })),
          beside('head', { id: 'code', kind: 'qrCode', content: [{ kind: 'text', text: 'x' }], size: 80, errorCorrection: 'M' }, text('beside', 'Scan me')),
        ],
      },
    } as unknown as ReportDefinition
    const { page } = pageParts(editorOver(lines).editor.state())
    expect(said(page).slice(3)).toEqual([
      ['Net', ['net-label', 'net-amount']],
      ['Due', ['due-label']],
      ['Amount due', ['due-amount']],
      [expect.stringContaining('QR'), ['code']],
      ['Scan me', ['beside']],
    ])
  })

  // A heading "Meters" over a part somebody named "Meters" made the list say
  // "Meters (meters-part)": the id is the template's, and no word of a reader's.
  test('are called by the name a person gave, also where something in them is called the same', () => {
    const report = letter()
    const body = [{ id: 'meters-part', kind: 'section', name: 'Meters', components: [text('heading', 'Meters'), text('power', 'Power: 7')] }]
    const { page } = pageParts(editorOver({ ...report, regions: { ...report.regions, body } } as unknown as ReportDefinition).editor.state())
    expect(page.at(-1)).toMatchObject({ name: 'Meters', named: true })
  })

  // The QR-bill prints at the foot of the last page and an e-invoice not at
  // all: both are the report's own, and a list without them would say the
  // page has no way to be paid.
  test('end with the parts of the report’s own level, which hold no component', () => {
    const parts = pageParts(editorOver(billedReport()).editor.state())
    const last = parts.page.at(-1)
    expect(last).toMatchObject({ part: 'paymentPart', key: 'paymentPart', holds: [] })
    expect(parts.page.filter(({ part }) => part === undefined).every(({ holds }) => holds.length > 0)).toBe(true)
  })

  // One selection for the list, the page and the builder: a part is the
  // chosen one while anything in it is, a frame around it or a table's
  // column among it.
  test('say which one holds what is selected, and how many problems stand in it', () => {
    const { editor } = editorOver()
    const chosen = () =>
      pageParts(editor.state())
        .page.filter(({ selected }) => selected)
        .map(({ holds }) => holds.map(({ id }) => id))
    expect(chosen()).toEqual([])
    ok(editor.dispatch({ type: 'select', id: 'lines', column: 'sku' }))
    expect(chosen()).toEqual([['lines']])
    const letters = editorOver(letter()).editor
    for (const id of ['address', 'city']) {
      ok(letters.dispatch({ type: 'select', id }))
      expect(
        pageParts(letters.state())
          .page.filter(({ selected }) => selected)
          .map(({ name }) => name),
      ).toEqual(['Customer’s address'])
    }
    const total = (nodes: readonly { readonly problems: number; readonly children: readonly unknown[] }[]): number =>
      nodes.reduce((sum, node) => sum + node.problems + total(node.children as never), 0)
    // A condition nobody can read, on a frame that is no part of its own: said on the first thing it holds.
    const broken = letter()
    const [frame, ...rest] = broken.regions.body
    const state = editorOver({
      ...broken,
      regions: { ...broken.regions, body: [{ ...(frame as Component), visibleWhen: { cel: 'params.nothing' } }, ...rest] },
    }).editor.state()
    const { page, everyPage } = pageParts(state)
    expect(page.filter(({ problems }) => problems > 0).map(({ name, severity }) => [name, severity])).toEqual([['Dear customer', 'error']])
    expect([...page, ...everyPage].reduce((sum, { problems }) => sum + problems, 0)).toBe(state.outline.reduce((sum, { nodes }) => sum + total(nodes), 0))
  })
})

describe('what a part asks', () => {
  /** The keys asked of `component`, and how many fields the properties have for it. */
  const askedOf = (component: Component): readonly [readonly string[], number] => {
    const { editor } = editorOver({ ...letter(), regions: { ...letter().regions, body: [component] } })
    ok(editor.dispatch({ type: 'select', id: component.id }))
    const { fields } = editor.state().properties
    return [askedFields(component.kind, fields).map(({ key }) => key), fields.length]
  }

  // Fourteen fields beside a sentence, a CEL condition among them, are why
  // somebody who only wants another date asks a developer. What is asked is
  // what prints and what happens when it is not there; the rest is one press
  // away, in the builder.
  test('is what prints, and what does when a value is missing', () => {
    const [sentence, all] = askedOf(
      text('valid', 'Until May', {
        content: [
          { kind: 'text', text: 'Until ' },
          { kind: 'field', field: { dataset: 'header', field: 'customer' } },
        ],
      }),
    )
    expect(sentence).toEqual(['/content', '/whenMissing'])
    expect(all).toBeGreaterThan(sentence.length + 3)
    expect(askedOf(text('valid', 'Until May'))[0]).toEqual(['/content'])
    const translated = inFrench({ 'Until May': 'Jusqu’en mai' })
    const { editor: french } = editorOver(translated)
    ok(french.dispatch({ type: 'setLanguage', locale: 'fr-CH' }))
    ok(french.dispatch({ type: 'select', id: 'valid' }))
    // Another language's words are a field a run: asked here as the sentence of the report's own is.
    expect(askedFields('text', french.state().properties.fields).map(({ key }) => key)).toEqual(['/content/0/text'])
    const other = { kind: 'replace', content: [{ kind: 'text', text: 'Ask us' }] }
    expect(askedOf(text('valid', '', { content: [{ kind: 'field', field: { dataset: 'header', field: 'customer' } }], whenMissing: other }))[0]).toEqual([
      '/content',
      '/whenMissing',
      '/whenMissing/content',
    ])
  })

  // Somebody who puts a code on a page (0139) has an address for it. How it corrects its errors, and a rule's
  // thickness, are a designer's: a part that asks nothing says so by an empty list, and leads to the builder.
  test('is what a code holds, and nothing of what prints no words', () => {
    const code = { id: 'code', kind: 'qrCode', content: [{ kind: 'text', text: 'x' }], size: 80, errorCorrection: 'M' } as Component
    expect(askedOf(code)).toEqual([['/content/0/text'], expect.any(Number)])
    expect(askedOf({ id: 'under', kind: 'line', thickness: 1 })[0]).toEqual([])
  })

  // A column's heading is a word on the page; its width, its value and its
  // condition are not asked.
  test('is a column’s heading, and of a table what stands there without rows', () => {
    const { editor } = editorOver()
    ok(editor.dispatch({ type: 'select', id: 'lines', column: 'sku' }))
    const keys = (kind: 'table' | 'tableColumn') => askedFields(kind, editor.state().properties.fields).map(({ key }) => key)
    expect(keys('tableColumn')).toEqual(['/header'])
    ok(editor.dispatch({ type: 'select', id: 'lines' }))
    expect(keys('table')).toEqual(['/emptyText'])
  })
})
