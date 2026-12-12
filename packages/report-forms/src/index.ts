/**
 * Formancy Report's formancy form bridge: a report's data read from a
 * formancy form's submissions, against the exact form version that
 * collected each, as the host hands them over (0042); a report generated
 * from a form version, a first draft whose notes list what it left out
 * (0045); and a review of a new form version for a report, whose
 * resolutions are report-core commands as data (0048); a form's signature
 * and photos read as images of the header, a drawn mark as the drawing of
 * its strokes and each photo from the bytes the host hands over (0070). No
 * framework, no Node, no network: the bridge fetches nothing.
 */
export { FORMS_ERROR_CODES, MAX_FORMS_ERRORS } from './errors.js'
export type { FormsError, FormsErrorCode } from './errors.js'
export { generateReport } from './generate.js'
export type { Generated, GenerateNote, GenerateOptions, NoteCode } from './generate.js'
export { MAX_DOCUMENT_DEPTH } from './json.js'
export { KINDS } from './kinds.js'
export type { KindRule, Reading, TypedReading } from './kinds.js'
export { NOTE_CODES } from './notes.js'
export { MAX_EXACT_DIGITS } from './numbers.js'
export { filesToRead, readSubmission, readSubmissions } from './read.js'
export type {
  FileLookup,
  FilesToRead,
  FileToRead,
  ListedSubmission,
  OptionLabels,
  ReadOptions,
  StoredFileRef,
  SubmissionInput,
  SubmissionRead,
  SubmissionsInput,
} from './read.js'
export { reviewFormVersion } from './review.js'
export type { FormReview, ReviewInput, ReviewItem, ReviewStatus } from './review.js'
export { RESOLUTION_KINDS } from './review-resolutions.js'
export type { Resolution, ResolutionKind } from './review-resolutions.js'
export { MAX_SIGNATURE_RATIO, MIN_SIGNATURE_STROKE, SIGNATURE_STROKE } from './signature.js'
