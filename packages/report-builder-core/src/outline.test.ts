import { updateComponent } from '@formancy/report-core'
import { walkComponents } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { KIND_ICONS } from './kind-icons.js'
import type { OutlineNode } from './model.js'
import type { EditorOutcome } from './model-actions.js'
import { editorOver, richReport } from './test-support.js'

function ok(outcome: EditorOutcome): void {
  if (!outcome.ok) throw new Error(`refused: ${outcome.code} ${outcome.message}`)
}

function flat(nodes: readonly OutlineNode[]): OutlineNode[] {
  return nodes.flatMap((node) => [node, ...flat(node.children)])
}

describe('the outline', () => {
  // The outline is the accessible structure of the report: every region, in
  // the order a reader meets them, named in the person's language.
  test('lists the regions in reading order, in the editor’s language', () => {
    const { editor } = editorOver(richReport(), { locale: 'de-CH' })
    expect(editor.state().outline.map((region) => [region.region, region.label])).toEqual([
      ['reportHeader', 'Berichtskopf'],
      ['pageHeader', 'Seitenkopf'],
      ['body', 'Hauptteil'],
      ['pageFooter', 'Seitenfuss'],
      ['summary', 'Zusammenfassung'],
    ])
  })

  // A first page header is a region of the outline only where the report
  // has one, before the page header whose place on page 1 it takes (0060):
  // one listed for every report would show a region nobody chose, and one
  // listed after the page header would be met after the page it heads.
  test('lists a first page header only where the report has one, before the page header, with what it holds', () => {
    const report = richReport()
    const headed = {
      ...report,
      regions: { ...report.regions, firstPageHeader: [{ id: 'sender', kind: 'text', content: [{ kind: 'text', text: 'Orders by site' }] }] },
    } as ReportDefinition
    const outline = editorOver(headed, { locale: 'fr-CH' }).editor.state().outline
    expect(outline.map((region) => [region.region, region.label])).toEqual([
      ['reportHeader', 'En-tête du rapport'],
      ['firstPageHeader', 'En-tête de la première page'],
      ['pageHeader', 'En-tête de page'],
      ['body', 'Corps'],
      ['pageFooter', 'Pied de page'],
      ['summary', 'Résumé'],
    ])
    expect(outline[1]?.nodes.map(({ id, depth }) => [id, depth])).toEqual([['sender', 0]])
    // Every other region is the outline the report without it has.
    expect(outline.filter(({ region }) => region !== 'firstPageHeader')).toEqual(editorOver(report, { locale: 'fr-CH' }).editor.state().outline)
  })

  // Every component is in the outline exactly once, at its depth, in the
  // walk's order: a component missing from it is one no keyboard reaches.
  test('holds every component once, in the walk’s order, at its depth', () => {
    const report = richReport()
    const { editor } = editorOver(report)
    const components = editor
      .state()
      .outline.flatMap((region) => flat(region.nodes))
      .filter((node) => node.kind !== 'tableColumn')
    expect(components.map((node) => [node.id, node.depth])).toEqual(walkComponents(report).map(({ component, depth }) => [component.id, depth]))
  })

  // A table's columns are what a person selects to change a heading or a
  // width; they sit under the table, one level down.
  test('lists a table’s columns under it', () => {
    const { editor } = editorOver()
    const table = editor.state().outline[2]?.nodes.find((node) => node.id === 'lines')
    expect(table?.children.map((node) => [node.key, node.kind, node.column, node.label, node.depth])).toEqual([
      ['lines/sku', 'tableColumn', 'sku', 'SKU', 1],
      ['lines/amount', 'tableColumn', 'amount', 'Amount', 1],
    ])
  })

  // In a columns block, which column a component stands in is what tells
  // the two halves of a letterhead apart.
  test('says which column of a columns block each child stands in', () => {
    const { editor } = editorOver()
    const heading = editor.state().outline[0]?.nodes[0]
    expect(heading?.children.map((node) => [node.id, node.slot])).toEqual([
      ['logo-image', 0],
      ['title', 1],
    ])
  })

  // A label is what a person reads and what a screen reader says: a text
  // by what it prints, a bound run by what it binds, everything else by its
  // kind and what it draws.
  test('labels each component by what it prints or draws', () => {
    const { editor } = editorOver()
    const labels = Object.fromEntries(
      editor
        .state()
        .outline.flatMap((region) => flat(region.nodes))
        .map((node) => [node.key, node.label]),
    )
    expect(labels).toEqual({
      heading: 'Columns',
      'logo-image': 'Image: logo',
      title: 'Orders for [Customer]',
      rule: 'Line',
      running: '[From]',
      intro: 'Introduction',
      gap: 'Spacer',
      lines: 'Table',
      'lines/sku': 'SKU',
      'lines/amount': 'Amount',
      sales: 'Bar chart: Site',
      notes: 'Section',
      note: 'Note',
      box: 'Rectangle',
      'customer-signs': 'Signature (customer): Signed for [Customer]',
      keep: 'Keep together',
      kept: '[expression]',
      break: 'Page break',
      'page-of': 'Page [page] of [pages]',
      'signature-image': 'Image: Signature',
      'order-code': 'QR code: Orders for [Customer]',
      'pay-code': 'EPC payment code: Franz Mustermänn',
    })
  })

  // A signing place is named by what it marks, whose it is and the words
  // under it, in each language the scenarios run in (0094): "Signing
  // place" twice, for a signature and its date, would say neither what
  // each is for nor that both are one signer's, and a row named in English
  // alone would be a word a German or a French author cannot read.
  test('labels a signing place by its mark, its role and its caption, in each language the builders speak', () => {
    const label = (locale: 'en' | 'de-CH' | 'fr-CH'): string | undefined =>
      editorOver(richReport(), { locale })
        .editor.state()
        .outline.flatMap((region) => flat(region.nodes))
        .find(({ id }) => id === 'customer-signs')?.label
    expect([label('en'), label('de-CH'), label('fr-CH')]).toEqual([
      'Signature (customer): Signed for [Customer]',
      'Unterschrift (customer): Signed for [Customer]',
      'Signature (customer) : Signed for [Customer]',
    ])
  })

  // A place's row follows its mark and its role as they change: a row
  // that kept a mark the place no longer has would name a place the
  // report does not hold. Its caption always prints words (0100), so the
  // row always names them: a caption emptied is refused, and the row
  // keeps the place's words.
  test('labels a signing place again as its mark and its role change, and by its words while its caption is refused emptied', () => {
    const { editor } = editorOver(richReport())
    const label = (id: string): string | undefined =>
      editor
        .state()
        .outline.flatMap((region) => flat(region.nodes))
        .find((node) => node.id === id)?.label
    ok(editor.dispatch({ type: 'select', id: 'customer-signs' }))
    ok(editor.dispatch({ type: 'setProperty', key: '/mark', value: 'date' }))
    ok(editor.dispatch({ type: 'setProperty', key: '/signer', value: 'owner' }))
    expect(label('customer-signs')).toBe('Date (owner): Signed for [Customer]')
    // A place inserted after it signs for its role, and its word, emptied, is refused and still names it.
    ok(editor.dispatch({ type: 'insert', kind: 'signingPlace', target: { region: 'summary', index: 0 } }))
    expect(editor.dispatch({ type: 'setProperty', key: '/caption', value: '' })).toMatchObject({ ok: false, code: 'refused' })
    expect(label('signing-place')).toBe('Signature (owner): Unterschrift')
  })

  // A chart's row says which chart it is (0093): "Chart" twice, for a bar
  // and a pie side by side, would be told apart only by an id, and a row
  // that kept its old kind after a person changed it would name a chart
  // the report no longer holds. Its title names it where it has one.
  test('labels a chart by its kind of chart and its title, else its category, in each language', () => {
    const label = (locale: 'en' | 'de-CH' | 'fr-CH', report = richReport()): string | undefined =>
      editorOver(report, { locale })
        .editor.state()
        .outline.flatMap((region) => flat(region.nodes))
        .find(({ id }) => id === 'sales')?.label
    expect([label('en'), label('de-CH'), label('fr-CH')]).toEqual(['Bar chart: Site', 'Balkendiagramm: Site', 'Graphique à barres : Site'])
    const titled = updateComponent(richReport(), 'sales', 'chart', { chart: 'pie', title: '  Sales  by site ' })
    if (!titled.ok) throw new Error(titled.message)
    expect(label('en', titled.report)).toBe('Pie chart: Sales by site')
  })

  // Two items with one name cannot be told apart by a screen reader, and a
  // test cannot find either by it: where labels would repeat, each says
  // its id.
  test('makes repeated labels unique with the id', () => {
    const { editor } = editorOver()
    ok(editor.dispatch({ type: 'select', id: 'intro' }))
    ok(editor.dispatch({ type: 'duplicate' }))
    const body = editor.state().outline[2]?.nodes.map((node) => node.label)
    expect(body?.slice(0, 2)).toEqual(['Introduction (intro)', 'Introduction (intro-2)'])
  })

  // A duplicated table keeps its columns' ids (0062), so its id alone would
  // name each copied column as it names the original's: a problem on the
  // copy's Amount would read as one on the table's own, and neither row
  // could be found by its name. Where a column's label and id still repeat,
  // it says its table's id too.
  test('makes a duplicated table’s columns unique with their table’s id', () => {
    const { editor } = editorOver()
    ok(editor.dispatch({ type: 'select', id: 'lines' }))
    ok(editor.dispatch({ type: 'duplicate' }))
    const labels = editor
      .state()
      .outline.flatMap((region) => flat(region.nodes))
      .map((node) => [node.key, node.label] as const)
    expect(labels.filter(([key]) => key.startsWith('lines'))).toEqual([
      ['lines', 'Table (lines)'],
      ['lines/sku', 'SKU (lines/sku)'],
      ['lines/amount', 'Amount (lines/amount)'],
      ['lines-2', 'Table (lines-2)'],
      ['lines-2/sku', 'SKU (lines-2/sku)'],
      ['lines-2/amount', 'Amount (lines-2/amount)'],
    ])
    expect(new Set(labels.map(([, label]) => label)).size).toBe(labels.length)
  })

  // A long paragraph is not an outline row; it is cut where a person can
  // still recognise it, and says it was cut.
  test('cuts a long text’s label short, and collapses its spaces', () => {
    const report: ReportDefinition = richReport()
    const long = { id: 'long', kind: 'text', content: [{ kind: 'text', text: `  A   very long   paragraph ${'x'.repeat(80)}` }] } as const
    const { editor } = editorOver({ ...report, regions: { ...report.regions, body: [long, ...report.regions.body] } })
    const label = editor.state().outline[2]?.nodes[0]?.label ?? ''
    expect(label.startsWith('A very long paragraph x')).toBe(true)
    expect(label.endsWith('…')).toBe(true)
    expect(label.length).toBeLessThanOrEqual(41)
  })

  // A total in a text is named by the aggregate it prints.
  test('labels a printed total by its aggregate', () => {
    const report: ReportDefinition = richReport()
    const total = {
      id: 'grand',
      kind: 'text',
      content: [
        { kind: 'text', text: 'Total ' },
        { kind: 'aggregate', aggregate: 'total', over: 'report' },
      ],
    } as const
    const { editor } = editorOver({ ...report, regions: { ...report.regions, summary: [total] } })
    expect(editor.state().outline[4]?.nodes[0]?.label).toBe('Total [total]')
  })

  // A text with nothing to print would be a row with no name.
  test('labels a text that prints nothing by its kind', () => {
    const report: ReportDefinition = richReport()
    const empty = { id: 'blank', kind: 'text', content: [{ kind: 'text', text: '   ' }] } as const
    const { editor } = editorOver({ ...report, regions: { ...report.regions, body: [empty, ...report.regions.body] } })
    expect(editor.state().outline[2]?.nodes[0]?.label).toBe('Text')
  })

  // A QR code is named by what it encodes, as a text by what it prints,
  // but says it is a code: a text and a code of the same words would
  // otherwise be one name for two rows. One whose only run is empty text,
  // which report-spec allows and a final render refuses, would be
  // "QR code: ", a name that trails off.
  test('labels a QR code by its kind and what it encodes, or its kind alone', () => {
    const report: ReportDefinition = richReport()
    const link = {
      id: 'link',
      kind: 'qrCode',
      content: [
        { kind: 'text', text: 'https://example.com/a/' },
        { kind: 'parameter', parameter: 'from' },
      ],
      size: 60,
      errorCorrection: 'M',
    } as const
    const blank = { id: 'blank', kind: 'qrCode', content: [{ kind: 'text', text: '' }], size: 60, errorCorrection: 'M' } as const
    const { editor } = editorOver({ ...report, regions: { ...report.regions, summary: [link, blank] } })
    expect(editor.state().outline[4]?.nodes.map((node) => node.label)).toEqual(['QR code: https://example.com/a/[From]', 'QR code'])
    expect(editorOver({ ...report, regions: { ...report.regions, summary: [link] } }, { locale: 'fr-CH' }).editor.state().outline[4]?.nodes[0]?.label).toBe(
      'Code QR : https://example.com/a/[From]',
    )
  })

  // The selected row is the one `aria-selected` marks and focus goes to.
  test('marks the selected row, a column included', () => {
    const { editor } = editorOver()
    ok(editor.dispatch({ type: 'select', id: 'lines', column: 'amount' }))
    const selected = editor
      .state()
      .outline.flatMap((region) => flat(region.nodes))
      .filter((node) => node.selected)
    expect(selected.map((node) => node.key)).toEqual(['lines/amount'])
  })

  // An error shown only in the problems list is easy to miss; the row it
  // is about carries a count.
  test('counts the diagnostics about each row', () => {
    const report = richReport()
    const broken = {
      ...report,
      regions: {
        ...report.regions,
        body: report.regions.body.map((component) => (component.id === 'intro' ? { ...component, visibleWhen: { cel: 'params.nope' } } : component)),
      },
    }
    const { editor } = editorOver(broken)
    const intro = editor.state().outline[2]?.nodes[0]
    expect(intro?.problems).toBe(1)
    expect(editor.state().outline[2]?.nodes[1]?.problems).toBe(0)
  })

  // A count is drawn in the colour of the worst problem it counts. Decided
  // here, from the diagnostics, rather than by each builder from the
  // problems list: two builders that each worked it out could draw one
  // error red and the other amber, and nothing would compare them. An error
  // wins whichever comes first, and a row with none has no severity. A
  // table's column and its table are two counts: an error in a column is
  // not the table's.
  test('says the worst severity of a row’s problems, and the same on its canvas box', () => {
    const report = richReport()
    const broken: ReportDefinition = {
      ...report,
      styles: [...report.styles, { id: 'unused', size: 9 }],
      regions: {
        ...report.regions,
        body: report.regions.body.map((component) => {
          if (component.id === 'intro') return { ...component, content: [{ kind: 'text', text: '' }], visibleWhen: { cel: 'params.nope' } }
          if (component.kind === 'table')
            return {
              ...component,
              columns: component.columns.map((column) =>
                column.id === 'sku' ? { ...column, value: { kind: 'expression' as const, expression: { cel: 'params.nope' } } } : column,
              ),
            }
          return component.id === 'gap' ? { id: 'blank', kind: 'text', content: [{ kind: 'text', text: '' }] } : component
        }),
      },
    }
    const { editor } = editorOver(broken)
    const rows = new Map(
      editor
        .state()
        .outline.flatMap((region) => flat(region.nodes))
        .map((node) => [node.key, node]),
    )
    expect(rows.get('intro')).toMatchObject({ problems: 2, severity: 'error' })
    expect(rows.get('blank')).toMatchObject({ problems: 1, severity: 'warning' })
    expect(rows.get('note')?.severity).toBeUndefined()
    expect(rows.get('lines/sku')).toMatchObject({ problems: 1, severity: 'error' })
    expect(rows.get('lines')).toMatchObject({ problems: 0 })
    expect(rows.get('lines')?.severity).toBeUndefined()
    const boxes = new Map(editor.state().canvas.boxes.map((box) => [box.key, box]))
    expect(boxes.get('intro')?.severity).toBe('error')
    expect(boxes.get('blank')?.severity).toBe('warning')
    expect(boxes.get('note')?.severity).toBeUndefined()
  })

  // A box wider than the space it stands in is marked on the canvas, where
  // a pointer finds it; the row says the same, so a keyboard, which never
  // rests on a box, learns it too.
  test('says which rows are wider than the space they stand in, as the canvas does', () => {
    const report = richReport()
    const side = {
      id: 'side',
      kind: 'columns',
      columns: [
        { width: 100, components: [{ id: 'wide', kind: 'rectangle', width: 150, height: 20 }] },
        { width: 'fill', components: [] },
      ],
    }
    const { editor } = editorOver({ ...report, regions: { ...report.regions, body: [...report.regions.body, side] } } as ReportDefinition)
    const rows = editor.state().outline.flatMap((region) => flat(region.nodes))
    expect(rows.filter((node) => node.overflows).map((node) => node.key)).toEqual(['wide'])
    expect(
      editor
        .state()
        .canvas.boxes.filter((box) => box.overflows)
        .map((box) => box.key),
    ).toEqual(['wide'])
  })

  // "Findings" is a text and "SKU" a table's column, and nothing in either
  // word says so: a person who sees the row has its icon, and one who hears
  // it its kind, said only where the label does not name it already (0110).
  test('says each row’s kind, by its icon and, where the label does not name it, in words', () => {
    const { editor } = editorOver(richReport(), { locale: 'de-CH' })
    const rows = editor.state().outline.flatMap((region) => flat(region.nodes))
    expect(rows.every((row) => row.icon === KIND_ICONS[row.kind])).toBe(true)
    const said = new Map(rows.map((row) => [row.key, row.kindLabel]))
    expect(said.get('intro')).toBe('Text')
    expect(said.get('lines/sku')).toBe('Spalte')
    // Named by its kind already.
    expect(said.get('lines')).toBeNull()
    // A text with nothing in it is called by its kind, and is not said twice.
    const blank = rows.find((row) => row.key === 'blank')
    expect(blank?.label.startsWith('Text') === true ? blank.kindLabel : null).toBeNull()
  })

  // A label is cut so that a paragraph is no outline row, and what was cut
  // was nowhere to be read without selecting it. The title holds it whole,
  // and tells two rows apart that read alike, as their labels do.
  test('has a title that holds a long text whole, after its kind', () => {
    const report = richReport()
    const words = 'Payable within thirty days of the date of this invoice, without any deduction.'
    const long = { id: 'terms', kind: 'text', content: [{ kind: 'text', text: words }] }
    const { editor } = editorOver({ ...report, regions: { ...report.regions, summary: [long] } } as ReportDefinition)
    const rows = new Map(editor.state().outline.flatMap((region) => flat(region.nodes).map((node) => [node.key, node])))
    expect(rows.get('terms')).toMatchObject({ label: 'Payable within thirty days of the date o…', title: `Text: ${words}` })
    expect(new Set([...rows.values()].map(({ title }) => title)).size).toBe(rows.size)
  })

  // Whoever adapts a template looks for the part about how long the offer
  // holds, and found "Diese Offerte ist gültig bis [Gültig bis]." among
  // rows that all begin alike. A part somebody named is called that,
  // wherever the editor says it; its kind is said beside it, since the name
  // does not, and its title still tells what it prints (0126).
  test('calls a component by its name, says its kind beside it, and keeps its words in its title', () => {
    const { editor, session } = editorOver()
    const row = (key: string) =>
      editor
        .state()
        .outline.flatMap((region) => flat(region.nodes))
        .find((node) => node.key === key)
    const before = { intro: row('intro'), lines: row('lines') }
    expect([before.lines?.label, before.lines?.kindLabel]).toEqual(['Table', null])
    for (const [id, name] of [
      ['intro', 'Opening'],
      ['lines', '  What was\nordered '],
    ] as const) {
      ok(editor.dispatch({ type: 'select', id }))
      ok(editor.dispatch({ type: 'setProperty', key: '/name', value: name }))
    }
    expect([row('intro')?.label, row('intro')?.kindLabel, row('intro')?.title]).toEqual(['Opening', 'Text', `Text: Opening – ${String(before.intro?.label)}`])
    expect([row('lines')?.label, row('lines')?.kindLabel, row('lines')?.title]).toEqual(['What was ordered', 'Table', 'Table: What was ordered – Table'])
    // Emptied, it is called by its words again, as one nobody named is.
    ok(editor.dispatch({ type: 'setProperty', key: '/name', value: '' }))
    expect(row('lines')).toMatchObject({ label: 'Table', kindLabel: null })
    expect(Object.hasOwn(walkComponents(session.document()).find(({ component }) => component.id === 'lines')?.component ?? {}, 'name')).toBe(false)
  })

  // Two parts given one name are two rows, told apart by their ids as two
  // of one text are.
  test('tells two parts of one name apart by their ids', () => {
    const { editor } = editorOver()
    ok(editor.dispatch({ type: 'select', id: 'intro' }))
    ok(editor.dispatch({ type: 'setProperty', key: '/name', value: 'Opening' }))
    ok(editor.dispatch({ type: 'duplicate' }))
    expect(
      editor
        .state()
        .outline[2]?.nodes.slice(0, 2)
        .map((node) => node.label),
    ).toEqual(['Opening (intro)', 'Opening (intro-2)'])
  })
})
