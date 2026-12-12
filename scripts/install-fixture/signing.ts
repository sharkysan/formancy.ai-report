/*
 * The envelope writers' host (0072, 0091): code that writes what a signing
 * service takes, with the packed report-signing and what it declares,
 * report-spec and the runtime, with what the runtime declares, and nothing
 * else -- no renderer, no Node's types and no DOM's.
 *
 * Copied into a temporary npm project by install-test.mjs, installed from
 * the packed tarballs and type-checked with skipLibCheck OFF and ES2023's
 * library alone; build.mjs then bundles everything report-signing exports
 * for a browser, so a Node built-in in its code fails there, and
 * packed-files.mjs lists what the tarball carries. It is not run here: the
 * Node host writes an envelope and a payload of renders the packed
 * renderer drew (envelope-definition.ts, envelope-create-payload.ts). What
 * is on trial: the writers' declarations name no Node or DOM type and
 * resolve for a bundler; a render is a type of the writers' own, which a
 * host that holds no renderer can name; the payload's writer reads the
 * runtime's resolved document, by the runtime's own type; and a refusal
 * narrows by its class to a code of SIGNING_REFUSAL_CODES.
 */
import type { ResolvedDocument } from '@formancy/report-runtime'
import {
  DISTRIBUTION_METHODS,
  ENVELOPE_STATUSES,
  envelopeCreatePayload,
  envelopeDefinition,
  HEADER_HEADROOM_BYTES,
  MAX_ENVELOPE_BYTES,
  MAX_PAYLOAD_EMAIL,
  MAX_PAYLOAD_MESSAGE,
  MAX_PAYLOAD_NAME,
  MAX_PAYLOAD_SIGNING_ORDER,
  MAX_PAYLOAD_SUBJECT,
  MAX_PAYLOAD_TITLE,
  MAX_REQUEST_BYTES,
  PAYLOAD_POSITION_PLACES,
  SIGNING_ORDERS,
  SIGNING_REFUSAL_CODES,
  SigningRefusal,
} from '@formancy/report-signing'
import type {
  DistributionMethod,
  EnvelopeCreatePayload,
  EnvelopeSigner,
  EnvelopeStatus,
  PayloadSigner,
  RenderWithPlaces,
  ReportedPlace,
  SigningOrder,
  SigningRefusalCode,
} from '@formancy/report-signing'

/** What a host does with an envelope: the body it posts, or the reason it did not, by the refusal's code. */
export type Written = { readonly body: string } | { readonly refused: SigningRefusalCode; readonly reason: string }

/** The body of `render` for `signers`, as a draft or sent, or why not. */
export function written(render: RenderWithPlaces, signers: Readonly<Record<string, EnvelopeSigner>>, status: EnvelopeStatus): Written {
  try {
    return { body: envelopeDefinition({ render, signers, documentName: 'Lease.pdf', emailSubject: 'Please sign the lease', status }) }
  } catch (error) {
    if (error instanceof SigningRefusal) return { refused: error.code, reason: error.message }
    throw error
  }
}

/** The roles a render's places name, in their order, each once: the signers a host is to give. */
export const roles = (places: readonly ReportedPlace[]): readonly string[] => [...new Set(places.map((place) => place.signer))]

/** What a host may hold up front: the statuses, the codes, the largest body, and the request's bound and the room kept for its headers, which the body's is derived from. */
export const statuses: readonly EnvelopeStatus[] = ENVELOPE_STATUSES
export const codes: readonly SigningRefusalCode[] = SIGNING_REFUSAL_CODES
export const largest: number = MAX_ENVELOPE_BYTES
export const request: number = MAX_REQUEST_BYTES
export const headroom: number = HEADER_HEADROOM_BYTES

/** What a host does with a payload: the JSON text and the PDF it posts as one multipart request, or the reason it did not, by the refusal's code. */
export type Payload = { readonly parts: EnvelopeCreatePayload } | { readonly refused: SigningRefusalCode; readonly reason: string }

/** The payload of `render` and the `document` it was drawn from, for `signers`, sent by email or kept, or why not. */
export function payload(
  render: RenderWithPlaces,
  document: ResolvedDocument,
  signers: Readonly<Record<string, PayloadSigner>>,
  signingOrder: SigningOrder,
  distribution: DistributionMethod,
): Payload {
  try {
    return { parts: envelopeCreatePayload({ render, document, signers, title: 'Lease', signingOrder, distribution, subject: 'Please sign the lease' }) }
  } catch (error) {
    if (error instanceof SigningRefusal) return { refused: error.code, reason: error.message }
    throw error
  }
}

/** What a host may hold up front of the payload: the orders and the methods, each text's bound, the last signing order and the places a position is written to. */
export const orders: readonly SigningOrder[] = SIGNING_ORDERS
export const methods: readonly DistributionMethod[] = DISTRIBUTION_METHODS
export const payloadBounds: readonly number[] = [MAX_PAYLOAD_TITLE, MAX_PAYLOAD_NAME, MAX_PAYLOAD_EMAIL, MAX_PAYLOAD_SUBJECT, MAX_PAYLOAD_MESSAGE]
export const lastOrder: number = MAX_PAYLOAD_SIGNING_ORDER
export const places: number = PAYLOAD_POSITION_PLACES
