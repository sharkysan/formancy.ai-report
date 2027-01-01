# @formancy/report-render-pdf

The Formancy Report PDF renderer: it draws a resolved report with
[pdfmake](https://github.com/bpampuch/pdfmake), and refuses what it cannot
draw whole rather than return a truncated or partial PDF. It takes the
renderer-neutral document `@formancy/report-runtime` resolves a report to,
with the approved asset bytes already in it, and never a database
connection, a file name or an address. Why pdfmake, and what its adapter
has to work around, is decision
[0005](../../docs/decisions/0005-pdfmake-renders-reports-behind-one-adapter.md);
what the renderer refuses beyond it, and why, is
[0011](../../docs/decisions/0011-report-render-pdf-draws-the-document-and-refuses-what-it-cannot.md).

## Render

```ts
import { renderPdf, RenderRefusal } from '@formancy/report-render-pdf'

try {
  const pdf: Uint8Array = await renderPdf(document, { maxPages: 200, signal })
  // the whole report, every page of it; with pdfa: '2b', a PDF/A-2b of it
} catch (error) {
  if (!(error instanceof RenderRefusal)) throw error // the engine failing, not the report
  // error.code says what stopped it; error.subject names the asset, table
  // or block, such as 'logo' or 'body[3].blocks[0]', when it is about one
  console.warn(`${error.code}: ${error.message}`)
}
```

`renderPdf` resolves to the PDF's bytes, or rejects with a `RenderRefusal`.
A refusal is decided before the PDF is written: a refused report has no
PDF at all. Anything else it rejects with is a fault, and a `maxPages` that
is not a whole number of pages from 1 to `MAX_RENDER_PAGES` (1000), or a
`pdfa` other than `'2b'`, is the caller's: a `RangeError`.

The same document renders to the same bytes: the creation date is the
document's own (`info.creationDate`), and nothing else in the file varies.
That includes where its images stand in the file. PDFKit decodes a PNG
with an alpha channel, a palette's transparency or interlacing before it
embeds it, and numbers its soft mask and writes it when the decode calls
back, in whatever order the decodes finish; the renderer has those images
written in the order pdfmake opened them, which `src/image-order.test.ts`
holds in both entries
([0035](../../docs/decisions/0035-the-renderer-writes-the-images-pdfkit-decodes-in-the-order-pdfmake-opened-them.md)).
The bytes are one entry's: the browser build deflates with a zlib of its
own, and `src/browser.test.ts` holds an e-invoice from either entry to the
same objects, each stream inflated, not to the same file.

## Node and the browser

| Entry | pdfmake | Fonts |
|---|---|---|
| `@formancy/report-render-pdf` | the Node build | the four Roboto files in pdfmake's package, and for a QR-bill's slip and an EPC QR code's caption the two Liberation Sans files in this package's `fonts`, read from disk; for a PDF/A, an e-invoice's or a PDF/A-2b, PDFKit reads its ICC profile from its own package (below) |
| `@formancy/report-render-pdf/lines` | none | none: a paragraph's lines, said without rendering (below) |
| `@formancy/report-render-pdf/browser` | the browser build, `pdfmake/build/pdfmake.js` | the same Roboto, from pdfmake's `build/vfs_fonts.js`, and the same Liberation Sans from a chunk of the build's own, imported the first time a document has a bill or a captioned EPC QR code |

The two that render share everything but the build of pdfmake and where the
fonts come from: the checks, the measuring passes and the document
definitions are one module both import. The browser entry touches no file
system and imports no `node:` module. Liberation Sans reaches it through a
dynamic import alone, so an app's bundler puts it in a chunk that a host
which never prints a bill or a captioned EPC QR code never loads, which a
test holds. An import that fails is not kept: the document it failed for
rejects with its error, and the next bill or caption imports the chunk
again; once it has loaded, nothing imports it again. The Node entry keeps
its reads of the font files the same way, so a file it could not open just
then fails the render that asked for it and no render after.
Whether a browser fetches a chunk again after a failure, or a chunk a
deploy removed is still there, is not the renderer's to decide: a page
reload is.

A chart is laid out by Apache ECharts, which only `src/chart-draw.ts`
imports, and both entries import that module, through the same `loadOnce`,
the first time a document holds a chart with something to draw. In a
browser it is a chunk of its own, with ECharts and zrender in it, which a
page that draws no chart, or only empty ones, never loads, and
`src/browser.test.ts` counts the loads. ECharts' components are registered
at the first chart, never at import, and the package is
`sideEffects: false`. A chart's words are measured, in either entry, by
the entry's own pdfmake, in the faces it embeds (below).

What the tests show about the browser entry, run in Node: for every fixture
in the corpus it hands pdfmake the definitions the Node entry does, its PDFs
pass the corpus's checks, it places every run and image where the Node entry
does, and it reaches no Node module. What they do not show is the browser
build in a browser. That is the Studio's browser gate's to check:
`apps/studio/scripts/browser-test.mjs`, in CI's `browser` job, prints
every starter through this entry in Chromium and reads its text back, and
no other browser runs it
([0013](../../docs/decisions/0013-the-studio-is-the-same-room-and-its-pictures-are-taken-by-a-script.md)).

pdfmake is one configuration per process, or per page in a browser: fonts
and access policies are global to it. The renderer sets its own again
before every render, so a host that configures pdfmake for something else
cannot change what a report renders with. The cost runs the other way too:
after a report, the renderer's configuration is in place.

## The lines a paragraph prints in

A page that shows a paragraph as it will print cannot leave its lines to the
browser, which breaks some elsewhere and kerns across a space.
`@formancy/report-render-pdf/lines` says them, loading neither pdfmake nor
PDFKit:

```ts
import { measureOnCanvas, paragraphLines } from '@formancy/report-render-pdf/lines'

const context = document.createElement('canvas').getContext('2d')!
const face = { family: 'Roboto', bold: false, italic: false, size: 10, unitsPerEm: 2048 }
const lines = paragraphLines(
  [{ text: 'Valid until ' }, { text: '31 January 2027' }],
  240,
  'left',
  measureOnCanvas(context, [face, { ...face, bold: true }]),
)
```

- **A line** is its `pieces`, words and parts of words, each with its run, its
  place in the run's text, `x` and `width`; and the line's own `x` and
  `width`, from the paragraph's left edge, in points.
- **The rule is pdfmake 0.3.11's**, written again and held to every line it
  laid out over the corpus.
- **The width is PDFKit's.** Load the faces the renderer embeds first: the
  Roboto of pdfmake's package, its bold the Medium, and a host's font as
  `withoutLayoutTables` gives it, but for one of the very bytes of the
  renderer's own. A run set off the line has the smaller size it prints at. A
  family the page has not loaded is measured in another, and nothing says so.
- **Chromium, Firefox and WebKit give the same numbers.** Two kinds of word
  are a few hundredths of their size wider than they print: one that goes from
  one script to another with no space between, and a capital before a soft
  hyphen.
- **What to ask it with** is a render's: `renderPdfWithBoxes` gives, beside each
  component's box, `texts`, where each paragraph stands on each page, the width
  a line of it may take, each line's top, height and baseline, and each run's
  face, size and colour; and `faces`, by PostScript name, the bytes to load
  ([0122](../../docs/decisions/0122-a-render-says-where-each-paragraph-stands-and-how-it-is-set-and-hands-over-the-faces-it-prints-in.md)).
- **Lines, not pages:** no line's height, no table and no page break
  ([0121](../../docs/decisions/0121-the-lines-a-paragraph-prints-in-are-said-without-rendering-by-the-renderers-rule-and-measured-in-a-browser-as-the-pdf-is.md)).

## How narrow a column may be

A word wider than its table column is refused and never broken. Whoever is about
to print a report larger, or in another font, asks before
([0148](../../docs/decisions/0148-a-page-is-written-in-another-family-or-size-by-one-press-its-tables-columns-fitted-to-what-the-renderer-says-their-words-need.md)):

```ts
const needs = await columnNeeds(document) // Map: table id -> Map: column id -> points
needs.get('positions')?.get('article') // 76.6, on the quotation the corpus holds: a tenth of a point under that it is refused
```

It is measured as a render measures it, in the faces and sizes of the document,
with the cell's padding, and nothing is laid out. Both entries have it.

## What it draws

Every block of the resolved document:

- **Paragraphs**, in their size, weight, slant, colour and alignment, and
  a run in bold inside a paragraph that is not, or set below or above the
  line (below).
- **Tables**, their header row repeated on every page they span -- a
  table the runtime resolves with no header row, every title it shows
  printing nothing, prints none and no band where one would stand, on any
  page
  ([0078](../../docs/decisions/0078-a-table-whose-every-column-title-prints-nothing-has-no-header-row.md))
  -- each row in its kind's style or its own, each cell in its own when it
  has one, each column aligned as it says unless a cell says otherwise. A group header
  `across` the table is one cell over every column. A group header is never
  the last row on a page, and a row that fits on a page is never split. A
  group header row that keeps more of its group's first rows
  (`keepWithRows`) stands on the page of as many of them as fit there under
  the repeated column header, and of its first row where no more do: a
  group no longer than its count stands whole, with its footers, where it
  fits, held by the last of them that prints though a footer row after it
  prints nothing; a block short of its group ends on the last of those
  rows that prints, since a rule finds a row on its page by its text; a
  header that prints nothing keeps no more than its first row; and a
  count on a row that is
  no group header, outside 2 to `MAX_KEEP_WITH_ROWS`, or past the detail
  rows under the header is refused as `unsupported`, naming the table
  ([0059](../../docs/decisions/0059-a-group-header-is-kept-on-its-page-with-as-many-of-its-groups-first-rows-as-the-report-states-or-as-fit.md)).
  A group's footers and the totals under the last row stand on the page of
  the row before them, and with its group header when that row is its
  group's first: a subtotal or a total never stands alone at the top of a
  page. Every column is as wide as it says, a fill column its share of
  what the fixed ones leave, never wider for a long word in it.
- **Images**, in a box the layout reserves whole: `contain` draws all of
  the image at its proportions, as large as the box allows, centred in it;
  `cover` fills the box, centred, and is clipped to it. A JPEG is fitted by
  the size it is shown at, after its Exif orientation. An SVG is drawn as
  vectors (below), fitted by its viewBox.
- **QR codes** (ISO/IEC 18004), their symbol the runtime's, which
  encodes it with [uqr](https://github.com/unjs/uqr)
  in the smallest version that holds their text at the level asked for,
  never a higher level, and drawn in vectors as a square exactly their size:
  white, with the quiet zone of four modules inside it, and the dark
  modules one black path over it, filled once, so that no viewer draws a
  light line where two rows meet inside a pixel. The square is an SVG,
  which pdfmake places as it places an image: a path in a pdfmake 0.3.11
  canvas is never moved to where the canvas stands. Its text is never
  printed, so it is not held to the font: umlauts, the euro sign and emoji
  are encoded as UTF-8, and text of digits or capitals alone in the denser
  modes for them. Each code is encoded once, when the document is checked,
  and that symbol is the one every pass and every page draws. A heading
  kept with the next block is kept with a code as with an image. What a
  large code adds to a render's time and to the PDF, and what the one fill
  costs against a rectangle for each run, is measured in
  [0020](../../docs/decisions/0020-a-qr-code-is-drawn-from-its-own-matrix-and-refused-where-it-may-not-scan.md).
- **EPC QR codes** (EPC069-12 version 3.1), the code a SEPA credit
  transfer is initiated from: the runtime's payload encoded as a QR code's
  text is, at level M and in version 13 at most, and drawn as a QR code
  is, or in Austria's frame with "Zahlen mit Code" beside it (below).
- **Rules**, at their thickness and colour, across the width they stand in,
  with 3 pt above and below.
- **Rectangles**, filled, outlined or both, their outline drawn inside the
  box at half a point.
- **Columns**, side by side at their widths, with the block's `gap` free
  between each two, none where it has none, and what the widths leave after
  the last; fixed widths and gaps wider than where the block stands are
  refused as `content-too-large`. A column longer than the page continues
  on the next.
- **Sections**: with a border, a fill or padding, a frame drawn around the
  part of the section on each page, its blocks laid out inside it as in the
  body, tables and page breaks included, but for what pdfmake puts first on
  a page the frame continues on (below); without one, its blocks and
  nothing more.
- **Keep-together blocks**, moved whole to the next page when they do not
  fit, and paragraphs **kept with the next** block. A table is kept with by
  its first row under the column header, and by its header only where no
  row prints, or inside a keep-together block, which moves whole: pdfmake
  repeats the header on every page the table continues on and writes that
  page into it, so a heading over a table that runs past its page stays on
  its page with the table's first rows. Where a table whose rows print
  nothing runs past its page, its heading still moves with it
  ([0011](../../docs/decisions/0011-report-render-pdf-draws-the-document-and-refuses-what-it-cannot.md)).
- **Signing places**, each its box's room, a rule along its foot and its
  caption under it, never split over pages, and where each landed said
  by `renderPdfWithPlaces` (below).
- **The page header and footer**, on every page, with the page number and
  the page count. The body is laid out between them, after both are
  measured.
- **Page 1's own header**, where the document has one ([0060](../../docs/decisions/0060-a-reports-first-page-may-print-a-header-of-its-own-or-none-in-place-of-the-page-header.md)), on
  page 1 in the page header's place; the page header then prints from page
  2 on. It is drawn in page 1's background, at the margin the page header
  stands at, measured in a pass of its own, and page 1's body starts below
  it and the gap, or at the top margin where it is empty, which is page 1
  with no header. It holds no page field: page 1's number and count print in
  the page footer, which page 1 prints as every page does.
- **An address in an envelope's window**, where a row of the body says it stands in one
  ([0141](../../docs/decisions/0141-an-address-stands-in-an-envelopes-window-whatever-is-over-it-chosen-by-its-side-and-by-no-millimetre.md)):
  on page 1 the row begins 47 mm down the paper whatever stands over it, and what follows it
  begins under 95 mm, the white the document has on either side of it taken for the window's.
  What stands over it and ends lower than it begins, and an address taller than the window always
  shows, are refused as `content-too-large`, naming the row; a label of the runtime's own, a
  preview's or a copy's, refuses nothing. It costs a layout pass, which measures what stands over it.
- **A QR-bill's payment part**, the receipt and the payment part with its
  Swiss QR Code, across the foot of the last page in place of its page
  footer (below).
- **Charts**, a bar, a line or a pie chart in its box, laid out by Apache
  ECharts, its marks drawn as vectors and its words as text in the
  report's faces (below).

## What it refuses

| Code | When |
|---|---|
| `too-many-pages` | The report needs more pages than `maxPages`, a QR-bill's page included. pdfmake's own limit would return the first pages as though they were all of it. A body whose least height already needs more, the room a bill's slip keeps included, is refused before pdfmake measures it. |
| `content-too-large` | Something no page can hold: a keep-together block, an image, a QR code, a rectangle, a rule, a frame's border and padding, or a line of text taller than the body where it stands; a line of a table's row that a page does not hold under the table's repeated header with a point to spare, which pdfmake would drop, naming the table, the row and its kind and both heights (0011); anything wider than where it stands; a word in a table cell wider than its column, or a word in a paragraph longer than 16 lines of it; images holding more than 268,443,648 bytes of image data together; SVG images past what a render may draw or a page may cost a reader (below); page regions that leave no body, and page 1's own header that leaves page 1 none or is taller than the printable area, naming `firstPageHeader` (0060); where page 1 has a header of its own, a block of fixed height or a line taller than the shorter of page 1's body and the later pages', and a keep-together block or a table's line under its repeated header that the later pages' body cannot hold, though page 1's taller body could; a QR code's text that no version holds at its level, or a square too small for that version's modules to be 0.4 mm, the message naming the size it needs; an EPC QR code past the EPC's 331 bytes or the PSA's modules (below); a QR-bill the slip cannot hold (below); a chart whose words would meet, leave its box or stand in its plot, whose category labels do not fit across their slots, whose plot is too short for two tick labels, whose bars would be narrower than 3.5 pt, or whose pie would be narrower than 24.75 pt, and a bar or a line chart of more than `MAX_CHART_CATEGORIES` categories; a render whose charts together weigh more than `MAX_CHART_DRAWING`, at the chart that crossed it (below); a word that holds a run set below or above the line and is wider than its line (below). |
| `invalid-asset` | An image's bytes are not the PNG, JPEG or SVG they are declared as, are cut off, or are past the limits: 20 MB, 4096 pixels a side, and for an SVG a mebibyte; a JPEG that PDFKit would read otherwise than its frame header says -- a JPG or DAC segment before the frame header, which PDFKit takes for it, as an arithmetic-coded JPEG may write its DAC segment, a second frame header, or a frame of other than 1, 3 or 4 components, which PDFKit gives no colour space (0031); an SVG is not exactly the drawing report-spec's `cleanSvg` writes (below). A PNG's or a JPEG's structure is read by report-spec's `imageHeader`, which a builder refuses an image a person adds by too, in the same words (0033); whether a PNG's image data inflates to the scanlines its header promises is read here alone, since it needs the platform's decompressor. A host's font `readFont` refuses, one PDFKit would draw as another face, or one asset id handed in two byte strings, naming the asset (0043). |
| `cancelled` | The signal was aborted. |
| `unsupported` | What the renderer cannot draw as written: text set outside the format's 4 to 96 pt, which the page bound counts each line by, a character the font has no glyph for, a page field's digit included, a character of any script but Latin, Greek and Cyrillic, or a bidirectional control, a `serif` or `mono` token the report does not map or a face a mapped family lacks, text that is not a string, a colour that is not `#rrggbb` in lower case, a QR code's level other than L, M, Q and H, an EPC QR code's caption it does not know, half of a surrogate pair without the other in a code's text, which has no UTF-8, a page field outside the page header and footer, page 1's own header among them, which is drawn before the pages are counted, a page break inside a page region, a keep-together block or a column, a table inside a column, a table row of the wrong number of cells, a block kind, page size or page field it does not know, blocks nested past 16 deep; a run set below or above the line in a word with no text on the line, or set in a way it does not know (below); a QR-bill it cannot draw as SIX prints one (below); an e-invoice it does not know, or what a PDF/A cannot hold, an e-invoice's PDF/A-3b or a PDF/A-2b, a CMYK JPEG or an SVG whose numbers or nesting it cannot hold among them; as a PDF/A-2b, a Factur-X, an XRechnung's copy and a labelled preview (below); a count of kept rows (`keepWithRows`) on a table row that is no group header, outside 2 to `MAX_KEEP_WITH_ROWS`, or past the detail rows under its header, naming the table (0059); and a chart it cannot draw as written: in a page region, page 1's own header among them, past `MAX_TICK_INTERVALS` or `MAX_CHART_SERIES`, with a control character in any of its words, or whose drawing ECharts writes otherwise than it was read to write, or that ECharts lays out through another copy of zrender than the renderer's (below). |

## SVG images

An image asset may be an SVG
([0030](../../docs/decisions/0030-an-image-asset-may-be-an-svg-of-drawing-elements-alone-cleaned-once-and-refused-at-print-in-any-other-form.md)),
which a host approves by cleaning it with report-spec's `cleanSvg`, which
the runtime hands on, and keeping the bytes it returns. The renderer
draws an SVG only when report-spec's `checkSvg` finds its bytes already
exactly what `cleanSvg` writes, and refuses any other as `invalid-asset`,
naming the asset and what cleaning would change, before pdfmake runs:
nothing is cleaned, dropped or rewritten at print, so what prints is in
the form that was approved.

- **Drawn as vectors** by the SVG converter pdfmake 0.3.11 vendors,
  svg-to-pdfkit, in the image's box, never as an embedded image: `contain`
  is the converter's `xMidYMid meet`, the whole drawing as large as the box
  allows, centred; `cover` its `xMidYMid slice`, the box filled and the rest
  clipped by the drawing's viewport, which is the box. Nothing is drawn
  outside the box, and a transform on the drawing's root, which the
  cleaner moves inside it, cannot move it out.
- **Guarded twice behind the check.** The text handed to the converter is
  held to the renderer's own list of the elements a cleaned drawing holds
  (`svg-content.ts`), so that a link, text, an image, `use`, a style sheet,
  a comment or a DOCTYPE never reaches it even were the cleaner wrong; and
  the converter's image and warning callbacks refuse the asset, where the
  converter would open an `<image>`'s file past pdfmake's local access
  policy, or draw on past what it could not read and say so only to the
  console. Neither stops a link, which the converter writes for an `<a>`
  whatever its callbacks say; the check and the list do. The list may
  refuse more than report-spec's tables, never less: a test holds it to
  their `SVG_ELEMENTS`.
- **Drawn again on every page in the page header or footer.** pdfmake
  lays the page header and footer out for each page, and the converter
  draws the drawing each time: a PNG is embedded once, an SVG grows the PDF
  and the render by its drawing on every page. One in page 1's own header
  is drawn on page 1 alone (0060).
- **Bounded per render.** What drawing the SVGs costs the renderer is held
  to `MAX_SVG_DRAWING` units of what the converter draws -- lines, curves,
  elements, gradient stops and page-sized transparency groups, each
  weighted by what it was measured to cost beside a line, and every 32
  bytes of the drawing, which pdfmake and the converter read again each
  time it is drawn, whatever it draws -- counting an
  image in the page header or footer on every one of `maxPages`, the pages
  the report may have, which is known before the render, and one in page
  1's own header once: a detailed header logo can
  be refused at a high page limit though the report prints two pages. At
  the budget the renderer spends about what `MAX_IMAGE_DATA`'s largest
  images cost it to decode (`assets.ts` says how both were measured, on
  what and when). What they cost a reader is held
  to what one drawing may cost, which was measured as a page's:
  `MAX_SVG_SEGMENTS` and `MAX_SVG_GROUPS` over every SVG image of the body,
  as though all fell on one page, and those of the page regions, page 1's
  own header's among them. A translucent logo printed twice in the body can
  be refused for it.
- **Held to PDF/A's limits in a PDF/A** (below), an e-invoice's PDF/A-3b or a
  PDF/A-2b: an SVG whose numbers could pass the integers a PDF/A holds, or
  whose drawing nests deeper than its graphics state may, is refused there
  and drawn in a report drawn as no PDF/A.

## Charts

A chart block, which the runtime resolves with every word it prints and
each value's exact digits, is laid out by Apache ECharts 6.1.0 and drawn
by pdfmake [0058](../../docs/decisions/0058-the-renderer-lays-a-chart-out-with-apache-echarts-and-prints-its-marks-and-its-words-where-echarts-placed-them.md). ECharts places every mark and every word; pdfmake's SVG
converter draws the marks, and each word prints as pdfmake's text where
ECharts placed it, so a chart's words are text in the PDF, in the report's
faces.

- **Its words** take the chart's style's font, size -- 8 pt where it names
  none -- weight, slant and colour, the title bold; its alignment is not
  read. Each is measured, for ECharts, in the width pdfmake prints it in,
  in the face the render embeds, through zrender's platform replaced for
  one layout and put back after it, and held to that width once pdfmake
  has measured it.
- **Its numbers** are the runtime's. ECharts is handed the ticks as the
  axis, each value as its place among them, worked out exactly from its
  decimals, a pie's slices as their exact shares, and every word by its
  index; it rounds, formats and ticks nothing. A slice of no share draws
  nothing and keeps its legend entry, and a pie's arcs are drawn on its
  own circle, within 0.0965 pt.
- **Its layout** is ECharts' own, three times: where the title and the
  legend stand, then the plot between them, then the plot snapped so that
  every gridline stands on its tick; once more where names are broken; a
  pie twice. The renderer reads back
  where every word went, and refuses the chart as `content-too-large`
  where two words would meet, a word would leave the box or stand in the
  plot but a value's label, a category's name would not fit across its
  slot over three lines, broken at its spaces
  ([0140](../../docs/decisions/0140-a-name-with-no-room-under-its-bar-is-broken-at-its-spaces-over-at-most-three-lines.md)), a plot would be too short for two tick labels a line and a
  quarter apart, a bar would be narrower than `MIN_BAR_WIDTH`, 3.5 pt, or
  a pie than `MIN_PIE_DIAMETER`, 24.75 pt, the least at which the
  Studio's Preview draws bars apart, and a slice of one percent as its own
  colour, at 100 % on a screen of device pixel ratio 2, measured. No word is ever turned or cut, and nothing is
  dropped.
- **On the page** it is one unbreakable stack, moved whole to the next
  page where it does not fit. A chart with nothing to draw prints its
  title and its empty text, without ECharts.

A render's charts are weighed together before any is laid out, and a
render past `MAX_CHART_DRAWING`, 5,000 units, is refused as
`content-too-large` at the chart that crossed it. A chart weighs its
kind's weight, a unit for each series at each category or each slice of a
pie, and each word it places by what the word is; one with nothing to
draw weighs nothing. The weights were measured on the render and on
PDF.js at a load of 12 to 20, a line's again at 3.0 to 3.2, and the
bound confirmed at quiet loads of 3.3 to 5.6 and 3.0 to 3.9, on one
machine, as the constant's comment says: two line charts of 8 series
and 200 categories fit in a render, and three do not.
The bound holds one layout pass, and a heading kept with a chart makes
pdfmake lay the document out again for each page it moves the heading
to, which it does not count.

What ECharts writes is held, before anything of it is used, to what
6.1.0 was seen to write, and refused otherwise as `unsupported`: the
SVG's elements, attributes, entities, numbers and colours, and every word
one the block holds. The converter is handed it with no word, no style
sheet and no clip: ECharts clips every line series to its plot whatever
the series says, which the converter would draw as a soft mask a reader
composites for each series, and every value stands inside the ticks and
a line is stroked with bevelled joins and butt ends, which the reader
refuses otherwise inside a clip, so the clip cuts nothing and is taken
out. ECharts and zrender are
dependencies at exactly 6.1.0, which the repository's licence guard
admits for this package alone. zrender's platform is one for the process
or the page, and a host's own ECharts measures through it too; the
renderer replaces it for one synchronous layout and puts it back.
ECharts' registries are one for the process or the page too: a
preprocessor, a processor, a visual, a layout or an update a host
registers on the ECharts it shares with the renderer runs on the
renderer's charts, and changes their marks with nothing refused. zrender keeps the widths it measured,
up to 500 words for each of 100 fonts, after the render, and nothing it
exports clears them, so a chart's words stay in the process.

## QR codes

A code is refused, naming it by its id, rather than drawn as one that may
not scan. What decides its symbol, and every refusal below but the last
part of the third, is `@formancy/report-runtime`'s `qrSymbol`, the one
rule the Word writer asks too
([0074](../../docs/decisions/0074-a-qr-code-and-an-epc-qr-code-are-written-into-a-word-file-and-what-refuses-a-code-stands-below-both-engines.md)):
the renderer asks it once, when it checks the document, and draws the
symbol it is handed.

| Code | When |
|---|---|
| `content-too-large` | Its text is longer than any QR code holds at its level: in byte mode, 2953 bytes at L down to 1273 at H (ISO/IEC 18004, table 7). Past 7089 characters, the digits version 40 holds at L and the most any code holds, it is refused unencoded; a character is a code point, an emoji one. |
| `content-too-large` | Its modules would be smaller than **0.4 mm**. ISO/IEC 18004 leaves the module size to the application; SIX's Swiss Implementation Guidelines for the QR-bill, version 2.3, section 6.3, require 0.4 mm when printing, taken here as what a printer prints and a phone reads reliably. The same guidelines print a QR-bill's largest code, version 25, at 46 mm without its quiet zone, modules of 0.393 mm: a `qrCode` that size is refused, and a QR-bill's own code is drawn at SIX's size, not held to this floor (below). The message names the smallest square that text needs. |
| `content-too-large` | It is wider than where it stands, or taller than the body, as an image is. |
| `unsupported` | Its size is not a positive finite number, its level is not one of L, M, Q and H, or its text is not a string or holds half a surrogate pair. |

Empty text is drawn as what it is: a version 1 symbol of no data. ZXing,
which the tests read codes with, reports no code in it at all. Of the
runtime's documents, only a preview holds one: it refuses a final render
whose code has a value that is null, or prints nothing.

## EPC QR codes

An `epcQrCode` block's payload, which the runtime has written and held to
the EPC's rules, is encoded by uqr as UTF-8 at level M, its level never
raised (`boostEcc: false`), in a symbol of version 13 at most (EPC069-12
2.1), once, when the document is checked, by the runtime's `epcSymbol`,
which refuses what follows as well (0074). The renderer formats and checks nothing of what the payload says;
it decides how the code is drawn. Why it is drawn so, and what that costs,
is [0025](../../docs/decisions/0025-a-report-prints-an-epc-qr-code-held-to-the-epc-rules-beside-the-qr-bill.md).

- **Without a caption** it is drawn exactly as a `qrCode` of its payload at
  level M is: the same square, quiet zone and modules, held to the same
  0.4 mm floor. The EPC gives no size, and no frame.
- **With `caption: 'zahlenMitCode'`** it is drawn as Austria's PSA prints
  one ("QR-Code und BCD Definition", version 3.0, section 5), inside its
  square: modules from 15 to 20 mil (0.381 to 0.508 mm); a frame half a
  module wide, its corners rounded by two modules, its inner edge four
  modules from the symbol on the left, above and below, and its outer edge
  on the square's left and right; and "Zahlen mit Code" at 7 pt in
  Liberation Sans, reading from bottom to top up the right side, beyond
  four modules and in a band of 7 pt, its baseline on the frame's right
  line, which runs along the band's outer edge and is broken a module
  beyond each end of the caption. The caption is centred on the
  symbol and no longer than it, and is text a reader finds. Down, the
  frame is the symbol and nine modules, and stands in the middle of the
  square's height.
- **The version.** Without a caption, the smallest that holds the payload.
  With one, the least whose modules are at most 20 mil and whose symbol is
  as tall as the caption, or the payload's own when that is larger: in a
  30 mm square, the EPC's first example, version 6, would have modules of
  0.556 mm, and is drawn in version 8 at 0.479 mm. A larger version of the
  same payload at the same level scans to the same bytes.
- **What the frame and the caption take.** In a 30 mm square (85.04 pt),
  measured on the PDF on 17 October 2026: across, 8.5 modules and the
  caption's 7 pt band, 18.54 pt, so that the symbol is 78.2 % of the side;
  down, nine modules, and 3.16 pt of the square white above the frame and
  below it.
- **At the corners** the PSA's own figure reaches into the quiet zone: a
  frame four modules from the symbol with corners rounded by two comes
  within 3.49 modules of both of the symbol's edges at each corner, 4.93
  from the corner straight, and so half a module into the square of four
  modules ISO/IEC 18004 keeps quiet. Along the sides the four are white.
- **The square that prints every payload**, up to version 13's 331 bytes,
  with the caption and without, is 32 mm (90.71 pt) or more: version 13's
  modules are 0.416 mm in it without the caption and 0.381 mm with it. A
  30 mm square refuses a payload past 287 bytes without the caption and
  past 251 with it. The builders' new code is 32 mm for this.

The EPC's and the PSA's rules the renderer refuses by are report-spec's,
handed on by the runtime (`EPC_MAX_BYTES`, `EPC_MAX_VERSION`, `epcModule`,
`EPC_FRAME`, `EPC_CAPTION`, `epcLeastVersion`, `epcCaptionBreak`); the 0.4
mm floor and a square wider than where it stands are the renderer's own,
as for every QR code. The caption's length, 51.36 pt, is its advance in
Liberation Sans, which a test holds to the PDF. A refusal names the code by its id and never quotes the payload:

| Code | When |
|---|---|
| `content-too-large` | A payload of more than 331 bytes: refused unencoded when it is longer than that in characters, and once the encoder finds no version up to 13 holds it otherwise. |
| `content-too-large` | Without a caption, modules smaller than 0.4 mm, the message naming the square the payload needs. |
| `content-too-large` | With the caption, a square in which no version prints, below 68.06 pt or above 118.6 pt, refused before encoding; or a payload whose version has modules under 15 mil in its square. |
| `content-too-large` | It is wider than where it stands, or taller than the body, as a QR code is. |
| `unsupported` | Its size is not a positive finite number, its caption is not one the renderer knows, or its payload is not a string or holds half a surrogate pair. |

pdfmake's SVG converter draws the caption, and where it cannot open a face
it warns and draws the text in the face it drew in last: the renderer
fails the render instead, as an engine's failure and not a refusal.

## QR-bills

A document's `paymentPart`, a Swiss QR-bill the runtime has resolved and
held to SIX's rules, is drawn as SIX's slip: the receipt and the payment
part, 210 by 105 mm across the foot of the report's last page. The numbers
are SIX's: its Swiss Implementation Guidelines for the QR-bill, version 2.4
("IG"), and its Style Guide, version 1.1 ("SG"). Why it is drawn so, and
what that costs, is [0022](../../docs/decisions/0022-a-report-carries-one-swiss-qr-bill-at-the-foot-of-its-last-page.md).

- **Where.** The slip spans the paper's width and ends at its foot (IG 3.1),
  whatever the page margins. It is the last page's footer, drawn there in
  place of the page footer; the page header is drawn as on every page, or
  page 1's own header where the slip is on page 1 of a report that has one.
  The body keeps the slip's room at its end: when the last page has less room
  left, the slip takes a page of its own, which the footers before it count.
- **The code.** The payload as UTF-8 at level M, in the smallest version
  that holds it and none past 25 (IG 6), 46 mm square without a quiet zone
  of its own, since the slip leaves 5 mm unprinted around it; and the Swiss
  cross over its centre, SIX's logo of 7 mm (IG 6.4.2): a white square of
  7 mm, a black one of 6 mm and a white cross, as schoero's generator draws
  it; manuelbl's draws the same black square and cross on modules it clears
  instead of a white square. It is not held to a `qrCode`'s 0.4 mm floor:
  at version 25 a module is 0.393 mm, at the size SIX prescribes.
- **The text.** In Liberation Sans, one of the four fonts SIX allows (IG
  3.4): the titles 11 pt bold; the receipt's headings 6 pt bold and its
  values 8 pt, a line every 9 pt; the payment part's 8 and 10 pt, every 11
  pt; a blank line between blocks; the amount 11 pt below its heading on
  the receipt and 13 pt in the payment part (SG 15). Each section stands
  where SG 6 puts it. The additional information is printed in the payment
  part alone (IG 3.6.2), and nothing the bill does not hold has a heading.
- **The blank fields.** A bill without an amount, or without a debtor, has
  fields for the payer's hand, marked by their corners, 3 mm arms of 0.75 pt:
  30 by 10 and 40 by 15 mm for the amount, 52 by 20 and 65 by 25 mm for the
  debtor (IG 3.5.3, 3.5.4; SG 7).
- **The lines it is cut along.** One across the paper at the slip's top and
  one between the receipt and the payment part, half a point, each with the
  mark IG 3.7 asks of a line: above the one across, the instruction to
  separate, in the slip's language, 8 pt, centred; on the one down, a
  scissors symbol, filled in black, 2.5 by 3 mm, from 5 mm below the
  slip's top, where the line is broken for it. It keeps inside the 5 mm
  left unprinted beside the line, and is drawn as paths, since Liberation
  Sans has no glyph for U+2702. Its size and place are manuelbl's
  generator's; the drawing is this package's own.

A bill is refused, naming `paymentPart` and the field, and never quoting a
value, which may be a name, an address or an account:

| Code | When |
|---|---|
| `unsupported` | A payment part of a kind the renderer does not know; a page that is not A4 in portrait; text that is not text, half of a surrogate pair in the payload, or a character Liberation Sans has no glyph for; an amount not written as the slip prints one, or outside report-spec's range, 0.01 to 999 999 999.99; a currency other than CHF and EUR; an address of more than three lines, additional information of more than two, or a value longer than 140 characters, the longest SIX allows. |
| `content-too-large` | A payload of more than 997 characters, refused unencoded, or whose UTF-8 is more than version 25 holds at level M, 997 bytes (IG 6.2); a page whose top margin, with the page header and the instruction to separate, reaches into the slip, by report-spec's `qrBillPageBreak`, the taller of the page header and page 1's own header where a report has one, since which page is the last is known only once the pages are laid out (0060), and a top margin alone in the editor's words; information taller than its section, 56 mm on the receipt and 85 mm in the payment part (SG 6). |

What the slip does not do:

- **Shrink its text to fit.** SIX allows the payment part's values from 6 to
  10 pt. The slip prints them at the recommended sizes and refuses
  information taller than its section.
- **Print alternative procedures, an ultimate creditor, or a bill "not for
  payment".** The format holds none of them.
- **Decide SIX's rules again.** The runtime holds a bill to them once.
  Where the renderer refuses by one of them -- the page, the currencies,
  the amount's range and the longest value -- it is report-spec's own,
  handed on by the runtime (`QR_BILL_TOP`, `qrBillPageBreak`,
  `QR_BILL_CURRENCIES`, `checkQrBillAmount`,
  `MAX_QR_BILL_ADDITIONAL_INFORMATION`), and the slip is report-spec's
  `QR_BILL_SIZE` at `QR_BILL_TOP`; and the page the page header and the
  page footer are left off is report-spec's `REGION_LEFT_OFF`, which
  report-core reads a component's pages by (0095). The renderer decides only what drawing
  decides: the lines an address and the additional information print,
  each section's height, an amount's printed form, and the code's 997.

## PDF/A-2b

`renderPdf(document, { maxPages, pdfa: '2b' })` draws a final render of a
report that is no e-invoice as a PDF/A-2b, in either entry
([0057](../../docs/decisions/0057-a-report-that-is-no-e-invoice-is-drawn-as-a-pdf-a-2b-where-the-host-asks-for-one.md)):
part 2, which Switzerland's electronic patient record stores a PDF as, at
the level pdfmake and PDFKit reach. `'2b'` is the one value, and any other
is a `RangeError` before anything is read. Without `pdfa` nothing changes.

- **What it is.** The final pass's definition gets `version` 1.7 and
  `subset` `PDF/A-2b`, so PDFKit writes the pdfaid identification, part 2
  and level B, an sRGB output intent with its ICC profile, and the XMP, as
  it does for an e-invoice's PDF/A-3b. No hook runs, and nothing is
  embedded. The measuring passes have neither version nor subset, and lay
  the pages out as the final pass does, so a PDF/A-2b's pages are the
  plain render's. Level b alone: no structure tree, so no tagged,
  accessible PDF.
- **Decided once.** `checkPdfA` (`pdfa-check.ts`) decides what a document
  is drawn as -- a Factur-X's PDF/A-3b, the PDF/A-2b a host asked for, or a
  plain PDF -- and the definition, the final pass's hook and the image
  checks read its answer.

It refuses, as `unsupported` and before pdfmake sees the document, each
message saying what to do:

- a Factur-X e-invoice and an XRechnung's copy, naming `eInvoice`: a
  Factur-X is drawn as the PDF/A-3b that embeds its XML, which a PDF/A-2b
  may not embed, and an XRechnung's PDF is the copy of the XML a host
  sends, never an archival PDF. Each is rendered without `pdfa`. An
  e-invoice the renderer does not know is refused for what it is, with
  `pdfa` or without;
- a preview the runtime labels so, naming `pageHeader`: a page header
  whose first block is a paragraph of one run, the runtime's
  `PREVIEW_LABEL` or `E_INVOICE_PREVIEW_LABEL`, in any style. The renderer
  has no mode, so it reads the runtime's label, as it reads an XRechnung's
  copy's, and a PDF/A-2b of a preview would be kept as the report. A
  preview that lacks nothing and is of no e-invoice carries no label, is
  the same document as its final render, as the tests show for the
  quotation, and is drawn as one. A label
  among other runs or below another block is not read;
- what an e-invoice's PDF/A-3b refuses (below), each message naming the
  PDF/A-2b: a title holding `&`, `<`, `>` or a character XML 1.0 cannot
  write, naming `info.title`, which report-spec refuses in an e-invoice
  report alone, so a report that is none may hold one; a CMYK JPEG, naming
  the image; and an SVG whose numbers could pass the integers a PDF/A
  holds, or whose drawing nests deeper than 28 graphics states, naming it.

None of these is said before the render: whether a render is a PDF/A-2b is
the host's choice at that render, which the builders and the validator do
not know. What holds by construction: pdfmake embeds a subset of every face
it draws, and a character a face lacks is refused; the renderer hands
pdfmake no password, and neither writes JavaScript, an action, a form or
an annotation; the transparency an RGBA PNG's soft mask or an SVG's group
makes stands beside the one output intent, which veraPDF's PDF/A-2b
profile accepted in the gate's variants. What it does not
hold: the limits of ISO 32000-1 that PDF/A-2 makes rules of, a string's or
a name's length among them.

**What the tests show, and what they do not.** `src/pdfa-check.test.ts`
holds the decision and every refusal above, each document drawn without
`pdfa`, and `src/assets.test.ts` and `src/svg-pdfa.test.ts` the images,
every number of a drawn SVG read back with report-corpus's
`readPdfNumbers`. `src/pdfa-2b.test.ts` draws every starter that is no
e-invoice both ways and reads the PDF/A-2b back with readers that are not
PDFKit: PDF 1.7, its XMP part 2 and B, one sRGB output intent byte for
byte PDFKit's profile, nothing embedded, no action, form or annotation,
and the plain render's pages, faces and fonts; and the same bytes twice.
`src/browser.test.ts` holds the browser entry's to the Node entry's.
Whether a validator takes the PDF is the e-invoice gate's: veraPDF judges
every starter so drawn, four variant pages on the quotation's, a page of
charts among them, and the corpus's two fonts fixtures, with its PDF/A-2b
profile, and nothing here.
A customer's template is judged by nothing.

## E-invoices

A document that carries an e-invoice, `document.eInvoice`, as
[0027](../../docs/decisions/0027-a-report-carries-one-en-16931-invoice-written-from-the-values-its-page-prints.md) decides, is drawn as what an e-invoice is in
Germany: a PDF/A-3b that embeds the XML the runtime wrote, the hybrid
invoice whose XML is the invoice
([0031](../../docs/decisions/0031-an-e-invoice-is-drawn-as-a-pdf-a-3b-that-embeds-its-xml.md)), in either entry.

- **PDF/A-3b, for a Factur-X alone.** Its definition gets `version`
  1.7 and `subset` `PDF/A-3b`, so PDFKit writes the pdfaid identification,
  an sRGB output intent with its ICC profile, and the XMP. Level b is the
  one in reach: level a needs a structure tree pdfmake does not build, and
  PDFKit has no level u. A report that is no e-invoice is drawn as it was,
  or as a PDF/A-2b where its host asks (above).
- **The file, changed in nothing.** On the final pass alone, through
  PDFKit's own document before it ends, `pdfa.ts` embeds the XML's UTF-8
  bytes as `factur-x.xml`, `text/xml`, related as `Alternative` -- the
  name, relationship and conformance level report-spec gives them
  (`FACTUR_X`, `FACTUR_X_PROFILES`, handed on by the runtime) [S] -- dated
  with the document's creation date, so the same document draws to the
  same bytes. The measuring passes have no file, and lay the pages out as
  the PDF prints them.
- **The XMP says what the file is.** The fx properties -- the file's
  name, the document type, the version and the conformance level -- and an
  extension schema that declares them are appended to PDFKit's XMP, the
  four descriptions in the renderer's own words.
- **A preview is a plain PDF.** The runtime writes the XML only in a final
  render; a preview carries none, embeds nothing, and is labelled on every
  page.
- **An XRechnung's copy is a plain PDF too**
  ([0038](../../docs/decisions/0038-a-reports-e-invoice-may-be-an-xrechnung-3-0-whose-xml-a-host-takes-and-whose-pdf-is-its-labelled-copy.md)).
  An XRechnung's XML is the invoice, which a host takes from the resolved
  document and sends; its file, of the kind `xrechnung`, names its syntax,
  guideline and version and nothing to embed it as. Its document is drawn
  as every report is -- no PDF/A, no file, no XMP, a title of any text and
  a CMYK logo drawn -- and its page header opens with the runtime's
  `XRECHNUNG_COPY_PARAGRAPH`, `XRECHNUNG_COPY_LABEL` in small red bold,
  and so does page 1's own header where it has one, so every page says it
  is the copy. Never a ZUGFeRD hybrid of the
  XRECHNUNG profile.

It refuses, as `unsupported` and before pdfmake sees the document:

- an e-invoice of a kind it does not know, a Factur-X file without its
  kind among them; one whose XML is not text; a Factur-X file whose file
  name, conformance level or relationship is not report-spec's; and an
  XRechnung's whose syntax, version or guideline is not report-spec's;
- an XRechnung whose page header does not open with the copy's label as
  the runtime writes it, `XRECHNUNG_COPY_PARAGRAPH`, its style and all,
  naming `pageHeader`, or whose first page header, where it has one, does
  not, its none among them, naming `firstPageHeader` (0060): a final picture of an invoice that says nothing of
  what it is, or says it in white or at one point, where PDF.js would
  still find the text. That the label names no font, and prints in the
  renderer's, and that the paper is white, the renderer drawing none, are
  what the check does not read;
- XML holding a lone surrogate, which an encoder would write as another
  character;
- a title holding `&`, `<`, `>` or a character XML 1.0 cannot write,
  naming `info.title`: PDFKit writes the title into the XMP unescaped.
  report-spec refuses such a title in an e-invoice report, so only a
  document made otherwise reaches this;
- a CMYK JPEG in a Factur-X invoice, naming the image: PDFKit draws it in
  DeviceCMYK, which no PDF/A with an sRGB output intent may hold. An
  XRechnung's copy, no PDF/A, draws it. A preview draws it, so a
  template finds out at its final render. The component count is read
  from the frame header PDFKit reads, since a DAC segment shaped as a frame
  of four components once had an RGB JPEG drawn in DeviceCMYK past this
  refusal (measured on 18 October 2026, veraPDF failing it on 6.2.4.3-3),
  and a JPEG PDFKit would read otherwise is refused as `invalid-asset` in
  every report (above);
- an SVG image whose numbers could pass the 2,147,483,647 a PDF/A-3 holds
  an integer to, or whose drawing svg-to-pdfkit nests more than 28
  graphics states deep, its limit (`svg-pdfa.ts`), naming the image and
  saying what to do. The converter writes a page-sized group's box and a
  gradient's matrix through the inverse of the drawing's transform and
  the box, a gradient's and a clip's in the box it measures on the
  outline, and an outline in points of its own, so a logo whose clip and
  transparency are shrunk a millionfold wrote a box of 78,520,000,000 a
  point square, an e-invoice that said it was a PDF/A and was not, which
  veraPDF 1.30.3 failed, and an arc whose radii the converter grows to
  reach its ends wrote control points of 5 × 10^17 at any size (measured
  on 18 October 2026). The renderer bounds every number the converter will
  write, from report-spec's extent of the drawing -- over every box inside
  a shape's, and the points the converter draws each outline with -- the
  image's box and fit and the page, the image anywhere on it, and refuses
  past `SVG_INTEGER_BOUND`: the integer less a margin of 5.7 % for
  rounding, derived from report-spec's bounds as its comment says.
  report-corpus's `SVG_BOUND`, its groups shrunk so, is drawn on A4 in
  `SVG_BOUND_SIDE`, 41.6 pt square, and refused a hundredth smaller; each
  of report-spec's invented exporter samples the cleaner accepts makes its
  page-sized groups under no shrink and nests five deep at most. The bound
  is not held for matrices built to cancel one another term by term, whose
  products floating point gets wrong.

Every other kind of image PDFKit embeds is drawn in an e-invoice, and in
a PDF/A-2b: report-corpus's `IMAGE_KINDS` -- grey and colour JPEGs, and
PNGs of every colour type, with alpha, a palette, its transparency or a
colour key, at 1 and 16 bits, interlaced -- which the e-invoice gate has
veraPDF and Mustang judge in one e-invoice, and veraPDF in one PDF/A-2b. A colour key is drawn as PDFKit's PNG reader,
png-js 1.1.0, reads it, in every report since 0.1.0: a grey key by its
high byte, and an RGB key as twelve numbers where ISO 32000-1 asks two a
component, which a viewer may ignore; report-corpus's test pins both.

A refusal never quotes the XML, which holds names, accounts and VAT
identifiers. What it leaves as PDFKit 0.19.1 writes it, `src/pdfmake.test.ts`
pins: the embedded file's `/CheckSum` in 32 hexadecimal digits where ISO
32000-1 asks for 16 bytes, and one trailer `/ID` for two PDFs of one title
and creation date.

**One file besides the fonts.** PDFKit reads the output intent's profile
from its own `data/sRGB_IEC61966_2_1.icc` with `fs`, past pdfmake's access
policy, which governs only what pdfmake opens: a render of a PDF/A, an
e-invoice's or a PDF/A-2b, reads that file and the fonts, and nothing else
through `fs.readFileSync`, which a test holds, and one whose profile PDFKit
cannot read rejects with the file system's error and no PDF. A
host that bundles the Node entry puts the profile where the bundled
PDFKit's `__dirname` points, or every PDF/A render fails. The browser
entry's profile is the base64 copy in pdfmake's browser build, held to the
same bytes. The profile is the ICC's sRGB2014, which the dependency-licence
guard admits by its digest, with the ICC's licence sentence a review read
([0006](../../docs/decisions/0006-dependencies-and-fonts-allow-public-source-and-licensed-production.md)).

**What the tests show, and what they do not.** `src/e-invoice.test.ts`
reads each of the corpus's e-invoice samples back from its PDF with readers
that are not PDFKit -- the file with PDF.js and pdf-lib, the XMP with saxes
-- and `src/e-invoice-samples.test.ts` holds what the page prints to the XML
read out of the same PDF, and the XRechnung sample's copy to the XML its
document carries; `src/xrechnung.test.ts` reads the copy back as a plain
PDF that embeds nothing, the label first on every page of one that runs to
two. `src/svg-pdfa.test.ts` reads every number of an
SVG's e-invoice back with report-corpus's `readPdfNumbers`, content streams
included, which veraPDF does not read, and holds the bound to at least
every number each drawing's PDF writes. Whether a validator takes the PDF
is the e-invoice gate's: veraPDF and Mustang judge the samples' PDFs
there, an SVG at every bound among the variants, and nothing here. The fx namespace, prefix and properties rest on a
transcription of the specification, which no validator reads; the tests
compare them with the transcription's values, and say so.

## Runs below or above the line

A paragraph's run set below or above the line
([0061](../../docs/decisions/0061-a-paragraphs-run-may-be-set-below-or-above-the-line-in-any-character-its-face-draws-and-prints-only-beside-a-run-on-the-line.md))
is handed to pdfmake with pdfmake's own `sub` or `sup`, and nothing
else: pdfmake sets it at 0.58 of its paragraph's size, in the paragraph's
face, and moves its baseline 0.435 of that size up or 0.203 down, the
runtime's `SHIFTED_SIZE` and `SHIFTED_RISE`. The page bound counts its
line at that size.

pdfmake makes no room for such a run in its line. The renderer makes room
below a line that holds a run set below the line, for a raised run on the
next: it asks pdfmake for that run's own line as `LOWERED_LINE` of the
paragraph's size, 1.218 -- the lowered run's drop, a raised run's rise
and the small run's own size -- through its `lineHeight`, which pdfmake
lays out below the baseline, so the two are set solid and their boxes
meet nowhere. A face whose line is that tall needs none, and a line that
holds no lowered run is laid out as it was, so a wrapped paragraph's lines
stand apart unevenly: in Roboto 0.046 of the size farther under such a
line, in Liberation Serif 0.111. The page bound counts the room.

pdfmake lays a line out as tall as its runs' own lines and moves such a
run only when it draws it, so a line of nothing but such runs would be
laid out small and drawn into the line before. Once pdfmake has measured a
paragraph that holds one, and before it lays out a line, the renderer
reads pdfmake's own words -- the runs it chains with `noNewLine`, which
no line break separates -- and refuses, naming the paragraph:

- **as `unsupported`**, a word that holds such a run and no run on the
  line that prints a character other than a space: a footnote's mark
  after a space, or at the head of its text before one, a word of nothing
  but such runs, and one whose only neighbour prints nothing, as an empty
  field does. A mark is written against its word, or with a no-break
  space, U+00A0. A value read from the data decides it too, in a preview
  as in a final render.
- **as `content-too-large`**, a word that holds one and is wider than its
  line, measured as pdfmake measures a word that starts one, its leading
  and trailing spaces left out: pdfmake would break it anywhere.

A page region's paragraph is read in the pass that measures the regions,
and a baseline the renderer does not know, or one on a page field, is
refused as `unsupported` before anything is laid out. The text layer reads
such a run on the line: PDF.js extracts "H2O", and a search or a copy finds
the digit as typed. `_inlines`, `noNewLine`, `sup`, `sub`, `width`,
`leadingCut` and `trailingCut` are pdfmake's own, not its API;
`pdfmake.test.ts` holds 0.3.11 to them.

## Signing places

A signing place
([0071](../../docs/decisions/0071-a-report-marks-where-each-signer-signs-and-dates-and-the-renderer-says-where-each-place-landed-on-the-pdf-it-drew.md))
is drawn as one unbreakable stack: its box's room, a 0.5 pt rule along its
foot, centred on it, and its caption 3 pt under the rule, laid out at the
box's width. It never splits over pages: a place that does not fit moves
whole to the next page, with a keep-together block it stands in.

```ts
import { renderPdfWithPlaces } from '@formancy/report-render-pdf'

const { pdf, places, digest, placesDigest } = await renderPdfWithPlaces(document, { maxPages: 50 })
// pdf: the bytes renderPdf writes of the same document
// places: [{ id, signer, mark, page, pageWidth, pageHeight, box: { left, top, width, height } }, ...]
// digest: 'sha256:...', the PDF's SHA-256
// placesDigest: 'sha256:...', the places' SHA-256
```

`renderPdfWithPlaces` takes `renderPdf`'s options and runs the one render.
`places` holds every place that names a signer -- a final render's, never
a preview's -- by page, then top, then left; a page counts from 1, and a
box and its page's size are in points from the page's top-left corner.
Where a place landed is read from the pages pdfmake drew, the pages it
hands PDFKit's document (`_pdfMakePages`), by a mark on the place's rule,
and never from where pdfmake's `pageBreakBefore` hook says a node starts,
which inside an unbreakable block is the block's start. `_pdfMakePages`
is not pdfmake's API; `src/pdfmake.test.ts` holds 0.3.11 to it, and a
place its pages hold other than once, or whose rule is drawn otherwise
than a place's -- an end that is no number, a slope, a length other than
its box's width -- is refused as `unsupported`, never reported at a
guess. A final render of named places reads them on every entry, so that
`renderPdf` writes the same binding `renderPdfWithPlaces` does (0151); a
preview names no signer, and `renderPdf` of one still reads no place.

A place is refused as `content-too-large` where it is wider than where it
stands, a column among it, or taller than the body, caption and all; and
as `unsupported` in a page region, with a page field or a run set off the
line in its caption or with no caption, with a signer that is no field
key, naming its signer with a caption that prints nothing, by the
runtime's `blankText` -- a preview's place, which names none, is drawn
so
([0100](../../docs/decisions/0100-a-signing-places-caption-prints-words-and-one-of-white-space-alone-is-refused-where-it-is-written-and-where-a-final-render-reads-it-so.md)) --
beside another of its id, and in a document that carries an
e-invoice, which none of its parties signs. Each refusal names the place's id.
`src/signing-places.test.ts` holds every place it reports to the PDF it
returned, read back with PDF.js by the corpus's `placeProblems`.

## Fonts

A report prints its own text in **Roboto 3.014** by default, from pdfmake's
own package, under
the SIL Open Font License 1.1, which allows embedding fonts in documents.
The dependency-licence guard reads that licence from the font files
themselves ([0006](../../docs/decisions/0006-dependencies-and-fonts-allow-public-source-and-licensed-production.md)).
The browser entry's copy in `vfs_fonts.js` is base64 inside a script, which
the guard cannot read; a test holds it to the very bytes of those files.
Each PDF embeds the subset of each face it uses.

A report that **maps** a font token to a host's font prints that token's
text in the host's face instead ([0043](../../docs/decisions/0043-a-report-maps-its-font-tokens-to-fonts-the-host-approved-pinned-by-digest-and-the-renderer-embeds-them.md)).
The runtime hands the face's bytes over; the renderer reads each with
report-spec's `readFont` in every render, keeping nothing of it for the
next, refusing a font it cannot embed as `invalid-asset` naming the asset,
strips the layout tables fontkit runs at print -- GSUB, GPOS, GDEF, kern and
`morx`, read from fontkit 2.0.4, which a test pins -- so that a crafted one
neither hangs nor crashes a render, and embeds the stripped bytes through
pdfmake's virtual files under names of the render's own, removed from
pdfmake's storage after each pass. A face a report prints but does not map
is refused as `unsupported`. Each line counts toward the page limit by the
face it prints in, a paragraph's by its tallest run's, so a host face of a
short line lowers the bound of its own text alone; a table's cells are walked
once, by `styledRows`, for their text, their tallest line and that bound,
each in the style and at the size `tableContent` prints it in. PDFKit draws
two faces of one PostScript name as whichever it opened first, so a host face
is refused as `invalid-asset` where any of its PostScript names is another
face's of the render with other bytes -- another host asset's, or the
renderer's own Roboto's or Liberation Sans's, a host's own copy of another
release among them -- or is `null` or a name every object has, which PDFKit's
font table holds already (`face-identity.ts`); a face of the renderer's own
bytes is embedded whole, kerned, and prints as the renderer's. A CFF `.otf`
is refused until report-spec reads CFF outlines and a PDF/A-3b proves one.

- **Latin, Greek and Cyrillic print, and nothing else**, in any face,
  Roboto's included: report-spec's `refusedCharacter` allows the Unicode
  blocks of those scripts and of the punctuation, symbols and marks written
  with them, and refuses every other character as `unsupported` --
  right-to-left, shaping and CJK scripts, simple alphabets such as Armenian
  and Georgian, and the bidirectional controls, which fontkit would draw as
  a space -- since pdfmake reorders nothing and the renderer shapes nothing.
  Every character Roboto maps prints, so a report that maps nothing refuses
  what 0.2.0 refused, in new words for another script.

- `sans` is **Roboto** where a report does not map it. **`serif` and `mono`
  are refused** as `unsupported` where a report does not map them: pdfmake
  ships no serif or monospaced font, and printing one in Roboto would be a
  substitution nobody sees until they read the PDF. No serif or mono face is
  shipped; a host supplies them.
- Bold is **Roboto Medium**, the heaviest face pdfmake ships, and italic is
  Roboto Italic; a host's family maps its own bold and italic faces, and a
  face it does not map is refused, never synthesised.
- **Every character is held to the face it prints in**, read from the
  faces' own character maps by report-spec's `characterMap`, through the
  runtime, as fontkit, which PDFKit lays text out with, reads them
  ([0040](../../docs/decisions/0040-a-font-is-read-by-report-specs-own-reader-which-says-what-it-may-be-embedded-as-and-which-characters-it-draws.md)),
  and one without a glyph is refused as
  `unsupported`, naming the face and the code point: pdfmake would print
  it as an empty box, and as U+0000 in the PDF's text. A page number's and
  a page count's digits are held to their paragraph's face too. There is no fallback
  across faces: a character a mapped face lacks is refused, not drawn in
  another. An fr-FR amount, which Intl groups with a narrow no-break space
  (U+202F) that Roboto lacks, prints all the same: the runtime prints
  every U+202F Intl writes as a no-break space, U+00A0, which Roboto draws
  ([0092](../../docs/decisions/0092-every-narrow-no-break-space-intl-writes-into-a-formatted-value-prints-as-a-no-break-space.md)).
  A U+202F the data or the author wrote is refused where `sans` is Roboto,
  as any character its face lacks.

A QR-bill's slip and an EPC QR code's caption, and nothing else, print in
**Liberation Sans 2.1.5**, regular and bold, under the SIL Open Font
License 1.1: SIX allows Arial, Frutiger, Helvetica and Liberation Sans on a
slip, and Roboto is none of them; for "Zahlen mit Code" the PSA's figure
says "Font family Arial o.s. non-serifs". The package ships the two font
files in `fonts`, with their licence and authors, and the guard reads
their licence from the files. The browser
entry's copy is base64 in a chunk the build makes of them, held to their
bytes by a test. Both faces map every character SIX allows in a bill (IG
4.1.1), which a test holds too.

## What it does not do

- **Cancel inside a pass.** pdfmake measures, lays out and writes a
  document in one synchronous step. The render yields to the event loop
  between passes, so an abort from a timer or a closed request arrives, and
  it reads the signal before the first pass, between passes, and before the
  PDF is returned: a cancelled render resolves nothing, but a pass under way
  runs to its end. A host that must stop at once runs renders in a worker
  it can terminate.
- **Bound measuring by the page limit, always.** A body whose least height
  needs more pages than the limit is refused before pdfmake sees it; one
  that fits its least height and not its real one is measured whole first.
- **Break a word in a table cell.** A number or an identifier broken across
  lines reads as two, so a cell's word wider than its column is refused,
  and the template gives the column the width.
- **Keep a paragraph with the next block everywhere.** Not inside a
  keep-together block, a column or a page region, and not past the end of a
  framed section: a heading that ends a framed section is not kept with
  what follows it.
- **Frame what pdfmake puts first on a page.** On a page a framed table
  continues on, pdfmake puts the header it repeats, and the rule over it,
  at the top of the body before the frame continues, so they print above
  the frame's top rule, the header beside neither side and off the fill;
  the rows stand inside. A table without a header row prints its rule
  over its rows there. A framed section in another starts its part of
  each page after its first on the outer frame's top rule, where on its
  first page it stands that frame's border and padding lower. Nothing is
  lost, and the fix is pdfmake's
  ([0011](../../docs/decisions/0011-report-render-pdf-draws-the-document-and-refuses-what-it-cannot.md)).
- **Say when a group header keeps fewer rows than its row says.** Where
  the rows it keeps do not fit on a page with it under the repeated column
  header, it is kept with as many as fit, and nothing says so: the heights
  are the data's, and a render has no warning to give (0059).
- **Refuse a spacer at the foot of a page.** One that does not fit what is
  left of a page moves to the next and starts there, without its space.
- **Measure page regions per page.** They are measured once, every page
  field printed as `maxPages`, so a region that wraps only for some page
  numbers is measured at its widest. Page 1's own header, which holds no
  page field, is measured once, in a pass of its own.
- **Print a page number in page 1's own header, or a footer of page 1's
  own.** Page 1's own header is drawn when page 1 is added, before the
  pages are counted, and page 1 prints the page footer every page prints.
  Where page 1's own header is taller than the page header, a block page
  1's body cannot hold whole starts page 2, page 1 printing its header
  alone; where it is shorter, or none, a kept block, a table's line under
  its repeated header or an image that only page 1's taller body could
  hold is refused, even in a report that would end on page 1, since where
  a block lands is known only once the body is laid out; and where a
  report has one, the page header is still measured and held to leaving a
  body, though a report of one page prints it on no page
  ([0060](../../docs/decisions/0060-a-reports-first-page-may-print-a-header-of-its-own-or-none-in-place-of-the-page-header.md)).
- **Make room above a raised run.** pdfmake places a line's baseline its
  tallest ascender down, and room above cannot be asked of it, so a raised
  run reaches above its line's text: by the corpus's boxes it stays clear
  of the line above in Roboto and Liberation Serif, and in a host face
  whose line is shorter than 1.099 ems it is not proved. A line that holds
  a lowered run is given room below it (above); the glyphs themselves can
  still touch an accent, which the boxes do not see.
- **Draw an SVG as a browser does, compared.** That the PDF shows what a
  browser draws of the same cleaned drawing is held by report-spec's allow
  lists and by review; no browser's rendering is compared with the PDF.
- **Decode a JPEG's scan.** Its structure is checked, up to the scan, and a
  corrupt scan inside a well-formed JPEG reaches the PDF. A PNG's image data
  is inflated and checked; data with bytes after its zlib stream is refused,
  as the Compression Streams standard refuses it.
- **Mark a QR code's text as UTF-8.** uqr writes no ECI designator, and
  ISO/IEC 18004 reads byte mode as ISO/IEC 8859-1 unless one says
  otherwise, so a reader that keeps to that default reads an umlaut as two
  Latin-1 characters. ZXing, which the tests read codes with, reads them
  as UTF-8, as the tests show for umlauts, the euro sign and an emoji; what
  every phone does, nothing here shows.

## Tests

The suite launches Chromium, Firefox and WebKit to measure the lines (0121),
so install them once: `pnpm --filter @formancy/report-render-pdf exec
playwright install chromium firefox webkit`.

`pnpm --filter @formancy/report-render-pdf test` renders every fixture of
`@formancy/report-corpus` and proves each PDF with the corpus's checks, or
holds a refusal to the one the fixture allows
([0003](../../docs/decisions/0003-a-rendered-report-is-proved-on-the-pdf-it-produced.md)).
These are the tests decision 0005 names; the corpus's kept rows' fixture
(`KEEP_WITH_FIXTURES`), which the trial never drew, is rendered beside
them, and `group-rows.test.ts` holds a group header to the rows its row
keeps, or as many as fit, on the PDFs (0059); and so is its kept headings'
fixture (`KEPT_HEADING_FIXTURES`), a heading and a run of two over tables
longer than any plausible page, the heading on the page of the line it
stands under and of its table's first row, the run on its table's first
row's, which `flow.test.ts` holds through a framed section and over a kept
group header too (0011). Each block kind is read back from
the PDF it produced: its text and images with PDF.js, through the corpus's
reader, and its lines, rectangles, clips and text colours from the PDF's own
content streams (`src/testing/drawing.ts`), which PDF.js's text does not
show. A QR code is read as a scanner reads it: the page drawn by PDF.js and
decoded by ZXing (`readCodes` in the corpus), for its text, its bytes, its
level, its version and where it stands. `starters.test.ts` resolves the
starters with the runtime and proves their PDFs: plan 7's three swept
across page ends, the invoice down to its bill's code, decoded from the
page and asking for the total the page prints, the euro invoice down
to its EPC QR code, decoded from the page, asking for that total and
standing beside the payment details it holds, each printed in plain
text, and the site visit generated from a formancy form down to each
answer's line, each box and each finding's row, over pages at 80 of
them. `order-confirmation.test.ts` proves the order confirmation's three
tables line by line across its page break, each total recomputed in
BigInt, its letterhead on page 1 alone and its running header from page
2, and its third delivery's header kept on page 2 with its first three
lines where kept with one it stands at the foot of page 1; and
`product-data-sheet.test.ts` the product data sheet in each of its four
languages, its powers, index and marks off the line by the corpus's
`shiftedRuns`, every line of the page in that language and its values as
that locale writes them
([0064](../../docs/decisions/0064-an-order-confirmation-and-a-product-data-sheet-are-starters-that-print-what-0059-to-0063-added.md)).
`payment-reminder.test.ts` proves the payment reminder in each of its
four languages: both tables line by line, every total and what is due
recomputed in BigInt, the slip's headings in that language alone, and its
code, decoded from the page, asking for what is due by the reminder's
reference; and, with forty invoices more, its running header from page 2
and its slip on the last page alone
([0066](../../docs/decisions/0066-a-payment-reminder-is-a-starter-that-pays-the-balance-of-a-customers-overdue-invoices-by-a-qr-bill-in-the-customers-language.md)).
`sales-report.test.ts` proves the monthly sales report: its table line by
line across its page break, every total recomputed in BigInt; each bar
measured against the gridlines the PDF draws, as tall as its product
line's total and labelled with the digits that group's total prints in
the table; each slice by the turn it sweeps, its legend entry its region's
total and its share rounded once; and its letterhead on page 1 alone and
its running header from page 2
([0067](../../docs/decisions/0067-a-monthly-sales-report-is-a-starter-whose-bar-chart-and-pie-print-the-totals-its-table-prints.md)).
`flat-handover.test.ts` proves the flat handover, generated from a
formancy form and finished by commands: every defect under its room's
heading, the bedroom's heading moved to page 2 with its first two rows,
page 1's own header and the running header, the tenant's mark subpath by
subpath with no ink around it, each photo an image object at its box, the
JPEG the bridge's bytes with no position in them, and the owner's two
places as `renderPdfWithPlaces` reports them; and a typed signature, and
two photos where three were taken
([0073](../../docs/decisions/0073-a-flats-handover-is-a-starter-generated-from-a-formancy-form-and-finished-by-commands-its-defects-by-room-its-photos-its-signature-and-a-place-for-the-owner-to-sign.md)).
`samples.test.ts` does the same for the corpus's invoice samples,
the invoice in German, French, Italian and English: one page each, its
totals in its locale's format, its slip's headings in its language and in
no other's, and its code asking for the total it prints.
`languages.test.ts` prints the corpus's invoice written in the same four
languages as one report, in each of them: that language's words and none
of the report's own in another, its total in that locale's format, its
slip's headings in its language and its code carrying the message in it,
each PDF equal by `inflatedDigest` to the invoice written in that language
alone; and every starter and sample prints the same bytes with its own
locale named as with none. The renderer draws a translated report's
document as it draws any other, and the PDF names no language of its own
([0063](../../docs/decisions/0063-a-reports-own-words-are-written-in-each-language-it-declares-and-a-render-names-the-one-it-prints-in.md)).
`euro-samples.test.ts` does it for the euro invoice's samples, the
starter and the invoice from Austria, France, Italy, Spain, the
Netherlands and Ireland: one page each, its totals as `Intl` formats its
locale at the rate the test states, its code decoded at level M asking
for the total it prints, with the payment details beside it, and
Austria's caption on the Austrian sample alone
([0028](../../docs/decisions/0028-the-euro-invoice-comes-as-samples-from-six-euro-countries-and-an-epc-qr-code-page-shows-them.md)).
Each of them, and `e-invoice-samples.test.ts` for the e-invoice samples'
PDF/A-3b, finds the firm's mark at the head of the page
(`src/testing/letterhead.ts`): one drawing in its blue at the margins'
corner, 15 mm square, in its two paints, with no image and no text beside
it or in the 12 pt under it; by the pixels, nothing of it past its box;
and the quotation's on its first page alone
([0032](../../docs/decisions/0032-the-invoices-and-the-quotation-print-one-invented-wordless-mark-at-the-top-left-of-their-first-page.md)).
`epc-qr-code.test.ts` proves EPC QR codes on their PDF: the EPC's
examples decoded byte for byte at level M, and 331 bytes in version 13;
the caption read back by PDF.js, its text, its turn, its face and its
length; the frame from the content stream; and the quiet zone, the
frame's line and the caption from the pixels. `qr-bill.test.ts` and
`qr-bill-pages.test.ts` prove a QR-bill's slip on its PDF: SIX's
examples, resolved by the runtime, decoded byte for byte; every heading
and value read back where SIX puts it, at its size and in its face; the
lines, the scissors on the line down, the corner marks and the cross from
the content stream, and the cross from the pixels too; and the page the
slip goes on.

`svg.test.ts` proves an SVG image on its PDF: no image embedded, a clip of
exactly its box with its paths inside it in its own colours, read by the
corpus's reader through the transparency groups a clip path draws into,
`contain`'s proportions, and from the pixels `cover` and a
root's transform painting nothing outside the box, each beside the same
drawing as it came, which does; and the budget at its bound and one past
it, an image in the page header or footer counted on every page. `svg-threats.test.ts`
refuses each hazard svg-to-pdfkit meets in an SVG as it came -- a local
image, text, a style sheet, an entity, a `use` fan-out, a link -- before
pdfmake runs, and shows each guard behind the check hold without it; holds
the renderer's list of elements to report-spec's; and draws a drawing
shrunk, and a gradient composed, to the bound, where past it PDFKit threw
from inside pdfmake, refusing the drawing past it as `invalid-asset`.
`svg-converter.test.ts` draws every drawing the tests hold, and a thousand
seeded mutations of them the cleaner accepts, through the converter's
throwing callbacks; holds the worst drawing the bounds accept, rasterised
page-wide, to sixteen times a starter page rasterised in the same process;
and holds the converter's colour names to the cleaner's.
`pdfmake.test.ts` pins the converter as it is: the file it opens past the
access policy, the link it writes whatever its callbacks say, the drawing
xmldoc hands it, its warnings, its clip and the page-sized groups it draws
for every reference. Every SVG the renderer draws in these tests is held
to carrying no annotation.

`first-page-header.test.ts` proves page 1's own header on its PDF (0060):
each of the corpus's `FIRST_PAGE_FIXTURES`, a long grouped table under a
letterhead taller than the page header, under none and under a header
shorter than it, reads on page 1, line by line and drawing by drawing,
exactly as the same document under a page header like its own, and on every
later page exactly as under the page header alone; a one-page report prints
its own header and the page header nowhere, with a QR-bill's slip under it,
its code decoded; a heading kept with the next block stays first on page 1,
a kept block page 1 cannot hold starts page 2 whole, and the slip is held
below the taller header; its SVG counts once, and a heading in it names no
destination. `pdfmake.test.ts` pins what that rests on: the background laid
out in a box as large as the page, an empty node's top margin moving the
next line up or down by itself, a header function returning null, as the
renderer's does, and a table's fill painted under its own text beneath the
background.

`shifted.test.ts` proves a run set below or above the line on its PDF,
read from PDF.js's runs and not through a line reader: drawn at
`SHIFTED_SIZE` of its paragraph's size and moved by `SHIFTED_RISE`, to a
hundredth of a point, in Roboto at two sizes and in the corpus's
Liberation Serif; clear of the lines above and below where its paragraph
wraps; in page 1's own header, page 1's body starting below the room its
lowered run takes (0060); in the language a render names, the translation's
word at the baseline the report's run sets (0063); and each way a word
could leave it alone on a line refused, naming the paragraph, a page
region's and page 1's own header's among them. The corpus's
`SHIFTED_FIXTURES` are rendered and proved with the rest, page 1 held to
its own header's runs and every later page to the page header's.

`fonts.test.ts` reads the faces the package embeds, Roboto's four and
Liberation Sans's two, through report-spec's reader to the values measured
from their files, holds the line constants to their own lines, and holds
the reader to fontkit, loaded from the PDFKit pdfmake loads: every code
point of each face mapped alike; every recorded length of the tables the
reader reads, of two of them, refused or drawn alike, glyph for glyph; and
seeded corruptions of the same two, each refused by the reader or mapped
and named alike and embedded by PDFKit (0040). It holds glyphs.ts to the
reader on a face whose maps disagree, too.

`scripts/readme-pictures.ts` draws the pictures of the starters and of
both invoices' samples with PDF.js, which the repository's
[`docs/starters.md`](../../docs/starters.md) shows and its README two of,
and `pictures.test.ts` holds each to the page it was drawn from: its lines and where each
starts, and its drawings, path by path:

```bash
pnpm --filter @formancy/report-render-pdf exec unrun scripts/readme-pictures.ts
```

Source-available, not open source: see [`LICENSE.md`](../../LICENSE.md).
