/**
 * A total or a parameter taken away, every place that reads it written as
 * the replacement first (0158). A remove does not chase references, and an
 * expression is rewritten by the parser, never by a second reading of its
 * source. Where the replacement is none, a run that is that total or that
 * parameter goes; a place that cannot lose the run, and an expression that
 * still reads it, are refused, so that nothing is deleted silently.
 */
import type { Inline, ReportDefinition } from '@formancy/report-spec'
import { expressionSites } from './diagnostics/parts.js'
import { AGGREGATE_NAMES, expressionReads, PARAMETER_NAMES, readsMember, rewriteMember } from './expressions/reads.js'
import { quote, refuse } from './outcome.js'
import type { CommandOutcome } from './outcome.js'

/** Which declaration is being rewritten. */
export type ReadKind = 'aggregate' | 'parameter'

const namesOf = (kind: ReadKind): readonly string[] => (kind === 'aggregate' ? AGGREGATE_NAMES : PARAMETER_NAMES)

const INLINE = new Set(['text', 'field', 'parameter', 'expression', 'aggregate', 'pageNumber', 'pageCount'])

/** Whether `run` reads `id`. */
function readsRun(run: Inline, kind: ReadKind, id: string): boolean {
  return kind === 'aggregate' ? run.kind === 'aggregate' && run.aggregate === id : run.kind === 'parameter' && run.parameter === id
}

/** `run` written as `to`. */
function runWritten(run: Inline, kind: ReadKind, from: string, to: string): Inline {
  if (!readsRun(run, kind, from)) return run
  return kind === 'aggregate' && run.kind === 'aggregate' ? { ...run, aggregate: to } : run.kind === 'parameter' ? { ...run, parameter: to } : run
}

/** Whether `value` is one run: a kind of run, and no component id. */
function isRun(value: unknown): value is Inline {
  return value !== null && typeof value === 'object' && !('id' in value) && INLINE.has((value as { kind?: string }).kind ?? '')
}

/** Whether `value` is a list of runs. */
function isRuns(value: unknown): value is Inline[] {
  return Array.isArray(value) && value.every(isRun)
}

/** Whether any expression of `report` still reads `id`. */
export function expressionReadsId(report: ReportDefinition, kind: ReadKind, id: string): boolean {
  const names = namesOf(kind)
  return expressionSites(report).some((site) => readsMember(expressionReads([site.cel]), names, id))
}

/** Every run list of `value` written. A cell or a payment's text that would be left empty is refused. */
function runsWritten(value: unknown, kind: ReadKind, from: string, to: string | null): unknown {
  if (isRun(value)) {
    if (!readsRun(value, kind, from)) return value
    if (to === null) return undefined
    return runWritten(value, kind, from, to)
  }
  if (isRuns(value)) {
    if (to === null) return value.filter((run) => !readsRun(run, kind, from))
    return value.map((run) => runWritten(run, kind, from, to))
  }
  if (Array.isArray(value)) {
    const next = value.map((item) => runsWritten(item, kind, from, to))
    return next.some((item) => item === undefined) ? undefined : next
  }
  if (value === null || typeof value !== 'object') return value
  const next: Record<string, unknown> = {}
  for (const [key, held] of Object.entries(value)) {
    const written = runsWritten(held, kind, from, to)
    if (written === undefined) return undefined
    next[key] = written
  }
  return next
}

/** Every expression's source in `report`, rewritten. Undefined where one reads a name whole. */
function expressionsWritten(report: ReportDefinition, kind: ReadKind, from: string, to: string): ReportDefinition | undefined {
  const names = namesOf(kind)
  const rewrite = (cel: string): string | undefined => rewriteMember(cel, names, from, to)
  const walk = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(walk)
    if (value === null || typeof value !== 'object') return value
    const record = value as Record<string, unknown>
    const next: Record<string, unknown> = {}
    for (const [key, held] of Object.entries(record)) {
      if (key === 'cel' && typeof held === 'string') {
        const written = rewrite(held)
        if (written === undefined) return undefined
        next[key] = written
      } else next[key] = walk(held)
    }
    return next
  }
  const written = walk(report)
  return written === undefined ? undefined : (written as ReportDefinition)
}

/** Whether a run of `report` still reads `id`. */
function runReadsId(value: unknown, kind: ReadKind, id: string): boolean {
  if (isRun(value)) return readsRun(value, kind, id)
  if (isRuns(value)) return value.some((run) => readsRun(run, kind, id))
  if (Array.isArray(value)) return value.some((item) => runReadsId(item, kind, id))
  if (value === null || typeof value !== 'object') return false
  return Object.values(value).some((held) => runReadsId(held, kind, id))
}

/**
 * Every place that reads `from` written as `to`, and the declaration taken
 * away. `to` null takes the runs away and refuses while a place that cannot
 * lose the run, or an expression, still reads `from`.
 */
export function removeReads(report: ReportDefinition, kind: ReadKind, from: string, to: string | null): CommandOutcome {
  const list = kind === 'aggregate' ? report.aggregates : report.parameters
  if (!list.some((item) => item.id === from))
    return refuse('not-found', `no ${kind} is ${quote(from)}`, { path: kind === 'aggregate' ? '/aggregates' : '/parameters' })
  if (to !== null && !list.some((item) => item.id === to))
    return refuse('not-found', `no ${kind} is ${quote(to)}`, { path: kind === 'aggregate' ? '/aggregates' : '/parameters' })
  if (to === from) return { ok: true, report }
  const runs = runsWritten(report, kind, from, to)
  if (runs === undefined)
    return refuse('invalid-document', `a place that reads ${quote(from)} cannot be left empty; choose another ${kind}`, {
      path: kind === 'aggregate' ? '/aggregates' : '/parameters',
    })
  const writtenRuns = runs as ReportDefinition
  if (to === null) {
    if (expressionReadsId(writtenRuns, kind, from) || runReadsId(writtenRuns, kind, from))
      return refuse('invalid-document', `an expression still reads ${quote(from)}; choose another ${kind}`, {
        path: kind === 'aggregate' ? '/aggregates' : '/parameters',
      })
    return {
      ok: true,
      report:
        kind === 'aggregate'
          ? { ...writtenRuns, aggregates: writtenRuns.aggregates.filter((item) => item.id !== from) }
          : { ...writtenRuns, parameters: writtenRuns.parameters.filter((item) => item.id !== from) },
    }
  }
  const written = expressionsWritten(writtenRuns, kind, from, to)
  if (written === undefined)
    return refuse('invalid-document', `an expression reads ${kind === 'aggregate' ? 'totals' : 'params'} whole`, { path: '/aggregates' })
  return {
    ok: true,
    report:
      kind === 'aggregate'
        ? { ...written, aggregates: written.aggregates.filter((item) => item.id !== from) }
        : { ...written, parameters: written.parameters.filter((item) => item.id !== from) },
  }
}

/** Whether a payment's amount reads the total `id`: the bill's, or an EPC QR code's. */
export function paymentPays(report: ReportDefinition, id: string): boolean {
  return expressionSites(report).some((site) => site.amount !== undefined && readsMember(expressionReads([site.cel]), AGGREGATE_NAMES, id))
}
