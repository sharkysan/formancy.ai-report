/**
 * One property written: a field of the selection's, as a person types it in
 * the properties or on the page, or a width drawn by its edge (0108). Each
 * goes through the field's own `write` and the session, so that wherever a
 * value comes from it is read, rounded, refused and undone by one rule.
 */
import { tryEdit } from '@formancy/report-core'
import type { Command, CommandOutcome } from '@formancy/report-core'
import type { ReportDefinition } from '@formancy/report-spec'
import { fieldWords } from './field-specs.js'
import type { FieldSpec } from './field-specs.js'
import { stepLabel } from './history.js'
import { DONE } from './model-actions.js'
import type { EditorOutcome, EditorRefusalCode } from './model-actions.js'
import { fieldLabel, fieldsOf, pageRoomMessage, propertyChange, propertyTarget, refusalMessage } from './properties.js'
import type { PropertyTarget } from './properties.js'
import { declarationViewOf, styleViewOf } from './state.js'
import type { Derived, Local } from './state.js'
import { keepingWords } from './words-kept.js'
import type { EditorWords } from './words.js'

/** What the editor lends an edit of a property: its document and its own state, and its way of committing and of saying. */
export interface PropertyEditing {
  current(): Derived
  local(): Local
  readonly setLocal: (next: Partial<Local>) => void
  readonly announce: (text: string) => Partial<Local>
  readonly refuse: (code: EditorRefusalCode, text: string, refusal?: Extract<CommandOutcome, { ok: false }>) => EditorOutcome
  readonly commit: (command: Command<object>, label: string) => CommandOutcome
}

/** The editor's edits of a property over `editing`, in `words`. */
export function propertyActions(editing: PropertyEditing, words: EditorWords) {
  const { setLocal, announce, refuse, commit } = editing
  const { t } = words
  /** A length in the message that refuses it. */
  const length = (value: number): string => new Intl.NumberFormat(words.locale, { maximumFractionDigits: 2 }).format(value)

  /** The field of `target` keyed `key`, as `report` has it. */
  function fieldOf(target: PropertyTarget, report: ReportDefinition, key: string): FieldSpec | undefined {
    return fieldsOf(target, report, t, words.locale, editing.current().edited, styleViewOf(editing.local()), declarationViewOf(editing.local())).find(
      (candidate) => candidate.key === key,
    )
  }

  function setProperty(key: string, value: string | boolean): EditorOutcome {
    const report = editing.current().report
    // The editor keeps its selection one the document has, so there is a target.
    return write(propertyTarget(report, editing.local().selection) as PropertyTarget, key, value)
  }

  /** Writes the field `key` of `target`, and holds what is refused at the field of that key, which is the selection's. */
  function write(target: PropertyTarget, key: string, value: string | boolean): EditorOutcome {
    const { report } = editing.current()
    const { errors } = editing.local()
    const spec = fieldOf(target, report, key)
    if (spec === undefined) return refuse('not-found', t('status.notFound', { name: key }))
    const label = fieldLabel(spec, t)
    const written = spec.write(value)
    const keep = (message: string): Partial<Local> => ({ errors: new Map([...errors, [key, { input: value, message }]]) })
    if (!written.ok) {
      const message = t(written.message)
      setLocal(keep(message))
      return refuse('invalid-value', t('status.invalid', { field: label, reason: message }))
    }
    const forget = errors.has(key) ? new Map([...errors].filter(([field]) => field !== key)) : errors
    if ('unchanged' in written) {
      setLocal({ errors: forget })
      return DONE
    }
    const at = written.at ?? key
    // A word's translation, or a language added, is no property of the target's own (0063).
    const change = spec.change?.(written.value) ?? propertyChange(report, target, at, written.value)
    const outcome = commit(keepingWords(change.command), stepLabel(change.step ?? { do: 'change', field: spec.words }))
    if (!outcome.ok) {
      const path = `${target.path}${at}`
      const message = pageRoomMessage(outcome, path, { spec, value: written.value, report }, t, length) ?? refusalMessage(outcome, path)
      setLocal(keep(message))
      return refuse('refused', t('status.invalid', { field: label, reason: message }), outcome)
    }
    const renamed = /^\/styles\/([^/]+)\/id$/.exec(key)
    const replacing = /^\/styles\/([^/]+)\/replacement$/.exec(key)
    const replacingTotal = /^\/aggregates\/([^/]+)\/replacement$/.exec(key)
    const replacingParameter = /^\/parameters\/([^/]+)\/replacement$/.exec(key)
    setLocal({
      errors: forget,
      ...(renamed === null || typeof written.value !== 'string' ? {} : { openedStyle: written.value }),
      ...(replacing === null || typeof value !== 'string' || editing.local().removingStyle === null
        ? {}
        : { removingStyle: { id: replacing[1] as string, replacement: value } }),
      ...(replacingTotal === null || typeof value !== 'string' || editing.local().removingTotal === null
        ? {}
        : { removingTotal: { id: replacingTotal[1] as string, replacement: value } }),
      ...(replacingParameter === null || typeof value !== 'string' || editing.local().removingParameter === null
        ? {}
        : { removingParameter: { id: replacingParameter[1] as string, replacement: value } }),
      ...announce(t(change.said ?? 'status.changed', { ...change.values, field: fieldWords(spec.words, t) })),
    })
    return DONE
  }

  /** The report `write` would leave, with nothing committed; null where it would be refused, or change nothing. */
  function preview(target: PropertyTarget, key: string, value: string): ReportDefinition | null {
    const { report } = editing.current()
    const written = fieldOf(target, report, key)?.write(value)
    if (written?.ok !== true || 'unchanged' in written) return null
    const { command } = propertyChange(report, target, written.at ?? key, written.value)
    const outcome = tryEdit(report, (draft) => draft.apply(command))
    return outcome.ok ? outcome.report : null
  }

  return { setProperty, write, preview }
}
