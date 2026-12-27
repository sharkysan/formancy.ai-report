/**
 * The names a person calls a starter's parts by (0126), given beside the
 * template rather than in each component: what somebody who adapts an offer
 * looks for is a list of its own, and reads best as one.
 *
 * A part of several components is a section round them, which prints
 * nothing of its own, so a name changes no page: `scripts/samples.test.mjs`
 * holds every starter's PDF and Word file.
 */
import type { ReportDefinition } from '@formancy/report-runtime'

type Component = ReportDefinition['regions']['body'][number]

/** A part: the component of an id, or a section of an id of its own round the components `holds` names, which stand one after another. */
export type PartName = readonly [id: string, name: string, holds?: readonly string[]]

/** `components` with every part of `names` that stands among them, or under them, named. */
function withNames(components: readonly Component[], names: readonly PartName[], found: Set<string>): Component[] {
  const under = components.map((component): Component => {
    if (component.kind === 'columns')
      return { ...component, columns: component.columns.map((column) => ({ ...column, components: withNames(column.components, names, found) })) }
    if (component.kind === 'section' || component.kind === 'keepTogether') return { ...component, components: withNames(component.components, names, found) }
    return component
  })
  const out: Component[] = []
  for (let at = 0; at < under.length; at += 1) {
    const component = under[at] as Component
    const part = names.find(([id, , holds]) => (holds === undefined ? id : holds[0]) === component.id)
    if (part === undefined) {
      out.push(component)
      continue
    }
    const [id, name, holds] = part
    found.add(id)
    if (holds === undefined) {
      out.push({ ...component, name })
      continue
    }
    const held = under.slice(at, at + holds.length)
    if (held.map((each) => each.id).join() !== holds.join())
      throw new Error(`the part ${id} holds ${holds.join()}, and there stand ${held.map((each) => each.id).join()}`)
    out.push({
      id,
      kind: 'section',
      name,
      components: withNames(
        held,
        names.filter((each) => each !== part),
        found,
      ),
    })
    at += holds.length - 1
  }
  return out
}

/** `report` with its parts named; an Error for a part it does not hold. */
export function nameParts(report: ReportDefinition, names: readonly PartName[]): ReportDefinition {
  const found = new Set<string>()
  const regions = Object.fromEntries(Object.entries(report.regions).map(([region, components]) => [region, withNames(components, names, found)]))
  const lost = names.filter(([id]) => !found.has(id)).map(([id]) => id)
  if (lost.length > 0) throw new Error(`${report.id} has no part ${lost.join()}`)
  return { ...report, regions: regions as unknown as ReportDefinition['regions'] }
}
