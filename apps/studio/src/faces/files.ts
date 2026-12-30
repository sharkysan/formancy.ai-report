/** The font files a page may be written in, by their names without `.ttf`: a family's four faces, since a text of it may be bold, italic or both. */
export const FACE_FILES = [
  'LiberationSerif-Regular',
  'LiberationSerif-Bold',
  'LiberationSerif-Italic',
  'LiberationSerif-BoldItalic',
  'LiberationSans-Regular',
  'LiberationSans-Bold',
  'LiberationSans-Italic',
  'LiberationSans-BoldItalic',
] as const
export type FaceFile = (typeof FACE_FILES)[number]
