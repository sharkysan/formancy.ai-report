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
  'status.editorLocale': 'The editor is in English.',
  'status.noWords': '{name} has no words of its own to write here. Its properties say what it prints.',
} as const

/** One language's words on the page: a message for every one this file has, and no other. */
export type PageWords = { readonly [M in keyof typeof PAGE_EN]: string }
