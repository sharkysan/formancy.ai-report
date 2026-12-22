/**
 * The editor's words about the report's data, in English: the pane its
 * fields are listed in, each field's type, and why one cannot be placed
 * (0106). A part of text-en.ts's catalogue, in a file of its own because
 * the data's words change for reasons of their own, as a chart's do.
 */
export const DATA_EN = {
  'pane.data': 'Data',

  // The fields, by the dataset that gives them.
  'data.header': 'Once per report',
  'data.detail': 'Once per row',
  'data.empty': 'This report reads no data.',
  'data.rowImage': 'A table prints no image, so {name} cannot be placed.',

  // What a field holds, beside its name.
  'data.type.string': 'text',
  'data.type.integer': 'whole number',
  'data.type.decimal': 'number',
  'data.type.boolean': 'yes or no',
  'data.type.date': 'date',
  'data.type.datetime': 'date and time',
  'data.type.instant': 'point in time',
  'data.type.image': 'image',
} as const

/** One language's words about the data: a message for every one this file has, and no other. */
export type DataWords = { readonly [M in keyof typeof DATA_EN]: string }
