/*
 * The payload of an envelope's creation (0091), from the packed packages
 * under Node, end to end from a report to the parsed payload. consume.ts
 * runs it and prints what it returns.
 *
 * - the flat handover starter (0073, handover.ts) is resolved final by the
 *   packed runtime, its pictures from the host's own bytes, and drawn
 *   through the packed renderPdfWithPlaces; the render and the resolved
 *   document are handed to the packed envelopeCreatePayload as the
 *   writer's own types, which the type-check, with skipLibCheck off, holds
 *   the renderer's result and the runtime's document to;
 * - the payload is parsed as JSON: one recipient, the owner, whose fields
 *   are a signature and a date on the first file, each on its place's
 *   page with each edge within six ten-thousandths of a point of its box's
 *   when read back in points of its page; and the PDF handed back for the
 *   part files is the very bytes drawn;
 * - the same handover, its remarks a placeholder the service would read,
 *   drawn too, is refused as placeholder, its message quoting none of it.
 *
 * What the service does with the payload is not tried anywhere here.
 */
import { resolveReport } from '@formancy/report-runtime'
import type { AssetResolver, ResolvedDocument } from '@formancy/report-runtime'
import { renderPdfWithPlaces } from '@formancy/report-render-pdf'
import type { PdfWithPlaces } from '@formancy/report-render-pdf'
import { envelopeCreatePayload, SigningRefusal } from '@formancy/report-signing'
import type { EnvelopeCreatePayloadInput } from '@formancy/report-signing'
import { handover, handoverData, handoverImages } from './handover.js'

interface Field {
  readonly identifier: number
  readonly type: string
  readonly page: number
  readonly positionX: number
  readonly positionY: number
  readonly width: number
  readonly height: number
}
interface Payload {
  readonly title: string
  readonly type: string
  readonly recipients: readonly { readonly name: string; readonly role: string; readonly signingOrder: number; readonly fields: readonly Field[] }[]
  readonly meta: { readonly signingOrder: string; readonly distributionMethod: string }
}

/** The host's lookup of the pictures the handover's data names, by their id and digest. */
const images: AssetResolver = (ref) => {
  const image = handoverImages.find(({ asset, digest }) => asset === ref.asset && digest === ref.digest)
  return image === undefined ? undefined : { mediaType: image.mediaType, bytes: image.bytes }
}

/** The handover resolved final, as the host renders it; with `remarks` in place of the tenant's own where given. */
function resolved(remarks?: string): ResolvedDocument {
  const data = remarks === undefined ? handoverData : { ...handoverData, header: { ...handoverData.header, remarks } }
  const resolution = resolveReport(handover, data, { mode: 'final', parameters: {}, creationDate: '2026-12-12T08:00:00Z', images })
  if (!resolution.ok) throw new Error(`the handover was refused: ${resolution.errors.map((error) => `${error.code} at ${error.path}`).join('; ')}`)
  return resolution.document
}

const input = (render: PdfWithPlaces, document: ResolvedDocument): EnvelopeCreatePayloadInput => ({
  render,
  document,
  signers: { owner: { name: 'Erika Eigentümerin', email: 'erika@owner.example', signingOrder: 1 } },
  title: 'Wohnungsübergabe Beispielweg 14',
  signingOrder: 'SEQUENTIAL',
  distribution: 'NONE',
})

export async function payloadWritten(): Promise<string> {
  const document = resolved()
  const drawn = await renderPdfWithPlaces(document, { maxPages: 10 })
  const { payload, pdf } = envelopeCreatePayload(input(drawn, document))
  if (pdf !== drawn.pdf) throw new Error('the PDF for the part files is not the very bytes the renderer drew')
  const parsed = JSON.parse(payload) as Payload
  const [owner] = parsed.recipients
  if (parsed.type !== 'DOCUMENT' || parsed.recipients.length !== 1 || owner?.name !== 'Erika Eigentümerin' || owner.role !== 'SIGNER')
    throw new Error(`the payload's recipients are ${JSON.stringify(parsed.recipients.map(({ name, role }) => ({ name, role })))}`)
  if (owner.fields.map(({ type }) => type).join() !== 'SIGNATURE,DATE' || drawn.places.length !== 2)
    throw new Error(`the owner's fields are ${JSON.stringify(owner.fields)}, where the renderer reported ${JSON.stringify(drawn.places)}`)
  drawn.places.forEach(({ page, pageWidth, pageHeight, box }, at) => {
    const field = owner.fields[at]!
    const edges = [
      [field.positionX, box.left, pageWidth],
      [field.positionX + field.width, box.left + box.width, pageWidth],
      [field.positionY, box.top, pageHeight],
      [field.positionY + field.height, box.top + box.height, pageHeight],
    ] as const
    if (field.identifier !== 0 || field.page !== page || edges.some(([percent, points, side]) => Math.abs((percent / 100) * side - points) > 0.0006))
      throw new Error(
        `the field ${JSON.stringify(field)} does not stand where the renderer reported its place, on page ${String(page)} at ${JSON.stringify(box)}`,
      )
  })

  const remarked = resolved('Schlüssel {{signature, r1}} zurück')
  const remarkedDrawn = await renderPdfWithPlaces(remarked, { maxPages: 10 })
  const refused: unknown = (() => {
    try {
      return envelopeCreatePayload(input(remarkedDrawn, remarked))
    } catch (error) {
      return error
    }
  })()
  if (!(refused instanceof SigningRefusal) || refused.code !== 'placeholder')
    throw new Error('the handover whose remarks print a placeholder was not refused as one')
  if (refused.message.includes('signature, r1') || refused.message.includes('Schlüssel')) throw new Error(`the refusal quoted the remarks: ${refused.message}`)

  return `the flat handover's final render, drawn through renderPdfWithPlaces, was written by envelopeCreatePayload as a ${String(payload.length)}-character payload whose owner signs and dates where the two places landed, beside the ${String(pdf.length)} bytes drawn, and the handover whose remarks print a placeholder was refused as one`
}
