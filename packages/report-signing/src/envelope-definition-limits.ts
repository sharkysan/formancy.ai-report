/**
 * The bounds an envelope definition is held to (0072): the API's, as its
 * reference and its page of rules and limits said them on 17 November
 * 2026, and the two rules chosen here, said to be chosen. Every count of
 * characters is in UTF-16 code units, which the API does not say it counts
 * in: code units are never fewer than code points, so a text admitted here
 * is within its bound by either count, and one the service would take may
 * be refused.
 */

/** The largest request the service takes: "between 35 and 36 MB (35651584 bytes)", counted here as the body's bytes in UTF-8. */
export const MAX_ENVELOPE_BYTES = 35_651_584

/** "A maximum of 100 recipients" an envelope holds. */
export const MAX_SIGNERS = 100

/** A signer's name, email and `clientUserId`: "Maximum Length: 100 characters" each. */
export const MAX_SIGNER_TEXT = 100

/** The email's subject: "limited to 100 characters ... It is an error if the text is longer". */
export const MAX_EMAIL_SUBJECT = 100

/** The email's body: "Maximum Length: 10000 characters". */
export const MAX_EMAIL_BLURB = 10_000

/**
 * The last routing order admitted, a rule chosen here: the API types a
 * routing order as a string and states no bound, and 100 is the most
 * recipients an envelope holds.
 */
export const MAX_ROUTING_ORDER = 100
