import { EPC_MEMBERS } from '@formancy/report-core'
import { REGION_NAMES, walkComponents } from '@formancy/report-spec'
import type { Component, EInvoice, QrCodeComponent, ReportDefinition } from '@formancy/report-spec'

/**
 * The report as a model asked for a change sees it
 * ([0095](../../../../docs/decisions/0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md)):
 * its layout, and of what it carries that a change may not touch only
 * that it carries it. Built member by member from the report, so that a
 * member the format adds is sent only once it is named here, and never
 * by default:
 *
 * - **Sent**: its title, its own language, its page, its styles, its
 *   aggregates and its regions, every component and column whole -- its
 *   words, its expressions and its conditions among them -- but a code;
 *   each field of its datasets by id, type, label, nullability and scale;
 *   each parameter by id, type, label and whether it is required; each
 *   asset by id and media type.
 * - **A code by what places it alone**: an EPC QR code by the members
 *   report-core's `EPC_MEMBERS` names placements, never its payment
 *   terms; a QR code by every member but its content (`QR_MEMBERS`).
 * - **Held, by its presence**: whether the report carries a payment part,
 *   the kind of its e-invoice, and the languages its translations declare.
 * - **Never**: data, a parameter's default, a digest, the font map, a
 *   dataset's id and every form binding, the provenance, a translation's
 *   words, the payment part, the e-invoice's terms.
 *
 * What it shows is withheld again, account by account, in `withheld.ts`.
 */

/** Each member of a QR code: `content`, what it encodes, which a change may not touch and a model is never shown; every other places it. */
export const QR_MEMBERS = Object.freeze({
  id: 'placement',
  kind: 'placement',
  name: 'placement',
  visibleWhen: 'placement',
  style: 'placement',
  styleWhen: 'placement',
  size: 'placement',
  errorCorrection: 'placement',
  content: 'content',
} as const satisfies { readonly [M in keyof QrCodeComponent]-?: M extends 'content' ? 'content' : 'placement' })

/** What a report carries that a model is not shown and must not change. */
export interface HeldParts {
  readonly paymentPart: boolean
  readonly eInvoice: EInvoice['kind'] | null
  readonly languages: readonly string[]
}

/** The report as the model sees it, before any account is withheld. */
export interface ShownReport {
  readonly title: string
  readonly locale: string
  readonly page: ReportDefinition['page']
  readonly styles: ReportDefinition['styles']
  readonly aggregates: ReportDefinition['aggregates']
  readonly regions: Readonly<Record<string, readonly unknown[]>>
  readonly datasets: Readonly<Record<string, { readonly fields: readonly unknown[] }>>
  readonly parameters: readonly { readonly id: string; readonly type: string; readonly label: string; readonly required: boolean }[]
  readonly assets: readonly { readonly id: string; readonly mediaType: string }[]
}

/** `component`'s members that place it, by `table`. */
function placements(component: Component, table: Readonly<Record<string, string>>): Readonly<Record<string, unknown>> {
  return Object.fromEntries(Object.entries(component).filter(([member]) => table[member] === 'placement'))
}

/** `value` copied, each code among `codes` by what places it alone. */
function withCodesPlaced(value: unknown, codes: ReadonlySet<unknown>): unknown {
  if (Array.isArray(value)) return value.map((each: unknown) => withCodesPlaced(each, codes))
  if (typeof value !== 'object' || value === null) return value
  if (codes.has(value)) {
    const code = value as Component
    return placements(code, code.kind === 'epcQrCode' ? EPC_MEMBERS : QR_MEMBERS)
  }
  return Object.fromEntries(Object.entries(value).map(([member, each]) => [member, withCodesPlaced(each, codes)]))
}

/** `report` as a model asked for a change is shown it, every account still in it. */
export function shownReport(report: ReportDefinition): ShownReport {
  const codes = new Set(walkComponents(report).flatMap(({ component }) => (component.kind === 'epcQrCode' || component.kind === 'qrCode' ? [component] : [])))
  const regions = Object.fromEntries(
    REGION_NAMES.flatMap((name) => {
      const held = report.regions[name]
      return held === undefined ? [] : [[name, withCodesPlaced(held, codes) as readonly unknown[]] as const]
    }),
  )
  const datasets = Object.fromEntries(
    (['header', 'detail'] as const).flatMap((role) => {
      const dataset = report.datasets[role]
      if (dataset === undefined) return []
      const fields = dataset.fields.map(({ id, type, label, nullable, scale }) => ({ id, type, label, nullable, ...(scale === undefined ? {} : { scale }) }))
      return [[role, { fields }] as const]
    }),
  )
  return {
    title: report.title,
    locale: report.locale,
    page: report.page,
    styles: report.styles,
    aggregates: report.aggregates,
    regions,
    datasets,
    parameters: report.parameters.map(({ id, type, label, required }) => ({ id, type, label, required })),
    assets: report.assets.map(({ id, mediaType }) => ({ id, mediaType })),
  }
}

/** What `report` carries that the model is told of by its presence alone. */
export function heldParts(report: ReportDefinition): HeldParts {
  return {
    paymentPart: report.paymentPart !== undefined,
    eInvoice: report.eInvoice?.kind ?? null,
    languages: (report.translations ?? []).map(({ locale }) => locale),
  }
}
