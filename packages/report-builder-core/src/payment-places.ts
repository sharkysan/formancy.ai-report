/**
 * Every place a report names one payment in (0135): the QR-bill, the
 * e-invoice and each EPC QR code that pay one account, and the lines that
 * print it beside them. Its account, its bank's BIC and whose account it is
 * are written in all of them as one edit, wherever a person types one: a
 * code that pays the new account beside a line that prints the old one is
 * paid twice over, once by whoever scans and once by whoever reads.
 *
 * A place follows only where it said the same: another account's code, an
 * account the data gives, and a line of another account are what they were.
 * A line's words in another language follow with it (0063).
 */
import { translateWord, updateComponent, updateEInvoice, updatePaymentPart } from '@formancy/report-core'
import type { Command, CommandOutcome } from '@formancy/report-core'
import { accountsIn, ibanLength, reportWords, walkComponents } from '@formancy/report-spec'
import type { Inline, ReportDefinition } from '@formancy/report-spec'
import type { Selection } from './model.js'

/** What a payment is known by. */
export type PaymentTerm = 'account' | 'bic' | 'name'

/** One place that names a payment: what selects it, its terms where the report writes them, and how one is written. */
export interface PaymentPlace {
  readonly selection: Selection
  readonly terms: { readonly [T in PaymentTerm]: string | undefined }
  /** Whether a BIC may be written in it: it holds one a person wrote, or none; a bill has no place for one, and one the data gives stays. */
  readonly takesBic: boolean
  readonly write: (term: PaymentTerm, text: string) => Command<object>
}

/** The text `runs` write when every run is literal; undefined where there is none, or the data gives it. */
export function literalOf(runs: readonly Inline[] | undefined): string | undefined {
  if (runs === undefined || runs.length === 0) return undefined
  return runs.every((run) => run.kind === 'text') ? runs.map((run) => run.text).join('') : undefined
}

const written = (text: string): readonly Inline[] => [{ kind: 'text', text }]

/** `account` as it is compared: a statement prints it in fours, a paste brings its name, dots and spaces of any kind. */
export const plainAccount = (account: string): string =>
  account
    .replace(/^\s*IBAN\b/i, '')
    .replaceAll(/[\s.:\-\u2010-\u2015]+/g, '')
    .toUpperCase()

/** `account` as a statement prints it. */
export const inFours = (account: string): string => plainAccount(account).replaceAll(/(.{4})(?=.)/g, '$1 ')

/** The places of `report` that name a payment, in the order it is read: the bill, the e-invoice, each code. */
export function paymentPlaces(report: ReportDefinition): readonly PaymentPlace[] {
  const { paymentPart: bill, eInvoice: invoice } = report
  const places: PaymentPlace[] = []
  if (bill !== undefined) {
    places.push({
      selection: { part: 'paymentPart' },
      terms: { account: literalOf(bill.account), bic: undefined, name: literalOf(bill.creditor.name) },
      takesBic: false,
      write: (term, text) => (r) =>
        updatePaymentPart(r, term === 'account' ? { account: written(text) } : { creditor: { ...(r.paymentPart ?? bill).creditor, name: written(text) } }),
    })
  }
  if (invoice?.payment !== undefined) {
    const { payment } = invoice
    const key = { account: 'iban', bic: 'bic', name: 'accountName' } as const
    places.push({
      selection: { part: 'eInvoice' },
      terms: { account: literalOf(payment.iban), bic: literalOf(payment.bic), name: literalOf(payment.accountName) },
      takesBic: payment.bic === undefined || literalOf(payment.bic) !== undefined,
      write: (term, text) => (r) => updateEInvoice(r, { payment: { ...(r.eInvoice?.payment ?? payment), [key[term]]: written(text) } }),
    })
  }
  for (const { component } of walkComponents(report)) {
    if (component.kind !== 'epcQrCode') continue
    const key = { account: 'iban', bic: 'bic', name: 'beneficiary' } as const
    places.push({
      selection: { id: component.id },
      terms: { account: literalOf(component.iban), bic: literalOf(component.bic), name: literalOf(component.beneficiary) },
      takesBic: component.bic === undefined || literalOf(component.bic) !== undefined,
      write: (term, text) => (r) => updateComponent(r, component.id, 'epcQrCode', { [key[term]]: written(text) }),
    })
  }
  return places
}

const same = (one: Selection, other: Selection): boolean => JSON.stringify(one) === JSON.stringify(other)

/** The place `selection` names in `report`, or undefined where it names none. */
export function placeAt(report: ReportDefinition, selection: Selection): PaymentPlace | undefined {
  return paymentPlaces(report).find((place) => same(place.selection, selection))
}

/** `account` wherever a text prints it, in whatever groups, and not inside a longer number. */
const printed = (account: string): RegExp => new RegExp(`(?<![A-Za-z0-9])${[...plainAccount(account)].join('\\s*')}(?![A-Za-z0-9])`, 'gi')

/** `text` with `was` replaced by `is`, spaced as it was. */
function withAccount(text: string, was: string, is: string): string {
  return text.replaceAll(printed(was), (found) => {
    const space = /\s/.exec(found)?.[0]
    return space === undefined ? plainAccount(is) : inFours(is).replaceAll(' ', space)
  })
}

/** `text` with `was`, which ends it after a label or is all of it, replaced by `is`: "BIC: …". */
function withEnd(text: string, was: string, is: string): string {
  const label = text.slice(0, -was.length)
  return text.endsWith(was) && !/[\p{L}\p{N}]$/u.test(label) ? `${label}${is}` : text
}

/** What became of each term of a payment that changed. */
type Changes = { readonly [T in PaymentTerm]?: { readonly was: string; readonly is: string } }

/** The words a text may print of `changes`, as they are to be: the account anywhere, the bank and the name in a line beside it. */
function reworded(text: string, changes: Changes, beside: boolean): string {
  const { account, bic, name } = changes
  let next = account === undefined ? text : withAccount(text, account.was, account.is)
  if (!beside) return next
  for (const change of [bic, name]) if (change !== undefined) next = withEnd(next, change.was, change.is)
  return next
}

/** The literal words of each text of `report` that `changes` change, by the text's id, every run as it is to be. */
function lines(report: ReportDefinition, account: string, changes: Changes): ReadonlyMap<string, readonly Inline[]> {
  const texts = walkComponents(report).flatMap(({ component, path }) =>
    component.kind === 'text' ? [{ list: path.slice(0, path.lastIndexOf('/')), text: component }] : [],
  )
  const prints = (runs: readonly Inline[]): boolean => runs.some((run) => run.kind === 'text' && run.text.search(printed(account)) !== -1)
  // A name and a BIC are the payment's in a line beside its account; the same words elsewhere are the firm's own.
  const beside = new Set(texts.filter(({ text }) => prints(text.content)).map(({ list }) => list))
  const found = new Map<string, readonly Inline[]>()
  for (const { list, text } of texts) {
    const content = text.content.map((run) => (run.kind === 'text' ? { ...run, text: reworded(run.text, changes, beside.has(list)) } : run))
    if (content.some((run, at) => run.kind === 'text' && run.text !== (text.content[at] as typeof run).text)) found.set(text.id, content)
  }
  return found
}

/** The words of `before` that `content` writes otherwise, as they are in every other language: each follows its word, the account in it too. */
function translated(before: ReportDefinition, id: string, content: readonly Inline[], changes: Changes): readonly Command<object>[] {
  const text = walkComponents(before).find(({ component }) => component.id === id)?.component
  if (text?.kind !== 'text') return []
  return text.content.flatMap((run, at) => {
    const next = content[at]
    if (run.kind !== 'text' || next?.kind !== 'text' || run.text === next.text) return []
    return (before.translations ?? []).flatMap(({ locale, words }) => {
      const held = words.find(({ word }) => word === run.text)
      if (held === undefined) return []
      const follow: Command<object> = (r) => {
        const outcome = translateWord(r, locale, next.text, reworded(held.text, changes, true))
        // Another text may say the old word still; one nothing says is said unused.
        if (!outcome.ok || reportWords(outcome.report).some((place) => place.text === run.text)) return outcome
        return (outcome.report.translations ?? []).find((translation) => translation.locale === locale)?.words.some(({ word }) => word === run.text) === true
          ? translateWord(outcome.report, locale, run.text, null)
          : outcome
      }
      return [follow]
    })
  })
}

/** `steps` as one command, each on what the one before it left, refused by the first that refuses. */
function chained(steps: readonly Command<object>[]): Command<object> {
  return (report) => steps.reduce<CommandOutcome<object>>((outcome, step) => (outcome.ok ? step(outcome.report) : outcome), { ok: true, report })
}

/**
 * `command`, and what follows it: where it changes a term of the payment
 * `selection` names, every place that named the same payment, and the lines
 * that print it, say the new one too.
 */
export function followed(command: Command<object>, selection: Selection): Command<object> {
  return (before) => {
    const outcome = command(before)
    if (!outcome.ok) return outcome
    const [was, is] = [placeAt(before, selection)?.terms, placeAt(outcome.report, selection)?.terms]
    if (was?.account === undefined || is === undefined) return outcome
    const changed = (['account', 'bic', 'name'] as const).flatMap((term) => {
      const [old, now] = [was[term], is[term]]
      return old === undefined || old === '' || now === undefined || now === '' || old === now ? [] : [[term, { was: old, is: now }] as const]
    })
    if (changed.length === 0) return outcome
    const changes: Changes = Object.fromEntries(changed)
    const { account } = was
    const others = paymentPlaces(before).filter(
      (place) => !same(place.selection, selection) && place.terms.account !== undefined && plainAccount(place.terms.account) === plainAccount(account),
    )
    const texts = [...lines(before, account, changes)]
    return chained([
      ...others.flatMap((place) => changed.filter(([term, { was: old }]) => place.terms[term] === old).map(([term, { is: now }]) => place.write(term, now))),
      ...texts.map(
        ([id, content]): Command<object> =>
          (r) =>
            updateComponent(r, id, 'text', { content }),
      ),
      ...texts.flatMap(([id, content]) => translated(before, id, content, changes)),
    ])(outcome.report)
  }
}

/** What else than the payment `selection` names became another between `before` and `after`, each once. */
export type Followed = 'bill' | 'eInvoice' | 'code' | 'lines'

export function followers(before: ReportDefinition, after: ReportDefinition, selection: Selection): readonly Followed[] {
  const kindOf = (place: PaymentPlace): Followed => ('id' in place.selection ? 'code' : place.selection.part === 'paymentPart' ? 'bill' : 'eInvoice')
  const now = paymentPlaces(after)
  const places = paymentPlaces(before).filter(
    (place, at) => !same(place.selection, selection) && JSON.stringify(place.terms) !== JSON.stringify(now[at]?.terms),
  )
  const content = (report: ReportDefinition): string =>
    JSON.stringify(walkComponents(report).map(({ component }) => (component.kind === 'text' ? component.content : null)))
  return [...new Set([...places.map(kindOf), ...(content(before) === content(after) ? [] : ['lines' as const])])]
}

/** What the words of a text have to do with a payment: that they print its account or its BIC, or another one beside its code. */
export interface AccountLine {
  /** What selects the payment. */
  readonly selection: Selection
  readonly prints: 'account' | 'bic'
  /** Whether the line prints another than the payment beside it has. */
  readonly differs: boolean
}

/** Whether `words` hold what somebody wrote as an account, right or not: a country that has IBANs, two digits and groups of four. A digit typed wrong makes it nobody's account, and it is printed all the same. */
const shapedAsAccount = (words: string): boolean =>
  [...words.matchAll(/(?<![A-Za-z0-9])([A-Z]{2})\d{2}(?:\s?[A-Z0-9]{4}){2}/g)].some(([, country = '']) => ibanLength(country) !== undefined)

/** The BIC a line says it prints, by its label and its length: any eleven capitals are one by their shape. */
const labelledBic = (words: string): string | undefined =>
  /\b(?:BIC|SWIFT)\b[^A-Za-z0-9]*([A-Z0-9]{8}(?:[A-Z0-9]{3})?)(?![A-Za-z0-9])/i.exec(words)?.[1]?.toUpperCase()

/** Whether the text `id` of `report` prints the account or the BIC of a payment, or stands with a payment's code and prints another; null where it does neither. */
export function accountLine(report: ReportDefinition, id: string): AccountLine | null {
  const walked = walkComponents(report)
  const text = walked.find(({ component }) => component.id === id)?.component
  if (text?.kind !== 'text') return null
  const words = text.content.map((run) => (run.kind === 'text' ? run.text : ' ')).join('')
  const bic = labelledBic(words)
  // No account is without two digits after its country: most lines are let go here.
  if (bic === undefined && !/[A-Za-z]{2}\s*\d\s*\d/.test(words)) return null
  const places = paymentPlaces(report).filter(({ terms }) => terms.account !== undefined)
  const own = places.find(({ terms }) => words.search(printed(terms.account as string)) !== -1)
  if (own !== undefined) return { selection: own.selection, prints: 'account', differs: false }
  // One block of the page, whatever stands in it: "/regions/summary/3".
  const block = (of: string): string | undefined =>
    walked
      .find(({ component }) => component.id === of)
      ?.path.split('/')
      .slice(0, 4)
      .join('/')
  const beside = places.find(({ selection }) => 'id' in selection && block(selection.id) === block(id))
  if (beside === undefined) return null
  if (shapedAsAccount(words) || accountsIn(words).length > 0) return { selection: beside.selection, prints: 'account', differs: true }
  return bic === undefined || beside.terms.bic === undefined ? null : { selection: beside.selection, prints: 'bic', differs: bic !== beside.terms.bic }
}

/** The first line of `report` that prints another account or BIC than the code beside it has; null where every line agrees. */
export function differingLine(report: ReportDefinition): AccountLine | null {
  for (const { component } of walkComponents(report)) {
    const line = component.kind === 'text' ? accountLine(report, component.id) : null
    if (line?.differs === true) return line
  }
  return null
}
