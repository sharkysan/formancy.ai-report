/**
 * What a person calls each thing in a report: the label an outline row, a
 * canvas box, a drop target and an announcement all use, so the four can
 * never name one component two ways.
 *
 * A component somebody named is called that (0126). Of the others, a text
 * is named by what it prints, a bound run by the name of what it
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

/** Characters a row's title keeps: what a pointer reads of a row that was cut, a paragraph's start and not a page of it. */
const LONGEST_TITLE = 400

/** The kinds a label does not name: the words a text prints and a column is headed by, and a signing place's mark. */
const UNNAMED: ReadonlySet<PartKind> = new Set<PartKind>(['text', 'tableColumn', 'signingPlace'])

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

/** Spaces collapsed and the ends trimmed, cut at `longest` characters with an ellipsis. */
function tidy(text: string, longest: number): string {
  const collapsed = text.replace(/\s+/g, ' ').trim()
  return collapsed.length > longest ? `${collapsed.slice(0, longest).trimEnd()}…` : collapsed
}

/** What a list of runs reads as, tidied: a text's content, a column's value. */
export function printedText(content: readonly Inline[], report: ReportDefinition, t: EditorText, longest = LONGEST): string {
  return tidy(content.map((run) => runText(run, report, t)).join(''), longest)
}

/** What a component is called where nobody named it: by its words, or its kind and what it draws. */
function ownLabel(component: Component, report: ReportDefinition, t: EditorText, longest: number): string {
  const kind = kindLabel(component.kind, t)
  switch (component.kind) {
    case 'text':
      return printedText(component.content, report, t, longest) || kind
    case 'image': {
      const { source } = component
      const detail = source.kind === 'asset' ? source.asset : fieldLabel(report, source.field.dataset, source.field.field)
      return t('label.kindDetail', { kind, detail })
    }
    case 'qrCode': {
      const detail = printedText(component.content, report, t, longest)
      return detail === '' ? kind : t('label.kindDetail', { kind, detail })
    }
    // report-spec refuses a beneficiary of nothing but blanks, so there is always a name.
    case 'epcQrCode':
      return t('label.kindDetail', { kind, detail: printedText(component.beneficiary, report, t, longest) })
    // A chart by its kind of chart and its title, else by what it groups by (0093).
    case 'chart': {
      const detail = tidy(component.title ?? '', longest) || fieldLabel(report, 'detail', component.category.field.field)
      return t('label.kindDetail', { kind: t(`chart.${component.chart}`), detail })
    }
    // A signing place by what it is for, whose it is, and the words under it, which say who signs (0071, 0094).
    // report-spec refuses a caption of nothing but white space (0100), and a value reads as its name, so there is always a caption.
    case 'signingPlace':
      return t('label.signingPlace', {
        mark: t(MARK_WORDS[component.mark]),
        signer: component.signer,
        caption: printedText(component.caption, report, t, longest),
      })
    default:
      return kind
  }
}

/** A component's label before it is made unique: the name it was given, else by what it holds, cut at `longest` characters. */
function componentLabel(component: Component, report: ReportDefinition, t: EditorText, longest: number): string {
  return component.name === undefined ? ownLabel(component, report, t, longest) : tidy(component.name, longest)
}

/** A table column's label before it is made unique: its heading, or its kind when the heading is empty. */
function columnLabel(header: string, t: EditorText, longest: number): string {
  return tidy(header, longest) || kindLabel('tableColumn', t)
}

/**
 * The kind of a thing whose label does not say it, in the editor's words:
 * null where the label names it, "Image: logo", or is it, a text with no
 * words. By the kind and whether somebody `named` it, never by looking for
 * the word in the label, which a text may print.
 */
export function unnamedKind(kind: PartKind, label: string, named: boolean, t: EditorText): string | null {
  const word = kindLabel(kind, t)
  return (named || UNNAMED.has(kind)) && label !== word ? word : null
}

/** The labels that occur more than once among `labels`. */
function repeated(labels: readonly string[]): ReadonlySet<string> {
  const seen = new Set<string>()
  const again = new Set<string>()
  for (const label of labels) (seen.has(label) ? again : seen).add(label)
  return again
}

/** A component or a column, what names it before that is made unique, and what it would be called had nobody named it, where somebody did. */
interface Named {
  readonly key: string
  readonly id: string
  readonly kind: PartKind
  readonly label: string
  readonly own?: string
}

/** Every component and every table's column, in the walk's order, its words cut at `longest` characters. */
function named(report: ReportDefinition, t: EditorText, longest: number): readonly Named[] {
  return walkComponents(report).flatMap(({ component }) => [
    {
      key: component.id,
      id: component.id,
      kind: component.kind,
      label: componentLabel(component, report, t, longest),
      ...(component.name === undefined ? {} : { own: ownLabel(component, report, t, longest) }),
    },
    ...(component.kind === 'table'
      ? component.columns.map((column) => ({
          key: columnKey(component.id, column.id),
          id: column.id,
          kind: 'tableColumn' as const,
          label: columnLabel(column.header, t, longest),
        }))
      : []),
  ])
}

/**
 * Each label by its key, unique: where two would read the same, each is
 * followed by its id. A column's id is its table's alone, and a duplicated
 * table keeps its columns' (0062), so where a column's label and id still
 * read as another's, it is followed by its key, its table's id and its own.
 */
function unique(all: readonly Named[], t: EditorText): ReadonlyMap<string, string> {
  const twice = repeated(all.map(({ label }) => label))
  const once = all.map((each) => ({ ...each, said: twice.has(each.label) ? t('outline.duplicate', { label: each.label, id: each.id }) : each.label }))
  const still = repeated(once.map(({ said }) => said))
  return new Map(once.map(({ key, id, label, said }) => [key, key !== id && still.has(said) ? t('outline.duplicate', { label, id: key }) : said]))
}

/** Every component's and every table column's label, by key, unique in the report. */
export function reportLabels(report: ReportDefinition, t: EditorText): ReadonlyMap<string, string> {
  return unique(named(report, t, LONGEST), t)
}

/**
 * What a pointer resting on each row reads, by key: the label with its
 * words whole, after the kind where the label does not name it (0110), and
 * after a name somebody gave it, what it prints (0126).
 */
export function reportTitles(report: ReportDefinition, t: EditorText): ReadonlyMap<string, string> {
  const whole = named(report, t, LONGEST_TITLE).map((each) => {
    const kind = unnamedKind(each.kind, each.label, each.own !== undefined, t)
    const detail = each.own === undefined ? each.label : t('label.named', { name: each.label, label: each.own })
    return { ...each, label: kind === null ? detail : t('label.kindDetail', { kind, detail }) }
  })
  return unique(whole, t)
}
