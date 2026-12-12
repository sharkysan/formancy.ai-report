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
 * can be: the texts and the places first, the body's size from the PDF's
 * length, then the PDF's digest, and only then the base64.
 */
import { assetDigest, isFieldKey, isIdentifier, SIGNING_MARKS } from '@formancy/report-spec'
import { base64, base64Length } from './base64.js'
import { MAX_EMAIL_BLURB, MAX_EMAIL_SUBJECT, MAX_ENVELOPE_BYTES, MAX_ROUTING_ORDER, MAX_SIGNER_TEXT, MAX_SIGNERS } from './envelope-definition-limits.js'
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
  const signers = [...tabsByRole(render.places)].map(([role, tabs], at) => signerOf(role, input.signers, tabs, at))
  const unplaced = Object.keys(input.signers).filter((role) => !signers.some((signer) => signer.role === role))
  if (unplaced.length > 0) {
    const [role = ''] = unplaced
    throw new SigningRefusal(
      'unmatched-role',
      isFieldKey(role)
        ? `a signer is given for the role ${role}, which no place of the render names`
        : 'a signer is given for what is no role: a role is the field key a place names, and a person is never named in a report',
    )
  }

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
      `the envelope would be ${String(bytes)} bytes in UTF-8, past the ${String(MAX_ENVELOPE_BYTES)} the service takes in one request: its PDF is in it as base64, a third longer than its bytes`,
    )
  if (assetDigest(render.pdf) !== render.digest)
    throw new SigningRefusal(
      'other-pdf',
      "the PDF is not the one the render names: its SHA-256 is not the render's digest, so its places were read from other bytes",
    )
  return JSON.stringify(definition(base64(render.pdf)))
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
    const tab = tabOf(place, ids)
    const tabs = roles.get(place.signer) ?? { signHere: [], dateSigned: [] }
    roles.set(place.signer, tabs)
    ;(place.mark === 'signature' ? tabs.signHere : tabs.dateSigned).push(tab)
  }
  if (roles.size > MAX_SIGNERS)
    throw new SigningRefusal(
      'too-many-signers',
      `the render's places name ${String(roles.size)} roles, and an envelope holds at most ${String(MAX_SIGNERS)} recipients`,
    )
  return roles
}

/** `place`'s tab, its id kept in `ids`: refused where the place is one the API cannot be told of. */
function tabOf(place: ReportedPlace, ids: Set<string>): Tab {
  const refused = (message: string): SigningRefusal => new SigningRefusal('invalid-place', message)
  if (!isFieldKey(place.signer))
    throw refused('a place names a signer that is no role: a role is a field key, which the host maps to a person, and a person is never named in a report')
  const of = `a place of the role ${place.signer}`
  if (!isIdentifier(place.id)) throw refused(`${of} has an id that is no identifier of a report's, and a tab is labelled by it`)
  if (ids.has(place.id)) throw refused(`${of} has the id of another place, and each tab is labelled by its own`)
  ids.add(place.id)
  if (!(SIGNING_MARKS as readonly unknown[]).includes(place.mark)) throw refused(`${of} has a mark no report holds: a place is signed or dated`)
  if (!Number.isSafeInteger(place.page) || place.page < 1) throw refused(`${of} stands on no page from 1`)
  const [x, y] = [corner(place.box.left), corner(place.box.top)]
  if (x === undefined || y === undefined) throw refused(`${of} has a corner that is no position from 0, the page's top-left corner, in points`)
  return { documentId: DOCUMENT_ID, pageNumber: String(place.page), xPosition: String(x), yPosition: String(y), tabLabel: place.id }
}

/** A box's left or top as the API takes it, a whole number of points from 0, the nearest; none for a number off the page's top or left, or no number. */
function corner(value: number): number | undefined {
  const rounded = Math.round(value)
  return Number.isFinite(value) && value >= 0 && Number.isSafeInteger(rounded) ? rounded : undefined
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
