/** The editor's words on the page itself, in English: text written where it stands, a width drawn (0108), and the insert menu's groups (0109). A part of text-en.ts's catalogue. */
export const PAGE_EN = {
  'insert.content': 'Text and images',
  'insert.data': 'Data',
  'insert.layout': 'Layout',
  'insert.codes': 'Codes and signatures',
  'canvas.writing': 'Write in {name}',
  'canvas.of': '{name}: {field}',
  'canvas.width': '{mm} mm',
  'field.insertValue': 'Insert a value into {name}',
  'status.nothingToSet': '{name} holds nothing that can be set below or above the line.',
  'action.insertValue': 'Insert a value',
  'typed.says': '“{text}” is typed here, so every customer reads it.',
  'typed.use': 'Use the value “{label}”',
  'history.useValue': 'Use a value for typed text',
  'status.useValue': '{name}: what was typed is a value now.',
  'samples.label': 'What your sample customers read',
  'samples.all': 'All of them',
  'samples.unread': 'Cannot be read until the report’s errors are gone.',
  'sample.unread': 'Cannot be read with this customer’s data.',
  'sample.gap': 'Prints a gap. Missing: {missing}',
  'sample.replaced': 'Prints the other text. Missing: {missing}',
  'sample.omitted': 'Left out. Missing: {missing}',
  'sample.refused': 'Holds the final report back. Missing: {missing}',
  'sample.hidden': 'Not printed: a condition does not hold.',
  'status.editorLocale': 'The editor is in English.',
  'status.noWords': '{name} has no words of its own to write here. Its properties say what it prints.',
} as const

/** One language's words on the page: a message for every one this file has, and no other. */
export type PageWords = { readonly [M in keyof typeof PAGE_EN]: string }
