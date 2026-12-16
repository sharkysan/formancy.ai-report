import {
  E_INVOICE_SAMPLES,
  EURO_INVOICE_SAMPLES,
  INVOICE_LANGUAGES,
  INVOICE_SAMPLES,
  SITE_VISIT_REPORT,
  STARTERS,
  XRECHNUNG_SAMPLES,
} from '@formancy/report-corpus'
import { tryEdit } from '@formancy/report-core'
import type { StepDescriptor } from '@formancy/report-core'
import { accountsIn, celLiteralText, reportWords } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'

/**
 * What the change's suites share, and the package never imports: every
 * report the corpus holds, a report that holds an account in every place
 * a string stands, and every account report-spec's detector finds in a
 * value's strings, read as `withheld.ts` reads them. No Node: the
 * package's typecheck reads this file too.
 */

/** Every report the corpus holds, once each, as `report-size.test.ts` holds them to a draft's bound. */
export const CORPUS: ReadonlyMap<string, ReportDefinition> = new Map([
  ...[...STARTERS, ...INVOICE_SAMPLES, ...EURO_INVOICE_SAMPLES, ...E_INVOICE_SAMPLES, ...XRECHNUNG_SAMPLES].map(
    (starter) => [starter.id, starter.report] as const,
  ),
  ['site-visit-report', SITE_VISIT_REPORT],
  [INVOICE_LANGUAGES.id, INVOICE_LANGUAGES],
])

/** A corpus report by its id, failing where the corpus holds none. */
export function corpus(id: string): ReportDefinition {
  const report = CORPUS.get(id)
  if (report === undefined) throw new Error(`the corpus holds no report ${id}`)
  return report
}

/** `report` with `steps` applied, as a session applies a batch, failing where one is refused. */
export function applied(report: ReportDefinition, ...steps: readonly StepDescriptor[]): ReportDefinition {
  const outcome = tryEdit(report, (draft) => {
    for (const step of steps) draft.apply(step)
  })
  if (!outcome.ok) throw new Error(outcome.message)
  return outcome.report
}

/** Accounts whose check digits pass, each written as a person writes one, one for each place `withAccounts` puts one. */
export const IBANS = {
  paragraph: 'CH93 0076 2011 6238 5295 7',
  runs: ['DE89 3704 0044 ', '0532 0130 00'],
  expression: ['GB29 NWBK ', '6016 1331 9268 19'],
  condition: 'NL91ABNA0417164300',
  label: 'AT61 1904 3002 3457 3201',
  identifier: 'be68539007547034',
  default: 'FR14 2004 1010 0505 0001 3M02 606',
  code: 'ES91 2100 0418 4502 0005 1332',
  translation: 'IT60 X054 2811 1010 0000 0123 456',
} as const

/**
 * `report` with an account in every place a string of it stands: a
 * paragraph; two literal runs, a field between them; two literals of an
 * expression run; a condition; a field's label; a component's id; a
 * QR code's content, which a request places alone; a parameter's
 * default, which no request sends; and a word of a language it
 * declares, which none sends either.
 */
export function withAccounts(report: ReportDefinition): ReportDefinition {
  const header = report.datasets.header
  if (header === undefined || header.fields.length === 0) throw new Error(`${report.id} reads no header field to put an account beside`)
  const { id, ...contract } = header.fields[0] as (typeof header.fields)[number]
  const word = (reportWords(report)[0] as { readonly text: string }).text
  return applied(
    report,
    {
      command: 'insertComponent',
      args: [
        { region: 'body', index: 0 },
        { id: 'bank', kind: 'text', content: [{ kind: 'text', text: `IBAN ${IBANS.paragraph}` }] },
      ],
    },
    {
      command: 'insertComponent',
      args: [
        { region: 'body', index: 0 },
        {
          id: 'bank-runs',
          kind: 'text',
          content: [
            { kind: 'text', text: IBANS.runs[0] },
            { kind: 'field', field: { dataset: 'header', field: id } },
            { kind: 'text', text: IBANS.runs[1] },
          ],
        },
      ],
    },
    {
      command: 'insertComponent',
      args: [
        { region: 'body', index: 0 },
        { id: 'bank-expression', kind: 'text', content: [{ kind: 'expression', expression: { cel: `"${IBANS.expression[0]}" + "${IBANS.expression[1]}"` } }] },
      ],
    },
    {
      command: 'insertComponent',
      args: [
        { region: 'body', index: 0 },
        { id: 'bank-condition', kind: 'spacer', height: 4, visibleWhen: { cel: `string(header.${id}) != "${IBANS.condition}"` } },
      ],
    },
    {
      command: 'insertComponent',
      args: [
        { region: 'body', index: 0 },
        { id: IBANS.identifier, kind: 'spacer', height: 4 },
      ],
    },
    {
      command: 'insertComponent',
      args: [
        { region: 'body', index: 0 },
        { id: 'bank-code', kind: 'qrCode', size: 60, errorCorrection: 'M', content: [{ kind: 'text', text: `IBAN ${IBANS.code}` }] },
      ],
    },
    { command: 'putField', args: ['header', id, { ...contract, label: `Konto ${IBANS.label}` }] },
    { command: 'putParameter', args: ['bank', { type: 'string', label: 'Bank', required: false, default: IBANS.default }] },
    { command: 'addLanguage', args: ['fr-CH'] },
    { command: 'translateWord', args: ['fr-CH', word, `${word} ${IBANS.translation}`] },
  )
}

/** Every string `value` holds, its members' names among them, each list of runs as its literal runs and its expression runs' literals print together, and each expression's literals: what the detector reads of it. */
export function textsOf(value: unknown): readonly string[] {
  if (typeof value === 'string') return [value]
  if (Array.isArray(value)) {
    const own = value.map((run: unknown) => {
      if (typeof run !== 'object' || run === null) return ''
      const { kind, text, expression } = run as { readonly kind?: unknown; readonly text?: unknown; readonly expression?: { readonly cel?: unknown } }
      if (kind === 'text' && typeof text === 'string') return text
      return kind === 'expression' && typeof expression?.cel === 'string' ? celLiteralText(expression.cel) : ''
    })
    return [own.join(''), ...value.flatMap(textsOf)]
  }
  if (typeof value !== 'object' || value === null) return []
  const { cel } = value as { readonly cel?: unknown }
  return [...Object.keys(value), ...(typeof cel === 'string' ? [celLiteralText(cel)] : []), ...Object.values(value).flatMap(textsOf)]
}

/** Every account report-spec's detector finds in what `textsOf` reads of `value`. */
export function accountsOf(value: unknown): ReadonlySet<string> {
  return new Set(textsOf(value).flatMap((text) => accountsIn(text)))
}
