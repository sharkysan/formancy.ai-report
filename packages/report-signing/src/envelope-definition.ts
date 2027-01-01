/**
 * The envelope definition (0072): a final render and the places it
 * reports (0071), written as the JSON body of the service's request that
 * creates an envelope, `POST /restapi/v2.1/accounts/{accountId}/envelopes`
 * on the account's base URI, which the host posts as it is, with its own
 * account. Nothing here sends: no account id, no token and no address is
 * held, and no answer is read.
 *
 * One document, the PDF, as base64. One signer for each role a place
 * names, numbered from 1 in the order of the role's first place, the
 * host's person for that role. A Sign Here tab for each place of mark
 * `signature` and a Date Signed tab for each of mark `date`, each on its
 * place's page at its box's top-left corner rounded to the nearest whole
 * point, as text, from the page's top-left corner -- the service's 72 to
 * the inch and its origin -- and labelled by the place's id. No scale, no
 * size, no font and none of the adjustments the service recommends: the
 * size of a Sign Here tab is not stated, and a Date Signed tab's is in
 * pixels, which nothing read says the size of on a PDF's page.
 *
 * What is refused is refused whole, before anything is encoded where it
 * can be: the texts, the render's shape, the signers' and the places
 * first, the body's size from the PDF's length, then the PDF's digest, and
 * only then the base64. The digest shows that the bytes are the ones the
 * render's digest names; it cannot show that the places were read from
 * them, since a host may change both, so a host hands the render over as
 * `renderPdfWithPlaces` returned it. A place is held to its page's size,
 * and never to the PDF's pages, which nothing here reads. The render, its
 * places, the signers and the texts are held as every writer of this
 * package holds them (`places.ts`, `signers.ts`, `texts.ts`).
 */
import type { SigningMark } from '@formancy/report-spec'
import { base64, base64Length } from './base64.js'
import {
  HEADER_HEADROOM_BYTES,
  MAX_EMAIL_BLURB,
  MAX_EMAIL_SUBJECT,
  MAX_ENVELOPE_BYTES,
  MAX_REQUEST_BYTES,
  MAX_ROUTING_ORDER,
  MAX_SIGNER_TEXT,
  MAX_SIGNERS,
} from './envelope-definition-limits.js'
import { boundPlaces, placesByRole, renderShape, sameDigest, samePlaces } from './places.js'
import type { PlaceWords } from './places.js'
import { SigningRefusal } from './refusal.js'
import type { RenderWithPlaces } from './render.js'
import { emailOf, noStraySigner, signerFor, signersGiven } from './signers.js'
import { heldText, utf8Length } from './texts.js'

/** What the host says of the person who signs for a role: the API's own fields, each held to its bound. */
export interface EnvelopeSigner {
  /** The person's full name, as the service shows it: not empty, at most `MAX_SIGNER_TEXT`. */
  readonly name: string
  /** Where the service mails the person: one `@` between two parts that are not empty, at most `MAX_SIGNER_TEXT`. */
  readonly email: string
  /** A whole number from 1 to `MAX_ROUTING_ORDER`, as text, with no leading zero: the order in which the service asks each signer. */
  readonly routingOrder: string
  /** The host's own id for the person, which makes the signer embedded: the host then authenticates them. Not empty, at most `MAX_SIGNER_TEXT`. */
  readonly clientUserId?: string
}

/** Whether the service saves the envelope as a draft, `created`, or sends it to its signers once it is created, `sent`. */
export const ENVELOPE_STATUSES = ['created', 'sent'] as const
export type EnvelopeStatus = (typeof ENVELOPE_STATUSES)[number]

/** What an envelope definition is written of. */
export interface EnvelopeDefinitionInput {
  /** A final render and the places it reports, as `renderPdfWithPlaces` gives them. */
  readonly render: RenderWithPlaces
  /** The person who signs for each role a place names, keyed by the role, and for no other role. */
  readonly signers: Readonly<Record<string, EnvelopeSigner>>
  /** The document's name, as the service shows it: not empty. */
  readonly documentName: string
  /** The email's subject: not empty, at most `MAX_EMAIL_SUBJECT`. */
  readonly emailSubject: string
  /** The email's body, at most `MAX_EMAIL_BLURB`; left out where not given. */
  readonly emailBlurb?: string
  /** Said every time, with no default: whether people are mailed is the host's to say. */
  readonly status: EnvelopeStatus
}

/** The one document an envelope holds, by the id its tabs name it by. */
const DOCUMENT_ID = '1'

/** A tab as the API takes it: its document, its page and its corner, each as text, and its label. */
interface Tab {
  readonly documentId: string
  readonly pageNumber: string
  readonly xPosition: string
  readonly yPosition: string
  readonly tabLabel: string
}

/** A role's tabs, a Sign Here tab for each place where it signs and a Date Signed tab for each where it dates. */
interface RoleTabs {
  readonly signHere: Tab[]
  readonly dateSigned: Tab[]
}

/**
 * The list a place's tab goes in, by its mark: typed by every mark
 * report-spec has, so that a mark added there does not compile here until
 * it is given a tab of its own, and a mark this table lacks at run time is
 * refused rather than sorted into another's list.
 */
const LIST_OF_MARK: Readonly<Record<SigningMark, keyof RoleTabs>> = { signature: 'signHere', date: 'dateSigned' }

/** What a place is written as, in this writer's refusals: a tab, labelled by the place's id. */
const TAB_WORDS: PlaceWords = { written: 'tab', id: 'a tab is labelled by it', ownId: 'each tab is labelled by its own' }

/**
 * The body of the request that creates an envelope of `input`, as JSON
 * text the host posts as it is; or a `SigningRefusal`, and no text, where
 * the render, a place or a text the host gave cannot be written as the
 * service takes it, or the body would be larger than it takes.
 */
export function envelopeDefinition(input: EnvelopeDefinitionInput): string {
  const { render, status } = input
  if (!(ENVELOPE_STATUSES as readonly unknown[]).includes(status))
    throw new SigningRefusal(
      'invalid-status',
      'the status is neither created, a draft, nor sent: whether people are mailed is said every time, with no default',
    )
  const name = heldText(input.documentName, "the document's name")
  const emailSubject = heldText(input.emailSubject, 'the email subject', MAX_EMAIL_SUBJECT)
  const emailBlurb = input.emailBlurb === undefined ? undefined : heldText(input.emailBlurb, "the email's blurb", MAX_EMAIL_BLURB, true)
  renderShape(render)
  const given: unknown = input.signers
  signersGiven(given)
  const signers = [...tabsByRole(render.places)].map(([role, tabs], at) => signerOf(role, given, tabs, at))
  noStraySigner(given, new Set(signers.map((signer) => signer.role)))

  const definition = (documentBase64: string): object => ({
    emailSubject,
    ...(emailBlurb === undefined ? {} : { emailBlurb }),
    documents: [{ documentBase64, documentId: DOCUMENT_ID, name, fileExtension: 'pdf' }],
    recipients: { signers: signers.map(({ written }) => written) },
    status,
  })
  // The base64 needs no escape in JSON, so the body is the rest's bytes and its characters.
  const bytes = utf8Length(JSON.stringify(definition(''))) + base64Length(render.pdf.length)
  if (bytes > MAX_ENVELOPE_BYTES)
    throw new SigningRefusal(
      'too-large',
      `the envelope would be ${String(bytes)} bytes in UTF-8, past the ${String(MAX_ENVELOPE_BYTES)} written: the service takes ${String(MAX_REQUEST_BYTES)} in one request, headers and all, and ${String(HEADER_HEADROOM_BYTES)} are kept for the headers; its PDF is in it as base64, a third longer than its bytes`,
    )
  sameDigest(render.pdf, render.digest)
  boundPlaces(render.pdf, render.places)
  samePlaces(render.places, render.placesDigest)
  return JSON.stringify(definition(base64(render.pdf)))
}

/**
 * Each role the render's places name, in the order of its first place,
 * with its tabs in the order of its places, each at its box's top-left
 * corner rounded to the nearest whole point: refused where the places are
 * refused (`places.ts`), and where there are more roles than an envelope
 * holds recipients.
 */
function tabsByRole(places: RenderWithPlaces['places']): ReadonlyMap<string, RoleTabs> {
  const roles = new Map<string, RoleTabs>()
  for (const [role, held] of placesByRole(places, LIST_OF_MARK, TAB_WORDS)) {
    const tabs: RoleTabs = { signHere: [], dateSigned: [] }
    for (const { place, written } of held)
      tabs[written].push({
        documentId: DOCUMENT_ID,
        pageNumber: String(place.page),
        xPosition: String(Math.round(place.box.left)),
        yPosition: String(Math.round(place.box.top)),
        tabLabel: place.id,
      })
    roles.set(role, tabs)
  }
  if (roles.size > MAX_SIGNERS)
    throw new SigningRefusal(
      'too-many-signers',
      `the render's places name ${String(roles.size)} roles, and an envelope holds at most ${String(MAX_SIGNERS)} recipients`,
    )
  return roles
}

/** The signer the host gives for `role`, written as the API takes it, the `at`th recipient: refused where none is given, or a field cannot be written. */
function signerOf(role: string, signers: Readonly<Record<string, unknown>>, { signHere, dateSigned }: RoleTabs, at: number) {
  const { name, email, routingOrder, clientUserId } = signerFor(role, signers) as Partial<Record<keyof EnvelopeSigner, unknown>>
  const of = `of the signer for the role ${role}`
  const address = emailOf(email, of, MAX_SIGNER_TEXT)
  if (typeof routingOrder !== 'string' || !/^[1-9][0-9]*$/.test(routingOrder) || Number(routingOrder) > MAX_ROUTING_ORDER)
    throw new SigningRefusal(
      'invalid-routing-order',
      `the routing order ${of} is not a whole number from 1 to ${String(MAX_ROUTING_ORDER)}, written in digits without a leading zero`,
    )
  const written = {
    name: heldText(name, `the name ${of}`, MAX_SIGNER_TEXT),
    email: address,
    recipientId: String(at + 1),
    routingOrder,
    ...(clientUserId === undefined ? {} : { clientUserId: heldText(clientUserId, `the clientUserId ${of}`, MAX_SIGNER_TEXT) }),
    tabs: { ...(signHere.length === 0 ? {} : { signHereTabs: signHere }), ...(dateSigned.length === 0 ? {} : { dateSignedTabs: dateSigned }) },
  }
  return { role, written }
}
