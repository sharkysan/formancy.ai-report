/**
 * Characters of a paragraph set below or above the line, or back on it
 * (0061): what a press of Subscript or Superscript does to the text's
 * content, and the editor's action that makes the press one undo step.
 *
 * Decided here once, so that neither builder works any of it out. In the
 * report's own language the words and values are one sentence, and a press
 * sets what a person selected in it (`sentence.ts`, 0118); a value's own
 * buttons, and a run's in another language, set the run whole and join it
 * to the literal runs beside it on its baseline, so the content stays in
 * as few runs as it can -- and no other run is touched. A builder adds
 * only what the DOM knows, the field's selection and the text it showed,
 * which is applied only to the text the report holds, as its field shows
 * it: a refused value left typed in the field is other text, and its
 * offsets would set the wrong characters. Whether the result is a report
 * -- a split past `MAX_INLINES` -- is the validator's to say, when the
 * session applies it (0008).
 *
 * Lent what it needs of the editor, as `part-actions.ts` is, and run
 * through the editor's one `dispatch`.
 */
import { updateComponent } from '@formancy/report-core'
import type { CommandOutcome } from '@formancy/report-core'
import { BASELINE_SHIFTS } from '@formancy/report-spec'
import type { BaselineShift, Inline, TextComponent, TextInline } from '@formancy/report-spec'
import type { Edit } from './edits.js'
import type { EditorOutcome, EditorRefusalCode, FieldSelection } from './model-actions.js'
import { propertyTarget, specsOf } from './properties.js'
import { groupName, isGroup } from './property-fields.js'
import { sentenceOf, shiftedRuns } from './sentence.js'
import type { Derived, Local } from './state.js'
import type { EditorLocale, EditorText } from './text.js'

/** What a press made of a text's content, and the index of the run that holds the text it set. */
export interface Baselined {
  readonly content: readonly Inline[]
  readonly at: number
}

/** The run's own properties with `baseline` set, or, for `null`, without one: the format's "on the line". */
function shifted<R extends Inline>(run: R, baseline: BaselineShift | null): R {
  const copy: Record<string, unknown> = { ...run }
  if (baseline === null) delete copy['baseline']
  else copy['baseline'] = baseline
  return copy as R
}

/** The two runs as one literal run, where they print as one would: both literal, on the same baseline. */
function joined(a: Inline | undefined, b: Inline | undefined): TextInline | undefined {
  return a?.kind === 'text' && b?.kind === 'text' && a.baseline === b.baseline ? { ...a, text: a.text + b.text } : undefined
}

/**
 * The content with the run at `index` set to `baseline`, whole, and joined
 * to the literal runs beside it on the same baseline. The run is one a
 * baseline may be set on, which the caller asks.
 */
export function setBaseline(content: readonly Inline[], index: number, baseline: BaselineShift | null): Baselined {
  const next = content.map((run, at) => (at === index ? shifted(run, baseline) : run))
  const right = joined(next[index], next[index + 1])
  if (right !== undefined) next.splice(index, 2, right)
  const left = joined(next[index - 1], next[index])
  if (left === undefined) return { content: next, at: index }
  next.splice(index - 1, 2, left)
  return { content: next, at: index - 1 }
}

/** What the baseline actions are lent of the editor. */
export interface BaselineLent {
  readonly current: () => Derived
  readonly local: () => Local
  readonly refuse: (code: EditorRefusalCode, text: string, refusal?: Extract<CommandOutcome, { ok: false }>) => EditorOutcome
  readonly applyEdit: (edit: Edit, name: () => string) => EditorOutcome
}

/** The words a press is said and kept in the history in, by where it set its text. */
const SAID = {
  subscript: { step: 'history.subscript', announce: 'status.subscript' },
  superscript: { step: 'history.superscript', announce: 'status.superscript' },
  line: { step: 'history.onTheLine', announce: 'status.onTheLine' },
} as const

/** Whether `selected`, from a caller tsc never saw, is a field's selection of `text`: whole offsets, in order, within it. */
function selects(selected: unknown, text: string): selected is FieldSelection {
  if (typeof selected !== 'object' || selected === null) return false
  const { start, end, text: shown } = selected as { readonly start?: unknown; readonly end?: unknown; readonly text?: unknown }
  return (
    shown === text &&
    typeof start === 'number' &&
    typeof end === 'number' &&
    Number.isInteger(start) &&
    Number.isInteger(end) &&
    start >= 0 &&
    start <= end &&
    end <= text.length
  )
}

/** The key of a text's own sentence, where its words and values are one field (0118). */
const SENTENCE = '/content'

/** Applies `content` as the text's, said as `shift`'s, or as set back on the line, and puts the keyboard on the button at `button` of `group`. */
function applied(
  lent: BaselineLent,
  component: TextComponent,
  content: readonly Inline[],
  { shift, name, group, button }: { readonly shift: BaselineShift | null; readonly name: string; readonly group: string; readonly button: BaselineShift },
): EditorOutcome {
  const said = SAID[shift ?? 'line']
  const selection = lent.local().selection
  const edit: Edit = {
    command: (r) => updateComponent(r, component.id, 'text', { content }),
    step: { do: 'said', id: said.step },
    announce: said.announce,
    then: () => selection,
  }
  const outcome = lent.applyEdit(edit, () => name)
  return outcome.ok ? { ok: true, then: { group, button: BASELINE_SHIFTS.indexOf(button) } } : outcome
}

/**
 * What is `selected` in a text's sentence, or all of it, set to
 * `baseline`, or back on the line where every character of it stands so
 * already, in one undo step, the keyboard staying on the button. Refused,
 * the report unchanged, for a baseline the format does not have, a
 * selection of a sentence the report does not hold, and a sentence with
 * nothing to set.
 */
function setSentenceBaseline(
  lent: BaselineLent,
  t: EditorText,
  component: TextComponent,
  name: string,
  baseline: unknown,
  selected: FieldSelection | undefined,
): EditorOutcome {
  if (!(BASELINE_SHIFTS as readonly unknown[]).includes(baseline)) return lent.refuse('invalid-value', t('input.option'))
  const shift = baseline as BaselineShift
  const sentence = sentenceOf(component.content)
  if (selected !== undefined && !selects(selected, sentence.text)) return lent.refuse('invalid-value', t('status.selectionStale', { name }))
  const made = shiftedRuns(sentence, shift, selected)
  if (made === undefined) return lent.refuse('unavailable', t('status.nothingToSet', { name }))
  return applied(lent, component, made.content, { shift: made.set ? shift : null, name, group: SENTENCE, button: shift })
}

/**
 * What stands at `key` of the selected text set to `baseline`: its
 * sentence, "/content", what is `selected` in it, or the run at
 * "/content/1", whole; one `updateComponent` and one undo step. The
 * keyboard then goes to the pressed button of the group that holds what it
 * set, which a join may have moved. Refused, the report unchanged, for a
 * key that names nothing with a baseline to set -- a page counter's among
 * them -- a baseline the format does not have, a selection of text the
 * report does not hold, part of a run in another language, and a press
 * that would change nothing.
 */
export function setRunBaseline(
  lent: BaselineLent,
  t: EditorText,
  locale: EditorLocale,
  key: unknown,
  baseline: unknown,
  selected: FieldSelection | undefined,
): EditorOutcome {
  const { report } = lent.current()
  // The editor keeps its selection one the document has, so there is a target.
  const target = propertyTarget(report, lent.local().selection) as NonNullable<ReturnType<typeof propertyTarget>>
  // In another language a run has a group of its own, and in the report's own its words are one sentence's (0118).
  const group = specsOf(target, report, t, locale, lent.current().edited)
    .filter(isGroup)
    .find((spec) => spec.key === key)
  const index = typeof key === 'string' ? Number(/^\/content\/(\d+)$/.exec(key)?.[1]) : Number.NaN
  const component = target.kind === 'component' && target.component.kind === 'text' ? target.component : undefined
  if (component !== undefined && group !== undefined && key === SENTENCE)
    return setSentenceBaseline(lent, t, component, groupName(group, t), baseline, selected)
  const run = component?.content[index]
  // A run of no text, or one with nothing to edit -- a page counter, which takes no baseline -- has no group.
  if (group === undefined || component === undefined || run === undefined || run.kind === 'pageNumber' || run.kind === 'pageCount')
    return lent.refuse('not-found', t('status.notFound', { name: String(key) }))
  const name = groupName(group, t)
  if (baseline !== null && !(BASELINE_SHIFTS as readonly unknown[]).includes(baseline)) return lent.refuse('invalid-value', t('input.option'))
  const shift = baseline as BaselineShift | null
  // A literal run has a group of its own in another language alone, where its field shows the translation (0063): nothing
  // or all of it selected sets the run, whole; part of it would name characters the report's own run lacks.
  if (run.kind === 'text' && selected !== undefined) {
    const shown = (selected as { readonly text?: unknown } | null)?.text
    if (typeof shown !== 'string' || !selects(selected, shown)) return lent.refuse('invalid-value', t('status.selectionStale', { name }))
    if (selected.start !== selected.end && !(selected.start === 0 && selected.end === shown.length))
      return lent.refuse('unavailable', t('status.baselineInOwnLanguage', { name }))
  }
  const made = setBaseline(component.content, index, shift)
  if (JSON.stringify(made.content) === JSON.stringify(component.content)) return lent.refuse('unavailable', t('status.baselineUnchanged', { name }))
  // The button pressed: the one of the shift it set, or, set back on the line, the one of the shift it took away.
  return applied(lent, component, made.content, {
    shift,
    name,
    group: `/content/${String(made.at)}`,
    button: shift ?? (run.baseline as BaselineShift),
  })
}
