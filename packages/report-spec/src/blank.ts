/**
 * What a text that prints nothing is, decided once: a translation is
 * refused for it (`blank-translation`, 0063), and a signing place's
 * caption where it is written, where a final render reads it and where an
 * engine is handed one that names its signer (`blank-caption`,
 * [0100](../../../docs/decisions/0100-a-signing-places-caption-prints-words-and-one-of-white-space-alone-is-refused-where-it-is-written-and-where-a-final-render-reads-it-so.md)).
 *
 * It reads characters by Unicode's properties, never ink: white space,
 * and the code points Unicode says a renderer shows as nothing unless it
 * supports them -- a zero-width space, a byte-order mark, a joiner, a soft
 * hyphen -- which `trim()` keeps. What it calls blank prints nothing in
 * the PDF: fontkit, which PDFKit lays text out with, puts the space glyph
 * of no width in place of every default-ignorable code point a report
 * prints, whatever glyph the face maps it to (report-render-pdf's
 * `scripts.test.ts`).
 */
const BLANK = /^[\p{White_Space}\p{Default_Ignorable_Code_Point}]*$/u

/** Whether `text` is empty, or white space and default-ignorable code points alone. */
export function blankText(text: string): boolean {
  return BLANK.test(text)
}
