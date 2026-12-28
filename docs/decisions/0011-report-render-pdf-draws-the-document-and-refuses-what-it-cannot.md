# 0011 — `report-render-pdf` draws the whole resolved document with pdfmake, and refuses what it cannot draw whole

- **Status:** accepted; extended by [0020](0020-a-qr-code-is-drawn-from-its-own-matrix-and-refused-where-it-may-not-scan.md), which draws QR codes, by [0022](0022-a-report-carries-one-swiss-qr-bill-at-the-foot-of-its-last-page.md), which draws a QR-bill's slip, by [0025](0025-a-report-prints-an-epc-qr-code-held-to-the-epc-rules-beside-the-qr-bill.md), which draws an EPC QR code and its caption, by [0027](0027-a-report-carries-one-en-16931-invoice-written-from-the-values-its-page-prints.md), which refused every e-invoice until the renderer drew the PDF/A-3 that carries one, by [0030](0030-an-image-asset-may-be-an-svg-of-drawing-elements-alone-cleaned-once-and-refused-at-print-in-any-other-form.md), which draws an SVG asset as vectors, only in the form report-spec's `cleanSvg` writes, and bounds what SVGs cost a render and a page, and by [0031](0031-an-e-invoice-is-drawn-as-a-pdf-a-3b-that-embeds-its-xml.md), which draws an e-invoice as a PDF/A-3b and refuses what that cannot hold, and by [0035](0035-the-renderer-writes-the-images-pdfkit-decodes-in-the-order-pdfmake-opened-them.md), which has the images PDFKit decodes before it embeds them written in the order pdfmake opened them, so that a document with such images renders to the same bytes too, held on the PDF in both entries by `image-order.test.ts`, and by [0040](0040-a-font-is-read-by-report-specs-own-reader-which-says-what-it-may-be-embedded-as-and-which-characters-it-draws.md), under which the faces' character maps are read by report-spec's font reader, through the runtime, as fontkit reads them, and by [0043](0043-a-report-maps-its-font-tokens-to-fonts-the-host-approved-pinned-by-digest-and-the-renderer-embeds-them.md), under which it embeds a host's fonts and refuses what it cannot draw in them, by [0057](0057-a-report-that-is-no-e-invoice-is-drawn-as-a-pdf-a-2b-where-the-host-asks-for-one.md), which draws a report that is no e-invoice as a PDF/A-2b where the host asks for one, and refuses what that cannot hold, by [0058](0058-the-renderer-lays-a-chart-out-with-apache-echarts-and-prints-its-marks-and-its-words-where-echarts-placed-them.md), under which it draws a chart that Apache ECharts laid out, and refuses one whose words would meet, leave its box or stand in its plot, or whose ticks, labels or bars would not read, by [0059](0059-a-group-header-is-kept-on-its-page-with-as-many-of-its-groups-first-rows-as-the-report-states-or-as-fit.md), under which a group header is kept with as many of its first rows as its row carries, or as fit, by the same blocks, rules and planned breaks, and by [0060](0060-a-reports-first-page-may-print-a-header-of-its-own-or-none-in-place-of-the-page-header.md), under which it draws page 1's own header in page 1's background in the page header's place, page 1's body moved below it, and measures and refuses it as a page region with no page field, and by [0061](0061-a-paragraphs-run-may-be-set-below-or-above-the-line-in-any-character-its-face-draws-and-prints-only-beside-a-run-on-the-line.md), under which it sets a run below or above the line with pdfmake's own `sub` and `sup`, and refuses a paragraph in which pdfmake could set such a run on a line with no run on the line beside it, and by [0078](0078-a-table-whose-every-column-title-prints-nothing-has-no-header-row.md), under which it draws a table without a header row under a header of no height, with no band over its rows and no rule in black, its first rows kept and its breaks planned as every table's, and by [0092](0092-every-narrow-no-break-space-intl-writes-into-a-formatted-value-prints-as-a-no-break-space.md), under which the runtime prints every U+202F Intl writes as U+00A0, so that an fr-FR amount of a thousand or more prints in Roboto, and a U+202F the data or the author wrote is refused as before
- **Date:** 2026-10-15
- **Deciders:** Daniel Bacher
- **Verified by:** the tests of `@formancy/report-render-pdf`, run by its
  `test:coverage` job in CI. Each proves a claim on the PDF the renderer
  produced, read back with PDF.js
  ([0003](0003-a-rendered-report-is-proved-on-the-pdf-it-produced.md)),
  or holds a refusal to its code and subject:
  - `corpus.test.ts` renders every fixture of `@formancy/report-corpus`
    with the corpus's checks, with an empty list of excused fixtures: the
    gate 0005 names, now on the package that ships.
  - `blocks.test.ts` and `styles.test.ts` read every block kind and style
    back, lines and colours from the PDF's own content streams.
  - `glyphs.test.ts`: a character the face has no glyph for, refused in
    every place text prints, and pdfmake's own loss of it pinned.
  - `widths.test.ts`: a word wider than its table column refused, a long
    word in a paragraph kept inside its column or frame, and a 16,384
    character word refused before pdfmake breaks it.
  - `bounds.test.ts`: a body too long for the page limit refused before
    pdfmake measures it, an abort from a timer reaching a running render,
    a rule or a frame taller than the body refused, the image data bounded.
  - `tables.test.ts` and `breaks.test.ts`: closing rows kept with the row
    before them across a sweep of page ends, and a table's breaks planned,
    laying a 400-group table out at most three times, with the same bytes
    as the rules alone produce.
  - `starters.test.ts`: the starters end to end, swept across page ends.
  - `pdfmake.test.ts` pins each pdfmake 0.3.11 behaviour the renderer reads
    or works around, `_minWidth` and node positions among them.
  - `browser.test.ts`: the browser entry hands pdfmake the Node entry's
    definitions and imports no `node:` module.

  On 15 October 2026 each rule this record adds was reverted on its own
  (the numeric widths, the word check, the glyph check, the own-property
  lookups, the least-height bound, the yield, the rule and frame heights,
  the image data bound, closing rows, planning, a row's cells breaking
  together, the ids on a block's first row, the header taking a one-line
  table's totals); each revert failed its tests, and each file was
  byte-identical afterwards.

## Context

[0005](0005-pdfmake-renders-reports-behind-one-adapter.md) chose pdfmake on
the renderer trial's corpus, through an adapter that refused everything
beyond the trial's document. [0010](0010-the-runtime-resolves-a-report-into-a-renderer-neutral-document.md)
gives the renderer the whole of what version 0 prints -- columns,
sections, rectangles, rule weights, colours, styles per row and per cell --
and decides every value before it arrives. Plan 23.4 asks for one package
that runs in Node and in the browser.

A review of the first build of the package, on 15 October 2026, found
pdfmake's defaults losing content where the trial's subset never reached
them, and work that grew faster than the document:

- a fill column handed to pdfmake as `'*'` widened to its longest word, so
  100 W pushed a table to 980 pt on a 595 pt page, its amounts off the
  paper, and the render succeeded;
- a character Roboto has no glyph for printed as glyph 0 and U+0000 in the
  text layer, and the render succeeded;
- an amount in a narrow column was broken across lines mid-number;
- 16,384 W in a 20 pt column took 42 seconds; a 1,600-group table 60
  seconds, laid out once a page; refusing 100,000 rows against five pages
  20 seconds, all of it measuring;
- an abort from a timer arrived only once the PDF was written;
- a rule 800 pt thick was stroked off the paper, and one of 2,000 pt
  crashed pdfmake with an error naming nothing;
- a quotation's total stood alone at the top of a page, apart from its
  subtotal and VAT; a group's subtotal alone under a repeated header.

## Decision

`@formancy/report-render-pdf` takes a `ResolvedDocument` and resolves to a
PDF, or rejects with a `RenderRefusal` naming what stopped it, before any
PDF is written. It keeps 0005's rules -- its own page limit, page regions
measured, keep-together blocks and rows measured, image bytes checked,
fonts from four named files and no address, the creation date the
document's -- and adds these.

- **Two entries, one renderer.** Node's reads pdfmake's Roboto files;
  the browser's uses pdfmake's browser build and its virtual files. Only
  that differs (`node.ts`, `browser.ts`).
- **Every character is held to its face.** The faces' character maps are
  read from the very bytes pdfmake embeds, and a character without a glyph
  -- CJK, Hebrew, an emoji, a tab, the narrow no-break space Intl groups
  fr-FR amounts with -- is refused as `unsupported`, naming the block and
  the code point. `sans` is Roboto; `serif` and `mono` are refused rather
  than printed in Roboto; bold is Roboto Medium.
- **Every width is a number.** A fill column is its share of what the
  fixed ones leave, in a table, a columns block and a framed section;
  pdfmake is never handed `'*'`.
- **Every word fits where it stands.** Once pdfmake has measured the words
  and before it lays out a line, each table cell's widest word is held to
  its column: a word in a cell is never broken, because a number or an
  identifier broken across lines reads as two. A paragraph may break a
  word across up to 16 lines, as the corpus's long identifier needs; a
  longer one is refused.
- **Nothing is taller than the body.** An image, a rectangle, a rule with
  the space around it, a frame's border and padding, a line of text: each
  is refused as `content-too-large` when it is taller than the body where
  it stands.
- **The page limit bounds the work.** A body whose least height -- each
  line of text one line, each row one line and its padding, nothing for a
  spacer -- needs more pages than the limit is refused before pdfmake
  measures it.
- **A table's closing rows stay with what they close.** A group header
  stays with its first row (0005); a group's footers and the totals under
  the last row stay with the row before them, and with its group header
  when it is the group's first; the rows that move with the column header
  take a one-line table's totals with them. A row's cells break together.
- **A table's breaks are planned.** From the measured row heights and
  where pdfmake put the table's first rows, the breaks its rules will ask
  for are made in one more layout, not one layout each; where pdfmake's
  report of the first two pages differs from the arithmetic, nothing is
  planned and the rules alone break the table.
- **A frame is a one-cell table**, whose border and fill pdfmake draws
  around the part on each page; a section without one is its blocks.
- **Images are bounded per render**: two of the largest an asset may be,
  268,443,648 bytes of image data once inflated. Each asset object is
  embedded once.
- **An abort is read between passes**, after the event loop has turned.

## Consequences

**What it buys.**
- **The corpus, the starters and every block kind, proved on the PDF**,
  in the package that ships, with nothing excused.
- **Refusals instead of silent loss** for every case the review found.
- **Work that grows with the document.** Measured on an Intel i9-10900K
  under Node 24.21 on 15 October 2026, three runs each: a table of 1,600
  groups of three rows rendered in 3.4 to 4.4 seconds, where it took 60;
  refusing 100,000 rows against five pages took 236 ms, where it took 20
  seconds.

**What it costs.**
- **pdfmake internals.** The word check reads `_minWidth`, which pdfmake
  writes on each text node before it lays out a line, and the table rules
  read a node's `positions` rather than pdfmake's queries, which walk the
  whole document for each rule. Neither is pdfmake's API.
  `pdfmake.test.ts` fails the day 0.3.11's behaviour changes, and an
  upgrade is a diff somebody runs those tests on.
- **Named destinations.** A kept block's first and last rows carry ids,
  which pdfmake needs to report their pages, and each id is a named
  destination in the PDF: two to a block.
- **Long words in table cells are refused.** A German compound in a
  description column narrower than it, 'Lüftungsanlagenwartungsvertrags-
  verlängerung' in the quotation's, is refused as `content-too-large`,
  naming the table, the row and the column. The template gives the column
  the width, or the text goes in a paragraph.
- **One font.** CJK, Hebrew, Arabic, Thai, emoji and fr-FR amounts are
  refused until fallback fonts with a licence 0006 allows are embedded and
  tested (plan 19).
- **A pass cannot be interrupted.** pdfmake measures and lays out a whole
  document in one synchronous step; an abort is seen only between passes.
  A host that must stop a render at once runs it in a worker it can
  terminate. None is built.
- **Planning covers the common case.** A table inside a frame, or one whose
  rows may split across pages, is broken by its rules alone, one layout
  per break.
- **The least height is a floor.** A body that fits its least height and
  not its real one is still measured whole before it is refused.

**What it forecloses.** A second engine (0005), and breaking a word in a
table cell.

**Added 2026-10-17: QR codes.** The resolved document gains a `qrCode`
block, and the renderer draws it as [0020](0020-a-qr-code-is-drawn-from-its-own-matrix-and-refused-where-it-may-not-scan.md)
decides. uqr 0.1.3 encodes it once, when the document is checked, and it
is drawn in vectors as a square exactly its size. It is refused as
`content-too-large` when no version holds its text, when its modules would
be smaller than 0.4 mm, and where an image of its size would be. Its text
is encoded, never printed, so it is not held to a face: an emoji or a
character Roboto lacks is refused in printed text and encoded in a code.
`blocks.test.ts` does not read it back, because to PDF.js a code is neither
text nor an image. `qr.test.ts` decodes it with ZXing from the page PDF.js
draws, and reads its square from the PDF's content stream.

**Added 2026-10-17: a QR-bill's slip.** The resolved document gains a
`paymentPart`, and the renderer draws it as [0022](0022-a-report-carries-one-swiss-qr-bill-at-the-foot-of-its-last-page.md) decides: SIX's receipt
and payment part, 210 by 105 mm across the foot of the last page, in place
of that page's footer, the body keeping its room at its end. Its Swiss QR
Code is encoded once by the same uqr, at level M and version 25 at most,
and drawn 46 mm square with the Swiss cross. Its text is in a second
face, Liberation Sans 2.1.5, which the package ships under the OFL, since
SIX allows Arial, Frutiger, Helvetica and Liberation Sans and Roboto is
none of them. The slip alone prints in it: *One font* above still holds
for every other text. A bill the slip cannot draw as SIX prints one is
refused as `unsupported` or `content-too-large`, naming `paymentPart` and
the field and never a value; information taller than its section is
refused, never shrunk. `qr-bill.test.ts` and `qr-bill-pages.test.ts` prove
it on the PDF.

**Added 2026-10-17: EPC QR codes.** The resolved document gains an
`epcQrCode` block, and the renderer draws it as
[0025](0025-a-report-prints-an-epc-qr-code-held-to-the-epc-rules-beside-the-qr-bill.md)
decides: encoded once by uqr at level M and version 13 at most, drawn as a
QR code without a caption, and with Austria's caption inside the PSA's
frame, "Zahlen mit Code" up its right side. The caption is the second text
that prints in Liberation Sans: the slip and the caption print in it, and
*One font* above holds for every other text. A code the renderer cannot
draw as the EPC and the PSA print one is refused as `content-too-large`
or `unsupported`, naming the code and never its payload, and a caption
whose face the SVG converter cannot open fails the render rather than
print in another face. `epc-qr-code.test.ts` proves it on the PDF.

**Added 2026-10-17: an e-invoice, refused.** The resolved document gains
`eInvoice`, the XML a PDF embeds, as [0027](0027-a-report-carries-one-en-16931-invoice-written-from-the-values-its-page-prints.md)
decides. An e-invoice is drawn as a PDF/A-3 with its XML embedded, which
this release does not write, and in Germany the XML a hybrid invoice
embeds is the invoice, so a plain PDF of one would be the picture without
the invoice. So `checkDocument` refuses every document with an e-invoice,
in both entries and before pdfmake sees it, as `unsupported`, naming
`eInvoice`: first what it does not know -- a file that is not one, XML
that is not text, a file name, a conformance level or a relationship
that is not report-spec's -- and then the rest, as a PDF/A-3 this release
does not draw. No refusal quotes the XML. A preview carries no XML, and
is drawn. The next step lifts the last refusal and draws the PDF/A-3b.
`refusals.test.ts` holds it.

**Added 2026-10-18: an e-invoice, drawn.** The last refusal is lifted
([0031](0031-an-e-invoice-is-drawn-as-a-pdf-a-3b-that-embeds-its-xml.md)).
A document with an e-invoice the renderer knows is drawn as a PDF/A-3b
that embeds its XML as `factur-x.xml` and states it in its XMP, through
PDFKit's own calls on the final pass; every other document is drawn as
before. What it does not know is refused as before, and three things more,
each `unsupported` and before pdfmake sees the document, since the PDF/A
cannot hold them: XML holding a lone surrogate, a title holding `&`, `<`,
`>` or a character XML 1.0 cannot write, naming `info.title`, and a CMYK
JPEG, naming the image, in an e-invoice alone. A preview carries no XML,
and is drawn plain. `refusals.test.ts`, `assets.test.ts` and
`e-invoice.test.ts` hold it.

**Added 2026-10-18: SVG images.** An image's asset may be an SVG, and the
renderer draws it as
[0030](0030-an-image-asset-may-be-an-svg-of-drawing-elements-alone-cleaned-once-and-refused-at-print-in-any-other-form.md)
decides: as vectors, through the svg-to-pdfkit pdfmake vendors, in the
image's box, `contain` as the converter's `xMidYMid meet` and `cover` as
its `xMidYMid slice`, inside the viewport's clip, which is the box. It
draws only bytes report-spec's `checkSvg` finds already in the form
`cleanSvg` writes, and refuses any other as `invalid-asset`, naming the
asset and what cleaning would change, before pdfmake runs; a PNG or a
JPEG declared an SVG, and an SVG declared either, is refused saying what
it is. Behind the check stand its own list of the elements that form
holds (`svg-content.ts`) and the converter's image and warning callbacks,
which refuse rather than open a file or draw on past a warning. Two
bounds join the image data's, each refused as `content-too-large`,
naming the asset: `MAX_SVG_DRAWING`, what drawing the SVGs costs one
render, an image in a page region counted on every page `maxPages`
allows, since the converter draws it on each; and report-spec's
`MAX_SVG_SEGMENTS` and `MAX_SVG_GROUPS`, the bounds of one drawing, over
every SVG image of the body as though all fell on one page, beside those
of the page regions. Two sentences above hold for a PNG and a JPEG alone:
*each asset object is embedded once*, where an SVG is drawn wherever it
prints; and *fonts from four named files and no address*, where the
converter would open an `<image>`'s file past pdfmake's policy, which the
check, the list and the callback each keep from it, as 0005's addition
says of its *no other file*
([0005](0005-pdfmake-renders-reports-behind-one-adapter.md)).
`svg.test.ts`, `svg-threats.test.ts` and `svg-converter.test.ts` prove it,
and `pdfmake.test.ts` pins the converter.

**Added 2026-10-21: the glyphs, read by report-spec's reader.** The faces'
character maps are read by report-spec's `characterMap`, which the runtime
hands on, rather than by the renderer's own code
([0040](0040-a-font-is-read-by-report-specs-own-reader-which-says-what-it-may-be-embedded-as-and-which-characters-it-draws.md)):
the subtable fontkit lays text out with, in its order, where the renderer
took the first Windows or Unicode BMP record in the table's order, and
format 12 beside format 4. For Roboto and Liberation Sans nothing changes:
their two Unicode records point at one subtable, and their maps are the
characters they were. *Every character is held to its face* above holds as
written, by one reader of a font's glyphs, which a host's font will be read
by too. `glyphs.test.ts` holds it unchanged, and `fonts.test.ts` holds each
face's map to fontkit's, and glyphs.ts's map of a face whose maps disagree
to the reader's, which the parser glyphs.ts had read otherwise.

**Added 2026-11-15: a run set below or above the line.** The document's
run may carry a baseline
([0061](0061-a-paragraphs-run-may-be-set-below-or-above-the-line-in-any-character-its-face-draws-and-prints-only-beside-a-run-on-the-line.md)),
and the renderer hands pdfmake its own `sub` or `sup` for it, and nothing
else: no offset of the renderer's, since pdfmake takes none and its
figures are the document's. pdfmake lays such a run's line out at its
reduced size and moves it only when it draws it, so a line of nothing but
such runs would be drawn above its own top, into the line before: text
over text. So once pdfmake has measured a paragraph that holds one, in the
moment `words.ts` reads its widest word, `shifted.ts` reads pdfmake's own
words, the inlines it chains with `noNewLine`, and refuses as
`unsupported`, naming the block, a word that holds such a run and no run
on the line printing a character other than a space; and as
`content-too-large` one that holds such a run and is wider than its line,
measured as pdfmake measures a word that starts one, since pdfmake would
break it anywhere. A baseline the renderer does not know, or one on a
page field, is refused before anything is laid out. `bound.ts` counts a
line of such runs alone at their size, never more than pdfmake lays out.
Only a paragraph that holds such a run is read, so every other is laid
out as it was. *Every word fits where it stands* is narrowed for such a
word alone: a paragraph breaks it across no line, where it may break
another across sixteen. pdfmake's fields read here are not its API:
`pdfmake.test.ts` pins them at 0.3.11, and `shifted.test.ts` holds the
geometry and the refusals on the PDF.

**Fixed 2026-10-22: a row's line under the repeated header.** *Nothing is
taller than the body* held a table's line to the body alone, and a row
stands under its column header, which pdfmake 0.3.11 repeats at the top of
every page the table reaches. pdfmake lays a row that may split out line by
line, and a line that fits neither what is left of its page nor a page
under the repeated header goes to the page after that and is dropped
without a word (`LayoutBuilder.processLeaf`,
`PageElementWriter._fitOnPage`). In Roboto, a 40 pt header over two 40 pt
rows, each 50.88 pt and so within a body of 76.31 or 102.75 pt alone,
printed five pages of the header and no row, and the render succeeded; a
9 pt header over a 40 pt row lost the row in a body of 55.88. The review
of P07 found it, since a host's face of a taller line reaches it at
smaller sizes ([0043](0043-a-report-maps-its-font-tokens-to-fonts-the-host-approved-pinned-by-digest-and-the-renderer-embeds-them.md)),
and rendered the commit P07 started from to the same five pages. A line
needs the header as pdfmake repeats it -- the table's top rule, the header
row as the body pass measured it and the rule under it -- then its padding
above and below and the rule under its row: three rules in all, and the
point the table's plan keeps for rounding (`FIT_SLACK`). Where the body
holds less where the table stands -- in a framed section, the body less
the frame's border and padding -- the table is refused as
`content-too-large`, naming the table, the row and its kind, the height
the line needs and the body's, never a cell's text (`measure.ts`'s
`refuseLineUnderHeader`, for every table the body pass measures, whatever
its plan). Its tallest line is the one check.ts takes from the one walk of
a table's cells, each in the face it prints in, an empty cell at its size
as the body check counts it; pdfmake repeats the column header alone,
never a group header, and has no footer rows of its own, so a group's
footer and a total are held as any row is. What it costs: a line within
that point is refused where pdfmake would print it -- pdfmake prints the
40 pt rows above from a body of 103.25 pt, and the renderer refuses them
below 104.25.
`tables.test.ts` holds it on the PDF: the review's bodies and 104.24
refused, 104.25 and 104.75 printed whole, a header that wraps to three
lines measured as it lays out, a detail row, a group header, a group's
footer and a total each refused naming its kind and printed whole with
room, in a face of a 2 em line a row and the empty text, and a table in a
section framed by a border of 2 and a padding of 6 refused while what the
frame leaves is short of its line and printed whole from 96.82, which fails
when the frame is not taken from the body. Without the
refusal eleven of its cases fail -- nine printed the table without the
row's line, and two printed it whole within the point kept for rounding --
the ten written before the refusal among them. Every corpus fixture's and
starter's PDF, each invoice sample's final and preview among them, is
byte for byte what it was before (22 October 2026).

**Added 2026-11-15: charts.** The resolved document's `chart` block, which
0055 had the renderer refuse as `unsupported` until it drew one, is drawn
([0058](0058-the-renderer-lays-a-chart-out-with-apache-echarts-and-prints-its-marks-and-its-words-where-echarts-placed-them.md)).
`check-chart.ts` holds a chart, before anything is laid out, to where it
stands, its kind, its box, the runtime's bounds, its colours, its style,
its parts, its words and its numbers. Apache ECharts lays it out, its
words measured in the widths pdfmake prints them in; the drawing reads
back where every word went, and the chart is refused as
`content-too-large`, naming it and its box, where two words would meet, a
word would leave its box or stand in its plot but a value's label, a
category's name would not fit across its slot over three lines
([0140](0140-a-name-with-no-room-under-its-bar-is-broken-at-its-spaces-over-at-most-three-lines.md)),
a plot would be too short
for two tick labels a line and a quarter apart, or a bar would be narrower
than `MIN_BAR_WIDTH`. No word is ever turned or cut, and a tick,
a category or a bar is never dropped. A render whose charts together weigh
more than `MAX_CHART_DRAWING`, by what each costs to lay out and to draw,
is refused as `content-too-large` before any is laid out, a refusal of the
whole render, as `MAX_SVG_DRAWING`'s is. What ECharts wrote that the
reader does not hold to is refused as `unsupported`. The chart prints as
one unbreakable stack, its marks through the converter and its words as
pdfmake's text, moved whole to the next page where it does not fit, and
held as *Nothing is taller than the body* holds an image. *Every character
is held to its face* holds of its words, a chart's title in its token's
bold among them, and so does *Every word fits where it stands*: once
pdfmake has measured a chart's word, it is held to the advance it was
placed by (`words.ts`). A chart with nothing to draw prints its title and
its empty text without ECharts. `check-chart.ts` and the drawing are held
by `charts.test.ts`, `chart-draw.test.ts` and `chart-content.test.ts`, and
on the corpus's chart fixtures by `corpus.test.ts`; `refusals.test.ts`'s
case of the interim refusal is gone with it.

**Fixed 2026-11-20: a heading kept with a table whose header repeats.** A
paragraph kept with the next block breaks to the next page when that
block does not start on its page, and a block starts where its first
text does (`content.ts`'s `anchorOf`): a table's was its column header's
first cell. pdfmake 0.3.11 lays a table's header rows out once and adds
the same lines again at the top of every page the table continues on
(`src/PageElementWriter.js` 78, `src/TableProcessor.js` 604), and each
time writes that page into the first position of each line's node with
an id (`src/ElementWriter.js` 340), so the header's first cell said the
table started on the last page it reached. A heading kept with a table
that ran past its page therefore moved to the next page with it,
whatever room its own page had left. Under one line at the top of the
body, over a table of 120 rows, it printed on page 2 and page 1 held the
line alone; a run of two headings moved one at a time, the first left
alone on a page, and the document took five pages where three hold it
(20 November 2026, in the renderer's own documents).
[0064](0064-an-order-confirmation-and-a-product-data-sheet-are-starters-that-print-what-0059-to-0063-added.md)
found it and left it for a change of its own, and
[0066](0066-a-payment-reminder-is-a-starter-that-pays-the-balance-of-a-customers-overdue-invoices-by-a-qr-bill-in-the-customers-language.md)'s
heading of what was received was exposed to it. A heading is now kept
with a table's first body row, the first after its header rows, whose
page pdfmake records where it lays the row out and, the cell having an
id, corrects where it moves the row; and with the header only where no
body row prints. A keep-together block is kept with as before, by its
first text wherever it stands, its table's header first, since no header
repeats inside a block that moves whole. Not taken: reading the header's
page from anywhere else, since pdfmake keeps one position for the cell
and writes over it; and a patched pdfmake, a copy of upstream
([0002](0002-depend-on-upstream-never-copy-it.md)).
`pdfmake.test.ts` pins the rewrite: a header cell with an id reads the
last of three or more pages its table reaches, and the first row's cell,
kept with the header as the renderer's planned tables keep it, page 1. `flow.test.ts` holds on the PDF a heading over a 120-row table
alone, as a run of two, in a framed section and over a group header
keeping three rows, each on page 1 with the line above it and the first
row, under the header on every page; and a heading at a page's foot over
such a table, over an empty table and over a keep-together block opening
with a table moving to the next page with it, as before. The corpus's
`kept-heading` fixture states both cases as the lines any engine that
keeps a heading with the next block must print on one page
(`onOnePage`); `corpus.test.ts` and `browser.test.ts` render it in the
renderer's two entries, and the trial's pdfmake adapter, which keeps a
heading with a table's header, fails both, as the renderer did. On the
header's anchor again the fixture and four of `flow.test.ts`'s cases
fail, naming the lines split across pages; without the header kept with
where no body row prints, both cases of a table whose rows print nothing
fail, the one that holds the cost below among them. What it
costs: such a table is still kept with by its header, and where it runs
past its page its heading still moves with it, leaving its own page
empty under the line before it. Nothing is lost or misprinted, and
`flow.test.ts` holds it as it stands. And the heading's named
destination, `kept-N`, now names the table's first row, a row below the
header. Of 158 documents rendered on main's build and on this one --
every starter and sample in each language, final and preview, the
four-language invoice in each of its locales, every corpus fixture and
the e-invoice gate's 46 PDFs -- the 14 refusals are the same in code,
subject and words, 121 PDFs are byte for byte what they were, and 22
differ in that destination's place alone: every stream of each, its
pages' contents among them, is the same once inflated, and nothing else
in it differs but a `kept-N` destination 15.05 points lower, a row, and
the offsets after it. They are the site visit and the order
confirmation, final and preview, the payment reminder in each of its
four languages, final and preview, `one-row`, `empty-dataset`, both
summary fixtures, and six of the e-invoice gate's PDFs, which its record
holds by digest. `kept-heading`, new, printed six pages on main's build
and prints four (20 November 2026).

**Found 2026-11-27, and held as it stands: a frame starts below what
pdfmake puts first on a page.** A frame is a one-cell table (above). On a
page a framed section continues on, pdfmake 0.3.11 first adds every
header it repeats at the top of the page's body
(`src/PageElementWriter.js` 78) and only then tells the tables around it
that the page changed (87). Each of those tables starts its part of the
page at the height it is told, below those headers
(`src/LayoutBuilder.js` 916, `src/TableProcessor.js` 427), and moves its
content down by its border and padding from there (153). So a table in a
framed section that runs onto further pages prints on each of them its
header, and the rule over it, above the frame's top rule, the header
beside neither of the frame's sides and off its fill; its rows stand
inside. A table without a header row (0078) prints its rule over its rows
there. And a framed section in a framed section starts its part of a later
page where the outer one does, its top rule on the outer frame's top rule
and its sides from there, where on its first page it stands the outer
frame's border and padding lower; its lines stand where they should. In
the renderer's own documents, on 27 November 2026: a 2 pt frame, padded
6 pt and filled, around a table of 150 rows prints four pages, and on
pages 2 to 4 the header's text runs from 55.02 to 64.02 pt down the page,
the frame's top rule is drawn at 67.92 pt and its sides start at 66.92;
on page 1 the header stands under the top rule. A 1 pt frame padded 4 pt,
of 90 lines, inside a 2 pt frame padded 6 pt, starts its sides on page 2
at 51.38 pt, where the outer frame's start; on page 1 they start 8 pt
lower.
Nothing the renderer hands pdfmake reaches above or beside what pdfmake
puts first on a page: a frame's part of it starts below every header
repeated there, the frame's own included. A fix in the renderer alone
would draw a frame twice -- its sides and fill beside each repeated
header as well as around its part of the page, with a header row of the
frame's own for its top rule and padding, and a rule to keep that row
from ending a page alone -- two drawings of one frame that could
disagree. Refusing such a table, or keeping it on one page, would break
the runtime's word that a section adds no layout rule and that a table's
header repeats on every page the table spans. The fix belongs in
pdfmake, each repeated header added once the tables around it have moved
down, which pdfmake's own note at `src/TableProcessor.js` 458 asks of
its page change; it has not been asked of pdfmake. What it costs: on a
page a framed table continues on, its header stands above the box its
rows stand in, and a frame in a frame lies on the outer one's top rule.
Nothing is lost, and every row stands inside its frames. No starter
prints a table in a framed section, or a framed section in another; the
Word writer refuses a table in a framed section
([0068](0068-a-report-is-written-as-a-word-file-by-a-writer-of-its-own-and-what-belongs-to-its-pdf-is-refused.md)).
`blocks.test.ts` holds both as they stand, on the paths and the runs
PDF.js reads back -- a rule by its path's box, a line by its runs' boxes,
which are computed from their baselines
([0003](0003-a-rendered-report-is-proved-on-the-pdf-it-produced.md)) --
for a table alone in a frame, under a paragraph and without a header row:
page 1 every line and the rule over the table inside, each later page the
header and that rule above the top rule and every row inside. It fails
where the header is not repeated, where a frame draws no sides and where
a frame's top padding is other than it states, each tried on 27 November
2026; a pdfmake that adds the header inside the frame, or starts a frame
below the ones around it, fails it too, and the limitation goes.

## Alternatives considered

**Let pdfmake break a long word in a cell**, as it does in a paragraph.
Rejected: 'CHF 10,612,357.00' printed as '…357.0' and '0', two numbers,
and the corpus's checks found the row printing something else.

**A glyph table generated into the source.** Rejected: two copies of one
fact. The maps are read from the bytes pdfmake embeds, so they cannot
drift from the fonts.

**Split long words with invisible break characters.** Rejected: it writes
characters the data does not hold into the text layer, where search and
copy find them.

**Lay the whole body out ourselves** to plan every break. Rejected: a
second layout engine, which would disagree with pdfmake's somewhere. The
plan reads pdfmake's own layout and checks itself against it.

**Run every render in a worker** to make an abort immediate. Not done
here: it is the host's process model, and plan section 14 puts it with
the server's jobs.
