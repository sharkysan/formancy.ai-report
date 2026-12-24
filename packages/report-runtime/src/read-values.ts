/**
 * What each value a text may print reads as for one data set (0120): for an
 * editor to notice that a person typed one, a name or a date that is a
 * customer's own, and to put the value there that prints the very same.
 *
 * No format is written here: a report of nothing but those values, a text
 * each, is read by `readTexts`, and so printed as any text prints them.
 * They are the header's fields and the parameters, in the formats their
 * types have, and what the report's own texts print already, in theirs --
 * a total or an expression among them, which no field holds.
 */
import { DATE_STYLES, walkComponents } from '@formancy/report-spec'
import type { FieldType, Format, Inline, ParameterType, ReportDefinition, TextComponent } from '@formancy/report-spec'
import type { ReportData } from './data.js'
import { readTexts } from './read-texts.js'
import type { ResolveOptions } from './resolve.js'

/** A value as a text would hold it, and what it prints. */
export interface PrintedValue {
  readonly run: Inline
  readonly text: string
}

/** The formats a value of `type` is typed in: a date in each of its styles, a number with its places and grouped, and as it is. */
function formatsOf(type: FieldType | ParameterType, scale: number | undefined): readonly (Format | undefined)[] {
  if (type === 'date' || type === 'datetime' || type === 'instant') return DATE_STYLES.map((style) => ({ kind: 'date', style }))
  if (type === 'decimal' || type === 'integer') return [undefined, { kind: 'number', scale: scale ?? 0, grouping: true }]
  return [undefined]
}

/** Every value of `report` a text may be typed with, once each. */
function valuesOf(report: ReportDefinition): readonly Inline[] {
  const formatted = (run: Inline, type: FieldType | ParameterType, scale?: number): Inline[] =>
    formatsOf(type, scale).map((format) => (format === undefined ? run : ({ ...run, format } as Inline)))
  const declared = [
    ...(report.datasets.header?.fields ?? []).flatMap((field) =>
      field.type === 'image' ? [] : formatted({ kind: 'field', field: { dataset: 'header', field: field.id } }, field.type, field.scale),
    ),
    ...report.parameters.flatMap((parameter) => formatted({ kind: 'parameter', parameter: parameter.id }, parameter.type)),
  ]
  // An e-invoice's expressions read names its lines and its block give, which a report of values alone has not.
  const printed = report.eInvoice === undefined ? walkComponents(report).flatMap(({ component }) => (component.kind === 'text' ? component.content : [])) : []
  const bare = printed.flatMap((run): Inline[] => {
    if (run.kind === 'text' || run.kind === 'pageNumber' || run.kind === 'pageCount') return []
    const { baseline: _baseline, ...value } = run
    return [value]
  })
  return [...new Map([...declared, ...bare].map((run) => [JSON.stringify(run), run])).values()]
}

/** Each value of `report` that `data` has, as it prints; none where the report or the data is refused. The options are a render's, but for its mode. */
export function readValues(report: ReportDefinition, data: ReportData, options: Omit<ResolveOptions, 'mode' | 'eInvoice'>): readonly PrintedValue[] {
  const values = valuesOf(report)
  const { eInvoice: _invoice, paymentPart: _bill, translations: _translations, ...plain } = report
  const { locale = report.locale, ...rest } = options
  const body = values.map((run, at): TextComponent => ({ id: `value-${String(at)}`, kind: 'text', content: [run] }))
  const read = readTexts({ ...plain, locale, regions: { reportHeader: [], pageHeader: [], body, pageFooter: [], summary: [] } }, data, rest)
  if (!read.ok) return []
  return values.flatMap((run, at) => {
    const reading = read.texts.get(`value-${String(at)}`)
    return reading?.kind === 'printed' && reading.text.trim() !== '' ? [{ run, text: reading.text }] : []
  })
}
