/**
 * The bounds a report definition is held to, and why each exists.
 *
 * A template is untrusted input, even when an administrator wrote it. Every
 * array, string and number in it is bounded, so that validating, hashing,
 * editing and later laying one out costs work that does not grow with
 * whatever a broken or hostile document holds. An array is measured before
 * any element of it is read.
 *
 * The numbers are chosen, not measured: each sits well above what the three
 * starter reports need (plan 7) and low enough to keep that work small. Two
 * are not chosen, and say where they come from. Raising a bound is safe;
 * lowering one refuses reports that were valid, which once the format is
 * frozen means a new reportSpecVersion.
 *
 * The bounds of an SVG asset and of a font, at the end, are the
 * exception: each but `MAX_SVG_REMOVED_NAMES` was measured, and says how,
 * on what and when (0030, 0040). `MAX_REPORT_BYTES` is a multiple of a
 * measured size and says so.
 */
import { CHART_PALETTE } from './chart.js'

/**
 * Errors listed per validation. Past it, one `too-many-errors` entry says
 * the list was cut short, so a caller never mistakes a partial list for a
 * whole one. Enough to fix a broken template in one pass; not so many that
 * a document of junk produces megabytes of messages.
 */
export const MAX_ERRORS = 100

/**
 * Components in one region, counting those inside containers, so wrapping
 * components in a container does not get round it. A printed page holds a
 * few dozen blocks; a region of five hundred is a document that should be
 * two.
 */
export const MAX_REGION_COMPONENTS = 500

/**
 * How deep containers (columns, keep-together blocks) nest. A container
 * inside four others is refused. Every stage that walks the tree --
 * validation, the core's commands, the runtime, the layout -- recurses this
 * deep and no deeper, and nesting past it is a layout no reader follows.
 */
export const MAX_NESTING_DEPTH = 4

/** Columns in a columns block: fewer than two is not columns; more than four on A4 is too narrow to read. */
export const MIN_COLUMNS = 2
export const MAX_COLUMNS = 4

/** Columns in a table: wider than a landscape page can show legibly, and a bound on per-row work. */
export const MAX_TABLE_COLUMNS = 32

/**
 * Tables in a report, counting those inside containers (0062). Chosen, not
 * measured: each table orders the rows its condition selects, work no step
 * budget counts, and reads its condition once per detail row, which the
 * render's budget does; a report of more lists than eight is several
 * reports. Ordering the runtime's `MAX_DETAIL_ROWS` once, by two keys,
 * took a median of 0.5 seconds (Node 24.21, an Intel i9-10900K, 15 October
 * 2026, as measured beside that bound). What eight cost at that bound was
 * measured on the same machine and Node on 15 November 2026, the median of
 * five runs of the built runtime's `resolveReport` after one that warmed
 * it, each table of two columns grouped by one field, sorted by another
 * and totalling one sum over its rows: one table without a condition
 * resolved in 1.4 seconds, eight each selecting an eighth of the rows by a
 * condition of one read in 4.0, and eight each selecting every row,
 * 800,000 rows lowered, in 12.2. A condition of one read is charged two
 * steps, so eight read over every row spend 1,600,000 of the runtime's
 * `RENDER_STEP_BUDGET`.
 */
export const MAX_TABLES = 8

/** Sort keys on a table. Each one costs a comparison per row pair; a longer sort is usually a missing key. */
export const MAX_SORT_KEYS = 8

/** Rows under a group or under the table: a subtotal, a discount, two tax lines and a total fit with room to spare. */
export const MAX_FOOTER_ROWS = 8

/**
 * The most of its group's first rows a group header may be kept on its
 * page with (0059). Chosen, not measured: well above the two or three rows
 * that keep a group from starting at the foot of a page. A count past what
 * a page holds keeps what fits, so the bound protects no page: it refuses
 * a count nobody means, and bounds what the renderer adds up for each
 * group header.
 */
export const MAX_KEEP_WITH_ROWS = 32

/** Fields in one dataset contract: a report prints a fraction of any source table's columns. */
export const MAX_DATASET_FIELDS = 64

/** Print styles in one report. A report's look is a handful of tokens; this is many handfuls. */
export const MAX_STYLES = 64

/** Conditional style rules on one component or column. Each is an expression evaluated per render or per row. */
export const MAX_STYLE_RULES = 8

/** Parameters: each is a field on the parameter form a person fills in before rendering. */
export const MAX_PARAMETERS = 32

/** Asset references: each is a lookup and a byte budget at render time. */
export const MAX_ASSETS = 64

/**
 * The most bytes one image asset may have: 20 MB, the renderer trial's
 * limit, the plan's "enforced limits" made a number to test, and chosen, not
 * measured. A builder refuses a file past it before reading it, the runtime
 * a host's answer past it before copying it, and the renderer bytes past it
 * before decoding them, from this one constant; an SVG is held to
 * `MAX_SVG_BYTES` besides.
 */
export const MAX_ASSET_BYTES = 20 * 1024 * 1024

/**
 * The most bytes a report may have as a draft: the UTF-8 length of its
 * JSON, which is what a client sends and a server can count before it
 * parses anything, so a route can bound its body by this one constant.
 * 256 KiB, the least power of two that is at least fifteen times the
 * largest report definition the corpus exports, starters, samples and the
 * site visit's report among them. That is the XRechnung starter, 16,659
 * bytes, an e-invoice being the report with the most terms to state, and
 * its parts having names since 0133, which left it sixteen times the
 * largest no more (measured on 2026-12-26 under Node 26.15.1, as
 * `new TextEncoder().encode(JSON.stringify(report)).byteLength`). A
 * report fifteen times the richest one is a document that should be
 * several, and the limit is a quarter of the mebibyte Fastify reads by
 * default, which a draft's request should not need to exceed.
 *
 * The factor is chosen, and the bounds above allow far more: one region of
 * `MAX_REGION_COMPONENTS` text components that each hold `MAX_TEXT_LENGTH`
 * characters holds five million characters. A report of that kind
 * validates and is not kept as a draft. Raising the limit is safe;
 * lowering it refuses reports that were kept. The corpus's
 * `report-size.test.ts` holds every report there to the limit, and the
 * limit to this factor.
 */
export const MAX_REPORT_BYTES = 262_144

/**
 * Pixels a side of a PNG or a JPEG asset: the renderer trial's limit too,
 * and as chosen. What pictures of this size cost the renderer to embed is
 * measured beside report-render-pdf's `MAX_IMAGE_DATA`, which bounds a
 * render by them. `imageHeader` holds a picture to it, where a person adds
 * one and where it prints.
 */
export const MAX_ASSET_SIDE = 4096

/** Series in a chart: a colour each from the palette, so that the legend tells every one apart. Derived, not chosen. */
export const MAX_CHART_SERIES = CHART_PALETTE.length

/** The least a chart's side: under an inch (72 points) holds no plot beneath its title and its labels. Chosen, not measured. */
export const MIN_CHART_SIDE = 72

/**
 * The least side of a signing place's box (0071): room for a line of the
 * renderer's default size, a date, with a little to spare. Chosen, not
 * measured: nothing here measures the size a signing service draws its tab
 * at, which is the service's.
 */
export const MIN_SIGNING_PLACE = 12

/**
 * Signing places in a report, counting those inside containers (0071):
 * a signature and a date for each of eight signers. Chosen, not measured:
 * each is a tab a host sends, and a document of more signers is several.
 */
export const MAX_SIGNING_PLACES = 16

/** Aggregates: each is a pass over the detail rows, per group, once per table that selects its rows (0062), and once overall. */
export const MAX_AGGREGATES = 32

/**
 * VAT categories an e-invoice declares, each a VAT breakdown (BG-23) its
 * XML writes and a basis and an amount its page reads. Germany's two rates,
 * an exempt category and a reverse-charged one take four; eight is twice
 * that, and a list of breakdowns no invoice prints is refused unread.
 */
export const MAX_VAT_CATEGORIES = 8

/** Inline runs in one paragraph or group header. A paragraph with more bindings than this is a table. */
export const MAX_INLINES = 64

/**
 * Characters in a property name. The format's own names are short and its
 * ids are at most 64 characters, so a longer name is never one it knows. It
 * is refused before a path is built from it, so that no path and no message
 * grows with what a document holds.
 */
export const MAX_KEY_LENGTH = 64

/** Characters (UTF-16 code units, as JavaScript counts) in a literal run of text: several pages of prose. */
export const MAX_TEXT_LENGTH = 10_000

/** Characters in a title, label, column header, empty-state text or parameter default: one line, generously. */
export const MAX_LABEL_LENGTH = 200

/**
 * Keys in a formancy data path a dataset field is read from (0042): a
 * field in a group in a group, sixteen deep. Chosen, not measured: formancy
 * bounds no nesting, and a person filling in a form does not follow one
 * deeper than a few groups. It bounds a path to 1,039 characters, so no
 * path a message names grows with what a document holds.
 */
export const MAX_FORM_PATH_KEYS = 16

/**
 * Characters in a member a dataset field is read from: a matrix row's
 * value or a selectboxes option's (0042). Not chosen: formancy's schema
 * writes both from 1 to 200 characters, so a longer one names nothing a
 * form could hold.
 */
export const MAX_FORM_MEMBER_LENGTH = 200

/**
 * Form versions one binding is read differently in (0048): the overrides
 * a review writes on a field, or on the detail's repeater, one for each
 * version that moved or removed it. Chosen, not measured: a field moved
 * by 64 versions of its form is read from a form that has become another
 * one, and a report better started again from it (0045). It bounds a
 * binding to 64 hashes, so no binding grows with what a document holds.
 */
export const MAX_FORM_OVERRIDES = 64

/**
 * Languages a report is written in, its own among them (0063). Chosen, not
 * measured: the European Union's official languages are twenty-four, and a
 * report is validated once for each language it declares.
 */
export const MAX_LANGUAGES = 24

/**
 * Words one translation holds, and expressions that print words: each list
 * bounded by it (0063). 1,024, the least power of two that is at least
 * sixteen times the most a report the corpus exports holds of both: the
 * XRechnung sample, 36 distinct words and 13 expression runs where words
 * stand, 49 (measured on 2026-11-15 on an Intel i9-10900K under Windows 11
 * and Node 24.21.0, as the distinct texts `reportWords` gives and the
 * distinct sources `wordExpressionSites` gives). That sample written in
 * `MAX_LANGUAGES` languages, each translation as long as its word, is
 * 91,113 bytes, inside `MAX_REPORT_BYTES`.
 *
 * The format admits far more words than this: every region may hold
 * `MAX_REGION_COMPONENTS` texts of `MAX_INLINES` runs. Such a report
 * validates and cannot be translated whole: each word past the bound stays
 * missing in that language, said as report-core's `word-missing`, and a
 * render in it is refused. The corpus's `report-size.test.ts` holds the
 * bound to this factor.
 */
export const MAX_WORDS = 1024

/** Characters in a CEL expression. An expression is a formula, not a program; the runtime bounds its evaluation too. */
export const MAX_EXPRESSION_LENGTH = 1024

/** Digits after the decimal point, for fields, formats and rounding. Covers every currency's minor unit and unit prices to many places. */
export const MAX_SCALE = 20

/** Font sizes in points: below 4 is not legible print, above 96 is a poster. */
export const MIN_FONT_SIZE = 4
export const MAX_FONT_SIZE = 96

/** All text of a report larger or smaller, in per cent of its sizes (0147): at half, text that names no size prints at 4 points and more; past twice, a report is laid out anew. */
export const MIN_TEXT_PERCENT = 50
export const MAX_TEXT_PERCENT = 200

/**
 * The longest length anything in a report may have, in points. Not chosen:
 * 14,400 units (200 inches) is the largest page dimension PDF readers
 * implement (ISO 32000-1, Annex C), so nothing longer can appear on a page.
 */
export const MAX_LENGTH_PT = 14_400

/**
 * The smallest printable area the margins may leave, each way: one inch,
 * 72 points. Not chosen so much as named: less than an inch of width does
 * not hold a word of body text.
 */
export const MIN_PRINTABLE_PT = 72

/*
 * The bounds of an SVG asset (0030). Each is held by report-spec's
 * `cleanSvg` when an asset is approved and by `checkSvg` when it prints, so
 * that an approved drawing costs a bounded amount to clean, to draw and to
 * read back, wherever it is drawn. A `source.js:N` below is a line of
 * pdfmake 0.3.11's `src/3rd-party/svg-to-pdfkit/source.js`, of which Node
 * runs a transpiled copy under `js/`.
 *
 * Measured on 2026-10-18 on an Intel i9-10900K under Node 24.21.0 with
 * pdfmake 0.3.11, and in Chromium 156.0.8078.4 (Playwright 1.64.1's headless
 * shell, drawing in software) with pdfjs-dist 6.4.299, as the Studio's
 * Preview draws a page. A starter page costs 63-89 ms to pixels there. The
 * aim the per-drawing bounds were set by is that the worst logo they
 * accept, at the starters' 15 mm, costs about what one more starter page
 * costs; what they give is more, two to six starter pages at 15 mm and
 * three to eight page-wide (`MAX_SVG_SEGMENTS`), since a bound low enough
 * to keep the aim against a rasteriser's worst would refuse detailed
 * logos. The machine was shared, so a time below is a median, and a range
 * where repeated runs differed.
 */

/**
 * Bytes in an SVG asset, both as the file comes and as `cleanSvg` writes it:
 * the written form can be several times its input -- a relative path written
 * as absolute coordinates, a colour name as `#rrggbb` -- so a drawing whose
 * cleaned form would pass this is refused when it is approved, not at every
 * print after. A logo is kilobytes; the exporters' invented samples were
 * 545-2,520 bytes in and 483-994 out. At the bound the cleaner itself took
 * at most 179 ms in Node on the costliest it accepts (`MAX_SVG_CASCADE`'s
 * worst; 3,000 moves, each styled with every property and turned, written
 * to 1.04 MB, 141-162 ms), 35-120 ms on a mebibyte of each shape of value
 * `svg-threats.test.ts` holds it to, and 292-331 ms to refuse a mebibyte of
 * path past MAX_SVG_SEGMENTS (Node alone, on the day these were measured
 * again); a page of rectangles of that size takes the renderer 0.94 s to
 * draw.
 */
export const MAX_SVG_BYTES = 1_048_576

/**
 * Element levels in a drawing, the root's included, as the file nests them
 * and as `cleanSvg` writes them; also the longest chain of gradients that
 * name each other. pdfmake's XML reader and svg-to-pdfkit both recurse once
 * per level, and 5,000 levels overflowed the stack in a probe. 32 and 64
 * levels with a transform each cost the same as none (122 ms to render, 59-65
 * ms to pixels), so this bounds recursion, not time. The deepest exporter
 * sample nests four.
 */
export const MAX_SVG_DEPTH = 32

/**
 * Elements in a cleaned drawing. svg-to-pdfkit re-reads and draws every one
 * on every page it is drawn on, at about 34 microseconds an element: 10,000
 * one-unit rectangles took 545 ms of the renderer's final pass against 55
 * without them, and 234 ms (DPR 1) and 198 ms (DPR 2) to pixels.
 */
export const MAX_SVG_ELEMENTS = 10_000

/**
 * What one drawing costs a reader to paint, in weighted segments. Each
 * command the converter draws counts: a move, a line or a close 1, a curve
 * 3 (10,000 short crossing cubics cost about what 30,000 such lines do, in
 * Node and in Chromium; a cubic spanning the box costs less than three
 * lines that do, 10,000 of them 238 ms against 933 ms for 30,000 lines,
 * as review measured the same day), an arc 3 for each curve svg-to-pdfkit splits it
 * into (one per 60 degrees, `source.js:1054` at its default precision), and
 * an arc that ends where it starts, which draws nothing, 1. A stroked shape
 * counts its commands twice more, three times in all when it is also filled
 * (10,000 lines filled and stroked cost about what 30,000 filled do). A clip
 * path's commands count once for every element it clips, a gradient's stops
 * once for every shape painted with it, and a dashed stroke one more for
 * each dash it could draw.
 *
 * A rasteriser's worst is a path whose every segment crosses the whole
 * box: it pays for each segment on every row of pixels the segment spans,
 * so the cost grows faster than the count. A zigzag of such lines took 121
 * ms to pixels at DPR 1 and 132 ms at DPR 2 in a 15 mm box at this bound,
 * 268-276 ms at 15,000, 490-500 ms at 20,000 and 1.15-1.27 s at 30,000; the
 * worst accepted -- that zigzag in a clipped group, with three more clipped
 * shapes, every group the bounds allow -- took 190 and 392 ms at 15 mm and
 * 269 and 550 ms page-wide, against 63 to 89 ms for a starter page (on
 * 2026-10-18, in the Chromium and pdfjs-dist above, medians of five). The
 * same count of 30,000 in paths whose segments were a seventh of the box
 * long took 184-295 ms, and spanning the box 1.15 to 1.84 s. A logo whose
 * curves are short costs far less than its count says, and one of more
 * than this is refused, to be simplified in the drawing program.
 */
export const MAX_SVG_SEGMENTS = 10_000

/**
 * Transparency groups in one drawing, in units: a clip-path reference 1, a
 * group with an opacity under 1 1, and a shape painted with a gradient
 * whose stops come out translucent 2. svg-to-pdfkit makes every one a
 * group the size of the whole page, whatever the size of the logo, and a
 * translucent gradient two page-sized objects, so the cost is the page's
 * pixels: about 15 ms a clip at DPR 1 and 59 ms at DPR 2, 30 ms and 117 ms
 * a translucent gradient, 1.4 ms and 5.2 ms a group opacity. Four units keep
 * the worst accepted at about 60 ms more than a starter page at DPR 1 and
 * 240 ms at DPR 2, and admit every exporter sample: Figma's clipped frame is
 * 1, Figma's fade with a layer at 80 % is 3, Canva's two shapes 2. A
 * translucent stop is kept because a bound this small admits them; a Canva
 * logo of five shapes or more, each clipped, is refused.
 */
export const MAX_SVG_GROUPS = 4

/**
 * Stops in one gradient. Each use of a 64-stop gradient writes 10.9 kB into
 * the PDF and costs a reader about half a millisecond; `MAX_SVG_SEGMENTS`
 * bounds the uses, counting a gradient's stops once each. A logo's
 * gradients have two to five.
 */
export const MAX_SVG_STOPS = 64

/**
 * Entries in a stroke's dash array, after an odd list is doubled as SVG
 * doubles it. Every dash it draws counts against `MAX_SVG_SEGMENTS` too: a
 * spiral of 4,096 segments dashed at a period of 0.01 units, about 900,000
 * dashes, cost 219-265 ms to pixels against 70-102 ms dashed at a period of
 * one unit. Skia gives up at a count of its own; another reader may not.
 */
export const MAX_SVG_DASHES = 32

/**
 * The largest magnitude of any number in a drawing; of every entry of the
 * transform composed from the root down to each element, and of its
 * inverse, which svg-to-pdfkit computes for every clip and group opacity;
 * and of the matrix a gradient is drawn under, its shape's and its box's
 * composed with its own. With a point and a matrix both at it in a viewBox
 * one unit wide, the renderer drew in 115 ms with no warning, and the
 * device coordinates stayed near 10^13 points, far below the 10^21 at
 * which PDFKit throws; past it, two groups shrinking a millionfold each
 * under a clip, or a gradient composed to a million cubed, threw from
 * inside PDFKit. An e-invoice's PDF/A-3 keeps none of PDF/A-1's 32,767 for
 * a real: veraPDF 1.30.3's PDF/A-3b profile holds a real to 3.403 × 10^38
 * (its rule 6.1.13-2), past PDFKit's 10^21, and an integer to 2,147,483,647
 * (6.1.13-1), which the numbers the converter computes from these bounds can
 * pass -- a group's box under a shrink of 10^6 in a box of a point reached
 * 7.85 × 10^10 -- so the renderer holds an SVG in an e-invoice to that by
 * the extent `cleanSvg` measures (`svg-extent.ts`; report-render-pdf's
 * `svg-pdfa.ts`), and no bound here is lowered for it.
 */
export const MAX_SVG_COORDINATE = 1_000_000

/**
 * Simple selectors -- a type, a class or an id -- in all of a drawing's
 * stylesheets together, after comma lists are split. Indexing the rules by
 * id, class and type makes matching linear in the rules that could match,
 * but rules that all match every element cannot be shortened that way, so
 * the work is this bound times the combinations of classes elements hold.
 * The rules one combination matches are merged once: 256 one-class rules,
 * each declaring every kept property, all matching 10,000 elements, took
 * the cleaner 85-102 ms in Node and 63-81 ms in Chromium, against 1.9 s
 * when every element read every rule. Elements of combinations of their
 * own are bounded by `MAX_SVG_CASCADE`. Illustrator's samples hold three.
 */
export const MAX_SVG_RULES = 256

/**
 * The cascade's work, in all: each rule compared with a combination of
 * type, id and classes an element holds, and each declaration merged for it.
 * Merging once per combination makes ten thousand elements of one class one
 * merge, but elements that each hold a combination of their own are one
 * merge each: 9,990 elements, each of its own set of fourteen classes, under
 * 242 type rules declaring every kept property took the cleaner 1.8 s in
 * Node. At this bound the costliest shape measured -- 5,000 elements each
 * of its own pair of 101 classes, under 98 type rules of one declaration --
 * took 179 ms (158-271), within what the worst file `MAX_SVG_BYTES` admits
 * costs, and that shape of 9,990 elements is refused in 136 ms. An
 * Illustrator export, one class an element from a few dozen, merges a few
 * hundred times. Measured on 2026-10-18 under Node 24.21.0, medians of five,
 * on the machine and the terms above.
 */
export const MAX_SVG_CASCADE = 1_000_000

/**
 * Distinct names `cleanSvg` lists among what it removed; removals of every
 * further name are counted, not named, so that the list a person is shown
 * does not grow with what a file holds. Chosen, not measured: the Inkscape
 * sample, the most any exporter's sample removes, lists 26 names -- its
 * editor's attributes, namespaces, layers and text properties -- and a
 * bound of 16 would have cut it short.
 */
export const MAX_SVG_REMOVED_NAMES = 32

/**
 * The bounds of a font asset (0040), each measured on 21 October 2026 on
 * an Intel i9-10900K under Windows 11 and Node 24.21.0, shared with another
 * workflow's builds (8 to 11 % load), medians of seven reads: on the
 * costliest font these three admit, made in code; on the 447 `.ttf` and
 * `.ttc` files of the machine's Windows fonts directory, never copied into
 * the repository; and on the faces the renderer ships. The reads, and the
 * tally of the machine's fonts, were measured again on 22 October 2026, on
 * the reader as review left it, at 1 to 12 % load.
 */

/**
 * Bytes in a font: an image asset's 20 MB (`MAX_ASSET_BYTES`), which a
 * builder, the runtime and the renderer already hold an asset to. The
 * costliest font it admits -- 65,534 glyphs each walked flag by flag, a
 * format 12 map of 131,066 characters -- read in 60 ms (57-65); Malgun
 * Gothic, 13.5 MB and 28,215 glyphs, in 16 to 17 ms, Liberation Sans in
 * 0.8.
 * What subsetting a large font costs a render is bounded by the outlines'
 * points and work together (`MAX_FONT_POINTS`, `MAX_FONT_OUTLINE_WORK`),
 * not by its bytes; of the machine's fonts, two collections and
 * SimSun-ExtB, 21.9 MB, are past it.
 */
export const MAX_FONT_BYTES = MAX_ASSET_BYTES

/**
 * Characters one font may map: 131,072, twice the BMP. A kilobyte of
 * format 12 can map every code point there is, a Set of 1,114,112 entries
 * that took 150 ms and 60 to 80 MiB of heap to build; at this bound the Set
 * takes 8 ms and 5 MiB. Of the 412 fonts on the machine the reader
 * accepts, the most a font maps is 28,530 (HP Simplified Hans); Roboto maps
 * 927, Liberation Sans 2,327. Chosen, at more than four times the most
 * measured.
 */
export const MAX_FONT_CHARACTERS = 0x20000

/**
 * A simple glyph's points times its contours. fontkit, through which
 * PDFKit subsets a font, looks every point up among the glyph's contour
 * ends: one glyph of 32,767 contours and 65,534 points, 66 KB of a font
 * the reader otherwise accepts, took PDFKit 1.6 s to embed, and 16,000
 * contours of 32,000 points 0.4 s, four times as long for each doubling.
 * At this bound a glyph costs it under a millisecond: 200 such glyphs
 * embedded in 168 ms. The most of any glyph in the machine's fonts is
 * 160,000 (200 contours of 800 points, Lucida Sans Unicode); Liberation
 * Sans's is 28,224, Roboto's 3,549.
 */
export const MAX_FONT_GLYPH_WORK = 1_048_576

/**
 * The points of every simple glyph of a font, together: 2,097,152 (2^21).
 * A subset holds every glyph a printed character reaches -- a composite's
 * components among them, which may be every glyph the font has -- and
 * fontkit decodes each point of each into an object of its own when PDFKit
 * subsets. A font this reader accepted under the bounds above, one 'A'
 * composed of 36,733 glyphs of 16 contours and 65,536 points, took PDFKit
 * 162 s to embed (0043). Of the 412 fonts on the machine the reader
 * accepts, the most points a font holds is 1,886,654 (Malgun Gothic Bold,
 * a Hangul font whose script no report prints), Noto Sans 65,560 and
 * Liberation Sans 35,285. Chosen just past the most measured, since the
 * cost is what a render waits for, and the fonts that come near it hold
 * Hangul, Han or a dozen scripts, which no report prints. At this bound
 * and the next, the costliest subset found -- 31 glyphs of 8 contours and
 * 65,536 points of one-byte coordinates and 65,500 glyphs of one point,
 * one composite made of them all -- took PDFKit 1.3 to 1.4 s to embed,
 * over three runs.
 * Measured on 22 October 2026 on an Intel i9-10900K under Windows 11 and
 * Node 24.21.0, shared with two other workflows' builds.
 */
export const MAX_FONT_POINTS = 2_097_152

/**
 * Every simple glyph's points times its contours, together: 16,777,216
 * (2^24), sixteen glyphs at `MAX_FONT_GLYPH_WORK`. fontkit looks each point
 * up among its glyph's contour ends, so a font of fewer points than the
 * bound above can still cost a subset this much; sixteen glyphs at the
 * bound took PDFKit 44 ms to embed. The most of the machine's fonts is
 * 12,342,110 (Malgun Gothic), Liberation Sans's 123,704. Chosen past the
 * most measured, as above. Measured as above.
 */
export const MAX_FONT_OUTLINE_WORK = 16_777_216

/**
 * The components of every composite glyph of a font, together: 262,144
 * (2^18). PDFKit's subset decodes a composite's components into a list,
 * however many of them name the same glyph: one composite of 3,490,000
 * components, what 20 MiB holds, took PDFKit 1.0 s and 431 MiB of heap to
 * embed for one 'A'. The most of the machine's fonts is 68,743 (HP
 * Simplified Hans Light), and the most in one glyph 15; Liberation Sans
 * holds 2,131, Roboto 1,321. Chosen at nearly four times the most measured.
 * Measured as above.
 */
export const MAX_FONT_COMPONENTS = 262_144

/**
 * A font's line, in ems: its horizontal header's ascender less its
 * descender, over its units to the em, which is how tall pdfmake lays out
 * each line of it (PDFKit's `lineHeight`, from fontkit's `hhea.ascent`,
 * `hhea.descent` and `head.unitsPerEm`; the line gap unread), its
 * baseline the ascender below the line's top. The renderer counts a line
 * of text as its size times this when it refuses a report too long for its
 * page limit before laying it out (`bound.ts`), so the floor bounds how
 * many lines a limit admits: at 0.5, 2.3 times what Roboto's 1.172 does.
 * Unbounded, a face of a line of nothing printed a report of 20,000 lines,
 * limited to one page, on one spot of that page, in 921 ms, and one of 4
 * units to the em 2,000 lines within 35 points, each over the last (0040).
 * The ceiling refuses metrics no font measured comes near; a line too tall
 * for the page is refused at print besides.
 * Measured on 22 October 2026 on the machine above, over the 425 fonts the
 * reader accepts of Roboto 3.014's four faces, Liberation Sans, Serif and
 * Mono 2.1.5's eight, Noto Sans Regular (0043's Sources) and the 447 files
 * of the machine's Windows fonts directory: the shortest line is Ink
 * Free's, 0.864, then Footlight MT Light's, 0.915 and Palace Script MT's,
 * 0.926; the tallest Sans Serif Collection's, 2.651, then Javanese Text's,
 * 2.271 and Myanmar Text Bold's, 1.904; Liberation's are 1.107 to 1.133,
 * Roboto's 1.172 and Noto Sans's 1.362. fontkit read every one's ascender,
 * descender and units as the reader does. Chosen with a margin: the floor
 * half the shortest line, rounded up to half an em, 42 % below it; the
 * ceiling one and a half times the tallest, rounded to a whole em, 51 %
 * above it.
 */
export const MIN_FONT_LINE = 0.5
export const MAX_FONT_LINE = 4
