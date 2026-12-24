/*
 * A host's sample customers (0119), from the packed packages under Node.
 * consume.ts runs it and prints what it returns; it lives apart because
 * consume.ts stands near its size budget.
 *
 * - report-runtime's readTexts gives a text as one data set has it
 *   printed, by its kind, and names what is missing by its label;
 * - what it returns is, without a cast, what report-builder-core's samples
 *   take: the packages do not depend on each other, so a type changed in
 *   one fails here and nowhere else;
 * - an editor made with two of them says under the text selected what each
 *   reads, and what the one lacks.
 */
import { createReportEditor } from '@formancy/report-builder-core'
import type { SampleCustomer } from '@formancy/report-builder-core'
import { openReportSession } from '@formancy/report-core'
import { readTexts, TEXT_READING_KINDS } from '@formancy/report-runtime'
import type { ReportData } from '@formancy/report-runtime'
import { emptyReport } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'

const blank = emptyReport('letter', 'Letter', 'en')
const letter: ReportDefinition = {
  ...blank,
  datasets: { header: { id: 'letter', fields: [{ id: 'until', type: 'date', label: 'Valid until', nullable: true }] } },
  regions: {
    ...blank.regions,
    body: [
      {
        id: 'valid',
        kind: 'text',
        content: [
          { kind: 'text', text: 'Valid until ' },
          { kind: 'field', field: { dataset: 'header', field: 'until' }, format: { kind: 'date', style: 'long' } },
        ],
        whenMissing: { kind: 'omit' },
      },
    ],
  },
}

const customer = (name: string, until: string | null): SampleCustomer => {
  const data: ReportData = { header: { until }, completeness: { complete: true, captured: 0 }, consistency: 'host-captured' }
  return { name, read: (report, locale) => readTexts(report, data, { locale, creationDate: '2026-12-24T08:00:00Z' }) }
}

/** Checks a host's sample customers through the packed packages; throws on the first wrong, and says what held. */
export function customersRead(): string {
  if (TEXT_READING_KINDS.join() !== 'printed,gap,replaced,omitted,refused,hidden') throw new Error(`a text's readings are ${TEXT_READING_KINDS.join(', ')}`)
  const opening = openReportSession(letter)
  if (!opening.ok) throw new Error('the letter did not open a session')
  const editor = createReportEditor(opening.session, { samples: [customer('Ada', '2027-01-31'), customer('Bo', null)] })
  editor.dispatch({ type: 'select', id: 'valid' })
  const said = editor.state().properties.samples?.lines.map(({ name, text, note }) => [name, text, note])
  editor.dispose()
  const wanted = [
    ['Ada', 'Valid until January 31, 2027', null],
    ['Bo', '', 'Left out. Missing: Valid until'],
  ]
  if (JSON.stringify(said) !== JSON.stringify(wanted)) throw new Error(`the sample customers read ${JSON.stringify(said)}`)
  return "an editor given two sample customers, each read by the runtime's readTexts over the host's data, said under the text selected what one reads and that it is left out for the other, naming the value missing"
}
