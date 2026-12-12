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
 * and never to the PDF's pages, which nothing here reads.
 */
import { assetDigest, isFieldKey, isIdentifier } from '@formancy/report-spec'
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
import { SigningRefusal } from './refusal.js'
import type { RenderWithPlaces, ReportedPlace } from './render.js'
import { utf8Length, wellFormed } from './texts.js'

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
  const name = text(input.documentName, "the document's name")
  const emailSubject = text(input.emailSubject, 'the email subject', MAX_EMAIL_SUBJECT)
  const emailBlurb = input.emailBlurb === undefined ? undefined : text(input.emailBlurb, "the email's blurb", MAX_EMAIL_BLURB, true)
  renderShape(render)
  const given: unknown = input.signers
  if (typeof given !== 'object' || given === null)
    throw new SigningRefusal('unmatched-role', 'no signers are given, and a signer is given for each role a place names')
  const signers = [...tabsByRole(render.places)].map(([role, tabs], at) => signerOf(role, input.signers, tabs, at))
  // A key no place names is the host's, whatever its shape, and is never quoted.
  if (Object.keys(input.signers).some((role) => !signers.some((signer) => signer.role === role)))
    throw new SigningRefusal(
      'unmatched-role',
      'a signer is given for a role no place of the render names: a signer is given for each role a place names, and for no other',
    )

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
  if (assetDigest(render.pdf) !== render.digest)
    throw new SigningRefusal(
      'other-pdf',
      "the PDF's SHA-256 is not the render's digest: its bytes were swapped or changed after the render, and the render is sent as renderPdfWithPlaces returned it",
    )
  return JSON.stringify(definition(base64(render.pdf)))
}

/** `render` held to being one before anything is read from it: a PDF of bytes, a list of places and a digest of text. */
function renderShape(render: unknown): void {
  const refused = (message: string): SigningRefusal => new SigningRefusal('invalid-render', `the render is not one renderPdfWithPlaces gives: ${message}`)
  if (typeof render !== 'object' || render === null) throw refused('it is no object')
  const { pdf, places, digest } = render as Partial<Record<keyof RenderWithPlaces, unknown>>
  if (!(pdf instanceof Uint8Array)) throw refused('its PDF is no bytes')
  if (!Array.isArray(places)) throw refused('its places are no list')
  if (typeof digest !== 'string') throw refused('its digest is no text')
}

/**
 * Each role the render's places name, in the order of its first place,
 * with its tabs in the order of its places: refused where there is no
 * place, where a place cannot be written, and where there are more roles
 * than an envelope holds recipients.
 */
function tabsByRole(places: readonly ReportedPlace[]): ReadonlyMap<string, RoleTabs> {
  if (places.length === 0)
    throw new SigningRefusal(
      'no-place',
      'the render reports no signing place, so there is nowhere to sign: a preview reports none, and so does a report that holds none',
    )
  const roles = new Map<string, RoleTabs>()
  const ids = new Set<string>()
  for (const place of places) {
    const { role, tab, list } = tabOf(place, ids)
    const tabs = roles.get(role) ?? { signHere: [], dateSigned: [] }
    roles.set(role, tabs)
    tabs[list].push(tab)
  }
  if (roles.size > MAX_SIGNERS)
    throw new SigningRefusal(
      'too-many-signers',
      `the render's places name ${String(roles.size)} roles, and an envelope holds at most ${String(MAX_SIGNERS)} recipients`,
    )
  return roles
}

/** `place`'s role, its tab and the list the tab goes in, its id kept in `ids`: refused where the place is one the API cannot be told of. */
function tabOf(place: unknown, ids: Set<string>): { role: string; tab: Tab; list: keyof RoleTabs } {
  const refused = (message: string): SigningRefusal => new SigningRefusal('invalid-place', message)
  if (typeof place !== 'object' || place === null) throw refused("a place of the render is no object, and no render's place is one")
  const given: Partial<Record<keyof ReportedPlace, unknown>> = place
  const { id, signer, mark, page } = given
  if (typeof signer !== 'string' || !isFieldKey(signer))
    throw refused('a place names a signer that is no role: a role is a field key, which the host maps to a person, and a person is never named in a report')
  const of = `a place of the role ${signer}`
  if (typeof id !== 'string' || !isIdentifier(id)) throw refused(`${of} has an id that is no identifier of a report's, and a tab is labelled by it`)
  if (ids.has(id)) throw refused(`${of} has the id of another place, and each tab is labelled by its own`)
  ids.add(id)
  const list = typeof mark === 'string' && Object.hasOwn(LIST_OF_MARK, mark) ? LIST_OF_MARK[mark as SigningMark] : undefined
  if (list === undefined) throw refused(`${of} has a mark this writer has no tab for: a place is signed or dated`)
  if (typeof page !== 'number' || !Number.isSafeInteger(page) || page < 1) throw refused(`${of} stands on no page from 1`)
  const [x, y] = cornerOf(given, of)
  return { role: signer, tab: { documentId: DOCUMENT_ID, pageNumber: String(page), xPosition: String(x), yPosition: String(y), tabLabel: id }, list }
}

/**
 * A place's box's top-left corner as the API takes it, each a whole number
 * of points from the page's top-left corner, the nearest: refused where
 * its page has no size, or its box is no box of numbers from 0 or reaches
 * past its page's right edge or its foot.
 */
function cornerOf({ pageWidth, pageHeight, box }: Partial<Record<keyof ReportedPlace, unknown>>, of: string): readonly [number, number] {
  const refused = (message: string): SigningRefusal => new SigningRefusal('invalid-place', `${of} ${message}`)
  const length = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0
  if (!length(pageWidth) || !length(pageHeight) || pageWidth === 0 || pageHeight === 0) throw refused('stands on a page of no size, in points')
  if (typeof box !== 'object' || box === null) throw refused('has no box')
  const { left, top, width, height } = box as Partial<Record<keyof ReportedPlace['box'], unknown>>
  if (!length(left) || !length(top) || !length(width) || !length(height))
    throw refused("has a box that is no position from 0, the page's top-left corner, and no size, in points")
  if (left + width > pageWidth) throw refused("has a box that reaches past its page's right edge")
  if (top + height > pageHeight) throw refused("has a box that reaches past its page's foot")
  return [Math.round(left), Math.round(top)]
}

/** The signer the host gives for `role`, written as the API takes it, the `at`th recipient: refused where none is given, or a field cannot be written. */
function signerOf(role: string, signers: Readonly<Record<string, EnvelopeSigner>>, { signHere, dateSigned }: RoleTabs, at: number) {
  const given: unknown = Object.hasOwn(signers, role) ? signers[role] : undefined
  if (typeof given !== 'object' || given === null)
    throw new SigningRefusal('unmatched-role', `the role ${role} signs at a place of the render, and no signer is given for it`)
  const { name, email, routingOrder, clientUserId } = given as Partial<Record<keyof EnvelopeSigner, unknown>>
  const of = `of the signer for the role ${role}`
  const address = text(email, `the email ${of}`, MAX_SIGNER_TEXT)
  const parts = address.split('@')
  if (parts.length !== 2 || parts.some((part) => part === ''))
    throw new SigningRefusal('invalid-email', `the email ${of} is not one @ between two parts that are not empty`)
  if (typeof routingOrder !== 'string' || !/^[1-9][0-9]*$/.test(routingOrder) || Number(routingOrder) > MAX_ROUTING_ORDER)
    throw new SigningRefusal(
      'invalid-routing-order',
      `the routing order ${of} is not a whole number from 1 to ${String(MAX_ROUTING_ORDER)}, written in digits without a leading zero`,
    )
  const written = {
    name: text(name, `the name ${of}`, MAX_SIGNER_TEXT),
    email: address,
    recipientId: String(at + 1),
    routingOrder,
    ...(clientUserId === undefined ? {} : { clientUserId: text(clientUserId, `the clientUserId ${of}`, MAX_SIGNER_TEXT) }),
    tabs: { ...(signHere.length === 0 ? {} : { signHereTabs: signHere }), ...(dateSigned.length === 0 ? {} : { dateSignedTabs: dateSigned }) },
  }
  return { role, written }
}

/** `value` as a text of the envelope: refused unless it is well-formed text, not empty unless `empty`, of at most `bound` UTF-16 code units. */
function text(value: unknown, what: string, bound?: number, empty = false): string {
  const refused = (message: string): SigningRefusal => new SigningRefusal('invalid-text', `${what} ${message}`)
  if (typeof value !== 'string') throw refused('is not text')
  if (value === '' && !empty) throw refused('is empty')
  if (bound !== undefined && value.length > bound) throw refused(`is longer than ${String(bound)} UTF-16 code units, the most the service takes`)
  if (!wellFormed(value)) throw refused('is not well-formed Unicode: it holds half of a surrogate pair alone')
  return value
}
