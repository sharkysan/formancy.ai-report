/**
 * A text that prints a gap where a value it reads is missing, and says
 * nothing of what should print then (0113).
 *
 * "Valid until ." reaches a customer, in a final render, without an error
 * anywhere: a field that may be null is allowed to be. So a text that
 * reads such a field, or a parameter a host may leave out, with other
 * words or values around it, is warned of until it says what prints
 * (`whenMissing`), or its condition, or one of what it stands in, proves
 * the value is there. A field that prints alone leaves an empty line and
 * breaks no sentence, so it is not said; nor is a value of white space,
 * which only the data shows, and which the runtime counts as missing once
 * the text has said what to do.
 */
import { walkComponents } from '@formancy/report-spec'
import type { Inline, ReportDefinition, TextComponent } from '@formancy/report-spec'
import { provenPresent } from '../expressions/present.js'
import { READ_AS } from '../expressions/reads.js'
import { diagnostic } from './codes.js'
import type { Diagnostic } from './codes.js'
import { sentence } from './sentences.js'

/** The value `run` reads that may be missing, as an expression names it and as its label says it; undefined for a run that always prints something, or computes. */
function mayMiss(report: ReportDefinition, run: Inline): { readonly member: string; readonly label: string } | undefined {
  if (run.kind === 'field') {
    const field = report.datasets[run.field.dataset]?.fields.find(({ id }) => id === run.field.field)
    return field?.nullable === true ? { member: `${READ_AS[run.field.dataset]}.${field.id}`, label: field.label } : undefined
  }
  if (run.kind !== 'parameter') return undefined
  const parameter = report.parameters.find(({ id }) => id === run.parameter)
  return parameter === undefined || parameter.required || parameter.default !== undefined
    ? undefined
    : { member: `params.${parameter.id}`, label: parameter.label }
}

/** Whether `run` prints something a gap would show beside: a value, a page's number, or words that are more than white space. */
const printsBeside = (run: Inline): boolean => run.kind !== 'text' || run.text.trim() !== ''

/** The labels of what `text` prints a gap for, each once, where every condition in `proven` holds; none where it reads nothing beside it. */
function gapsOf(report: ReportDefinition, text: TextComponent, proven: ReadonlySet<string>): readonly string[] {
  if (text.content.filter(printsBeside).length < 2) return []
  const missing = text.content.flatMap((run) => mayMiss(report, run) ?? [])
  return [...new Set(missing.filter(({ member }) => !proven.has(member)).map(({ label }) => label))]
}

/**
 * The labels of what the text `id` reads that may be missing, each once,
 * where no condition of its own or around it proves it there: what
 * `whenMissing` is a question about (0113). Of any other value the data
 * without it is refused, and the text says nothing of it.
 */
export function missingValues(report: ReportDefinition, id: string): readonly string[] {
  const conditioned: { readonly path: string; readonly proven: ReadonlySet<string> }[] = []
  for (const { component, path } of walkComponents(report)) {
    if (component.visibleWhen !== undefined) conditioned.push({ path, proven: provenPresent(component.visibleWhen.cel) })
    if (component.id !== id || component.kind !== 'text') continue
    const proven = new Set(conditioned.filter((outer) => path === outer.path || path.startsWith(`${outer.path}/`)).flatMap((outer) => [...outer.proven]))
    return [...new Set(component.content.flatMap((run) => mayMiss(report, run) ?? []).flatMap(({ member, label }) => (proven.has(member) ? [] : [label])))]
  }
  return []
}

export function gapDiagnostics(report: ReportDefinition): Diagnostic[] {
  const found: Diagnostic[] = []
  const conditioned: { readonly path: string; readonly proven: ReadonlySet<string> }[] = []
  for (const { component, path } of walkComponents(report)) {
    // The walk meets what holds a component before the component.
    if (component.visibleWhen !== undefined) conditioned.push({ path, proven: provenPresent(component.visibleWhen.cel) })
    if (component.kind !== 'text' || component.whenMissing !== undefined) continue
    const around = conditioned.filter((outer) => path === outer.path || path.startsWith(`${outer.path}/`))
    const gaps = gapsOf(report, component, new Set(around.flatMap(({ proven }) => [...proven])))
    if (gaps.length === 0) continue
    const said = sentence('gapInText', { id: component.id, labels: { items: gaps, join: 'or' } })
    found.push(diagnostic('gap-in-text', said, { path: `${path}/whenMissing`, componentId: component.id }))
  }
  return found
}
