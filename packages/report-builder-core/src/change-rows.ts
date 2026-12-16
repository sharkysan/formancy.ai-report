/**
 * Each row of a model's change as the state shows it (0095): the
 * catalogue's sentence for its command, naming its subject by its outline
 * label or a place as the place chooser names it; each property the step
 * changes on its subject, before and after, by its field's label and as
 * the field shows it where the builder has a field that shows another
 * value, by its key where not, so that no line reads the same on both
 * sides; page 1's own header by the components it holds; its new
 * warnings; and what its focus selects. Words alone: what a run holds,
 * and what may be pressed, are change-review.ts's.
 */
import type { ChangeRow, OfferedCommand } from '@formancy/report-ai'
import type { StepDescriptor } from '@formancy/report-core'
import type { Component, ReportDefinition } from '@formancy/report-spec'
import type { FieldSpec } from './field-specs.js'
import { columnKey, kindLabel, reportLabels } from './labels.js'
import type { ChangeLine, ChangeReviewRow } from './model-change.js'
import { siblingsAt } from './places.js'
import { fieldLabel, fieldsOf, propertyTarget } from './properties.js'
import type { PropertyTarget } from './properties.js'
import { FIRST_PAGE_HEADER } from './report-fields.js'
import type { Derived } from './state.js'
import { placeLabel } from './targets.js'
import type { MessageId } from './text.js'
import type { TranslationWords } from './translation-words.js'

/** A command's arguments after the report, as report-core types them. */
type Args<C extends OfferedCommand> = Extract<StepDescriptor, { readonly command: C }>['args']

/** What a step is about: the report itself, at the member it changes; one of its styles or totals; a component; or a table's column. */
type Subject =
  | { readonly kind: 'report'; readonly at: string }
  | { readonly kind: 'declaration'; readonly list: 'styles' | 'aggregates'; readonly id: string }
  | { readonly kind: 'component'; readonly id: string }
  | { readonly kind: 'column'; readonly table: string; readonly column: string }

/** What a row is read with: the editor's words, and the name of a component or column by its key, from the report the row found or left. */
interface Reading {
  readonly words: TranslationWords
  readonly row: ChangeRow
  readonly name: (key: string) => string
}

/**
 * A command's summary: its sentence, or the one for what the row found;
 * its subject; what the sentence says besides the subject's name; and,
 * for a command whose subject the properties pane does not show whole,
 * what it changes, said its own way.
 */
interface Summary<C extends OfferedCommand> {
  readonly said: MessageId | ((reading: Reading) => MessageId)
  readonly subject: (args: Args<C>) => Subject
  readonly values?: (args: Args<C>, reading: Reading) => Readonly<Record<string, string | number>>
  readonly changes?: (reading: Reading) => ChangeLine[]
}

const ofReport = (at: string) => (): Subject => ({ kind: 'report', at })
const component = ([id]: readonly [string, ...unknown[]]): Subject => ({ kind: 'component', id })
const column = ([table, id]: readonly [string, string, ...unknown[]]): Subject => ({ kind: 'column', table, column: id })
const declared =
  (list: 'styles' | 'aggregates') =>
  ([id]: readonly [string, ...unknown[]]): Subject => ({ kind: 'declaration', list, id })
const quotedId = ([id]: readonly [string, ...unknown[]], { words }: Reading) => ({ id: words.t('change.quoted', { text: id }) })

/**
 * Each command a model's change may hold, and how its row says it: a
 * table over report-ai's offered commands, so that one offered and given
 * no sentence here does not compile.
 */
const SUMMARIES: { readonly [C in OfferedCommand]: Summary<C> } = {
  setTitle: { said: 'change.do.setTitle', subject: ofReport('/title') },
  setPage: { said: 'change.do.setPage', subject: ofReport('/page') },
  putStyle: { said: 'change.do.putStyle', subject: declared('styles'), values: quotedId },
  removeStyle: { said: 'change.do.removeStyle', subject: declared('styles'), values: quotedId },
  putAggregate: { said: 'change.do.putAggregate', subject: declared('aggregates'), values: quotedId },
  removeAggregate: { said: 'change.do.removeAggregate', subject: declared('aggregates'), values: quotedId },
  insertComponent: {
    said: 'change.do.insertComponent',
    subject: ([, put]) => ({ kind: 'component', id: put.id }),
    values: ([location, put], { words, row, name }) => ({
      kind: kindLabel(put.kind, words.t),
      place: placeLabel(location, siblingsAt(row.before, location), name, words.t),
    }),
  },
  removeComponent: { said: 'change.do.removeComponent', subject: component },
  moveComponent: {
    said: 'change.do.moveComponent',
    subject: component,
    values: ([id, location], { words, row, name }) => ({ place: placeLabel(location, siblingsAt(row.before, location, id), name, words.t) }),
  },
  updateComponent: { said: 'change.do.updateComponent', subject: component },
  duplicateComponent: { said: 'change.do.duplicateComponent', subject: component },
  insertColumn: {
    said: 'change.do.insertColumn',
    subject: ([table, , put]) => ({ kind: 'column', table, column: put.id }),
    values: ([table, index], { name }) => ({ name: name(table), n: index + 1 }),
  },
  removeColumn: { said: 'change.do.removeColumn', subject: column },
  moveColumn: { said: 'change.do.moveColumn', subject: column, values: ([table, id, index], { name }) => ({ name: name(columnKey(table, id)), n: index + 1 }) },
  updateColumn: { said: 'change.do.updateColumn', subject: column },
  setGroup: { said: 'change.do.setGroup', subject: component },
  setSort: { said: 'change.do.setSort', subject: component },
  insertFooterRow: { said: 'change.do.insertFooterRow', subject: component },
  removeFooterRow: { said: 'change.do.removeFooterRow', subject: component },
  moveFooterRow: { said: 'change.do.moveFooterRow', subject: component },
  updateFooterRow: { said: 'change.do.updateFooterRow', subject: component },
  putFooterCell: { said: 'change.do.putFooterCell', subject: component },
  removeFooterCell: { said: 'change.do.removeFooterCell', subject: component },
  putFirstPageHeader: {
    // A header page 1 already has is replaced whole, what it held among it.
    said: ({ row }) => (row.before.regions.firstPageHeader === undefined ? 'change.do.putFirstPageHeader' : 'change.do.replaceFirstPageHeader'),
    subject: ofReport(FIRST_PAGE_HEADER),
    changes: (reading) => headerChanges(reading),
  },
  removeFirstPageHeader: { said: 'change.do.removeFirstPageHeader', subject: ofReport(FIRST_PAGE_HEADER), changes: (reading) => headerChanges(reading) },
}

/** The summary of `command`, typed for its arguments. */
const summaryOf = <C extends OfferedCommand>(command: C): Summary<C> => SUMMARIES[command]

/** A step's number in the answer, from its key, `s3` the third. */
export const stepNumber = (key: string): number => Number(key.slice(1))

/** What a JSON Pointer's token writes for `key`. */
const token = (key: string): string => key.replaceAll('~', '~0').replaceAll('/', '~1')

/** `value` as a record of its members, an array's by index, or undefined for anything else. */
const members = (value: unknown): Readonly<Record<string, unknown>> | undefined =>
  typeof value === 'object' && value !== null ? (value as Readonly<Record<string, unknown>>) : undefined

/** Each pointer, from `at`, at which `before` and `after` hold another value, an object's members read one by one. */
function differing(before: unknown, after: unknown, at: string, into: string[]): string[] {
  if (Object.is(before, after)) return into
  const [was, is] = [members(before), members(after)]
  const leaf = (was === undefined && before !== undefined) || (is === undefined && after !== undefined)
  const keys = new Set([...Object.keys(was ?? {}), ...Object.keys(is ?? {})])
  if (leaf || keys.size === 0) into.push(at)
  else for (const key of keys) differing(was?.[key], is?.[key], `${at}/${token(key)}`, into)
  return into
}

/** The value at `pointer` inside `value`. */
function valueAt(value: unknown, pointer: string): unknown {
  let found = value
  for (const part of pointer.split('/').slice(1)) found = members(found)?.[part.replaceAll('~1', '/').replaceAll('~0', '~')]
  return found
}

/** Whether `path` is `at` or inside it. */
const within = (path: string, at: string): boolean => path === at || path.startsWith(`${at}/`)

/** What a field shows of what it holds: an option by its label, a switch by yes or no, nothing by none. */
function shown(spec: FieldSpec | undefined, { t }: TranslationWords): string {
  const value = spec?.read()
  if (value === undefined) return t('change.none')
  if (typeof value === 'boolean') return t(value ? 'change.yes' : 'change.no')
  return spec?.options?.find((option) => option.value === value)?.label ?? (value === '' ? t('change.none') : value)
}

/** A value no field shows, as a person reads it: a text quoted, a switch by yes or no, anything else as JSON writes it. */
function written(value: unknown, { t }: TranslationWords): string {
  if (value === undefined) return t('change.none')
  if (typeof value === 'boolean') return t(value ? 'change.yes' : 'change.no')
  return typeof value === 'string' ? t('change.quoted', { text: value }) : JSON.stringify(value)
}

/** A line of a row: `label`, and what it held before and holds after. */
function lineOf(label: string, before: string, after: string, { t }: TranslationWords): ChangeLine {
  return { label, before, after, text: t('change.line', { label, before, after }) }
}

/** Each pointer at which `before` and `after` differ, from `at`, said by its key, as the report writes it, from the subject: a property no field shows. */
function keyLines(before: unknown, after: unknown, at: string, label: (key: string) => string, words: TranslationWords): ChangeLine[] {
  return differing(valueAt(before, at), valueAt(after, at), at, []).map((path) =>
    lineOf(label(path.slice(1)), written(valueAt(before, path), words), written(valueAt(after, path), words), words),
  )
}

/** `subject` as the report holds it, as the properties pane edits it, and where its own members start: undefined where the report does not hold it. */
function standing(report: ReportDefinition, subject: Subject): { readonly value: unknown; readonly target?: PropertyTarget; readonly at: string } | undefined {
  switch (subject.kind) {
    case 'report':
      return { value: report, target: { kind: 'report', path: '' }, at: subject.at }
    case 'declaration': {
      const value = report[subject.list].find(({ id }) => id === subject.id)
      return value === undefined ? undefined : { value, at: '' }
    }
    case 'component':
    case 'column': {
      const target = propertyTarget(report, subject.kind === 'component' ? { id: subject.id } : { id: subject.table, column: subject.column })
      if (target === undefined || target.kind === 'report' || target.kind === 'part') return undefined
      return { value: target.kind === 'component' ? target.component : target.column, target, at: '' }
    }
  }
}

/**
 * Each property `row` changes on `subject`, which stands before and after
 * it: by each field the properties pane shows it in that shows another
 * value after it, once a field, before and after as the field shows them,
 * its unit in its label; and by its key where no such field shows it --
 * where the pane has none, or where the one it has shows less than it
 * holds, a currency's source "A code" whichever code it is. None for a
 * subject put in or taken away, whose summary says it whole.
 */
function changesOf(row: ChangeRow, subject: Subject, words: TranslationWords): ChangeLine[] {
  const [was, is] = [standing(row.before, subject), standing(row.after, subject)]
  if (was === undefined || is === undefined) return []
  const specs = (report: ReportDefinition, target: PropertyTarget | undefined): readonly FieldSpec[] =>
    target === undefined ? [] : fieldsOf(target, report, words.t, words.locale)
  const [before, after] = [specs(row.before, was.target), specs(row.after, is.target)]
  const of = (list: readonly FieldSpec[], key: string): FieldSpec | undefined => list.find((spec) => spec.key === key)
  // Each field that shows another value after the step than before it, and its line.
  const seen = new Set<string>()
  const showing = [...after, ...before].flatMap((field) => {
    if (seen.has(field.key)) return []
    seen.add(field.key)
    const [from, to] = [shown(of(before, field.key), words), shown(of(after, field.key), words)]
    return from === to ? [] : [{ key: field.key, line: lineOf(fieldLabel(field, words.t), from, to, words) }]
  })
  const lines = new Map<string, ChangeLine>()
  for (const path of differing(valueAt(was.value, was.at), valueAt(is.value, is.at), was.at, [])) {
    const fields = showing.filter(({ key }) => within(path, key) || within(key, path))
    for (const { key, line } of fields) if (!lines.has(key)) lines.set(key, line)
    if (fields.length === 0) for (const line of keyLines(was.value, is.value, path, (key) => key, words)) lines.set(path, line)
  }
  return [...lines.values()]
}

/**
 * What a step that gives page 1 a header of its own, or takes it away,
 * changes, which the field that chooses it does not show whole: the
 * choice, where it shows another; the components the header holds, by
 * their outline labels, where it holds others or in another order, and
 * by their kinds and ids where those labels read the same; and each member that
 * changed of a component it holds before and after, by its key under the
 * component's name.
 */
function headerChanges({ words, row, name }: Reading): ChangeLine[] {
  const { t } = words
  const choice = (report: ReportDefinition): FieldSpec | undefined =>
    fieldsOf({ kind: 'report', path: '' }, report, t, words.locale).find(({ key }) => key === FIRST_PAGE_HEADER)
  const [chosen, choosing] = [choice(row.before), choice(row.after)]
  const [from, to] = [shown(chosen, words), shown(choosing, words)]
  const field = choosing ?? chosen
  const lines = from === to || field === undefined ? [] : [lineOf(fieldLabel(field, t), from, to, words)]
  const before: readonly Component[] = row.before.regions.firstPageHeader ?? []
  const after: readonly Component[] = row.after.regions.firstPageHeader ?? []
  const ids = (list: readonly Component[]): string => JSON.stringify(list.map(({ id }) => id))
  if (ids(before) !== ids(after)) {
    const listed = (named: (component: Component) => string) => (list: readonly Component[]) =>
      list.length === 0 ? t('change.none') : words.list.format(list.map(named))
    const [plain, unique] = [listed(({ id }) => name(id)), listed(({ kind, id }) => t('change.unlabelled', { kind: kindLabel(kind, t), id }))]
    // Two lists of other components whose labels read the same are told apart by their kinds and ids.
    const side = plain(before) === plain(after) ? unique : plain
    lines.push(lineOf(t('region.firstPageHeader'), side(before), side(after), words))
  }
  for (const component of after) {
    const held = before.find(({ id }) => id === component.id)
    if (held !== undefined) lines.push(...keyLines(held, component, '', (key) => t('change.member', { name: name(component.id), key }), words))
  }
  return lines
}

/** What the focus moving into a row selects: its subject as the report as it stands holds it, the report for a change of its own, and nothing for a subject it does not hold. */
function selectOf(live: ReportDefinition, subject: Subject): ChangeReviewRow['select'] {
  switch (subject.kind) {
    case 'report':
      return { type: 'select', id: null }
    case 'declaration':
      return null
    case 'component':
      return propertyTarget(live, { id: subject.id }) === undefined ? null : { type: 'select', id: subject.id }
    case 'column':
      return propertyTarget(live, { id: subject.table, column: subject.column }) === undefined
        ? null
        : { type: 'select', id: subject.table, column: subject.column }
  }
}

/**
 * The rows of `held` -- a proposal's -- as the state shows them, the
 * accepted ones those `accepted` names and each toggle refused with its
 * reason in `refused`. A component is named by its label in the outline
 * as it stands, in the language edited, and one the outline does not
 * hold by its label in the report the row found or left.
 */
export function changeRowsOf(
  rows: readonly ChangeRow[],
  accepted: ReadonlySet<string>,
  refused: ReadonlyMap<string, string>,
  derived: Derived,
  words: TranslationWords,
): ChangeReviewRow[] {
  const { t } = words
  const read = new WeakMap<ReportDefinition, ReadonlyMap<string, string>>()
  const labelsOf = (report: ReportDefinition): ReadonlyMap<string, string> => {
    const known = read.get(report) ?? reportLabels(report, t)
    read.set(report, known)
    return known
  }
  return rows.map((row): ChangeReviewRow => {
    const name = (key: string): string => derived.labels.get(key) ?? labelsOf(row.after).get(key) ?? labelsOf(row.before).get(key) ?? key
    // A row is a step that stood, so its command is one offered and its arguments are that command's.
    const command = row.step.command as OfferedCommand
    const summary = summaryOf(command)
    const args = row.step.args as Args<typeof command>
    const subject = summary.subject(args)
    const named = subject.kind === 'component' ? name(subject.id) : subject.kind === 'column' ? name(columnKey(subject.table, subject.column)) : ''
    const reading = { words, row, name }
    const said = t(typeof summary.said === 'function' ? summary.said(reading) : summary.said, { name: named, ...summary.values?.(args, reading) })
    const step = t('change.step', { n: stepNumber(row.key) })
    return {
      key: row.key,
      step,
      summary: said,
      changes: summary.changes?.(reading) ?? changesOf(row, subject, words),
      warnings: row.warnings.map(({ message }) => message),
      select: selectOf(derived.report, subject),
      accepted: accepted.has(row.key),
      toggle: t('change.acceptOne', { step, summary: said }),
      refused: refused.get(row.key) ?? null,
    }
  })
}
