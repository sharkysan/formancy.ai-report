/**
 * The editor's words about a report's styles, in English: the list after
 * the languages, where a style is used, and what adding, changing,
 * renaming and removing one says (0156). A part of text-en.ts's catalogue.
 */
export const STYLES_EN = {
  'styles.heading': 'Styles',
  'styles.page': 'From Change, for one text',
  'styles.item': '{name}, used in {count} places',
  'styles.used': 'Used in {count} places',
  'field.styleName': 'Name',
  'field.styleFont': 'Font',
  'field.styleBold': 'Bold',
  'field.styleItalic': 'Italic',
  'field.styleReplacement': 'What should stand there?',
  'option.noFont': 'None',
  'option.noAlign': 'None',
  'action.addStyle': 'Add style',
  'action.changeStyle': 'Change {name}',
  'action.closeStyle': 'Close {name}',
  'action.removeStyle': 'Delete {name}',
  'action.replaceStyle': 'Replace',
  'action.cancelReplace': 'Cancel',
  'action.styleUse': '{name}',
  'history.addStyle': 'Add style',
  'history.changeStyle': 'Change style',
  'history.renameStyle': 'Rename style',
  'history.removeStyle': 'Delete style',
  'status.styleAdded': 'Added the style {name}.',
  'status.styleRenamed': 'Renamed the style to {name}.',
  'status.styleRemoved': 'Deleted the style {name}.',
  'status.styleUsed': '{name} is used in {count} places. Nothing is deleted silently.',
  'status.stylesFull': 'The report already holds every style it may: change one instead.',
} as const
