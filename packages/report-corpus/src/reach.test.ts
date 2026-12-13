import {
  duplicateComponent,
  EPC_MEMBERS,
  moveComponent,
  putAggregate,
  reachChanges,
  removeComponent,
  setSort,
  updateColumn,
  updateComponent,
  validLocations,
} from '@formancy/report-core'
import type { CommandOutcome, Reach } from '@formancy/report-core'
import { resolveReport } from '@formancy/report-runtime'
import type { ReportData } from '@formancy/report-runtime'
import { checkIbanCheckDigits, E_INVOICE_LINE_COLUMNS, validateReport, walkComponents } from '@formancy/report-spec'
import type { Component, ReportDefinition, TableColumn } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { SITE_VISIT_REPORT } from './forms/site-visit.js'
import {
  E_INVOICE_SAMPLES,
  EURO_INVOICE_SAMPLES,
  INVOICE,
  INVOICE_LANGUAGES,
  INVOICE_SAMPLES,
  starterImages,
  STARTERS,
  XRECHNUNG_SAMPLES,
} from './starters/index.js'

/**
 * report-core's `reachChanges` (0095) over every report the corpus holds,
 * as `report-size.test.ts` holds them: whom a payment reaches and of whom
 * a signature is asked, named wherever an edit changes either in a
 * starter's payment part, e-invoice, EPC QR codes, signing places, the
 * aggregates its payments read and the accounts its words print, and
 * nothing named for an edit that changes neither. What each edit should
 * name is found by walks of this file's own and a reading of each
 * expression's text, never report-core's.
 *
 * And what it names nothing for is held to the runtime: each such edit of
 * a report whose data the corpus holds is resolved in a final render, and
 * the e-invoice's XML, each EPC QR code's payload, the bill, each role a
 * place asks and each it asks to sign are the report's own, or the runtime
 * refuses the edit, which prints nothing. So `EPC_MEMBERS` and the
 * columns the e-invoice's lines are read from are held to what the
 * runtime prints, not only to their types. The corpus holds no QR code in
 * a report, which the sweep says; report-core's `reach.test.ts` holds one.
 */

/** A report the sweep edits, with the data and the parameters a final render of it reads, where the corpus holds them. */
interface Case {
  readonly report: ReportDefinition
  readonly data?: ReportData
  readonly parameters?: Readonly<Record<string, unknown>>
}

/**
 * Every report the corpus holds, once each: the starters and the samples
 * that share their definitions, then the site visit's, whose data is read
 * from a form's submissions and is not held here, and the invoice in four
 * languages, whose German data is the invoice's (0063).
 */
const REPORTS = new Map<string, Case>([
  ...[...STARTERS, ...INVOICE_SAMPLES, ...EURO_INVOICE_SAMPLES, ...E_INVOICE_SAMPLES, ...XRECHNUNG_SAMPLES].map((starter) => [starter.id, starter] as const),
  ['site-visit-report', { report: SITE_VISIT_REPORT }],
  [INVOICE_LANGUAGES.id, { report: INVOICE_LANGUAGES, data: INVOICE.data, parameters: INVOICE.parameters }],
])

const CASES = [...REPORTS].map(([id, held]) => [id, held.report, held] as const)

/**
 * The validator's copy of the report an accepted outcome carries, as a
 * session commits an edit, `reachChanges` comparing two reports the
 * validator accepted; undefined where the validator refuses it.
 */
function committed(outcome: CommandOutcome): ReportDefinition | undefined {
  if (!outcome.ok) return undefined
  const verdict = validateReport(outcome.report)
  return verdict.valid ? verdict.report : undefined
}

/** The validator's copy of the report an outcome carries; fails the test where the command or the validator refuses it. */
function accepted(outcome: CommandOutcome): ReportDefinition {
  if (!outcome.ok) throw new Error(`refused: ${outcome.code} ${outcome.message}`)
  const report = committed(outcome)
  if (report === undefined) throw new Error('the validator refused the edit')
  return report
}

/** A component of a report, found by this file's own walk: the component, and what keeps it from printing, outermost first. */
interface Found {
  readonly component: Component
  readonly chain: readonly unknown[]
}

/**
 * Every component of `report`, by a walk of this file's own, each with
 * what keeps it from printing: the page header's page 1 where page 1 has
 * a header of its own (0060), the page footer's last page where a QR-bill
 * stands there (0022), then each condition from the outermost container
 * down to its own.
 */
function components(report: ReportDefinition): readonly Found[] {
  const found: Found[] = []
  const visit = (list: readonly Component[], chain: readonly unknown[]): void => {
    for (const component of list) {
      const own = [...chain, ...(component.visibleWhen === undefined ? [] : [component.visibleWhen])]
      found.push({ component, chain: own })
      const record = component as unknown as Record<string, unknown>
      if (Array.isArray(record.components)) visit(record.components as Component[], own)
      if (Array.isArray(record.columns) && component.kind === 'columns') for (const column of component.columns) visit(column.components, own)
    }
  }
  for (const [region, list] of Object.entries(report.regions) as [string, readonly Component[] | undefined][]) {
    const leftOut =
      region === 'pageHeader' && report.regions.firstPageHeader !== undefined
        ? [{ notOn: 'page 1' }]
        : region === 'pageFooter' && report.paymentPart !== undefined
          ? [{ notOn: 'the last page' }]
          : []
    visit(list ?? [], leftOut)
  }
  return found
}

/** The ids of the EPC QR codes `value` holds, itself among them, in document order, found by a walk of its own rather than report-spec's. */
function codesIn(value: unknown): readonly string[] {
  if (Array.isArray(value)) return value.flatMap(codesIn)
  if (typeof value !== 'object' || value === null) return []
  const record = value as Record<string, unknown>
  return [...(record.kind === 'epcQrCode' && typeof record.id === 'string' ? [record.id] : []), ...Object.values(record).flatMap(codesIn)]
}

/** The roles the signing places `value` holds ask, each once, in document order, found by a walk of its own. */
function rolesIn(value: unknown): readonly string[] {
  const roles = (found: unknown): readonly string[] => {
    if (Array.isArray(found)) return found.flatMap(roles)
    if (typeof found !== 'object' || found === null) return []
    const record = found as Record<string, unknown>
    return [...(record.kind === 'signingPlace' && typeof record.signer === 'string' ? [record.signer] : []), ...Object.values(record).flatMap(roles)]
  }
  return [...new Set(roles(value))]
}

/** Whether `value` holds a QR code, by a walk of its own. */
function holdsQrCode(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(holdsQrCode)
  if (typeof value !== 'object' || value === null) return false
  return (value as Record<string, unknown>).kind === 'qrCode' || Object.values(value).some(holdsQrCode)
}

/** What a value reads: the aggregates it names, whether it reads every total, and whether it reads the e-invoice's totals. */
interface Read {
  readonly aggregates: Set<string>
  whole: boolean
  invoice: boolean
}

/** Whether an expression's text reads `invoice`, `vatBasis` or `vatAmount`. */
const READS_INVOICE = /(?<![\w.])(?:invoice|vatBasis|vatAmount)\b/

/**
 * What `value` reads, by a walk of its own and a reading of each
 * expression's text rather than report-core's walk and parser: an
 * aggregate a run names, `totals.<id>`, `totals` read whole, and
 * `invoice`, `vatBasis` or `vatAmount`, the e-invoice's totals.
 */
function readIn(value: unknown, into: Read = { aggregates: new Set(), whole: false, invoice: false }): Read {
  if (Array.isArray(value)) for (const member of value) readIn(member, into)
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return into
  const record = value as Record<string, unknown>
  if (record.kind === 'aggregate' && typeof record.aggregate === 'string') into.aggregates.add(record.aggregate)
  if (typeof record.cel === 'string') {
    for (const [, id] of record.cel.matchAll(/(?<![\w.])totals\.([A-Za-z_]\w*)/g)) into.aggregates.add(id as string)
    if (/(?<![\w.])totals(?![\w.])/.test(record.cel)) into.whole = true
    if (READS_INVOICE.test(record.cel)) into.invoice = true
  }
  for (const member of Object.values(record)) readIn(member, into)
  return into
}

/** What `values` read in `report`, the aggregates each aggregate read reads in turn, to the end of the chain. */
function readsOf(report: ReportDefinition, values: readonly unknown[]): Read {
  const read = readIn(values)
  const all = (): void => {
    for (const { id } of report.aggregates) read.aggregates.add(id)
  }
  if (read.whole) all()
  for (const id of read.aggregates) {
    const next = readIn(report.aggregates.find((declared) => declared.id === id)?.of)
    for (const chained of next.aggregates) read.aggregates.add(chained)
    if (next.whole) all()
    if (next.invoice) read.invoice = true
  }
  return read
}

const EPC_TERMS = Object.entries(EPC_MEMBERS).flatMap(([member, role]) => (role === 'term' ? [member] : []))

/** An EPC QR code's terms, as `EPC_MEMBERS` names them. */
const termsOf = (code: Component): readonly unknown[] => EPC_TERMS.map((term) => (code as unknown as Record<string, unknown>)[term])

/**
 * Each payment `report` holds, as `reachChanges` names it reached, and
 * what it reads, in the order it names them: the payment part, the
 * e-invoice with the values of the columns its lines are read from, and
 * each EPC QR code by its terms and by what keeps it from printing.
 */
function payments(report: ReportDefinition): readonly { readonly reach: Reach; readonly read: Read; readonly chain?: Read }[] {
  const found = components(report)
  const lines = report.eInvoice?.lines
  const table = found.find(({ component }) => component.kind === 'table' && component.id === lines?.table)?.component
  const named = lines === undefined ? [] : Object.keys(E_INVOICE_LINE_COLUMNS).map((term) => lines[term as keyof typeof E_INVOICE_LINE_COLUMNS])
  const columns = table?.kind === 'table' ? table.columns.filter((column) => named.includes(column.id)).map((column) => column.value) : []
  return [
    ...(report.paymentPart === undefined ? [] : [{ reach: { reaches: 'paymentPart' } as const, read: readsOf(report, [report.paymentPart]) }]),
    ...(report.eInvoice === undefined ? [] : [{ reach: { reaches: 'eInvoice' } as const, read: readsOf(report, [report.eInvoice, ...columns]) }]),
    ...found.flatMap(({ component, chain }) =>
      component.kind === 'epcQrCode'
        ? [
            {
              reach: { reaches: 'epcQrCode', id: component.id, change: 'terms' } as const,
              read: readsOf(report, termsOf(component)),
              chain: readsOf(report, chain),
            },
          ]
        : [],
    ),
  ]
}

/** Of each role `report`'s places ask, the keys of what keeps each of its places from printing, and of each where it signs. */
function asked(report: ReportDefinition): ReadonlyMap<string, { readonly asked: ReadonlySet<string>; readonly signs: ReadonlySet<string> }> {
  const roles = new Map<string, { asked: Set<string>; signs: Set<string> }>()
  for (const { component, chain } of components(report)) {
    if (component.kind !== 'signingPlace') continue
    const role = roles.get(component.signer) ?? { asked: new Set(), signs: new Set() }
    role.asked.add(JSON.stringify(chain))
    if (component.mark === 'signature') role.signs.add(JSON.stringify(chain))
    roles.set(component.signer, role)
  }
  return roles
}

/** Whether two sets hold the same keys. */
const sameKeys = (left: ReadonlySet<string> | undefined, right: ReadonlySet<string> | undefined): boolean =>
  (left?.size ?? 0) === (right?.size ?? 0) && [...(left ?? [])].every((key) => right?.has(key) === true)

/**
 * Each account `report`'s components print in their words, by a reading
 * of this file's own: two letters, two digits and groups of up to four
 * letters or digits, one space between two, that pass report-spec's check
 * digits; each string read, and each list of runs with its literal runs
 * joined, a code's members aside. Given a language's words, `into`, each
 * string a word of it translates, and each expression it translates, is
 * read as that language prints it.
 */
function accountsIn(report: ReportDefinition, into?: NonNullable<ReportDefinition['translations']>[number]): ReadonlySet<string> {
  const words = new Map((into?.words ?? []).map(({ word, text }) => [word, text]))
  const expressions = new Map((into?.expressions ?? []).map(({ cel, expression }) => [cel, expression.cel]))
  const found = new Set<string>()
  const read = (text: string): void => {
    for (const [match] of text.matchAll(/(?<![A-Za-z0-9])[A-Za-z]{2}\d{2}(?: ?[A-Za-z0-9]{1,4}){3,8}/g)) {
      const compact = match.replaceAll(' ', '').toUpperCase()
      if (checkIbanCheckDigits(compact).ok) found.add(compact)
    }
  }
  const printed = (text: string, key: string): string => (key === 'cel' ? (expressions.get(text) ?? text) : (words.get(text) ?? text))
  const walk = (value: unknown, key: string): void => {
    if (typeof value === 'string') read(printed(value, key))
    if (typeof value !== 'object' || value === null) return
    const record = value as Record<string, unknown>
    if ((record.kind === 'epcQrCode' || record.kind === 'qrCode') && typeof record.id === 'string') return
    if (Array.isArray(value))
      read(
        value
          .map((run: { kind?: unknown; text?: unknown }) => (run?.kind === 'text' && typeof run.text === 'string' ? printed(run.text, 'text') : '|'))
          .join(''),
      )
    for (const [name, member] of Object.entries(record)) walk(member, name)
  }
  walk(report.regions, '')
  return found
}

/** Each account each rendition of `report` prints, by its locale: the report's own words, and each language's. */
function renditions(report: ReportDefinition): ReadonlyMap<string, ReadonlySet<string>> {
  return new Map([[report.locale, accountsIn(report)], ...(report.translations ?? []).map((into) => [into.locale, accountsIn(report, into)] as const)])
}

/** Whether `before` and `after` print the same accounts in every rendition, one only either declares printing none in the other. */
function samePrinted(before: ReportDefinition, after: ReportDefinition): boolean {
  const [was, is] = [renditions(before), renditions(after)]
  return [...new Set([...was.keys(), ...is.keys()])].every((locale) => sameKeys(was.get(locale) ?? new Set(), is.get(locale) ?? new Set()))
}

/** Of each component of an e-invoice that prints its totals, a code aside, the expressions that read them, by where each stands, and what keeps it from printing. */
function totalsPrinted(report: ReportDefinition): Readonly<Record<string, unknown>> {
  const found: Record<string, unknown> = {}
  for (const { component, chain } of components(report)) {
    if (component.kind === 'epcQrCode' || component.kind === 'qrCode') continue
    const read: Record<string, string> = {}
    const walk = (value: unknown, path: string): void => {
      if (typeof value !== 'object' || value === null) return
      const record = value as Record<string, unknown>
      if (value !== component && typeof record.kind === 'string' && typeof record.id === 'string') return
      if (typeof record.cel === 'string' && READS_INVOICE.test(record.cel)) read[path] = record.cel
      for (const [key, member] of Object.entries(record)) walk(member, `${path}/${key}`)
    }
    walk(component, '')
    if (Object.keys(read).length > 0) found[component.id] = { read, chain }
  }
  // By id, so that a component moved before another prints what it printed.
  return Object.fromEntries(Object.entries(found).sort(([left], [right]) => left.localeCompare(right)))
}

/**
 * What `reachChanges` should name between `before` and `after` where an
 * edit moves, puts in, takes away or changes components and leaves the
 * payment part, the e-invoice's block and the aggregates as they were: the
 * e-invoice where what its page prints of its totals changed, an account
 * the words print where a report that pays prints another set of them in
 * its own words or a language's, each EPC QR code taken away, asking for the e-invoice's totals where
 * those are reached, or printing under another condition, then each put
 * in; and each role asked, or asked to sign, under other conditions.
 */
function oracle(before: ReportDefinition, after: ReportDefinition): readonly Reach[] {
  const reached: Reach[] = []
  const invoice =
    (before.eInvoice !== undefined || after.eInvoice !== undefined) && JSON.stringify(totalsPrinted(before)) !== JSON.stringify(totalsPrinted(after))
  if (invoice) reached.push({ reaches: 'eInvoice' })
  const pays = (report: ReportDefinition): boolean =>
    report.paymentPart !== undefined || report.eInvoice !== undefined || codesIn(report.regions).length > 0 || holdsQrCode(report.regions)
  if ((pays(before) || pays(after)) && !samePrinted(before, after)) reached.push({ reaches: 'printedAccount' })
  const [codesBefore, codesAfter] = [before, after].map(
    (report) => new Map(components(report).flatMap((found) => (found.component.kind === 'epcQrCode' ? [[found.component.id, found] as const] : []))),
  ) as [Map<string, Found>, Map<string, Found>]
  for (const [id, { component, chain }] of codesBefore) {
    const now = codesAfter.get(id)
    if (now === undefined) reached.push({ reaches: 'epcQrCode', id, change: 'removed' })
    else if (invoice && readsOf(before, termsOf(component)).invoice) reached.push({ reaches: 'epcQrCode', id, change: 'terms' })
    else if (JSON.stringify(chain) !== JSON.stringify(now.chain)) reached.push({ reaches: 'epcQrCode', id, change: 'condition' })
  }
  for (const id of codesAfter.keys()) if (!codesBefore.has(id)) reached.push({ reaches: 'epcQrCode', id, change: 'inserted' })
  const [rolesBefore, rolesAfter] = [asked(before), asked(after)]
  for (const role of new Set([...rolesBefore.keys(), ...rolesAfter.keys()])) {
    const [then, now] = [rolesBefore.get(role), rolesAfter.get(role)]
    if (!sameKeys(then?.asked, now?.asked) || !sameKeys(then?.signs, now?.signs)) reached.push({ reaches: 'signers', role })
  }
  return reached
}

const CREATED = '2026-12-13T08:00:00Z'

/**
 * What a final render prints that pays or is signed: the e-invoice's XML,
 * the bill, each EPC QR code's payload by its id, each role a place asks
 * and each a place asks to sign. Not each role's marks: a place to date
 * put in beside a signature, or taken away from beside one, asks the role
 * as before, and is named nothing (0095's costs).
 */
interface Printed {
  readonly xml: string | undefined
  readonly bill: unknown
  readonly codes: Readonly<Record<string, string>>
  readonly asked: readonly string[]
  readonly signs: readonly string[]
}

/** What `report` prints that pays or is signed, resolved by the runtime in a final render of `held`'s data; undefined where the runtime refuses it, which prints nothing. */
function printed(report: ReportDefinition, held: Case): Printed | undefined {
  if (held.data === undefined) throw new Error('the corpus holds no data for the report')
  const resolved = resolveReport(report, held.data, { mode: 'final', parameters: held.parameters ?? {}, images: starterImages, creationDate: CREATED })
  if (!resolved.ok) return undefined
  const { document } = resolved
  const codes: Record<string, string> = {}
  const [asked, signs] = [new Set<string>(), new Set<string>()]
  const walk = (value: unknown): void => {
    if (typeof value !== 'object' || value === null) return
    const block = value as Record<string, unknown>
    if (block.kind === 'epcQrCode') codes[block.id as string] = block.payload as string
    if (block.kind === 'signingPlace') {
      asked.add(block.signer as string)
      if (block.mark === 'signature') signs.add(block.signer as string)
    }
    for (const member of Object.values(block)) walk(member)
  }
  walk([document.firstPageHeader, document.pageHeader, document.pageFooter, document.body])
  return { xml: document.eInvoice?.xml, bill: document.paymentPart, codes, asked: [...asked].sort(), signs: [...signs].sort() }
}

/** What each report with data prints that pays or is signed, resolved once. */
const PRINTED = new Map(
  CASES.flatMap(([id, report, held]) => {
    if (held.data === undefined) return []
    const found = printed(report, held)
    if (found === undefined) throw new Error(`the runtime refuses ${id} in a final render`)
    return [[id, found] as const]
  }),
)

/**
 * How long a test that resolves every edit it makes may take: an
 * e-invoice's code moved everywhere it may go, each move resolved with its
 * XML, took 9.2 s at the most under `--maxWorkers=1` on a desktop with
 * 1.5 GB of memory free, measured on 13 December 2026, against vitest's
 * five seconds.
 */
const RESOLVING = 60_000

/** How many edits `reachChanges` named nothing for were resolved and found to print what the report did, by the report's id. */
const HELD_TO_THE_RUNTIME = new Map<string, number>()

/**
 * That `reachChanges` names `expected` between `report`, the report `id`,
 * and `after`; and, where it names nothing and the corpus holds the
 * report's data, that the runtime prints of `after` what it printed of
 * `report` that pays or is signed, or refuses `after`.
 */
function expectReach(id: string, report: ReportDefinition, after: ReportDefinition, expected: readonly Reach[], said: string): void {
  const reached = reachChanges(report, after)
  expect(reached, said).toEqual(expected)
  const held = REPORTS.get(id) as Case
  if (reached.length > 0 || held.data === undefined) return
  const now = printed(after, held)
  if (now === undefined) return
  expect(now, `${said}, as the runtime prints it`).toEqual(PRINTED.get(id))
  HELD_TO_THE_RUNTIME.set(id, (HELD_TO_THE_RUNTIME.get(id) ?? 0) + 1)
}

/** What `reachChanges` should name of `report` with its aggregate `id` declared anew: each payment that reads it, each that reads the e-invoice's totals where the e-invoice reads it, each code whose condition reads it, and each role a place asks on a condition that reads it. */
function readersOf(report: ReportDefinition, id: string): readonly Reach[] {
  const held = payments(report)
  const invoice = held.some(({ reach, read }) => reach.reaches === 'eInvoice' && read.aggregates.has(id))
  const reads = held.flatMap(({ reach, read, chain }): Reach[] => {
    if (reach.reaches === 'eInvoice') return invoice ? [reach] : []
    if (read.aggregates.has(id) || (invoice && read.invoice)) return [reach]
    return reach.reaches === 'epcQrCode' && chain?.aggregates.has(id) === true ? [{ ...reach, change: 'condition' }] : []
  })
  const roles = [...asked(report).keys()].filter((role) =>
    components(report).some(
      ({ component, chain }) => component.kind === 'signingPlace' && component.signer === role && readsOf(report, chain).aggregates.has(id),
    ),
  )
  return [...reads, ...roles.map((role): Reach => ({ reaches: 'signers', role }))]
}

/** `report` with its aggregate `id` declared anew, rounded otherwise, so that the total it gives is another. */
function redeclared(report: ReportDefinition, id: string): ReportDefinition {
  const { id: _id, ...declared } = report.aggregates.find((aggregate) => aggregate.id === id) as ReportDefinition['aggregates'][number]
  const mode = declared.rounding?.mode === 'half-even' ? 'half-away-from-zero' : 'half-even'
  return accepted(putAggregate(report, id, { ...declared, rounding: { scale: 4, mode } }))
}

/** Each aggregate every report declares: the report's id, the aggregate's, the report, and what declaring it anew reaches. */
const AGGREGATES = CASES.flatMap(([report, definition]) => definition.aggregates.map(({ id }) => [report, id, definition, readersOf(definition, id)] as const))

/** `report` with the component `id` replaced by `change` of it, wherever it stands. */
function withComponent(report: ReportDefinition, id: string, change: (component: Record<string, unknown>) => Record<string, unknown>): ReportDefinition {
  const replace = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(replace)
    if (typeof value !== 'object' || value === null) return value
    const record = value as Record<string, unknown>
    if (record.id === id && typeof record.kind === 'string') return change(record)
    return Object.fromEntries(Object.entries(record).map(([key, member]) => [key, replace(member)]))
  }
  return { ...report, regions: replace(report.regions) as ReportDefinition['regions'] }
}

/** `record` with `member` taken away where it holds one, and given one where it holds none. */
function toggled(record: Record<string, unknown>, member: string): Record<string, unknown> {
  if (!Object.hasOwn(record, member)) return { ...record, [member]: 'toggled' }
  const { [member]: _gone, ...rest } = record
  return rest
}

/** The path of every string, number and boolean in `value`, each a list of keys. */
function leaves(value: unknown, path: readonly string[] = []): readonly (readonly string[])[] {
  if (typeof value !== 'object' || value === null) return [path]
  return Object.entries(value).flatMap(([key, member]) => leaves(member, [...path, key]))
}

/** `value` with the leaf at `path` changed: a string longer, a number larger, a boolean the other. */
function changedAt(value: unknown, [key, ...rest]: readonly string[]): unknown {
  if (key === undefined) return typeof value === 'string' ? `${value}·` : typeof value === 'number' ? value + 1 : value !== true
  if (Array.isArray(value)) return value.map((member: unknown, index) => (String(index) === key ? changedAt(member, rest) : member))
  const record = value as Record<string, unknown>
  return { ...record, [key]: changedAt(record[key], rest) }
}

/** Each component of `kind` in every report: the report's id, the component's, the report, the component, and the ids of the containers that hold it. */
function every<K extends 'epcQrCode' | 'signingPlace'>(
  kind: K,
): readonly (readonly [string, string, ReportDefinition, Extract<Component, { kind: K }>, readonly string[]])[] {
  return CASES.flatMap(([id, report]) => {
    const found = walkComponents(report)
    return found.flatMap(({ component, path }) => {
      if (component.kind !== kind) return []
      const holders = found.filter((holder) => path.startsWith(`${holder.path}/`)).map((holder) => holder.component.id)
      return [[id, component.id, report, component as Extract<Component, { kind: K }>, holders] as const]
    })
  })
}

const CODES = every('epcQrCode')
const PLACES = every('signingPlace')
const PARTS = CASES.flatMap(([id, report]) =>
  (['paymentPart', 'eInvoice'] as const).flatMap((part) => (report[part] === undefined ? [] : [[id, part, report] as const])),
)

/** Each e-invoice the corpus holds: the report's id, the report, and its lines' table. */
const LINE_TABLES = CASES.flatMap(([id, report]) => {
  const table = walkComponents(report).find(({ component }) => component.kind === 'table' && component.id === report.eInvoice?.lines.table)?.component
  return table?.kind === 'table' ? [[id, report, table] as const] : []
})

/** Each text component of a report that pays, printing an account in its words: the report's id, the report and the text's id. */
const PRINTING_ACCOUNTS = CASES.flatMap(([id, report]) =>
  report.paymentPart === undefined && report.eInvoice === undefined && codesIn(report.regions).length === 0
    ? []
    : components(report).flatMap(({ component }) =>
        component.kind === 'text' &&
        accountsIn({ ...report, regions: { ...report.regions, body: [component], summary: [], reportHeader: [], pageHeader: [], pageFooter: [] } }).size > 0
          ? [[id, report, component.id] as const]
          : [],
      ),
)

/** That `id`, and each container that holds it, `holders`, moved to every place it may go in the report `reportId`, is named as the oracle says. */
function expectMovesAsTheOracleSays(reportId: string, report: ReportDefinition, id: string, holders: readonly string[]): void {
  for (const moved of [id, ...holders]) {
    const targets = validLocations(report, moved)
    if (moved === id) expect(targets.length, `${id} may go nowhere else`).toBeGreaterThan(1)
    for (const target of targets) {
      const after = accepted(moveComponent(report, moved, target))
      expectReach(reportId, report, after, oracle(report, after), `${moved} to ${JSON.stringify(target)}`)
    }
  }
}

describe('what the sweep holds', () => {
  // A sweep over nothing passes: the corpus holds codes, places and both
  // parts, or the cases below would hold none of them.
  test('finds EPC QR codes, signing places, payment parts and e-invoices in the corpus', () => {
    expect([CODES.length > 0, PLACES.length > 0]).toEqual([true, true])
    expect(new Set(PARTS.map(([, part]) => part))).toEqual(new Set(['paymentPart', 'eInvoice']))
  })

  // A starter whose bill or code asks for a total, one whose code asks
  // for the e-invoice's amount due, and a total no payment reads: without
  // each, the cases below prove one half. No starter's e-invoice reads an
  // aggregate; report-core's case holds one that does.
  test('finds an aggregate a bill and a code read, a payment that reads the e-invoice, and an aggregate no payment reads', () => {
    const reached = new Set(AGGREGATES.flatMap(([, , , readers]) => readers.map(({ reaches }) => reaches)))
    expect(reached).toEqual(new Set(['paymentPart', 'epcQrCode']))
    expect(CASES.some(([, report]) => payments(report).some(({ reach, read }) => reach.reaches !== 'eInvoice' && read.invoice))).toBe(true)
    expect(AGGREGATES.some(([, , , readers]) => readers.length === 0)).toBe(true)
  })

  // An invoice that prints its account beside its code, an e-invoice whose
  // page prints its totals, and a role asked to sign and to date: without
  // each, the oracle's half for it is never asked.
  test('finds an account printed in words, totals an e-invoice prints, and a role that signs and dates', () => {
    expect(PRINTING_ACCOUNTS.length).toBeGreaterThan(0)
    expect(LINE_TABLES.some(([, report]) => Object.keys(totalsPrinted(report)).length > 0)).toBe(true)
    expect(PLACES.some(([, , , place]) => place.mark === 'date')).toBe(true)
  })

  // The runtime holds what is named nothing only for a report whose data
  // the corpus holds: every one but the site visit's, read from a form.
  test('holds the data of every report but the site visit, which its form gives', () => {
    expect(CASES.filter(([, , held]) => held.data === undefined).map(([id]) => id)).toEqual(['site-visit-report'])
  })

  test('finds no QR code in any report', () => {
    expect(CASES.filter(([, report]) => holdsQrCode(report.regions)).map(([id]) => id)).toEqual([])
  })
})

describe.each(CASES)('%s', (id, report) => {
  const all = walkComponents(report).map(({ component }) => component)

  // An edit hands back the validator's copy: a part or a code compared by
  // identity, or by its members' order, would be reached by every edit.
  test("names nothing between it and the validator's copy of it", () => {
    const outcome = validateReport(report)
    if (!outcome.valid) throw new Error('the report is not valid')
    expectReach(id, report, outcome.report, [], 'the copy')
  })

  // A component taken away takes every EPC QR code it holds, each a
  // payment the report no longer asks for; the totals an e-invoice's page
  // prints and the accounts the words print where it held them; and the
  // places it held, a person asked otherwise where no other place asks
  // them as they did.
  test(
    'names, of each component taken away, what it took with it',
    () => {
      let removed = 0
      for (const component of all) {
        const after = committed(removeComponent(report, component.id))
        if (after === undefined) continue
        removed += 1
        expectReach(id, report, after, oracle(report, after), component.id)
      }
      expect(removed).toBeGreaterThan(0)
    },
    RESOLVING,
  )

  // A copy of a code pays again whomever the code pays, and a copy of an
  // e-invoice's totals prints them again; a copy of a place asks a role
  // already asked, and a copy of an account prints the same account.
  test(
    'names, of each component duplicated, what its copy adds',
    () => {
      let duplicated = 0
      for (const component of all) {
        const after = committed(duplicateComponent(report, component.id))
        if (after === undefined) continue
        duplicated += 1
        expectReach(id, report, after, oracle(report, after), component.id)
      }
      expect(duplicated).toBeGreaterThan(0)
    },
    RESOLVING,
  )
})

describe('an EPC QR code', () => {
  // Each member of a code is a term or a placement, by report-core's table:
  // a term changed is named, whatever value it held or holds; a condition
  // is named as one, since a code that does not print pays nobody; any
  // other placement changed is not. A member is taken away or given a
  // value as it stands, one the validator would refuse among them, since
  // what is compared is the value; where one the runtime prints is named
  // nothing, what it prints is held to the report's own.
  test.each(CODES)("%s's %s is named for each term changed alone, for its condition, and for no other placement", (reportId, id, report) => {
    for (const [member, role] of Object.entries(EPC_MEMBERS)) {
      if (member === 'id' || member === 'kind') continue
      const expected: readonly Reach[] =
        role === 'term' ? [{ reaches: 'epcQrCode', id, change: 'terms' }] : member === 'visibleWhen' ? [{ reaches: 'epcQrCode', id, change: 'condition' }] : []
      expectReach(
        reportId,
        report,
        withComponent(report, id, (found) => toggled(found, member)),
        expected,
        member,
      )
    }
  })

  // Where a code stands says nothing of whom it pays, where it prints as
  // it did.
  test.each(CODES)(
    "%s's %s is named for each place it, or what holds it, may move to as the oracle says",
    (reportId, id, report, _code, holders) => {
      expectMovesAsTheOracleSays(reportId, report, id, holders)
    },
    RESOLVING,
  )
})

describe('a signing place', () => {
  // A role is whom a host maps to a person (0071): another is a person
  // asked for the first time, and the place's own asked otherwise where
  // no other place asks it as this one did. Its box and its caption are
  // what the place looks like; its mark is whether it asks its role to
  // sign, named where no other place asks the role to sign as it did.
  test.each(PLACES)(
    "%s's %s is named for another role, for its mark where that changes who signs, and not for its box or caption",
    (reportId, id, report, place) => {
      const signer = accepted(updateComponent(report, id, 'signingPlace', { signer: `${place.signer}_other` }))
      expectReach(reportId, report, signer, [{ reaches: 'signingPlace', id }, ...oracle(report, signer)], 'another role')
      const patches = [
        { mark: place.mark === 'date' ? 'signature' : 'date' },
        { width: place.width - 1 },
        { height: place.height - 1 },
        { caption: [{ kind: 'text', text: 'Signed' }] },
      ] as const
      for (const patch of patches) {
        const after = accepted(updateComponent(report, id, 'signingPlace', patch))
        expectReach(reportId, report, after, oracle(report, after), JSON.stringify(patch))
      }
    },
  )

  // Where a place stands says nothing of whom it asks, where it prints as
  // it did.
  test.each(PLACES)(
    "%s's %s is named for each place it, or what holds it, may move to as the oracle says",
    (reportId, id, report, _place, holders) => {
      expectMovesAsTheOracleSays(reportId, report, id, holders)
    },
    RESOLVING,
  )
})

describe('the payment part and the e-invoice', () => {
  // Each is compared whole: a value deep in either, a creditor's town or a
  // line's rate, changed alone as it stands, valid or not, is a payment
  // reached as surely as its account, and so is the part taken away. A
  // payment that asks for the e-invoice's totals, an EPC QR code's amount
  // due, is reached with it.
  test.each(PARTS)("%s's %s is named for every value it holds changed alone, and for itself taken away", (_report, part, report) => {
    const held = report[part]
    const expected = payments(report)
      .filter(({ reach, read }) => reach.reaches === part || (part === 'eInvoice' && read.invoice))
      .map(({ reach }) => reach)
    for (const path of leaves(held)) {
      expect(reachChanges(report, { ...report, [part]: changedAt(held, path) }), path.join('/')).toEqual(expected)
    }
    const { [part]: _gone, ...without } = report
    expect(reachChanges(report, without)).toEqual(expected)
  })
})

describe("an e-invoice's lines", () => {
  /** What reaching the e-invoice of `report` names: the e-invoice, and each code that asks for its totals. */
  const invoiced = (report: ReportDefinition): readonly Reach[] =>
    payments(report)
      .filter(({ reach, read }) => reach.reaches === 'eInvoice' || read.invoice)
      .map(({ reach }) => reach)

  // The runtime reads each line from the value of the column the
  // e-invoice names for its term, in the order the table prints its rows,
  // which is the order the XML holds them in: another value or another
  // order is another invoice.
  test.each(LINE_TABLES)("%s's lines are named for a column they are read from given another value, and for another order", (reportId, report, table) => {
    const lines = report.eInvoice?.lines as NonNullable<ReportDefinition['eInvoice']>['lines']
    for (const term of Object.keys(E_INVOICE_LINE_COLUMNS) as (keyof typeof E_INVOICE_LINE_COLUMNS)[]) {
      const column = table.columns.find(({ id }) => id === lines[term]) as TableColumn
      const value = column.value
      if (value.kind !== 'field') throw new Error(`${column.id} prints no field`)
      const cel = term === 'name' ? `"· " + row.${value.field.field}` : `row.${value.field.field} * dec("1")`
      const after = accepted(updateColumn(report, table.id, column.id, { value: { kind: 'expression', expression: { cel } } }))
      expectReach(reportId, report, after, invoiced(report), `${term} read from ${cel}`)
    }
    const direction = table.sort?.[0]?.direction === 'desc' ? 'asc' : 'desc'
    const sorted = accepted(setSort(report, table.id, [{ field: { dataset: 'detail', field: 'description' }, direction }]))
    expectReach(reportId, report, sorted, invoiced(report), 'sorted otherwise')
  })

  // A column's format prints a line's value and never changes it: one
  // with more places than the data's, named nothing, prints the XML the
  // report printed.
  test.each(LINE_TABLES)("%s's lines are named nothing for a column they are read from printed at more places", (reportId, report, table) => {
    const lines = report.eInvoice?.lines as NonNullable<ReportDefinition['eInvoice']>['lines']
    for (const term of ['quantity', 'netPrice', 'netAmount'] as const) {
      const column = table.columns.find(({ id }) => id === lines[term]) as TableColumn
      const after = accepted(
        updateColumn(report, table.id, column.id, {
          value: { ...column.value, format: { kind: 'number', scale: 6, grouping: false } } as TableColumn['value'],
        }),
      )
      expectReach(reportId, report, after, [], `${term} at six places`)
    }
  })
})

describe('an account the words print', () => {
  // An invoice prints the account it is paid into beside its code: another
  // account written there redirects whoever pays from the page, the code
  // as it was.
  test.each(PRINTING_ACCOUNTS)("%s's %s is named for another account written in its place", (reportId, report, id) => {
    const after = accepted(updateComponent(report, id, 'text', { content: [{ kind: 'text', text: 'IBAN: DE89 3704 0044 0532 0130 00' }] }))
    expectReach(reportId, report, after, [{ reaches: 'printedAccount' }], id)
  })
})

describe('what a payment reads', () => {
  // A bill's, an invoice's or a code's amount that reads a total pays
  // what the total sums: the total declared anew is a payment changed
  // with every member as it was. A total no payment reads is the page's.
  test.each(AGGREGATES)("%s's %s declared anew names every payment that reads it, and nothing else", (reportId, id, report, readers) => {
    expectReach(reportId, report, redeclared(report, id), readers, id)
  })
})

describe('what the runtime holds', () => {
  // Every report whose data the corpus holds had an edit named nothing
  // resolved and held to what it printed: a sweep whose every such edit
  // the runtime refused would hold nothing to it.
  test('held an edit of every report whose data the corpus holds to what the runtime prints', () => {
    expect([...PRINTED.keys()].filter((id) => (HELD_TO_THE_RUNTIME.get(id) ?? 0) === 0)).toEqual([])
  })
})
