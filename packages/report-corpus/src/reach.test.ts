import { duplicateComponent, EPC_MEMBERS, moveComponent, reachChanges, removeComponent, updateComponent, validLocations } from '@formancy/report-core'
import type { CommandOutcome, Reach } from '@formancy/report-core'
import { validateReport, walkComponents } from '@formancy/report-spec'
import type { Component, ReportDefinition } from '@formancy/report-spec'
import { describe, expect, test } from 'vitest'
import { SITE_VISIT_REPORT } from './forms/site-visit.js'
import { E_INVOICE_SAMPLES, EURO_INVOICE_SAMPLES, INVOICE_LANGUAGES, INVOICE_SAMPLES, STARTERS, XRECHNUNG_SAMPLES } from './starters/index.js'

/**
 * report-core's `reachChanges` (0095) over every report the corpus holds,
 * as `report-size.test.ts` holds them: whom a payment reaches and of whom
 * a signature is asked, named wherever an edit changes either in a
 * starter's payment part, e-invoice, EPC QR codes and signing places, and
 * nothing named for a component taken away, duplicated or moved that
 * changes neither.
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

/** The report an accepted outcome carries; fails the test with the refusal otherwise. */
function accepted(outcome: CommandOutcome): ReportDefinition {
  if (!outcome.ok) throw new Error(`refused: ${outcome.code} ${outcome.message}`)
  return outcome.report
}

/** The ids of the EPC QR codes `value` holds, itself among them, in document order, found by a walk of its own rather than report-spec's. */
function codesIn(value: unknown): readonly string[] {
  if (Array.isArray(value)) return value.flatMap(codesIn)
  if (typeof value !== 'object' || value === null) return []
  const record = value as Record<string, unknown>
  return [...(record.kind === 'epcQrCode' && typeof record.id === 'string' ? [record.id] : []), ...Object.values(record).flatMap(codesIn)]
}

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
  // payment the report no longer asks for, and nothing else a payment or a
  // signature rests on: a signing place taken away asks no role in place
  // of another.
  test('names, of each component taken away, the EPC QR codes it held and nothing else', () => {
    let removed = 0
    for (const component of components) {
      const outcome = removeComponent(report, component.id)
      if (!outcome.ok) continue
      removed += 1
      const expected = codesIn(component).map((id): Reach => ({ reaches: 'epcQrCode', id, change: 'removed' }))
      expect(reachChanges(report, outcome.report), component.id).toEqual(expected)
    }
    expect(removed).toBeGreaterThan(0)
  })

  // A copy of a code pays again whomever the code pays.
  test('names, of each component duplicated, the EPC QR codes its copy holds and nothing else', () => {
    let duplicated = 0
    for (const component of components) {
      const outcome = duplicateComponent(report, component.id)
      if (!outcome.ok) continue
      duplicated += 1
      const reached = reachChanges(report, outcome.report).map((reach) => (reach.reaches === 'epcQrCode' ? reach.change : reach.reaches))
      expect(reached, component.id).toEqual(codesIn(component).map(() => 'inserted'))
    }
    expect(duplicated).toBeGreaterThan(0)
  })
})

describe('an EPC QR code', () => {
  // Each member of a code is a term or a placement, by report-core's table:
  // a term changed is named, whatever value it held or holds; a placement
  // changed is not.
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
  // A role is whom a host asks to sign at the place (0071); its mark, its
  // box and its caption are what the place looks like.
  test.each(PLACES)("%s's %s is named for another role, and not for its mark, box or caption", (_report, id, report, place) => {
    const signer = updateComponent(report, id, 'signingPlace', { signer: `${place.signer}_other` })
    expect(reachChanges(report, accepted(signer))).toEqual<Reach[]>([{ reaches: 'signingPlace', id }])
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
  // line's rate, changed alone is a payment reached as surely as its
  // account, and so is the part taken away.
  test.each(PARTS)("%s's %s is named for every value it holds changed alone, and for itself taken away", (_report, part, report) => {
    const held = report[part]
    for (const path of leaves(held)) {
      expect(reachChanges(report, { ...report, [part]: changedAt(held, path) }), path.join('/')).toEqual<Reach[]>([{ reaches: part }])
    }
    const { [part]: _gone, ...without } = report
    expect(reachChanges(report, without)).toEqual<Reach[]>([{ reaches: part }])
  })
})
