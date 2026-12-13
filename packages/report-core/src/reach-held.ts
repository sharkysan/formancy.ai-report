/**
 * Where each component of a report stands, for `reach.ts` (0095): each
 * with its effective condition, what keeps it from printing.
 *
 * A component prints only where its own condition holds and so does every
 * container's that holds it, for the runtime's `lower.ts` lowers nothing
 * of a component whose condition fails; and only on the pages its region
 * prints on: the renderer prints the page header on every page but page 1
 * where the report gives page 1 a header of its own (0060), and the page
 * footer on every page but the last where the report carries a QR-bill,
 * whose slip stands there in its place (0022, the renderer's
 * `definition.ts`). Nothing else leaves a component out: a page break, a
 * kept block and a column print what they hold, and what cannot fit is
 * refused, never dropped (0003).
 *
 * The effective condition is all of that, outermost first: the page its
 * region leaves out, if any, then each condition from the outermost
 * container down to the component's own, each an expression compared by
 * value. A component moved among containers that hold no condition, in
 * regions that print on every page, keeps it.
 */
import { walkComponents } from '@formancy/report-spec'
import type { Component, Expression, RegionName, ReportDefinition } from '@formancy/report-spec'

/** A page a region does not print on: page 1 for the page header beside page 1's own, the last page for the page footer beside a QR-bill's slip. */
export interface PageLeftOut {
  readonly notOn: 'page 1' | 'the last page'
}

/** What keeps a component from printing, outermost first: a page its region leaves out, then each condition. Empty where nothing does. */
export type Condition = readonly (PageLeftOut | Expression)[]

/** A component and its effective condition. */
export interface Placed<C extends Component = Component> {
  readonly component: C
  readonly condition: Condition
}

/** The kinds of component a reach is decided over by its id. */
export type HeldKind = 'epcQrCode' | 'qrCode' | 'signingPlace' | 'table'

/** The components of each kind a reach is decided over, by their ids, in document order; and every component, in document order. */
export type Held = { readonly [K in HeldKind]: ReadonlyMap<string, Placed<Extract<Component, { kind: K }>>> } & { readonly all: readonly Placed[] }

const HELD_KINDS: ReadonlySet<string> = new Set<HeldKind>(['epcQrCode', 'qrCode', 'signingPlace', 'table'])

/** Every component of `report`, placed, from one walk: report-spec's, a container before what it holds. */
export function held(report: ReportDefinition): Held {
  const found = { epcQrCode: new Map(), qrCode: new Map(), signingPlace: new Map(), table: new Map(), all: [] as Placed[] }
  // The condition each container the walk is inside holds, by its depth, or none.
  const enclosing: (Expression | undefined)[] = []
  for (const { component, region, depth } of walkComponents(report)) {
    enclosing.length = depth
    const own = component.visibleWhen
    const conditions = [...enclosing, own].filter((condition): condition is Expression => condition !== undefined)
    const placed = { component, condition: [...leftOut(report, region), ...conditions] }
    enclosing.push(own)
    found.all.push(placed)
    if (HELD_KINDS.has(component.kind)) found[component.kind as HeldKind].set(component.id, placed)
  }
  return found
}

/** The page `region` does not print on in `report`, if any. */
function leftOut(report: ReportDefinition, region: RegionName): readonly PageLeftOut[] {
  if (region === 'pageHeader' && report.regions.firstPageHeader !== undefined) return [{ notOn: 'page 1' }]
  if (region === 'pageFooter' && report.paymentPart !== undefined) return [{ notOn: 'the last page' }]
  return []
}
