/**
 * Declarations nothing uses: a style no component names, an asset no image
 * draws, a parameter, field or aggregate nothing prints, orders by, totals
 * or reads. Each renders as written; each is probably a leftover, and a
 * parameter or a field costs something at every render -- a question on
 * the parameter form, a column the provider fetches.
 *
 * What an expression reads counts: its paths are asked of the parser, as
 * the compiler asks them (`reads.ts`). An expression that does not parse
 * reads nothing it can be credited with; its own diagnostic says why.
 */
import { FONT_FACE_KEYS, isFontMediaType } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import { AGGREGATE_NAMES, expressionReads, PARAMETER_NAMES, READ_AS, readsMember as read } from '../expressions/reads.js'
import { diagnostic } from './codes.js'
import type { Diagnostic, DiagnosticCode } from './codes.js'
import type { ReportParts } from './parts.js'
import { sentence } from './sentences.js'
import type { Sentence } from './sentences.js'

export function unusedDiagnostics(report: ReportDefinition, parts: ReportParts): Diagnostic[] {
  const reads = expressionReads(parts.expressions.map(({ cel }) => cel))
  const found: Diagnostic[] = []
  const check = (
    declared: readonly { readonly id: string }[],
    used: (id: string) => boolean,
    code: DiagnosticCode,
    list: string,
    said: (id: string) => Sentence,
  ): void => {
    for (const [index, { id }] of declared.entries()) if (!used(id)) found.push(diagnostic(code, said(id), { path: `${list}/${index}` }))
  }
  const styles = new Set(parts.styles)
  const assets = new Set(parts.assets)
  const parameters = new Set(parts.parameters)
  const aggregates = new Set(parts.aggregates)
  // A font asset is used when a font token maps one of its faces to it, where an image asset is used when an image draws it (0043).
  const mappedFaces = new Set<string>()
  for (const faces of Object.values(report.fonts ?? {})) for (const key of FONT_FACE_KEYS) if (faces[key] !== undefined) mappedFaces.add(faces[key])
  check(
    report.styles,
    (id) => styles.has(id),
    'unused-style',
    '/styles',
    (id) => sentence('unusedStyle', { id }),
  )
  report.assets.forEach((asset, index) => {
    const font = isFontMediaType(asset.mediaType)
    if (font ? mappedFaces.has(asset.id) : assets.has(asset.id)) return
    found.push(
      diagnostic('unused-asset', sentence(font ? 'unusedFont' : 'unusedAsset', { id: asset.id }), {
        path: `/assets/${index}`,
      }),
    )
  })
  check(
    report.parameters,
    (id) => parameters.has(id) || read(reads, PARAMETER_NAMES, id),
    'unused-parameter',
    '/parameters',
    (id) => sentence('unusedParameter', { id }),
  )
  for (const role of ['header', 'detail'] as const) {
    const fields = new Set(parts.fields.filter(({ dataset }) => dataset === role).map(({ field }) => field))
    check(
      report.datasets[role]?.fields ?? [],
      (id) => fields.has(id) || read(reads, [READ_AS[role]], id),
      'unused-field',
      `/datasets/${role}/fields`,
      (id) => sentence('unusedField', { id, dataset: { word: role } }),
    )
  }
  check(
    report.aggregates,
    (id) => aggregates.has(id) || read(reads, AGGREGATE_NAMES, id),
    'unused-aggregate',
    '/aggregates',
    (id) => sentence('unusedAggregate', { id }),
  )
  return found
}
