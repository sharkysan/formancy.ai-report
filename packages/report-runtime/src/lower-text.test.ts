import { emptyReport } from '@formancy/report-spec'
import type { FieldRef, Inline, ReportDefinition, WhenMissing } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import type { ReportData } from './data.js'
import { resolveReport } from './resolve.js'

/**
 * A text whose value is missing (0113): what it says prints then, in a
 * final render and in a preview. Resolved from a whole report, as every
 * host resolves one, so that a rule kept only in the lowering's own call
 * would not pass here.
 */

const header = (field: string): FieldRef => ({ dataset: 'header', field })
const VALID: readonly Inline[] = [
  { kind: 'text', text: 'Valid until ' },
  { kind: 'field', field: header('until') },
  { kind: 'text', text: '.' },
]

function report(content: readonly Inline[], whenMissing?: WhenMissing): ReportDefinition {
  return {
    ...emptyReport('offer', 'Offer', 'en'),
    datasets: {
      header: {
        id: 'offer',
        fields: [
          { id: 'number', type: 'string', label: 'Number', nullable: false },
          { id: 'until', type: 'date', label: 'Valid until', nullable: true },
          { id: 'contact', type: 'string', label: 'Contact', nullable: true },
        ],
      },
    },
    parameters: [{ id: 'note', type: 'string', label: 'Note', required: false }],
    regions: {
      reportHeader: [],
      pageHeader: [],
      body: [
        { id: 'valid', kind: 'text', content, ...(whenMissing === undefined ? {} : { whenMissing }) },
        { id: 'after', kind: 'text', content: [{ kind: 'text', text: 'Payable in 30 days.' }] },
      ],
      pageFooter: [],
      summary: [],
    },
  }
}

const offer = (values: Record<string, unknown> = {}): ReportData => ({
  header: { number: 'Q-1', until: null, contact: null, ...values },
  completeness: { complete: true, captured: 0 },
  consistency: 'host-captured',
})

/** What each block of the body prints, one string a paragraph, or each refusal as its code, its path and its component. */
function printed(definition: ReportDefinition, values: Record<string, unknown> = {}, mode: 'final' | 'preview' = 'final', parameters = {}): readonly string[] {
  const outcome = resolveReport(definition, offer(values), { mode, creationDate: '2026-10-15T08:00:00Z', parameters })
  if (!outcome.ok) return outcome.errors.map((error) => `${error.code} ${error.path} ${'componentId' in error ? error.componentId : ''}`)
  return outcome.document.body.map((block) =>
    block.kind === 'paragraph' ? block.runs.map((run) => ('text' in run ? run.text : `{${run.field}}`)).join('') : block.kind,
  )
}

const AFTER = 'Payable in 30 days.'

describe('a text whose value is missing', () => {
  // Every report written before 0113 says nothing, and prints on as it
  // did: a runtime that refused it would stop invoices that print today.
  test('prints with a gap where it says nothing, as it always did', () => {
    expect(printed(report(VALID))).toEqual(['Valid until .', AFTER])
  })

  // The answer an author gives most, to be asked before anything goes out:
  // a render that printed all the same would send the gap to a customer.
  test('refuses a final render where it waits, naming the text, its place and the value', () => {
    expect(printed(report(VALID, { kind: 'refuse' }))).toEqual(['no-text-value /regions/body/0/content/1 valid'])
    const outcome = resolveReport(report(VALID, { kind: 'refuse' }), offer(), { mode: 'final', creationDate: '2026-10-15T08:00:00Z' })
    expect(outcome.ok ? '' : outcome.errors[0]?.message).toContain('"Valid until"')
    expect(printed(report(VALID, { kind: 'refuse' }), { until: '2026-11-15' })).toEqual(
      ['Valid until 11/15/2026.', AFTER].map((text) => (text === AFTER ? text : expect.stringMatching(/^Valid until .*2026.*\.$/))),
    )
  })

  // An author looks at a preview to find what is missing: refused, it
  // would show nothing at all of the page; silent, the gap would pass.
  test('prints the gap in a preview where it waits, and warns that a final render is refused', () => {
    const outcome = resolveReport(report(VALID, { kind: 'refuse' }), offer(), { mode: 'preview', creationDate: '2026-10-15T08:00:00Z' })
    if (!outcome.ok) throw new Error(JSON.stringify(outcome.errors))
    expect(outcome.warnings).toMatchObject([{ stage: 'resolve', code: 'no-text-value', path: '/regions/body/0/content/1', componentId: 'valid' }])
  })

  test.each(['final', 'preview'] as const)('is left out whole where it says so, in a %s render, and prints where the value is there', (mode) => {
    // Left out only in one of the two, the preview would show a page the
    // PDF is not.
    expect(printed(report(VALID, { kind: 'omit' }), {}, mode).filter((text) => text.startsWith('Valid'))).toEqual([])
    expect(printed(report(VALID, { kind: 'omit' }), { until: '2026-11-15' }, mode).filter((text) => text.startsWith('Valid'))).toHaveLength(1)
  })

  // Two texts with opposite conditions would do this until one is moved;
  // held in the text, the other one takes its place and its style.
  test('prints the other text in its place', () => {
    const other: WhenMissing = {
      kind: 'replace',
      content: [
        { kind: 'text', text: 'Offer ' },
        { kind: 'field', field: header('number') },
        { kind: 'text', text: ' is valid for 30 days.' },
      ],
    }
    expect(printed(report(VALID, other))).toEqual(['Offer Q-1 is valid for 30 days.', AFTER])
    expect(printed(report(VALID, other), { until: '2026-11-15' })[0]).toMatch(/^Valid until/)
  })

  // The other text may read a value of its own, and one missing too would
  // print the very gap it stands in for.
  test('refuses a final render where the other text lacks a value too', () => {
    const other: WhenMissing = {
      kind: 'replace',
      content: [
        { kind: 'text', text: 'Ask ' },
        { kind: 'field', field: header('contact') },
      ],
    }
    expect(printed(report(VALID, other))).toEqual(['no-text-value /regions/body/0/whenMissing/content/1 valid'])
    expect(printed(report(VALID, other), { contact: 'Peter' })[0]).toBe('Ask Peter')
  })

  // A form's line, "Remarks:", is meant to print with nothing after it.
  test('prints with its place empty where it says so', () => {
    expect(printed(report(VALID, { kind: 'blank' }))).toEqual(['Valid until .', AFTER])
  })

  // A database column rarely holds null where a person typed nothing: a
  // text of spaces prints the same gap a null does.
  test('counts a field or a parameter of white space alone as missing, and an expression’s empty text as what it gives', () => {
    const contact: readonly Inline[] = [
      { kind: 'text', text: 'Contact: ' },
      { kind: 'field', field: header('contact') },
    ]
    const note: readonly Inline[] = [
      { kind: 'text', text: 'Note: ' },
      { kind: 'parameter', parameter: 'note' },
    ]
    const chosen: readonly Inline[] = [
      { kind: 'text', text: 'Offer' },
      { kind: 'expression', expression: { cel: 'header.number == "Q-1" ? "" : " (copy)"' } },
    ]
    for (const blank of ['', '  ', ' ']) expect(printed(report(contact, { kind: 'omit' }), { contact: blank })).toEqual([AFTER])
    expect(printed(report(contact, { kind: 'omit' }), { contact: 'Peter' })[0]).toBe('Contact: Peter')
    expect(printed(report(note, { kind: 'omit' }))).toEqual([AFTER])
    expect(printed(report(note, { kind: 'omit' }), {}, 'final', { note: ' ' })).toEqual([AFTER])
    expect(printed(report(chosen, { kind: 'omit' }))[0]).toBe('Offer')
  })

  // An expression that gives null has no value either.
  test('counts an expression that gives null as missing', () => {
    const computed: readonly Inline[] = [
      { kind: 'text', text: 'Contact: ' },
      { kind: 'expression', expression: { cel: 'header.contact' } },
    ]
    expect(printed(report(computed, { kind: 'omit' }))).toEqual([AFTER])
  })
})
