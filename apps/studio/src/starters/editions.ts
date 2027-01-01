/**
 * The invoice in the language the page is in: the locale it prints in, the
 * sample data and customers of that language, and the firm the slip names
 * while it is still one of the samples'. A person's own creditor stays.
 */
import { declaredLocales } from '@formancy/report-spec'
import type { Inline, ReportDefinition } from '@formancy/report-spec'
import type { EditorLocale } from '@formancy/report-builder-core'
import type { StudioStarter } from './codec.js'

/** The locale `report` prints in for somebody reading the Studio in `locale`: a declared one of that language, else the report's own. */
export function printedLocale(report: ReportDefinition, locale: EditorLocale): string {
  const language = new Intl.Locale(locale).language
  return declaredLocales(report).find((tag) => new Intl.Locale(tag).language === language) ?? report.locale
}

/** The starter as `locale` bills it: the invoice's sample of that language, any other as it is. */
export function billedIn(starter: StudioStarter, locale: string): StudioStarter {
  const edition = starter.editions?.[locale]
  return edition === undefined ? starter : { ...starter, data: edition.data, customers: edition.customers }
}

/** The texts of a payment part's runs, joined, so that two samples can be told apart. */
function runsOf(runs: readonly Inline[] | undefined): string {
  return (runs ?? []).map((run) => ('text' in run ? run.text : '')).join('')
}

/** The firm and the account a bill names, as one string. */
function partyOf(bill: NonNullable<ReportDefinition['paymentPart']>): string {
  const { creditor, account } = bill
  return [runsOf(account), ...(['name', 'street', 'buildingNumber', 'postalCode', 'town', 'country'] as const).map((part) => runsOf(creditor[part]))].join('\n')
}

/**
 * `report` with the sample creditor of `locale`, where the bill is still
 * one of the invoice's samples. One a person wrote stays, the account among
 * it.
 */
export function withSampleCreditor(report: ReportDefinition, starter: StudioStarter, locale: string): ReportDefinition {
  const editions = starter.editions
  const bill = report.paymentPart
  const edition = editions?.[locale]
  if (editions === undefined || bill === undefined || edition === undefined) return report
  const samples = new Set(
    Object.values(editions).map(({ creditor }) => partyOf({ ...bill, creditor, account: starter.report.paymentPart?.account ?? bill.account })),
  )
  if (!samples.has(partyOf(bill))) return report
  if (partyOf(bill) === partyOf({ ...bill, creditor: edition.creditor })) return report
  return { ...report, paymentPart: { ...bill, creditor: edition.creditor } }
}
