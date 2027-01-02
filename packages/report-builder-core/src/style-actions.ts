/**
 * The actions of a report's styles (0156): add, open and close one, ask to
 * take one away, replace a used one, each through the session in one undo
 * step. Opening, closing and choosing a replacement change the editor
 * alone.
 */
import { MAX_STYLES } from '@formancy/report-spec'
import type { CommandOutcome } from '@formancy/report-core'
import type { Edit } from './edits.js'
import { DONE } from './model-actions.js'
import type { EditorOutcome, EditorRefusalCode } from './model-actions.js'
import type { Derived, Local } from './state.js'
import { addStyle, dropStyle, freshStyleId, removeStyleReplacing, styleNamed } from './style-rewrite.js'
import { usesOf } from './style-uses.js'
import type { EditorWords } from './words.js'

/** What the style actions are lent of the editor. */
export interface StyleLent {
  readonly current: () => Derived
  readonly local: () => Local
  readonly setLocal: (next: Partial<Local>) => void
  readonly announce: (text: string) => Partial<Local>
  readonly refuse: (code: EditorRefusalCode, text: string, refusal?: Extract<CommandOutcome, { ok: false }>) => EditorOutcome
  readonly applyEdit: (edit: Edit, name: () => string) => EditorOutcome
}

export interface StyleActions {
  addStyle(): EditorOutcome
  openStyle(id: string): EditorOutcome
  closeStyle(id: string): EditorOutcome
  askRemoveStyle(id: string): EditorOutcome
  replaceStyle(): EditorOutcome
  cancelRemoveStyle(): EditorOutcome
}

/** A style id from a caller tsc never saw. */
const named = (id: unknown): string => (typeof id === 'string' ? id : String(id))

export function styleActions(lent: StyleLent, words: EditorWords): StyleActions {
  const { t } = words
  /** The style `id` of the report, or the refusal for none. */
  function found(id: unknown): { readonly id: string } | EditorOutcome {
    const key = named(id)
    return styleNamed(lent.current().report, key) === undefined ? lent.refuse('not-found', t('status.notFound', { name: key })) : { id: key }
  }

  return {
    addStyle() {
      const { report } = lent.current()
      if (report.styles.length >= MAX_STYLES) return lent.refuse('unavailable', t('status.stylesFull'))
      const id = freshStyleId(report)
      const outcome = lent.applyEdit(
        {
          command: addStyle(id),
          step: { do: 'said', id: 'history.addStyle' },
          announce: 'status.styleAdded',
          values: { name: id },
          then: () => lent.local().selection,
        },
        () => id,
      )
      if (outcome.ok) lent.setLocal({ openedStyle: id, removingStyle: null })
      return outcome
    },
    openStyle(id) {
      const style = found(id)
      if (!('id' in style)) return style
      lent.setLocal({ openedStyle: style.id })
      return DONE
    },
    closeStyle(id) {
      const style = found(id)
      if (!('id' in style)) return style
      if (lent.local().openedStyle === style.id) lent.setLocal({ openedStyle: null })
      return DONE
    },
    askRemoveStyle(id) {
      const style = found(id)
      if (!('id' in style)) return style
      const { report, labels } = lent.current()
      const uses = usesOf(report, style.id, t, labels)
      if (uses.length === 0) {
        const outcome = lent.applyEdit(
          {
            command: dropStyle(style.id),
            step: { do: 'said', id: 'history.removeStyle' },
            announce: 'status.styleRemoved',
            values: { name: style.id },
            then: () => lent.local().selection,
          },
          () => style.id,
        )
        if (outcome.ok) lent.setLocal({ openedStyle: lent.local().openedStyle === style.id ? null : lent.local().openedStyle, removingStyle: null })
        return outcome
      }
      lent.setLocal({
        removingStyle: { id: style.id, replacement: '' },
        ...lent.announce(t('status.styleUsed', { name: style.id, count: uses.length })),
      })
      return DONE
    },
    replaceStyle() {
      const held = lent.local().removingStyle
      if (held === null) return lent.refuse('unavailable', t('status.notFound', { name: 'replaceStyle' }))
      const replacement = held.replacement === '' ? null : held.replacement
      const outcome = lent.applyEdit(
        {
          command: removeStyleReplacing(held.id, replacement),
          step: { do: 'said', id: 'history.removeStyle' },
          announce: 'status.styleRemoved',
          values: { name: held.id },
          then: () => lent.local().selection,
        },
        () => held.id,
      )
      if (outcome.ok) lent.setLocal({ removingStyle: null, openedStyle: lent.local().openedStyle === held.id ? null : lent.local().openedStyle })
      return outcome
    },
    cancelRemoveStyle() {
      if (lent.local().removingStyle === null) return DONE
      lent.setLocal({ removingStyle: null })
      return DONE
    },
  }
}

/** The style the editor still holds after the report moved: gone with a style the report no longer has. */
export function styleHeld(report: { readonly styles: readonly { readonly id: string }[] }, local: Local): Pick<Local, 'openedStyle' | 'removingStyle'> {
  const has = (id: string): boolean => report.styles.some((style) => style.id === id)
  return {
    openedStyle: local.openedStyle !== null && has(local.openedStyle) ? local.openedStyle : null,
    removingStyle: local.removingStyle !== null && has(local.removingStyle.id) ? local.removingStyle : null,
  }
}
