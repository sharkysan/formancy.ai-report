/**
 * The formats a builder edits: a chart's values and categories (0093),
 * and the currency fields a value in a sentence and a table column share
 * with them (0157). What a format displays is report-spec's
 * `FORMAT_DISPLAYS`, which the validator reads, so a choice offers what
 * the validator takes.
 */
import { printedCurrencies } from '@formancy/report-core'
import { DATE_STYLES, FORMAT_DISPLAYS, TEXT_TRANSFORMS } from '@formancy/report-spec'
import type { ChartComponent, CurrencySource, FieldContract, FieldType, Format, FormatKind, ReportDefinition } from '@formancy/report-spec'
import { booleanField, choiceField, numberField, textField, value } from './field-specs.js'
import type { FieldSpec } from './field-specs.js'
import type { FieldContext } from './property-fields.js'
import { refToken } from './run-fields.js'
import type { MessageId } from './text.js'

/**
 * The code a builder offers where an amount's currency is a code the
 * person has not typed: the first code the report already prints an
 * amount in, else its QR-bill's, and only where it has neither, CHF, since
 * the product is Swiss-first (0093).
 */
function offeredCode(report: ReportDefinition): string {
  const printed = printedCurrencies(report).flatMap(({ currency }) => (currency.kind === 'code' ? [currency.code] : []))
  return printed[0] ?? report.paymentPart?.currency ?? 'CHF'
}

/**
 * The currency a builder offers an amount it makes, where the person has
 * not said one: the first the report already prints an amount in that the
 * amount can read -- a code, a parameter, or a field of the header, since
 * a chart has no current row -- else the code `offeredCode` offers. The
 * field it is written in shows it, so it is never hidden (0093).
 */
export function offeredCurrency(report: ReportDefinition): CurrencySource {
  const printed = printedCurrencies(report).find(({ currency }) => currency.kind !== 'field' || currency.field.dataset === 'header')
  return printed?.currency ?? { kind: 'code', code: offeredCode(report) }
}

/** Whether `format` displays a field of `type`. */
export function displays(kind: FormatKind, type: FieldType): boolean {
  const types = FORMAT_DISPLAYS[kind]
  return types === 'any' || types.includes(type)
}

/** What the value format's choice stores for each kind it offers, from the format it holds, so that a kind chosen back keeps its places. */
function valueFormats(chart: ChartComponent, report: ReportDefinition): { readonly number: Format; readonly currency: Format } {
  const held = chart.valueFormat
  return {
    number: held.kind === 'number' ? held : { kind: 'number', scale: held.scale, grouping: true },
    currency: held.kind === 'currency' ? held : { kind: 'currency', currency: offeredCurrency(report), scale: held.scale },
  }
}

/** The token a currency's choice shows for `source`. */
function currencyToken(source: CurrencySource): string {
  switch (source.kind) {
    case 'code':
      return 'code'
    case 'field':
      return refToken(source.field)
    case 'parameter':
      return `parameter:${source.parameter}`
  }
}

/**
 * Where an amount's currency is read: a code typed, a text field of the
 * header, or a text parameter. A code chosen after another source is the
 * one the report is offered (`offeredCode`), which its own field shows.
 */
function currencyField(source: CurrencySource, { report, t, row }: FieldContext, at: string): FieldSpec {
  const code = source.kind === 'code' ? source.code : offeredCode(report)
  const strings = (dataset: 'header' | 'detail') =>
    (report.datasets[dataset]?.fields ?? [])
      .filter((field) => field.type === 'string')
      .map((field) => ({
        value: refToken({ dataset, field: field.id }),
        label: field.label,
        stored: { kind: 'field' as const, field: { dataset, field: field.id } },
      }))
  const options = [
    { value: 'code', label: t('option.currencyCode'), stored: { kind: 'code', code } },
    ...strings('header'),
    // A chart has no current row; a table column does, so a detail text may name the currency there.
    ...(row ? strings('detail') : []),
    ...report.parameters
      .filter((parameter) => parameter.type === 'string')
      .map((parameter) => ({
        value: `parameter:${parameter.id}`,
        label: t('option.parameter', { label: parameter.label }),
        stored: { kind: 'parameter', parameter: parameter.id },
      })),
  ]
  return choiceField(`${at}/currency`, { id: 'field.currencySource' }, 'select', options, currencyToken(source))
}

/**
 * How a chart's values print: Number or Amount, the whole format written,
 * its places kept; its decimal places, where report-core's
 * `format-rounds-again` stands (`diagnosed`); a number's grouping, which
 * the format requires and is written false as well as true; an amount's
 * currency, and its code while it is a code.
 */
export function valueFormatFields(chart: ChartComponent, context: FieldContext, path: string | undefined): FieldSpec[] {
  const { t, report } = context
  const held = chart.valueFormat
  const stored = valueFormats(chart, report)
  const kinds = (['number', 'currency'] as const).map((kind) => ({
    value: kind,
    label: t(kind === 'number' ? 'option.formatNumber' : 'option.formatAmount'),
    stored: stored[kind],
  }))
  const places = numberField('/valueFormat/scale', { id: 'field.decimalPlaces' }, held.scale, true)
  const own =
    held.kind === 'number'
      ? [booleanField('/valueFormat/grouping', { id: 'field.groupDigits' }, held.grouping, (on) => value(on))]
      : currencyFields(held.currency, context, '/valueFormat')
  return [
    choiceField('/valueFormat/kind', { id: 'field.valueFormat' }, 'select', kinds, held.kind, '/valueFormat'),
    { ...places, ...(path === undefined ? {} : { diagnosed: `${path}/valueFormat` }) },
    ...own,
  ]
}

/** An amount's currency, and its code while it is one, written at `at`. */
export function currencyFields(source: CurrencySource, context: FieldContext, at: string): FieldSpec[] {
  const code = source.kind === 'code' ? [textField(`${at}/currency/code`, { id: 'field.currencyCode' }, 'text', () => source.code)] : []
  return [currencyField(source, context, at), ...code]
}

/** Whether two formats are the same, member for member: a format offered has no member but a string, a number or a boolean. */
export function sameFormat(a: Format, b: Format): boolean {
  const members = Object.entries(a)
  return members.length === Object.keys(b).length && members.every(([member, held]) => (b as unknown as Record<string, unknown>)[member] === held)
}

/** What each format a category may print in is called, by its choice's token. */
const CATEGORY_WORDS = {
  'text:upper': 'option.formatUpper',
  'text:lower': 'option.formatLower',
  'date:short': 'option.dateShort',
  'date:medium': 'option.dateMedium',
  'date:long': 'option.dateLong',
  number: 'option.digitsGrouped',
} as const satisfies Record<string, MessageId>

/**
 * The formats a category of `field` may print in that need no further
 * value, each by its token: a text's transforms, a date's styles, a
 * number's digits grouped at the field's own places. A currency, which
 * needs its source, is not offered (0093).
 */
function categoryFormats(field: FieldContract): readonly { readonly token: keyof typeof CATEGORY_WORDS; readonly format: Format }[] {
  return [
    ...(displays('text', field.type)
      ? TEXT_TRANSFORMS.map((transform) => ({ token: `text:${transform}` as const, format: { kind: 'text', transform } as const }))
      : []),
    ...(displays('date', field.type) ? DATE_STYLES.map((style) => ({ token: `date:${style}` as const, format: { kind: 'date', style } as const })) : []),
    ...(displays('number', field.type)
      ? [{ token: 'number' as const, format: { kind: 'number', scale: field.type === 'decimal' ? (field.scale ?? 0) : 0, grouping: true } as const }]
      : []),
  ]
}

/**
 * How a chart's categories print: as the data gives them, which is the
 * format's absence, or one of `categoryFormats`. A format the report holds
 * that is none of those -- written by hand or by an agent -- is offered as
 * it stands, so that the choice shows what prints and choosing nothing
 * else keeps it.
 */
export function categoryFormatField(chart: ChartComponent, field: FieldContract | undefined, { t }: FieldContext): FieldSpec {
  const held = chart.category.format
  const offered = field === undefined ? [] : categoryFormats(field)
  const match = held === undefined ? undefined : offered.find(({ format }) => sameFormat(format, held))
  const kept = held !== undefined && match === undefined ? [{ value: 'held', label: t('option.formatHeld'), stored: held }] : []
  const options = [
    { value: '', label: t('option.asGiven'), stored: null },
    ...offered.map(({ token, format }) => ({ value: token, label: t(CATEGORY_WORDS[token]), stored: format })),
    ...kept,
  ]
  return choiceField('/category/format', { id: 'field.categoryFormat' }, 'select', options, held === undefined ? '' : (match?.token ?? 'held'))
}
