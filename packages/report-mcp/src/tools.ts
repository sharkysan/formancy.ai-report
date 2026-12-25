/**
 * What Formancy Report can be asked by a coding agent, as plain functions
 * from JSON to JSON (0088, after formancy.ai 0056).
 *
 * Apart from the server for the reason formancy's are: a tool that can only
 * be exercised through a transport is one nobody tests properly. Every
 * verdict here is another package's: report-spec's validator decides what a
 * report is, report-core's diagnostics what a render refuses, and its
 * registry and session what an edit does. Nothing here judges a report a
 * second way, so an agent is told what the builder, the validator and a
 * render would say, in the order they would say it, and whether the
 * report is within `MAX_REPORT_BYTES`, the bound a draft's body is held
 * to. What a save asks of the server's own state is the server's: that the
 * report's id is the template's, that every image it declares is kept
 * there, and that it maps no font (0049).
 *
 * None of these needs a server, a file or the network: each is a function
 * of its arguments, and the report an agent works on is the one it hands
 * over, which nothing here keeps.
 */
import { describeCommands, diagnoseByLanguage, inPaymentPart, openReportSession, reportFacts } from '@formancy/report-core'
import type { CommandDescriptor, Diagnostic, DiagnosticCode, MissingWord, Refusal } from '@formancy/report-core'
import { MAX_REPORT_BYTES, reportHash, validateReport } from '@formancy/report-spec'
import type { ReportDefinition, ReportError } from '@formancy/report-spec'

/** A tool's answer: whether there is nothing to fix, one or two sentences for the model, and the part an agent acts on, which every tool gives. */
export interface ToolResult {
  /** False means the agent has something to fix before going on, or was refused. */
  readonly ok: boolean
  /**
   * True where the tool did what it was asked though `ok` is false: an
   * edit applied whose report is past `MAX_REPORT_BYTES`. Its answer is
   * the report the agent carries on from, so it is no call that ended in an
   * error, which the protocol's `isError` says (0088, 2026-11-27).
   */
  readonly applied?: true
  readonly summary: string
  readonly data: unknown
}

/** A diagnostic as an agent is told it: its English sentence, and not the same again as data, which an editor writes its own language from (0115). */
type Told = Omit<Diagnostic, 'sentence'>

const told = (found: readonly Diagnostic[]): readonly Told[] => found.map(({ sentence: _sentence, ...diagnostic }) => diagnostic)

/** What a report the validator accepts is told: its hash, its size against the draft's bound, its own diagnostics, and each declared language's. */
export interface Verdict {
  readonly valid: true
  /** `reportHash` of the report: what an edit's `expectedHash` names. */
  readonly hash: string
  /**
   * The report's bytes as report-spec measures `MAX_REPORT_BYTES`, and the
   * bound; past it, `code` names the refusal a save gives a body that
   * large, before anything reads it (0049).
   */
  readonly size: { readonly bytes: number; readonly max: number; readonly code?: 'report-too-large' }
  /** The report's own diagnostics: an error here refuses every render. */
  readonly diagnostics: readonly Told[]
  /** Each language the report's translations declare, in their order: an error here refuses a render in that language alone. */
  readonly languages: readonly LanguageVerdict[]
}

/** A declared language's verdict: its diagnostics, and of what it lacks, what a person writes and no agent translates. */
export interface LanguageVerdict {
  readonly locale: string
  readonly diagnostics: readonly Told[]
  /**
   * Each word or expression the language lacks, among its `word-missing`,
   * that is a person's to write by report-core's `missingWords`, the rule
   * report-ai's request reads too (0085): one of the payment part's,
   * printed on the QR-bill's slip and encoded in the code a bank reads, or
   * one beside an account the page prints (0131), and never an agent's to
   * translate (0039, 0048; 0088, 2026-11-28). An e-invoice's texts are no words.
   */
  readonly forPerson: readonly MissingWord[]
}

/**
 * What the protocol carries of an answer, in both its readings: the text a
 * model reads, the summary and the data's JSON with no indentation, and the
 * structure a client parses (formancy.ai 0112) -- a refusal `isError`, an
 * edit applied never (0088, 2026-11-27). `server.ts` answers every tool
 * with it, and a bound on what an answer may cost, as the SDK sends it,
 * measures it.
 */
export function asSent({ ok, applied, summary, data }: ToolResult): {
  content: { type: 'text'; text: string }[]
  structuredContent: Record<string, unknown>
  isError?: boolean
} {
  return {
    content: [{ type: 'text', text: `${summary}\n\n${JSON.stringify(data)}` }],
    structuredContent: { ok, summary, data },
    ...(ok || applied === true ? {} : { isError: true }),
  }
}

/** How many of `found` are errors, and how many warnings, in words. */
function counted(found: readonly Told[]): string {
  const errors = found.filter(({ severity }) => severity === 'error').length
  return `${plural(errors, 'error')} and ${plural(found.length - errors, 'warning')}`
}

/** `count` and `noun`, in the plural but for one. */
export const plural = (count: number, noun: string): string => `${String(count)} ${noun}${count === 1 ? '' : 's'}`

const hasError = (found: readonly Told[]): boolean => found.some(({ severity }) => severity === 'error')

/** The UTF-8 length of `report`'s JSON: how report-spec states `MAX_REPORT_BYTES` is measured, and what a server counts of a draft's body. */
export const bytesOf = (report: unknown): number => new TextEncoder().encode(JSON.stringify(report)).byteLength

/**
 * The most bytes the data of an answer that is no report may have as JSON
 * -- a render check's lines, a translation's proposal; missing_words is
 * refused for no size, its answer report-ai's request and what the format
 * bounds beside it -- measured as
 * `bytesOf` measures a report: the bound the report itself is
 * held to, so that such data is no larger than the largest report an agent
 * may send, though a client may show it twice, as the text and as the
 * structure, as it does an edit's report (0088, 0089). Past it the answer
 * is refused whole, and nothing of it is cut.
 */
export const MAX_ANSWER_BYTES = MAX_REPORT_BYTES

/** Whether `verdict`'s report is past the bound a draft is held to. */
const tooLarge = (verdict: Verdict): boolean => verdict.size.code !== undefined

/** The bound in a sentence, where `verdict`'s report is past it. */
const sizeSaid = (verdict: Verdict): string =>
  `It is ${String(verdict.size.bytes)} bytes as JSON, past MAX_REPORT_BYTES, ${String(verdict.size.max)}: a save refuses it as report-too-large before reading it.`

/**
 * `report`'s diagnostics, split as a render judges them, by report-core's
 * `diagnoseByLanguage`: the report's own, and each declared language's
 * with what it lacks, from one diagnosis of the report, so nothing is
 * diagnosed twice -- asked of `missingWords` once a language, the verdict
 * diagnosed the report again for each, 76 to 92 % more on a starter in
 * twenty-three languages, measured (0088, 2026-11-28).
 */
function verdictOf(report: ReportDefinition): Verdict {
  const { diagnostics, languages } = diagnoseByLanguage(report)
  const bytes = bytesOf(report)
  return {
    valid: true,
    hash: reportHash(report),
    size: { bytes, max: MAX_REPORT_BYTES, ...(bytes > MAX_REPORT_BYTES ? { code: 'report-too-large' as const } : {}) },
    diagnostics: told(diagnostics),
    languages: languages.map(({ locale, diagnostics: found, missing }) => ({ locale, diagnostics: told(found), forPerson: missing.forPerson })),
  }
}

/** What the validator refused, as an answer: the errors, in its order, each with its code, its JSON Pointer and its sentence. */
export function invalid(errors: readonly ReportError[], what: string): ToolResult {
  return {
    ok: false,
    summary: `${what} is not a report this version reads: the validator gives ${plural(errors.length, 'error')}, and a save refuses it until each is fixed. Fix them in order, by each error's path.`,
    data: { valid: false, errors },
  }
}

/** The verdict in a sentence: the report's own counts, then each language's. */
function saidOf(verdict: Verdict): string {
  const languages = verdict.languages.map(({ locale, diagnostics }) => `in ${locale}, ${counted(diagnostics)}, an error refusing a render in ${locale} alone`)
  return [`${counted(verdict.diagnostics)} of its own, an error refusing every render`, ...languages].join('; ')
}

/**
 * Everything the format allows, and the traps, so a model need not guess:
 * without it a model writes a float where the format holds a decimal's
 * digits, a second detail dataset, or a translation keyed by a name it
 * invented, and spends a turn on each refusal. Report-core's facts, read
 * from the format's constants.
 */
export function describeFormat(): ToolResult {
  const facts = reportFacts()
  return {
    ok: true,
    summary:
      `Formancy Report reads reportSpecVersion "${facts.reportSpecVersion}", the draft. A component kind, a field type or a name ` +
      'an expression reads that is not listed here does not exist, whatever other report writers call it; read the notes before writing.',
    data: facts,
  }
}

/**
 * A report judged as the validator and a render judge it, without saving
 * or rendering anything: the validator, whose errors a save refuses; the
 * draft's bound, `MAX_REPORT_BYTES`; then the report's own diagnostics,
 * whose errors refuse every render; then each declared language's, whose
 * errors refuse a render in that language. A later list means nothing of a
 * report an earlier one refused, so a report the validator refuses is
 * answered with its errors alone.
 */
export function checkReport(report: unknown): ToolResult {
  return judged(report).result
}

/** `report` judged as `checkReport` judges it, with the report the validator returned and its verdict where it accepted it. */
function judged(report: unknown): { readonly result: ToolResult; readonly accepted?: { readonly report: ReportDefinition; readonly verdict: Verdict } } {
  const validation = validateReport(report)
  if (!validation.valid) return { result: invalid(validation.errors, 'The document') }
  const verdict = verdictOf(validation.report)
  const renders = !hasError(verdict.diagnostics) && verdict.languages.every(({ diagnostics }) => !hasError(diagnostics))
  const said = `${renders ? 'Valid, and nothing refuses a render' : 'Valid, but a render is refused'}: ${saidOf(verdict)}.`
  return {
    result: { ok: renders && !tooLarge(verdict), summary: tooLarge(verdict) ? `${sizeSaid(verdict)} ${said}` : said, data: verdict },
    accepted: { report: validation.report, verdict },
  }
}

/** Where the e-invoice's terms stand in a report's JSON, under the definition's own key: a person's to write, as the payment part is (0044). */
const E_INVOICE = `/${'eInvoice' satisfies keyof ReportDefinition}/`

/** The diagnostics report-core names for an e-invoice, by the prefix every one of their codes has. */
type EInvoiceCode = Extract<DiagnosticCode, `e-invoice-${string}`>

/**
 * Whose work fixes each diagnostic report-core names for an e-invoice,
 * wherever it stands (#116's review, N16, and #120's review, N5): the page's, `page`, which
 * the agent writes, or a term's, `term`, which a person writes, and which
 * a refused save names for the person; every one today is the page's. `e-invoice-total-unprinted` stands at
 * `/eInvoice` for the invoice's own totals and under `/eInvoice/vat/` for
 * a category's, and is fixed by printing the total; `e-invoice-format-differs`
 * stands at the run that prints it otherwise. Typed over every such code,
 * so a code report-core adds does not compile here until somebody says
 * whose it is, and exported for the guard that enumerates them.
 */
export const E_INVOICE_DIAGNOSTICS: { readonly [C in EInvoiceCode]: 'page' | 'term' } = {
  'e-invoice-total-unprinted': 'page',
  'e-invoice-format-differs': 'page',
}

/** Whether `code` is one of the e-invoice's that the page fixes, by the table above, and never by its key's lookup on any object. */
const ofThePage = (code: DiagnosticCode): boolean => Object.hasOwn(E_INVOICE_DIAGNOSTICS, code) && E_INVOICE_DIAGNOSTICS[code as EInvoiceCode] === 'page'

/** Whether `found`, a diagnostic of the report's own, is an error a person fixes: one in the payment part, or at one of the e-invoice's terms. */
const forAPerson = ({ severity, code, path }: Told): boolean =>
  severity === 'error' && (inPaymentPart(path) || (path.startsWith(E_INVOICE) && !ofThePage(code)))

/** The diagnostic a language gives for each word it lacks: an error of a draft being translated, which a save takes. */
const WORD_MISSING = 'word-missing' satisfies DiagnosticCode

/** A declared language a report saved still lacks words in: how many `word-missing` it gives, and of them, those a person writes. */
export interface Lacking {
  readonly locale: string
  readonly missing: number
  readonly forPerson: readonly MissingWord[]
}

/**
 * `report` judged for a save (0088, after #116's review): a draft is
 * unfinished by nature, so it is refused, with `checkReport`'s answer, only
 * for what an agent can and should fix before saving -- the validator's
 * errors, the size bound, an error of the report's own, and a declared
 * language's error other than a word it lacks, as `translation-differs`.
 * A word missing refuses that language's render and no save, as a builder
 * and the server hold a report being translated (0063): gated on it, an
 * agent that left a person's words to a person, as it is told to,
 * could never save. A refusal names, as `personErrors`, the errors of the
 * report's own a person fixes -- `forAPerson`'s -- apart from a language's
 * `forPerson`, the words a person writes, which a save takes (#116's
 * review, N17). Otherwise the report the validator returned, and each
 * language that still lacks words, with those a person writes.
 */
export function judgedForSave(
  report: unknown,
): { readonly refused: ToolResult; readonly personErrors: readonly Told[] } | { readonly report: ReportDefinition; readonly lacking: readonly Lacking[] } {
  const { result, accepted } = judged(report)
  if (accepted === undefined) return { refused: result, personErrors: [] }
  const { verdict } = accepted
  const toFix =
    tooLarge(verdict) ||
    hasError(verdict.diagnostics) ||
    verdict.languages.some(({ diagnostics }) => diagnostics.some(({ severity, code }) => severity === 'error' && code !== WORD_MISSING))
  if (toFix) return { refused: result, personErrors: verdict.diagnostics.filter(forAPerson) }
  const lacking = verdict.languages.flatMap(({ locale, diagnostics, forPerson }) => {
    const missing = diagnostics.filter(({ code }) => code === WORD_MISSING).length
    return missing === 0 ? [] : [{ locale, missing, forPerson }]
  })
  return { report: accepted.report, lacking }
}

/** Every command report-core has, as the data a descriptor is, by its registry. */
export function listCommands(): ToolResult {
  const described = describeCommands()
  return {
    ok: true,
    summary:
      `${plural(described.commands.length, 'command')}, each written as { "command": name, "args": [...] }, its arguments after the report. ` +
      `apply_commands runs a list of at most ${String(described.maxBatchCommands)} as one edit; a batch inside it is refused. ` +
      'A command in partCommands may change whom a payment reaches: say so to the person before the report is used.',
    data: described,
  }
}

/**
 * A refusal as an answer: its code, its sentence, its place and the
 * validator's errors where it has them, and the hash of the report as
 * given -- but for a stale edit, whose obvious retry with that hash would
 * disarm the check without the agent reading the report again: it is told
 * to validate the report it means to edit instead.
 */
function refused(refusal: Refusal, hash: string): ToolResult {
  const { ok: _ok, ...reason } = refusal
  const said = `Refused, ${refusal.code}: ${refusal.message}. Nothing was applied: the report is as it was given.`
  if (refusal.code === 'stale-document')
    return {
      ok: false,
      summary: `${said} Call validate_report on the report you mean to edit, and write the commands against it and the hash it answers.`,
      data: { refusal: reason },
    }
  return { ok: false, summary: said, data: { refusal: reason, hash } }
}

/**
 * Commands applied to a report as one edit, through the builder's own
 * path: a session opened on the report, and the commands as one batch,
 * each step checked by the registry before it runs, the result validated
 * once, and a stale `expectedHash` refused before anything runs. A
 * refusal changes nothing; the new report is answered with its hash and
 * its verdict, so that the next edit can name the hash of the report it
 * was made against. An edit applied is `ok` though the report it made has
 * a diagnostic error -- a language just added lacks every word until the
 * next edit -- but not where the report is past `MAX_REPORT_BYTES`, which
 * no save takes and only another edit can bring back within it. That
 * answer is `applied`, and no error: the edit was made, and the report it
 * made is the one to edit next.
 */
export function applyCommands(report: unknown, commands: readonly unknown[], expectedHash?: string): ToolResult {
  const opening = openReportSession(report)
  if (!opening.ok) return invalid(opening.errors, 'The report given')
  const { session } = opening
  const before = session.revision()
  // A descriptor read from JSON is the registry's to judge; the batch checks every step before it runs one.
  const descriptor = { command: 'batch', args: [commands] } as unknown as CommandDescriptor
  const outcome = session.apply(descriptor, { label: 'apply_commands', ...(expectedHash === undefined ? {} : { expectedHash }) })
  if (!outcome.ok) return refused(outcome, session.hash())
  const changed = session.revision() !== before
  const verdict = verdictOf(session.document())
  const applied = changed
    ? `Applied ${plural(commands.length, 'command')} as one edit. The report now has ${saidOf(verdict)}.`
    : `The ${plural(commands.length, 'command')} changed nothing: the report is as it was given, with ${saidOf(verdict)}.`
  return {
    ok: !tooLarge(verdict),
    ...(tooLarge(verdict) ? { applied: true as const } : {}),
    summary: tooLarge(verdict) ? `${applied} ${sizeSaid(verdict)}` : applied,
    data: { changed, report: session.document(), ...verdict },
  }
}
