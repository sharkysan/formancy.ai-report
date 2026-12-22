/** The editor's words on the page itself, in English: text written where it stands, and a width drawn (0108). A part of text-en.ts's catalogue. */
export const PAGE_EN = {
  'canvas.writing': 'Write in {name}',
  'canvas.of': '{name}: {field}',
  'canvas.width': '{mm} mm',
  'status.noWords': '{name} has no words of its own to write here. Its properties say what it prints.',
} as const

/** One language's words on the page: a message for every one this file has, and no other. */
export type PageWords = { readonly [M in keyof typeof PAGE_EN]: string }
