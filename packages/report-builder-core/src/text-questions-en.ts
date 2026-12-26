/**
 * The editor's words for whoever adapts a page now and then, in English:
 * what a table's columns are asked (0132). A part of text-en.ts's
 * catalogue, in a file of its own because these words are chosen for a
 * reader who knows no word of the format's.
 */
export const QUESTIONS_EN = {
  'column.holdsTotals': 'The totals stand in this column.',
  'column.depends': 'This column shows only under a condition.',
  'column.last': 'A table shows at least one column.',

  'history.columnShown': 'Show a column',
  'history.columnHidden': 'Hide a column',
  'status.columnShown': '{name} is printed.',
  'status.columnHidden': '{name} is not printed any more.',
} as const

/** One language's words for the questions: a message for every one this file has, and no other. */
export type QuestionWords = { readonly [M in keyof typeof QUESTIONS_EN]: string }
