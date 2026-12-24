/**
 * What a text prints when a value it reads is missing, as fields (0113):
 * the question, on a text that reads a value, and, where another text
 * prints then, its runs, a field each.
 *
 * Unanswered is a choice of its own, and the first: a report written
 * before the question had one prints a gap, and says so here, where
 * report-core's `gap-in-text` stands. "Do not print" is no default: it
 * would refuse renders that print today.
 */
import { MISSING_KINDS } from '@formancy/report-spec'
import type { Inline, MissingKind, TextComponent, WhenMissing } from '@formancy/report-spec'
import { choiceField } from './field-specs.js'
import type { FieldContext, PanelSpec } from './property-fields.js'
import { otherTextFields } from './run-fields.js'
import type { MessageId } from './text.js'

/** What each answer is called: a table over every answer the format has. */
export const MISSING_WORDS: { readonly [K in MissingKind]: MessageId } = {
  refuse: 'option.missingRefuse',
  omit: 'option.missingOmit',
  replace: 'option.missingReplace',
  blank: 'option.missingBlank',
}

/** What a run prints that may be missing: anything it reads. */
const reads = (run: Inline): boolean => run.kind !== 'text' && run.kind !== 'pageNumber' && run.kind !== 'pageCount'

/** What choosing `kind` stores: the answer the text already gives, its words kept, or a new one, its other text still to be written. */
function answerOf(kind: MissingKind, current: WhenMissing | undefined): WhenMissing {
  if (kind !== 'replace') return { kind }
  return current?.kind === 'replace' ? current : { kind, content: [{ kind: 'text', text: '' }] }
}

export function missingFields(text: TextComponent, context: FieldContext): readonly PanelSpec[] {
  const { whenMissing } = text
  if (whenMissing === undefined && !text.content.some(reads)) return []
  const { t } = context
  const options = [
    { value: '', label: t('option.missingUndecided'), stored: null },
    ...MISSING_KINDS.map((kind) => ({ value: kind, label: t(MISSING_WORDS[kind]), stored: answerOf(kind, whenMissing) })),
  ]
  return [
    choiceField('/whenMissing', { id: 'field.whenMissing' }, 'select', options, whenMissing?.kind ?? ''),
    ...(whenMissing?.kind === 'replace' ? otherTextFields(whenMissing.content, context) : []),
  ]
}
