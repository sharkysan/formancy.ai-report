// The starters as the Studio's English browser opens them: the invoice
// billed as the English sample, the reminder and the data sheet printed
// in English, every other as the corpus has it. The gates resolve under
// Node what the page printed, so they take the same starters the plugin
// hands the page (`prepare.ts`) and the same language the workspace
// chooses (`editions.ts`).

import { STARTER_CUSTOMERS, STARTERS } from '@formancy/report-corpus'
import { billedIn, printedLocale, withSampleCreditor } from '../src/starters/editions.ts'
import { prepareStudio } from '../src/starters/prepare.ts'

/** The starters as the plugin encodes them, the invoice written in four languages. */
const PREPARED = prepareStudio(STARTERS.map((starter) => ({ ...starter, customers: STARTER_CUSTOMERS[starter.id] ?? [] })))

/**
 * The starter `id` as the Studio opens it for somebody reading it in
 * `locale`: its data of that language where it has editions, the sample
 * firm the slip names while it is still one of the samples', and
 * `printed`, the locale the Preview prints it in.
 */
export function openedStarter(id, locale = 'en') {
  const starter = PREPARED.find((each) => each.id === id)
  if (starter === undefined) return undefined
  const printed = printedLocale(starter.report, locale)
  const billed = billedIn(starter, printed)
  return { ...billed, report: withSampleCreditor(billed.report, starter, printed), printed }
}
