/** The editor's words for whoever adapts a page now and then, in Swiss German: `text-questions-en.ts`'s, one for one. */
import type { QuestionWords } from './text-questions-en.js'

export const QUESTIONS_DE_CH = {
  'column.holdsTotals': 'In dieser Spalte stehen die Totale.',
  'column.depends': 'Diese Spalte erscheint nur unter einer Bedingung.',
  'column.last': 'Eine Tabelle zeigt mindestens eine Spalte.',

  'history.columnShown': 'Spalte einblenden',
  'history.columnHidden': 'Spalte ausblenden',
  'status.columnShown': '{name} wird gedruckt.',
  'status.columnHidden': '{name} wird nicht mehr gedruckt.',
} as const satisfies QuestionWords
