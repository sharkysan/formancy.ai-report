/** The editor's words for whoever adapts a page now and then, in Swiss French: `text-questions-en.ts`'s, one for one. */
import type { QuestionWords } from './text-questions-en.js'

export const QUESTIONS_FR_CH = {
  'column.holdsTotals': 'Les totaux se trouvent dans cette colonne.',
  'column.depends': 'Cette colonne ne s’affiche que sous une condition.',
  'column.last': 'Un tableau affiche au moins une colonne.',

  'history.columnShown': 'Afficher une colonne',
  'history.columnHidden': 'Masquer une colonne',
  'status.columnShown': '{name} est imprimé.',
  'status.columnHidden': '{name} n’est plus imprimé.',
} as const satisfies QuestionWords
