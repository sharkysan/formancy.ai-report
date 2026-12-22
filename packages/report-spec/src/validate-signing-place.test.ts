/**
 * A signing place (0071): where a signer signs or dates, its box, and the
 * report's own words under it, held where the report is read.
 */
import { describe, expect, test } from 'vitest'
import { MAX_SIGNING_PLACES, MIN_SIGNING_PLACE } from './limits.js'
import { append, edited, eInvoiceReport, everyRegionReport, getAt, refusals, removeAt, richReport, setAt, xrechnungReport } from './test-support.js'
import { validateReport } from './validate.js'

/** Where the fixture's place stands: last in the summary's framed section. */
const PLACE = '/regions/summary/0/components/3'

/** A place of `id` for `signer`, its box `width` by `height`, captioned with literal text. */
function place(id: string, signer = 'tenant', width = 180, height = 30): Record<string, unknown> {
  return { id, kind: 'signingPlace', signer, mark: 'date', width, height, caption: [{ kind: 'text', text: 'Date' }] }
}

/** The fixture's place with `key` set to `value`. */
const withPlace = (key: string, value: unknown): Record<string, unknown> => edited((r) => setAt(r, `${PLACE}/${key}`, value))

describe('a signing place (0071)', () => {
  // The fixture holds one, read back as written: a validator that dropped
  // a key, or wrote one, would print another place than the one saved.
  test('is read back as it was written', () => {
    const outcome = validateReport(richReport())
    expect(outcome.valid ? getAt(outcome.report, PLACE) : outcome.errors).toEqual(getAt(richReport(), PLACE))
    expect(getAt(richReport(), `${PLACE}/kind`)).toBe('signingPlace')
  })

  // A signer is a role a host maps to a person when it sends, written as
  // a field key, so that no name, address or id of a person is ever in a
  // report; and a mark is one tab, a signature or a date.
  test('names its signer by a field key, and marks a signature or a date and nothing else', () => {
    for (const signer of ['owner', 'tenant_2', '_witness']) expect(refusals(withPlace('signer', signer)), signer).toEqual([])
    for (const signer of ['Anna Muster', 'anna@example.com', '2nd', ''])
      expect(refusals(withPlace('signer', signer)), signer).toEqual([`invalid-id ${PLACE}/signer`])
    expect(refusals(withPlace('mark', 'date'))).toEqual([])
    for (const mark of ['initials', 'Signature', 'stamp']) expect(refusals(withPlace('mark', mark)), mark).toEqual([`not-one-of ${PLACE}/mark`])
    expect(refusals(edited((r) => removeAt(r, `${PLACE}/signer`)))).toEqual([`missing-property ${PLACE}/signer`])
  })

  // The box is the room a signing service puts its tab in: smaller than
  // MIN_SIGNING_PLACE either way holds no mark, and wider than the
  // printable area fits on no page. The bound itself is allowed.
  test('has a box of at least MIN_SIGNING_PLACE a side, within the printable area', () => {
    expect(refusals(withPlace('width', MIN_SIGNING_PLACE))).toEqual([])
    expect(refusals(withPlace('height', MIN_SIGNING_PLACE))).toEqual([])
    expect(refusals(withPlace('width', MIN_SIGNING_PLACE - 0.01))).toEqual([`out-of-range ${PLACE}/width`])
    expect(refusals(withPlace('height', MIN_SIGNING_PLACE - 0.01))).toEqual([`out-of-range ${PLACE}/height`])
    // A4 less 42.52 points each side.
    expect(refusals(withPlace('width', 510.24))).toEqual([])
    expect(refusals(withPlace('width', 510.25))).toEqual([`exceeds-printable-area ${PLACE}/width`])
    expect(refusals(withPlace('height', 0))).toEqual([`out-of-range ${PLACE}/height`])
  })

  // Its caption is the report's own words under the box: literal text, a
  // field of the header or a parameter, printed on the line. An
  // expression or a total would be a value worked out where a signer
  // reads a name, a page counter has no value outside the page regions,
  // a detail field has no current row, and a run set off the line is a
  // paragraph's alone; an empty caption names nobody.
  test("reads its caption's runs as a caption's: literal text, a field or a parameter, on the line, at least one", () => {
    expect(refusals(withPlace('caption', [{ kind: 'parameter', parameter: 'region' }]))).toEqual([])
    expect(
      refusals(withPlace('caption', [{ kind: 'field', field: { dataset: 'header', field: 'customer' }, format: { kind: 'text', transform: 'upper' } }])),
    ).toEqual([])
    for (const run of [
      { kind: 'expression', expression: { cel: 'header.customer' } },
      { kind: 'aggregate', aggregate: 'lines', over: 'report' },
      { kind: 'pageNumber' },
    ])
      expect(refusals(withPlace('caption', [run])), run.kind).toEqual([`not-one-of ${PLACE}/caption/0/kind`])
    expect(refusals(withPlace('caption', [{ kind: 'field', field: { dataset: 'detail', field: 'site' } }]))).toEqual([
      `misplaced-detail-field ${PLACE}/caption/0/field`,
    ])
    expect(refusals(withPlace('caption', [{ kind: 'text', text: 'Signed', baseline: 'superscript' }]))).toEqual([
      `misplaced-baseline ${PLACE}/caption/0/baseline`,
    ])
    expect(refusals(withPlace('caption', []))).toEqual([`too-few ${PLACE}/caption`])
  })

  // A caption says who signs or dates there (0100): a run emptied in a
  // builder, or typed as spaces, prints the rule with nothing under it,
  // and a signer cannot tell the place from another. Refused where it is
  // written, at the caption, in any spelling of nothing -- runs that join
  // to white space, a no-break space and a line's ending among them, and
  // a zero-width space, a byte-order mark, a soft hyphen and a word
  // joiner, which `trim()` keeps and Unicode says a renderer shows as
  // nothing. One that reads a field or a parameter is the data's, which a
  // final render holds once it is read; a mark that is no letter is words
  // enough.
  test('refuses a caption written as white space and what shows as nothing, and leaves one that reads a value to the render', () => {
    for (const caption of [
      [{ kind: 'text', text: '' }],
      [{ kind: 'text', text: '   ' }],
      [
        { kind: 'text', text: ' ' },
        { kind: 'text', text: '\u00A0\t' },
      ],
      [{ kind: 'text', text: '\n' }],
      [{ kind: 'text', text: '\u200B' }],
      [
        { kind: 'text', text: ' \uFEFF' },
        { kind: 'text', text: '\u00AD\u2060' },
      ],
    ])
      expect(refusals(withPlace('caption', caption)), JSON.stringify(caption)).toEqual([`blank-caption ${PLACE}/caption`])
    const outcome = validateReport(withPlace('caption', [{ kind: 'text', text: ' ' }]))
    expect(outcome.valid ? [] : outcome.errors.map((error) => error.message)).toEqual([
      'its caption prints nothing but white space and characters that show as nothing, so nothing under its rule says who signs or dates there',
    ])
    expect(
      refusals(
        withPlace('caption', [
          { kind: 'text', text: ' ' },
          { kind: 'parameter', parameter: 'region' },
        ]),
      ),
    ).toEqual([])
    expect(refusals(withPlace('caption', [{ kind: 'field', field: { dataset: 'header', field: 'customer' } }]))).toEqual([])
    expect(refusals(withPlace('caption', [{ kind: 'text', text: '—' }]))).toEqual([])
  })

  // A caption's word in a language the report declares prints in its
  // place (0063): a blank one is a translation refused as every blank
  // translation is, at the translation, and the caption itself stands, so
  // a render in either language prints words under the rule.
  test('holds its word in a declared language as every translation is held', () => {
    const translated = (text: string) =>
      edited((r) => setAt(r, '/translations', [{ locale: 'fr-CH', words: [{ word: 'Signed for ', text }], expressions: [] }]))
    expect(refusals(translated(' '))).toEqual(['blank-translation /translations/0/words/0/text'])
    expect(refusals(translated('\u200B'))).toEqual(['blank-translation /translations/0/words/0/text'])
    expect(refusals(translated('Signé pour '))).toEqual([])
  })

  // The page regions print on every page, or before the pages are
  // counted: a place there would be a tab on every page, or on a page a
  // service cannot be told. Everywhere else in the body's flow -- the
  // report header, the summary, columns, sections and keep-together
  // blocks -- it prints once.
  test('stands where it prints once, and in a page region is misplaced-signing-place', () => {
    for (const region of ['pageHeader', 'pageFooter', 'firstPageHeader']) {
      const report = edited((r) => setAt(r, `/regions/${region}`, [place('there')]), everyRegionReport())
      expect(refusals(report), region).toEqual([`misplaced-signing-place /regions/${region}/0`])
    }
    for (const region of ['reportHeader', 'body', 'summary'])
      expect(refusals(edited((r) => append(r, `/regions/${region}`, place('here')))), region).toEqual([])
    const nested = edited((r) =>
      append(r, '/regions/body', {
        id: 'kept',
        kind: 'keepTogether',
        components: [
          {
            id: 'sides',
            kind: 'columns',
            columns: [
              { width: 'fill', components: [place('left', 'owner')] },
              { width: 'fill', components: [place('right')] },
            ],
          },
        ],
      }),
    )
    expect(refusals(nested)).toEqual([])
  })

  // An invoice is signed by none of its parties, and a Factur-X's invoice
  // is the XML its PDF/A-3b embeds, which a service that seals the PDF
  // would write the file again around; an XRechnung's PDF says on every
  // page it is not the invoice. So a report that carries either refuses
  // every place, each where it stands.
  test('is signing-place-in-e-invoice in a report that carries an e-invoice of either kind', () => {
    for (const report of [eInvoiceReport(), xrechnungReport()]) {
      expect(refusals(report)).toEqual([])
      const signed = edited((r) => {
        append(r, '/regions/body', place('first'))
        append(r, '/regions/summary', place('second'))
      }, report)
      expect(refusals(signed), report.eInvoice?.kind).toEqual(['signing-place-in-e-invoice /regions/body/5', 'signing-place-in-e-invoice /regions/summary/5'])
    }
  })

  // Each place is a tab a host sends: a report of more than
  // MAX_SIGNING_PLACES is refused at the first past it, counted in the
  // order the report is read, wherever it stands -- here the summary's,
  // read after the body's.
  test('is too-many past MAX_SIGNING_PLACES, counting those inside containers', () => {
    const many = (count: number): Record<string, unknown> =>
      edited((r) => {
        for (let index = 1; index < count; index++) append(r, '/regions/body', place(`place-${index}`))
      })
    expect(refusals(many(MAX_SIGNING_PLACES))).toEqual([])
    expect(refusals(many(MAX_SIGNING_PLACES + 1))).toEqual([`too-many ${PLACE}`])
  })
})
