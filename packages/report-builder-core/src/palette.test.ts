import { nextComponentId, validLocations } from '@formancy/report-core'
import { COMPONENT_KINDS, emptyReport, MAX_SIGNING_PLACES, mmToPt, validateReport } from '@formancy/report-spec'
import type { Component, FieldContract, ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { eInvoiceReport, recordingStore } from './image-test-support.js'
import { KIND_ICONS } from './kind-icons.js'
import { defaultComponent } from './palette.js'
import { editorOver, richReport } from './test-support.js'
import { contentLocale, EDITOR_LOCALES, editorText } from './text.js'

/** The errors `report` is refused with once `component` stands first in its summary; none where the validator takes it. */
function refusalsWith(report: ReportDefinition, component: Component | string): string[] {
  if (typeof component === 'string') return [component]
  const outcome = validateReport({ ...report, regions: { ...report.regions, summary: [component, ...report.regions.summary] } })
  return outcome.valid ? [] : outcome.errors.map((error) => `${error.code} ${error.path}`)
}

/** `report` with its detail fields replaced by what `change` makes of each. */
function withDetail(report: ReportDefinition, change: (field: FieldContract) => FieldContract): ReportDefinition {
  const detail = report.datasets.detail
  if (detail === undefined) throw new Error('the rich report has a detail dataset')
  return { ...report, datasets: { ...report.datasets, detail: { ...detail, fields: detail.fields.map(change) } } }
}

/** A blank report in `locale` whose detail rows have `fields`, and nothing that reads them. */
function detailOf(fields: readonly FieldContract[], locale = 'de-CH'): ReportDefinition {
  const blank = emptyReport('charted', 'Charted', locale)
  return { ...blank, datasets: { ...blank.datasets, detail: { id: 'rows', fields: [...fields] } } }
}

describe('the palette', () => {
  // Every kind the format has is offered, a chart since the builders edit
  // its own properties (0093) and a signing place since they edit its own
  // (0094), in the format's order, named in the person's language: a kind
  // missing from it is one nobody can add without editing JSON.
  test('offers every kind the format has, in the format’s order, in the editor’s language', () => {
    const { editor } = editorOver(richReport(), { locale: 'de-CH' })
    const { palette } = editor.state()
    expect(palette.map((entry) => entry.kind)).toEqual(COMPONENT_KINDS)
    expect(palette.map((entry) => entry.label)).toEqual([
      'Text',
      'Bild',
      'QR-Code',
      'EPC-Zahlcode',
      'Linie',
      'Rechteck',
      'Abstand',
      'Spalten',
      'Abschnitt',
      'Tabelle',
      'Diagramm',
      'Unterschriftsstelle',
      'Seitenumbruch',
      'Zusammenhalten',
    ])
  })

  // A chart is offered once the builders edit its own properties (0093):
  // inserted, it is the default below, one step; dragged, it is carried
  // as every kind is. Withheld again, a person could not add one.
  test('offers a chart, inserts its default and drags it', () => {
    const { editor, session } = editorOver(richReport())
    expect(editor.state().palette.find((entry) => entry.kind === 'chart')).toMatchObject({ label: 'Chart', component: { kind: 'chart', chart: 'bar' } })
    expect(editor.dispatch({ type: 'insert', kind: 'chart', target: { region: 'summary', index: 0 } })).toMatchObject({ ok: true })
    expect(session.revision()).toBe(1)
    expect(session.document().regions.summary[0]).toMatchObject({ id: 'chart', kind: 'chart', chart: 'bar' })
    expect(editor.dispatch({ type: 'startDrag', subject: { kind: 'chart' } })).toMatchObject({ ok: true })
  })

  // A signing place is offered once the builders edit its signer, its
  // mark, its box and its caption (0094): inserted, it is the default
  // below, one step; dragged, it is carried as every kind is. Withheld
  // again, a person could get one into a report only by editing its file.
  test('offers a signing place, inserts its default and drags it', () => {
    const { editor, session } = editorOver(richReport())
    expect(editor.state().palette.find((entry) => entry.kind === 'signingPlace')).toMatchObject({
      label: 'Signing place',
      component: { kind: 'signingPlace', mark: 'signature' },
    })
    expect(editor.dispatch({ type: 'insert', kind: 'signingPlace', target: { region: 'summary', index: 0 } })).toMatchObject({ ok: true })
    expect(session.revision()).toBe(1)
    expect(session.document().regions.summary[0]).toMatchObject({ id: 'signing-place', kind: 'signingPlace' })
    expect(editor.dispatch({ type: 'startDrag', subject: { kind: 'signingPlace' } })).toMatchObject({ ok: true })
  })

  // The default a person inserts: a box the validator takes, 180 by 36
  // points, its caption the report's language's word for a signature,
  // its role `signer` where the report names none, and places only where
  // a place prints once -- never a page region (0071).
  test('makes a default signing place the validator takes, its caption in the report’s language, placed only where it prints once', () => {
    const report = emptyReport('signed', 'Signed', 'fr-CH')
    const place = defaultComponent(report, 'signingPlace')
    expect(place).toEqual({
      id: 'signing-place',
      kind: 'signingPlace',
      signer: 'signer',
      mark: 'signature',
      width: 180,
      height: 36,
      caption: [{ kind: 'text', text: editorText('fr-CH')('default.signingCaption') }],
    })
    expect(refusalsWith(report, place)).toEqual([])
    const regions = new Set(validLocations(richReport(), defaultComponent(richReport(), 'signingPlace') as Component).map(({ region }) => region))
    expect([...regions].sort()).toEqual(['body', 'reportHeader', 'summary'])
  })

  // A date put beside a signature signs for the same person: the default
  // takes the role of the report's last place, in the order a reader
  // meets them and inside containers, so a person types a role once.
  // Taking the first, or `signer` always, would sign the date for
  // someone else, which the host would map to whomever that role names.
  test('signs a new place for the role of the report’s last place, inside containers too', () => {
    const report = richReport()
    expect(defaultComponent(report, 'signingPlace')).toMatchObject({ signer: 'customer' })
    const owner = { ...(defaultComponent(report, 'signingPlace') as Component), id: 'owner-signs', signer: 'owner' }
    const later = {
      ...report,
      regions: { ...report.regions, summary: [...report.regions.summary, { id: 'owner-keeps', kind: 'keepTogether' as const, components: [owner] }] },
    }
    expect(validateReport(later).valid).toBe(true)
    expect(defaultComponent(later, 'signingPlace')).toMatchObject({ signer: 'owner' })
  })

  // No party of an invoice signs it, so the validator refuses a place in
  // a report that carries an e-invoice (0071). The entry says so before a
  // person tries, and an insert or a drag is refused with that sentence,
  // the report unchanged. The palette reads the e-invoice beside the
  // validator's rule; where they disagreed, this finds out: unavailable
  // here, the place has no location, and with the e-invoice taken away it
  // has some.
  test('says why a report that carries an e-invoice takes no signing place, and refuses one inserted or dragged', () => {
    const report = eInvoiceReport()
    const { editor, session } = editorOver(report)
    const said = editorText('en')('palette.signingInEInvoice')
    expect(editor.state().palette.find((entry) => entry.kind === 'signingPlace')).toEqual({
      kind: 'signingPlace',
      icon: KIND_ICONS.signingPlace,
      label: 'Signing place',
      component: null,
      unavailable: said,
    })
    expect(editor.dispatch({ type: 'insert', kind: 'signingPlace', target: { region: 'summary', index: 0 } })).toMatchObject({
      ok: false,
      code: 'unavailable',
      message: said,
    })
    expect(editor.dispatch({ type: 'startDrag', subject: { kind: 'signingPlace' } })).toMatchObject({ ok: false, code: 'unavailable', message: said })
    expect(session.revision()).toBe(0)
    const { eInvoice: _taken, ...unbilled } = report
    const place = defaultComponent(unbilled, 'signingPlace') as Component
    expect(validLocations(report, place)).toEqual([])
    expect(validLocations(unbilled, place).length).toBeGreaterThan(0)
  })

  // A report holds at most MAX_SIGNING_PLACES places, counted through
  // containers as the validator counts them (0071). The entry says so,
  // the bound derived and never typed, and an insert and a drag are
  // refused with that sentence; with one place taken away the palette offers one again.
  // Held to the validator: unavailable, the place has no location, and
  // one fewer, it has some.
  test('says a report holds every signing place it may, the bound derived, and offers one again once a place goes', () => {
    const places = Array.from({ length: MAX_SIGNING_PLACES }, (_, index) => ({
      ...(defaultComponent(emptyReport('full', 'Full', 'en'), 'signingPlace') as Component),
      id: `place-${String(index + 1)}`,
    }))
    const [held, ...loose] = places as [Component, ...Component[]]
    const blank = emptyReport('full', 'Full', 'en')
    const full = { ...blank, regions: { ...blank.regions, body: [{ id: 'held', kind: 'section' as const, components: [held] }, ...loose] } }
    expect(validateReport(full).valid).toBe(true)
    const { editor, session } = editorOver(full)
    const said = editorText('en')('palette.signingFull', { count: MAX_SIGNING_PLACES })
    expect(said).toContain(String(MAX_SIGNING_PLACES))
    expect(editor.state().palette.find((entry) => entry.kind === 'signingPlace')).toMatchObject({ component: null, unavailable: said })
    expect(editor.dispatch({ type: 'insert', kind: 'signingPlace', target: { region: 'summary', index: 0 } })).toMatchObject({
      ok: false,
      code: 'unavailable',
      message: said,
    })
    expect(editor.dispatch({ type: 'startDrag', subject: { kind: 'signingPlace' } })).toMatchObject({ ok: false, code: 'unavailable', message: said })
    expect(session.revision()).toBe(0)
    const fewer = { ...full, regions: { ...full.regions, body: full.regions.body.slice(0, -1) } }
    const place = defaultComponent(fewer, 'signingPlace') as Component
    expect(place).toMatchObject({ kind: 'signingPlace' })
    expect(validLocations(full, { ...place, id: 'one-more' })).toEqual([])
    expect(validLocations(fewer, place).length).toBeGreaterThan(0)
  })

  // A new component's id is report-core's, so two builders inserting the
  // same kind name it the same way, and never with a taken id.
  test('gives each default component the id nextComponentId gives its kind', () => {
    const report = richReport()
    const { editor } = editorOver(report)
    for (const entry of editor.state().palette) expect(entry.component?.id, entry.kind).toBe(nextComponentId(report, entry.kind))
  })

  // A default component the validator refuses everywhere would be a
  // palette entry that never works; each goes somewhere in the rich
  // report, a table among them beside the table it holds, as a further
  // table over the same rows (0062).
  test('offers default components the validator accepts somewhere', () => {
    const report = richReport()
    const { editor } = editorOver(report)
    for (const entry of editor.state().palette) {
      const places = validLocations(report, entry.component as NonNullable<typeof entry.component>)
      expect(places.length, entry.kind).toBeGreaterThan(0)
    }
  })

  // A report that is an e-invoice holds one table, its lines, which the
  // XML holds every row of, once (0027, 0062): a second would print lines
  // the XML does not. Its default table is made, as anywhere, and the
  // validator finds it no place, which the place chooser then says.
  test('finds a table no place in a report that is an e-invoice', () => {
    const report = eInvoiceReport()
    const table = editorOver(report)
      .editor.state()
      .palette.find((entry) => entry.kind === 'table')
    expect(table?.component).toMatchObject({ kind: 'table', dataset: 'detail' })
    expect(validLocations(report, table?.component as NonNullable<NonNullable<typeof table>['component']>)).toEqual([])
  })

  // An image needs something to draw and a table a dataset to read; with
  // neither declared there is no default to offer, and the entry says what
  // to declare first.
  test('says what an empty report must declare before an image or a table', () => {
    const { editor } = editorOver(emptyReport('blank', 'Blank', 'en'))
    const byKind = Object.fromEntries(editor.state().palette.map((entry) => [entry.kind, entry]))
    expect(byKind.image).toMatchObject({ component: null, unavailable: 'Declare an image asset, or an image field of the header data, first.' })
    expect(byKind.table).toMatchObject({ component: null, unavailable: 'Declare a detail dataset with a field to show first.' })
    expect(byKind.text?.component).toMatchObject({ id: 'text', kind: 'text', content: [{ kind: 'text', text: 'New text' }] })
  })

  // A new text's words print, so they are the report's language and never
  // the editor's: two builders in two languages inserting into one report
  // must commit the same document, and a German author's "Neuer Text" must
  // not land in an English report.
  test('writes a new component’s words in the report’s language, whatever the editor’s', () => {
    const report = richReport()
    const english: ReportDefinition = { ...report, locale: 'en-GB' }
    const documents = (['en', 'de-CH', 'fr-CH'] as const).map((locale) => {
      const { editor, session } = editorOver(english, { locale })
      editor.dispatch({ type: 'insert', kind: 'text', target: { region: 'body', index: 0 } })
      return session.document()
    })
    expect(documents[1]).toEqual(documents[0])
    expect(documents[2]).toEqual(documents[0])
    expect(documents[0]?.regions.body[0]).toMatchObject({ kind: 'text', content: [{ kind: 'text', text: 'New text' }] })
    const withoutTable: ReportDefinition = {
      ...report,
      locale: 'fr-CH',
      regions: { ...report.regions, body: report.regions.body.filter((component) => component.kind !== 'table') },
      aggregates: [],
    }
    const table = editorOver(withoutTable, { locale: 'de-CH' })
      .editor.state()
      .palette.find((entry) => entry.kind === 'table')
    expect(table?.component).toMatchObject({ emptyText: editorText('fr-CH')('default.emptyText') })
    expect(table?.label).toBe('Tabelle')
  })

  // The default the palette inserts: one the validator refuses would make
  // Insert's Chart a button that fails every time.
  test('makes a default chart the validator takes, over the detail rows, summing their first number', () => {
    const report = richReport()
    const de = editorText('de-CH')
    const chart = defaultComponent(report, 'chart')
    expect(chart).toMatchObject({
      id: 'chart',
      kind: 'chart',
      chart: 'bar',
      dataset: 'detail',
      category: { field: { dataset: 'detail', field: 'site' }, order: 'data', nullLabel: de('default.chartNoCategory') },
      series: [{ id: 'series-1', label: 'Amount', fn: 'sum', of: { dataset: 'detail', field: 'amount' } }],
      valueFormat: { kind: 'number', scale: 2, grouping: true },
      emptyText: de('default.chartEmpty'),
    })
    expect(refusalsWith(report, chart)).toEqual([])
  })

  // A category that may be null asks for the word its rows without one
  // print under, or the validator refuses the chart; and one that may not
  // has it too, so that a form version that removes the field can be
  // reviewed into printing nothing of it, which declares the field
  // nullable (0048). The word prints, so it is the report's language.
  test('labels the rows without a category, in the report’s language, whether or not the field may be null', () => {
    const site = { id: 'site', type: 'string', label: 'Site' } as const
    const amount = { id: 'amount', type: 'decimal', label: 'Amount', nullable: false, scale: 2 } as const
    for (const nullable of [false, true]) {
      const report = detailOf([{ ...site, nullable }, amount], 'fr-CH')
      const chart = defaultComponent(report, 'chart')
      expect(chart, String(nullable)).toMatchObject({
        category: { field: { dataset: 'detail', field: 'site' }, nullLabel: editorText('fr-CH')('default.chartNoCategory') },
      })
      expect(refusalsWith(report, chart), String(nullable)).toEqual([])
    }
    // A date names a category too, and an integer is summed at no places.
    const dated = detailOf([
      { id: 'shippedOn', type: 'date', label: 'Shipped on', nullable: true },
      { id: 'quantity', type: 'integer', label: 'Quantity', nullable: false },
    ])
    const chart = defaultComponent(dated, 'chart')
    expect(chart).toMatchObject({
      category: { field: { dataset: 'detail', field: 'shippedOn' } },
      series: [{ fn: 'sum', of: { dataset: 'detail', field: 'quantity' } }],
      valueFormat: { scale: 0 },
    })
    expect(refusalsWith(dated, chart)).toEqual([])
  })

  // A report with no number to sum charts how many rows there are; without that the default would hold a series of nothing.
  test('counts the rows where the detail has no number', () => {
    const texts = detailOf([
      { id: 'site', type: 'string', label: 'Site', nullable: false },
      { id: 'sku', type: 'string', label: 'SKU', nullable: false },
    ])
    const chart = defaultComponent(texts, 'chart')
    expect(chart).toMatchObject({
      series: [{ id: 'series-1', label: editorText('de-CH')('default.chartCount'), fn: 'count' }],
      valueFormat: { scale: 0 },
    })
    expect(refusalsWith(texts, chart)).toEqual([])
  })

  // A field's label may be blank, and a series' label is its legend entry,
  // which may not be: a default that took a blank label would be refused
  // on every insert. It says what the series is instead, in the report's
  // language.
  test('names a series of a number with a blank label after its function', () => {
    for (const blank of ['', '  ']) {
      const unlabelled = withDetail(richReport(), (field) => (field.id === 'amount' ? { ...field, label: blank } : field))
      const chart = defaultComponent(unlabelled, 'chart')
      expect(chart).toMatchObject({ series: [{ label: editorText('de-CH')('default.chartSum'), fn: 'sum' }] })
      expect(refusalsWith(unlabelled, chart)).toEqual([])
    }
  })

  // Without a detail field to group by there is nothing to chart; saying so
  // beats a refusal after the click.
  test('says what a report needs before it can hold a chart', () => {
    const de = editorText('de-CH')
    expect(defaultComponent(emptyReport('blank', 'Blank', 'de-CH'), 'chart')).toBe('palette.needsChartData')
    expect(defaultComponent(detailOf([{ id: 'shipped', type: 'boolean', label: 'Shipped', nullable: false }]), 'chart')).toBe('palette.needsChartData')
    expect(de('palette.needsChartData')).toContain('Erfassen Sie zuerst')
  })

  // The report's language picks the words: its own tag, else one of its
  // language -- Germany's German gets the Swiss words, which differ from it
  // in no word the defaults use -- else English.
  test('picks the words by the report’s tag, then its language, then English', () => {
    expect(contentLocale('de-CH')).toBe('de-CH')
    expect(contentLocale('FR-ch')).toBe('fr-CH')
    expect(contentLocale('de-DE')).toBe('de-CH')
    expect(contentLocale('fr')).toBe('fr-CH')
    expect(contentLocale('en-US')).toBe('en')
    expect(contentLocale('it-CH')).toBe('en')
  })

  // An add appends, and a person who adds a logo and then presses Image
  // means that logo: the oldest asset would insert the one the report had
  // before (0033).
  test('draws the newest image the report declares', () => {
    const report = richReport()
    const withMark: ReportDefinition = {
      ...report,
      assets: [...report.assets, { id: 'mark', mediaType: 'image/svg+xml', digest: `sha256:${'cd'.repeat(32)}` }],
    }
    const image = editorOver(withMark)
      .editor.state()
      .palette.find((entry) => entry.kind === 'image')
    expect(image?.component).toMatchObject({ kind: 'image', source: { kind: 'asset', asset: 'mark' } })
  })

  // Where the host keeps images, a report with nothing to draw is one Add
  // image… gives something to: the entry says so, rather than send the
  // person to declare an asset they have no way to declare.
  test('says to add an image first where the host keeps images', () => {
    const { editor } = editorOver(emptyReport('blank', 'Blank', 'de-CH'), { locale: 'de-CH', images: recordingStore() })
    const de = editorText('de-CH')
    expect(editor.state().palette.find((entry) => entry.kind === 'image')).toMatchObject({
      component: null,
      unavailable: de('palette.addImageFirst', { add: de('images.add') }),
    })
    expect(de('palette.addImageFirst', { add: de('images.add') })).toContain('Bild hinzufügen…')
  })

  // With no asset to pin, a new image draws the header's image field: a
  // signature captured with a form.
  test('draws a header image field when there is no asset', () => {
    const report = richReport()
    const withoutAssets: ReportDefinition = { ...report, assets: [], regions: { ...report.regions, reportHeader: report.regions.reportHeader.slice(1) } }
    const image = editorOver(withoutAssets)
      .editor.state()
      .palette.find((entry) => entry.kind === 'image')
    expect(image?.component).toMatchObject({ kind: 'image', source: { kind: 'field', field: { dataset: 'header', field: 'signature' } } })
  })

  // A default sized for an A4 page would not fit the smallest page the
  // format allows, and every insert of it would be refused. A QR code and
  // an EPC payment code are squares, so each is held to the shorter side:
  // here the height.
  test('sizes a default box to fit the printable area', () => {
    const blank = emptyReport('tight', 'Tight', 'en')
    const tight: ReportDefinition = {
      ...blank,
      assets: [{ id: 'logo', mediaType: 'image/png', digest: `sha256:${'ab'.repeat(32)}` }],
      page: { size: 'A4', orientation: 'portrait', margins: { top: 380, bottom: 380, left: 250, right: 250 } },
    }
    const { editor } = editorOver(tight)
    for (const kind of ['image', 'qrCode', 'epcQrCode', 'rectangle'] as const) {
      const entry = editor.state().palette.find((candidate) => candidate.kind === kind)
      expect(validLocations(tight, entry?.component as NonNullable<NonNullable<typeof entry>['component']>).length, kind).toBeGreaterThan(0)
    }
  })

  // A new QR code encodes the Studio's address, not nothing: a code that
  // encoded nothing would scan as no code at all, and report-spec refuses
  // one with no runs. The square is 30 mm, the level M. The address is the
  // same in every catalogue, so no language changes what a new code scans
  // to.
  test('starts a QR code as the Studio’s address in a 30 mm square at level M', () => {
    const address = 'https://formancy.ai/report/'
    expect(defaultComponent({ ...richReport(), locale: 'en' }, 'qrCode')).toEqual({
      id: 'qr-code',
      kind: 'qrCode',
      content: [{ kind: 'text', text: address }],
      size: mmToPt(30),
      errorCorrection: 'M',
    })
    expect(EDITOR_LOCALES.map((locale) => editorText(locale)('default.qrCode'))).toEqual(EDITOR_LOCALES.map(() => address))
  })
})
