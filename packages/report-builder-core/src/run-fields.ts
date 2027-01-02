/**
 * The fields of a run of text -- a text's content, a column's value, a
 * payment code's texts, a signing place's caption -- one per run: literal
 * text typed, a field or a parameter chosen, an expression's source, a
 * total chosen. Page counters have nothing to edit.
 *
 * Where the runs stand at a word -- a text's content, a column's value, a
 * bill's message, a place's caption -- and the language edited is not the
 * report's own, a word's run is its translation's field instead
 * (`word-fields.ts`, 0063): literal text that holds a letter, and an
 * expression that prints words, as report-core's `wordExpressions` says.
 * A code's runs -- a QR code's content, a payment code's account -- hold
 * no words.
 *
 * A paragraph's runs are each a group of their own, holding the run's
 * field and its Subscript and Superscript (0061), in the report's own
 * language and in every other: a baseline is the run's, which a
 * translation's text prints at.
 */
import { compileReport } from '@formancy/report-core'
import { BASELINE_SHIFTS, FORMAT_DISPLAYS, isWord } from '@formancy/report-spec'
import type { BaselineShift, FieldRef, FieldType, Format, Inline, ParameterType, ReportDefinition } from '@formancy/report-spec'
import type { PropertyOption } from './model-properties.js'
import { choiceField, expressionField, fieldWords, refused, textField, UNCHANGED, value } from './field-specs.js'
import { fieldLabel } from './data-fields.js'
import { runText } from './labels.js'
import { printedField, printedParameter } from './palette.js'
import { printedAsFields } from './value-format-fields.js'
import { runsOf, sentenceOf } from './sentence.js'
import type { Sentence } from './sentence.js'
import type { FieldSpec, FieldWords } from './field-specs.js'
import type { FieldContext, GroupButton, GroupSpec, TextName } from './property-fields.js'
import type { EditorText, MessageId } from './text.js'
import { translating, wordExpressionField, wordField } from './word-fields.js'

/** Whether runs stand where words do, or in a code a scanner reads. */
type Standing = 'words' | 'code'

export const refToken = (ref: FieldRef): string => `field:${ref.dataset}:${ref.field}`

/** Whether `format` shows a value of `type`, by report-spec's own table. */
function displays(format: Format, type: FieldType | ParameterType): boolean {
  const shows: readonly string[] | 'any' = FORMAT_DISPLAYS[format.kind]
  return shows === 'any' || shows.includes(type)
}

/** The fields, parameters and totals a run can be bound to where it stands: detail fields only in a row. */
type Binding = PropertyOption & { readonly stored: Inline; readonly type: FieldType | ParameterType }

function bindings(context: FieldContext): Binding[] {
  const { report, t } = context
  const fields = (dataset: 'header' | 'detail') =>
    (report.datasets[dataset]?.fields ?? [])
      .filter((field) => field.type !== 'image')
      .map((field): Binding => ({
        value: refToken({ dataset, field: field.id }),
        // Two of one name are told apart by their ids, as the data's pane tells them (0106).
        label: fieldLabel(report, { dataset, field: field.id }),
        stored: printedField(dataset, field),
        type: field.type,
      }))
  const parameters = report.parameters.map((parameter): Binding => ({
    value: `parameter:${parameter.id}`,
    label: t('option.parameter', { label: parameter.label }),
    stored: printedParameter(parameter),
    type: parameter.type,
  }))
  const totals = report.aggregates.map((aggregate): Binding => ({
    value: `aggregate:${aggregate.id}`,
    label: t('option.total', { name: aggregate.id }),
    stored: { kind: 'aggregate', aggregate: aggregate.id, over: 'report' },
    type: aggregate.fn === 'count' ? 'integer' : 'decimal',
  }))
  return [...(context.row ? fields('detail') : []), ...fields('header'), ...parameters, ...totals]
}

/**
 * The field for one run of text: literal text, a binding, an expression or
 * a total. Page counters have nothing to edit. Literal text is a textarea
 * where a line break may stand in it, and one line where it may not.
 */
export function runField(
  run: Inline,
  key: string,
  words: FieldWords,
  context: FieldContext,
  lines: 'text' | 'multiline' = 'multiline',
  standing: Standing = 'code',
): FieldSpec | undefined {
  const translated = standing === 'words' && translating(context) ? context.edited : undefined
  switch (run.kind) {
    case 'text':
      if (translated !== undefined && isWord(run.text)) return wordField(`${key}/text`, words, lines, run.text, translated)
      return textField(`${key}/text`, words, lines, () => run.text)
    case 'field':
    case 'parameter': {
      // Rebound, a run keeps where it stands against its line (0061), and how it is displayed where the format shows a value of that type.
      const { format, baseline } = run
      const options = bindings(context).map(({ type, stored, ...option }) => ({
        ...option,
        stored: { ...stored, ...(format !== undefined && displays(format, type) ? { format } : {}), ...(baseline === undefined ? {} : { baseline }) },
      }))
      return choiceField(key, words, 'binding', options, run.kind === 'field' ? refToken(run.field) : `parameter:${run.parameter}`)
    }
    case 'expression':
      if (translated?.expressions.has(run.expression.cel) === true) return wordExpressionField(`${key}/expression`, words, run.expression.cel, translated)
      return expressionField(`${key}/expression`, words, run.expression.cel, true)
    case 'aggregate': {
      const options = context.report.aggregates.map((aggregate) => ({ value: aggregate.id, label: aggregate.id, stored: aggregate.id }))
      return choiceField(`${key}/aggregate`, words, 'select', options, run.aggregate)
    }
    case 'pageNumber':
    case 'pageCount':
      return undefined
  }
}

/**
 * The runs of a text at `key`, the field of each at its place, none for a
 * page counter. A lone run is named by what it is, or by `name`, the
 * text's own where it has one; one of several, or one that stands beside
 * the field of its sentence, by its place and kind, after the text's name.
 */
function runsFields(
  runs: readonly Inline[],
  key: string,
  context: FieldContext,
  name?: TextName,
  lines?: 'text' | 'multiline',
  standing: Standing = 'code',
  single = runs.length === 1,
): (FieldSpec | undefined)[] {
  const id = typeof name === 'object' ? name.id : name
  const item = typeof name === 'object' ? { item: name.item } : {}
  return runs.map((run, index) => {
    const part = { n: index + 1, run: run.kind }
    const words: FieldWords = single
      ? { id: id ?? (run.kind === 'text' ? 'field.text' : `run.${run.kind}`), ...item }
      : id === undefined
        ? { id: 'field.part', ...part }
        : { id: 'field.textPart', of: id, ...part, ...item }
    return runField(run, `${key}/${index}`, words, context, lines, standing)
  })
}

/** The sentence `content` is where words are written in the report's own language: its values, and every field and parameter that may be put in. */
export const sentenceIn = (content: readonly Inline[], context: FieldContext): Sentence =>
  sentenceOf(
    content,
    bindings(context).map(({ stored }) => stored),
  )

/** What a value in a sentence is called: a field as the data's pane calls it, any other as the outline names it, without the brackets that tell it from words there. */
export const valueLabel = (run: Inline, report: ReportDefinition, t: EditorText): string =>
  run.kind === 'field' ? fieldLabel(report, run.field) : runText(run, report, t).replace(/^\[(.*)\]$/u, '$1')

/** The words of `content` and the values among them as one field, named by `words` (0118). What a value reads is a field of its own. */
function sentenceField(content: readonly Inline[], key: string, words: FieldWords, context: FieldContext): FieldSpec {
  const { report, t } = context
  const sentence = sentenceIn(content, context)
  const offered = bindings(context)
  const own = [...sentence.values].slice(0, sentence.values.size - offered.length)
  return {
    key,
    words,
    kind: 'sentence',
    required: true,
    sentence: {
      held: sentence,
      values: own.map(([letter, run]) => ({ letter, label: valueLabel(run, report, t) })),
      insert:
        offered.length === 0
          ? null
          : {
              label: t('field.insertValue', { name: fieldWords(words, t) }),
              text: t('action.insertValue'),
              offered: offered.map(({ label }, index) => ({ letter: sentence.offered[index] as string, label })),
            },
    },
    read: () => sentence.text,
    write: (input) => {
      if (typeof input !== 'string') return refused('input.option')
      const next = runsOf(input, sentence)
      return next === content ? UNCHANGED : value(next)
    },
  }
}

/**
 * The fields of runs that stand where words do: in the report's own
 * language their sentence, then a field for what each value of it reads,
 * as `runsFields` names it; in another language a field a run, since a
 * translation is of each run's words and moves no value (0063, 0118).
 */
function wordsFields(content: readonly Inline[], key: string, context: FieldContext, name?: MessageId): (FieldSpec | undefined)[] {
  if (translating(context)) return runsFields(content, key, context, name, 'multiline', 'words')
  const fields = runsFields(content, key, context, name, 'multiline', 'words', false)
  return [sentenceField(content, key, { id: name ?? 'field.text' }, context), ...fields.filter((_, index) => content[index]?.kind !== 'text')]
}

/** The fields of the runs that have one. */
const editable = (fields: readonly (FieldSpec | undefined)[]): FieldSpec[] => fields.filter((field): field is FieldSpec => field !== undefined)

/** A content's runs: a lone run named by what it is, one of several by its place and kind; a QR code's stand in a code. */
export function contentFields(content: readonly Inline[], context: FieldContext): FieldSpec[] {
  return editable(runsFields(content, '/content', context))
}

/**
 * A signing place's caption (0094): its runs where words stand, a field
 * each, named by the caption as a payment code's text's are -- "Caption",
 * or "Caption, part 2: Field" -- a literal run its words, a field or a
 * parameter a choice of what is read where no detail row is current, which
 * is what the validator takes in a caption. No Subscript or Superscript: a
 * caption prints on the line under its rule (0061). No run is added or
 * removed, as no text's is.
 */
export function captionFields(caption: readonly Inline[], context: FieldContext): FieldSpec[] {
  return editable(wordsFields(caption, '/caption', context, 'field.caption'))
}

/** The text that prints where a value of a text is missing (0113): its runs, named by it, where words stand. */
export function otherTextFields(content: readonly Inline[], context: FieldContext): FieldSpec[] {
  return editable(wordsFields(content, '/whenMissing/content', context, 'field.otherText'))
}

/** What each of a run's two buttons is named by, and shows. */
const SHIFT_WORDS = {
  subscript: { name: 'action.subscriptOf', text: 'action.subscript' },
  superscript: { name: 'action.superscriptOf', text: 'action.superscript' },
} as const

/** The two buttons that set `field`'s characters off the line, `key` what they are pressed for, each pressed while `stands` says all of it is set so. */
const shiftButtons = (field: FieldSpec, key: string, stands: BaselineShift | undefined, back: boolean): GroupButton[] =>
  BASELINE_SHIFTS.map((shift) => ({
    words: SHIFT_WORDS[shift].name,
    of: field.words,
    text: SHIFT_WORDS[shift].text,
    action: { type: 'setBaseline', key, baseline: back && stands === shift ? null : shift },
    available: true,
    pressed: stands === shift,
  }))

/** Which baseline every run of `content` that takes one is on, or undefined where they differ or stand on the line. */
function wholeShift(content: readonly Inline[]): BaselineShift | undefined {
  const [first, ...rest] = new Set(content.flatMap((run) => (run.kind === 'pageNumber' || run.kind === 'pageCount' ? [] : [run.baseline])))
  return rest.length === 0 ? first : undefined
}

/**
 * A paragraph's words and values, each group holding a field and its two
 * buttons, Subscript and Superscript (0061): its sentence, whose buttons
 * act on what is selected in it, or on all of it, and take back what
 * stands so already; then a group for each value, whose own set it whole,
 * and are pressed while it is. In another language a group a run, as its
 * fields are. A page counter, which has nothing to edit and takes no
 * baseline, has none.
 */
export function paragraphRuns(content: readonly Inline[], context: FieldContext): GroupSpec[] {
  const own = !translating(context)
  const compiled = compileReport(context.report)
  const runs = runsFields(content, '/content', context, undefined, undefined, 'words').flatMap((field, index): GroupSpec[] => {
    const run = content[index]
    if (field === undefined || run === undefined || run.kind === 'pageNumber' || run.kind === 'pageCount' || (own && run.kind === 'text')) return []
    const key = `/content/${String(index)}`
    return [
      {
        key,
        words: field.words,
        fields: [field, ...printedAsFields(run, key, valueLabel(run, context.report, context.t), context, compiled)],
        buttons: shiftButtons(field, key, run.baseline, true),
      },
    ]
  })
  if (!own) return runs
  const field = sentenceField(content, '/content', { id: 'field.text' }, context)
  return [{ key: '/content', words: field.words, fields: [field], buttons: shiftButtons(field, '/content', wholeShift(content), false) }, ...runs]
}

/**
 * A payment code's text at `key`, named `name`, its runs a field each as a
 * content's are, named by the text. Each is one line, as a line break
 * would end its element of the code; an e-invoice's payment terms, where a
 * line break stands (BT-20), are `multiline`.
 */
export function codeTextFields(runs: readonly Inline[], key: string, name: TextName, context: FieldContext, lines: 'text' | 'multiline' = 'text'): FieldSpec[] {
  return editable(runsFields(runs, key, context, name, lines))
}

/**
 * An optional text of a payment code. Absent, or one literal run, it is one
 * field at its key: what is typed becomes that one run, and emptied, the
 * text is removed, as every optional property is, and the code leaves its
 * element empty, which `placeholder`, where given, says the meaning of.
 * Bound, or of several runs, it is edited run by run.
 */
export function optionalCodeTextFields(
  runs: readonly Inline[] | undefined,
  key: string,
  name: TextName,
  context: FieldContext,
  placeholder?: MessageId,
  lines: 'text' | 'multiline' = 'text',
): FieldSpec[] {
  const [only, ...rest] = runs ?? []
  if (only !== undefined && (only.kind !== 'text' || rest.length > 0)) return codeTextFields([only, ...rest], key, name, context, lines)
  const shown = only?.text ?? ''
  return [
    {
      key,
      words: typeof name === 'object' ? { id: name.id, item: name.item } : { id: name },
      kind: lines,
      required: false,
      ...(placeholder === undefined ? {} : { placeholder }),
      read: () => shown,
      write: (input) => {
        if (typeof input !== 'string') return refused('input.option')
        if (input === shown) return UNCHANGED
        return value(input === '' ? null : [{ kind: 'text', text: input }])
      },
    },
  ]
}

/**
 * A payment code's optional text where words stand -- a bill's message --
 * in a language besides the report's own: a lone literal word one field at
 * `key`, as the report's own language shows it, runs of several a field
 * each. Undefined in the report's own language, and for a text that holds
 * no word, which the report's own fields edit as they always do.
 */
export function translatedTextFields(runs: readonly Inline[] | undefined, key: string, name: MessageId, context: FieldContext): FieldSpec[] | undefined {
  if (!translating(context) || runs === undefined) return undefined
  const { edited } = context
  const holds = runs.some((run) => (run.kind === 'text' && isWord(run.text)) || (run.kind === 'expression' && edited.expressions.has(run.expression.cel)))
  if (!holds) return undefined
  const [only, ...rest] = runs
  if (only?.kind === 'text' && rest.length === 0) return [wordField(key, { id: name }, 'text', only.text, edited)]
  return editable(runsFields(runs, key, context, name, 'text', 'words'))
}
