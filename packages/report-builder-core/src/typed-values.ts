/**
 * A value a person typed instead of putting it in (0120): "Dear Mia Frei"
 * in a letter every tenant gets, which reads right in the one page they
 * look at.
 *
 * It is known by a host's sample customers: a piece of the text selected
 * that is, word for word, what a value prints for one of them and not for
 * another. A value all of them share is no such piece, for it may be the
 * sender's; nor is a short one, since a city or a house number of a
 * customer's stands in many sentences that mean something else. What a
 * value prints is the host's reader's to say, report-runtime's
 * `readValues`, with the run that prints it, so that the value put in its
 * place prints what was typed.
 */
import { updateComponent } from '@formancy/report-core'
import type { Inline, ReportDefinition, TextComponent } from '@formancy/report-spec'
import type { BaselineLent } from './baselines.js'
import type { Edit } from './edits.js'
import { valueLabel } from './run-fields.js'
import type { EditorOutcome } from './model-actions.js'
import type { TypedValue } from './model-properties.js'
import type { SampleValue } from './samples.js'
import { selected } from './selection.js'
import { runsOf, sentenceOf } from './sentence.js'
import type { EditorText } from './text.js'

/** The most of them said of one text: a person mends one at a time. */
const MAX_TYPED = 3

/** What a person types for what Intl writes: a plain space for a no-break one, a straight apostrophe for a curly. Character for character. */
const typedAs = (text: string): string => text.replace(/[\u00a0\u202f]/gu, ' ').replace(/\u2019/gu, "'")

/** Whether `text` says whose it is: two words, a number of five characters or more, or one long word. */
const distinct = (text: string): boolean => /\S\s+\S/u.test(text) || (/\d/u.test(text) && text.length >= 5) || text.length >= 8

const inWord = (character: string | undefined): boolean => character !== undefined && /[\p{L}\p{N}]/u.test(character)

/** Where `text` stands in `sentence`, not inside a word. */
function placesOf(text: string, sentence: string): number[] {
  const places: number[] = []
  for (let at = sentence.indexOf(text); at !== -1; at = sentence.indexOf(text, at + text.length))
    if (!inWord(sentence[at - 1]) && !inWord(sentence[at + text.length])) places.push(at)
  return places
}

/** The values one of the `customers` alone has printed so, each once, the longest first. */
function own(customers: readonly (readonly SampleValue[])[]): readonly SampleValue[] {
  const printed = customers.map((values) => new Map(values.map(({ run, text }) => [JSON.stringify(run), typedAs(text)])))
  const found = customers.flatMap((values) =>
    values.flatMap(({ run, text }) => {
      const typed = typedAs(text).trim()
      return distinct(typed) && printed.some((other) => other.get(JSON.stringify(run)) !== typedAs(text)) ? [{ run, text: typed }] : []
    }),
  )
  return found.filter(({ text }, at) => found.findIndex((other) => other.text === text) === at).sort((a, b) => b.text.length - a.text.length)
}

/** What of `text` is typed and is a value of one of the `customers`, in its order, each with the button that puts the value there. */
export function typedValues(
  report: ReportDefinition,
  text: TextComponent,
  customers: readonly (readonly SampleValue[])[],
  t: EditorText,
): readonly TypedValue[] {
  const sentence = sentenceOf(text.content).text
  const typed = typedAs(sentence)
  const taken: { readonly start: number; readonly end: number; readonly run: Inline }[] = []
  for (const value of own(customers))
    for (const start of placesOf(value.text, typed)) {
      const end = start + value.text.length
      if (taken.every((other) => end <= other.start || start >= other.end)) taken.push({ start, end, run: value.run })
    }
  return taken
    .sort((a, b) => a.start - b.start)
    .slice(0, MAX_TYPED)
    .map(({ start, end, run }) => ({
      says: t('typed.says', { text: sentence.slice(start, end) }),
      use: {
        label: t('typed.use', { label: valueLabel(run, report, t) }),
        action: { type: 'useValue', sentence, start, end, value: run },
        available: true,
        then: { group: '/content' },
      },
    }))
}

/**
 * Puts `value` in the place of what stands from `start` to `end` of the
 * selected text's sentence, one undo step. Refused, the report unchanged,
 * where the text says something else by now, and for a value the format
 * does not take there, in the validator's words.
 */
export function useValue(
  lent: BaselineLent,
  t: EditorText,
  action: { readonly sentence: string; readonly start: number; readonly end: number; readonly value: Inline },
): EditorOutcome {
  const { report } = lent.current()
  const { selection } = lent.local()
  const target = selection === null ? undefined : selected(report, selection)
  const name = t('field.text')
  if (target?.kind !== 'component' || target.component.kind !== 'text') return lent.refuse('not-found', t('status.notFound', { name }))
  const { component } = target
  const held = sentenceOf(component.content, [action.value])
  const { sentence, start, end } = action
  if (held.text !== sentence || !(start >= 0 && start < end && end <= sentence.length))
    return lent.refuse('invalid-value', t('status.selectionStale', { name }))
  const content = runsOf(sentence.slice(0, start) + String(held.offered[0]) + sentence.slice(end), held)
  const edit: Edit = {
    command: (current) => updateComponent(current, component.id, 'text', { content }),
    step: { do: 'said', id: 'history.useValue' },
    announce: 'status.useValue',
    then: () => selection,
  }
  return lent.applyEdit(edit, () => name)
}
