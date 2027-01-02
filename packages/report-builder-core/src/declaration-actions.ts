/**
 * The actions of a report's totals and parameters (0158): add, open and
 * close one, move a parameter, ask to take one away, replace a used one.
 * Each edit goes through report-core in one undo step.
 */
import { expressionReadsId, moveParameter, paymentPays, putAggregate, putParameter, removeReads } from '@formancy/report-core'
import { MAX_AGGREGATES, MAX_PARAMETERS } from '@formancy/report-spec'
import type { CommandOutcome } from '@formancy/report-core'
import type { Edit } from './edits.js'
import { DONE } from './model-actions.js'
import type { EditorOutcome, EditorRefusalCode } from './model-actions.js'
import type { Derived, Local } from './state.js'
import { declarationUses } from './declaration-uses.js'
import { contentLocale, editorText } from './text.js'
import type { EditorWords } from './words.js'

/** What the declaration actions are lent of the editor. */
export interface DeclarationLent {
  readonly current: () => Derived
  readonly local: () => Local
  readonly setLocal: (next: Partial<Local>) => void
  readonly announce: (text: string) => Partial<Local>
  readonly refuse: (code: EditorRefusalCode, text: string, refusal?: Extract<CommandOutcome, { ok: false }>) => EditorOutcome
  readonly applyEdit: (edit: Edit, name: () => string) => EditorOutcome
}

/** An id no total of `report` has: `summe1`, then `summe2`. A field key has no hyphen. */
export function freshTotalId(report: { readonly aggregates: readonly { readonly id: string }[] }): string {
  const taken = new Set(report.aggregates.map(({ id }) => id))
  for (let number = 1; ; number += 1) {
    const id = `summe${String(number)}`
    if (!taken.has(id)) return id
  }
}

/** An id no parameter of `report` has: `parameter1`, then `parameter2`. A field key has no hyphen. */
export function freshParameterId(report: { readonly parameters: readonly { readonly id: string }[] }): string {
  const taken = new Set(report.parameters.map(({ id }) => id))
  for (let number = 1; ; number += 1) {
    const id = `parameter${String(number)}`
    if (!taken.has(id)) return id
  }
}

const named = (id: unknown): string => (typeof id === 'string' ? id : String(id))

export function declarationActions(lent: DeclarationLent, words: EditorWords) {
  const { t } = words

  const actions = {
    addTotal() {
      const { report } = lent.current()
      if (report.aggregates.length >= MAX_AGGREGATES) return lent.refuse('unavailable', t('status.totalsFull'))
      const id = freshTotalId(report)
      const numeric = report.datasets.detail?.fields.filter((candidate) => candidate.type === 'integer' || candidate.type === 'decimal') ?? []
      const field = numeric.find((candidate) => candidate.id === 'amount') ?? numeric[0]
      const outcome = lent.applyEdit(
        {
          command: (now) =>
            putAggregate(now, id, field === undefined ? { fn: 'count' } : { fn: 'sum', of: { kind: 'field', field: { dataset: 'detail', field: field.id } } }),
          step: { do: 'said', id: 'history.addTotal' },
          announce: 'status.totalAdded',
          values: { name: id },
          then: () => lent.local().selection,
        },
        () => id,
      )
      if (outcome.ok) lent.setLocal({ openedTotal: id, removingTotal: null })
      return outcome
    },
    openTotal(id: unknown) {
      const key = named(id)
      if (!lent.current().report.aggregates.some((item) => item.id === key)) return lent.refuse('not-found', t('status.notFound', { name: key }))
      lent.setLocal({ openedTotal: key })
      return DONE
    },
    closeTotal(id: unknown) {
      if (lent.local().openedTotal === named(id)) lent.setLocal({ openedTotal: null })
      return DONE
    },
    askRemoveTotal(id: unknown) {
      const key = named(id)
      const { report, labels } = lent.current()
      if (!report.aggregates.some((item) => item.id === key)) return lent.refuse('not-found', t('status.notFound', { name: key }))
      const uses = declarationUses(report, 'aggregate', key, labels, t)
      if (uses.length === 0) {
        const outcome = lent.applyEdit(
          {
            command: (now) => removeReads(now, 'aggregate', key, null),
            step: { do: 'said', id: 'history.removeTotal' },
            announce: 'status.totalRemoved',
            values: { name: key },
            then: () => lent.local().selection,
          },
          () => key,
        )
        if (outcome.ok) lent.setLocal({ openedTotal: lent.local().openedTotal === key ? null : lent.local().openedTotal, removingTotal: null })
        return outcome
      }
      const others = report.aggregates.filter((item) => item.id !== key)
      const pays = paymentPays(report, key)
      lent.setLocal({
        removingTotal: { id: key, replacement: pays ? (others[0]?.id ?? '') : '' },
        ...lent.announce(t('status.totalUsed', { name: key, count: uses.length })),
      })
      return DONE
    },
    replaceTotal() {
      const held = lent.local().removingTotal
      if (held === null) return lent.refuse('unavailable', t('status.notFound', { name: 'replaceTotal' }))
      const replacement = held.replacement === '' ? null : held.replacement
      if (replacement === null && (paymentPays(lent.current().report, held.id) || expressionReadsId(lent.current().report, 'aggregate', held.id)))
        return lent.refuse('unavailable', t('status.totalNeedsReplacement', { name: held.id }))
      const outcome = lent.applyEdit(
        {
          command: (now) => removeReads(now, 'aggregate', held.id, replacement),
          step: { do: 'said', id: 'history.removeTotal' },
          announce: 'status.totalRemoved',
          values: { name: held.id },
          then: () => lent.local().selection,
        },
        () => held.id,
      )
      if (outcome.ok) lent.setLocal({ removingTotal: null, openedTotal: lent.local().openedTotal === held.id ? null : lent.local().openedTotal })
      return outcome
    },
    cancelRemoveTotal() {
      if (lent.local().removingTotal !== null) lent.setLocal({ removingTotal: null })
      return DONE
    },
    addParameter() {
      const { report } = lent.current()
      if (report.parameters.length >= MAX_PARAMETERS) return lent.refuse('unavailable', t('status.parametersFull'))
      const id = freshParameterId(report)
      const label = editorText(contentLocale(report.locale))('default.parameter')
      const outcome = lent.applyEdit(
        {
          command: (now) => putParameter(now, id, { type: 'string', label, required: false, default: '' }),
          step: { do: 'said', id: 'history.addParameter' },
          announce: 'status.parameterAdded',
          values: { name: label },
          then: () => lent.local().selection,
        },
        () => id,
      )
      if (outcome.ok) lent.setLocal({ openedParameter: id, removingParameter: null })
      return outcome
    },
    openParameter(id: unknown) {
      const key = named(id)
      if (!lent.current().report.parameters.some((item) => item.id === key)) return lent.refuse('not-found', t('status.notFound', { name: key }))
      lent.setLocal({ openedParameter: key })
      return DONE
    },
    closeParameter(id: unknown) {
      if (lent.local().openedParameter === named(id)) lent.setLocal({ openedParameter: null })
      return DONE
    },
    moveParameter(id: unknown, to: unknown) {
      const key = named(id)
      const index = typeof to === 'number' ? to : Number(to)
      return lent.applyEdit(
        {
          command: (now) => moveParameter(now, key, index),
          step: { do: 'said', id: 'history.moveParameter' },
          announce: 'status.parameterMoved',
          values: { name: key },
          then: () => lent.local().selection,
        },
        () => key,
      )
    },
    askRemoveParameter(id: unknown) {
      const key = named(id)
      const { report, labels } = lent.current()
      const parameter = report.parameters.find((item) => item.id === key)
      if (parameter === undefined) return lent.refuse('not-found', t('status.notFound', { name: key }))
      const uses = declarationUses(report, 'parameter', key, labels, t)
      if (uses.length === 0) {
        const outcome = lent.applyEdit(
          {
            command: (now) => removeReads(now, 'parameter', key, null),
            step: { do: 'said', id: 'history.removeParameter' },
            announce: 'status.parameterRemoved',
            values: { name: parameter.label },
            then: () => lent.local().selection,
          },
          () => key,
        )
        if (outcome.ok) lent.setLocal({ openedParameter: lent.local().openedParameter === key ? null : lent.local().openedParameter, removingParameter: null })
        return outcome
      }
      lent.setLocal({
        removingParameter: { id: key, replacement: '' },
        ...lent.announce(t('status.parameterUsed', { name: parameter.label, count: uses.length })),
      })
      return DONE
    },
    replaceParameter() {
      const held = lent.local().removingParameter
      if (held === null) return lent.refuse('unavailable', t('status.notFound', { name: 'replaceParameter' }))
      const replacement = held.replacement === '' ? null : held.replacement
      if (replacement === null && expressionReadsId(lent.current().report, 'parameter', held.id))
        return lent.refuse('unavailable', t('status.parameterNeedsReplacement', { name: held.id }))
      const outcome = lent.applyEdit(
        {
          command: (now) => removeReads(now, 'parameter', held.id, replacement),
          step: { do: 'said', id: 'history.removeParameter' },
          announce: 'status.parameterRemoved',
          values: { name: held.id },
          then: () => lent.local().selection,
        },
        () => held.id,
      )
      if (outcome.ok)
        lent.setLocal({ removingParameter: null, openedParameter: lent.local().openedParameter === held.id ? null : lent.local().openedParameter })
      return outcome
    },
    cancelRemoveParameter() {
      if (lent.local().removingParameter !== null) lent.setLocal({ removingParameter: null })
      return DONE
    },
  }
  return {
    ...actions,
    handlers: {
      addTotal: () => actions.addTotal(),
      openTotal: (action: { readonly id: string }) => actions.openTotal(action.id),
      closeTotal: (action: { readonly id: string }) => actions.closeTotal(action.id),
      askRemoveTotal: (action: { readonly id: string }) => actions.askRemoveTotal(action.id),
      replaceTotal: () => actions.replaceTotal(),
      cancelRemoveTotal: () => actions.cancelRemoveTotal(),
      addParameter: () => actions.addParameter(),
      openParameter: (action: { readonly id: string }) => actions.openParameter(action.id),
      closeParameter: (action: { readonly id: string }) => actions.closeParameter(action.id),
      moveParameter: (action: { readonly id: string; readonly to: number }) => actions.moveParameter(action.id, action.to),
      askRemoveParameter: (action: { readonly id: string }) => actions.askRemoveParameter(action.id),
      replaceParameter: () => actions.replaceParameter(),
      cancelRemoveParameter: () => actions.cancelRemoveParameter(),
    },
  }
}

/** What the editor still holds after the report moved. */
export function declarationHeld(
  report: { readonly aggregates: readonly { readonly id: string }[]; readonly parameters: readonly { readonly id: string }[] },
  local: Local,
): Pick<Local, 'openedTotal' | 'removingTotal' | 'openedParameter' | 'removingParameter'> {
  const total = (id: string): boolean => report.aggregates.some((item) => item.id === id)
  const parameter = (id: string): boolean => report.parameters.some((item) => item.id === id)
  return {
    openedTotal: local.openedTotal !== null && total(local.openedTotal) ? local.openedTotal : null,
    removingTotal: local.removingTotal !== null && total(local.removingTotal.id) ? local.removingTotal : null,
    openedParameter: local.openedParameter !== null && parameter(local.openedParameter) ? local.openedParameter : null,
    removingParameter: local.removingParameter !== null && parameter(local.removingParameter.id) ? local.removingParameter : null,
  }
}
