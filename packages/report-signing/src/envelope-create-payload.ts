/**
 * The payload of an envelope's creation (0091): a final render and the
 * places it reports (0071), written as the JSON text of the part `payload`
 * of the service's `POST /envelope/create`, under `/api/v2` on the
 * service's address or the host's own, beside the render's very bytes for
 * the part `files`. The host builds the multipart body, posts it with its
 * own key, and asks the service to distribute the envelope by the id it is
 * answered. Nothing here sends: no key and no address is held, and no
 * answer is read.
 *
 * The envelope is a document of one file. One recipient for each role a
 * place names, in the order of the role's first place, a signer, the
 * host's person for that role. A signature field for each place of mark
 * `signature` and a date field for each of mark `date`, each on its
 * place's page of the first file, `identifier` 0, and covering its box:
 * each edge of the box in percent of its page's width or height from the
 * page's top-left corner, rounded to `PAYLOAD_POSITION_PLACES` places, so
 * that a field whose box ends at its page's edge ends at 100. The signing
 * order and the distribution as the host says them, each with no default;
 * the subject and the message where it gives them. No field's options, no
 * date format and no zone: those are the host's account's.
 *
 * What is refused is refused whole: the host's choices and texts, the
 * render, the document's shape, the places, the signers, then every text
 * of the document (`placeholders.ts`), and only then the PDF's digest. The
 * render, its places, the signers and the texts are held as every writer
 * of this package holds them (`places.ts`, `signers.ts`, `texts.ts`). No
 * size is bounded: the service states none.
 */
import type { ResolvedDocument } from '@formancy/report-runtime'
import type { SigningMark } from '@formancy/report-spec'
import {
  MAX_PAYLOAD_EMAIL,
  MAX_PAYLOAD_MESSAGE,
  MAX_PAYLOAD_NAME,
  MAX_PAYLOAD_SIGNING_ORDER,
  MAX_PAYLOAD_SUBJECT,
  MAX_PAYLOAD_TITLE,
  PAYLOAD_POSITION_PLACES,
} from './envelope-create-payload-limits.js'
import { boundDocument, boundPlaces, placesByRole, renderShape, sameDigest, samePlaces } from './places.js'
import type { HeldPlace, PlaceWords } from './places.js'
import { documentShape, noPlaceholder } from './placeholders.js'
import { SigningRefusal } from './refusal.js'
import type { RenderWithPlaces } from './render.js'
import { emailOf, noStraySigner, signerFor, signersGiven } from './signers.js'
import { heldText } from './texts.js'

/** What the host says of the person who signs for a role: the API's own fields, each held to its bound. */
export interface PayloadSigner {
  /** The person's name, as the service shows it: not empty, at most `MAX_PAYLOAD_NAME`. */
  readonly name: string
  /** Where the service mails the person: one `@` between two parts that are not empty, at most `MAX_PAYLOAD_EMAIL`. */
  readonly email: string
  /** A whole number from 0 to `MAX_PAYLOAD_SIGNING_ORDER`: where the person signs in turn, where the envelope's order is sequential. */
  readonly signingOrder: number
}

/** Whether the envelope's recipients sign all at once, `PARALLEL`, or in turn, `SEQUENTIAL`. */
export const SIGNING_ORDERS = ['PARALLEL', 'SEQUENTIAL'] as const
export type SigningOrder = (typeof SIGNING_ORDERS)[number]

/** Whether the service mails the envelope's recipients, `EMAIL`, or the host hands each their link, `NONE`. */
export const DISTRIBUTION_METHODS = ['EMAIL', 'NONE'] as const
export type DistributionMethod = (typeof DISTRIBUTION_METHODS)[number]

/** What the payload of an envelope's creation is written of. */
export interface EnvelopeCreatePayloadInput {
  /** A final render and the places it reports, as `renderPdfWithPlaces` gives them. */
  readonly render: RenderWithPlaces
  /** The resolved document the render was drawn of, whose every text is held to printing no placeholder, and whose binding the PDF holds (0151): hand over the one drawn. */
  readonly document: ResolvedDocument
  /** The person who signs for each role a place names, keyed by the role, and for no other role. */
  readonly signers: Readonly<Record<string, PayloadSigner>>
  /** The envelope's title, as the service shows it: not empty, at most `MAX_PAYLOAD_TITLE`. */
  readonly title: string
  /** Said every time, with no default. */
  readonly signingOrder: SigningOrder
  /** Said every time, with no default: whether people are mailed is the host's to say. */
  readonly distribution: DistributionMethod
  /** The email's subject, at most `MAX_PAYLOAD_SUBJECT`; left out where not given. */
  readonly subject?: string
  /** The email's message, at most `MAX_PAYLOAD_MESSAGE`; left out where not given. */
  readonly message?: string
}

/** The two parts of the multipart body the host builds: the payload's JSON text, and the PDF. */
export interface EnvelopeCreatePayload {
  /** The part `payload`, JSON text. */
  readonly payload: string
  /** The part `files`: the render's very bytes, the one file the envelope holds. */
  readonly pdf: Uint8Array
}

/**
 * The field a place's mark is written as: typed by every mark report-spec
 * has, so that a mark added there does not compile here until it is given
 * a field of its own, and a mark this table lacks at run time is refused
 * rather than written as another's (`places.ts`).
 */
const FIELD_OF_MARK: Readonly<Record<SigningMark, 'SIGNATURE' | 'DATE'>> = { signature: 'SIGNATURE', date: 'DATE' }

/** What a place is written as, in this writer's refusals: a field, which carries no label, on a place a final render reports by an id of its own. */
const FIELD_WORDS: PlaceWords = { written: 'field', id: 'no final render reports one', ownId: 'no final render reports two places of one id' }

/** The envelope's one file, named by its place among the files uploaded, counted from zero. */
const FIRST_FILE = 0

/**
 * The payload of the request that creates an envelope of `input`, and the
 * PDF to send beside it; or a `SigningRefusal`, and neither, where the
 * render, a place, the document or a text the host gave cannot be written
 * as the service takes it, or the document prints what the service would
 * read as a placeholder.
 */
export function envelopeCreatePayload(input: EnvelopeCreatePayloadInput): EnvelopeCreatePayload {
  const { render, document } = input
  if (!(SIGNING_ORDERS as readonly unknown[]).includes(input.signingOrder))
    throw new SigningRefusal(
      'invalid-signing-order',
      "the envelope's signing order is neither PARALLEL nor SEQUENTIAL: whether its recipients sign at once or in turn is said every time, with no default",
    )
  if (!(DISTRIBUTION_METHODS as readonly unknown[]).includes(input.distribution))
    throw new SigningRefusal(
      'invalid-distribution',
      'the distribution is neither EMAIL nor NONE: whether people are mailed is said every time, with no default',
    )
  const title = heldText(input.title, "the envelope's title", MAX_PAYLOAD_TITLE)
  const subject = input.subject === undefined ? undefined : heldText(input.subject, 'the email subject', MAX_PAYLOAD_SUBJECT, true)
  const message = input.message === undefined ? undefined : heldText(input.message, "the email's message", MAX_PAYLOAD_MESSAGE, true)
  renderShape(render)
  const { pdf, places, digest } = render
  documentShape(document)
  const given: unknown = input.signers
  signersGiven(given)
  const recipients = [...placesByRole(places, FIELD_OF_MARK, FIELD_WORDS)].map(([role, held]) => recipientOf(role, given, held))
  noStraySigner(given, new Set(recipients.map(({ role }) => role)))
  noPlaceholder(document)
  sameDigest(pdf, digest)
  boundPlaces(pdf, places)
  boundDocument(pdf, document)
  samePlaces(places, render.placesDigest)
  const meta = {
    signingOrder: input.signingOrder,
    distributionMethod: input.distribution,
    ...(subject === undefined ? {} : { subject }),
    ...(message === undefined ? {} : { message }),
  }
  return { payload: JSON.stringify({ title, type: 'DOCUMENT', recipients: recipients.map(({ written }) => written), meta }), pdf }
}

/** The recipient the host gives for `role`, written as the API takes it, its places its fields: refused where none is given, or a field of it cannot be written. */
function recipientOf(role: string, signers: Readonly<Record<string, unknown>>, held: readonly HeldPlace<'SIGNATURE' | 'DATE'>[]) {
  const { name, email, signingOrder } = signerFor(role, signers) as Partial<Record<keyof PayloadSigner, unknown>>
  const of = `of the signer for the role ${role}`
  const address = emailOf(email, of, MAX_PAYLOAD_EMAIL)
  if (typeof signingOrder !== 'number' || !Number.isSafeInteger(signingOrder) || signingOrder < 0 || signingOrder > MAX_PAYLOAD_SIGNING_ORDER)
    throw new SigningRefusal('invalid-signing-order', `the signing order ${of} is not a whole number from 0 to ${String(MAX_PAYLOAD_SIGNING_ORDER)}`)
  const written = {
    email: address,
    name: heldText(name, `the name ${of}`, MAX_PAYLOAD_NAME),
    role: 'SIGNER',
    signingOrder,
    fields: held.map(fieldOf),
  }
  return { role, written }
}

/** The units of a percent each edge is rounded to: ten thousand, four places. */
const UNIT = 10 ** PAYLOAD_POSITION_PLACES

/** The units of a whole page: a million, each a millionth of its width or height. */
const PAGE_UNITS = 100 * UNIT

/**
 * A place's field: its page, and each edge of its box in percent of its
 * page from its top-left corner, rounded to the nearest ten-thousandth,
 * the far edges rounded rather than the sides, so that a field never ends
 * past its page where its box does not. Counted in whole units, so that a
 * side is the difference of two edges exactly: refused where a page is so
 * large that its points in units pass the largest number, which JSON would
 * write as `null`.
 */
function fieldOf({ place, written }: HeldPlace<'SIGNATURE' | 'DATE'>) {
  const { page, pageWidth, pageHeight, box, signer } = place
  const units = (points: number, side: number): number => {
    // A box is held within its page, so a count that is a number is one from 0 to PAGE_UNITS.
    const counted = Math.round((points * PAGE_UNITS) / side)
    if (!Number.isFinite(counted))
      throw new SigningRefusal(
        'invalid-place',
        `a place of the role ${signer} stands on a page too large for its box to be written in percent of it: no final render reports one`,
      )
    return counted
  }
  const [left, right] = [units(box.left, pageWidth), units(box.left + box.width, pageWidth)]
  const [top, foot] = [units(box.top, pageHeight), units(box.top + box.height, pageHeight)]
  return {
    identifier: FIRST_FILE,
    type: written,
    page,
    positionX: left / UNIT,
    positionY: top / UNIT,
    width: (right - left) / UNIT,
    height: (foot - top) / UNIT,
  }
}
