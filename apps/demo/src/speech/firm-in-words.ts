/**
 * The firm's own headings in the page's language: its database holds them in
 * German, the months' names among them, and a French sheet of the turnover
 * with "Mär 26" under its bars is half a French sheet. Which month a row is
 * of, its date says; the rest is looked up, and what is not found stays as
 * the database has it. The German page changes nothing.
 */
import type { ReportData } from '@formancy/report-runtime'
import type { Answer, Firm } from '../firm.js'
import type { Speech } from './speech.js'

type Row = Readonly<Record<string, unknown>>

/** `data` with each of its detail rows changed. */
const changed = (data: ReportData, change: (row: Row) => Row): ReportData => (data.detail === undefined ? data : { ...data, detail: data.detail.map(change) })

/** An order's lines with their units as the page's language writes them. */
export function orderInWords(data: ReportData, { language, words }: Speech): ReportData {
  if (language === 'de') return data
  return changed(data, (row) => {
    const unit = row['unit']
    return { ...row, unit: typeof unit === 'string' && Object.hasOwn(words.units, unit) ? words.units[unit]?.short : unit }
  })
}

export function firmInWords(firm: Firm, speech: Speech): Firm {
  const { language, words, shortMonth } = speech
  if (language === 'de') return firm
  const said = (value: unknown): unknown => (typeof value === 'string' && Object.hasOwn(words.firm, value) ? words.firm[value] : value)
  const labelled = (row: Row): Row => ({ ...row, label: typeof row['month'] === 'string' ? shortMonth(row['month']) : row['label'] })
  const inWords = async (asked: Promise<Answer<ReportData>>, write: (data: ReportData) => ReportData): Promise<Answer<ReportData>> => {
    const answer = await asked
    return answer.ok ? { ok: true, value: write(answer.value) } : answer
  }
  return {
    ...firm,
    invoiceData: (order) => inWords(firm.invoiceData(order), (data) => orderInWords(data, speech)),
    turnoverData: () => inWords(firm.turnoverData(), (data) => changed(data, (row) => ({ ...labelled(row), name: said(row['name']) }))),
    turnoverYearsData: () => inWords(firm.turnoverYearsData(), (data) => changed(data, labelled)),
    contentsData: () => inWords(firm.contentsData(), (data) => changed(data, (row) => ({ ...row, name: said(row['name']), holds: said(row['holds']) }))),
  }
}
