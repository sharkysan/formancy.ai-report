/**
 * The text a service that scans the PDF for placeholders would read
 * (0091). The service places a field wherever a PDF it is given prints
 * a field's type and a recipient in double braces, `{{signature, r1}}`, so a report whose data prints
 * one -- a customer's note, a defect's description, a name -- would give a
 * signer a field the report never placed.
 *
 * The writer reads no PDF. It reads the resolved document the render was
 * drawn of, which holds every word the PDF prints (0003, 0055): every
 * string of it, by a walk over its lists and plain objects that has no
 * case for any kind of block, so that a kind the runtime adds is read
 * without a change here. Bytes -- an image's, a font's -- are no text and
 * are not read. The renderer prints nothing of its own that holds a brace:
 * a page field prints its digits, a place's mark is a property of its
 * rule and no text, the QR-bill's slip prints its headings and values, and
 * the EPC QR code's caption is report-spec's "Zahlen mit Code".
 *
 * A text is refused where it holds two opening braces together, rather
 * than only the pattern documented today, which the service may widen; and
 * where one ends a line of it, white space after it aside, since what
 * prints after it -- a field's value, the next run, or the next line,
 * which the PDF's text gives as it gives the next paragraph -- may begin
 * with one. Two braces apart on one line are written. That reads more than
 * the PDF prints as text: a QR code's text is drawn as a symbol, a table's
 * empty text prints only where it has no rows, and the title is the PDF's
 * metadata. Those are refused too.
 *
 * The digest names the PDF; the payload writer then refuses a document
 * whose binding those bytes do not hold (0151), so a host that hands over
 * another document is refused, and a host that rewrites the PDF, the
 * marks and the digest is still not seen.
 */
import type { ResolvedDocument } from '@formancy/report-runtime'
import { SigningRefusal } from './refusal.js'

/**
 * Each part of a resolved document, by what a refusal calls it: typed by
 * every part the runtime's document has, so that a part it adds is named
 * here before this compiles. The name is the type's, never a key a host's
 * object holds, which may be anything.
 */
const PARTS: Readonly<Record<keyof ResolvedDocument, string>> = {
  info: "the document's title",
  page: "the page's setup",
  firstPageHeader: "page 1's own header",
  pageHeader: 'the page header',
  pageFooter: 'the page footer',
  body: 'the body',
  paymentPart: "the QR-bill's slip",
  eInvoice: 'the e-invoice',
  fonts: 'the fonts',
}

/** Whether `value` is a plain object: one whose prototype is `Object`'s, or none. A list is not one. */
function plain(value: unknown): value is Readonly<Record<string, unknown>> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const prototype: unknown = Object.getPrototypeOf(value)
  return prototype === Object.prototype || prototype === null
}

const invalid = (message: string): SigningRefusal => new SigningRefusal('invalid-document', `the document is not one the runtime resolves: ${message}`)

/** `document` held to being one the runtime resolves before anything is read from it: a plain object with a title, a body, a page header and a page footer. */
export function documentShape(document: unknown): asserts document is ResolvedDocument {
  if (!plain(document)) throw invalid('it is no object')
  const { info, body, pageHeader, pageFooter } = document as Partial<Record<keyof ResolvedDocument, unknown>>
  if (!Array.isArray(body) || !Array.isArray(pageHeader) || !Array.isArray(pageFooter)) throw invalid('it has no body, page header and page footer')
  if (!plain(info) || typeof info['title'] !== 'string') throw invalid('it has no title')
}

/** Refused where any text of `document` holds two opening braces together, or one that ends a line of it, white space aside. */
export function noPlaceholder(document: ResolvedDocument): void {
  const seen = new Set<object>()
  for (const [key, value] of Object.entries(document)) walk(value, Object.hasOwn(PARTS, key) ? PARTS[key as keyof ResolvedDocument] : 'the document', seen)
}

/**
 * Every text `start` holds, read once each, by a stack rather than a call
 * a level, so that a document nested deeper than a stack of calls is read
 * whole: lists and plain objects are walked, bytes passed over, and a
 * text, a number, a truth value or nothing taken as it is. Anything else
 * may hold text the walk cannot see, and is refused.
 */
function walk(start: unknown, part: string, seen: Set<object>): void {
  const stack: unknown[] = [start]
  while (stack.length > 0) {
    const value = stack.pop()
    if (typeof value === 'string') held(value, part)
    else if (value === undefined || value === null || typeof value === 'number' || typeof value === 'boolean') continue
    else if (typeof value !== 'object') throw invalid(`${part} holds a ${typeof value}, which is no plain data`)
    else if (seen.has(value) || ArrayBuffer.isView(value)) continue
    else if (Array.isArray(value)) {
      seen.add(value)
      for (const item of value as readonly unknown[]) stack.push(item)
    } else if (plain(value)) {
      seen.add(value)
      for (const key of Object.keys(value)) stack.push(value[key])
    } else throw invalid(`${part} holds an object that is no list and no plain object, which is no plain data`)
  }
}

/** Refused where `text`, printed in `part`, would be read as a placeholder's start, or may begin one with what prints after it. */
function held(text: string, part: string): void {
  if (text.includes('{{'))
    throw new SigningRefusal(
      'placeholder',
      `${part} prints a text that holds two opening braces together, which the service reads as the start of a placeholder and places a field at: a placeholder printed from the data would give a signer a field the report never placed`,
    )
  if (BRACE_ENDS_A_LINE.test(text))
    throw new SigningRefusal(
      'placeholder',
      `${part} prints a text with an opening brace that ends a line of it, white space aside, and what prints after it, on its line or at the start of the next, may begin with one, which the service would read as the start of a placeholder`,
    )
}

/**
 * An opening brace that the end of a text, or a line break, follows with
 * nothing but white space between: what prints after it -- the next run on
 * its line, or the next line, which the PDF's text gives as it gives the
 * next paragraph -- may begin with a brace. A line break is any JavaScript
 * reads as one: a line feed, a carriage return, a line separator and a
 * paragraph separator.
 */
const BRACE_ENDS_A_LINE = /\{\s*$/mu
