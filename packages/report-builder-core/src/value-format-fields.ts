/**
 * How a value in a sentence, and a table column's value, print (0157): the
 * same fields a chart's values have, offered only where they fit the
 * value's type. The label names the value. A format the choices do not
 * know stays as the report holds it. Upper and lower case are a text's
 * alone. Table totals and a payment part's amount wait.
 */
import { compileReport } from '@formancy/report-core'
import type { ReportCompilation } from '@formancy/report-core'
import { DATE_STYLES, TEXT_TRANSFORMS } from '@formancy/report-spec'
import type { FieldType, Format, Inline, ReportDefinition } from '@formancy/report-spec'
import { booleanField, choiceField, numberField, value } from './field-specs.js'
import type { FieldSpec } from './field-specs.js'
import { currencyFields, displays, offeredCurrency, sameFormat } from './format-fields.js'
import type { FieldContext } from './property-fields.js'
import type { MessageId } from './text.js'

/** What a compiled value prints as, of the types a format displays. */
function printedType(result: string | undefined): FieldType | undefined {
  switch (result) {
    case 'int':
      return 'integer'
    case 'decimal':
    case 'double':
      return 'decimal'
    case 'string':
      return 'string'
    case 'timestamp':
      return 'instant'
    case 'bool':
      return 'boolean'
    default:
      return undefined
  }
}

/** The type and, for a decimal field, the places the data holds, of `run` at `cel`. */
function typeOf(run: Inline, report: ReportDefinition, compiled: ReportCompilation, cel: string): { type: FieldType | undefined; scale: number | undefined } {
  switch (run.kind) {
    case 'field': {
      const field = report.datasets[run.field.dataset]?.fields.find((candidate) => candidate.id === run.field.field)
      return { type: field?.type, scale: field?.scale }
    }
    case 'parameter':
      return { type: report.parameters.find((parameter) => parameter.id === run.parameter)?.type, scale: undefined }
    case 'expression':
      return { type: printedType(compiled.expressions.get(cel)?.program.resultType), scale: undefined }
    case 'aggregate':
      return { type: printedType(compiled.members.totals.get(run.aggregate)?.type), scale: undefined }
    default:
      return { type: undefined, scale: undefined }
  }
}

/** The places a number or an amount starts at: those held, else the field's, else two for a decimal and none for a whole number. */
function startingScale(held: Format | undefined, type: FieldType | undefined, scale: number | undefined): number {
  if (held?.kind === 'number' || held?.kind === 'currency') return held.scale
  if (type === 'decimal') return scale ?? 2
  return 0
}

/** What each date style and each text transform is called. */
const STYLE_WORDS = { short: 'option.dateShort', medium: 'option.dateMedium', long: 'option.dateLong' } as const satisfies Record<string, MessageId>
const TRANSFORM_WORDS = { upper: 'option.formatUpper', lower: 'option.formatLower' } as const satisfies Record<string, MessageId>

/** A choice the pane offers, with the format it writes. */
type Offered = { readonly value: string; readonly label: string; readonly stored: Format | null }

/** The formats that fit `type`, besides Unchanged. */
function offeredOf(type: FieldType | undefined, held: Format | undefined, scale: number | undefined, context: FieldContext): Offered[] {
  const { t, report } = context
  const places = startingScale(held, type, scale)
  const number: Format = { kind: 'number', scale: places, grouping: true }
  const amount: Format = { kind: 'currency', currency: held?.kind === 'currency' ? held.currency : offeredCurrency(report), scale: places }
  return [
    ...(type === 'string'
      ? TEXT_TRANSFORMS.map((transform) => ({
          value: `text:${transform}`,
          label: t(TRANSFORM_WORDS[transform]),
          stored: { kind: 'text' as const, transform },
        }))
      : []),
    ...(type !== undefined && displays('date', type)
      ? DATE_STYLES.map((style) => ({
          value: `date:${style}`,
          label: t(STYLE_WORDS[style]),
          stored: { kind: 'date' as const, style },
        }))
      : []),
    ...(type !== undefined && displays('number', type)
      ? [
          { value: 'number', label: t('option.formatNumber'), stored: number },
          { value: 'currency', label: t('option.formatAmount'), stored: amount },
        ]
      : []),
  ]
}

/** The format `run` holds, if it may hold one. */
const formatOf = (run: Inline): Format | undefined => ('format' in run ? run.format : undefined)

/**
 * The fields of how `run` prints, at `key` (`/content/1` or `/value`):
 * named `{name} printed as` from `name`, the formats that fit its type,
 * and, while it prints as a number or an amount, the places and the rest
 * a chart's value format has. A boolean, and a value whose type is not
 * known and that holds no format, have none.
 */
export function printedAsFields(run: Inline, key: string, name: string, context: FieldContext, compiled = compileReport(context.report)): FieldSpec[] {
  if (run.kind === 'text' || run.kind === 'pageNumber' || run.kind === 'pageCount') return []
  const held = formatOf(run)
  const cel = run.kind === 'expression' ? `${context.at}${key}/expression/cel` : ''
  const { type, scale } = typeOf(run, context.report, compiled, cel)
  const fits = type === 'string' || type === 'date' || type === 'datetime' || type === 'instant' || type === 'integer' || type === 'decimal'
  if (!fits && held === undefined) return []
  const offered = offeredOf(fits ? type : undefined, held, scale, context)
  const match = held === undefined ? undefined : offered.find((choice) => choice.stored !== null && sameFormat(choice.stored, held))
  const kept = held !== undefined && match === undefined ? [{ value: 'held', label: context.t('option.formatHeld'), stored: held }] : []
  const options = [{ value: '', label: context.t('option.unchanged'), stored: null }, ...offered, ...kept]
  const at = `${key}/format`
  const diagnosed = `${context.at}${at}`
  // The choice writes the whole format, as a chart's kind does: its key is
  // not the format's pointer, so a diagnostic there stands on Decimal
  // places, whose `diagnosed` is that pointer (0093).
  const choice = {
    ...choiceField(`${at}/printedAs`, { id: 'field.printedAs', name }, 'select', options, held === undefined ? '' : (match?.value ?? 'held'), at),
    ...(held?.kind === 'number' || held?.kind === 'currency' ? {} : { diagnosed }),
  }
  if (held?.kind !== 'number' && held?.kind !== 'currency') return [choice]
  const places = { ...numberField(`${at}/scale`, { id: 'field.decimalPlaces' }, held.scale, true), diagnosed }
  const own =
    held.kind === 'number'
      ? [booleanField(`${at}/grouping`, { id: 'field.groupDigits' }, held.grouping, (on) => value(on))]
      : currencyFields(held.currency, context, at)
  return [choice, places, ...own]
}
