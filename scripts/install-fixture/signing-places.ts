/*
 * A signing place (0071), from the packed packages under Node. consume.ts
 * runs it and prints what it returns; it lives apart because consume.ts
 * stands near its size budget.
 *
 * - report-spec validates a lease whose summary holds a place for each
 *   party side by side, and refuses one in the page footer as
 *   misplaced-signing-place;
 * - the runtime resolves it final, naming each place's signer, and as a
 *   preview, naming none;
 * - report-render-pdf's renderPdfWithPlaces draws the final render to the
 *   very bytes renderPdf draws, names them by the SHA-256 Node's crypto
 *   computes of them, and reports both places on page 1 of A4, the
 *   landlord's left of the tenant's on one line, each its box; the
 *   preview reports none.
 */
import { validateReport } from '@formancy/report-spec'
import type { ReportDefinition, SigningPlaceComponent } from '@formancy/report-spec'
import { resolveReport } from '@formancy/report-runtime'
import type { ReportData, ResolvedDocument } from '@formancy/report-runtime'
import { renderPdf, renderPdfWithPlaces } from '@formancy/report-render-pdf'
import type { PdfWithPlaces, PlaceOnPage } from '@formancy/report-render-pdf'
import { createHash } from 'node:crypto'

const place = (signer: string, caption: string): SigningPlaceComponent => ({
  id: `${signer}-signs`,
  kind: 'signingPlace',
  signer,
  mark: 'signature',
  width: 180,
  height: 36,
  caption: [{ kind: 'text', text: caption }],
})

/** A lease of one page, signed by both parties side by side under its terms. */
const lease: ReportDefinition = {
  reportSpecVersion: '0',
  id: 'lease',
  title: 'Lease',
  locale: 'en',
  page: { size: 'A4', orientation: 'portrait', margins: { top: 40, right: 40, bottom: 40, left: 40 } },
  styles: [],
  datasets: {},
  parameters: [],
  assets: [],
  aggregates: [],
  regions: {
    reportHeader: [],
    pageHeader: [],
    body: [{ id: 'terms', kind: 'text', content: [{ kind: 'text', text: 'The tenant rents the flat from the landlord.' }] }],
    pageFooter: [],
    summary: [
      {
        id: 'signatures',
        kind: 'columns',
        columns: [
          { width: 'fill', components: [place('landlord', 'Landlord')] },
          { width: 'fill', components: [place('tenant', 'Tenant')] },
        ],
      },
    ],
  },
}

const data: ReportData = { completeness: { complete: true, captured: 0 }, consistency: 'host-captured' }

function resolved(mode: 'final' | 'preview'): ResolvedDocument {
  const resolution = resolveReport(lease, data, { mode, parameters: {}, creationDate: '2026-11-17T08:00:00Z' })
  if (!resolution.ok) throw new Error(`the lease was refused: ${resolution.errors.map((error) => `${error.code} at ${error.path}`).join('; ')}`)
  return resolution.document
}

/** The lease drawn through the packed renderPdfWithPlaces, final or as a preview: what envelope-definition.ts writes an envelope of (0072). */
export const leaseRendered = (mode: 'final' | 'preview'): Promise<PdfWithPlaces> => renderPdfWithPlaces(resolved(mode), { maxPages: 5 })

export async function placesReported(): Promise<string> {
  if (!validateReport(lease).valid) throw new Error('the lease with two signing places did not validate')
  const footed = validateReport({ ...lease, regions: { ...lease.regions, pageFooter: [place('witness', 'Witness')] } })
  if (footed.valid || !footed.errors.some((error) => error.code === 'misplaced-signing-place' && error.path === '/regions/pageFooter/0'))
    throw new Error('a signing place in the page footer was not refused as misplaced-signing-place')

  const final = resolved('final')
  const signed: PdfWithPlaces = await renderPdfWithPlaces(final, { maxPages: 5 })
  const plain = await renderPdf(final, { maxPages: 5 })
  if (Buffer.compare(Buffer.from(signed.pdf), Buffer.from(plain)) !== 0) throw new Error('renderPdfWithPlaces drew other bytes than renderPdf')
  if (signed.digest !== `sha256:${createHash('sha256').update(signed.pdf).digest('hex')}`)
    throw new Error(`the digest ${signed.digest} is not the PDF's SHA-256`)
  const [landlord, tenant]: readonly (PlaceOnPage | undefined)[] = signed.places
  if (signed.places.length !== 2 || landlord?.signer !== 'landlord' || tenant?.signer !== 'tenant')
    throw new Error(`the lease reported ${JSON.stringify(signed.places.map(({ id }) => id))}, not the landlord's place then the tenant's`)
  for (const each of [landlord, tenant]) {
    if (
      each.page !== 1 ||
      each.pageWidth !== 595.28 ||
      each.pageHeight !== 841.89 ||
      each.box.width !== 180 ||
      each.box.height !== 36 ||
      each.mark !== 'signature'
    )
      throw new Error(`the place ${each.id} was reported as ${JSON.stringify(each)}`)
  }
  if (landlord.box.left !== 40 || !(tenant.box.left > landlord.box.left + 180) || tenant.box.top !== landlord.box.top)
    throw new Error(`the places do not stand side by side: ${JSON.stringify([landlord.box, tenant.box])}`)

  const preview = await renderPdfWithPlaces(resolved('preview'), { maxPages: 5 })
  if (preview.places.length !== 0) throw new Error(`a preview reported ${String(preview.places.length)} signing places`)
  return `a lease with a signing place for each party validated, one in the page footer was refused as misplaced-signing-place, and its final render drew through renderPdfWithPlaces to the ${String(signed.pdf.length)} bytes renderPdf draws, named by their SHA-256 and reporting both places on page 1 side by side, and its preview none`
}
