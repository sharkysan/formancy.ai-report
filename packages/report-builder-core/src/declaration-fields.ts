/**
 * A report's totals and parameters, as groups after its styles (0158): the
 * list, each with where it is used and a jump, its fields while it is open,
 * and the replacement asked before a used one is taken away. The name stays
 * the id expressions read.
 */
import { paymentPays, putAggregate, putParameter } from '@formancy/report-core'
import { AGGREGATE_FUNCTIONS, MAX_AGGREGATES, MAX_PARAMETERS, PARAMETER_TYPES, ROUNDING_MODES } from '@formancy/report-spec'
import type { AggregateDef, AggregateFunction, ParameterDef, ParameterType, ReportDefinition, RoundingMode } from '@formancy/report-spec'
import { booleanField, choiceField, expressionField, numberField, textField } from './field-specs.js'
import type { FieldSpec } from './field-specs.js'
import { declarationJumps, declarationUses } from './declaration-uses.js'
import type { Selection } from './model.js'
import type { GroupButton, GroupSpec, PanelSpec } from './property-fields.js'
import { START } from './page-whites.js'
import type { EditorText } from './text.js'

/** What the properties show of the totals and the parameters besides the report. */
export interface DeclarationView {
  readonly openedTotal: string | null
  readonly removingTotal: { readonly id: string; readonly replacement: string } | null
  readonly openedParameter: string | null
  readonly removingParameter: { readonly id: string; readonly replacement: string } | null
}

/** The view while nothing is open. */
export const NO_DECLARATION: DeclarationView = { openedTotal: null, removingTotal: null, openedParameter: null, removingParameter: null }

const FUNCTION_WORDS = {
  sum: 'option.fnSum',
  count: 'option.fnCount',
  avg: 'option.fnAvg',
  min: 'option.fnMin',
  max: 'option.fnMax',
} as const

const MODE_WORDS = { 'half-away-from-zero': 'option.roundHalfAway', 'half-even': 'option.roundHalfEven' } as const

const TYPE_WORDS: {
  readonly [T in ParameterType]: 'option.paramString' | 'option.paramInteger' | 'option.paramDecimal' | 'option.paramBoolean' | 'option.paramDate'
} = {
  string: 'option.paramString',
  integer: 'option.paramInteger',
  decimal: 'option.paramDecimal',
  boolean: 'option.paramBoolean',
  date: 'option.paramDate',
}

/** A jump to `selection`. */
function jump(selection: Selection, name: string): GroupButton {
  return {
    words: 'action.styleUse',
    name,
    action:
      'part' in selection
        ? { type: 'select', part: selection.part }
        : 'column' in selection
          ? { type: 'select', id: selection.id, column: selection.column }
          : { type: 'select', id: 'id' in selection ? selection.id : null },
    available: true,
  }
}

/** The total `id` put with `change` applied to what it holds besides its id. */
function putTotal(id: string, change: (held: Omit<AggregateDef, 'id'>) => Omit<AggregateDef, 'id'>) {
  return {
    command: (report: ReportDefinition) => {
      const held = report.aggregates.find((item) => item.id === id)
      if (held === undefined) return { ok: false as const, code: 'not-found' as const, message: `no aggregate is "${id}"`, path: '/aggregates' }
      const { id: _, ...body } = held
      return putAggregate(report, id, change(body))
    },
    step: { do: 'said' as const, id: 'history.changeTotal' as const },
  }
}

/** The parameter `id` put with `change`. */
function putParam(id: string, change: (held: Omit<ParameterDef, 'id'>) => Omit<ParameterDef, 'id'>) {
  return {
    command: (report: ReportDefinition) => {
      const held = report.parameters.find((item) => item.id === id)
      if (held === undefined) return { ok: false as const, code: 'not-found' as const, message: `no parameter is "${id}"`, path: '/parameters' }
      const { id: _, ...body } = held
      return putParameter(report, id, change(body))
    },
    step: { do: 'said' as const, id: 'history.changeParameter' as const },
  }
}

/** Detail fields a total may read. */
function detailFields(report: ReportDefinition) {
  return (report.datasets.detail?.fields ?? []).filter((field) => field.type !== 'image')
}

/** The fields of a total while it is open. */
function totalFields(report: ReportDefinition, total: AggregateDef, t: EditorText): FieldSpec[] {
  const at = `/aggregates/${total.id}`
  const functions = AGGREGATE_FUNCTIONS.map((fn) => ({ value: fn, label: t(FUNCTION_WORDS[fn]), stored: fn }))
  const fields = detailFields(report).map((field) => ({ value: field.id, label: field.label, stored: field.id }))
  const ofKind = total.of?.kind === 'expression' ? 'expression' : 'field'
  const modes = ROUNDING_MODES.map((mode) => ({ value: mode, label: t(MODE_WORDS[mode]), stored: mode }))
  const amount = fields.find((field) => field.value === 'amount') ?? fields[0]
  return [
    {
      ...choiceField(`${at}/fn`, { id: 'field.totalFunction' }, 'select', functions, total.fn),
      change: (written) => {
        const fn = written as AggregateFunction
        const brings = fn === 'avg' && total.rounding === undefined
        return putTotal(total.id, (held) => {
          if (fn === 'count') {
            const { of: _, ...rest } = held
            return { ...rest, fn, ...(brings ? { rounding: { scale: 2, mode: 'half-away-from-zero' as const } } : {}) }
          }
          return {
            ...held,
            fn,
            ...(held.of === undefined && amount !== undefined
              ? { of: { kind: 'field' as const, field: { dataset: 'detail' as const, field: amount.value } } }
              : {}),
            ...(brings ? { rounding: { scale: 2, mode: 'half-away-from-zero' as const } } : {}),
          }
        })
      },
    },
    ...(total.fn === 'count'
      ? []
      : [
          {
            ...choiceField(
              `${at}/ofKind`,
              { id: 'field.totalOf' },
              'select',
              [
                { value: 'field', label: t('option.totalField'), stored: 'field' },
                { value: 'expression', label: t('option.totalExpression'), stored: 'expression' },
              ],
              ofKind,
            ),
            change: (written: unknown) =>
              putTotal(total.id, (held) =>
                written === 'expression'
                  ? {
                      ...held,
                      of: {
                        kind: 'expression',
                        expression: { cel: held.of?.kind === 'expression' ? held.of.expression.cel : `row.${amount?.value ?? 'amount'}` },
                      },
                    }
                  : {
                      ...held,
                      of: { kind: 'field', field: { dataset: 'detail', field: held.of?.kind === 'field' ? held.of.field.field : (amount?.value ?? 'amount') } },
                    },
              ),
          },
          ...(total.of?.kind === 'expression'
            ? [
                {
                  ...expressionField(`${at}/of/expression`, { id: 'run.expression' }, total.of.expression.cel, true),
                  change: (written: unknown) => putTotal(total.id, (held) => ({ ...held, of: { kind: 'expression', expression: written as { cel: string } } })),
                },
              ]
            : [
                {
                  ...choiceField(`${at}/of/field`, { id: 'field.totalField' }, 'select', fields, total.of?.kind === 'field' ? total.of.field.field : ''),
                  change: (written: unknown) =>
                    putTotal(total.id, (held) => ({ ...held, of: { kind: 'field', field: { dataset: 'detail', field: String(written) } } })),
                },
              ]),
        ]),
    {
      ...numberField(`${at}/rounding/scale`, { id: 'field.roundingPlaces' }, total.rounding?.scale, false),
      change: (written) =>
        putTotal(total.id, (held) => {
          if (written === null) {
            const { rounding: _, ...rest } = held
            return rest
          }
          return {
            ...held,
            rounding: {
              scale: Number(written),
              mode: held.rounding?.mode ?? 'half-away-from-zero',
              ...(held.rounding?.increment === undefined ? {} : { increment: held.rounding.increment }),
            },
          }
        }),
    },
    {
      ...choiceField(`${at}/rounding/mode`, { id: 'field.roundingRule' }, 'select', modes, total.rounding?.mode ?? 'half-away-from-zero'),
      change: (written) =>
        putTotal(total.id, (held) => ({
          ...held,
          rounding: {
            scale: held.rounding?.scale ?? 2,
            mode: written as RoundingMode,
            ...(held.rounding?.increment === undefined ? {} : { increment: held.rounding.increment }),
          },
        })),
    },
    {
      ...textField(`${at}/rounding/increment`, { id: 'field.roundingIncrement' }, 'text', () => total.rounding?.increment ?? '', 'optional'),
      change: (written) =>
        putTotal(total.id, (held) => {
          const scale = held.rounding?.scale ?? 2
          const mode = held.rounding?.mode ?? 'half-away-from-zero'
          if (written === null) return { ...held, rounding: { scale, mode } }
          return { ...held, rounding: { scale, mode, increment: typeof written === 'string' ? written : '' } }
        }),
    },
  ]
}

/** The replacement asked before a used total or parameter is taken away. */
function replacementField(kind: 'aggregates' | 'parameters', id: string, others: readonly string[], chosen: string, none: boolean, t: EditorText): FieldSpec {
  const options = [
    ...(none ? [{ value: '', label: t('option.none'), stored: '' }] : []),
    ...others.map((other) => ({ value: other, label: other, stored: other })),
  ]
  return {
    ...choiceField(`/${kind}/${id}/replacement`, { id: 'field.styleReplacement' }, 'select', options, chosen),
    change: () => ({ command: START }),
  }
}

/** One total as a group. */
function totalGroup(report: ReportDefinition, total: AggregateDef, view: DeclarationView, t: EditorText, labels: ReadonlyMap<string, string>): GroupSpec {
  const uses = declarationUses(report, 'aggregate', total.id, labels, t)
  const opened = view.openedTotal === total.id
  const removing = view.removingTotal?.id === total.id
  const pays = paymentPays(report, total.id)
  const others = report.aggregates.filter((item) => item.id !== total.id).map((item) => item.id)
  const fields = [
    ...(removing ? [replacementField('aggregates', total.id, others, view.removingTotal?.replacement ?? (pays ? (others[0] ?? '') : ''), !pays, t)] : []),
    ...(opened ? totalFields(report, total, t) : []),
  ]
  const buttons: GroupButton[] = [
    ...declarationJumps(uses).map(({ selection, label }) => jump(selection, label)),
    {
      words: opened ? 'action.closeTotal' : 'action.changeTotal',
      name: total.id,
      action: opened ? { type: 'closeTotal', id: total.id } : { type: 'openTotal', id: total.id },
      available: true,
      pressed: opened,
    },
    { words: 'action.removeTotal', name: total.id, action: { type: 'askRemoveTotal', id: total.id }, available: true },
    ...(removing
      ? [
          { words: 'action.replaceStyle' as const, action: { type: 'replaceTotal' as const }, available: true },
          {
            words: 'action.cancelTotal' as const,
            name: total.id,
            text: 'action.cancelReplace' as const,
            action: { type: 'cancelRemoveTotal' as const },
            available: true,
          },
        ]
      : []),
  ]
  return {
    key: `/aggregates/${total.id}`,
    words: 'totals.item',
    name: total.id,
    count: uses.length,
    fields,
    buttons,
    ...(pays ? { note: t('status.totalPaysChange') } : {}),
  }
}

/** The fields of a parameter while it is open. */
function parameterFields(parameter: ParameterDef, t: EditorText): FieldSpec[] {
  const at = `/parameters/${parameter.id}`
  return [
    {
      ...textField(`${at}/label`, { id: 'field.parameterLabel' }, 'text', () => parameter.label),
      change: (written) => putParam(parameter.id, (held) => ({ ...held, label: String(written) })),
    },
    {
      ...choiceField(
        `${at}/type`,
        { id: 'field.parameterType' },
        'select',
        PARAMETER_TYPES.map((type) => ({ value: type, label: t(TYPE_WORDS[type]), stored: type })),
        parameter.type,
      ),
      change: (written) =>
        putParam(parameter.id, (held) => ({
          ...held,
          type: written as ParameterType,
          ...(held.type === written
            ? {}
            : { default: written === 'boolean' ? false : written === 'integer' ? '0' : written === 'decimal' ? '0' : written === 'date' ? '2026-01-01' : '' }),
        })),
    },
    {
      ...booleanField(`${at}/required`, { id: 'field.parameterRequired' }, parameter.required),
      change: (written) => putParam(parameter.id, (held) => ({ ...held, required: written === true })),
    },
    {
      ...textField(
        `${at}/default`,
        { id: 'field.parameterDefault' },
        'text',
        () => (parameter.default === undefined ? '' : String(parameter.default)),
        'optional',
      ),
      change: (written) =>
        putParam(parameter.id, (held) => {
          if (written === null) {
            const { default: _, ...rest } = held
            return rest
          }
          return { ...held, default: held.type === 'boolean' ? written === 'true' : typeof written === 'string' ? written : '' }
        }),
    },
  ]
}

/** One parameter as a group. */
function parameterGroup(
  report: ReportDefinition,
  parameter: ParameterDef,
  view: DeclarationView,
  t: EditorText,
  labels: ReadonlyMap<string, string>,
): GroupSpec {
  const uses = declarationUses(report, 'parameter', parameter.id, labels, t)
  const opened = view.openedParameter === parameter.id
  const removing = view.removingParameter?.id === parameter.id
  const index = report.parameters.findIndex((item) => item.id === parameter.id)
  const others = report.parameters.filter((item) => item.id !== parameter.id).map((item) => item.id)
  const fields = [
    ...(removing ? [replacementField('parameters', parameter.id, others, view.removingParameter?.replacement ?? '', true, t)] : []),
    ...(opened ? parameterFields(parameter, t) : []),
  ]
  const missing = parameter.required && parameter.default === undefined
  return {
    key: `/parameters/${parameter.id}`,
    words: 'parameters.item',
    name: parameter.label,
    count: uses.length,
    fields,
    buttons: [
      ...declarationJumps(uses).map(({ selection, label }) => jump(selection, label)),
      {
        words: 'action.moveParameterUp',
        name: parameter.label,
        text: 'action.moveUp',
        action: { type: 'moveParameter', id: parameter.id, to: index - 1 },
        available: index > 0,
      },
      {
        words: 'action.moveParameterDown',
        name: parameter.label,
        text: 'action.moveDown',
        action: { type: 'moveParameter', id: parameter.id, to: index + 1 },
        available: index < report.parameters.length - 1,
      },
      {
        words: opened ? 'action.closeParameter' : 'action.changeParameter',
        name: parameter.label,
        action: opened ? { type: 'closeParameter', id: parameter.id } : { type: 'openParameter', id: parameter.id },
        available: true,
        pressed: opened,
      },
      { words: 'action.removeParameter', name: parameter.label, action: { type: 'askRemoveParameter', id: parameter.id }, available: true },
      ...(removing
        ? [
            { words: 'action.replaceStyle' as const, action: { type: 'replaceParameter' as const }, available: true },
            {
              words: 'action.cancelParameter' as const,
              name: parameter.label,
              text: 'action.cancelReplace' as const,
              action: { type: 'cancelRemoveParameter' as const },
              available: true,
            },
          ]
        : []),
    ],
    ...(opened && missing
      ? { note: t('status.parameterNoDefault') }
      : opened && parameter.default !== undefined
        ? { note: t('status.parameterComesWithDefault') }
        : {}),
  }
}

/** The totals and the parameters after the styles. */
export function declarationGroups(
  report: ReportDefinition,
  t: EditorText,
  labels: ReadonlyMap<string, string>,
  view: DeclarationView = NO_DECLARATION,
): PanelSpec[] {
  return [
    {
      key: '/aggregates',
      words: 'totals.heading',
      fields: [],
      buttons: [{ words: 'action.addTotal', action: { type: 'addTotal' }, available: report.aggregates.length < MAX_AGGREGATES }],
    },
    ...report.aggregates.map((total) => totalGroup(report, total, view, t, labels)),
    {
      key: '/parameters',
      words: 'parameters.heading',
      fields: [],
      buttons: [{ words: 'action.addParameter', action: { type: 'addParameter' }, available: report.parameters.length < MAX_PARAMETERS }],
    },
    ...report.parameters.map((parameter) => parameterGroup(report, parameter, view, t, labels)),
  ]
}
