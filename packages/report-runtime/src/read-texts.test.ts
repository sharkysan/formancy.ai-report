import { emptyReport } from '@formancy/report-spec'
import type { Component, FieldRef, Inline, ReportDefinition, TextComponent, WhenMissing } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import type { ReportData } from './data.js'
import { readTexts, TEXT_READING_KINDS } from './read-texts.js'
import { resolveReport } from './resolve.js'

/**
 * What each text of a report prints for one data set (0119), read through
 * the very path a render takes, so that an editor that shows a person what
 * a customer will read shows what they will read.
 */

const header = (field: string): FieldRef => ({ dataset: 'header', field })
const UNTIL: Inline = { kind: 'field', field: header('until'), format: { kind: 'date', style: 'long' } }
const text = (id: string, content: readonly Inline[], more: Partial<TextComponent> = {}): TextComponent => ({ id, kind: 'text', content, ...more })
const valid = (whenMissing?: WhenMissing): TextComponent =>
  text('valid', [{ kind: 'text', text: 'Valid until ' }, UNTIL, { kind: 'text', text: '.' }], whenMissing === undefined ? {} : { whenMissing })

const report = (...body: readonly Component[]): ReportDefinition => ({
  ...emptyReport('offer', 'Offer', 'en'),
  datasets: {
    header: {
      id: 'offer',
      fields: [
        { id: 'until', type: 'date', label: 'Valid until', nullable: true },
        { id: 'contact', type: 'string', label: 'Contact', nullable: true },
      ],
    },
  },
  parameters: [{ id: 'note', type: 'string', label: 'Note', required: false }],
  regions: { reportHeader: [], pageHeader: [], body, pageFooter: [], summary: [] },
})

const offer = (values: Record<string, unknown> = {}): ReportData => ({
  header: { until: '2027-01-31', contact: null, ...values },
  completeness: { complete: true, captured: 0 },
  consistency: 'host-captured',
})
const NOW = { creationDate: '2026-12-24T08:00:00Z' } as const

/** The reading of the text `id`, for `values`. */
function reading(definition: ReportDefinition, values: Record<string, unknown> = {}, id = 'valid') {
  const read = readTexts(definition, offer(values), NOW)
  if (!read.ok) throw new Error(read.errors.map((error) => error.message).join('; '))
  return read.texts.get(id)
}

describe('what a text reads for one data set', () => {
  test('is its words and its values as they print', () => {
    expect(reading(report(valid()))).toEqual({ kind: 'printed', text: 'Valid until January 31, 2027.', missing: [] })
  })

  // Each answer to a missing value is a different thing to tell the person
  // who writes the sentence, and the value is named as they know it.
  test.each([
    [undefined, { kind: 'gap', text: 'Valid until .' }],
    [{ kind: 'blank' }, { kind: 'gap', text: 'Valid until .' }],
    [{ kind: 'omit' }, { kind: 'omitted', text: '' }],
    [{ kind: 'refuse' }, { kind: 'refused', text: 'Valid until .' }],
    [
      { kind: 'replace', content: [{ kind: 'text', text: 'Valid on request.' }] },
      { kind: 'replaced', text: 'Valid on request.' },
    ],
  ] as readonly (readonly [WhenMissing | undefined, object])[])('says what becomes of it where a value is missing: %j', (answer, expected) => {
    expect(reading(report(valid(answer)), { until: null })).toEqual({ ...expected, missing: ['Valid until'] })
  })

  // Another text that waits itself is what a final render is refused for:
  // named by what the first one lacks, a person would fill in the wrong one.
  test('names what the other text lacks, where that waits', () => {
    const other: WhenMissing = {
      kind: 'replace',
      content: [
        { kind: 'text', text: 'Ask ' },
        { kind: 'field', field: header('contact') },
      ],
    }
    expect(reading(report(valid(other)), { until: null })).toEqual({ kind: 'refused', text: 'Ask ', missing: ['Contact'] })
    expect(reading(report(valid(other)), { until: null, contact: 'Ada' })).toEqual({ kind: 'replaced', text: 'Ask Ada', missing: ['Valid until'] })
  })

  // A text nobody reads because of a condition, its own or of what holds
  // it, is no gap: said as one, it would be mended where nothing is wrong.
  test('is hidden where a condition does not hold, its own or its section’s', () => {
    const never = { cel: 'header.contact != null' }
    const definition = report({ ...valid(), visibleWhen: never }, { id: 'held', kind: 'section', visibleWhen: never, components: [text('inside', [UNTIL])] })
    expect(reading(definition)).toEqual({ kind: 'hidden', text: '', missing: [] })
    expect(reading(definition, {}, 'inside')).toEqual({ kind: 'hidden', text: '', missing: [] })
    expect(reading(definition, { contact: 'Ada' })?.kind).toBe('printed')
  })

  test('names a missing parameter by its label, and leaves a page’s number open', () => {
    const definition: ReportDefinition = {
      ...report(text('valid', [{ kind: 'parameter', parameter: 'note' }])),
      regions: {
        ...report(text('valid', [{ kind: 'parameter', parameter: 'note' }])).regions,
        pageFooter: [text('page', [{ kind: 'text', text: 'Page ' }, { kind: 'pageNumber' }])],
      },
    }
    expect(reading(definition)).toEqual({ kind: 'gap', text: '', missing: ['Note'] })
    expect(reading(definition, {}, 'page')).toEqual({ kind: 'printed', text: 'Page …', missing: [] })
  })

  // Every text of the report has a reading, wherever it stands: one left
  // out would show a person nothing, as though no customer read it.
  test('is there for every text, and for nothing else', () => {
    const definition = report(valid(), { id: 'gap', kind: 'spacer', height: 10 }, { id: 'held', kind: 'section', components: [text('inside', [UNTIL])] })
    const read = readTexts(definition, offer(), NOW)
    expect(read.ok && [...read.texts.keys()]).toEqual(['valid', 'inside'])
  })

  // In French the customer reads French, and is refused where no language is declared.
  test('is read in the language named, and refused as a render is', () => {
    const french: ReportDefinition = {
      ...report(valid()),
      translations: [
        {
          locale: 'fr-CH',
          words: [
            { word: 'Offer', text: 'Offre' },
            { word: 'Valid until ', text: 'Valable jusqu’au ' },
          ],
          expressions: [],
        },
      ],
    }
    const read = readTexts(french, offer(), { ...NOW, locale: 'fr-CH' })
    expect(read.ok && read.texts.get('valid')?.text).toBe('Valable jusqu’au 31 janvier 2027.')
    expect(readTexts(report(valid()), offer(), { ...NOW, locale: 'it-CH' })).toMatchObject({ ok: false, errors: [{ code: 'undeclared-locale' }] })
  })

  // The document a render makes is the same with a reader listening, and a
  // reading is of a preview: a final one would be refused and say nothing.
  test('is what the preview of the same data prints', () => {
    const definition = report(valid({ kind: 'refuse' }))
    const preview = resolveReport(definition, offer({ until: null }), { ...NOW, mode: 'preview' })
    const [block] = preview.ok ? preview.document.body : []
    expect(block?.kind === 'paragraph' && block.runs.map((run) => ('text' in run ? run.text : '')).join('')).toBe(reading(definition, { until: null })?.text)
    expect(TEXT_READING_KINDS).toEqual(['printed', 'gap', 'replaced', 'omitted', 'refused', 'hidden'])
  })
})
