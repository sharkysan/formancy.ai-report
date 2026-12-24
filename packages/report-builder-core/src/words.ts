/**
 * The editor's words, numbers and lists in the language it speaks, which a
 * host may change while a person works (0114).
 *
 * One object for as long as the editor lives, whose members are read where
 * something is said and never kept: `t` answers in the language of the
 * moment, and `locale`, `number` and `list` are getters. An action that
 * took one of the three out of it once would go on in the language before;
 * `scenarios.test.ts` runs every scenario over an editor made in another
 * language, and `editor-locale.test.ts` holds its whole state to one made
 * in the new.
 */
import { editorText } from './text.js'
import type { EditorLocale, EditorText } from './text.js'

export interface EditorWords {
  readonly t: EditorText
  readonly locale: EditorLocale
  readonly number: Intl.NumberFormat
  readonly list: Intl.ListFormat
}

/** The words of one language. Throws a RangeError for a locale the catalogue does not have. */
export function editorWords(locale: EditorLocale): EditorWords {
  return { t: editorText(locale), locale, number: new Intl.NumberFormat(locale), list: new Intl.ListFormat(locale, { type: 'conjunction' }) }
}

/** The words an editor made in `start` speaks, and `speak`, which changes the language of every one said after. */
export function spokenWords(start: EditorLocale): { readonly words: EditorWords; readonly speak: (locale: EditorLocale) => void } {
  let spoken = editorWords(start)
  return {
    words: {
      t: (id, values) => spoken.t(id, values),
      get locale() {
        return spoken.locale
      },
      get number() {
        return spoken.number
      },
      get list() {
        return spoken.list
      },
    },
    speak: (locale) => {
      spoken = editorWords(locale)
    },
  }
}
