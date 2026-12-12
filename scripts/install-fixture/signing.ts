/*
 * The envelope writer's host (0072): code that writes the envelope a
 * signing service takes, with the packed report-signing and what it
 * declares, report-spec, and nothing else -- no renderer, no Node's types
 * and no DOM's.
 *
 * Copied into a temporary npm project by install-test.mjs, installed from
 * the packed tarballs and type-checked with skipLibCheck OFF and ES2023's
 * library alone; build.mjs then bundles everything report-signing exports
 * for a browser, so a Node built-in in its code fails there, and
 * packed-files.mjs lists what the tarball carries. It is not run here: the
 * Node host writes an envelope of a render the packed renderer drew
 * (envelope-definition.ts). What is on trial: the writer's declarations
 * name no Node or DOM type and resolve for a bundler; a render is a type
 * of the writer's own, which a host that holds no renderer can name; and a
 * refusal narrows by its class to a code of SIGNING_REFUSAL_CODES.
 */
import {
  ENVELOPE_STATUSES,
  envelopeDefinition,
  HEADER_HEADROOM_BYTES,
  MAX_ENVELOPE_BYTES,
  MAX_REQUEST_BYTES,
  SIGNING_REFUSAL_CODES,
  SigningRefusal,
} from '@formancy/report-signing'
import type { EnvelopeSigner, EnvelopeStatus, RenderWithPlaces, ReportedPlace, SigningRefusalCode } from '@formancy/report-signing'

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
