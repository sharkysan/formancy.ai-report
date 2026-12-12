/**
 * A report's data, read from a formancy form's submissions against the
 * exact version that collected each, as the host hands them over (0042).
 *
 * The host hands over documents and the bridge fetches nothing: the form
 * version and the submission it answered for a report of one submission,
 * its answers in the header and one repeater's rows in the detail; or the
 * versions and the submissions, each with its version's hash, for a report
 * of one row per submission. Everything that can be refused without an
 * answer is refused first -- the report, the input's shape, each id, each
 * version through upstream's validator and its hash computed here, each
 * field the report reads against each version -- and an answer is read
 * only then. A refusal anywhere hands over nothing.
 *
 * The data is `host-captured`: a stored submission is one document written
 * at one moment. Its source names each submission with the form's id and
 * the hash of the version that collected it (0041), and the locale its
 * labels were read in where that is a translation's (0063). Whether each
 * value fits its field is held here by the runtime's own reading of a
 * value, at the answer's path, and again by the runtime when it resolves.
 *
 * A header's photos are read last, once every other answer is: each stored
 * file a field reads is asked of the host's lookup, read, and held among
 * the read's images with the mark a signature drew, which the result's
 * `images` answers the runtime (0070). `filesToRead` names those files
 * before the read, so that a host fetches only them.
 */
import { isSubmissionId, MAX_DETAIL_ROWS, SUBMISSION_ID_SYNTAX } from '@formancy/report-runtime'
import type { AssetResolver, FormSource, FormSubmission, ReportData } from '@formancy/report-runtime'
import { declaredLocales, isSchemaHash, renderLocale, validateReport } from '@formancy/report-spec'
import type { DatasetContract, DatasetRole, Datasets, ReportDefinition } from '@formancy/report-spec'
import { answerOf, PendingPhoto, readAnswers, rowsAt } from './answers.js'
import type { AnswerContext, AnswerRecord, OptionLabels } from './answers.js'
import { at, Findings } from './errors.js'
import type { FormsError } from './errors.js'
import { readPhoto, ReadImages } from './files.js'
import type { FileLookup, StoredFileRef } from './files.js'
import { readList, readParts } from './json.js'
import { planField, planRepeater, repeaterIn } from './kinds.js'
import type { FieldPlan } from './kinds.js'
import { readVersion } from './version.js'
import type { Scope, Version } from './version.js'

export type { OptionLabels } from './answers.js'
export type { FileLookup, StoredFileRef } from './files.js'

/** One submission and the form version it answered, for a report of one submission. */
export interface SubmissionInput {
  /** The form version that collected the submission, as the host keeps it: validated and hashed here. */
  readonly form: unknown
  /** The version's `schemaHash` as the host has it, where it has one: refused unless it is the hash of `form`. */
  readonly formHash?: string
  readonly submission: {
    /** Its id, as the host names it; formancy's server makes a UUID. */
    readonly id: string
    /** Its answers, as formancy's engine stored them. */
    readonly data: unknown
  }
}

/** A submission of a report of many, with the hash of the version that collected it, by which it is paired with one of the forms. */
export interface ListedSubmission {
  readonly id: string
  readonly formHash: string
  readonly data: unknown
}

/** Submissions for a report of one row per submission, and every version they answered. */
export interface SubmissionsInput {
  readonly forms: readonly unknown[]
  readonly submissions: readonly ListedSubmission[]
  /** Whether these are every submission the report is of: the host's statement, which a final render holds it to. */
  readonly complete: boolean
}

export interface ReadOptions {
  /** The labels of a choice's options that a deployment resolves (`optionsSource`), in the locale the read names. */
  readonly labels?: OptionLabels
  /**
   * The locale a choice's labels are read in: the one a render of the
   * data will name, the report's own when absent, or one its translations
   * declare, exactly, as the runtime holds a render to (report-spec's
   * `renderLocale`). Data read in a translation's locale names it in its
   * source, and data read in the report's own names none (0063).
   */
  readonly locale?: string
  /**
   * The host's lookup of a stored file's bytes, for the photos the header
   * reads (0070): asked once for each field whose place holds a file, after
   * every other answer is read, with the file as the submission stores it.
   * Without it, a photo the header reads refuses the read as `missing-file`.
   */
  readonly files?: FileLookup
}

/**
 * What a read gives: the data, and `images`, a lookup of the runtime's
 * shape that answers exactly the images the read returned -- each photo
 * and drawn mark, by its asset and its digest -- and nothing else, which a
 * host asks before its own approved assets (0070); or every reason it was
 * not read.
 */
export type SubmissionRead =
  { readonly ok: true; readonly data: ReportData; readonly images: AssetResolver } | { readonly ok: false; readonly errors: readonly FormsError[] }

/** A stored file a read of the header asks the host for: the field that reads it, its place, `1` the first, and the file as the lookup is given it. */
export interface FileToRead {
  readonly field: string
  readonly place: number
  readonly file: StoredFileRef
}

/** The stored files a read asks the host for, or every reason the read would be refused before it asks. */
export type FilesToRead = { readonly ok: true; readonly files: readonly FileToRead[] } | { readonly ok: false; readonly errors: readonly FormsError[] }

const refused = (f: Findings): { readonly ok: false; readonly errors: readonly FormsError[] } => ({ ok: false, errors: f.errors() })

/** The locale a read of `report` names its labels in, the report's own where it names none; undefined after reporting one the report is not written in. */
function readLocale(f: Findings, report: ReportDefinition, requested: unknown): string | undefined {
  const choice = requested === undefined || typeof requested === 'string' ? renderLocale(report, requested) : undefined
  if (choice?.ok === true) return choice.locale
  f.report(
    '/options/locale',
    'undeclared-locale',
    `labels are read in a locale the report is written in, which a render of the data names: ${declaredLocales(report).join(', ')}, and never a near one`,
  )
  return undefined
}

/** The source of data read from `submissions` in `locale`: naming the locale only where it is not the report's own, `own`, so that one source has one spelling. */
const sourceOf = (submissions: readonly FormSubmission[], locale: string, own: string): FormSource => ({
  provider: 'formancy-form',
  submissions,
  ...(locale === own ? {} : { locale }),
})

/** Reports a submission id that is not one a source names, or one named before. */
function checkId(f: Findings, id: unknown, path: string, seen: Set<string>): void {
  if (!isSubmissionId(id)) f.report(path, 'invalid-submission', `a submission's id: ${SUBMISSION_ID_SYNTAX}; never a name, an address or an answer`)
  else if (seen.has(id)) f.report(path, 'invalid-submission', 'an earlier submission has this id: each is read, and named in the manifest, once')
  else seen.add(id)
}

/**
 * How each field of `contract` is read in `version`, from `scope`;
 * undefined where one cannot be. An image is named by its field's place
 * in the dataset, `form-image-1` the first field's: a field's id may hold
 * what an asset's id may not.
 */
function planFields(
  f: Findings,
  version: Version,
  scope: Scope,
  contract: DatasetContract,
  role: DatasetRole,
  inRows?: string,
): readonly FieldPlan[] | undefined {
  const plans = contract.fields.map((field, index) => {
    const plan = planField(f, version, scope, field, `/datasets/${role}/fields/${index}/form`, inRows, role)
    return plan !== undefined && 'keys' in plan && field.type === 'image' ? { ...plan, asset: `form-image-${index + 1}` } : plan
  })
  return plans.every((plan) => plan !== undefined) ? plans : undefined
}

/** A field's value, defined rather than assigned, so that no field id reaches a setter an object inherits. */
const define = (record: Record<string, unknown>, id: string, value: unknown): void => {
  Object.defineProperty(record, id, { value, enumerable: true, writable: true, configurable: true })
}

/** A photo a record's field reads, whose bytes are asked of the host once every answer is read. */
interface Pending {
  readonly id: string
  readonly asset: string
  readonly photo: PendingPhoto
}

/** One record of the report's data: each field read as its plan says, by its id, nothing else; each photo it reads listed in `pending`, where one is given. */
function recordOf(f: Findings, plans: readonly FieldPlan[], answers: AnswerRecord, context: AnswerContext, pending?: Pending[]): Record<string, unknown> {
  const record: Record<string, unknown> = {}
  for (const plan of plans) {
    const value = answerOf(f, plan, answers, context)
    if (value instanceof PendingPhoto) pending?.push({ id: plan.field.id, asset: (plan as { readonly asset: string }).asset, photo: value })
    else if (value !== undefined) define(record, plan.field.id, value)
  }
  return record
}

/** Each photo of `pending`, read from the host's bytes and held among `images`, its value defined in `record`; every reason one was not reported. */
function readPhotos(f: Findings, pending: readonly Pending[], record: Record<string, unknown>, images: ReadImages, lookup: FileLookup | undefined): void {
  for (const { id, asset, photo } of pending) {
    if (f.full) break
    const read = readPhoto(lookup, photo.file)
    if (read.ok) define(record, id, images.add(asset, read.mediaType, read.bytes))
    else f.report(photo.path, read.code, `${id}: the photo at place ${photo.place} ${read.why}`)
  }
}

/** Whether `datasets` are read from a form, as a report of one submission reads them; reported where not. */
function readsOneSubmission(f: Findings, datasets: Datasets): boolean {
  if (datasets.detail?.form?.kind === 'submissions') {
    f.report('/datasets/detail/form', 'unbound-report', 'a report of one row per submission is read by readSubmissions, from every submission it lists')
    return false
  }
  if (datasets.header?.form === undefined && datasets.detail?.form === undefined) {
    f.report('/datasets', 'unbound-report', 'the report reads no dataset from a form, so a submission would fill nothing it asked for')
    return false
  }
  return true
}

/** A submission ready to read: its answers walked, each field the report reads planned against the version that collected it. */
interface Prepared {
  readonly report: ReportDefinition
  readonly locale: string
  readonly id: string
  readonly version: Version
  readonly answers: AnswerRecord
  readonly header: readonly FieldPlan[] | undefined
  readonly detail: readonly FieldPlan[] | undefined
  readonly repeater: readonly string[] | undefined
}

/** `input` read up to its answers, against `report`, or undefined after reporting every reason it cannot be read. */
function prepare(f: Findings, report: ReportDefinition, input: SubmissionInput, requested: string | undefined): Prepared | undefined {
  const checked = validateReport(report)
  if (!checked.valid) {
    f.report('', 'invalid-report', 'report-spec refuses this report; validateReport says why')
    return undefined
  }
  const { datasets } = checked.report
  const locale = readLocale(f, checked.report, requested)
  if (locale === undefined || !readsOneSubmission(f, datasets)) return undefined
  const parts = readParts(f, input, '', ['form', 'submission'], ['formHash'])
  const submission = parts?.has('submission') === true ? readParts(f, parts.get('submission'), '/submission', ['id', 'data']) : undefined
  const id = submission?.get('id')
  if (submission?.has('id') === true) checkId(f, id, '/submission/id', new Set())
  if (!f.empty || parts === undefined || submission === undefined) return undefined
  const version = readVersion(f, parts.get('form'), '/form')
  if (version === undefined) return undefined
  if (parts.has('formHash') && parts.get('formHash') !== version.hash) {
    const given = isSchemaHash(parts.get('formHash')) ? 'the hash of another version' : 'no schemaHash'
    f.report(
      '/formHash',
      'hash-mismatch',
      `the host names ${given}, and the form it handed over hashes to ${version.hash}: its record of the version and the version disagree`,
    )
    return undefined
  }
  const header = datasets.header === undefined ? undefined : planFields(f, version, version.answers, datasets.header, 'header')
  const repeaterPath = datasets.detail?.form?.kind === 'repeater' ? repeaterIn(datasets.detail.form, version) : undefined
  const repeater = repeaterPath === undefined ? undefined : planRepeater(f, version, repeaterPath, '/datasets/detail/form/repeater')
  const detail =
    datasets.detail !== undefined && repeaterPath !== undefined && repeater !== undefined
      ? planFields(f, version, repeater.rows, datasets.detail, 'detail', repeaterPath)
      : undefined
  if (!f.empty) return undefined
  const answers = readAnswers(f, version, version.answers, submission.get('data'), '/submission/data')
  if (answers === undefined) return undefined
  return { report: checked.report, locale, id: id as string, version, answers, header, detail, repeater: repeater?.keys }
}

/**
 * The data `report` renders from, read from one submission against the
 * form version that collected it, or every reason it was not: its answers
 * in the header, the rows of the repeater the detail reads in the detail,
 * and the header's photos from the bytes the host's lookup hands over.
 */
export function readSubmission(report: ReportDefinition, input: SubmissionInput, options: ReadOptions = {}): SubmissionRead {
  const f = new Findings()
  const ready = prepare(f, report, input, options.locale)
  if (ready === undefined) return refused(f)
  const { version, locale, header, detail, answers } = ready
  const images = new ReadImages()
  const context: AnswerContext = { version, locale, labels: options.labels, images }
  const pending: Pending[] = []
  const headerRecord = header === undefined ? undefined : recordOf(f, header, answers, context, pending)
  const rows =
    detail === undefined || ready.repeater === undefined ? undefined : rowsAt(answers, ready.repeater).map((row) => recordOf(f, detail, row, context))
  // The host's bytes are asked for last, and only of a read nothing else refused.
  if (f.empty && headerRecord !== undefined) readPhotos(f, pending, headerRecord, images, options.files)
  if (!f.empty) return refused(f)
  const source: FormSubmission = { id: ready.id, form: version.id, formHash: version.hash }
  return {
    ok: true,
    data: {
      ...(headerRecord === undefined ? {} : { header: headerRecord }),
      ...(rows === undefined ? {} : { detail: rows }),
      completeness: { complete: true, captured: rows?.length ?? 0 },
      consistency: 'host-captured',
      source: sourceOf([source], locale, ready.report.locale),
    },
    images: images.lookup,
  }
}

/**
 * The stored files a read of `input` asks the host's lookup for, by the
 * field and the place that reads each, so that a host fetches those and no
 * other before it reads (0070): the header's alone, since no component
 * prints a row's photo. What refuses the read before it reads an answer
 * refuses this too, as does an answer of the files' fields; a read refused
 * for another answer asks for none of them.
 */
export function filesToRead(report: ReportDefinition, input: SubmissionInput): FilesToRead {
  const f = new Findings()
  const ready = prepare(f, report, input, undefined)
  if (ready === undefined) return refused(f)
  const context: AnswerContext = { version: ready.version, locale: ready.locale, labels: undefined, images: new ReadImages() }
  const photos = (ready.header ?? []).filter((plan) => 'keys' in plan && plan.as === 'photo')
  const pending: Pending[] = []
  recordOf(f, photos, ready.answers, context, pending)
  if (!f.empty) return refused(f)
  return { ok: true, files: pending.map(({ id, photo }) => ({ field: id, place: photo.place, file: photo.file })) }
}

/** The versions handed over, by the hash computed of each; undefined after reporting why one is no version. */
function readVersions(f: Findings, forms: readonly unknown[]): ReadonlyMap<string, Version> | undefined {
  const versions = new Map<string, Version>()
  for (const [index, form] of forms.entries()) {
    if (f.full) break
    const version = readVersion(f, form, `/forms/${index}`)
    if (version !== undefined) versions.set(version.hash, version)
  }
  return f.empty ? versions : undefined
}

/** One listed submission paired with its version, or undefined after reporting why not. */
function readListed(
  f: Findings,
  raw: unknown,
  path: string,
  versions: ReadonlyMap<string, Version>,
  seen: Set<string>,
): { readonly id: string; readonly version: Version; readonly data: unknown } | undefined {
  const parts = readParts(f, raw, path, ['id', 'formHash', 'data'])
  if (parts === undefined) return undefined
  if (parts.has('id')) checkId(f, parts.get('id'), at(path, 'id'), seen)
  const hash = parts.get('formHash')
  const version = typeof hash === 'string' ? versions.get(hash) : undefined
  if (parts.has('formHash') && version === undefined) {
    f.report(
      at(path, 'formHash'),
      'hash-mismatch',
      'the submission names a version none of the forms handed over hashes to: each is read against the version that collected it, and this one has none',
    )
  }
  return version === undefined ? undefined : { id: parts.get('id') as string, version, data: parts.get('data') }
}

/**
 * The data `report` renders from, one row per submission, each read
 * against the version its hash names among `forms`, or every reason it
 * was not. Whether they are every submission is the host's to say.
 */
export function readSubmissions(report: ReportDefinition, input: SubmissionsInput, options: ReadOptions = {}): SubmissionRead {
  const f = new Findings()
  const checked = validateReport(report)
  if (!checked.valid) return { ok: false, errors: [{ path: '', code: 'invalid-report', message: 'report-spec refuses this report; validateReport says why' }] }
  const { datasets } = checked.report
  const locale = readLocale(f, checked.report, options.locale)
  if (locale === undefined) return refused(f)
  const contract = datasets.detail
  if (contract?.form?.kind !== 'submissions') {
    f.report(
      '/datasets/detail',
      'unbound-report',
      'readSubmissions reads a report whose detail is one row per submission; a report of one submission is read by readSubmission',
    )
    return refused(f)
  }
  const parts = readParts(f, input, '', ['forms', 'submissions', 'complete'])
  if (parts === undefined) return refused(f)
  const complete = parts.get('complete')
  if (parts.has('complete') && typeof complete !== 'boolean')
    f.report('/complete', 'invalid-input', 'complete is true or false: whether these are every submission the report is of')
  const lists = (['forms', 'submissions'] as const).map((name) => {
    const list = parts.has(name) ? readList(parts.get(name), `/${name}`, MAX_DETAIL_ROWS) : undefined
    if (list !== undefined && !list.ok)
      f.report(list.path, list.tooMany === true ? 'too-many-rows' : list.wrongType === true ? 'invalid-input' : 'not-data', list.message)
    return list?.ok === true ? list.value : undefined
  })
  const [forms, listed] = lists
  // A source names at least one submission (0041): data of none is refused here, where the host handed the list over, and not by the runtime at a path the host never wrote.
  if (listed?.length === 0)
    f.report(
      '/submissions',
      'invalid-input',
      'a report of one row per submission reads at least one: its source names each submission it was read from, and a list of none names nothing (0041)',
    )
  if (!f.empty || forms === undefined || listed === undefined) return refused(f)
  const versions = readVersions(f, forms)
  if (versions === undefined) return refused(f)
  const seen = new Set<string>()
  const submissions = listed.flatMap((raw, index) => readListed(f, raw, `/submissions/${index}`, versions, seen) ?? [])
  // Each version's plan once, in the order the submissions meet them.
  const plans = new Map<string, readonly FieldPlan[] | undefined>()
  for (const { version } of submissions) if (!plans.has(version.hash)) plans.set(version.hash, planFields(f, version, version.answers, contract, 'detail'))
  // A row holds no image (0070), so no read of one per submission returns any.
  const images = new ReadImages()
  // Nothing was reported, so every submission listed was paired, and each
  // stands at its own index.
  if (!f.empty) return refused(f)
  const rows: Record<string, unknown>[] = []
  for (const [index, { version, data }] of submissions.entries()) {
    if (f.full) break
    const answers = readAnswers(f, version, version.answers, data, `/submissions/${index}/data`)
    if (answers !== undefined) rows.push(recordOf(f, plans.get(version.hash) ?? [], answers, { version, locale, labels: options.labels, images }))
  }
  if (!f.empty) return refused(f)
  const named: FormSubmission[] = submissions.map(({ id, version }) => ({ id, form: version.id, formHash: version.hash }))
  return {
    ok: true,
    data: {
      detail: rows,
      completeness: { complete: complete as boolean, captured: rows.length },
      consistency: 'host-captured',
      source: sourceOf(named, locale, checked.report.locale),
    },
    images: images.lookup,
  }
}
