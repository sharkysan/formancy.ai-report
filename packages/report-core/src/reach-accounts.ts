/**
 * The accounts a report's words print, for `reach.ts` (0095): an invoice
 * prints the account it is paid into beside its codes, as a line of text,
 * and a change that writes another there redirects whoever pays from the
 * page rather than from a code.
 *
 * An account is found as an IBAN: two letters, two digits, then groups of
 * letters and digits, one white space between two, together from 15 to 34
 * characters, that pass report-spec's own check digits
 * (`checkIbanCheckDigits`, ISO 13616), every such run of a text's groups
 * that does, in any case. Every string the report's components hold is
 * read, an expression's text and a caption among them, and the literal
 * runs of a list of runs joined, since they print as one text; but not a
 * code's members, which `reach.ts` compares as the code's own.
 *
 * Every rendition a render may print is read: the report's own words, and
 * each language it declares, written by report-spec's `writtenIn`, the
 * substitutions `reportIn` prints by (0063), so that an account only a
 * translation prints is found, and a source word edited so that another
 * translation applies, or none, is an account printed otherwise in that
 * language. Not `reportIn` itself, which refuses a language that lacks a
 * word: one a person has yet to finish still holds what it will print.
 *
 * What is not found: an account written with other separators, split by a
 * run that reads the data, assembled by an expression from pieces, or
 * read from a field or a parameter, which the format does not mark as an
 * account.
 */
import { checkIbanCheckDigits, declaredLocales, writtenIn } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'

/** Where an account may start: two letters and two digits, no letter or digit before them. */
const START = /(?<![\p{L}\p{N}])[A-Za-z]{2}\d{2}/gu

/** The groups from a start: letters and digits, one white space between two. */
const GROUPS = /^[A-Za-z0-9]+(?:\s[A-Za-z0-9]+)*/

/** An IBAN's length, without its spaces: Norway's 15 to the format's 34 (ISO 13616). */
const [SHORTEST, LONGEST] = [15, 34]

/** What stands for a value between two literal runs: neither a letter, a digit nor white space, so that no account crosses it. */
const BREAK = '\u0000'

/** The kinds of component whose members `reach.ts` compares as a code's own. */
const CODES: ReadonlySet<unknown> = new Set(['epcQrCode', 'qrCode'])

const NONE: ReadonlySet<string> = new Set()

/**
 * Whether `before` and `after` print the same accounts in every rendition
 * either declares: a language one declares and the other does not counted
 * as printing none there, so a language added or taken away is compared
 * by what it prints.
 */
export function sameAccounts(before: ReportDefinition, after: ReportDefinition): boolean {
  const [was, is] = [renditionAccounts(before), renditionAccounts(after)]
  return [...new Set([...was.keys(), ...is.keys()])].every((locale) => {
    const [then, now] = [was.get(locale) ?? NONE, is.get(locale) ?? NONE]
    return then.size === now.size && [...then].every((account) => now.has(account))
  })
}

/** Each account each rendition of `report` prints in its words, by the locale it prints in. */
function renditionAccounts(report: ReportDefinition): ReadonlyMap<string, ReadonlySet<string>> {
  return new Map(declaredLocales(report).map((locale) => [locale, printedAccounts(writtenIn(report, locale))]))
}

/** Each account the components of `report` print in their words, without its spaces, in capitals. */
function printedAccounts(report: ReportDefinition): ReadonlySet<string> {
  const found = new Set<string>()
  const walk = (value: unknown): void => {
    if (typeof value === 'string') {
      accountsIn(value, found)
      return
    }
    if (typeof value !== 'object' || value === null) return
    if (Array.isArray(value)) accountsIn(literalText(value), found)
    const record = value as Readonly<Record<string, unknown>>
    if (CODES.has(record.kind) && typeof record.id === 'string') return
    for (const member of Object.values(record)) walk(member)
  }
  walk(report.regions)
  return found
}

/** The literal runs of `values`, read as a list of runs, joined where they stand together; a run of another kind, or any other value, a break between them that no account crosses. */
function literalText(values: readonly unknown[]): string {
  return values
    .map((value) => {
      const run = value as Readonly<Record<string, unknown>> | null
      return typeof run === 'object' && run !== null && run.kind === 'text' && typeof run.text === 'string' ? run.text : BREAK
    })
    .join('')
}

/** Adds to `found` each account `text` prints. */
function accountsIn(text: string, found: Set<string>): void {
  for (const start of text.matchAll(START)) {
    const groups = GROUPS.exec(text.slice(start.index))?.[0].split(/\s/) ?? []
    let compact = ''
    for (const group of groups) {
      compact += group
      if (compact.length > LONGEST) break
      if (compact.length >= SHORTEST && checkIbanCheckDigits(compact.toUpperCase()).ok) found.add(compact.toUpperCase())
    }
  }
}
