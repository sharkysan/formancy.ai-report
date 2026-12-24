/**
 * The Studio's own words, in English: the bar's and the Preview's. The
 * source the other two languages are held to, message by message; what the
 * builder says is report-builder-core's catalogue, and where it has the
 * word the Studio reads it there.
 */
export const EN = {
  skip: 'Skip to the builder',
  starter: 'Starter',
  language: 'Language',
  builder: 'Builder',
  preview: 'Preview',
  examples: 'Example changes',
  shows: 'Shows {what}.',
  'angular.starting': 'Starting the Angular builder…',
  'angular.failed': 'The Angular builder did not start: {reason}',
  'report.label': 'Report shown',
  'report.asItIs': 'As it is',
  'report.changed': 'With the accepted changes',
  customer: 'Example',
  final: 'Final',
  'final.says': 'A final render refuses data that lacks anything; a preview prints it and says what it lacks.',
  'render.preview': 'Preview',
  'render.final': 'Final render',
  'render.previewChanged': 'Preview with the accepted changes, not applied',
  'render.finalChanged': 'Final render with the accepted changes, not applied',
  'render.previewLeaving': 'Preview with the accepted changes',
  'render.finalLeaving': 'Final render with the accepted changes',
  'status.first': 'Rendering the preview…',
  'status.none': 'Nothing printed yet.',
  'status.says': '{render}: {stands}',
  'status.upToDate': 'up to date.',
  'status.warnings.one': 'up to date, with {count} warning.',
  'status.warnings.other': 'up to date, with {count} warnings.',
  'status.refused.one': 'not printed, {count} problem.',
  'status.refused.other': 'not printed, {count} problems.',
  'status.failed': 'not up to date.',
  'status.rendering': 'rendering the latest edit…',
  'status.lacks': 'It lacks what was edited since the model answered.',
  'lacks.preview': 'What the preview lacks',
  'lacks.final': 'What the final render lacks',
  'lacks.previewChanged': 'What the preview with the accepted changes lacks',
  'lacks.finalChanged': 'What the final render with the accepted changes lacks',
  'refused.preview': 'Why the preview was not printed',
  'refused.final': 'Why the final render was not printed',
  'refused.previewChanged': 'Why the preview with the accepted changes was not printed',
  'refused.finalChanged': 'Why the final render with the accepted changes was not printed',
  'problem.select': 'Select {name}',
  'preview.failed': 'The preview failed: {reason}',
  'pdf.paper': 'PDF pages',
  'pdf.pages': 'Pages',
  'pdf.page': 'Page {page} of {pages}',
  'pdf.previous': 'Previous page',
  'pdf.next': 'Next page',
  'pdf.zoom': 'Zoom',
  'pdf.fit': 'Fit width',
  'pdf.failed': 'PDF.js could not show this PDF: {reason}',
  'download.pdf': 'Download PDF',
  'download.xml': 'Download XML',
  'download.word': 'Download Word',
  'word.none': 'No Word file: {reason}',
  'word.failed': 'the writer failed: {reason}',
} as const

export type StudioMessage = keyof typeof EN

/** One language's words: a message for every one English has, and no other. */
export type StudioWords = { readonly [M in StudioMessage]: string }
