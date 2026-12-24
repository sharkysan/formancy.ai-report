import { E_INVOICE_REVERSE_CHARGE, FLAT_HANDOVER, readPdf, starterImages, verify } from '@formancy/report-corpus'
import { resolveReport, type ReportData, type ReportDefinition } from '@formancy/report-runtime'
import { describe, expect, test } from 'vitest'
import { renderPdf } from './node.js'
import { fixtureOf, TIMEOUT, type Stated } from './testing/documents.js'
import { pageLines } from './testing/lines.js'

/**
 * What a text prints when a value it reads is missing (0113), proved on
 * the PDF, read back with PDF.js (0003): each answer on one sentence, with
 * its value and without, and what two starters say -- the flat handover
 * that names no floor, and the invoice whose period has no end.
 */

const CREATED = '2026-12-24T08:00:00Z'

type TextComponent = Extract<ReportDefinition['regions']['body'][number], { kind: 'text' }>
type WhenMissing = NonNullable<TextComponent['whenMissing']>

/** `report` resolved in a final render over `data`, with the starters' images. */
const final = (report: ReportDefinition, data: ReportData): ReturnType<typeof resolveReport> =>
  resolveReport(report, data, { mode: 'final', parameters: {}, images: starterImages, creationDate: CREATED })

/** The lines of the PDF a final render prints, page after page, the PDF held to its document; a refused render fails the test. */
async function printed(report: ReportDefinition, data: ReportData, stated: Stated = { maxPagesExpected: 1 }): Promise<string[]> {
  const outcome = final(report, data)
  if (!outcome.ok) throw new Error(`refused: ${outcome.errors.map(({ code, path }) => `${code} ${path}`).join('; ')}`)
  expect(outcome.warnings).toEqual([])
  const pdf = await readPdf(await renderPdf(outcome.document, { maxPages: 10 }))
  expect(verify(fixtureOf(report.id, outcome.document, stated), pdf)).toEqual([])
  return pdf.pages.flatMap((page) => pageLines(page).map(({ text }) => text))
}

/** An offer whose sentence reads a date that may be missing, between two lines that always print. */
function offer(whenMissing: WhenMissing | undefined): ReportDefinition {
  const sentence: TextComponent = {
    id: 'valid',
    kind: 'text',
    content: [
      { kind: 'text', text: 'This offer is valid until ' },
      { kind: 'field', field: { dataset: 'header', field: 'until' }, format: { kind: 'date', style: 'long' } },
      { kind: 'text', text: ', without obligation.' },
    ],
    ...(whenMissing === undefined ? {} : { whenMissing }),
  }
  return {
    ...FLAT_HANDOVER.report,
    id: 'offer',
    title: 'Offer',
    locale: 'en',
    styles: [],
    datasets: { header: { id: 'offer', fields: [{ id: 'until', type: 'date', label: 'Valid until', nullable: true }] } },
    parameters: [],
    assets: [],
    aggregates: [],
    regions: {
      reportHeader: [],
      pageHeader: [],
      body: [
        { id: 'first', kind: 'text', content: [{ kind: 'text', text: 'Offer' }] },
        sentence,
        { id: 'last', kind: 'text', content: [{ kind: 'text', text: 'Regards' }] },
      ],
      pageFooter: [],
      summary: [],
    },
  }
}

const until = (date: string | null): ReportData => ({
  header: { until: date },
  completeness: { complete: true, captured: 0 },
  consistency: 'host-captured',
})

describe('a sentence whose date is missing, on the PDF', () => {
  // The answers differ by nothing but what reaches the customer: one that
  // resolved right and printed the gap would be the letter this exists to
  // stop, and nothing before the PDF would show it.
  test.each<[string, WhenMissing | undefined, string[]]>([
    ['a gap where the text says nothing, as before', undefined, ['Offer', 'This offer is valid until , without obligation.', 'Regards']],
    ['nothing of the text', { kind: 'omit' }, ['Offer', 'Regards']],
    ['another text in its place', { kind: 'replace', content: [{ kind: 'text', text: 'Valid on request.' }] }, ['Offer', 'Valid on request.', 'Regards']],
    ['its place empty', { kind: 'blank' }, ['Offer', 'This offer is valid until , without obligation.', 'Regards']],
  ])(
    'prints %s',
    async (_name, answer, lines) => {
      expect(await printed(offer(answer), until(null))).toEqual(lines)
      // With its date, every answer prints the sentence.
      expect(await printed(offer(answer), until('2027-01-31'))).toEqual(['Offer', 'This offer is valid until January 31, 2027, without obligation.', 'Regards'])
    },
    TIMEOUT,
  )

  // A render that waits is no PDF at all, and says for what.
  test('is no PDF where the text waits for it', () => {
    const outcome = final(offer({ kind: 'refuse' }), until(null))
    expect(outcome.ok ? [] : outcome.errors.map(({ code, path }) => [code, path])).toEqual([['no-text-value', '/regions/body/1/content/1']])
  })
})

describe('the starters, where a value is missing', () => {
  // "Beispielweg 14, 3000 Bern, " names a floor nobody gave.
  test(
    'the flat handover prints the address alone where no floor is named, and the form’s line empty',
    async () => {
      const defects = (FLAT_HANDOVER.data.detail ?? []).map((row) => String(row['ref']))
      const nowhere = { ...FLAT_HANDOVER.data, header: { ...FLAT_HANDOVER.data.header, floor: null } } as ReportData
      const collate = new Intl.Collator('de-CH').compare
      const room = (ref: string): string => String(FLAT_HANDOVER.data.detail?.find((row) => row['ref'] === ref)?.['room'])
      const keys = defects.sort((a, b) => collate(room(a), room(b)) || collate(a, b))
      const lines = await printed(FLAT_HANDOVER.report, nowhere, { maxPagesExpected: 2, keys })
      expect(lines.slice(0, 2)).toEqual(['Wohnungsübergabe', 'Beispielweg 14, 3000 Bern'])
      expect(lines).toContain('Stockwerk:')
    },
    TIMEOUT,
  )

  // "vom 1. September bis " on an invoice is a period nobody can check.
  test('the invoice waits for the end of a period that has a start', () => {
    const { report, data } = E_INVOICE_REVERSE_CHARGE
    const outcome = final(report, { ...data, header: { ...data.header, periodEnd: null } })
    expect(outcome.ok ? [] : outcome.errors.map(({ code, path }) => [code, path])).toEqual([['no-text-value', expect.stringMatching(/\/content\/3$/)]])
  })
})
