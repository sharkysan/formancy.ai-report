/*
 * An envelope definition (0072), from the packed packages under Node, end
 * to end from a report to the decoded envelope. consume.ts runs it and
 * prints what it returns.
 *
 * - the lease of signing-places.ts, two signers side by side, is drawn
 *   through the packed renderPdfWithPlaces, and its result handed to the
 *   packed envelopeDefinition as the writer's own RenderWithPlaces: the
 *   type-check, with skipLibCheck off, holds the renderer's result to the
 *   writer's type, so a change to either that parts them fails here;
 * - the body is parsed as JSON: its one document decodes to the very bytes
 *   the renderer drew, and each of its tabs stands where the renderer said
 *   its place landed, the place's page and its box's corner rounded to
 *   whole points, under the signer given for its role;
 * - the preview of the same lease reports no place, and is refused as
 *   no-place, its message quoting none of the host's words.
 *
 * What the service does with the body is not tried anywhere here.
 */
import { envelopeDefinition, SigningRefusal } from '@formancy/report-signing'
import type { EnvelopeDefinitionInput, EnvelopeSigner, RenderWithPlaces } from '@formancy/report-signing'
import type { PdfWithPlaces } from '@formancy/report-render-pdf'
import { leaseRendered } from './signing-places.js'

interface Tab {
  readonly documentId: string
  readonly pageNumber: string
  readonly xPosition: string
  readonly yPosition: string
  readonly tabLabel: string
}
interface Envelope {
  readonly documents: readonly { readonly documentBase64: string; readonly documentId: string; readonly fileExtension: string }[]
  readonly recipients: {
    readonly signers: readonly { readonly name: string; readonly recipientId: string; readonly tabs: { readonly signHereTabs?: readonly Tab[] } }[]
  }
  readonly status: string
}

const signers: Readonly<Record<string, EnvelopeSigner>> = {
  landlord: { name: 'Anna Vermieterin', email: 'anna@landlord.example', routingOrder: '1' },
  tenant: { name: 'Ben Mieter', email: 'ben@tenant.example', routingOrder: '2', clientUserId: 'tenant-0042' },
}

const input = (render: RenderWithPlaces): EnvelopeDefinitionInput => ({
  render,
  signers,
  documentName: 'Lease.pdf',
  emailSubject: 'Please sign the lease',
  status: 'created',
})

export async function envelopeWritten(): Promise<string> {
  const drawn: PdfWithPlaces = await leaseRendered('final')
  const body = envelopeDefinition(input(drawn))
  const envelope = JSON.parse(body) as Envelope

  const [document] = envelope.documents
  if (envelope.documents.length !== 1 || document?.documentId !== '1' || document.fileExtension !== 'pdf')
    throw new Error(`the envelope holds ${JSON.stringify(envelope.documents.map(({ documentId, fileExtension }) => ({ documentId, fileExtension })))}`)
  if (Buffer.compare(Buffer.from(document.documentBase64, 'base64'), Buffer.from(drawn.pdf)) !== 0)
    throw new Error("the envelope's document does not decode to the PDF the renderer drew")

  const tabs = envelope.recipients.signers.flatMap(({ name, recipientId, tabs: given }) =>
    (given.signHereTabs ?? []).map((tab) => ({ recipientId, name, ...tab })),
  )
  const expected = drawn.places.map((place, at) => ({
    recipientId: String(at + 1),
    name: signers[place.signer]?.name,
    documentId: '1',
    pageNumber: String(place.page),
    xPosition: String(Math.round(place.box.left)),
    yPosition: String(Math.round(place.box.top)),
    tabLabel: place.id,
  }))
  if (drawn.places.length !== 2 || JSON.stringify(tabs) !== JSON.stringify(expected))
    throw new Error(`the envelope's tabs are ${JSON.stringify(tabs)}, where the renderer reported ${JSON.stringify(drawn.places)}`)

  const preview = await leaseRendered('preview')
  const refused: unknown = (() => {
    try {
      return envelopeDefinition(input(preview))
    } catch (error) {
      return error
    }
  })()
  if (!(refused instanceof SigningRefusal) || refused.code !== 'no-place') throw new Error('the preview of the lease was not refused as no-place')
  if (Object.values(signers).some(({ name, email }) => refused.message.includes(name) || refused.message.includes(email)))
    throw new Error(`the refusal quoted a signer: ${refused.message}`)

  return `the lease's final render, drawn through renderPdfWithPlaces, was written by envelopeDefinition as a ${String(body.length)}-byte envelope whose document decodes to the ${String(drawn.pdf.length)} bytes drawn and whose two Sign Here tabs stand where the two places landed, under the landlord and the tenant, and its preview was refused as no-place`
}
