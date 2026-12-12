/**
 * The bounds the payload of an envelope's creation is held to (0091): the
 * API's, as its OpenAPI file stated them when it was read on 11 and 12
 * December 2026 (`documenso-shapes.test.ts` holds each to the fact it was
 * read as, with the address it was read at), and the rules chosen here,
 * said to be chosen. Every count of characters is in UTF-16 code units,
 * which the API does not say it counts in: code units are never fewer than
 * code points, so a text admitted here is within its bound counted in
 * either, and one the service would take may be refused.
 *
 * No bound is stated on how many recipients or fields an envelope holds,
 * or on the size of a file or of the payload, so none is held here: a
 * payload or a PDF the service refuses for its size is found by a send.
 */

/** The envelope's title: "minLength" 1, "maxLength" 255. */
export const MAX_PAYLOAD_TITLE = 255

/** A recipient's name: "maxLength" 255. That it is not empty is a rule chosen here: the API states no least length. */
export const MAX_PAYLOAD_NAME = 255

/** A recipient's email: "maxLength" 254. */
export const MAX_PAYLOAD_EMAIL = 254

/** The email's subject: "maxLength" 254. */
export const MAX_PAYLOAD_SUBJECT = 254

/** The email's message: "maxLength" 5000. */
export const MAX_PAYLOAD_MESSAGE = 5000

/**
 * The last signing order a recipient is given, a rule chosen here: the
 * API types it as a whole number from 0 and states no bound, and 0072
 * bounds a routing order at 100.
 */
export const MAX_PAYLOAD_SIGNING_ORDER = 100

/**
 * The places of a percentage each edge of a field is rounded to, a rule
 * chosen here: the API takes a number from 0 to 100 and states neither a
 * rounding nor a least size. On a page up to A3's long side, 1190.55 pt,
 * each edge is then within six ten-thousandths of a point of its box's.
 */
export const PAYLOAD_POSITION_PLACES = 4
