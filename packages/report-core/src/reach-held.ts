/**
 * Where each component of a report stands, for `reach.ts` (0095): each
 * with its effective condition, what keeps it from printing, and its
 * styling, what it prints in.
 *
 * A component prints only where its own condition holds and so does every
 * container's that holds it, for the runtime's `lower.ts` lowers nothing
 * of a component whose condition fails; and only on the pages its region
 * prints on, by report-spec's `pageLeftOff`, the rule the renderer draws
 * the page regions by: the page header is left off page 1 where the
 * report gives page 1 a header of its own (0060), and the page footer
 * off the last page where the report carries a QR-bill, whose slip stands
 * there in its place (0022). Nothing else leaves a component out: a page
 * break, a kept block and a column print what they hold, and what cannot
 * fit is refused, never dropped (0003).
 *
 * The effective condition is all of that, outermost first: the page its
 * region is left off, if any, then each condition from the outermost
 * container down to the component's own, each an expression compared by
 * value. A component moved among containers that hold no condition, in
 * regions that print on every page, keeps it.
 *
 * The styling is each container's style, style rules and fill, outermost
 * first, then the component's own: the runtime lays a container's style
 * under what it holds (`styles.ts`), so a container restyled restyles what
 * it holds, and the renderer draws a section's fill as the cell its
 * blocks stand in (`content.ts`'s `sectionContent`), under what it holds.
 * A section's fill is the one fill drawn under a component: no other
 * container fills, and a rectangle is a block of its own beside the
 * others, never under one.
 */
import { pageLeftOff, walkComponents } from '@formancy/report-spec'
import type { Component, Expression, LeftOffPage, RegionName, ReportDefinition, StyleRule } from '@formancy/report-spec'

/** A page a region does not print on, by report-spec's `pageLeftOff`. */
export interface PageLeftOut {
  readonly notOn: LeftOffPage
}

/** What keeps a component from printing, outermost first: a page its region leaves out, then each condition. Empty where nothing does. */
export type Condition = readonly (PageLeftOut | Expression)[]

/** What one component lays over the style of what it holds, or draws under it, or prints in itself: its style, its style rules and, a section's, its fill. */
export interface Styled {
  readonly style: string | undefined
  readonly styleWhen: readonly StyleRule[] | undefined
  readonly fill: string | undefined
}

/** A component, its effective condition and its styling: each container's style and fill, outermost first, then its own. */
export interface Placed<C extends Component = Component> {
  readonly component: C
  readonly condition: Condition
  readonly styling: readonly Styled[]
}

/** The kinds of component a reach is decided over by its id. */
export type HeldKind = 'epcQrCode' | 'qrCode' | 'signingPlace' | 'table'

/** The components of each kind a reach is decided over, by their ids, in document order; and every component, in document order. */
export type Held = { readonly [K in HeldKind]: ReadonlyMap<string, Placed<Extract<Component, { kind: K }>>> } & { readonly all: readonly Placed[] }

const HELD_KINDS: ReadonlySet<string> = new Set<HeldKind>(['epcQrCode', 'qrCode', 'signingPlace', 'table'])

/** Every component of `report`, placed, from one walk: report-spec's, a container before what it holds. */
export function held(report: ReportDefinition): Held {
  const found = { epcQrCode: new Map(), qrCode: new Map(), signingPlace: new Map(), table: new Map(), all: [] as Placed[] }
  // The condition and the style each container the walk is inside holds, by its depth.
  const enclosing: (Expression | undefined)[] = []
  const styles: Styled[] = []
  for (const { component, region, depth } of walkComponents(report)) {
    enclosing.length = depth
    styles.length = depth
    const own = component.visibleWhen
    const conditions = [...enclosing, own].filter((condition): condition is Expression => condition !== undefined)
    const styled = { style: component.style, styleWhen: component.styleWhen, fill: component.kind === 'section' ? component.fill : undefined }
    const placed = { component, condition: [...leftOut(report, region), ...conditions], styling: [...styles, styled] }
    enclosing.push(own)
    styles.push(styled)
    found.all.push(placed)
    if (HELD_KINDS.has(component.kind)) found[component.kind as HeldKind].set(component.id, placed)
  }
  return found
}

/** The page `region` does not print on in `report`, if any, by report-spec's rule. */
function leftOut(report: ReportDefinition, region: RegionName): readonly PageLeftOut[] {
  const page = pageLeftOff(report, region)
  return page === undefined ? [] : [{ notOn: page }]
}
