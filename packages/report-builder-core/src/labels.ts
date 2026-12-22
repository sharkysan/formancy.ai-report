/**
 * What a person calls each thing in a report: the label an outline row, a
 * canvas box, a drop target and an announcement all use, so the four can
 * never name one component two ways.
 *
 * A text is named by what it prints, a bound run by the name of what it
 * binds, a QR code by its kind and what it encodes, an EPC payment code by
 * its kind and whom it pays, a chart by its kind of chart and its title,
 * a signing place by its mark, its role and its caption; anything else by
 * its kind and what it draws.
 * Where two would read the same, each says its id, because a label is also
 * an accessible name and two rows with one name cannot be told apart by a
 * screen reader or found by a test.
 */
import { walkComponents } from '@formancy/report-spec'
import type { Component, Inline, RegionName, ReportDefinition, SigningMark } from '@formancy/report-spec'
import type { PartKind, ReportLevelPart } from './model.js'
import type { EditorText, MessageId } from './text.js'

/** What each mark of a signing place is called: what names its row and its box, and its field's choices (0094). */
export const MARK_WORDS: { readonly [M in SigningMark]: MessageId } = { signature: 'mark.signature', date: 'mark.date' }

/** Characters a label keeps before it is cut, so a paragraph does not become an outline row. */
const LONGEST = 40

/** The key of a table's column: no component id holds a slash, so it never meets one. */
export function columnKey(table: string, column: string): string {
  return `${table}/${column}`
}

export function regionLabel(region: RegionName, t: EditorText): string {
  return t(`region.${region}`)
}

/** What a person calls each part of the report's own level: the payment part as SIX names it, as its band on the canvas is named, and the e-invoice. A table over every part, so a part added without its name does not compile. */
const PART_LABELS: { readonly [P in ReportLevelPart]: MessageId } = { paymentPart: 'canvas.paymentPart', eInvoice: 'outline.eInvoice' }

export function partLabel(part: ReportLevelPart, t: EditorText): string {
  return t(PART_LABELS[part])
}

export function kindLabel(kind: PartKind, t: EditorText): string {
  return t(`kind.${kind}` as MessageId)
}

function fieldLabel(report: ReportDefinition, dataset: 'header' | 'detail', field: string): string {
  return report.datasets[dataset]?.fields.find((candidate) => candidate.id === field)?.label ?? field
}

/** One run as a person reads it in a label: literal text as written, anything bound as the name of what it binds, in brackets. */
export function runText(run: Inline, report: ReportDefinition, t: EditorText): string {
  switch (run.kind) {
    case 'text':
      return run.text
    case 'field':
      return `[${fieldLabel(report, run.field.dataset, run.field.field)}]`
    case 'parameter':
      return `[${report.parameters.find((parameter) => parameter.id === run.parameter)?.label ?? run.parameter}]`
    case 'expression':
      return t('label.expression')
    case 'aggregate':
      return `[${run.aggregate}]`
    case 'pageNumber':
      return t('label.pageNumber')
    case 'pageCount':
      return t('label.pageCount')
  }
}

/** Spaces collapsed and the ends trimmed, cut at LONGEST characters with an ellipsis. */
function tidy(text: string): string {
  const collapsed = text.replace(/\s+/g, ' ').trim()
  return collapsed.length > LONGEST ? `${collapsed.slice(0, LONGEST).trimEnd()}…` : collapsed
}

/** What a list of runs reads as, tidied: a text's content, a column's value. */
export function printedText(content: readonly Inline[], report: ReportDefinition, t: EditorText): string {
  return tidy(content.map((run) => runText(run, report, t)).join(''))
}

/** A component's label before it is made unique. */
export function componentLabel(component: Component, report: ReportDefinition, t: EditorText): string {
  const kind = kindLabel(component.kind, t)
  switch (component.kind) {
    case 'text':
      return printedText(component.content, report, t) || kind
    case 'image': {
      const { source } = component
      const detail = source.kind === 'asset' ? source.asset : fieldLabel(report, source.field.dataset, source.field.field)
      return t('label.kindDetail', { kind, detail })
    }
    case 'qrCode': {
      const detail = printedText(component.content, report, t)
      return detail === '' ? kind : t('label.kindDetail', { kind, detail })
    }
    // report-spec refuses a beneficiary of nothing but blanks, so there is always a name.
    case 'epcQrCode':
      return t('label.kindDetail', { kind, detail: printedText(component.beneficiary, report, t) })
    // A chart by its kind of chart and its title, else by what it groups by (0093).
    case 'chart': {
      const detail = tidy(component.title ?? '') || fieldLabel(report, 'detail', component.category.field.field)
      return t('label.kindDetail', { kind: t(`chart.${component.chart}`), detail })
    }
    // A signing place by what it is for, whose it is, and the words under it, which say who signs (0071, 0094).
    // report-spec refuses a caption of nothing but white space (0100), and a value reads as its name, so there is always a caption.
    case 'signingPlace':
      return t('label.signingPlace', { mark: t(MARK_WORDS[component.mark]), signer: component.signer, caption: printedText(component.caption, report, t) })
    default:
      return kind
  }
}

/** A table column's label before it is made unique: its heading, or its kind when the heading is empty. */
function columnLabel(header: string, t: EditorText): string {
  return tidy(header) || kindLabel('tableColumn', t)
}

/** The labels that occur more than once among `labels`. */
function repeated(labels: readonly string[]): ReadonlySet<string> {
  const seen = new Set<string>()
  const again = new Set<string>()
  for (const label of labels) (seen.has(label) ? again : seen).add(label)
  return again
}

/**
 * Every component's and every table column's label, by key, unique in the
 * report: where two would read the same, each is followed by its id. A
 * column's id is its table's alone, and a duplicated table keeps its
 * columns' (0062), so where a column's label and id still read as
 * another's, it is followed by its key, its table's id and its own.
 */
export function reportLabels(report: ReportDefinition, t: EditorText): ReadonlyMap<string, string> {
  const raw: (readonly [key: string, id: string, label: string])[] = []
  for (const { component } of walkComponents(report)) {
    raw.push([component.id, component.id, componentLabel(component, report, t)])
    if (component.kind === 'table')
      for (const column of component.columns) raw.push([columnKey(component.id, column.id), column.id, columnLabel(column.header, t)])
  }
  const twice = repeated(raw.map(([, , label]) => label))
  const named = raw.map(([key, id, label]) => [key, id, label, twice.has(label) ? t('outline.duplicate', { label, id }) : label] as const)
  const still = repeated(named.map(([, , , unique]) => unique))
  return new Map(named.map(([key, id, label, unique]) => [key, key !== id && still.has(unique) ? t('outline.duplicate', { label, id: key }) : unique]))
}
