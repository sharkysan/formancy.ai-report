/**
 * A host face's layout tables, removed before the renderer embeds it
 * (0043), closing the risk 0040 left open.
 *
 * report-spec's `readFont` says whether a font may be embedded and which
 * characters it draws, but it does not read the layout tables fontkit runs
 * at print: GSUB, GPOS, kern and the AAT `morx` state machine. PDFKit lays
 * every run out with fontkit before it subsets, and a crafted one can make
 * that run never end -- a `morx` table of one state whose one entry does not
 * advance held a render's thread past twenty seconds on 22 October 2026
 * (0040), and a render pass cannot be interrupted (0011). So before a host
 * face is embedded, the records for the tables fontkit's layout reads are
 * taken out of the font's table directory: fontkit sees a table only by its
 * record (`TTFFont`), so without them it builds no advanced layout engine
 * and runs no kern processor, and `font.layout` falls back to the
 * one-glyph-per-code-point mapping and unicode positioning, which is
 * bounded by the text's length.
 *
 * The records were kept with a length of zero until a page came to set its
 * text in the face as it is embedded (0121, `lines.ts`): fontkit reads that
 * as no table, and Chromium and Firefox refuse the font for it.
 *
 * What it loses: ligatures, kerning, and the contextual and complex shaping
 * those tables drive -- exactly what the scripts this release refuses
 * (right-to-left, Indic, Thai, CJK) would need, and nothing the Latin,
 * Greek and Cyrillic text a host face prints does. PDFKit always subsets
 * from the outlines and never embeds a layout table, so the embedded font
 * is unchanged by the removal; only what fontkit does while measuring is.
 *
 * Nothing else is touched: the table data stays where it is, and every
 * other record keeps its offset and length, so the glyph outlines, the character map and the metrics the renderer and
 * fontkit read are exactly the font's own. A host face of the very bytes of
 * one of the renderer's own faces is not stripped: it is that face, which
 * fontkit lays out with its tables in every render, and PDFKit draws the two
 * as one (`face-identity.ts`).
 */

/** The tables fontkit's layout engine reads, each the reason it would run: an advanced engine (OpenType or AAT), its mark and class data, or the kern processor. */
export const LAYOUT_TABLES: readonly string[] = ['GSUB', 'GPOS', 'GDEF', 'kern', 'morx']

/** A table tag's four bytes, as the directory holds them. */
function tagAt(bytes: Uint8Array, at: number): string {
  return String.fromCharCode(bytes[at]!, bytes[at + 1]!, bytes[at + 2]!, bytes[at + 3]!)
}

/** The bytes of the header before the directory, and of one record in it. */
const HEADER = 12
const RECORD = 16

/**
 * `bytes` without the layout tables' records in its directory, so that
 * nothing that reads the font finds one of them; a copy, leaving the font
 * the report pinned untouched. Returns the bytes unchanged when the file is
 * too short to hold a table directory -- `readFont` has already accepted
 * it, so this only guards the read, never judges the font.
 */
export function withoutLayoutTables(bytes: Uint8Array): Uint8Array {
  if (bytes.length < HEADER) return bytes
  const tables = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint16(4)
  if (bytes.length < HEADER + RECORD * tables) return bytes
  const stripped = Uint8Array.from(bytes)
  const records = Array.from({ length: tables }, (_, index) => HEADER + RECORD * index).filter((at) => !LAYOUT_TABLES.includes(tagAt(bytes, at)))
  stripped.fill(0, HEADER, HEADER + RECORD * tables)
  records.forEach((at, index) => stripped.set(bytes.subarray(at, at + RECORD), HEADER + RECORD * index))
  // The header counts the records, and says how a binary search of that many runs.
  const header = new DataView(stripped.buffer)
  const steps = Math.floor(Math.log2(Math.max(1, records.length)))
  const range = RECORD * 2 ** steps
  header.setUint16(4, records.length)
  header.setUint16(6, range)
  header.setUint16(8, steps)
  header.setUint16(10, RECORD * records.length - range)
  return stripped
}
