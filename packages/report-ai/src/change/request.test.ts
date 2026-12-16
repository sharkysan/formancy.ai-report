import { STARTERS } from '@formancy/report-corpus'
import type { Starter } from '@formancy/report-corpus'
import { EPC_MEMBERS, printedText, translateWord } from '@formancy/report-core'
import { accountsIn, accountText, celPrinting, holdsAccount, MAX_TEXT_LENGTH, reportWords, walkComponents } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { holds, stringsIn, withLanguage } from '../translation/test-support.js'
import { changeBriefing } from './briefing.js'
import { changeRequest } from './request.js'
import type { ChangeRequest, ChangeSelection } from './request.js'
import { accountsOf, CORPUS, corpus, IBANS, textsOf, withAccounts } from './test-support.js'
import { MAX_REQUEST_READINGS } from './withheld.js'

/**
 * What a model is asked for a change (0095): the person's words, what they
 * selected, and the report's layout, every account its words hold
 * withheld, and nothing a host hands over or a person alone may change.
 */

/** The request for `description` of `report`, failing where none is made. */
function requested(report: ReportDefinition, description = 'Setze den Titel grösser.', selected?: ChangeSelection): ChangeRequest {
  const made = changeRequest(report, description, selected)
  if (!made.ok) throw new Error(JSON.stringify(made.refusal))
  return made.request
}

/** The request's user part, read back. */
const userOf = (request: ChangeRequest): Record<string, unknown> => JSON.parse(request.user) as Record<string, unknown>

/** The corpus's reports beside four of them with an account in every place a string stands: a QR-bill's, an EPC QR code's, an e-invoice's and signing places'. */
const ADVERSARIAL = ['invoice', 'euro-invoice', 'e-invoice', 'flat-handover'].map((id) => [`${id} with accounts`, withAccounts(corpus(id))] as const)

describe('a request for a change', () => {
  // The decision's promise: no account the detector reads in a report's
  // words leaves with a request for a change of its layout, in any
  // spelling the detector reads, a letterhead's, a code's, a default's
  // and a translation's among them. Proved on what was sent, the whole
  // text of the request as the detector folds it, and on every string of
  // it read as the request's own reading reads them.
  test.each([...CORPUS, ...ADVERSARIAL])('of %s holds no account the report holds, in any spelling the detector reads', (_id, report) => {
    const request = requested(report)
    const accounts = [...accountsOf(report)]
    const folded = accountText(request.user)
    expect(accounts.filter((account) => folded.includes(account))).toEqual([])
    expect([...accountsOf(userOf(request))]).toEqual([])
  })

  // The adversarial reports hold an account in each place; a proof that
  // passed because nothing was there to withhold would prove nothing.
  test('is proved on reports that hold an account in every place a string stands', () => {
    const report = withAccounts(corpus('invoice'))
    const accounts = new Set([...accountsOf(report)])
    for (const iban of [
      IBANS.paragraph,
      IBANS.runs.join(''),
      IBANS.expression.join(''),
      IBANS.condition,
      IBANS.label,
      IBANS.identifier,
      IBANS.code,
      IBANS.default,
      IBANS.translation,
    ])
      expect(accounts, iban).toContain(accountsIn(iban)[0])
  })

  // The person chose the words they wrote, an account among them, and
  // a request that changed them would be answered for another change.
  test('sends the description as the person wrote it', () => {
    const description = `Ersetze das Konto durch ${IBANS.paragraph} im Briefkopf.`
    expect(userOf(requested(corpus('invoice'), description)).change).toBe(description)
  })
})

describe('what a request shows of a report', () => {
  // What a host hands over, a parameter's default, an approved asset's
  // digest, a language's words and the payment part and e-invoice a
  // person edits field by field are no layout: a request that sent them
  // would send a model what the decision says it never sees.
  test('is its layout and its contracts, and of what it carries that a change may not touch, that it carries it', () => {
    const report = withAccounts(corpus('e-invoice'))
    const user = userOf(requested(report))
    expect(Object.keys(user)).toEqual(['change', 'report', 'held'])
    expect(Object.keys(user.report as object)).toEqual(['title', 'locale', 'page', 'styles', 'aggregates', 'regions', 'datasets', 'parameters', 'assets'])
    expect(user.held).toEqual({ paymentPart: false, eInvoice: report.eInvoice?.kind, languages: ['fr-CH'] })
    const shown = JSON.stringify(user)
    for (const never of [IBANS.default, '"default"', '"digest"', '"translations"', '"eInvoice":{', '"fonts"', '"binding"', '"provenance"'])
      expect(shown, never).not.toContain(never)
    for (const asset of report.assets) expect(shown).not.toContain(asset.digest)
    expect((user.report as { parameters: unknown }).parameters).toEqual(
      report.parameters.map(({ id, type, label, required }) => ({ id, type, label, required })),
    )
  })

  // A QR-bill shown to a model would show it the creditor and the
  // account a payment reaches, which no change of a layout reads.
  test("holds no QR-bill's member, and says the report carries one", () => {
    const report = corpus('invoice')
    const user = userOf(requested(report))
    expect(user.held).toMatchObject({ paymentPart: true, eInvoice: null })
    expect(JSON.stringify(user)).not.toContain(JSON.stringify(report.paymentPart?.creditor))
  })

  // An EPC QR code's terms are whom it pays and how much; a QR code's
  // content may be anything a payment reads. A model is shown where
  // either stands and never what it encodes.
  test('shows an EPC QR code and a QR code by what places them alone', () => {
    const report = withAccounts(corpus('euro-invoice'))
    const shown = JSON.stringify(userOf(requested(report)))
    const epc = walkComponents(report).find(({ component }) => component.kind === 'epcQrCode')?.component
    const placed = Object.fromEntries(Object.entries(epc ?? {}).filter(([member]) => EPC_MEMBERS[member as keyof typeof EPC_MEMBERS] === 'placement'))
    expect(Object.keys(placed)).toEqual(expect.arrayContaining(['id', 'kind', 'size']))
    expect(shown).toContain(JSON.stringify(placed))
    expect(shown).not.toContain('"beneficiary"')
    expect(shown).toContain(JSON.stringify({ id: 'bank-code', kind: 'qrCode', size: 60, errorCorrection: 'M' }))
  })

  // "This" in a person's words names what they selected; a selection the
  // report does not hold would have a model change something else, and
  // is the caller's mistake, thrown as one.
  test('holds what the person selected, and throws for a selection the report does not hold', () => {
    const report = corpus('invoice')
    expect(userOf(requested(report, 'Diese Spalte breiter.', { component: 'positions', column: 'amount' })).selected).toEqual({
      component: 'positions',
      column: 'amount',
    })
    expect(requested(report, 'Diesen Text fett.', { component: 'terms' }).selected).toEqual({ component: 'terms' })
    expect(() => changeRequest(report, 'Fett.', { component: 'nowhere' })).toThrow(RangeError)
    expect(() => changeRequest(report, 'Fett.', { component: 'terms', column: 'amount' })).toThrow(RangeError)
    expect(() => changeRequest(report, 'Fett.', { component: 'positions', column: 'nowhere' })).toThrow(RangeError)
  })

  // The briefing a request carries is the one its digest names; a request
  // that carried another would be answered under words no host compared.
  test('carries the change briefing', () => {
    expect(requested(corpus('quotation')).system).toBe(changeBriefing())
  })
})

describe('a change not asked at all', () => {
  // Nothing to change asks a model for nothing and costs a round trip.
  test('is one described by nothing but white space', () => {
    expect(changeRequest(corpus('invoice'), ' \n\t')).toEqual({ ok: false, refusal: { code: 'no-description' } })
  })

  // A description is a person's words, held to the bound every word of a
  // report is held to; one past it is a document, not a change.
  test("is one described in more than a report's longest literal", () => {
    expect(changeRequest(corpus('invoice'), 'a'.repeat(MAX_TEXT_LENGTH)).ok).toBe(true)
    expect(changeRequest(corpus('invoice'), 'a'.repeat(MAX_TEXT_LENGTH + 1))).toEqual({
      ok: false,
      refusal: { code: 'description-too-long', length: MAX_TEXT_LENGTH + 1, max: MAX_TEXT_LENGTH },
    })
  })

  // A report written for the detector's table to read past the request's
  // bound would be sent as markers or cost seconds; refused, with the
  // runs read, before anything is asked. Seven paragraphs each read run
  // by run, about four tenths of a second (16 December 2026, Intel
  // i9-10900K, Node 24.21.0), more under coverage, so given thirty.
  test("is one whose words the detector cannot read within the request's bound", () => {
    const paragraphs = Array.from({ length: 7 }, (_, index) => ({
      id: `costly-${String(index)}`,
      kind: 'text' as const,
      content: [{ kind: 'text' as const, text: `${String(index)} ${'11O1'.repeat(MAX_TEXT_LENGTH / 4 - 1)}` }],
    }))
    const report = corpus('invoice')
    const costly = { ...report, regions: { ...report.regions, body: [...paragraphs, ...report.regions.body] } }
    const made = changeRequest(costly, 'Setze den Titel grösser.')
    expect(made).toEqual({ ok: false, refusal: { code: 'accounts-unread', readings: expect.any(Number), max: MAX_REQUEST_READINGS } })
    expect(!made.ok && made.refusal.code === 'accounts-unread' && made.refusal.readings).toBeGreaterThan(MAX_REQUEST_READINGS)
  }, 30_000)
})

/** A starter as the sweep asks of it: a language added, one word of it written, and a text selected. */
interface Variant {
  readonly starter: Starter
  readonly report: ReportDefinition
  readonly selected: ChangeSelection
  /** The word written in the added language, which no request may hold. */
  readonly translated: string
}

/** `starter` with a language it does not declare added, its first word written there as no word of the report is, and its first paragraph selected. */
function variantOf(starter: Starter): Variant {
  const { report: added, locale } = withLanguage(starter.report)
  const word = (reportWords(added)[0] as { readonly text: string }).text
  const translated = `${word} (übersetzt)`
  const written = translateWord(added, locale, word, translated)
  if (!written.ok) throw new Error(written.message)
  const paragraph = walkComponents(written.report).find(({ component }) => component.kind === 'text')?.component.id as string
  return { starter, report: written.report, selected: { component: paragraph }, translated }
}

const VARIANTS = STARTERS.map(variantOf)

/**
 * Whether the word at `path` stands in a list of runs that prints an
 * expression report-core's `printedText` reads unread -- one that
 * computes, or that chooses among its literals where they hold a digit
 * -- which the request withholds whole, every run of it.
 */
function inUnreadRuns(report: ReportDefinition, path: string): boolean {
  const list = path
    .split('/')
    .slice(1, -2)
    .reduce<unknown>((value, key) => (typeof value === 'object' && value !== null ? (value as Readonly<Record<string, unknown>>)[key] : undefined), report)
  if (!Array.isArray(list)) return false
  const printings = list.flatMap((run: unknown) => {
    const cel = (run as { readonly expression?: { readonly cel?: unknown } }).expression?.cel
    return typeof cel === 'string' ? [celPrinting(cel)] : []
  })
  return printedText(textsOf(list)[0], printings) === undefined
}

/** Whether `path` stands where a request shows nothing: the payment part, the e-invoice, or a code's terms or content. */
function unshown(report: ReportDefinition, path: string): boolean {
  if (path.startsWith('/paymentPart/') || path.startsWith('/eInvoice/')) return true
  return walkComponents(report).some(({ component, path: at }) => {
    if (!path.startsWith(`${at}/`)) return false
    const member = path.slice(at.length + 1).split('/')[0] as string
    if (component.kind === 'qrCode') return member === 'content'
    return component.kind === 'epcQrCode' && EPC_MEMBERS[member as keyof typeof EPC_MEMBERS] !== 'placement'
  })
}

/**
 * The strings a request carries by design, by this file's own walk of
 * the report rather than `shown.ts`'s: every string of its title, locale,
 * page, styles, aggregates and regions but what `unshown` names; each
 * field's and parameter's id, type and label, each asset's id and media
 * type; what it holds by presence; the description and the selection;
 * and every member's name, the report's and the request's own.
 */
function carried(report: ReportDefinition, request: ChangeRequest): readonly string[] {
  const { title, locale, page, styles, aggregates, regions } = report
  const laid = stringsIn({ title, locale, page, styles, aggregates, regions }).filter(({ path }) => !unshown(report, path))
  const members = (value: unknown): string[] =>
    typeof value !== 'object' || value === null
      ? []
      : Object.entries(value).flatMap(([key, item]) => [...(Array.isArray(value) ? [] : [key]), ...members(item)])
  const fields = (['header', 'detail'] as const).flatMap((role) => [
    role,
    ...(report.datasets[role]?.fields ?? []).flatMap(({ id, type, label }) => [id, type, label]),
  ])
  return [
    ...laid.map(({ text }) => text),
    ...members(report),
    ...members(userOf(request)),
    ...fields,
    ...report.parameters.flatMap(({ id, type, label }) => [id, type, label]),
    ...report.assets.flatMap(({ id, mediaType }) => [id, mediaType]),
    ...(report.eInvoice === undefined ? [] : [report.eInvoice.kind]),
    ...(report.translations ?? []).map(({ locale: tag }) => tag),
    request.description,
    ...Object.values(request.selected ?? {}),
  ]
}

describe('what a request holds of every starter, a language added and a paragraph selected', () => {
  const DESCRIPTION = 'Setze diesen Absatz fett.'

  // A model asked to change a layout must see it: each word the page
  // prints outside what a person alone may change, each id a step names,
  // and each field and parameter a step may read. A word withheld for the
  // account it holds, or for an expression beside it that may print one
  // unread, is shown as the marker in its place.
  test.each(VARIANTS)('holds its words, its ids and its contracts: $starter.id', ({ report, selected }) => {
    const request = requested(report, DESCRIPTION, selected)
    const user = userOf(request)
    expect([user.change, user.selected]).toEqual([DESCRIPTION, selected])
    const words = reportWords(report).filter(({ path }) => !unshown(report, path))
    expect(words.length).toBeGreaterThan(0)
    const withheld = words.filter(({ text, path }) => holdsAccount(text) || inUnreadRuns(report, path))
    expect(words.filter((word) => !withheld.includes(word) && !holds(request.user, word.text))).toEqual([])
    expect(withheld.filter(() => !request.user.includes('[account withheld]'))).toEqual([])
    const ids = [
      ...walkComponents(report).flatMap(({ component }) => [component.id, ...(component.kind === 'table' ? component.columns.map(({ id }) => id) : [])]),
      ...report.styles.map(({ id }) => id),
      ...report.aggregates.map(({ id }) => id),
    ]
    expect(ids.filter((id) => !request.user.includes(JSON.stringify(id)))).toEqual([])
    const shown = user.report as { datasets: Record<string, { fields: { id: string; type: string; label: string }[] }>; parameters: unknown[] }
    for (const role of ['header', 'detail'] as const)
      expect(shown.datasets[role]?.fields.map(({ id, type, label }) => [id, type, label])).toEqual(
        report.datasets[role]?.fields.map(({ id, type, label }) => [id, type, label]),
      )
    expect(shown.parameters).toEqual(report.parameters.map(({ id, type, label, required }) => ({ id, type, label, required })))
  })

  // changeRequest takes no data by type; a string of what a host hands
  // over, a default, a digest, a translation, the provenance, the payment
  // part, the e-invoice's terms or a code's in the request would mean the
  // report was sent beside its layout. Each is looked for as written and
  // as JSON escapes it (formancy.ai 0161), but where the template's own
  // layout holds it too, which a request carries by design (0085's rule).
  test.each(VARIANTS)(
    "holds none of its data, defaults, digests, translations, provenance, payment part, e-invoice terms or codes' terms: $starter.id",
    ({ starter, report, selected, translated }) => {
      const request = requested(report, DESCRIPTION, selected)
      const byDesign = carried(report, request)
      const unshownStrings = stringsIn(report).filter(({ path }) => unshown(report, path))
      const never = [
        ...stringsIn({ data: starter.data, parameters: starter.parameters }),
        ...report.parameters.flatMap(({ default: value }) => (typeof value === 'string' ? [{ path: 'default', text: value }] : [])),
        ...report.assets.map(({ digest }) => ({ path: 'digest', text: digest })),
        ...stringsIn(report.fonts, '/fonts'),
        ...stringsIn(report.provenance, '/provenance'),
        ...stringsIn(report.translations, '/translations'),
        ...unshownStrings,
      ].filter(({ text }) => !byDesign.some((held) => held.includes(text)))
      expect(never.map(({ text }) => text)).toContain(translated)
      expect(never.filter(({ text }) => holds(request.user, text))).toEqual([])
    },
  )
})
