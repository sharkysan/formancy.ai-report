import { createHash } from 'node:crypto'
import { resolveReport } from '@formancy/report-runtime'
import type { Block, Chart, ReportData, ResolvedDocument } from '@formancy/report-runtime'
import type { Inline, ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { boundPdf } from './bind-for-test.js'
import { envelopeCreatePayload, SigningRefusal } from './index.js'
import type { EnvelopeCreatePayloadInput, RenderWithPlaces } from './index.js'

/**
 * The placeholder (0091): the service scans an uploaded PDF for a field's
 * type and a recipient in double braces, `{{signature, r1}}`, and places
 * a field wherever it finds one, so a
 * report whose data prints one would give a signer a field the report
 * never placed. The writer reads every text of the resolved document the
 * render was drawn of, by a walk over its lists and plain objects with no
 * case for any kind of block, and refuses one that holds two opening
 * braces together, or that ends with one, since what prints after it may
 * begin with one. These documents are typed by hand, but for those the
 * runtime resolves from a report, where a brace is split across two runs.
 */

const PDF = new TextEncoder().encode('%PDF-1.7\n% a handover\n%%EOF\n')

/** A render of one place, for the tenant, as the renderer reports one: what these documents are written beside. */
const PLACES: RenderWithPlaces['places'] = [
  {
    id: 'tenant-signs',
    signer: 'tenant',
    mark: 'signature',
    page: 1,
    pageWidth: 595.28,
    pageHeight: 841.89,
    box: { left: 40, top: 700, width: 180, height: 36 },
  },
]

const renderOf = (document: ResolvedDocument): RenderWithPlaces => {
  const pdf = boundPdf(PDF, PLACES, document)
  return { pdf, places: PLACES, digest: `sha256:${createHash('sha256').update(pdf).digest('hex')}` }
}

/** What a placeholder printed from data looks like: the pattern the service documents. */
const PLACEHOLDER = 'Mängel: {{signature, r1}}'

const paragraph = (text: string): Block => ({ kind: 'paragraph', runs: [{ text }] })

/** A handover's document, its every word free of a placeholder, its parts each given `parts` in place of its own. */
const handover = (parts: Partial<ResolvedDocument> = {}): ResolvedDocument => ({
  info: { title: 'Wohnungsübergabe', creationDate: '2026-12-12T08:00:00.000Z' },
  page: { size: 'A4', orientation: 'portrait', margins: { top: 40, right: 40, bottom: 40, left: 40 } },
  pageHeader: [paragraph('Wohnungsübergabe · Seite'), { kind: 'paragraph', runs: [{ field: 'pageNumber' }] }],
  pageFooter: [],
  body: [
    paragraph('Die Mieterin übergibt die Wohnung.'),
    { kind: 'signingPlace', id: 'tenant-signs', signer: 'tenant', mark: 'signature', width: 180, height: 36, caption: [{ text: 'Mieterin' }] },
  ],
  ...parts,
})

const input = (document: ResolvedDocument): EnvelopeCreatePayloadInput => ({
  render: renderOf(document),
  document,
  signers: { tenant: { name: 'Ben Mieter', email: 'ben@tenant.example', signingOrder: 1 } },
  title: 'Wohnungsübergabe',
  signingOrder: 'PARALLEL',
  distribution: 'NONE',
})

/** The refusal `document` meets; a payload written fails the case. */
function refusal(document: ResolvedDocument): SigningRefusal {
  try {
    envelopeCreatePayload(input(document))
  } catch (error) {
    if (error instanceof SigningRefusal) return error
    throw error
  }
  throw new Error('the payload was written')
}

const writes = (document: ResolvedDocument): boolean => typeof envelopeCreatePayload(input(document)).payload === 'string'

/** A bar chart of one series whose words are `words`, each where a chart prints a word. */
const chart = (words: Partial<Record<'title' | 'category' | 'tick' | 'value' | 'legend' | 'empty', string>>): Chart => ({
  kind: 'chart',
  id: 'defects-by-room',
  chart: 'bar',
  width: 300,
  height: 200,
  ...(words.title === undefined ? {} : { title: words.title }),
  legend: words.legend === undefined ? [] : [{ text: words.legend, color: '#336699' }],
  ...(words.empty === undefined ? {} : { empty: words.empty }),
  categories: [words.category ?? 'Küche'],
  series: [{ color: '#336699', values: [{ exact: '3', text: words.value ?? '3' }] }],
  ticks: [
    { exact: '0', text: '0' },
    { exact: '5', text: words.tick ?? '5' },
  ],
  valueLabels: true,
})

/** Each place a document prints a word, the document printing the placeholder there, and what the refusal names the part. */
const PRINTED: readonly (readonly [string, ResolvedDocument, string])[] = [
  ["the document's title", handover({ info: { title: PLACEHOLDER, creationDate: '2026-12-12T08:00:00.000Z' } }), 'title'],
  ['a paragraph of the body', handover({ body: [paragraph(PLACEHOLDER)] }), 'body'],
  [
    "a table's cell",
    handover({
      body: [
        {
          kind: 'table',
          id: 'defects',
          columns: [{ width: 'fill', align: 'left' }],
          header: ['Mangel'],
          rows: [{ kind: 'detail', cells: [PLACEHOLDER] }],
          emptyText: 'Keine Mängel',
        },
      ],
    }),
    'body',
  ],
  [
    "a table's header",
    handover({
      body: [{ kind: 'table', id: 'defects', columns: [{ width: 'fill', align: 'left' }], header: [PLACEHOLDER], rows: [], emptyText: 'Keine Mängel' }],
    }),
    'body',
  ],
  ['the page header', handover({ pageHeader: [paragraph(PLACEHOLDER)] }), 'page header'],
  ['the page footer', handover({ pageFooter: [paragraph(PLACEHOLDER)] }), 'page footer'],
  ["page 1's own header", handover({ firstPageHeader: [paragraph(PLACEHOLDER)] }), "page 1's own header"],
  ["a chart's title", handover({ body: [chart({ title: PLACEHOLDER })] }), 'body'],
  ["a chart's category", handover({ body: [chart({ category: PLACEHOLDER })] }), 'body'],
  ["a chart's tick", handover({ body: [chart({ tick: PLACEHOLDER })] }), 'body'],
  ["a chart's value", handover({ body: [chart({ value: PLACEHOLDER })] }), 'body'],
  ["a chart's legend", handover({ body: [chart({ legend: PLACEHOLDER })] }), 'body'],
  [
    "a signing place's caption",
    handover({
      body: [{ kind: 'signingPlace', id: 'tenant-signs', signer: 'tenant', mark: 'signature', width: 180, height: 36, caption: [{ text: PLACEHOLDER }] }],
    }),
    'body',
  ],
  [
    'a paragraph in a section, in a column, in a block kept together',
    handover({
      body: [
        { kind: 'keepTogether', blocks: [{ kind: 'columns', columns: [{ width: 'fill', blocks: [{ kind: 'section', blocks: [paragraph(PLACEHOLDER)] }] }] }] },
      ],
    }),
    'body',
  ],
  [
    "a QR-bill's slip",
    handover({
      paymentPart: {
        kind: 'swissQrBill',
        payload: 'SPC',
        headings: {
          paymentPart: 'Zahlteil',
          receipt: 'Empfangsschein',
          account: 'Konto / Zahlbar an',
          reference: 'Referenz',
          additionalInformation: 'Zusätzliche Informationen',
          payableBy: 'Zahlbar durch',
          currency: 'Währung',
          amount: 'Betrag',
          acceptancePoint: 'Annahmestelle',
          separate: 'Vor der Einzahlung abzutrennen',
        },
        account: 'CH44 3199 9123 0008 8901 2',
        creditor: ['Robert Schneider AG', PLACEHOLDER, '2501 Biel'],
        reference: null,
        additionalInformation: [],
        debtor: null,
        currency: 'CHF',
        amount: null,
      },
    }),
    "QR-bill's slip",
  ],
]

describe('a document that prints a placeholder', () => {
  // A customer's note, a defect's description or a name reaching the PDF
  // as a placeholder gives a signer a field wherever it stands: each place
  // a document prints a word is read, and the refusal names the part, and
  // never the text, which is the customer's.
  test.each(PRINTED)('is refused where it prints in %s, naming the part and quoting none of it', (_, document, part) => {
    const { code, message } = refusal(document)
    expect(code).toBe('placeholder')
    expect(message).toContain(part)
    expect(message).not.toContain('signature, r1')
    expect(message).not.toContain('Mängel')
  })

  // The pattern documented today is the service's to widen: a field of
  // another type, a placeholder the service adds later, or two braces with
  // nothing after them are refused as the documented one is.
  test('is any text that holds two opening braces together, not only the pattern documented today', () => {
    for (const text of ['{{name}}', '{{initials, r2}}', 'Notiz {{ x', '{{'])
      expect([text, refusal(handover({ body: [paragraph(text)] })).code]).toEqual([text, 'placeholder'])
  })

  // Two braces apart on one line, or closing ones alone, are no
  // placeholder the service documents: a report that prints them is
  // written. A brace with white space after it on its line is written
  // where something else follows on that line.
  test('is not one that prints two braces apart on a line, or closing braces alone', () => {
    for (const text of ['{ {signature, r1}}', '}}', 'Set {a} and {b}', '{x', '}} { {x', '{ x', '{\tx'])
      expect([text, writes(handover({ body: [paragraph(text)] }))]).toEqual([text, true])
  })

  // A text that ends with a brace is followed on its line by whatever
  // prints after it -- a field's value, the next run -- which may begin
  // with one, and two texts that hold no placeholder apiece then print one
  // together. A brace that ends a line, white space after it or not, is
  // followed in the PDF's text by the next line, the same text as two
  // paragraphs, which may begin with one.
  test('is one whose opening brace ends its text or a line of it, white space aside, wherever it stands', () => {
    for (const document of [
      handover({ body: [paragraph('Bemerkung: {')] }),
      handover({ body: [{ kind: 'paragraph', runs: [{ text: 'Bemerkung: {' }, { text: '{signature, r1}}' }] }] }),
      handover({ pageFooter: [paragraph('{')] }),
      handover({ body: [paragraph('Bemerkung: { ')] }),
      handover({ body: [paragraph('Bemerkung: {\t\u00a0')] }),
      handover({ body: [paragraph('Bemerkung: {\nweiter')] }),
      handover({ body: [paragraph('Bemerkung: { \r\nweiter')] }),
      handover({ body: [paragraph('Bemerkung: {\u2028weiter')] }),
      handover({ body: [paragraph('Bemerkung: {\u2029weiter')] }),
    ]) {
      const { code, message } = refusal(document)
      expect([code, message]).toEqual(['placeholder', expect.stringContaining('ends a line')])
    }
  })
})

/** A handover whose body prints `content`, and `next` in a paragraph of its own after it where given, its header dataset a note of the host's. */
const remarked = (content: readonly Inline[], next?: string): ReportDefinition => ({
  reportSpecVersion: '0',
  id: 'handover',
  title: 'Wohnungsübergabe',
  locale: 'de-CH',
  page: { size: 'A4', orientation: 'portrait', margins: { top: 40, right: 40, bottom: 40, left: 40 } },
  styles: [],
  datasets: { header: { id: 'handover-header', fields: [{ id: 'note', type: 'string', label: 'Bemerkung', nullable: false }] } },
  parameters: [],
  assets: [],
  aggregates: [],
  regions: {
    reportHeader: [],
    pageHeader: [],
    body: [
      { id: 'remark', kind: 'text', content },
      ...(next === undefined ? [] : [{ id: 'next', kind: 'text' as const, content: [{ kind: 'text' as const, text: next }] }]),
    ],
    pageFooter: [],
    summary: [
      { id: 'tenant-signs', kind: 'signingPlace', signer: 'tenant', mark: 'signature', width: 180, height: 36, caption: [{ kind: 'text', text: 'Mieterin' }] },
    ],
  },
})

/** `report` resolved final with `note` as its header's note, as a host resolves what it renders. */
function resolved(report: ReportDefinition, note: string): ResolvedDocument {
  const data: ReportData = { header: { note }, completeness: { complete: true, captured: 0 }, consistency: 'host-captured' }
  const resolution = resolveReport(report, data, { mode: 'final', creationDate: '2026-12-12T08:00:00Z' })
  if (!resolution.ok) throw new Error(`the handover was refused: ${resolution.errors.map(({ code, path }) => `${code} at ${path}`).join(', ')}`)
  return resolution.document
}

/** The texts of the runs of the body's first paragraph. */
const runsOf = (document: ResolvedDocument): string[] => {
  const [first] = document.body
  return first?.kind === 'paragraph' ? first.runs.map((run) => ('text' in run ? run.text : `<${run.field}>`)) : []
}

describe('a placeholder split across two texts', () => {
  // A run that ends with a brace and a field whose value begins with one
  // print `{{signature, r1}}` on one line, though neither text holds two
  // braces: a check of each text alone writes it. The report is resolved
  // by the runtime, as a host resolves it, so the split is the one the
  // renderer draws, each run printed after the one before on its line.
  test('is refused where a literal run ends with a brace and a field’s value begins with one', () => {
    const document = resolved(
      remarked([
        { kind: 'text', text: 'Bemerkung: {' },
        { kind: 'field', field: { dataset: 'header', field: 'note' } },
      ]),
      '{signature, r1}}',
    )
    expect(runsOf(document)).toEqual(['Bemerkung: {', '{signature, r1}}'])
    expect(runsOf(document).some((text) => text.includes('{{'))).toBe(false)
    expect(refusal(document).code).toBe('placeholder')
  })

  // The other way round: the host's value ends with the brace, and the
  // report's own run begins with one.
  test('is refused where a field’s value ends with a brace and a literal run begins with one', () => {
    const document = resolved(
      remarked([
        { kind: 'field', field: { dataset: 'header', field: 'note' } },
        { kind: 'text', text: '{signature, r1}}' },
      ]),
      'Bemerkung: {',
    )
    expect(runsOf(document)).toEqual(['Bemerkung: {', '{signature, r1}}'])
    expect(refusal(document).code).toBe('placeholder')
  })

  // A text answer may hold a line break. A brace before it prints at the
  // end of one line and the next line's brace at the start of the next,
  // which the PDF's text gives as two lines, as it gives two paragraphs:
  // the brace is refused before a line feed, a carriage return and a line
  // feed, and a line separator, and before white space at the end of a
  // value that a paragraph beginning with a brace follows.
  test('is refused where a brace ends a line of a field’s value and the next line begins with one', () => {
    for (const note of [
      'Bemerkung: {\n{signature, r1}}',
      'Bemerkung: {\r\n{signature, r1}}',
      'Bemerkung: { \n{signature, r1}}',
      'Bemerkung: {\u2028{signature, r1}}',
    ]) {
      const document = resolved(remarked([{ kind: 'field', field: { dataset: 'header', field: 'note' } }]), note)
      expect([JSON.stringify(note), runsOf(document).some((text) => text.includes('{{'))]).toEqual([JSON.stringify(note), false])
      expect([JSON.stringify(note), refusal(document).code]).toEqual([JSON.stringify(note), 'placeholder'])
    }
    const spaced = resolved(remarked([{ kind: 'field', field: { dataset: 'header', field: 'note' } }], '{signature, r1}}'), 'Bemerkung: { ')
    expect(refusal(spaced).code).toBe('placeholder')
  })

  // And whole, from the data alone.
  test('is refused where a field’s value holds it whole', () => {
    expect(refusal(resolved(remarked([{ kind: 'field', field: { dataset: 'header', field: 'note' } }]), PLACEHOLDER)).code).toBe('placeholder')
  })
})

describe('the walk', () => {
  // A walk with a case for each kind of block reads nothing of a kind it
  // was not given a case for, so a kind the runtime adds would print
  // unseen. The walk reads every text of every list and plain object.
  test('reads a block of a kind it has never been told of', () => {
    const later = { kind: 'stamp', lines: [{ words: PLACEHOLDER }] } as unknown as Block
    expect(refusal(handover({ body: [later] })).code).toBe('placeholder')
  })

  // A part the runtime's document does not have is read as any other, and
  // named as the document: its key is the host's object's, and may be
  // anything, a customer's name among it.
  test('reads a part the document has not got, and names it by no key of the host’s', () => {
    const { code, message } = refusal({ ...handover(), 'Kundin Anna Muster': [PLACEHOLDER] } as unknown as ResolvedDocument)
    expect([code, message]).toEqual(['placeholder', expect.stringMatching(/^the document /)])
    expect(message).not.toContain('Anna')
  })

  // An image's bytes are no text the PDF prints, and may hold any two
  // bytes together: read as text, every image would be a guess.
  test('reads no bytes', () => {
    const bytes = new TextEncoder().encode('\x89PNG {{signature, r1}}')
    expect(writes(handover({ body: [{ kind: 'image', asset: { id: 'logo', mediaType: 'image/png', bytes }, width: 40, height: 40, fit: 'contain' }] }))).toBe(
      true,
    )
  })

  // What the walk cannot read as plain data may hold text it cannot see:
  // refused, never passed over.
  test('refuses a document that holds what is no plain data, or that is none', () => {
    const odd: readonly unknown[] = [new Map([['words', PLACEHOLDER]]), new Date(0), () => PLACEHOLDER, 1n, Symbol('words'), new (class Words {})()]
    for (const value of odd) {
      const { code, message } = refusal(handover({ body: [{ kind: 'paragraph', runs: [{ text: 'Mieterin' }], extra: value } as unknown as Block] }))
      expect([code, message]).toEqual(['invalid-document', expect.stringContaining('body')])
    }
    for (const document of [
      null,
      'Wohnungsübergabe',
      [],
      { ...handover(), body: undefined },
      { ...handover(), info: { creationDate: '2026-12-12T08:00:00.000Z' } },
    ])
      expect(refusal(document as unknown as ResolvedDocument).code).toBe('invalid-document')
  })

  // A document built by hand may refer to itself, or share an object --
  // the runtime shares one image's asset between every image that draws
  // it -- and may nest deeper than a stack of calls: the walk ends, and
  // reads each object once.
  test('ends on a document that refers to itself or nests a hundred thousand sections deep', () => {
    const looped: { kind: string; blocks: unknown[] } = { kind: 'section', blocks: [] }
    looped.blocks.push(looped)
    expect(writes(handover({ body: [looped as unknown as Block] }))).toBe(true)
    let deep: Block = paragraph(PLACEHOLDER)
    for (let level = 0; level < 100_000; level++) deep = { kind: 'section', blocks: [deep] }
    expect(refusal(handover({ body: [deep] })).code).toBe('placeholder')
  })

  // The walk reads more than the PDF prints: a QR code's text, an EPC QR
  // code's payload and a QR-bill's are drawn as symbols, not as text the
  // service scans; a table's empty text prints only where it has no rows; a
  // bar's value prints only where its labels are on, and a pie's slice's
  // only inside its legend entry. Each is refused: what the check costs,
  // pinned so that no word claims it reads only what prints. The title,
  // which is the PDF's metadata, is refused among the parts above.
  test('refuses texts the PDF does not print as text, which is what reading every text costs', () => {
    expect(refusal(handover({ body: [{ kind: 'epcQrCode', id: 'pay', payload: 'BCD {{iban}}', size: 120 }] })).code).toBe('placeholder')
    const bill = PRINTED.find(([where]) => where === "a QR-bill's slip")?.[1].paymentPart
    if (bill === undefined) throw new Error("the QR-bill's case is gone")
    expect(
      refusal(handover({ paymentPart: { ...bill, payload: 'SPC {{reference}}', creditor: ['Robert Schneider AG', 'Rue du Lac 1268', '2501 Biel'] } })).code,
    ).toBe('placeholder')
    expect(refusal(handover({ body: [{ ...(chart({ value: '{{3}}' }) as Extract<Chart, { chart: 'bar' | 'line' }>), valueLabels: false }] })).code).toBe(
      'placeholder',
    )
    const pie: Chart = {
      kind: 'chart',
      id: 'defects-by-room',
      chart: 'pie',
      width: 200,
      height: 200,
      legend: [{ text: 'Küche', color: '#336699' }],
      slices: [{ color: '#336699', value: { exact: '3', text: '{{3}}' } }],
    }
    expect(refusal(handover({ body: [pie] })).code).toBe('placeholder')
    expect(refusal(handover({ body: [{ kind: 'qrCode', id: 'link', text: 'https://example.com/{{id}}', size: 60, errorCorrection: 'M' }] })).code).toBe(
      'placeholder',
    )
    expect(
      refusal(
        handover({
          body: [
            { kind: 'table', id: 'defects', columns: [{ width: 'fill', align: 'left' }], rows: [{ kind: 'detail', cells: ['Küche'] }], emptyText: '{{keine}}' },
          ],
        }),
      ).code,
    ).toBe('placeholder')
  })
})
