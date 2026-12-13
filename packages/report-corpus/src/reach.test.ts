import {
  duplicateComponent,
  EPC_MEMBERS,
  moveComponent,
  putAggregate,
  reachChanges,
  removeComponent,
  updateComponent,
  validLocations,
} from '@formancy/report-core'
import type { CommandOutcome, Reach } from '@formancy/report-core'
import { E_INVOICE_LINE_COLUMNS, validateReport, walkComponents } from '@formancy/report-spec'
import type { Component, ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { SITE_VISIT_REPORT } from './forms/site-visit.js'
import { E_INVOICE_SAMPLES, EURO_INVOICE_SAMPLES, INVOICE_LANGUAGES, INVOICE_SAMPLES, STARTERS, XRECHNUNG_SAMPLES } from './starters/index.js'

/**
 * report-core's `reachChanges` (0095) over every report the corpus holds,
 * as `report-size.test.ts` holds them: whom a payment reaches and of whom
 * a signature is asked, named wherever an edit changes either in a
 * starter's payment part, e-invoice, EPC QR codes, signing places and the
 * aggregates its payments read, and nothing named for a component taken
 * away, duplicated or moved, or an aggregate declared anew, that changes
 * neither. What each edit should name is found by walks of this file's
 * own and a reading of each expression's text, never report-core's. The
 * corpus holds no QR code in a report, which the sweep says; report-core's
 * `reach.test.ts` holds one.
 */

/** Every report the corpus holds, once each: the starters and the samples that share their definitions, then the site visit's and the invoice in four languages (0063). */
const REPORTS = new Map<string, ReportDefinition>([
  ...[...STARTERS, ...INVOICE_SAMPLES, ...EURO_INVOICE_SAMPLES, ...E_INVOICE_SAMPLES, ...XRECHNUNG_SAMPLES].map(
    (starter) => [starter.id, starter.report] as const,
  ),
  ['site-visit-report', SITE_VISIT_REPORT],
  [INVOICE_LANGUAGES.id, INVOICE_LANGUAGES],
])

const CASES = [...REPORTS]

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
    if (/(?<![\w.])(?:invoice|vatBasis|vatAmount)\b/.test(record.cel)) into.invoice = true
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

/**
 * Each payment `report` holds, as `reachChanges` names it reached, and
 * what it reads, in the order it names them: the payment part, the
 * e-invoice with the values of the columns its lines are read from, and
 * each EPC QR code by its terms.
 */
function payments(report: ReportDefinition): readonly { readonly reach: Reach; readonly read: Read }[] {
  const components = walkComponents(report).map(({ component }) => component)
  const lines = report.eInvoice?.lines
  const table = components.find((component) => component.kind === 'table' && component.id === lines?.table)
  const named = lines === undefined ? [] : Object.keys(E_INVOICE_LINE_COLUMNS).map((term) => lines[term as keyof typeof E_INVOICE_LINE_COLUMNS])
  const columns = table?.kind === 'table' ? table.columns.filter((column) => named.includes(column.id)).map((column) => column.value) : []
  const terms = Object.entries(EPC_MEMBERS).flatMap(([member, role]) => (role === 'term' ? [member] : []))
  return [
    ...(report.paymentPart === undefined ? [] : [{ reach: { reaches: 'paymentPart' } as const, read: readsOf(report, [report.paymentPart]) }]),
    ...(report.eInvoice === undefined ? [] : [{ reach: { reaches: 'eInvoice' } as const, read: readsOf(report, [report.eInvoice, ...columns]) }]),
    ...components.flatMap((component) =>
      component.kind === 'epcQrCode'
        ? [
            {
              reach: { reaches: 'epcQrCode', id: component.id, change: 'terms' } as const,
              read: readsOf(
                report,
                terms.map((term) => (component as unknown as Record<string, unknown>)[term]),
              ),
            },
          ]
        : [],
    ),
  ]
}

/** What `reachChanges` should name of `report` with its aggregate `id` declared anew: each payment that reads it, and each that reads the e-invoice's totals where the e-invoice reads it. */
function readersOf(report: ReportDefinition, id: string): readonly Reach[] {
  const held = payments(report)
  const invoice = held.some(({ reach, read }) => reach.reaches === 'eInvoice' && read.aggregates.has(id))
  return held
    .filter(({ reach, read }) => (reach.reaches === 'eInvoice' ? invoice : read.aggregates.has(id) || (invoice && read.invoice)))
    .map(({ reach }) => reach)
}

/** `report` with its aggregate `id` declared anew, rounded otherwise, so that the total it gives is another. */
function redeclared(report: ReportDefinition, id: string): ReportDefinition {
  const { id: _id, ...declared } = report.aggregates.find((aggregate) => aggregate.id === id) as ReportDefinition['aggregates'][number]
  const mode = declared.rounding?.mode === 'half-even' ? 'half-away-from-zero' : 'half-even'
  return accepted(putAggregate(report, id, { ...declared, rounding: { scale: 4, mode } }))
}

/** Each aggregate every report declares: the report's id, the aggregate's, the report, and the payments that read it. */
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

/** That neither `id` nor any container that holds it, `holders`, moved to any place it may go in `report`, is named. */
function expectMovesReachNothing(report: ReportDefinition, id: string, holders: readonly string[]): void {
  for (const moved of [id, ...holders]) {
    const targets = validLocations(report, moved)
    if (moved === id) expect(targets.length, `${id} may go nowhere else`).toBeGreaterThan(1)
    for (const target of targets)
      expect(reachChanges(report, accepted(moveComponent(report, moved, target))), `${moved} to ${JSON.stringify(target)}`).toEqual([])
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

  // The removals below name the codes and the roles a component held and
  // would miss a QR code's: one in a starter is a case this sweep must be
  // given first.
  test('finds no QR code in any report', () => {
    expect(CASES.filter(([, report]) => holdsQrCode(report.regions)).map(([id]) => id)).toEqual([])
  })
})

describe.each(CASES)('%s', (_id, report) => {
  const components = walkComponents(report).map(({ component }) => component)

  // An edit hands back the validator's copy: a part or a code compared by
  // identity, or by its members' order, would be reached by every edit.
  test("names nothing between it and the validator's copy of it", () => {
    const outcome = validateReport(report)
    if (!outcome.valid) throw new Error('the report is not valid')
    expect(reachChanges(report, outcome.report)).toEqual([])
  })

  // A component taken away takes every EPC QR code it holds, each a
  // payment the report no longer asks for, and every role whose last
  // place it held, a person the report no longer asks to sign; a place
  // taken away while another asks its role changes nothing.
  test('names, of each component taken away, the EPC QR codes it held and the roles no place asks any longer, and nothing else', () => {
    let removed = 0
    for (const component of components) {
      const after = committed(removeComponent(report, component.id))
      if (after === undefined) continue
      removed += 1
      const left = new Set(rolesIn(after.regions))
      const expected = [
        ...codesIn(component).map((id): Reach => ({ reaches: 'epcQrCode', id, change: 'removed' })),
        ...rolesIn(report.regions)
          .filter((role) => !left.has(role))
          .map((role): Reach => ({ reaches: 'signers', role, change: 'removed' })),
      ]
      expect(reachChanges(report, after), component.id).toEqual(expected)
    }
    expect(removed).toBeGreaterThan(0)
  })

  // A copy of a code pays again whomever the code pays; a copy of a place
  // asks a role already asked.
  test('names, of each component duplicated, the EPC QR codes its copy holds and nothing else', () => {
    let duplicated = 0
    for (const component of components) {
      const after = committed(duplicateComponent(report, component.id))
      if (after === undefined) continue
      duplicated += 1
      const reached = reachChanges(report, after).map((reach) => (reach.reaches === 'epcQrCode' ? reach.change : reach.reaches))
      expect(reached, component.id).toEqual(codesIn(component).map(() => 'inserted'))
    }
    expect(duplicated).toBeGreaterThan(0)
  })
})

describe('an EPC QR code', () => {
  // Each member of a code is a term or a placement, by report-core's table:
  // a term changed is named, whatever value it held or holds; a placement
  // changed is not. A member is taken away or given a value as it stands,
  // one the validator would refuse among them, since what is compared is
  // the value.
  test.each(CODES)("%s's %s is named for each term changed alone, and for no placement", (_report, id, report) => {
    for (const [member, role] of Object.entries(EPC_MEMBERS)) {
      if (member === 'id' || member === 'kind') continue
      const expected: readonly Reach[] = role === 'term' ? [{ reaches: 'epcQrCode', id, change: 'terms' }] : []
      expect(
        reachChanges(
          report,
          withComponent(report, id, (found) => toggled(found, member)),
        ),
        member,
      ).toEqual(expected)
    }
  })

  // Where a code stands says nothing of whom it pays.
  test.each(CODES)("%s's %s is named for no place it, or what holds it, may move to", (_report, id, report, _code, holders) => {
    expectMovesReachNothing(report, id, holders)
  })
})

describe('a signing place', () => {
  // A role is whom a host asks to sign at the place (0071): another is a
  // person asked for the first time, and the place's own no longer asked
  // where no other place asks it. Its mark, its box and its caption are
  // what the place looks like.
  test.each(PLACES)("%s's %s is named for another role, and not for its mark, box or caption", (_report, id, report, place) => {
    const signer = accepted(updateComponent(report, id, 'signingPlace', { signer: `${place.signer}_other` }))
    const still = rolesIn(signer.regions).includes(place.signer)
    expect(reachChanges(report, signer)).toEqual<Reach[]>([
      { reaches: 'signingPlace', id },
      ...(still ? [] : [{ reaches: 'signers', role: place.signer, change: 'removed' } as const]),
      { reaches: 'signers', role: `${place.signer}_other`, change: 'added' },
    ])
    const patches = [
      { mark: place.mark === 'date' ? 'signature' : 'date' },
      { width: place.width - 1 },
      { height: place.height - 1 },
      { caption: [{ kind: 'text', text: 'Signed' }] },
    ] as const
    for (const patch of patches) expect(reachChanges(report, accepted(updateComponent(report, id, 'signingPlace', patch))), JSON.stringify(patch)).toEqual([])
  })

  // Where a place stands says nothing of whom it asks.
  test.each(PLACES)("%s's %s is named for no place it, or what holds it, may move to", (_report, id, report, _place, holders) => {
    expectMovesReachNothing(report, id, holders)
  })
})

describe('the payment part and the e-invoice', () => {
  // Each is compared whole: a value deep in either, a creditor's town or a
  // line's rate, changed alone as it stands, valid or not, is a payment
  // reached as surely as its account, and so is the part taken away. A payment that asks for the
  // e-invoice's totals, an EPC QR code's amount due, is reached with it.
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

describe('what a payment reads', () => {
  // A bill's, an invoice's or a code's amount that reads a total pays
  // what the total sums: the total declared anew is a payment changed
  // with every member as it was. A total no payment reads is the page's.
  test.each(AGGREGATES)("%s's %s declared anew names every payment that reads it, and nothing else", (_report, id, report, readers) => {
    expect(reachChanges(report, redeclared(report, id))).toEqual(readers)
  })
})
