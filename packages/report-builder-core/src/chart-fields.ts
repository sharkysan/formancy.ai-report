/**
 * A chart's own properties as fields, one each, in the order the pane
 * shows them (0093): its kind, its title and its box; its category, how
 * the categories are ordered and printed and what the rows without one are
 * called; its axes' titles, for a bar and a line; its series, a list of
 * groups; how its values print; its words with nothing to draw; its value
 * labels; and its colours, a list it may leave to the standard palette.
 *
 * `CHART_PROPERTIES` is a table over every property `ChartComponent` has,
 * so a property added to the format without its place here does not
 * compile. Every edit is report-core's `updateComponent` of one top-level
 * property, through `propertyChange`; what the validator refuses is
 * refused on the field typed in, with its sentence, and nothing a person
 * wrote is taken away to make a kind or a function fit.
 */
import { CHART_CATEGORY_TYPES, CHART_KINDS, CHART_ORDERS, componentAt } from '@formancy/report-spec'
import type { ChartComponent, ChartOrder, ComponentBase, FieldContract } from '@formancy/report-spec'
import { colourGroups, seriesGroups } from './chart-lists.js'
import { booleanField, choiceField, lengthField } from './field-specs.js'
import { categoryFormatField, displays, valueFormatFields } from './format-fields.js'
import type { FieldContext, PanelSpec } from './property-fields.js'
import { refToken } from './run-fields.js'
import type { MessageId } from './text.js'
import { optionalWordField, wordOrTextField } from './word-fields.js'

/** What each order of the categories is called. */
const ORDER_WORDS: { readonly [O in ChartOrder]: MessageId } = { data: 'option.orderData', asc: 'option.orderAsc', desc: 'option.orderDesc' }

/** The detail fields a chart may group by: report-spec's `CHART_CATEGORY_TYPES`, which the validator reads. */
function categoryFields(context: FieldContext): readonly FieldContract[] {
  return (context.report.datasets.detail?.fields ?? []).filter((field) => CHART_CATEGORY_TYPES.includes(field.type))
}

/**
 * The category's field, by label. A choice writes the whole category: its
 * order and the label of its rows without one kept, and its format kept
 * where it displays the new field's type, else taken away with the field it
 * printed, since the validator refuses a format that cannot display it.
 */
function categoryField(chart: ChartComponent, context: FieldContext): PanelSpec {
  const { category } = chart
  const options = categoryFields(context).map((field) => {
    const { format, ...kept } = category
    const keeps = format !== undefined && displays(format.kind, field.type)
    return {
      value: refToken({ dataset: 'detail', field: field.id }),
      label: field.label,
      stored: { ...kept, field: { dataset: 'detail', field: field.id }, ...(keeps ? { format } : {}) },
    }
  })
  return choiceField('/category/field', { id: 'field.category' }, 'select', options, refToken(category.field), '/category')
}

/** Every property of a chart but those every component has, which `componentFields` gives. */
type Properties = {
  readonly [P in Exclude<keyof ChartComponent, keyof ComponentBase | 'kind'>]-?: (
    chart: ChartComponent,
    context: FieldContext,
    path: string | undefined,
  ) => readonly (PanelSpec | undefined)[]
}

/**
 * Each property's fields, in the order the pane shows them. What is not a
 * field: the dataset, whose one value is the detail rows; the id and the
 * kind, which `updateComponent` never changes; and what every component
 * has, its style and its condition, which `componentFields` adds.
 */
const CHART_PROPERTIES: Properties = {
  chart: (chart, { t }) => [
    choiceField(
      '/chart',
      { id: 'field.chartKind' },
      'select',
      CHART_KINDS.map((kind) => ({ value: kind, label: t(`chart.${kind}`), stored: kind })),
      chart.chart,
    ),
  ],
  title: (chart, context) => [optionalWordField('/title', { id: 'field.title' }, chart.title, context)],
  dataset: () => [],
  width: (chart) => [lengthField('/width', { id: 'field.width' }, chart.width, 'required')],
  height: (chart) => [lengthField('/height', { id: 'field.height' }, chart.height, 'required')],
  category: (chart, context) => {
    const field = categoryFields(context).find((candidate) => candidate.id === chart.category.field.field)
    return [
      categoryField(chart, context),
      choiceField(
        '/category/order',
        { id: 'field.categoryOrder' },
        'select',
        CHART_ORDERS.map((order) => ({ value: order, label: context.t(ORDER_WORDS[order]), stored: order })),
        chart.category.order,
      ),
      categoryFormatField(chart, field, context),
      optionalWordField('/category/nullLabel', { id: 'field.nullLabel' }, chart.category.nullLabel, context),
    ]
  },
  // A pie has no axis, and the validator refuses a title for one.
  categoryTitle: (chart, context) =>
    chart.chart === 'pie' ? [] : [optionalWordField('/categoryTitle', { id: 'field.categoryTitle' }, chart.categoryTitle, context)],
  valueTitle: (chart, context) => (chart.chart === 'pie' ? [] : [optionalWordField('/valueTitle', { id: 'field.valueTitle' }, chart.valueTitle, context)]),
  series: (chart, context, path) => seriesGroups(chart, context, path),
  valueFormat: (chart, context, path) => valueFormatFields(chart, context, path),
  emptyText: (chart, context) => [wordOrTextField('/emptyText', { id: 'field.chartEmpty' }, chart.emptyText, context)],
  valueLabels: (chart) => [booleanField('/valueLabels', { id: 'field.valueLabels' }, chart.valueLabels)],
  palette: (chart) => colourGroups(chart),
}

/** A chart's own fields and groups, in the order the pane shows them. */
export function chartFields(chart: ChartComponent, context: FieldContext): PanelSpec[] {
  // Where its diagnostics stand: report-core points them into the chart.
  const path = componentAt(context.report, chart.id)?.path
  return (Object.keys(CHART_PROPERTIES) as (keyof Properties)[])
    .flatMap((property) => CHART_PROPERTIES[property](chart, context, path))
    .filter((spec): spec is PanelSpec => spec !== undefined)
}
