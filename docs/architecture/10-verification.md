# 10. Verification

What is checked, how, and what each check proves — and what it does not.
The organising rule is
[0003](../decisions/0003-a-rendered-report-is-proved-on-the-pdf-it-produced.md):
a claim about a report's output is proved on the PDF the engine produced.

## 10.1 Proved on the PDF

```
a fixture: a resolved document, and what its PDF must show, derived from it
   │
   ▼
the real renderer, its creation date fixed           never a mocked engine
   │
   ▼
PDF.js reads the bytes back: each page's size, every text run, its box and
the way it reads, every image and where it is drawn, every painted path with
its paint and the rectangular clip it stands in, every font and whether it
is embedded
   │
   ├─▶ the checks: rows once and in order, values on their own rows, the header
   │   on every page, regions where they belong, no empty page, no heading alone
   │   at a foot, no text over text or an image, nothing past a margin, a glyph
   │   for every character, kept blocks whole, each SVG drawing in a clip of
   │   its box with paint inside it
   │
   ├─▶ for a QR code: PDF.js draws the page, ZXing decodes every code on it — its
   │   text, bytes, level, version and place
   │
   ├─▶ for an SVG image: PDF.js draws the page, and a band around its box is
   │   white
   │
   ├─▶ for a chart: its clip found in the one walk that places SVG images, its
   │   words each one run in its box and its face, its gridlines at its ticks,
   │   each bar its value's length, each line through its markers, each slice
   │   its share's sector on its circle, each legend entry beside its swatch
   │   and each value's label at its mark
   │
   └─▶ for an e-invoice: PDF.js reads the files it embeds, pdf-lib its own
       objects — /AF, the name tree, each file's keys and bytes, the output
       intent's profile — and saxes its XMP, every property by its namespace;
       and for an SVG in one, pdf-lib every number of every object and
       content stream, to the range a PDF/A holds an integer to
```

Each check was given a real PDF that shows the fault it looks for, and was
watched failing with itself removed (`report-corpus/src/checks.test.ts`).
The renderer runs every fixture of the corpus with none excused
(`report-render-pdf/src/corpus.test.ts`), and every starter and each
sample of both invoices (`starters.test.ts`, `samples.test.ts`,
`report-render-pdf/src/euro-samples.test.ts`); the corpus's own
`starters/euro-samples.test.ts` states each euro sample's rate, account,
parties and words, and recomputes its total in BigInt
([0028](../decisions/0028-the-euro-invoice-comes-as-samples-from-six-euro-countries-and-an-epc-qr-code-page-shows-them.md)). The same corpus chose the
engine ([0005](../decisions/0005-pdfmake-renders-reports-behind-one-adapter.md),
[`../renderer-trial.md`](../renderer-trial.md)).

**Several tables over one detail dataset.**
`report-render-pdf/src/several-tables.test.ts` resolves an order printed
as three tables, each selecting its lines by a condition, through the
runtime, draws it, and holds the PDF line by line to what the test itself
selects, orders and totals from the data: each table's rows under its own
header, its groups' subtotals and its total, the summary's total of every
row, and the empty table's text and total of 0. The corpus's checks hold
the layout, every row once and in its place and no run over another. A
fourth table over lines another prints too, the order's largest lines,
is held line by line alone: the corpus's checks know a row by its key,
once on the page, and cannot hold a row printed in two tables, so where
two tables' conditions overlap, nothing but the lines the PDF reads
holds the layout
([0062](../decisions/0062-a-report-holds-several-tables-over-its-detail-rows-each-printing-and-totalling-the-rows-its-condition-selects.md)).

**The payment codes, at every layer that reads them.** Each code's rules
are report-spec's alone, held there by suites of their own, and every
reader of them is held where it reads them. What the two codes share, an
IBAN's check digits and the creditor reference, is held once, by
`report-spec/src/payment-reference.test.ts`, and the QR-bill's suite passes
on it unchanged
([0022](../decisions/0022-a-report-carries-one-swiss-qr-bill-at-the-foot-of-its-last-page.md),
[0025](../decisions/0025-a-report-prints-an-epc-qr-code-held-to-the-epc-rules-beside-the-qr-bill.md)).

| Where | A Swiss QR-bill | An EPC QR code |
|---|---|---|
| The rules, over text | `report-spec/src/qr-bill.test.ts` | `report-spec/src/epc-payload.test.ts`, the countries' table by `sepa.test.ts`, the print by `epc-print.test.ts` |
| The validator, on literal texts | `validate-payment-part.test.ts` | `validate-epc-qr-code.test.ts` |
| The editing core: its texts and its amount compiled in the report's scope | `report-core/src/diagnostics/parts.test.ts`, `diagnose.test.ts` | The same two |
| The runtime, on data | `report-runtime/src/lower-payment-part.test.ts`, `qr-bill.test.ts` | `report-runtime/src/lower-epc-qr-code.test.ts` |
| The renderer, on the PDF it produced: the code decoded from the pixels, the text read back | `report-render-pdf/src/qr-bill.test.ts`, `qr-bill-pages.test.ts` | `report-render-pdf/src/epc-qr-code.test.ts`, which also reads the caption, the frame and the quiet zone from the PDF's text, its drawing and its pixels |
| The symbol and what refuses it, decided once for both engines ([0074](../decisions/0074-a-qr-code-and-an-epc-qr-code-are-written-into-a-word-file-and-what-refuses-a-code-stands-below-both-engines.md)) | `report-runtime/src/qr-symbol.test.ts`, its Swiss QR Code's cases | `report-runtime/src/epc-symbol.test.ts` |
| A plain QR code refused where it opens as either's payload, by `paymentHeader`, where it is written, where the data resolves it and in both engines, the header held to what each writer writes ([0099](../decisions/0099-a-plain-qr-code-refuses-content-that-opens-as-a-payment-codes-payload-as-the-standards-write-it-and-common-line-readers-take-it.md)) | `report-spec/src/payment-header.test.ts` and `validate-qr-code.test.ts`, `report-runtime/src/lower.test.ts` and `qr-symbol.test.ts`, and `report-render-docx/src/against-pdf.test.ts` over `MALFORMED`'s `qr-code-swiss-payload`; the writer's payload, `report-runtime/src/qr-bill.test.ts` | The same, over `qr-code-epc-payload`; the writer's payload, `report-runtime/src/lower-epc-qr-code.test.ts`; and the code without a caption drawn and written as uqr's matrix of its payload, as a `qrCode` is, by `report-render-pdf/src/epc-qr-code.test.ts` and `report-render-docx/src/codes.test.ts` |
| The Word writer, on the file it wrote: the code decoded from its picture's pixels | `report-render-docx/src/slip.test.ts`, the slip on its page as the file states it and its Swiss QR Code decoded with the white the slip leaves around it, and `slip-against-pdf.test.ts`, the file's lines and code held to the PDF's ([0075](../decisions/0075-a-qr-bills-slip-is-written-into-a-word-file-on-a-page-of-its-own-and-every-line-of-it-is-shown-to-fit.md)) | `report-render-docx/src/codes.test.ts`, with Austria's frame as a table states it, and `against-pdf.test.ts`, the file's code held to the PDF's |
| A starter, its code decoded by `readCodes` and asking for the total the page prints | The invoice, in `report-render-pdf/src/starters.test.ts` | The euro invoice, in the same file, with the details the code holds read beside it; `report-corpus/src/starters/starters.test.ts` holds its payload to a total recomputed in BigInt; and its six samples, in `report-render-pdf/src/euro-samples.test.ts`, each in its locale |
| The editing core's commands and the warning on SIX's examples | `report-core/src/commands/payment-part.test.ts`, `registry.test.ts`, which reads the commands that may change the bill and the e-invoice from the registry, `replaceDocument` among them, and runs the bill's own on an e-invoice that takes one, and `diagnostics/example-payment-part.test.ts` ([0039](../decisions/0039-a-person-selects-a-reports-qr-bill-and-edits-it-field-by-field-in-either-builder.md)) | The bill's commands keep every EPC QR code; an account is an `updateComponent` |
| The builders | `report-builder-core/src/payment-part.test.ts`, with an IBAN of the other kind taking the reference with it, and `editor.test.ts`, a part the editor has none of refused; the scenarios "select the QR-bill on the canvas, and edit it field by field", "add a QR-bill to a report without one, then delete it and bring it back" and "add a QR-bill and make it pay a QR-IBAN with a QR reference", run by the core, React and Angular; the Studio's `parity.test.tsx`, `journey.test.tsx` and `studio.test.tsx` with the bill selected ([0039](../decisions/0039-a-person-selects-a-reports-qr-bill-and-edits-it-field-by-field-in-either-builder.md)) | `report-builder-core/src/epc-qr-code.test.ts`, and the scenario "insert an EPC payment code, and type its account", run by the core, React and Angular |
| The bill's band clicked, and an IBAN typed in a builder, decoded from the Download PDF's pixels | The browser gate's `apps/studio/scripts/gate-payment-part.mjs`, in each builder at every pass of the journey, in Chromium, where the stylesheet decides what takes a click (0039) | The e-invoice starter's account typed into its e-invoice, the code its final Download PDF draws decoded from its pixels paying the account its embedded XML names (`apps/studio/scripts/gate-e-invoice.mjs`, 0044) |
| An e-invoice edited, and the account it shares with its payment codes | `report-core/src/commands/e-invoice.test.ts` and `registry.test.ts`, which reads the commands that may change it from the registry; `report-builder-core/src/invoice-fields.test.ts`, every term reached by a field, and `e-invoice.test.ts`; the scenarios of `scenario-e-invoice.ts`, run by the core, React and Angular in three languages; the Studio's `parity.test.tsx` and `journey.test.tsx`; and the browser gate's `apps/studio/scripts/gate-e-invoice.mjs`, the XML the final PDF embeds read back after each of its three edits -- the buyer's electronic address, a rate, the IBAN -- and held to the page, no other term of the e-invoice held to what the page prints in its own words ([0044](../decisions/0044-a-person-edits-a-reports-e-invoice-in-either-builder-one-term-a-field-in-groups.md)) | `setPaymentAccount` changes every EPC QR code's account with the e-invoice's |
| The browser entry's Liberation Sans | `report-render-pdf/src/browser.test.ts` | The same, which holds the chunk to loading only for a bill or a captioned code |
| The packed packages | The install gate's `consume.ts` | The same |

**An e-invoice, on its XML and on the PDF/A-3b that embeds it.** The XML
is held where it is written and read back by a parser that is not its
writer, and the page is held to it twice: on the document the runtime
resolved, and on the PDF the renderer drew, against the XML read out of
that PDF
([0027](../decisions/0027-a-report-carries-one-en-16931-invoice-written-from-the-values-its-page-prints.md), [0031](../decisions/0031-an-e-invoice-is-drawn-as-a-pdf-a-3b-that-embeds-its-xml.md)):

| Where | What holds it |
|---|---|
| The rules, over text, and the closed lists | `report-spec/src/en16931.test.ts` |
| The validator, on the block and the report around it | `validate-e-invoice.test.ts` |
| The editing core: the names, and what the page must print | `report-core/src/expressions/e-invoice.test.ts`, `report-core/src/diagnostics/e-invoice.test.ts` |
| The runtime: the totals against a BigInt reading of EN 16931, the lines, the terms, the preview, the XML's bytes and its escaping | `e-invoice-totals.test.ts`, `e-invoice-lines.test.ts`, `e-invoice-terms.test.ts`, `lower-e-invoice.test.ts`, `cii.test.ts`, `xml.test.ts` |
| The renderer, drawing what it knows as a PDF/A-3b: one file, `factur-x.xml`, the runtime's XML byte for byte from two readers, as text/xml, `Alternative`, on `/AF` and in the name tree, dated the document; the XMP's PDF/A-3b and fx properties against the values the transcription gives [S]; the reviewed sRGB profile; and a preview that embeds nothing | `report-render-pdf/src/e-invoice.test.ts`; the browser entry, its profile the base64 copy, in `browser.test.ts` |
| The renderer, refusing what it does not know or the PDF/A cannot hold, an e-invoice's or a PDF/A-2b's -- a CMYK JPEG, an SVG whose numbers could pass its integers or whose nesting its graphics state -- and in every report a JPEG PDFKit would read otherwise than its frame header says, pdfmake never called; drawing every other kind of image in an e-invoice, and a CMYK JPEG in an XRechnung's copy, which is no PDF/A; and what it leaves of PDFKit pinned | `refusals.test.ts`, `assets.test.ts`, `svg-pdfa.test.ts`, `pdfmake.test.ts` |
| The page on the PDF against the XML read out of it, every line, total, head and bank detail, the amounts against BigInt, and two controls watched failing where they differ | `report-render-pdf/src/e-invoice-samples.test.ts` |
| The readers: a PDF's objects with pdf-lib, its images and the soft masks they name among them, its catalog's keys and its name tree's (`catalogKeys`, `nameTreeKeys`), and its digest with every stream inflated, its XMP with saxes, its attachments with PDF.js; and an image of each kind PDFKit embeds, held to the way it embeds it | `report-corpus/src/objects.test.ts`, `xmp.test.ts`, `read-pdf.test.ts`, `image-kinds.test.ts` |
| The images PDFKit decodes before it embeds them, in both entries, as a plain PDF and as an e-invoice: a large PNG with an alpha channel, one interlaced and one with a palette's transparency, each at a size of its own, above a small one with an alpha channel, read with pdf-lib and the file's cross-reference table, each offset held to its object; their widths in the order of their numbers, which PDFKit gives as pdfmake opens them, and the renderer's order itself, which fails without it: the masks numbered, and the images and the masks written, in that order; the wrapper on stand-ins, an image it cannot wrap leaving all to their decodes; and the hazard itself pinned in pdfmake alone, in both builds, to fail when PDFKit orders them ([0035](../decisions/0035-the-renderer-writes-the-images-pdfkit-decodes-in-the-order-pdfmake-opened-them.md)) | `report-render-pdf/src/image-order.test.ts`; the pins in `pdfmake.test.ts` and `browser.test.ts`; on the PDFKit a clean install resolves, the install gate's `scripts/install-fixture/image-order.ts` |
| The samples: their XML against a BigInt computation of their data, and each line, total row, head and bank detail the page resolved to against the XML the same render wrote | `report-corpus/src/starters/e-invoice.test.ts` |
| The XML read by a parser that is not the writer, every term at the path CEN's binding gives it | `report-corpus/src/e-invoice-xml.test.ts`, through `testing/cii.ts` |
| The samples' XML, their PDFs and the variants that carry the first sample's e-invoice on other pages, judged by the tools a receiver runs | The `e-invoice` gate (§10.2) |
| The packed packages | The install gate's `consume.ts`, through `scripts/install-fixture/e-invoice.ts`: an e-invoice validated, resolved to its XML and drawn as a PDF/A-3b, whose bytes `scripts/install-fixture/embedding.ts` reads without a PDF reader -- the XML byte for byte as `factur-x.xml` on the catalog's `/AF` and in the name tree, the relationship, the XMP and the reviewed sRGB profile, at the PDFKit a clean npm install resolves -- and its preview drawn embedding nothing |

**A PDF/A-2b, on the PDF it produced.** What a document is drawn as is
decided once, before pdfmake sees it, and a PDF/A-2b is read back by the
readers that read an e-invoice's PDF/A-3b, every starter that is no
e-invoice against its plain render
([0057](../decisions/0057-a-report-that-is-no-e-invoice-is-drawn-as-a-pdf-a-2b-where-the-host-asks-for-one.md)):

| Where | What holds it |
|---|---|
| The decision: a `pdfa` other than `'2b'` the caller's `RangeError`; a Factur-X, an XRechnung's copy and a preview the runtime labels refused as `unsupported`, naming `eInvoice` or `pageHeader`, and drawn without `pdfa`; an e-invoice it does not know refused alike with and without; a title its XMP cannot hold refused, naming `info.title`; the definition's version 1.7 and subset PDF/A-2b, and a plain one's neither | `report-render-pdf/src/pdfa-check.test.ts` |
| The images a PDF/A-2b cannot hold: a CMYK JPEG in the body and a page region, and an SVG past its integers or its nesting, refused naming the image and the PDF/A-2b, every number read back; the same drawn without `pdfa`, and every other kind of image drawn in one | `assets.test.ts`, `svg-pdfa.test.ts` |
| Every starter that is no e-invoice: PDF 1.7, its XMP part 2 and B, one sRGB output intent byte for byte PDFKit's profile, nothing on `/AF` or in the name tree, no action, form or annotation, and the plain render's pages, faces and fonts; a preview that lacks nothing drawn as its final render; the same bytes twice | `report-render-pdf/src/pdfa-2b.test.ts` |
| The profile, read for a PDF/A alone, and a PDF/A-2b whose profile cannot be read rejected with the file system's error and no PDF; the browser entry's definitions, profile and objects the Node entry's | `pdfmake.test.ts`, `browser.test.ts` |
| Every starter that is no e-invoice, four variant pages on the quotation's, a page of charts among them (0058), and the corpus's two fonts fixtures, judged by veraPDF's PDF/A-2b profile, and two controls refused | The `e-invoice` gate (§10.2) |
| The packed packages | The install gate's `consume.ts`, through `scripts/install-fixture/pdfa.ts`: the quotation drawn as a PDF/A-2b and read with Node alone -- PDF 1.7, no file associated or named, part 2 and B in its XMP, the reviewed sRGB2014 output intent -- and a Factur-X refused as one in `scripts/install-fixture/e-invoice.ts` |

**An SVG asset, at every layer that reads it.** Its rules are report-spec's
alone, and every reader of them is held where it reads them
([0030](../decisions/0030-an-image-asset-may-be-an-svg-of-drawing-elements-alone-cleaned-once-and-refused-at-print-in-any-other-form.md)):

| Where | What holds it |
|---|---|
| The rules: what is kept, removed and refused, the cascade, numbers, paths, the bounds, the hazards | `report-spec/src/svg.test.ts` and its siblings, every drawing read back by saxes against `svg-allow.ts`'s tables and held to the fixed point, over every sample and a thousand seeded mutations |
| The format's media type | `validate-declarations.test.ts` |
| The runtime: an answer past `MAX_SVG_BYTES` refused before its bytes are read | `report-runtime/src/lower.test.ts` |
| The renderer, on the PDF it produced: no image, a clip of the box with the drawing's paths and colours in it, `contain`'s proportions, nothing past the box by the pixels, a page header's drawing on every page, the budget at its bound and past it | `report-render-pdf/src/svg.test.ts` |
| The renderer, against an SVG never cleaned, and each guard without the one before it | `report-render-pdf/src/svg-threats.test.ts`, and `browser.test.ts` in the browser build |
| Every drawing the cleaner accepts, through the converter's throwing callbacks; the worst the bounds accept, to sixteen times a starter page's time to draw; the converter's colour names | `report-render-pdf/src/svg-converter.test.ts` |
| In an e-invoice: each drawing the defect was measured on, and those found beside it, drawn with no integer in its PDF/A past the range, read from every object and content stream, or refused before pdfmake runs; the same drawn in a report that is no e-invoice; an image in a page region, and each image of an asset in its own box; the bound at least every number each PDF writes, and where it passes 10^8 within twice the largest, four times for a gradient in the box of a curve whose control points reach past it; the corpus's drawing at every bound drawn in its side and refused a hundredth smaller; the extent of drawings worked out by hand, over every box inside a curve's and with the points the converter draws an outline with; a gradient refused in every report where a box inside its shape's would take it past `MAX_SVG_COORDINATE`; the exporter samples' groups and nesting; the reader of a PDF's numbers | `report-render-pdf/src/svg-pdfa.test.ts`, `report-spec/src/svg-extent.test.ts`, `report-spec/src/svg-path.test.ts`, `report-spec/src/svg.test.ts`, `report-corpus/src/numbers.test.ts`; veraPDF in the `e-invoice` gate |
| The converter as pdfmake 0.3.11 vendors it: the file it opens, the link it writes, xmldoc's copy, its warnings, its clip, its groups | `report-render-pdf/src/pdfmake.test.ts` |
| The reader of paths, clips and masks, the drawings found, the ink around them | `report-corpus/src/read-pdf.test.ts`, `drawings.test.ts`, `check-ink.test.ts` |
| The packed packages | The install gate's `consume.ts`: a saved drawing cleaned, printed with no image in the PDF and its disc and its box's clip in the page's drawing, and refused as it was saved |

**A chart, from its block to its PDF.** What it prints is the runtime's,
held there (0055); how it is drawn is the renderer's, and every reader of
what the renderer drew is held where it reads it [0058](../decisions/0058-the-renderer-lays-a-chart-out-with-apache-echarts-and-prints-its-marks-and-its-words-where-echarts-placed-them.md):

| Where | What holds it |
|---|---|
| The admission: ECharts and zrender at one version, by their licence files' digests, for the renderer alone, a route behind the renderer and a package's own tslib among the cases | `scripts/dependency-licences.test.mjs` |
| The measurer: a word in pdfmake's width, in both entries; `国` in its face's line; a font not handed, a canvas and an image refused; the platform put back; nothing of the widths kept; a face known by its bytes | `report-render-pdf/src/engine.test.ts`, `fonts.test.ts`, `chart-faces.test.ts`, `chart-measure.test.ts` |
| What the drawing leans on in ECharts 6.1.0 and zrender 6.1.0: the probe, the cache, no canvas, the pie's label layout, the snapped gridlines | `report-render-pdf/src/echarts.test.ts` |
| The option: the ticks' places, exact; each bar on zero; each slice its exact share; every word by index; every colour named; nothing wrapped, cut, hidden or turned | `report-render-pdf/src/chart-option.test.ts` |
| The SVG ECharts writes, held, its words read back, and a pie's arcs on its own circle | `report-render-pdf/src/chart-svg.test.ts`, `chart-arcs.test.ts` |
| The layout and its refusals, over fixed charts and seeded ones; a second zrender refused | `report-render-pdf/src/chart-draw.test.ts`, `chart-held.test.ts` |
| What is refused before anything is laid out; a render's charts weighed together and refused past `MAX_CHART_DRAWING`, at the bound and one unit past it; and pdfmake's extra layouts for kept headings, which the bound does not count | `report-render-pdf/src/charts.test.ts` |
| The chart in the document: its words after its marks, at a page's foot, in a column, a section and a keep-together block, the same bytes twice and in another process; pdfmake's detached nodes; a heading left behind by a block that prints no text | `report-render-pdf/src/chart-content.test.ts`, `pdfmake.test.ts`, `flow.test.ts` |
| The browser entry: ECharts loaded for the first chart with marks and for no other document, and the Node entry's objects drawn | `report-render-pdf/src/browser.test.ts` |
| The browser entry bundled: one ECharts and one zrender, in the chunk it imports dynamically alone, and d3's licence among its notices | `apps/studio/src/notices.test.ts` |
| On the PDF: every chart fixture judged by the corpus's checks, each refusal by its own message, and the corpus's copies of the renderer's constants held to its own | `report-render-pdf/src/corpus.test.ts` |
| The check, on real renders and on reads doctored to show each fault; the walk that places charts and SVG images; the reader's subpaths and curves | `report-corpus/src/check-charts.test.ts`, `drawings.test.ts`, `fixture.test.ts`, `read-pdf.test.ts`, `curves.test.ts` |
| A chart's marks inside a PDF/A-3b, judged by veraPDF and Mustang, and inside a PDF/A-2b, judged by veraPDF's PDF/A-2b profile | The `e-invoice` gate's `variant-charts.pdf` and `pdfa-2b-charts.pdf` (§10.2), once its record holds them, and `scripts/e-invoice/pdfa-2b.test.mjs`, which holds the second to drawing what the first draws |
| The packed packages: the getting-started guide's quotation with a bar chart of its lines, compiled and run in Node and bundled for a browser | The install gate's `scripts/install-fixture/chart.ts` and the guide |

**A font's bytes, read once, and held to the reader at print.** The
reader is report-spec's alone, and fontkit, which PDFKit prints with, is
held to it on the faces the renderer ships ([0040](../decisions/0040-a-font-is-read-by-report-specs-own-reader-which-says-what-it-may-be-embedded-as-and-which-characters-it-draws.md)):

| Where | What holds it |
|---|---|
| The reader, on fonts made in code: each format, kind and fsType value accepted or refused as the specification and this decision read them, each table's fields and bounds, the character map in formats 4 and 12 as fontkit takes and reads it, the names and the encodings fontkit decodes them in, the outlines' structure, each recorded length as fontkit reads it, the variation sequences and vertical metrics fontkit reads, the horizontal header's line, the bounds at themselves and one past, nothing the font chose in a refusal, every prefix refused and 9,000 seeded corruptions read or refused without a throw | `report-spec/src/font.test.ts`, `font-cmap.test.ts`, `font-names.test.ts` |
| The runtime: the reader, its codes and its bounds handed on as report-spec's own | `report-runtime/src/fonts.test.ts` |
| The renderer: Roboto's and Liberation Sans's faces read to the values measured from their files, the line constants their own lines, fontkit mapping every code point as the reader does, every recorded length of the tables the reader reads refused or drawn by fontkit glyph for glyph alike, and seeded corruptions the reader accepts embedded by PDFKit, mapped and named alike; glyphs.ts's map the reader's on a face whose maps disagree; the glyph check, unchanged, on the reader | `report-render-pdf/src/fonts.test.ts`, `glyphs.test.ts` |
| The lines a paragraph prints in, said without rendering ([0121](../decisions/0121-the-lines-a-paragraph-prints-in-are-said-without-rendering-by-the-renderers-rule-and-measured-in-a-browser-as-the-pdf-is.md)): every text pdfmake laid out of the corpus's fixtures, of every starter in every language and of random paragraphs, broken where it broke it and each word where it placed it; random paragraphs' lines read back from the PDF; and every width the rule asks for the number PDFKit gives, on a canvas in Chromium, Firefox and WebKit | `report-render-pdf/src/lines.test.ts`, `lines-in-browsers.test.ts` |
| Where each paragraph stands and how it is set, said beside the boxes ([0122](../decisions/0122-a-render-says-where-each-paragraph-stands-and-how-it-is-set-and-hands-over-the-faces-it-prints-in.md)): over the corpus and every starter in every language, its words broken in the width said and measured in the faces handed over standing on the PDF where PDF.js reads them | `report-render-pdf/src/texts.test.ts` |
| A text written on the paper ([0123](../decisions/0123-a-text-is-written-on-the-previews-paper-where-it-prints-in-the-lines-and-the-face-of-the-print.md)): in each builder in Chromium, its words within half a pixel of the PDF's before, and its lines the new PDF's after; when it opens, what it writes, when it goes and each reason it does not open; and the sentence in its lines | The browser gate's `apps/studio/scripts/gate-on-paper.mjs`; `apps/studio/src/preview/on-paper.test.tsx`, `writable.test.ts`; `report-builder-core/src/sentence-lines.test.ts`, `report-builder-react/src/sentence.test.tsx` |
| A host's fonts, mapped and embedded ([0043](../decisions/0043-a-report-maps-its-font-tokens-to-fonts-the-host-approved-pinned-by-digest-and-the-renderer-embeds-them.md)): the format's map held to its references and its faces; the runtime's resolution and its refusals; on the PDF, Latin, Greek and Cyrillic in Liberation Serif and Mono, every run held to its face's PostScript name, the text verbatim, the fonts embedded; text with no token and a table in a mapped sans, and the slip in Liberation Sans, read from the PDF; each render in the bytes it was handed; a character the face lacks, a page field's digits, a face not mapped, a script but Latin, Greek and Cyrillic, a bidirectional control and a font the reader refuses each refused; a face's own line held to the body, a run's in its own face, a table's cells by the one walk it is built from, and each line's least height to the face it prints in, a face whose line the reader refuses refused; a face PDFKit would draw as another -- of another face's PostScript name, in any record, with other bytes, or of `null` or a prototype's name -- refused, and one of the renderer's own bytes printed as the renderer's; a style's size held to the format's; two renders of one face at once, and no face left in pdfmake's virtual files; the layout tables stripped on the render's path, a `morx` that hung fontkit and a GSUB it threw on rendered, fontkit's version pinned; the printed blocks held to fontkit's Unicode data, and every character Roboto maps printed; a font's outlines bounded together; the browser entry embedding a host font the Node entry does; a host-font PDF/A-3b accepted by veraPDF and Mustang | `report-corpus/src/fixtures/host-fonts.ts`, `report-render-pdf/src/corpus.test.ts`, `host-fonts.test.ts`, `face-identity.test.ts`, `tables.test.ts`, `refusals.test.ts`, `strip-layout.test.ts`, `scripts.test.ts`, `browser.test.ts`; `report-runtime/src/lower-fonts.test.ts`; `report-spec/src/font-map.test.ts`, `font-scripts.test.ts`, `font.test.ts`; the `e-invoice` gate's `variant-host-fonts.pdf` |
| The packed packages | The install gate's `scripts/install-fixture/fonts.ts`: the runtime's reader report-spec's, the packed renderer's Liberation Sans read to its values, and a restricted copy and a collection refused by their codes; and a report mapping the packed Liberation Sans rendered, that face, subset, the one font its PDF embeds, and a copy of it of one metric changed refused |

**A value Intl formats, in every face the product ships.** Every narrow
no-break space Intl writes prints as a no-break space, decided once in the
runtime, and both engines print the runtime's text ([0092](../decisions/0092-every-narrow-no-break-space-intl-writes-into-a-formatted-value-prints-as-a-no-break-space.md)):

| Where | What holds it |
|---|---|
| The runtime: a French number, amount and percentage of a thousand or more parted by U+00A0; a number, an amount and a date and time of each style in seven locales, French, English and Swiss German among them, the engine's own text but for U+202F; a date, and a date and time, where an engine writes U+202F -- Russian's and en-US's, read from the engine -- stood in for by `formatToParts`; a U+202F a field holds kept under a text format or none, and one the author wrote in a literal run | `report-runtime/src/format.test.ts`, `report-runtime/src/lower.test.ts` |
| The renderer, on the PDF it produced: an fr-FR amount alone in Roboto, the face's /ToUnicode map holding U+00A0 and no other space, which PDF.js's text cannot tell, read by the corpus's `readPdfObjects`; the same amount after words that leave it no room on their line, in a column, moved to the next line whole, where U+0020 between its thousands would cut it; the French euro sample at ten times its quantities, on one page in Roboto, each amount and total as the reference computes it and Intl groups it for fr-FR, and its code asking for the total printed; a U+202F the data typed still refused, naming it | `report-render-pdf/src/grouping.test.ts`, `report-render-pdf/src/euro-samples.test.ts`, `report-render-pdf/src/glyphs.test.ts` |
| The renderer, on the PDF it produced: a sentence whose date is missing, by each answer a text may give, and with its date; the flat handover that names no floor, its address alone; and the invoice whose period has no end, refused ([0113](../decisions/0113-a-text-says-what-prints-when-a-value-it-reads-is-missing-and-one-that-does-not-is-warned-of.md)) | `report-render-pdf/src/when-missing.test.ts` |
| The reader of a font's map: a no-break space and a space two characters of it where PDF.js reads both as U+0020, each form of a CMap read, and a map it cannot read whole refused | `report-corpus/src/objects.test.ts` |
| The Word writer, on the file it wrote: the same document, held to its expectation, its thousands parted by U+00A0 and no U+202F in it | `report-render-docx/src/text.test.ts` |
| In Chromium, whose ICU groups fr-CH with U+202F: the invoice carried into French by a turn by hand, its French heading on the Preview's paper, and its total, a thousand francs or more, its thousands grouped | The browser gate's `apps/studio/scripts/gate-translate.mjs` |
| The packed runtime: an fr-CH amount held to Intl's text with U+00A0 for every U+202F | The install gate's `scripts/install-fixture/languages.ts` |

**A run set below or above the line, from the format to the PDF.** The
geometry is stated once, in the runtime's document, and held to what
pdfmake draws on the PDF; whether such a run could stand alone on a line
is read from pdfmake's own words, never decided again
([0061](../decisions/0061-a-paragraphs-run-may-be-set-below-or-above-the-line-in-any-character-its-face-draws-and-prints-only-beside-a-run-on-the-line.md)):

| Where | What holds it |
|---|---|
| The format: each kind that takes a baseline, in every place a paragraph stands, in the hash; a page counter's refused, and every place that is not a paragraph's refused as `misplaced-baseline` | `report-spec/src/validate-baseline.test.ts`, and the code's case in `validate.test.ts` |
| A relabel, and an edit as one undo step | `report-forms/src/review.test.ts`; `report-core/src/session.test.ts` |
| The runtime: the baseline carried, no key where none is set, the geometry and report-spec's names; a translation's text at the run's baseline, and a word so set that the language lacks refused as `word-missing` (0063) | `report-runtime/src/lower.test.ts`, `languages.test.ts` |
| The renderer, on the PDF it produced: the size and the move in Roboto and Liberation Serif, a wrapped paragraph overlapping no other line, a line that holds a lowered run given room below for a raised run on the next and every other line its face's, page 1's own header's runs drawn and refused as the body's and page 1's body below its lowered line's room (0060), a translated word at its run's baseline (0063), and each refusal naming its block | `report-render-pdf/src/shifted.test.ts`; the least height, `bounds.test.ts`; pdfmake's words where the renderer reads them, `pdfmake.test.ts` |
| The reader: a run so set read into its line, a charge after its count among them, and one read so that the document does not set failed, over every fixture; page 1 held to its own header's runs, and every later page to the page header's (0060) | `report-corpus/src/lines.test.ts`, `check-text.test.ts`; `SHIFTED_FIXTURES` and every other fixture through `report-render-pdf/src/corpus.test.ts` |
| The builders: what is selected in a sentence set and taken back, a value or a run whole, the join and the action; each group and its buttons; the scenarios in both builders | `report-builder-core/src/baselines.test.ts`, `properties.test.ts`, `scenario-baselines.ts`'s scenarios run by each builder |
| The packed packages | The install gate's `scripts/install-fixture/shifted.ts`, through the packed runtime, renderer and editor, and `structure.ts`, the buttons both builders draw on a server |

**A signing place, where the PDF drew it.** The place the renderer
reports is read from the pages pdfmake drew, and every place it reports
is held to the PDF it returned, never to the content it handed pdfmake
([0071](../decisions/0071-a-report-marks-where-each-signer-signs-and-dates-and-the-renderer-says-where-each-place-landed-on-the-pdf-it-drew.md)):

| Where | What holds it |
|---|---|
| The format: a signer a field key and a mark of the two, each side at least `MIN_SIGNING_PLACE`, a caption of text, fields and parameters, `too-many` past `MAX_SIGNING_PLACES` counted through containers, `misplaced-signing-place` in each page region, `signing-place-in-e-invoice`; its caption among a translation's words | `report-spec/src/validate-signing-place.test.ts`, the codes' cases in `validate.test.ts`, `words.test.ts`, `walk.test.ts` |
| The core and the builders: the caption's readers in `READERS`; its default valid, offered in the palette since 0094; one box in the design view; the outline's words in three languages | `report-core/src/diagnostics/parts.test.ts`; `report-builder-core/src/palette.test.ts`, `geometry.test.ts`, `outline.test.ts` |
| The runtime: its block, the signer named in a final render alone | `report-runtime/src/lower-signing-place.test.ts` |
| A caption that prints nothing, by report-spec's `blankText` -- white space and default-ignorable code points alone -- refused as `blank-caption` where it is written in literal runs alone and where a final render's values leave it so, a preview's printed, and as `unsupported` by the renderer where a place names its signer; a caption that reads a value taken where it is written; a translation refused as `blank-translation` by the same rule; a new place's word, in each language a report is written in, valid, and a caption emptied on its field refused in the validator's sentence ([0100](../decisions/0100-a-signing-places-caption-prints-words-and-one-of-white-space-alone-is-refused-where-it-is-written-and-where-a-final-render-reads-it-so.md)) | `report-spec/src/validate-signing-place.test.ts`, `validate-translations.test.ts` and the codes' cases in `validate.test.ts`; `report-runtime/src/lower-signing-place.test.ts`; `report-render-pdf/src/signing-places.test.ts`, and `scripts.test.ts` for every default-ignorable code point a report prints laid out by fontkit as a space of no width; `report-builder-core/src/signing-place-fields.test.ts`, `outline.test.ts` |
| pdfmake as the renderer pins it: every node of an unbreakable block reported at the block's start and a moved one's page corrected for a text line with an id alone, which the renderer does not read; the pages it hands PDFKit's document holding each vector where it is drawn, its own properties kept, in a block moved whole too, which it does | `report-render-pdf/src/pdfmake.test.ts` |
| The renderer, on the PDF it produced: a place on page 1 at the body's top, one line and nine lines down, its box stated in the test to within half a millionth of a point and its rule held on the PDF within 0.01 pt; pushed whole to page 2, second in a moved keep-together block, in three columns of one, inside a filled section, after a table over pages, under page 1's own header, on a landscape page; the page's size against the MediaBox PDF.js reads, upright and turned; the bytes `renderPdf`'s and the digest their SHA-256; a preview's and a document's with no place none, the preview's bytes the final render's; wider than its column, taller than the body, malformed, its signer no field key, two of one id, in a page footer and beside either e-invoice refused; the pages pdfmake hands over read by page, then top, then left, and a rule found nowhere or twice, drawn otherwise than a place's, or no pages, refused; `renderPdf` reading no place and `renderPdfWithPlaces` refusing where it cannot, in either entry; the browser entry's places the Node entry's | `report-render-pdf/src/signing-places.test.ts`, each place held by the corpus's `placeProblems` and `verify`; `places.test.ts`; `browser.test.ts` |
| The checks themselves: a box moved by one point, a rule too short or too long, a caption missing or elsewhere, a room drawn in, a fill under the whole room painted before the rule admitted and one over part of it, stroked or painted after it refused, a page of another size, a count or an order that differs, each found on PDFs typed by hand | `report-corpus/src/check-places.test.ts`; the expectation, `fixture.test.ts` |
| The Word writer: a place refused as `unsupported`, naming it, in the body and in a column of a kept block, before what follows it | `report-render-docx/src/refusals.test.ts`; `report-corpus/src/check-docx.test.ts` for `wordRefusal` |
| The packed packages | The install gate's `scripts/install-fixture/signing-places.ts`: a lease validated and one in the page footer refused, its final render through `renderPdfWithPlaces` the bytes `renderPdf` draws, named by the SHA-256 Node computes, both places on page 1 side by side, and its preview none |

**Where each component landed, and the click that selects it.** The boxes
the renderer reports are read from the pages pdfmake drew, held to the
PDF it returned, and the Preview selects and outlines by them
([0102](../decisions/0102-a-click-on-the-previews-paper-selects-what-printed-there-and-the-paper-outlines-the-selection-where-the-renderer-says-each-component-landed.md)):

| Where | What holds it |
|---|---|
| The runtime: every block names its component, in every region and container, an image by its component and not its asset; a table's columns the report's | `report-runtime/src/lower.test.ts`, `lower-table.test.ts` |
| pdfmake as the renderer pins it: a run's own property copied onto every word, kept on a line moved whole and on a header repeated, an image's and an SVG's kept on its item | `report-render-pdf/src/pdfmake.test.ts`, "what a box is read from" |
| The renderer: what is marked and what is not; each subject's box a page, a vector's with half its stroke, an image by the box it covers; an item it cannot measure refused; `boxAt`'s smallest, then deepest, box; either entry refusing pages it was handed none of | `report-render-pdf/src/boxes.test.ts` |
| The renderer, on the PDF it produced: every document of the corpus and every starter and sample, preview and final, the very bytes `renderPdf` draws, every run in a box on its page and the runtime's own words in none; a click at a run selecting what printed it, three deep, moved whole to page 2, in the page header of every page, by a table's column and on the slip | `report-render-pdf/src/boxes-drawn.test.ts` |
| The check itself: a run in no box, its box on another page, a middle past `BOX_TOLERANCE`, a box past the last page, of no size or past its paper, the runtime's own words inside a box | `report-corpus/src/check-boxes.test.ts` |
| The Studio: a click's pick and its play, a text selection's end left to the text, the marks of a selection on every page, both by the boxes of the PDF on the paper; on the invoice through the real pipeline, the builder's selection and its marks; the mark's one rule | `apps/studio/src/preview/pdf-view.test.tsx`, `click-select.test.tsx`, `src/styles.test.tsx` |
| A real pointer's click on the invoice's paper, in each builder | The browser gate's `apps/studio/scripts/gate-preview-select.mjs`, in each builder at every pass of the journey, in Chromium: the innermost component, a table's column and the slip clicked at the middle of the box the renderer under Node reports, each one's outline row selected and its mark there within a pixel, and a row selected in the outline marked too |
| The packed packages | The install gate's `scripts/install-fixture/boxes.ts`: a letter's final render through `renderPdfWithBoxes` the bytes `renderPdf` draws, its heading inside its section one level down, `boxAt` selecting it at its middle and nothing in the page's corner |

**The insert menu.** Every kind in one group, and the menu out of the way
once it has done its work ([0109](../decisions/0109-what-a-person-inserts-stands-in-a-menu-of-four-groups-behind-one-button-in-the-outline-panes-header.md)):

| Where | What holds it |
|---|---|
| The core: each kind once, the groups named in every language, closed by a place chosen, a drop, a drag let go of and another selection, open while an image is added; the arrows round and to its ends | `report-builder-core/src/insert-menu.test.ts` |
| Each builder: opened with the arrow, walked, given back on Escape, closed as the keyboard leaves it, and dragged out of with the menu still there | `report-builder-react/src/keyboard.test.tsx`, `report-builder-react/src/pointer.test.tsx`, `report-builder-angular/src/keyboard.test.ts`, `report-builder-angular/src/pointer.test.ts`; the scenarios that insert, in both |
| The packed packages, drawn on a server with the menu open | The install gate's `scripts/install-fixture/structure.ts` |
| A real pointer dragging an item onto a row under the menu, the contrast and targets of the open menu, and the two builders' trees with it open | The browser gate's `apps/studio/scripts/gate-interactions.mjs` and `gate-parity.mjs` |

**What a row of the outline is.** Its kind, seen, heard and looked up, and
one line for each ([0110](../decisions/0110-an-outline-row-shows-its-kind-by-the-insert-menus-icon-on-one-line-and-the-preview-says-whether-it-is-up-to-date.md)):

| Where | What holds it |
|---|---|
| The core: an icon a kind and no two alike, the kind in words where the label does not name it, a title that holds a cut text whole | `report-builder-core/src/outline.test.ts`, `insert-menu.test.ts` |
| A part's name ([0126](../decisions/0126-a-part-of-a-report-may-have-a-name-a-person-calls-it-by-which-prints-nowhere.md)): held by the format on every kind and printed nowhere, reaching no payer, what the editor calls the part by, and typed in both builders | `report-spec/src/validate-name.test.ts`, `report-core/src/reach.test.ts`, `report-builder-core/src/outline.test.ts`, `scenario-names.ts` |
| A page's parts and what each asks ([0132](../decisions/0132-a-page-is-asked-about-part-by-part-each-part-worked-out-from-the-outline-and-each-question-a-field-it-already-has.md)): their order, a named component, a stack, a line and a heading with what it leads one part each, every problem on one of them, the fields asked by kind, and a column hidden and shown again | `report-builder-core/src/questions.test.ts`, `table-columns.test.ts` |
| The Studio's first view ([0133](../decisions/0133-the-studio-opens-on-the-parts-of-the-page-by-their-names-and-asks-each-what-an-office-would-change.md)): the parts by name with what each says, one opened from the list and from the page, words taken as they are typed and one undo a visit, a column left out, what a missing value prints, and the builder on what was selected | `apps/studio/src/questions/questions.test.tsx`; in Chromium, measured at every pass and done with real keys and a real pointer, held to the Download PDF's text, `apps/studio/scripts/gate-questions.mjs` |
| An account and a picture asked beside the page ([0135](../decisions/0135-an-account-typed-beside-the-page-counts-once-it-was-read-under-the-old-one-and-a-picture-is-exchanged-where-it-stands.md)): an account wrong in a person's words, unfinished only once it is left, its bank's BIC with it, nothing changed until it is taken, one that waits said to wait, the code, the e-invoice and the lines that print it changed as one, and a picture exchanged and stepped in one undo step each | `report-builder-core/src/payment-places.test.ts`, `payment-question.test.ts`, `payment-part.test.ts`, `image-size.test.ts`, `apps/studio/src/questions/payment.test.tsx`; in Chromium, the new account decoded from the QR code of the Download PDF, on the euro invoice beside the line that prints it, and a logo exchanged through the file chooser, `apps/studio/scripts/gate-questions.mjs` |
| The page worked on where it is printed ([0136](../decisions/0136-the-page-is-worked-on-where-it-is-printed-in-blocks-a-reader-sees-with-the-same-acts-in-the-list-beside-it.md)): blocks and places, white that stays, something new, a picture, a move and a removal in one undo step each; where a place is seen and a bar that covers nothing; a hand that shakes moves nothing | `report-builder-core/src/page-blocks.test.ts`, `apps/studio/src/preview/page-places.test.ts`, `apps/studio/src/questions/arranging.test.tsx`; in Chromium, with a real mouse and real keys, read from the Download PDF, `apps/studio/scripts/gate-arranging.mjs` |
| A whole page in another family or size ([0147](../decisions/0147-all-text-of-a-report-prints-at-one-per-cent-of-its-sizes.md), [0148](../decisions/0148-a-page-is-written-in-another-family-or-size-by-one-press-its-tables-columns-fitted-to-what-the-renderer-says-their-words-need.md)): every size on the PDF and in the Word file; every starter through every family, there and back; a column as narrow as is said, and a tenth of a point under it | `report-render-docx/src/text-percent.test.ts`, `apps/studio/src/faces/families.test.ts`, `report-render-pdf/src/column-needs.test.ts`, `report-builder-core/src/page-letters.test.ts`, `apps/studio/src/questions/whole-page.test.tsx`; in Chromium, `apps/studio/scripts/gate-questions.mjs` |
| The trust boundaries the security review named ([0149](../decisions/0149-the-trust-boundaries-the-security-review-named-are-held-in-code.md)): the model's user part held to report-ai's form, accounts withheld again, a PNG inflated at keep and add, asset bytes held to their digest, a draft's savedBy covered, places named by their digest | `report-ai/src/held-user.test.ts`, `report-ai/src/change/withheld.test.ts`, `report-spec/src/png-data.test.ts`, `report-runtime/src/lower.test.ts`, `report-server/src/file-store.test.ts`, `report-server/src/model-route.test.ts`, `report-signing/src/envelope-definition.test.ts` |
| What a second reading of it left ([0150](../decisions/0150-a-page-on-the-servers-own-origin-is-no-other-site-and-what-a-second-reading-of-the-review-left-is-held.md)): a save from a page at the server's own address, another site's refused; preflights counted apart; no link followed under the store's root; assets counted and measured before any is decoded; a token's file others can read not used | `report-server/src/cors.test.ts`, `report-server/src/file-store.test.ts`, `report-mcp/src/render.test.ts`, `report-mcp/src/main.test.ts` |
| A whole page in a TrueType file of one's own ([0151](../decisions/0151-a-page-is-written-in-a-truetype-file-of-ones-own-read-as-the-renderer-reads-it-tried-once-and-named-yours.md)): read as `readFont` reads it, one file for every face it is not, a missing character tried before the page is written, named yours, and brought back by another family or Undo | `apps/studio/src/faces/own-font.test.ts`, `apps/studio/src/faces/families.test.ts`, `apps/studio/src/questions/whole-page.test.tsx`; in Chromium, `apps/studio/scripts/gate-questions.mjs` |
| A text in a font from the list beside the page ([0152](../decisions/0152-a-text-is-written-in-a-font-from-the-list-beside-the-page-and-one-that-names-none-follows-the-page.md)): adding a file leaves the page; a closed line opened only when tapped; a listed font on that text alone; the same file on a second text; back to the page | `packages/report-spec/src/font-map.test.ts`, `packages/report-builder-core/src/page-block-font.test.ts`, `packages/report-render-pdf/src/host-fonts.test.ts`, `packages/report-render-docx/src/fonts.test.ts`, `apps/studio/src/questions/whole-page.test.tsx`, `apps/studio/src/questions/block-font.test.tsx`; in Chromium, `apps/studio/scripts/gate-questions.mjs` |
| The head and the foot of every page in Anpassen ([0153](../decisions/0153-the-head-and-the-foot-of-every-page-are-filled-and-moved-in-anpassen.md)): listed even where empty; text, a picture, a line and a page number offered, what prints once grey; a part moved within its head or foot; page 1 as every page, its own, or nothing; a part taken onto every page; a billed last page leaving its foot | `report-builder-core/src/page-running.test.ts`, `apps/studio/src/questions/running.test.tsx`, `apps/studio/src/questions/arranging.test.tsx` |
| The logo already on the letter paper ([0155](../decisions/0155-the-logo-asks-whether-it-is-already-on-the-letter-paper-and-the-preview-offers-a-mail-pdf-and-a-letter-paper-pdf.md)): asked on the logo, No or Yes; Yes marks the preview; the letter-paper PDF without the sender, the address where it was; the mail PDF with both; Word the mail print's | `apps/studio/src/preview/letter-paper.test.ts`, `apps/studio/src/questions/letter-paper.test.tsx`; in Chromium, `apps/studio/scripts/gate-letter-paper.mjs` |
| How one text is written ([0145](../decisions/0145-how-one-text-is-written-is-asked-under-its-words-and-changes-that-text-alone.md)): that text alone, in one undo step, its style shared, made and gone; on the PDF and in the Word file, with every other text as it was; pressed again and again on the page, typed, by the keys, and for all lines of a part | `report-builder-core/src/page-font.test.ts`, `apps/studio/src/preview/printed-font.test.ts`, `apps/studio/src/questions/font.test.tsx`, `apps/studio/src/questions/colours.test.ts`; in Chromium, the size on the PDF that is saved, `apps/studio/scripts/gate-questions.mjs` |
| A file saved right after an edit ([0143](../decisions/0143-a-press-on-a-download-saves-the-print-of-what-is-written.md)): the print on its way and not the one before it, once, whichever file; forgotten where the report does not print; the firm's demo alike | `apps/studio/src/preview/save-link.test.tsx`, `apps/studio/src/preview/pdf-view.test.tsx`, `apps/demo/src/demo.test.tsx`, `apps/studio/scripts/gate-questions.mjs` |
| A number typed with a decimal comma ([0142](../decisions/0142-a-number-in-the-properties-is-typed-in-a-text-box-since-some-browsers-take-the-comma-out-of-a-number-box.md)): taken as typed in both builders, a word refused and kept with the reason; the width it gives, on the PDF Chromium draws | `report-builder-core/src/scenarios.ts`, `apps/studio/scripts/gate-signing-place.mjs` |
| The white between two parts ([0137](../decisions/0137-the-space-between-two-parts-is-one-measure-drawn-on-the-page-and-typed-in-millimetres.md)): one measure across spacers and regions, set in one undo step; the number held to what every starter prints; where it is on the paper and when the page is full; typed, drawn and given back | `report-builder-core/src/page-whites.test.ts`, `apps/studio/src/preview/printed-whites.test.ts`, `apps/studio/src/preview/white-bands.test.ts`, `apps/studio/src/questions/arranging.test.tsx`; in Chromium, the place on the Download PDF held to the number that was said, `apps/studio/scripts/gate-arranging.mjs` |
| Parts beside each other ([0138](../decisions/0138-two-parts-stand-beside-each-other-in-a-row-somebody-pulls-together-and-one-at-the-right-is-in-a-row-with-room-before-it.md)): put in a row, swapped, taken out, refused; the edge and its bounds; left, middle and right; where they print, in the PDF and in the Word file | `report-builder-core/src/page-rows.test.ts`, `apps/studio/src/preview/printed-rows.test.ts`, `apps/studio/src/preview/sides.test.ts`, `apps/studio/src/questions/arranging.test.tsx`; in Chromium, `apps/studio/scripts/gate-arranging.mjs` |
| An address in an envelope's window ([0141](../decisions/0141-an-address-stands-in-an-envelopes-window-whatever-is-over-it-chosen-by-its-side-and-by-no-millimetre.md)): the measures, at one height whatever stands over it, alone in what the window may show, refused where there is no room; asked of the address alone, and what the page may no longer do | `report-spec/src/envelope-window.test.ts`, `report-runtime/src/address-window.test.ts`, `envelope-window.test.ts` of both writers, the corpus's `check-window.ts` and `check-docx-window.ts`, `report-builder-core/src/page-window.test.ts`, `apps/studio/src/questions/window.test.tsx`, and every template for each of its customers, `apps/studio/src/preview/printed-window.test.ts`; in Chromium, `apps/studio/scripts/gate-window.mjs` |
| What is put on the page ([0139](../decisions/0139-a-code-a-chart-a-further-table-and-a-new-page-are-put-on-the-page-each-beginning-as-one-that-prints-and-asked-for-in-an-offices-words.md)): what a place offers and why not the rest, no empty page, a further table, a chart that prints for the rows there are, and what each asks | `report-builder-core/src/page-kinds.test.ts`, `apps/studio/src/questions/inserting.test.tsx`, `apps/studio/src/preview/printed-kinds.test.ts`; in Chromium, `apps/studio/scripts/gate-inserting.mjs` |
| Each builder: a text's row described by its kind | The scenarios, in both |
| The packed packages, drawn on a server | The install gate's `scripts/install-fixture/structure.ts`: each row's icon and title, and each item's icon |
| Every row one line high, in both builders at every pass | The browser gate's `apps/studio/scripts/gate-interactions.mjs` |

**The page edited on itself.** Whose words open and which edges can be
drawn, and that what comes of it prints ([0108](../decisions/0108-a-texts-words-are-typed-and-a-width-is-drawn-in-the-design-view-through-the-properties-own-fields.md)):

| Where | What holds it |
|---|---|
| The core: the words of each kind and what stands between them, in the language edited, refused where there are none; the edges of a table's and a layout's columns, of an image and a code, each going where it is drawn, the page laid out so, one step at the end and none before | `report-builder-core/src/writing.test.ts`, `report-builder-core/src/widths.test.ts` |
| Each builder: a double click, F2, Ctrl+Enter, Escape, the words left for another control and for nothing, one refused, and a pointer's drag | `report-builder-react/src/on-page.test.tsx`, `report-builder-angular/src/on-page.test.ts`; the scenarios in both |
| A real mouse, the contrast of what is open, and the printed PDF | The browser gate's `apps/studio/scripts/gate-on-page.mjs`, in each builder: a text written on the page and a column drawn, each Download PDF and Download Word held to the document resolved under Node, and undone |

**A text's words and values, typed as one sentence.** That the string is the
runs it came from, and that what a browser does to an element it edits is
read as what a person typed ([0118](../decisions/0118-a-texts-words-and-the-values-among-them-are-typed-as-one-sentence-a-value-one-character-of-it.md)):

| Where | What holds it |
|---|---|
| The core: runs to a string and back, values moved, repeated and gone, words set off the line kept so, two runs written apart left two; what Ctrl+Z gives back, a paste of a value and of anything else, a key beside a value, the pieces drawn | `report-builder-core/src/sentence.test.ts`, `sentence-draft.test.ts` |
| Each builder: what a browser leaves in the element, Enter, the clipboard, an input method, a state that changes meanwhile, and a digit lowered at once after a value was put in | `report-builder-react/src/sentence.test.tsx`, `report-builder-angular/src/sentence.test.ts`; `scenario-sentence.ts`'s scenarios in both |
| Real keys, the browser's own clipboard, and the printed PDF | The browser gate's `apps/studio/scripts/gate-sentence.mjs`, in each builder, in Chromium alone, each Download PDF and Download Word held to the document resolved under Node, and undone |

**What a sample customer reads.** That a line under a text is what their page
prints ([0119](../decisions/0119-under-a-text-stands-what-each-of-a-hosts-sample-customers-reads-as-the-runtime-prints-it-and-no-model-is-told.md)):

| Where | What holds it |
|---|---|
| The runtime: a text by each answer to a missing value, hidden, translated, and as a preview of the same data prints it | `report-runtime/src/read-texts.test.ts` |
| The core: the lines, when a reader is asked, and that a model's request holds none of it | `report-builder-core/src/samples.test.ts`; `scenario-samples.ts`'s scenarios in both builders |
| A value of theirs typed by hand ([0120](../decisions/0120-a-sample-customers-value-typed-by-hand-is-noticed-and-exchanged-for-the-value-that-prints-it.md)): what each prints, found and exchanged, and no false alarm in a starter | `report-runtime/src/read-values.test.ts`, `report-builder-core/src/typed-values.test.ts`, `apps/studio/src/preview/customers.test.tsx` |
| Every starter's three customers, resolved and printed | `report-corpus/src/starters/customers.test.ts`, `report-render-pdf/src/customers.test.ts` |
| The Studio: the lines, and the chosen customer's Download PDF holding hers word for word | `apps/studio/src/preview/customers.test.tsx`; the browser gate's `apps/studio/scripts/gate-samples.mjs`, in each builder |

**The data's fields, placed.** What is listed, what a field becomes, and
that it prints ([0106](../decisions/0106-the-data-a-report-reads-is-a-pane-of-its-fields-and-one-placed-is-a-text-an-image-or-a-column-that-prints-it.md)):

| Where | What holds it |
|---|---|
| The core: the fields by dataset, a word for every type in every language, two of one label told apart; a text, an image, a column or a table where each is put, its format, its width and its undo; the places between columns, across and beside a row | `report-builder-core/src/data-fields.test.ts` |
| Each builder: the keyboard back on the field where no place was chosen, a field no place takes described by why | `report-builder-react/src/data.test.tsx`, `report-builder-angular/src/data.test.ts`; the scenarios of the data in both |
| The packed packages, drawn on a server | The install gate's `scripts/install-fixture/structure.ts` |
| A real pointer's drag and the printed PDF | The browser gate's `apps/studio/scripts/gate-data.mjs`, in each builder: a field on the page and one in a table, each Download PDF and Download Word held to the document resolved under Node, and undone |

**The properties first.** Where a model is asked and where it answers, and
the problems' count ([0104](../decisions/0104-the-properties-stand-first-in-their-pane-a-model-is-asked-at-its-foot-and-answers-above-them-and-the-problems-are-counted-in-the-bar.md)):

| Where | What holds it |
|---|---|
| The core: an answer held or not, of either kind; the problems counted on their view, in the colour of the worst | `report-builder-core/src/change-review.test.ts`, `translation-review.test.ts`, `toolbar.test.ts` |
| Each builder: the answer above the form and the box under it, the keyboard taken from Ask to the answer and left in the box where a person types | `report-builder-react/src/change.test.tsx`, `report-builder-angular/src/change.test.ts`; the scenarios of a described change and of a fix |
| The packed packages, drawn on a server | The install gate's `scripts/install-fixture/structure-change.ts`, `structure-translation.ts` and `structure.ts`: the answer above the form exactly while one is held, what it is asked with after it, the count on the problems' view |
| The column as Chromium lays it out | The browser gate's `apps/studio/scripts/gate-page.mjs`: at every state it measures, in each builder, the foot over no field and the fields left room |

**The toolbar's groups and its switch.** Which tools stand where is the
core's to say and each builder's to draw
([0103](../decisions/0103-the-toolbar-stands-in-four-groups-the-core-decides-its-tools-icons-and-its-views-one-switch-that-says-which-panes-are-shown.md)):

| Where | What holds it |
|---|---|
| The core: the groups, their tools and order, the same whatever is selected, each named once in every language; the switch in either kind of window, with panes hidden and with a host's view | `report-builder-core/src/toolbar.test.ts` |
| The stylesheet: one pane at a time by the query the switch asks, no tool with a border of its own, nothing but the rulers' figures under 13 pixels, and the light room's two variables read with an older workbench's ([0125](../decisions/0125-the-studio-and-the-pages-wear-the-light-room-at-its-type-and-no-stylesheet-here-types-a-colour-of-its-own.md)) | `report-builder-core/src/css.test.ts` |
| Each builder: the groups named, one tab stop, an icon out of the tree and its button named, the switch following the window and letting go of it | `report-builder-react/src/toolbar.test.tsx`, `report-builder-angular/src/toolbar.test.ts`; the scenarios' pressed views in both |
| The packed packages, drawn on a server | The install gate's `scripts/install-fixture/structure.ts`: the core's groups in both builders, each holding its own tools by name, the views pressed as the core says |
| The panes Chromium draws | The browser gate's `apps/studio/scripts/gate-page.mjs`: at every state it measures, in each builder, a view pressed exactly where its pane is drawn |

**An envelope, held to the API's own file and to the render it was
written of.** No account is opened and nothing is sent, so the envelope
a signing service takes is held by its writer's tests, by an excerpt of
the service's OpenAPI file, and by the install gate, which writes the
envelope of a render the packed renderer drew; whether the service
accepts it, and where it draws each tab, is a check by hand that 0072
leaves to the owner
([0072](../decisions/0072-a-final-render-and-the-places-it-reports-are-written-as-an-envelope-definition-for-a-signing-service-which-the-host-sends-with-its-own-account.md)):

| Where | What holds it |
|---|---|
| The writer: each part exactly, the message and the `clientUserId` left out where not given; every corner rounded to the nearest whole point; one recipient per role in the order of its first place; each refusal by its code, its message naming a role and a limit and quoting none of the host's names, addresses, ids, places' ids or keys no place names, a render typed by hand with no box, a box past its page, no signers or a PDF that is no bytes among them; a PDF changed with its digest computed again, and a place on a page the PDF does not have, written, which the digest cannot see; every bound at itself and one past it, an astral character counting two; the routing orders written and refused; a body of exactly `MAX_ENVELOPE_BYTES`, `MAX_REQUEST_BYTES` less `HEADER_HEADROOM_BYTES`, written and one byte more refused; the PDF's very bytes, at each length modulo three, in the base64 | `report-signing/src/envelope-definition.test.ts` |
| A mark report-spec adds, which the table typed by every mark refuses to compile without: one the table lacks at run time refused as `invalid-place`, never written as a Date Signed tab | `report-signing/src/marks.test.ts`, over a report-spec whose `SIGNING_MARKS` has a third mark |
| The API's shapes: every property the writer writes, and only those, a property of its definition in the excerpt, of the type the excerpt states, a body of the wrong shapes found; the source the excerpt records, the commit and the SHA-256 of the file it was cut from, and the MIT notice by its SHA-256. That the excerpt's properties are the file's is review's, and was done on 12 December 2026 | `report-signing/src/openapi.test.ts`, over `report-signing/fixtures/openapi/` |
| The payload of a self-hosted service's envelope ([0091](../decisions/0091-a-final-render-and-the-places-it-reports-are-also-written-as-the-payload-of-a-self-hosted-signing-services-envelope-which-the-host-uploads-with-the-pdf.md)): each part exactly, the PDF handed back the very bytes; each field's edges in percent of its page, rounded to four places, on A4 upright and turned, A3 turned and an odd box on A3, each within six ten-thousandths of a point, a field at the edge of a page 200 points square ending at 100; a box on a page too large to write in percent refused, and a box of no size written; the API's lengths in UTF-16 code units; each refusal by its code, quoting nothing of the host's; a document not bound to the render pinned | `report-signing/src/envelope-create-payload.test.ts` |
| The placeholder: two opening braces together refused in every part of the runtime's document and wherever a block nests, one that ends a text or a line of it refused, white space aside, before a line feed, a carriage return, a line separator and a paragraph separator, and a placeholder split across a literal run and a field's value, or across a line break in the value, refused through `resolveReport`; braces apart written; a kind never told of walked; bytes not read; what is no plain data refused; a document that refers to itself or nests 100,000 deep walked to the end; what reading every text costs pinned, a code's payload, an empty text, an unlabelled value and a pie's value among it | `report-signing/src/placeholders.test.ts` |
| 0072's words and codes: each message the envelope definition refuses a place with, word for word, and `SIGNING_REFUSAL_CODES`, 0072's first in their order and 0091's after them | `report-signing/src/envelope-definition.test.ts` |
| The runtime for its types alone: every statement of the package's source that names report-runtime imports or exports types alone, a dynamic import of it none | `report-signing/src/runtime-types.test.ts` |
| The service's shapes: every property the payload writes one of the facts read, typed by hand with the address each was read at, of its type, among its values and within its bounds, every fact reached and every exported bound the fact's. That the facts are the service's is review's, read again before each release that ships the writer | `report-signing/src/documenso-shapes.test.ts` |
| The packed packages | The install gate's `signing` host, the packed writers, report-spec and the runtime with what it declares, type-checked with neither the DOM's types nor Node's, bundled for a browser, and its tarball holding no file beside its manifest, its README, its licence files and its built files (`scripts/install-fixture/signing.ts`, `packed-files.mjs`); in the Node host, `scripts/install-fixture/envelope-definition.ts`: the lease of `signing-places.ts` drawn by the packed renderer, its result typed as the writer's, written, parsed, its document decoded to the very bytes and each tab at its place, and its preview refused as `no-place`; `scripts/install-fixture/envelope-create-payload.ts`: the flat handover of `handover.ts`, held to the starter by report-render-pdf's `install-fixture.test.ts`, drawn by the packed renderer, its payload written and parsed, each field where its place landed, and the handover whose remarks print a placeholder refused; and the guide's section 8, run with its output held |

**The firm's mark, on every page that prints it.** Which reports carry it
is stated in the corpus's test, never read from the starters, and where it
prints is read off the PDF the engine produced
([0032](../decisions/0032-the-invoices-and-the-quotation-print-one-invented-wordless-mark-at-the-top-left-of-their-first-page.md)):

| Where | What holds it |
|---|---|
| The corpus: the mark the drawing `cleanSvg` writes of it as saved, cleaning to itself with nothing removed, its digest pinned, a disc and two paths in two paints and no text as saxes reads it; the reports that declare it, by a list the test states, each beginning its report header with it and drawing it once with no diagnostic but, for a QR-bill invoice, that its bill pays SIX's example account (0039), refused `missing-asset` without the host's bytes; the inspection and the register declaring none | `report-corpus/src/starters/logo.test.ts` |
| The renderer, on the PDF it produced: on the page of every invoice and sample, the e-invoice samples' PDF/A-3b among them, one drawing in the mark's blue, at the margins' corner, 42.52 pt a side, in its two paints, no image, and no text beside it or in the 12 pt under it; by the pixels, on the German QR-bill invoice and the Austrian sample, the disc blue, the drop white and a band of 2 pt around the box white; the quotation's on its first page alone, under its running head; the quotation's first page holding 25 of 30 line items under the mark and 27 without it; the quotation's page boundaries measured again, each window holding totals on both sides of its boundary; the mark's reach in an e-invoice a thousandth of the PDF/A-3 bound; the converter's slowness guard drawn against the quotation without its mark | `report-render-pdf/src/samples.test.ts`, `euro-samples.test.ts`, `e-invoice-samples.test.ts`, `starters.test.ts` |
| The browser entry, the mark's bytes crossed into the page as base64 | `apps/studio/src/preview/pipeline.test.ts`; in Chromium, the browser gate, which holds every pictured page's drawings in the Download PDF to `docs/images/pictures.json` |
| The pictures of the PDFs: each line of the pictured page with where it starts, and its drawings, every clip a painted path stands inside with its box, its paints and each path's paint and box, read by the corpus's `drawingsOn`, held to the PDF written now; a picture fails when a line moves or a drawing or a path of one is added, removed, moved, resized or repainted, and not when a path is redrawn inside its own box, nor for a rule, a border or an image, which no manifest records | `report-render-pdf/src/pictures.test.ts`; `drawingsOn` by `report-corpus/src/drawings.test.ts`, a mark redrawn inside its own box among its cases |
| The packed packages | The install gate's `consume.ts`: the quotation printed through the README's lines with its mark, its disc in the clip of its box in the page's drawing; its `guide-react.tsx`: the quotation with its mark previewed through the guide's `printPreview` and the host's lookup; `report-render-pdf/src/install-fixture.test.ts`, which holds the copy's mark to the corpus's |

**A formancy submission, from the version that collected it to the page.**
The bridge is held at every layer that reads what it reads, and its one
claim about print -- that a reprint uses the labels of the version that
collected the answers -- on the PDF
([0042](../decisions/0042-a-report-reads-a-formancy-forms-submissions-against-the-exact-version-that-collected-them-as-the-host-hands-them-over.md)):

| Where | What holds it |
|---|---|
| The binding's shape in the report | `report-spec/src/validate-form-binding.test.ts`, and a case of each of its codes in `validate.test.ts` |
| The mapping, every kind and every pairing it refuses, every formancy kind read at every report type and held to the README's table | `report-forms/src/kinds.test.ts` |
| The scopes a version is read by, the paths formancy's `modelDataPaths` writes, for the corpus's forms and generated models | `report-forms/src/version.test.ts`, by fast-check |
| A read linear in what it is handed | `report-forms/src/linear.test.ts` |
| One submission and many, the version's hash, an answer under no path of the version, a field it lacks or retypes refused before any answer is read, every spec version and a form Formancy Data generated; every read's data held to the runtime's `checkData` | `report-forms/src/read.test.ts`, `many.test.ts`, through `test-support.ts` |
| What a host may hand over that is no data | `report-forms/src/untrusted.test.ts` |
| The number rule, as a property of every decimal of at most 15 significant digits and of any double | `report-forms/src/numbers.test.ts`, by fast-check |
| A report generated from a version, every part of a form printed or listed, deterministic by its hash, its notes by code and quoting no word of the form, the format's bounds refused at their values; any model's draft compiled by the runtime, a submission of its version that answered nothing and one that answered everything read into it, the second resolved and one draft in twenty rendered; and, on the PDF, its table on a page that gives each column a heading's word, refused one column more | `report-forms/src/generate.test.ts`, `generate-kinds.test.ts`, `generate-untrusted.test.ts`, `generate-print.test.ts`, and `generate-read.test.ts` by fast-check ([0045](../decisions/0045-a-report-generated-from-a-formancy-form-is-a-deterministic-first-draft-and-what-it-left-out-is-listed.md)) |
| The Studio's site visit starter, the generator's draft of the corpus's version 2 to its hash and its data the bridge's reading | `report-forms/src/starter.test.ts`; on its PDF, `report-render-pdf/src/starters.test.ts`; with nothing in the problems pane, `report-corpus/src/starters/starters.test.ts` |
| On the PDF: a version-1 visit printing version 1's label and not version 2's, every finding a row by the corpus's `verify`, the manifest naming version 1's hash | `report-forms/src/pdf.test.ts`, over the corpus's site visit, held to differing in one label by `report-corpus/src/forms/site-visit.test.ts` |
| A binding's overrides, one version at a time, in the report's hash | `report-spec/src/validate-form-binding.test.ts`, and `invalid-form-override`'s case in `validate.test.ts` ([0048](../decisions/0048-a-form-version-that-removes-moves-or-retypes-a-field-a-report-reads-blocks-that-reports-submissions-of-it-until-reviewed-anything-else-prints.md)) |
| The per-render check reading an override, its refusal naming the review and a row's the rows the override reads, and the detail's saying a review offers nothing but a rename | `report-forms/src/overrides.test.ts` |
| A review: the kinds the diff names a field's change by -- renamed, removed, retyped, an option or a row removed, relabelled, a text changed, added -- and the form's id changed, each against the resolutions it is offered; a declared rename first, no path guessed, a relabel offered, a new field said, nothing the compiler would refuse offered, nothing that changes what the payment part or the e-invoice prints offered, a stale or tampered resolution refused, a missing version refused, no label quoted | `report-forms/src/review.test.ts`; where a rename moved a field, held to `diffSchemas` itself, `review-moves.test.ts` by fast-check |
| The versions after a review: the binding moved by a followed rename, every version handed over kept where it read, a later version printing unreviewed, a reused key never read, a key given to another field in one version said and never relabelled, a version not handed over offered the path a named one reads | `report-forms/src/review-later.test.ts` |
| A batch, one command, all or nothing, one undo step, a step that throws refused; a field removed with every reader the walk and the parser find, a style rule alone, a footer row it leaves empty, a field the bill or the e-invoice reads refused; the expressions a change of a field's type reaches, compiled alone, adding what the whole report compiled adds for every field of three samples | `report-core/src/commands/batch.test.ts`, `readers.test.ts`, `expressions/compile-report.test.ts`, both halves of `registry.test.ts` |
| On the PDF: a version-3 visit refused, its review's declared renames applied, and the same visit printing the technician's name and licence from their new paths | `report-forms/src/review-pdf.test.ts`, over the corpus's version 3, held to differing from version 2 in the rename alone by `report-corpus/src/forms/site-visit.test.ts` |
| A form's signature and photos: a drawn mark the SVG `cleanSvg` writes, in its box widened by its stroke, at each bound and one past it, formancy's unsigned null, a mark drawn in a box no mark is drawn in refused and a name typed beside it read; a count read of a file field alone, by its member; each photo known by its bytes, its size, by the array's own length, kind and side refused as `invalid-file`, a lookup with nothing `missing-file` and one that throws `file-lookup-failed`, its digest the bytes returned, `filesToRead` the header's files alone, no refusal naming a file; a JPEG cut at its first image's end, a SEF trailer and an MP4 after it, its metadata and an APP14 not Adobe's dropped, its orientation alone kept, an end that never comes and a stray end marker refused; a PNG's chunks but those its pixels print from dropped; what was written read again | `report-forms/src/signature.test.ts`, `files.test.ts`, `kinds.test.ts`, `untrusted.test.ts`; `report-spec/src/jpeg-metadata.test.ts`, `png-metadata.test.ts` ([0070](../decisions/0070-a-formancy-forms-signature-and-photos-print-as-image-fields-a-drawn-mark-as-the-drawing-of-its-strokes-and-each-photo-from-the-bytes-the-host-hands-over.md)) |
| A generated signature and photos laid out in the header, photos only where `accept` admits a PNG and a JPEG alone, left out in a row and of any other `accept`, one of every image type and none among them, labelled and relabelled by the field's label; reviewed as any field, a changed box and a widened `accept` compatible, a count turned into a number or a number into a file field blocking, and a box no mark is drawn in blocking the mark | `report-forms/src/generate-kinds.test.ts`, `generate-read.test.ts`, `generate-print.test.ts` on the PDF, `review.test.ts` (0070) |
| On the PDF: a mark painted from its points in its box's clip within 0.01 pt, a one-point stroke a filled dot, nothing in the band around it; each photo an image object of its box, `contain`, the JPEG's stream the bridge's bytes, holding no position and no comment; a typed name drawing nothing | `report-forms/src/pdf.test.ts`, over the corpus's `drawingsOn`, `verifyInk`, `verify` and `readPdfObjects`, whose `PdfImage` gives its filters and stream (`objects.test.ts`) (0070) |
| The packed packages | The install gate's `consume.ts`, through `scripts/install-fixture/forms.ts`: a form validated by the `@formancy/spec` the bridge brings, a submission read and rendered, two read one a row, a moved field and a wrong hash refused; a renamed group refused naming the review, reviewed, its declared rename applied through the packed report-core's session, the visit then read and the resolution stale; an inspection's stored files listed, its photo read from the bytes handed over and its drawn mark as its SVG, the read's images given to the runtime and rendered (0070) |

**A PDF a report will print, read by one reader.** Nothing prints one
yet. The reader is report-documents' alone, held on PDFs its test support
writes byte by byte, never a person's file, and the pages a report prints
of one are to be proved with PDF.js, which shares no code with it
([0054](../decisions/0054-a-pdf-is-read-by-one-reader-of-its-own-which-refuses-what-it-cannot-bound.md)):

| Where | What holds it |
|---|---|
| The strict loop: the header, the end, encryption, every object read in order and nothing between them skipped, the cross-reference chained and held to every definition, a shadow refused, an object stream's members in order | `report-documents/src/parse.test.ts`, `xref.test.ts` |
| The reader's own tokens: names, strings, numbers and references, each at its bound and one past it, the one count of values, no pdf-lib number, array or dictionary made, no reference reaching `PDFRef.of` and no name of a file reaching `PDFName.of` | `report-documents/src/grammar.test.ts`, `parse.test.ts`, `read.test.ts` |
| Every stage of every stream from one budget, each decoder counted where it is built, a filter it does not decode refused, and the pako and pdf-lib internals the reader relies on, pinned; UPNG, which pdf-lib imports, never called while a file is read | `report-documents/src/inflate.test.ts`, `parse.test.ts`, `read.test.ts` |
| The pages, the print rule, the closure and the notices: what prints is what a viewer shows, or the document is refused naming the page and the annotation; what does not survive printing counted and never named | `report-documents/src/page-tree.test.ts`, `pages.test.ts`, `annotations.test.ts`, `closure.test.ts`, `notices.test.ts` |
| An image held to its pixels by where it stands, passed on undecoded; an inline image ended only where PDF.js ends it, each content lexed once | `report-documents/src/images.test.ts`, `inline-images.test.ts`, `inline-shared.test.ts`; and `scripts/mirrored-pdfjs.test.mjs`, which holds the PDF.js it mirrors to the corpus's and the Studio's |
| Each bound through `readDocument`, at it and one past it; the composition, never a throw, the host's realm alone, a frozen copy, and 2,000 seeded mutations each read whole or refused | `report-documents/src/limits.test.ts`, `read.test.ts` |
| The packed package | The install gate's `scripts/install-fixture/documents.ts`: the PDF the packed renderer drew read whole, and refused with a byte before its header |

What each bound costs, in time and heap, and how many real files the
reader refuses are measurements, dated in `limits.ts` and in 0054, and
held by nothing.

**A model's turn, held to formancy's.** The turn is formancy 0.21.0's,
held in report-ai's `src/turn/` until formancy releases one other
products may brief, and what fails when the two stop agreeing is a suite
that runs formancy's released package beside it
([0083](../decisions/0083-the-models-turn-is-held-in-report-ai-in-formancys-shapes-until-formancy-releases-one-other-products-may-brief.md)):

| Where | What holds it |
|---|---|
| The types, instantiated for formancy's kinds and held equal to formancy's own: the prompt, the ask, the turn, the stop, the relay and its turn, a run's failure, the busy error, and the signatures of `createStop`, `declinedAnswer`, `relayMessage` and `createRelay`, the functions formancy exports; the matcher held to telling an optional member from a required one by a `@ts-expect-error`. `askChecked` and `readAnswer` have no exported counterpart to compare | `report-ai/src/turn/against-formancy.test.ts`, under `pnpm typecheck` through report-ai's `tsconfig.test.json`, since vitest runs `expectTypeOf` as nothing |
| A run and the reader: the same scripted host asked by Report's `askChecked` and formancy's `authorForm`, ending alike, each turn numbered and told of a stop alike, each follow-up carrying the problem just before it in both; every answer of a list read alike through both runs and every paste alike through both relays; each run asking the other's relay; `declinedAnswer` and `relayMessage` byte for byte | `report-ai/src/turn/against-formancy.test.ts`, with `@formancy/builder-core` 0.21.0 a devDependency of that suite alone, held by the same file to the release report-ai and report-spec take `@formancy/spec` at |
| The six endings, the latest problem alone, the stop's race, a reason read by its shape, the decline by `@formancy/spec`'s key; the relay's one turn, its pre-check and a stop clearing it | `report-ai/src/turn/ask.test.ts`, `relay.test.ts` |
| The folder, at any depth, imports `@formancy/spec` and its own modules alone, so it can be deleted for formancy's | `report-ai/src/turn/generic.test.ts` |
| The packed package | The install gate's `scripts/install-fixture/model-turn.ts`: a scripted model asked again with the latest complaint, a decline, a stop and a relay carried by hand, from the packed report-ai; the package README's example is its lines (`scripts/readme-example.test.mjs`) |

**A language's missing words, asked of a model.** A model is asked for
the words a language lacks and nothing else, and what it answers is held
to the format and the compiler, entry by entry, before a person sees any
of it ([0085](../decisions/0085-a-model-is-asked-only-for-the-words-a-language-lacks-and-its-answer-is-one-batch-held-to-the-format-and-the-compiler-before-a-person-sees-it.md)). No model answers in CI: every answer is recorded, in the
shapes models write, in `packages/report-ai/fixtures/answers/`, and
scripted hosts hand them over turn by turn. What a model makes of the
briefing is measured nowhere.

| Where | What holds it |
|---|---|
| What is asked: exactly what `word-missing` names, read back apart from the request, over every starter with a language added and with half of it written, an expression at the site the diagnostic stands at; the payment part's for a person, its words so far kept back, and a translation of a word no longer printed; none of the sample data, no string `NOT_WORDS` names but a place's ids and kinds, nothing of the payment part, as written or as JSON escapes it, a guard against the request being widened rather than proof that no short string stands in it; three places a word and a count, each in one of its shapes naming only the report's ids | `report-ai/src/translation/request.test.ts`, `places.test.ts` |
| The briefing's text beside its digest, its example answer read by the reader and its decline as a decline | `report-ai/src/translation/briefing.test.ts` |
| The reader over the recorded answers: a fence, other text, another locale, none or a number, a member no object of strings, no object, a decline with or without a reason, keys not asked, a prototype's among them, a key written twice, a partial answer, blank texts, nothing to ask, a stop | `report-ai/src/translation/reader.test.ts` |
| The proposal: a word a person wrote meanwhile never overwritten, a changed source dropped, an expression that prints words no longer dropped as one, what no longer fits the room dropped at its entries; an expression that does not compile, reads another member or gives another type refused with report-core's sentence; a character no report prints, written or by an escape, a word's spaces not its source's, a header past its bound and a text past `MAX_TEXT_LENGTH` refused at their entries, the rest kept; every entry left refused where a finding stands at none; one undo step against the report's hash, any subset, `stale-document` once it moved, the same answer read again | `report-ai/src/translation/proposal.test.ts`, `texts.test.ts` |
| The bounds: the bound held to the corpus by the factors its comment states, each entry's bytes without the body's own, one byte past it refused before anything is asked, no body a run hands a host past it, counted as a server counts the JSON it reads, at most `MAX_BATCH_COMMANDS` entries and the room `MAX_WORDS` leaves, and a language with no room left said so | `report-ai/src/translation/bounds.test.ts` |
| Through a host's server: the kind, the user part and the digest sent, never the briefing; a prompt briefed otherwise, a kind Report does not ask and a body past the bound, by its JSON, refused before `complete`; a decline, one with no reason, an error and a stop | `report-ai/src/ask-through.test.ts` |
| The start page's "No AI at print time", held to the built `REQUEST_KINDS` being the translation and the change (0095), to report-builder-core, report-server and report-mcp being the published packages beside report-ai that take it, the first calling of it the translation's run, its proposal and a stop (0086), the change's run, its proposal and its holder, with each builder's code calling `askTranslation` and `askChange`, its comments taken out (0095), a fix's rule, request, description, verdict and the problem followed, each builder's code calling `askFix` (0097), and for the shared scenarios that carry a turn by hand a relay and the request each shows, the translation's and the change's (0087, 0095), the second its briefings and its bound alone (0084), the third its request, its bound on places, its briefing's digest, its reader and its proposal alone (0088, 2026-11-29), none of the three one an application prints with, report-mcp drawing a PDF for its render check at design time, for an agent; to the runtime, either renderer and report-signing installing no report-ai, itself or through a package of the repository (0097); and to report-mcp's built `PROMPTS` being the two the sentence names | `apps/pages/src/limits.test.ts` |
| What leaves with a turn a person carries, a sentence pinned in three languages beside the claims checked against the request the run builds, a change's the one an editor's change hands the relay; what a turn shows and its actions | `packages/report-builder-core/src/relay-turn.test.ts` |
| A change described in words, against the model alone: nothing drawn without a model; the description held and Ask refused blank; one request with the description and the selection; Stop, a description too long and a decline said; one run and one held review in an editor, whatever their kind; rows none accepted, each saying what it changes and selecting its subject as the report holds it; a toggle held again by report-ai's holder, the report the accepted rows leave, a row that cannot stand refused in report-core's words and one left out taking what stood on it; Apply one labelled undo step against the proposal's hash, saying what each language lacks as the switch counts it; refused once the report moved and Review again; the review said stale while the report differs from the one the model answered, and current again after an undo or an edit undone; Discard forgetting a run; what reaches a payment or a signer said first, never a row; the change's turn carried by a relay in its own part (0095) | `packages/report-builder-core/src/change-review.test.ts` |
| A row's words: an insert's and a move's place as the place chooser names it; a column and its table by their outline labels; a report's own property by its field and option labels; a property no field shows by its key, and one under a field that reads the same before and after, a currency's code, by the field that shows it; page 1's own header by the components it holds, no line reading the same on both sides; a row in the editor's language; every ending a run has said as itself (0095) | `packages/report-builder-core/src/change-rows.test.ts` |
| The Studio's Preview of a change held for review, in jsdom through the editor and the Studio's relay: the report the accepted rows leave printed first, said as not applied, and the report as it is one arrow away, the switch named for axe; no switch with no row accepted, and a row accepted again shown first; two toggles rendered once; the status naming the render on the paper while the other is rendered and while PDF.js, held back, opens it, a final render's too, Download Word giving the paper's; nothing said of a PDF a render that printed none took off the paper; what a render of the change lacks named for it; a final render's Word file the report shown's, an e-invoice's change written as its copy; a stale review said of a render of the change alone, the edit printing nothing new; a Preview drawn again while a change is held showing it first; the report as it stands asked for at once when a change goes, its last row left out, discarded or applied, and an applied one never said not applied | `apps/studio/src/preview/change-preview.test.tsx` |
| Every Copy sending nothing, a refused clipboard selecting the text, Use it anyway only after a paste with no object, a turn arriving taking the keyboard to Copy and one found waiting not, in each builder | `packages/report-builder-react/src/relay.test.tsx`, `packages/report-builder-angular/src/relay.test.ts` |
| A turn carried by hand in Chromium, on the invoice in each builder: the clipboard read back holding the heading and none of the invoice's data or its QR-bill, the answer pasted, applied, French lacking no word, the Preview printing its French heading and its total, grouped ([0092](../decisions/0092-every-narrow-no-break-space-intl-writes-into-a-formatted-value-prints-as-a-no-break-space.md)), and undone, no request but the build's own files, no window opened, no WebSocket, no connection hint | `apps/studio/scripts/gate-translate.mjs`, in the browser gate ([0087](../decisions/0087-in-the-studio-a-person-carries-the-models-turn-and-the-same-reader-reads-the-pasted-answer.md)) |
| The packed package | The install gate's `scripts/install-fixture/translation.ts`: the quotation's French asked of a scripted server through `askThrough`, proposed, applied as one step and refused stale after an edit, from the packed report-ai; the package README's example is its lines (`scripts/readme-example.test.mjs`) |

**A change described in words, asked of a model.** A model is asked for
the commands of a change a person describes, over the report's layout
with every account withheld, and each step it answers is held in order,
and refused alone, before a person sees any of it; none that changes
whom a payment reaches or a signature is asked of stands
([0095](../decisions/0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md)).
The editor model asks for one and holds its review, saying first every
step that reaches a payment or a signer, holding what a person accepts
by report-ai's holder and applying it as one undo step; both builders
draw it, the Studio's Preview prints the report its accepted rows
leave, and the browser gate carries one by hand in Chromium. No model
answers in CI: the answers are
recorded in `packages/report-ai/fixtures/answers/change/` and scripted
hosts hand them over. What a model makes of the briefing is measured
nowhere.

| Where | What holds it |
|---|---|
| Every command report-core has offered or refused with its group's reason, by a table that does not compile without one; none of `PART_COMMANDS`, no data, parameter, asset or language command and no batch as a step offered; the commands a model is told of `describeCommands()`'s, those offered alone | `report-ai/src/change/commands.test.ts` |
| An account withheld with its whole string, from a list of runs that prints it together, an expression run's literals among it, and from an expression's literals, an escape among them; an expression that chooses its literals around a digit or computes what it prints withheld unread, with a literal run beside it, and a chosen expression with no digit and a condition shown as written; a string past its own bound withheld unread, a request past `MAX_REQUEST_READINGS` refused, and the corpus's costliest under a tenth of it | `report-ai/src/change/withheld.test.ts` |
| What is asked: no account `accountsIn` finds in the report, over every report the corpus holds and four starters with one in every place a string stands; over every starter with a language added, its words, a word beside an expression `printedText` reads unread as the marker, its ids and its contracts, and none of its data, defaults, digests, translations, provenance, payment part, e-invoice terms or codes' content, as written or as JSON escapes it; a description blank or too long, and a request the detector cannot read within its bound, refused before anything is asked | `report-ai/src/change/request.test.ts` |
| The briefing's prose beside its digest, its commands and its facts read from report-core, its example answer a proposal whose rows stand and its decline a decline; `REQUEST_KINDS` the translation and the change, read by the list | `report-ai/src/change/briefing.test.ts` |
| The reader over the recorded answers: a fence, other text, prose, no list of steps, an empty one, one too long, a decline with or without a reason, three answers that are none, a stop | `report-ai/src/change/reader.test.ts` |
| The proposal: each step in order, refused alone as not offered, by its command, by the validator, as reaching, for a character or for a new error, a step of any shape without throwing; a finding the report gave not said new where a step moves it, and one given again counted; a signing place taken away and put back for another role; a step refused against the report held that no comparison with the step before refuses; a warning kept; each language's lack counted; a row taken out and the one that stood on it falling; one undo step against the report's hash, stale once it moved, held again | `report-ai/src/change/proposal.test.ts` |
| The bounds: the corpus's longest body within a quarter of `MAX_MODEL_REQUEST_BYTES`, one byte past it refused and one at it asked, `MAX_CHANGE_STEPS` within `MAX_BATCH_COMMANDS`, and an answer at it held whole on the corpus's largest report | `report-ai/src/change/bounds.test.ts` |
| Through a host's server: a change briefed as report-ai briefs one, with its digest, and one briefed as a translation refused; the route asking under the change's briefing and refusing the translation's digest 409; the trail naming the kind and its length and no word of the request | `report-ai/src/ask-through.test.ts`, `report-server/src/model-route.test.ts`, `report-server/src/audit.test.ts` |
| What leaves with a change's turn, a sentence pinned in three languages beside the claims checked against the request a run of `askForChange` builds through a relay | `packages/report-builder-core/src/relay-turn.test.ts` |
| Both builders drawing it: described and asked, what it never changes said above the rows, a row's focus selecting its subject, three steps accepted by Enter and by clicks and applied as one step, the keyboard in the emptied box, and undone; a toggle refused for the step it stands on, said live and describing the toggle, a step left out taking the one on it, and Discard, the keyboard on Ask; a decline said and a run stopped; a review made stale by an edit, Apply refused and an undo making it current; a turn carried by hand, the request read from its box with what was selected; and a review held as the scenario ends, with a refused toggle, the notes, Review again and Discard, so that axe audits it -- in three languages, with axe over each end | `report-builder-core/src/scenario-change.ts`, run by the core against the model alone and by each builder's `scenarios.test` |
| Every name the part, its lists, its review and its toggles give, the catalogue's in each language; each row's step, summary, lines and warnings in it; the part above the translation's and the form; a click that focuses nothing selecting what a row changes, and nothing where the report does not hold it; the box held as it is typed, Ask unavailable while it is blank; a relay's turn inside the change's part; nothing without a model, Angular's placed by a host drawing nothing | each builder's `change.test`; Angular's `parts.test.ts` for the parts it renders, a toggle refused among them |
| The two trees the same with a change described, its turn waiting, its review held, a step refused, every step accepted, the review stale, reviewed again and applied, on every starter; axe and a name on every control with a turn waiting, a review held in each builder and a step refused | `apps/studio/src/parity.test.tsx`, `apps/studio/src/journey.test.tsx` |
| The Studio's example changes: an entry for every starter the picker lists and for no other, one with none refused where the bar asks for it; each distinct within its starter, asked as written of its starter's report by report-ai's `changeRequest`, and shown as written where report-ai withholds a string that holds an account; none naming, by report-spec's token, a font family its starter's report maps no font for, which the renderer refuses to print; pressing one its words described and the properties shown | `apps/studio/src/starters/examples.test.ts` |
| An example change pressed in the list the bar's one button opens, in React and then in Angular over one editor: its words in the change's box, the list closed, the keyboard on the box and nothing asked; the list opened from its button, which says so and names it, and closed by Escape on the button or inside, the keyboard back on the button, by a press elsewhere that moves no focus and by the keyboard arriving elsewhere, axe over the page with it open; an example pressed where the press clears the keyboard from the button before the click, as Safari and Firefox on macOS do, still described; one pressed closing the list at once, before the keyboard moves; on a phone the properties brought into sight before the keyboard arrives, pressed again from the outline too; each starter's own offered, in order, on opening each starter in the journey, which audits that state with the list open; the two trees the same with each described, on every starter in three languages | `apps/studio/src/studio.test.tsx`, `apps/studio/src/journey.test.tsx`, `apps/studio/src/parity.test.tsx` |
| A change carried by hand in Chromium, on the invoice in each builder at every pass of the journey, 320 pixels among them: the list the bar's button opens putting nothing past either edge of the window, on an opaque ground, neither it nor the bar drawn less than opaque and nothing standing over an example's middle, and axe finding nothing in it, its contrast and its targets measured with the builder under it out of sight; the invoice's example change pressed in it, its words in the change's box, in sight, with the keyboard on it, and the list closed; the clipboard read back holding the description and the title's words and none of the invoice's data, its QR-bill's terms or its parameters' defaults, its account among what is looked for; the step that sets the account offered as no row; *With the accepted changes* printed first and *As it is* a press away, each Download PDF held by the corpus's `verify` above the bill's slip to the document resolved under Node, its title and its terms at the sizes the report shown gives them, the terms in the title's bold face or another; the switch's options inside its track, and the state measured as the journey's are; every row then accepted and applied as one step, and one undo taking both back; whatever a failure left stopped, discarded or undone, and the change's part idle; no request but the build's own files, no window opened, no WebSocket, no connection hint | `apps/studio/scripts/gate-change.mjs`, in the browser gate |
| The two trees the same in Chromium with a change of the text the walk placed described, its turn waiting, its answer held with what it never changes, its rows and its notes, the step that stands on another accepted alone and refused, every step accepted and the steps applied, on every starter in the first pass of each layout | `apps/studio/scripts/gate-parity.mjs`, in the browser gate |
| What both draw of a held change's review, made stale and a toggle refused, and of a change's turn waiting, on a server, as report-builder-core's README sets it out | The install gate's `scripts/install-fixture/structure-change.ts`, from `react.tsx` and `angular.ts` |
| The packed package | The install gate's `scripts/install-fixture/change.ts`: a change of the quotation asked of a scripted server through `askThrough`, its column selected, two steps held and the payment account's refused as not offered, applied as one step and refused stale after an edit, from the packed report-ai |

**A problem fixed by a model.** A problem report-core finds is offered a
fix by its code and where a change's request shows its place as the
report holds it, asked as 0095's change with report-core's sentence as
the description, and its rows judged by report-core diagnosing the report
they leave
([0097](../decisions/0097-a-problem-report-core-finds-is-fixed-by-a-model-as-a-described-change-asked-only-where-its-place-is-shown-and-shown-only-where-its-rows-leave-it-gone-and-nothing-new.md)).
report-ai holds the rule, the description and the verdict, and
report-builder-core offers the fix beside the problem in both builders.
No model answers in CI: the corpus's own places, each broken by a typo,
are mended by the step that restores them, and the builders' by a
scripted model.

| Where | What holds it |
|---|---|
| Every code report-core has decided, by a table that does not compile without one, each group's codes; no problem a report the corpus holds carries offered a fix; over every report the corpus holds, each condition and expression run broken by a typo, offered exactly where a walk of the change's request finds the broken expression as written, and each offered mend a row the verdict calls fixed or refused as reaching the e-invoice of a report that carries one; a QR-bill's amount, a code's content, a computing aggregate and a withheld condition not shown; a component's id, a column's, report-core's sentence quoting an aggregate's and a compiler hint faked to hold one each refused where it holds an account, each of the problem's own strings read alone where the description read whole finds one; a language's problem and a code not offered refused by their group, a description past `MAX_TEXT_LENGTH` as the change refuses one | `report-ai/src/change/fix.test.ts` |
| The description pinned with a hint, a component, a column and its characters, and with no component at an expression's end; the selection the problem's; the verdict fixed, still there, giving another error or a new warning, a language's missing word and a translation left unused allowed and said, a problem found again by its sentence where a run beside it in its component is broken otherwise, still there where its component gives its sentence twice and one is mended, fixed where the rows remove what it was in, and a problem about no component found again by its pointer, an aggregate's at its aggregate by id wherever the rows move it and nowhere once they remove it | `report-ai/src/change/fix.test.ts` |
| The packed package | The install gate's `scripts/install-fixture/fix.ts`: the quotation's condition left unfinished, offered a fix, asked of a scripted server through `askThrough` with report-core's sentence and the component selected, judged fixed, applied as one step and undone back to the problem, `fixProblemIn` finding it gone after the edit and back after the undo, from the packed report-ai; the package README's example is its lines (`scripts/readme-example.test.mjs`) |
| The problem followed into a report that moved under its fix: an aggregate's at its pointer there, a component's by its sentence where the component moved, and nothing where it is gone | `report-ai/src/change/fix.test.ts` |
| Fix offered beside a problem report-ai offers a fix for, named for it in each language, the word it shows in its name; none without a model, beside the data's, the QR-bill's or a language's problem; unavailable while a run of either kind waits or a review of either kind is held, and available again once it is discarded; `fixRefusal` asked once a report, counted through an editor across keystrokes and a language switch; `askFix` writing the description in place of what was typed, selecting the subject and showing the properties, and refused without a model, for a key no entry has, a problem offered none and while a run waits, changing nothing; rows that fix it reviewed, the status as rows are accepted, applied as one step labelled for a fix and undone; no row where the rows leave the problem there or give another, said; the problem followed while the report moves, another problem made meanwhile no new one, and the fix ended where it is gone, a sentence an edit changes among it, the new error still listed; the words a person typed, which Fix replaced, not brought back by an undo; and Ask after a fix asking the box's words as a described change, its rows shown with no verdict | `report-builder-core/src/change-fix.test.ts` |
| The relay's sentence of what leaves, a fix's problem and where it stands among it, checked against a fix's request and pinned in each language | `report-builder-core/src/relay-turn.test.ts` |
| Both builders drawing it: a condition typed broken listed with Fix and a warning without, Fix pressed, the description in the box, the subject selected and the keyboard on Ask, applied as one step and undone; an answer that does not fix said with no row; a QR-bill's example account with no Fix; Fix refused while a translation waits, the keyboard kept on it; a fix's turn carried by hand, the keyboard on Copy -- in three languages, with axe over each end | `report-builder-core/src/scenario-fix.ts`, run by each builder's `scenarios.test` and by the core's against the model; Angular's `parts.test.ts` for the Fix's part |
| The two trees the same in jsdom with a problem asked to be fixed, its turn waiting, and stopped, on every starter in three languages; a problem listed with its Fix and its turn waiting audited by axe in both builders | `apps/studio/src/parity.test.tsx`; `apps/studio/src/journey.test.tsx` |
| A fix carried by hand in Chromium, on the invoice in each builder at every pass of the journey: the title's condition typed with a field the invoice lacks, the Preview refusing the invoice and offering no Download PDF; its problem listed with its Fix, and the QR-bill's example account listed as a warning without one, no other problem offered a Fix, the state measured as the journey's are; Fix pressed with the report's own properties shown, report-ai's description in the change's box, the title selected again with its condition as typed, and the keyboard on Copy; the clipboard read back, the change's briefing first, asking report-core's own sentence with the title selected, and holding none of the invoice's data or its QR-bill's terms, its account among what is looked for; an answer that leaves the problem there said so, offered as no row, and the Fix available again; the mend's row accepted, the part saying the problem is gone, *With the accepted changes* printed first, its Download PDF held by the corpus's `verify` above the bill's slip to the document resolved under Node, while *As it is* says the runtime refused the invoice; applied as one step, the box emptied, the problem gone with its Fix and the mend printed; one undo bringing the problem back with its Fix and the refusal, a second the invoice as it was; whatever a failure left stopped, discarded or undone, and the change's part idle; no request but the build's own files, no window opened, no WebSocket, no connection hint | `apps/studio/scripts/gate-fix.mjs`, in the browser gate, on the steps it shares with `gate-change.mjs` and `gate-translate.mjs` in `apps/studio/scripts/gate-carry.mjs` |
| The two trees the same in Chromium with the problem of the condition the walk typed asked to be fixed from its Fix, its turn waiting inside the change's part, and stopped, on every starter in the first pass of each layout | `apps/studio/scripts/gate-parity.mjs`, in the browser gate |
| What both draw of a Fix, offered and asked, on a server, as report-builder-core's README sets it out | The install gate's `scripts/install-fixture/structure-fix.ts`, from `react.tsx` and `angular.ts` |

**A model's translation, reviewed in the editor.** report-builder-core
holds the run for the language it was asked for, the rows a person
accepts and the one undo step that applies them, so that both builders
draw the same review ([0086](../decisions/0086-a-person-reviews-a-models-translation-word-by-word-in-either-builder-and-applies-what-they-accepted-as-one-undo-step.md)).
The model is held alone, against a model scripted to answer when a case
says so, from the request it was sent; both builders' drawing of it by
`BUILDER_SCENARIOS`, a model scripted turn by turn.

| Where | What holds it |
|---|---|
| Ask offered where the language edited lacks words and refused elsewhere; the run waiting with Stop; held for its language and only said under another, every action refused there; a language removed taking its run and its review; rows accepted one at a time and all; Apply one undo step, labelled with the language and the count, against the proposal's hash; refused once the report moved, and Review again leaving out what a person wrote; Discard forgetting a waiting run; only the run in flight landing; each ending said as itself, a removal and a dispose among them; a host's `onCancel` and a relay's subscriber that throw, the state holding no run; what was refused, dropped, a person's, left and roomless said outside the rows; the rows kept while nothing they are made of changed | `report-builder-core/src/translation-review.test.ts` |
| A proposal that throws, the run and its waiting let go of before the throw is handed on | `report-builder-core/src/translation-landing.test.ts`, report-ai's `proposeTranslation` replaced by one that throws |
| Every word of it in each of the three catalogues, in each language's own words, with English's placeholders, and each toggle's word in its name | `report-builder-core/src/text.test.ts` |
| Both builders drawing it: asked, a row's focus selecting where its word stands, two words accepted and applied as one step and undone, the keyboard on Ask; an uncompiled expression refused and never offered; a decline said, a run stopped; Apply refused for a word a person wrote and Review again leaving it out, the keyboard on Apply, then on the language switch; a review held once Apply was refused, ending the scenario with its notes, Review again and Discard, so that axe audits a held review -- in three languages, with axe over each end | `report-builder-core/src/scenario-translation.ts`, run by each builder's `scenarios.test` and by the core's against the model |
| Every name the part, its review and its toggles give, the catalogue's in each language; nothing without a model, Angular's placed by a host drawing nothing; a click that focuses nothing selecting where a row's word stands; Discard, and an undo that takes the language, sending the keyboard on | each builder's `translation.test`; Angular's `parts.test.ts` for the parts it renders |
| The two trees the same with a run waiting, a review held, a row accepted, Apply refused and applied; axe and a name on every control with a review held | `apps/studio/src/parity.test.tsx`, `apps/studio/src/journey.test.tsx` |
| What both draw of a held review on a server, as report-builder-core's README sets it out | The install gate's `scripts/install-fixture/structure-translation.ts`, from `react.tsx` and `angular.ts` |
| The packed package | The install gate's `scripts/install-fixture/translation.ts`: the editor, given `askThrough` over the scripted server, holding the quotation's French for review and applying every row as one labelled step, from the packed report-builder-core |

**A model asked through Report's server.** The server writes the briefing
by the kind, compares the digest the page sends with its own, and asks the
embedder's completer, for an author alone, within a size, a rate and a
time, and records it without a string of what was asked or answered
([0084](../decisions/0084-a-model-is-asked-through-the-host-and-reports-server-asks-the-completer-its-embedder-gives-under-the-briefing-it-writes.md)). No provider is asked: each suite's completer is its own,
recording what it was asked.

| Where | What holds it |
|---|---|
| The use cases: the briefing the table's, a `system` in the body unread; a kind the table does not hold, an inherited name among them, no user part, a digest that differs or none, and a body that is no object, each refused before anything is asked, in the order authority, model, kind, user part, briefing; a decline, a truncated answer, a provider not reached, a completer that throws or answers no completion; an asker gone and the time up answered at once and told to the completer, whatever it answers then; nothing asked of a request already ended; an answer before an ending kept | `report-server-core/src/model.test.ts` |
| The port: `CompletionPrompt`, `Cancellation`, `Completion` and `Completer` each formancy's own, types alone, over `@formancy/server-core` 0.21.0, and the matcher held to tell an optional member from a required one | `report-server-core/src/against-formancy.test.ts` |
| The actions: `model.read` and `model.ask` an author's alone, and whoami listing each where `can` allows it; the two routes in `ROUTES`, each named by its action, and the refusals' fixed sentences | `report-server-core/src/actions.test.ts`, `wire.test.ts` |
| The routes through `createReportServer`: none a 200 with report-ai's digests; a publisher 403, no model 404; report-ai's briefing asked; a kind, a digest and a media type refused unasked; a body at `MAX_MODEL_REQUEST_BYTES` taken and one past it 413; each author counted after the token, a publisher never, the per-address limit still counting the route; a model it could not ask refused at start; `MODEL_TIMEOUT_MS` cancelling the completer, 504; a client gone abandoning its request, one gone during its token check asked nothing; a completer's cancellation listener that throws, on the timer and on the close, leaving the server answering; the ending held alone | `report-server/src/model-route.test.ts` |
| The trail: the `model` member, the kind, the length and how it ended, and no string of the request, the answer, a `system` or the digest in the event or the log; a provider's status and never its words; none for a request refused before it was asked; a body gone with a client during its token check, or a media type with none, one event | `report-server/src/audit.test.ts` |
| The container's none: a model's provider, key and model refused as settings it does not read | `report-server/src/settings.test.ts` |
| The client: `model()`; `askThrough(reports.completeModel)` against the server, a text, a decline and a refusal in its sentence; a digest that differs thrown, nothing asked; a stop abandoning the request and reaching the completer; the body the three members as JSON, `requestBytes` long | `report-client/src/client.test.ts` |
| The packed packages | The install gate's `scripts/install-fixture/server.ts`: the packed server made with a scripted completer, its model named through the packed client with report-ai's digest, asked through `askThrough` over `completeModel` under report-ai's briefing, and the trail's two events, the second with its `model` member and no word of what was asked; the client README's example is its lines (`scripts/readme-example.test.mjs`) |

**A group header and the rows it keeps, at every layer that reads the
count.** The count is the format's, resolved against its group once, by
the runtime, and kept by the blocks, rules and planned breaks that keep
every group header with its first row; where its rows do not fit, a case
states the count it expects from the heights it computes, since the
corpus's fixture is built of rows that fit
([0059](../decisions/0059-a-group-header-is-kept-on-its-page-with-as-many-of-its-groups-first-rows-as-the-report-states-or-as-fit.md)):

| Where | What holds it |
|---|---|
| The member in the format, its bound and its place in the hash | `report-spec/src/validate-table.test.ts` |
| An edit of it, a count out of range refused with nothing changed, undone | `report-core/src/commands/table.test.ts` |
| The count on the group header row, at most the group's rows, written only above one, and a report that states none resolved as before | `report-runtime/src/lower-table.test.ts` |
| The blocks a count makes and the count that fits, a whole group merged with its footers, a block ended on a row that prints | `report-render-pdf/src/breaks.test.ts` |
| On the PDF: headers swept across page ends, a small group whole, a count past the page limit refused as too many pages, fewer kept where the stated rows do not fit, rows with no text, a blank footer row after a subtotal among them, a table in a framed section and one whose rows split | `report-render-pdf/src/group-rows.test.ts` |
| A long table planned in a few layouts, to the bytes the rules alone make | `report-render-pdf/src/tables.test.ts` |
| A count the runtime would not write, refused naming the table | `report-render-pdf/src/refusals.test.ts` |
| The orphan check holding a header to its count, and every other header as before; the fixture placed for every plausible number of rows a page | `report-corpus/src/checks.test.ts`, `report-corpus/src/fixtures/fixtures.test.ts`, rendered by `report-render-pdf/src/corpus.test.ts` and `browser.test.ts` |
| The field in both builders, typed, refused, written as none and undone; given back as it reads, no edit; shown on a group whose header has no text, absent without a group | `report-builder-core/src/scenarios.test.ts` and `properties.test.ts`, React's `scenarios.test.tsx`, Angular's `scenarios.test.ts`, and the Studio's `parity.test.tsx` |

**A table without a header row, in both engines.** A table every column
of which a render shows is titled with nothing, or with white space alone,
is resolved with no header row, once, by the runtime; the PDF renderer
draws it under a header of no height and the Word writer writes none
([0078](../decisions/0078-a-table-whose-every-column-title-prints-nothing-has-no-header-row.md)):

| Where | What holds it |
|---|---|
| No header and no header style where no shown title prints, white space among nothing, a hidden column's title read as none, and the header kept where one title prints | `report-runtime/src/lower-table.test.ts` |
| On the PDF: no band and no black rule on any page, the first group header and a one-line table's totals kept across a page's foot, a long table planned in a few layouts to the bytes the rules alone make, a kept table and one in the page footer, a row's line held to the page under the top rule alone, and the corpus's report of empty titles resolved and drawn | `report-render-pdf/src/no-header.test.ts` |
| pdfmake laying a header row of empty stacks out in no room in the renderer's own layouts, and one of empty text a line tall | `report-render-pdf/src/pdfmake.test.ts` |
| In the Word file: no header row, no row marked to repeat, no darker rule, the first rows kept as rows and plain first rows kept with nothing, the corpus's report of empty titles resolved and written, and a blank header row written for such a table found by the corpus's check, marked or not; such a table in a framed section refused for what is not known of it | `report-render-docx/src/blocks.test.ts`, `report-render-docx/src/refusals.test.ts` |
| The check that reads the PDF's rules, on a right PDF, on a band of nothing, of white space, of padding alone and taller than the first row, and on a table standing right on another, which is no band | `report-corpus/src/check-headerless.test.ts` |
| The fixture, `titles-from-groups`, its groups placed for every plausible number of rows a page under no header, through both engines | `report-corpus/src/fixtures/fixtures.test.ts`, `report-render-pdf/src/corpus.test.ts` and `browser.test.ts`, `report-render-docx/src/corpus.test.ts` and `against-pdf.test.ts` |
| The trial's adapters refusing such a table, where they refuse all the trial never drew (`undrawn.ts`) | `report-corpus/src/trial/pdfmake.test.ts`, `report-corpus/src/trial/pdfme.test.ts` |

**A heading kept with a table whose header repeats.** A heading kept with
the next block is kept with a table's first body row, never the header
pdfmake repeats, whose page pdfmake writes over each time; the case is
held where it rests on pdfmake, on the PDF, and by a fixture any engine
answers to
([0011](../decisions/0011-report-render-pdf-draws-the-document-and-refuses-what-it-cannot.md)):

| Where | What holds it |
|---|---|
| What it rests on in pdfmake 0.3.11: a repeated header's cell with an id reading the last page its table reaches, a body row's cell the page it starts on | `report-render-pdf/src/pdfmake.test.ts`, "pdfmake's positions" |
| On the PDF: a heading over a 120-row table alone, as a run of two, in a framed section and over a group header that keeps three rows, each on page 1 with the line above it and the table's first row, the header on every page; one at a page's foot moving with such a table, with an empty table and with a keep-together block opening with a table; a table whose rows print nothing kept with by its header, and its heading, held as it stands, moved where such a table runs past its page | `report-render-pdf/src/flow.test.ts` |
| The fixture: a heading under the body's first line and a run of two, each on one page with its table's first row, the header over each table on every page, in both entries | `report-corpus/src/fixtures/kept-heading.ts`, rendered by `report-render-pdf/src/corpus.test.ts` and `browser.test.ts` |
| The check and the fixture's arithmetic: lines placed on one page found split across pages, or one not printed, each on a real PDF watched failing; none derived; every table of the fixture past every plausible page, its first heading under the body's first line, every line it places printed once | `report-corpus/src/checks.test.ts`, `fixture.test.ts`, `fixtures/fixtures.test.ts` |

**A frame on a page it continues on, held as it stands.** What pdfmake
puts first on a page -- a header it repeats -- stands above the frame
around it, and a frame in a frame starts on the outer one's top rule;
both are held on the PDF as they stand, by the paths and the runs PDF.js
reads back, until pdfmake adds a repeated header once the tables around
it have moved down
([0011](../decisions/0011-report-render-pdf-draws-the-document-and-refuses-what-it-cannot.md)):

| Where | What holds it |
|---|---|
| A table of 150 rows in a 2 pt frame, padded and filled, alone, under a paragraph and without a header row: on page 1 every line and the rule over the table inside the frame; on each later page the header above the frame's top rule, beside neither side and off the fill, the rule over the table above the top rule, and every row inside; failing where the header is not repeated or a frame draws no sides | `report-render-pdf/src/blocks.test.ts`, "sections" |
| A framed section of 90 lines in a framed section: the inner frame's sides starting the outer frame's border and padding below the outer one's on page 1 and on its top rule on page 2, every line inside both; failing where a frame draws no sides or its top padding is other than it states | `report-render-pdf/src/blocks.test.ts`, "sections" |

**A first page's own header, at every layer that reads it.** Which header
a page prints is decided once, by the renderer, and every layer that reads
the region is held where it reads it; a report without it is held to
printing as it did, on the PDF, by the suites and the gates that already
hold it
([0060](../decisions/0060-a-reports-first-page-may-print-a-header-of-its-own-or-none-in-place-of-the-page-header.md)):

| Where | What holds it |
|---|---|
| The format: absent, empty and holding components, each read back and hashed apart; what stands in it, a page field refused; its own budget; one space of ids | `report-spec/src/validate-first-page-header.test.ts`; the every-region cases of `validate-placement.test.ts`, `validate-qr-code.test.ts` and `validate-epc-qr-code.test.ts`; the walk's order in `walk.test.ts`; its words the report's own, in `words.test.ts`, whose guard reads a fixture holding it (0063) |
| The editing core: put and removed, one undo step each; a place in it refused while a report has none; `validLocations`, `fieldReaders` and `removeFieldWithReaders` reaching it | `report-core/src/commands/first-page-header.test.ts`, and both commands' shapes in `registry.test.ts` |
| The runtime: no key for a report without it; its blocks, none an empty list; every label the page header carries heading it; printed in a translation's words, as the page header is (0063) | `report-runtime/src/first-page-header.test.ts`, `languages.test.ts` |
| The renderer, on the PDF it produced: each of the corpus's `FIRST_PAGE_FIXTURES` read on page 1 as under a page header like its own and on every later page as under the page header alone; a one-page report, a QR-bill's slip under it and held below the taller header; a kept heading, a kept block, a table only page 1's taller body holds; its SVG counted once; no destination named for a heading in it | `report-render-pdf/src/first-page-header.test.ts` |
| The renderer, refusing: a page field or a page break in it, one too tall, one leaving page 1 no body, a page header leaving the later pages none, an image page 1's shorter body cannot hold, and under a page header taller than page 1's own a kept block, an image and a table's line under its header that only page 1's taller body could hold, each beside one that prints; an XRechnung's without the copy paragraph; and drawing the copy label at the head of page 1 | `report-render-pdf/src/refusals.test.ts`, `xrechnung.test.ts` |
| What it rests on in pdfmake 0.3.11: the background laid out in a box as large as the page, an empty node's top margin moving the next line, up for a negative one, a header function returning null, as the renderer's does, a table's fill painted under its text beneath the background | `report-render-pdf/src/pdfmake.test.ts`, "pdfmake's page top" |
| The checks: page 1 printing the page header in its own's place or of none, page 2 printing page 1's, page 1's body above its own header's foot, each a real PDF watched failing; the fixtures apart from `ALL_FIXTURES`, and both trial adapters refusing a document with one | `report-corpus/src/checks.test.ts`, `fixtures/fixtures.test.ts`, `trial/undrawn.test.ts` |
| Both builders: the choice in the report's properties, the region's group and band only where it is, a text placed in it by keyboard and a page number offered none of it, in three languages, with axe | `report-builder-core/src/scenario-first-page.ts`, run by `scenarios.test.ts` and by React's and Angular's runners; `properties.test.ts`, `targets.test.ts`, `outline.test.ts`, `geometry.test.ts`; the Studio's `parity.test.tsx`, both builders' trees compared as page 1 is given a header of its own and the page header back |
| The packed packages | The install gate's `consume.ts`, through `scripts/install-fixture/first-page.ts`: both commands through a session as a proposal carries them, from JSON, each one undo step, the removal refused where there is none; a page number offered none of the region's places and refused in it by the validator; and a report with one resolved, the same report without it to no key, and drawn on two pages, page 1's own header's fill on page 1 alone and the page header's on page 2 alone, read from each page's content stream |

**A report in several languages, from its words to the page.** Which
strings are words is one walk in report-spec, and each layer that reads
a language is held where it reads it; the claim that a translated render
prints that language's words and none of the report's own in another, on
the PDF
([0063](../decisions/0063-a-reports-own-words-are-written-in-each-language-it-declares-and-a-render-names-the-one-it-prints-in.md)):

| Where | What holds it |
|---|---|
| A translation's shape and bounds, and each language validated by every rule each place of its words holds them to, refused at the translation and naming the place | `report-spec/src/validate-translations.test.ts`, and a case of each of its codes in `validate.test.ts` |
| The places a word stands, and every other string the format holds named as no word, the fixtures held whole by the validator's own shapes, so that a string added to the format is one or the other by a decision | `report-spec/src/words.test.ts` |
| The report written in a language: every word and translated expression replaced and nothing else, the slip's language, no translations left, and a near locale refused | `report-spec/src/report-in.test.ts` |
| A word missing, once a word and a language; an expression a word only where it prints text and holds a quote; a translated expression compiled at every place its source stands, of its type and reading exactly what its source reads; what the report written in a language gives that its own does not; an unused translation; each `word-missing` read back to its source, matched at any place it stands, and those anywhere in the payment part apart, an expression whose first site prints no words among them (`missingWords`, 0085, 0088) | `report-core/src/diagnostics/words.test.ts`, `diagnose.test.ts` |
| Adding, removing and writing a language's words, one undo step each, by descriptor as a batch or a proposal carries them | `report-core/src/commands/translations.test.ts`, `registry.test.ts` |
| A render in a named locale: the report's own unchanged, an undeclared locale refused, every kind of word printed in the translation's, its numbers, dates and row order the locale's, a word missing refused in that language alone, the slip, the manifest, a chart, and form labels read in another locale refused | `report-runtime/src/languages.test.ts` |
| A form's labels read in the locale a read names, a generated report in one language, and a review's retype judged in every language | `report-forms/src/read.test.ts`, `many.test.ts`, `generate.test.ts`, `review.test.ts` |
| The corpus's invoice in four languages, whole in each, and written in each to the invoice written in it alone, word for word | `report-corpus/src/starters/invoice-languages.test.ts`, and its size in `report-size.test.ts` |
| On the PDF: each language's words and none of the report's own in another, its total as the locale writes it, the slip's headings in its language and its code's message, each PDF equal by `inflatedDigest` to the invoice written in that language alone; every starter and sample the same bytes with its own locale named as with none | `report-render-pdf/src/languages.test.ts` |
| The builders: a language added, shown, its missing words marked and listed by it, a word written from its field, the view back to the report's own, in both builders and three languages, with axe | `scenario-languages.ts` in `BUILDER_SCENARIOS`, run by the core and both builders' suites; the model in `report-builder-core/src/languages.test.ts`; the marks in React's `properties.test.tsx` and Angular's `parts.test.ts` |
| The builders: a report's styles after the languages, the invoice's `address` made smaller after its three places, one undo, a rename, an unused delete and a used one after a replacement, in both builders and three languages | `scenario-styles.ts` in `BUILDER_SCENARIOS`; `report-builder-core/src/styles.test.ts`, `style-uses.test.ts` |
| The Studio: the Preview in the language the builder shows, across the framework switch, refused while a word is missing; both builders' trees with a language shown; the journey's names and axe | `apps/studio/src/studio.test.tsx`, `src/preview/pipeline.test.ts`, `parity.test.tsx`, `journey.test.tsx`; in Chromium, the browser gate's `gate-languages.mjs` |
| The Studio: the invoice opened in French, English and German with that language's parties and part names; the reminder and the data sheet in French and English from Zollikofen; a word written in one language kept across a switch, a size kept for every language | `apps/studio/src/visitor-language.test.tsx`, `workspace.test.ts`, `starters/codec.test.ts`; `report-core/src/session.test.ts` (`rewrite`) |
| The packed packages | The install gate's `scripts/install-fixture/languages.ts`, run by `consume.ts`: French written through the packed session, refused while unfinished, then printed in fr-CH, its PDF titled in French |

What it does not see: a translated e-invoice's XML and PDF/A-3b, which
no external judge of the e-invoice gate reads; and whether a translation
says what the report's own words say, which review alone holds.

**The starters that print what 0059 to 0063 added.** An order
confirmation and a product data sheet, each held on the PDF it produced
and walked wherever a starter is
([0064](../decisions/0064-an-order-confirmation-and-a-product-data-sheet-are-starters-that-print-what-0059-to-0063-added.md)):

| Where | What holds it |
|---|---|
| The order confirmation's three tables, each picking one kind of its lines, each kind arriving out of its table's order, its deliveries of unlike sizes kept with three lines, its letterhead in page 1's own header and its pages counted; the data sheet whole in four languages, each the sheet written in it alone, its nine runs off the line the same in each and no Unicode super- or subscript in it; both under the firm's mark, the order confirmation's in page 1's own header | `report-corpus/src/starters/order-confirmation.test.ts`, `product-data-sheet.test.ts`, `logo.test.ts`, `starters.test.ts`, and their size in `report-size.test.ts` |
| On the PDF: each table's lines across the page break, totals recomputed in BigInt; the corpus's `verify` over both pages; the mark on page 1 alone and the running header from page 2; the third delivery's header on page 2 with its first three lines, and on page 1 with two of them when the count is taken out | `report-render-pdf/src/order-confirmation.test.ts` |
| On the PDF, in each of four languages: each run off the line by `shiftedRuns`, every line of the page, its values as Intl writes them and the U-value recomputed in BigInt, no German word that differs, and the PDF equal by `inflatedDigest` to the sheet written in that language alone | `report-render-pdf/src/product-data-sheet.test.ts` |
| A run set off the line read into its line by the corpus's rule, by the README's pictures' reader and in Chromium by the browser gate's | `report-corpus/src/lines.test.ts` (`offLine`); the pictures' lines in `report-render-pdf/src/pictures.test.ts`; `apps/studio/scripts/gate-page.mjs`'s `drawnPages`, its pictured pages held to `docs/images/pictures.json` |
| Both builders over both, a language the report does not declare added; the journey; the preview pipeline; the picker; a table column's label in the design view on the line under its table's, and axe's contrast of every label decided | `apps/studio/src/parity.test.tsx`, `journey.test.tsx`, `src/preview/pipeline.test.ts`, `src/starters/starters.test.ts`, `report-builder-core/src/css.test.ts`; in Chromium, the browser gate |
| veraPDF and Mustang on both as PDF/A-3b variants, veraPDF on both as PDF/A-2b | The e-invoice gate, `scripts/e-invoice/pdf-corpus.mjs` and its recorded run |

What it does not see: whether the board's values are a board's, and
whether its French, Italian and English say what its German says, which
review alone holds.

**The e-invoice pair in the Studio.** The XRechnung a starter beside the
e-invoice, the picker naming each by its kind, and a final render's XML
offered beside its PDF
([0065](../decisions/0065-the-xrechnung-is-a-starter-beside-the-e-invoice-and-a-final-render-of-either-offers-its-xml-beside-its-pdf.md)):

| Where | What holds it |
|---|---|
| The XRechnung the starter after the e-invoice, marked as the firm's letters are, and every starter's rule held of it | `report-corpus/src/starters/xrechnung.test.ts`, `starters.test.ts`, `logo.test.ts` |
| Its page, the copy, pictured; drawn as no PDF/A-2b | `report-render-pdf/src/pictures.test.ts`, `pdfa-2b.test.ts` |
| The picker's names, by kind, in the builder's words, none twice | `apps/studio/src/starters/starters.test.ts`, `studio.test.tsx` |
| The XML a final render hands on: the runtime's, the Factur-X's the bytes its PDF embeds, the XRechnung's beside a PDF that embeds none, read by namespace, its guideline its kind's and its total the page's; none in a preview; and, as each starter opens, byte for byte the XML the e-invoice gate recorded and judged | `apps/studio/src/preview/pipeline.test.ts` |
| Download XML beside Download PDF, the keyboard's next stop, the XML of the render on the paper until PDF.js has drawn a newer one, as UTF-8 under the starter's id; none where the render wrote none | `apps/studio/src/preview/pdf-view.test.tsx`; at every preview and final render the journey walks, each starter's final render in one builder, the two taking turns, `journey.test.tsx` |
| In Chromium, in both builders at every pass that walks the journey, eight of twelve: downloaded as a person downloads it, saved as the starter's `.xml`, Tab from Download PDF onto it, the Factur-X's the very bytes its Download PDF embeds and the XRechnung's beside a copy that embeds nothing, its guideline its kind's and its total the page's; and that state measured, Download XML on screen, as every other state is | The browser gate's `apps/studio/scripts/gate-e-invoice.mjs` (`downloadXmlChecks`), its download read by `gate-download.mjs`, whose test holds the link read by its own name; `browser-test.mjs`'s `measured` |
| No PDF/A-3b variant of the XRechnung's page, which a variant would draw as a PDF that says it is an XRechnung's copy and carries a Factur-X invoice: the variants read from each starter's kind of e-invoice and `KINDS` | `scripts/e-invoice/pdf-corpus.test.mjs` (`variantProblems`) |

What it does not see: an XML a person edited, which no validator judges
until a host's own run does, and whether a person finds Download XML,
which appears only with Final on.

**The payment reminder.** A QR-bill under page 1's own header, paying the
balance of two tables over one list, in four languages
([0066](../decisions/0066-a-payment-reminder-is-a-starter-that-pays-the-balance-of-a-customers-overdue-invoices-by-a-qr-bill-in-the-customers-language.md)):

| Where | What holds it |
|---|---|
| The two tables' conditions; the items' four kinds, one fee, their signs and their order, and each invoice's days overdue against its dates; the bill asking for `totals.balance` by the reminder's reference and message, its payload line by line; the letterhead in page 1's own header and the running header; the German reminder with three translations, every word written anew, whole, and written in each language the reminder written in it alone, its slip in that language | `report-corpus/src/starters/payment-reminder.test.ts`, `starters.test.ts`, `logo.test.ts`, and its size in `report-size.test.ts` |
| On the PDF, in each of four languages: both tables line by line, every total and what is due recomputed in BigInt and formatted with Intl; the slip's headings in that language alone; the code decoded by `readCodes`, asking for what is due by the reminder's reference and message; no German word that differs; the corpus's `verify` above the slip, each row known by its first two cells; the PDF equal by `inflatedDigest` to the reminder written in that language alone; and, with forty invoices more, the running header from page 2 and the slip on the last page alone | `report-render-pdf/src/payment-reminder.test.ts` |
| Its picture; drawn as a PDF/A-2b; the same bytes with its own locale named as with none | `report-render-pdf/src/pictures.test.ts`, `pdfa-2b.test.ts`, `languages.test.ts` |
| Both builders over it in three languages, Romansh added and its QR-bill selected; the journey; the preview pipeline; the picker | `apps/studio/src/parity.test.tsx`, `journey.test.tsx`, `src/preview/pipeline.test.ts`, `src/starters/starters.test.ts`, `src/studio.test.tsx`; in Chromium, the browser gate |
| veraPDF and Mustang on it as a PDF/A-3b variant, veraPDF as a PDF/A-2b | The e-invoice gate, `scripts/e-invoice/pdf-corpus.mjs` and its recorded run |

What it does not see: a host's days overdue and the signs of what a host
hands over, which only the host holds, and whether its French, Italian
and English say what its German says, which review alone holds.

**A starter's charts and its table, agreeing on the page.** The monthly
sales report, a bar chart and a pie of its lines beside one table of them
grouped by the bar chart's category, held on the PDF it produced and walked
wherever a starter is
([0067](../decisions/0067-a-monthly-sales-report-is-a-starter-whose-bar-chart-and-pie-print-the-totals-its-table-prints.md)):

| Where | What holds it |
|---|---|
| Both charts and the table over one field of every line, sorted alike, every value to the centime; its lines out of order, in product lines of unlike sizes, with credit notes, every line in its month and inside a chart's bounds; each bar and slice as the runtime resolves it, and each legend entry, to its total recomputed in BigInt and its share rounded once; its letterhead in page 1's own header | `report-corpus/src/starters/sales-report.test.ts`, `logo.test.ts`, `starters.test.ts`, and its size in `report-size.test.ts` |
| On the PDF: the table's lines across the page break, totals recomputed in BigInt; the corpus's `verify` over both pages, the charts' checks among it; each bar measured against the gridlines, as tall as its total, under its category and labelled with the digits its group's total prints in the table, the labels adding up to the month's; each slice measured by its turn to its region's exact share within a tenth of a point of arc, which a pie of the legend's rounded shares misses, its legend entry the region's total and its share rounded once; the mark on page 1 alone and the running header from page 2 | `report-render-pdf/src/sales-report.test.ts` |
| Its page 1 pictured; drawn as PDF/A-2b, its definition the plain render's with zrender's numbered names of its classes and clips read by the order they first stand in; printed with its own locale named as with none | `report-render-pdf/src/pictures.test.ts`, `pdfa-2b.test.ts`, `languages.test.ts` |
| Both builders over it, a chart's row selected among a row of each kind, in three languages and a language the report does not declare; the journey; the preview pipeline; the picker | `apps/studio/src/parity.test.tsx`, `journey.test.tsx`, `src/preview/pipeline.test.ts`, `src/starters/starters.test.ts`, `studio.test.tsx`; in Chromium, the browser gate |
| veraPDF and Mustang on it as a PDF/A-3b variant, veraPDF as a PDF/A-2b | The e-invoice gate, `scripts/e-invoice/pdf-corpus.mjs` and its recorded run |

What it does not see: a bar a cent off its total, which stands far less
than the quarter of a point the bar is measured to; its label prints the
digits, and holds the cent.

**A chart a person makes, in either builder.** Every property a chart
has a field, its series and its colours lists of groups, each edit one
`updateComponent`, held to the validator, to report-core's diagnostics
and to the PDF and the Word file a person downloads
([0093](../decisions/0093-a-person-adds-a-chart-in-either-builder-and-edits-every-property-it-has-one-field-each-its-series-and-its-colours-lists.md)):

| Where | What holds it |
|---|---|
| The lists the choices read: the types a series totals and each format kind displays, held to what the validator refuses | `report-spec/src/validate-chart.test.ts` |
| The currencies a report prints, by their pointers and in the order it prints them | `report-core/src/diagnostics/parts.test.ts` |
| A field for every property by a table over `ChartComponent`'s keys; each edit one step, undone whole; a pie refused on Kind of chart in the validator's sentence; an average brought its rounding at its field's places and said; Amount in the report's currency, a parameter's, past one read from a detail row, else the QR-bill's, else CHF, and A code after a parameter in the code the report prints; `format-rounds-again` on Decimal places, `rounding-not-decimal` on a series' places and a currency's problem on Currency alone; the series' and the colours' Add, Move up, Move down and Remove, Add unavailable at the bound, the last series' Remove refused in the validator's whole sentence, their groups said to belong to a list; each series in the colour at its place once a series or a colour is moved or removed; a word's field in a language the report declares | `report-builder-core/src/chart-fields.test.ts`, `properties.test.ts` |
| The palette offering a chart, inserting its default and dragging it; a chart's row and box named by its kind and its title or its category, in three languages | `report-builder-core/src/palette.test.ts`, `outline.test.ts` |
| What both builders do: a chart inserted by the keyboard, its category and order, its series, its kind, an average and an amount, a rounding said on Decimal places, its colours, undo and redo, a bar and a pie selected, its words in French, and Chart unavailable without detail rows | `report-builder-core/src/scenario-charts.ts`, run by `scenarios.test.ts` in the core, React's `scenarios.test.tsx` and Angular's `scenarios.test.ts`, with axe |
| Both builders' trees with a chart's series added, a pie refused and its colours chosen and given back, each state compared once the editor holds it | `apps/studio/src/parity.test.tsx` |
| In Chromium, in each builder: the sales report's bar made a line, a chart inserted by the keyboard into the order confirmation, the Preview brought into sight and the first render whose Download PDF is not the one offered before the edit downloaded, each Download PDF held by the corpus's chart checks and each Download Word by its reader's to the block resolved under Node, nothing sent | The browser gate's `apps/studio/scripts/gate-chart.mjs` |

What it does not see: what Word does with the chart a person made, as
for every chart (0076), and whether a chart a person made reads well:
a box too small for its words is refused by the render, which the
Preview says, and no field says before it.

**A signing place a person makes, in either builder.** Its role, its
mark, its box and its caption a field each, every edit one
`updateComponent`, held to the validator, and the place a person made
held on the final PDF they download
([0094](../decisions/0094-a-person-adds-a-signing-place-in-either-builder-and-edits-its-signer-its-mark-its-box-and-its-caption-one-field-each.md)):

| Where | What holds it |
|---|---|
| A field for every property but the id by a table over `SigningPlaceComponent`'s keys; Mark's options `SIGNING_MARKS`; a caption's binding exactly the header's fields but its image and the parameters, its runs with no Subscript or Superscript; each edit one step; the palette's word brought by the other mark in the same step and said, and a caption a person wrote, one that reads a field, another language's word, and the palette's word a declared language has written its own for kept; a role that is no field key, a side under `MIN_SIGNING_PLACE` and a box past the page refused on the field typed in, in the validator's sentence for that place; a caption's word the language's field, the role, the mark, the box and the bound run the same fields as in the report's own, a width and a mark written there the place's own | `report-builder-core/src/signing-place-fields.test.ts`, `properties.test.ts` |
| The palette offering every kind the format has; a place inserted and dragged; its default's box, caption and role, the role of the report's last place through containers; unavailable, said and refused as an insert and a drag in a report that carries an e-invoice and in one that holds `MAX_SIGNING_PLACES`, each held to `validLocations` of the default with the e-invoice taken away or one place removed; the chooser's places `validLocations`' and none in a page region; a place's row named by its mark, its role and its caption in three languages, again as they change, and without a caption | `report-builder-core/src/palette.test.ts`, `targets.test.ts`, `outline.test.ts` |
| What both builders do: a place inserted by the keyboard where no page region is offered, a role refused, Date chosen and the caption following, a side refused, a caption's words and binding, undo and redo, a signature and its date selected, a caption in French, and Signing place unavailable beside an e-invoice and at the bound | `report-builder-core/src/scenario-signing-places.ts`, run by `scenarios.test.ts` in the core, React's `scenarios.test.tsx` and Angular's `scenarios.test.ts`, with axe |
| Both builders' trees with a place inserted in every starter that takes one, the entry unavailable in the e-invoice starters, and the place inserted selected, a role and a side refused, Date chosen and its word following, each state compared once the editor holds it | `apps/studio/src/parity.test.tsx` |
| A container's label in the design view on the sheet's own ground, and the selected tint over it where the container is selected, so that axe decides it over a selected place under it | `report-builder-core/src/css.test.ts`; in Chromium, the browser gate's axe with the flat handover's date place left selected |
| In Chromium, in each builder, with Final on: the flat handover's date place captioned and widened, a place inserted by the keyboard into the order confirmation, each render after an edit told by its Download PDF's address read while the Preview is in sight, each final Download PDF held by the corpus's `verify`, `placesDrawn` among it, to the document resolved under Node, no Download Word and the note naming the Word writer's refusal in its place, the order confirmation's Download Word back once undone, nothing sent | The browser gate's `apps/studio/scripts/gate-signing-place.mjs` |

What it does not see: where each place landed as `renderPdfWithPlaces`
reports it, which the Studio does not call and the renderer's own tests
hold; whether a role typed is one the host maps, which only a send says;
and whether a place a person sized is one a signing service draws its
tab in, which no test here has sent.

**A starter generated from a form, finished by commands, on the page.**
The flat handover, the draft the generator writes of the corpus's
handover form with `HANDOVER_FINISH` applied, held to the generator, to
report-core and to the bridge, and on the PDF it produced
([0073](../decisions/0073-a-flats-handover-is-a-starter-generated-from-a-formancy-form-and-finished-by-commands-its-defects-by-room-its-photos-its-signature-and-a-place-for-the-owner-to-sign.md)):

| Where | What holds it |
|---|---|
| The form: version 2 the same as version 1 but for the declared rename and the row's photo; each submission its own version's; the photos, by `imageHeader`, PNGs of 64 by 48 and 48 by 64 and a JPEG of 48 by 32 that names no turn and carries a position, each its stored size; the mark's points whole and inside its box | `report-corpus/src/forms/flat-handover.test.ts` |
| Both versions valid to the pinned `@formancy/spec` and one rename and one added field by `diffSchemas`; the starter the generator's draft of version 1 with `HANDOVER_FINISH` applied in one `batch`, to its hash, with the notes this build expects; its data and images what the bridge reads of the version-1 submission; its locale `de-CH` and no translation | `report-forms/src/starter.test.ts` |
| Its table sorted and grouped by room, each heading kept with two rows; page 1's own header and the running header; the owner's two places; valid, with no diagnostic; its data resolved in a final render with no warning; its data naming the images `STARTER_IMAGES` holds for it; every starter titled as its report | `report-corpus/src/starters/flat-handover.test.ts`, `starters.test.ts`, `logo.test.ts`, and its size in `report-size.test.ts` |
| On the PDF: every defect under its room by the corpus's `verify`, the rooms and their defects in order; the bedroom's heading moved to page 2 with its first two rows; both headers by `regionsOn`; the tenant's mark subpath by subpath, with no ink around it; the photos as image objects at their boxes, below the line that counts them on their page, the JPEG the bridge's bytes with no position; the owner's places as `renderPdfWithPlaces` reports them, held by `placeProblems`, on the tenant's mark's page and under it; the starter's data edited to a typed name, no drawing printed, and to two photos, no empty box left | `report-render-pdf/src/flat-handover.test.ts` |
| A version-2 handover refused, naming the room and the version; the review blocked, offering the declared rename first and saying the added photo; the rename applied as one `batch` and one undo step, and the handover printed by `verify` grouped by the same rooms; a defect's own photo asked of no host by `filesToRead` and printed nowhere | `report-forms/src/review-pdf.test.ts` |
| Its page 2 pictured; drawn as a PDF/A-2b; printed with its own locale named as with none | `report-render-pdf/src/pictures.test.ts`, `pdfa-2b.test.ts`, `languages.test.ts` |
| Its Word file refused in both renders, naming its first place | `report-render-docx/src/starters.test.ts`, `apps/studio/src/preview/pipeline.test.ts`, `scripts/samples.test.mjs` |
| Both builders over it in three languages; the journey; the preview pipeline; the picker | `apps/studio/src/parity.test.tsx`, `journey.test.tsx`, `src/preview/pipeline.test.ts`, `src/starters/starters.test.ts`, `studio.test.tsx`; in Chromium, the browser gate |
| veraPDF on it as a PDF/A-2b, and no PDF/A-3b variant of a starter that marks a place to sign | The e-invoice gate, `scripts/e-invoice/pdf-corpus.mjs`, `pdf-corpus.test.mjs` and its recorded run |

What it does not see: a review in the Studio, which shows none (0073's
choice 2); that the printed rooms are version 2's words, since both
versions label the room alike; and what a flat looks like, since its
photos are made in code.

**A Word file, on the file its writer produced.** A Word file is no PDF,
and PDF.js reads nothing of it, so 0003's rule is held by another reader:
a claim about a report's Word file is checked on the bytes
`renderDocx` returned, read back by the corpus's `readDocx`, never on the
strings the writer built and never through a mocked writer
([0068](../decisions/0068-a-report-is-written-as-a-word-file-by-a-writer-of-its-own-and-what-belongs-to-its-pdf-is-refused.md),
extending 0003).

```
a fixture: a resolved document, and what its PDF must show, derived from it
   │
   ▼
the real writer ─────────▶ refused: held to the code and the subject the corpus's
   │                       wordRefusal derives from the document on its own
   ▼
readDocx reads the bytes back: the zip by a walk of its own and Node's zlib, the
package by ECMA-376's Part 2, every part's XML by saxes against a closed
vocabulary in the order ECMA-376 gives each element's children
   │
   ├─▶ verifyDocx: every key once and in order, every table's header, rows and
   │   cells, the header row marked to repeat, the kept rows marked, the regions'
   │   lines, the footer's page fields, the images' bytes, the runs set off the
   │   line; and, block by block, what the document states outright
   │
   └─▶ against the PDF of the same document, read with PDF.js: every word at the
       size, in the weight and the slant the other engine prints it in, and a
       text with line endings on as many lines as the file states
```

The reader shares no code with the writer: it is proved on a file typed
out by hand and zipped by Node's zlib (`report-corpus/src/docx/read.test.ts`),
and each check on that file with one thing taken out or written otherwise
(`report-corpus/src/check-docx.test.ts`). The writer runs every fixture of
the corpus and every starter, in every language it declares, as a final
render and as a preview, each written and verified or refused as the
corpus derives (`report-render-docx/src/corpus.test.ts`,
`starters.test.ts`); `blocks.test.ts` holds each row of the record's
table to the file, `refusals.test.ts` each refusal to its code, its
subject and its sentence, `text.test.ts` every string a document carries,
found by a walk that knows no field by name, to being read back as that
very text, `pictures.test.ts` a picture's part to the asset's bytes,
`fonts.test.ts` a token to the family its face states, and a family to
what Word reads of one, `bounds.test.ts` a file at each bound and one
past it, with the shapes inside the bounds that had cost the square of
their count and each thing a count had taken for less than it is
written as, and `stable.test.ts` the same bytes. `against-pdf.test.ts`
is what holds the two engines together,
since what the document leaves to an engine and what an engine must
refuse of a document are stated in each: the sizes, the weights and the
slant on the pages both write; the lines a paragraph and a cell with line
endings print, counted on the PDF by where the block after them stands
and held to the breaks the file states; every document of the corpus's
`MALFORMED` list refused by both by the same code and subject; one
document wrong in every place both engines look, refused by both for the
same place as each is put right; the image data a document's
pictures may hold, a number in each engine, by the picture each refuses
at; and the two documents the record says they refuse otherwise, a
picture past a bound of the writer's that is no picture either, by the
writer refusing its size and the renderer the picture. The Studio's
pipeline, its viewer and
its journey hold the file a person is offered to the document its PDF was
drawn from (`apps/studio/src/preview/pipeline.test.ts`), a writer that
throws or does not load to leaving the PDF as it printed
(`word-fault.test.ts`, `word-chunk.test.ts`), the writer and its two
libraries to a chunk the pipeline imports dynamically
(`chunks.test.ts`), and the browser gate holds
the file Chromium downloads to the document resolved under Node and to
the bytes Node writes (`apps/studio/scripts/gate-word.mjs`).

**A code in a Word file, on its picture.** A code is neither text nor a
table to the reader of a Word file, as it is neither text nor an image
to PDF.js: it is proved on the picture the file embeds, by two readings
that are not the writer's
([0074](../decisions/0074-a-qr-code-and-an-epc-qr-code-are-written-into-a-word-file-and-what-refuses-a-code-stands-below-both-engines.md),
extending 0068 and 0003). The corpus's `readPng` reads the part's bytes
back to pixels by its own walk of the chunks and Node's zlib, undoing
every filter PNG defines; `codeGrid` holds those pixels to a symbol in
whole pixels a module with four modules of quiet zone on every side and
no more, every pixel to the module it stands in; and ZXing reads them,
as it reads a page, for the text, its bytes, the level and the version.
Neither is enough alone: the grid cannot tell a symbol from its mirror,
nor ZXing a symbol from one in the corner of a larger square. So the
reader refuses a code ZXing reads only mirrored, turned or with dark
and light exchanged, a PDF page's as a picture's, and the version the
picture is a square of is held to the one ZXing reads. `verifyDocx`
holds each to its document, and so returns a promise, which every suite
and the gate wait for. `against-pdf.test.ts` holds a file's codes to the codes
decoded from the PDF of the same document, in squares of the PDF's size,
and both engines to refusing a code in the same words. Decoding is not
a comparison of pictures, here as for a PDF. What it does not show is
what Word draws of the picture, or what a phone reads of what Word
prints: the files with a code were opened in Word once, by hand, on 20
November 2026, and no test opens one.

**A chart in a Word file, on its part.** A chart with something to draw
is a part of the file, Word's own chart, and is proved on that part by
readers that are not the writer
([0076](../decisions/0076-a-chart-is-written-into-a-word-file-as-words-own-chart-from-the-runtimes-block-and-no-workbook.md),
extending 0068 and 0003). The corpus's `readDocx` reads the part by a
closed vocabulary of its own, transcribed from the schema a second time,
and holds it to the one form a report's chart is written in: a part that
leads to a workbook or an address, names a cell, or leaves to Word what
a report's chart states -- a title of Word's own, a smoothed line, a
missing value drawn as zero -- is refused. `verifyDocx` holds each chart
to its block: its kind, its box, every word, each value's digits as a
string, never as a number, the axis's ends as the block's lowest and
highest tick and its step as theirs, worked out in the corpus's own
BigInt, and the colours. Reader and check are proved on a file typed out
by hand, which passes as it stands and fails with one thing written
otherwise. `against-pdf.test.ts` holds every word a chart's part states
to a word the PDF draws, at that size in a face of that weight and
slant, and every word the PDF draws of a chart to one the part states or
a tick's text; and both engines to refusing each malformed chart by the
same code and subject. What none of it shows is anything Word draws:
where it puts a word, whether two meet, how long a bar is, and what it
writes on the value axis. The files with a chart were opened in Word
once, by hand, on 20 November 2026, and no test opens one.

**A QR-bill's slip in a Word file, on its page.** The slip is the file's
last section, and is proved on what the file states of that page
([0075](../decisions/0075-a-qr-bills-slip-is-written-into-a-word-file-on-a-page-of-its-own-and-every-line-of-it-is-shown-to-fit.md),
extending 0068 and 0003). The corpus's `readDocx` reads the two sections
apart and refuses a section ended anywhere else. `verifyDocx` works out
where each line stands from the exact heights the file states above it,
and holds each to SIX's millimetres, written out in the corpus from the
guidelines and the style guide and never read from the writer: the page,
the two lines the slip is cut along, each heading and value at its size
and weight, the blank fields' corner marks, that no text stands on a
line shorter than its face's own, which would cut ink, and that no row
that holds text is of an exact height, which would cut a line. The Swiss QR Code is
held on its picture: whole pixels a module from its very corner, the
Swiss cross where SIX's millimetres put each part of it, and what ZXing
reads in the pixels with the white the slip leaves around them, the
payload byte for byte. Reader and check are proved on a file typed out
by hand, which passes as it stands and fails with one thing written
otherwise; the corner marks' cases are the writer's own, on what was
read back of its file. The corpus holds no face's widths, so that a
line fits its place is the writer's suite's to show: by the advances of
the renderer's own font files, read by the test's own walk of their
tables. `slip-against-pdf.test.ts` holds the information's lines to the
lines PDF.js reads in the PDF's slip, the code to the code ZXing reads
on the PDF's page, and a list of bills no engine draws to the same
refusal from both. What none of it shows is anything Word prints: that
the slip stands at the page's foot at its size, that no line is broken,
where a baseline stands, or that a banking app reads the code from the
paper. Every file with a slip the writer writes of the starters, the
samples and the tests' bills was opened in Word once, by hand, on 20
November 2026, and found fine: the slip alone on the last page, at its
foot, and its code readable; nothing more of what Word did was written
down.

**A copy of an e-invoice in a Word file, on every header.** A report
that carries an e-invoice is written from its copy, and the copy is
proved on the headers the file states
([0077](../decisions/0077-a-report-that-carries-an-e-invoice-is-written-into-a-word-file-as-the-copy-the-runtime-labels-on-every-page.md)), extending 0068 and 0003.
The runtime's suite holds the copy itself: the label of its kind in the
render's language at the top of each header, a translation's among them,
no XML, and each way the option is refused. The corpus's `verifyDocx` then holds the file: the
invoice's lines and totals by the expectation its PDF is held to, as any
report's, and every header -- the page header, page 1's own, and a
slip's page's, which holds nothing else -- to opening with the label
alone in its paragraph, at its size, weight and colour. That check is
proved on files typed out by hand, which pass as they stand and fail
with the label taken out, moved, set among other words or printed
otherwise. The writer's suite writes the copy of every e-invoice sample
and holds that no part of the file holds the XML's root element and
that every part is one a report's file has; the corpus's reader already
refuses a part no relationship reaches and a relationship that leads
outside the package. It writes the copy the runtime resolves of a report
paid by a QR-bill and of one with a header of page 1's own, and refuses
an XRechnung's final render with its XML taken off, labelled as its PDF.
A Factur-X's with its XML taken off has no label to hold, and is written
as any report: the proof is of a document the runtime resolved. `against-pdf.test.ts` holds the label and the body
to the PDF drawn of the same copy. What none of it shows is that Word
prints a header on every page, or what a person does to the file
afterwards: a copy whose label was deleted, or whose total was typed
over, is a Word file like any other. Every copy the writer writes of
the e-invoice samples, both starters among them, and of the e-invoice
starter labelled in the other five languages and given a QR-bill's slip
was opened in Word once, by hand, on 20 November 2026, and found fine:
the red label at the top of every page, page 1 and a slip's page among
them; nothing more of what Word did was written down.

What it does not show is Word. That Word opens the file, repeats the
marked row, keeps the marked ones, draws the SVG, puts page 1's header
where the file says and works both fields out is held by no test, and no
schema judges the file in CI: 39 written files were validated against
ISO/IEC 29500-4:2016's transitional schema once, by hand, on 17 November
2026, which 0068 records as an observation. The order of an element's
children is transcribed from the schema twice, in the writer and in the
reader's vocabulary, and the record's table is read twice, by the writer
and by the corpus's check: a mistake made in both passes. The comparison
with the PDF is of words, not runs, on bodies without their page
regions; a table's rules and padding, a rule's space, a rectangle's
outline, the gap under a header and every colour print nothing it reads,
and are review's.

**What an agent is told.** The MCP's `render_check` answers a report's
lines, page by page, read back from the PDF the renderer drew of it with
the data the agent passed in, by a reader of report-mcp's own, which is
the corpus's rule written again ([0089](../decisions/0089-the-mcps-render-check-reads-the-pdf-back-with-pdfjs-at-the-corpuss-pin-the-first-published-package-that-carries-it.md)):

| Where | What holds it |
|---|---|
| The reading: every starter's final render, every Euro invoice sample and the corpus's runs set off the line, read equal to the corpus's `pageLines` of the same PDF; a run set off its line and a turned caption among them | `report-mcp/src/pdf-text.test.ts` |
| Nothing fetched and no file read, a page in Helvetica, never embedded, among the PDFs read | `report-mcp/src/pdf-text.test.ts` |
| The answer: the quotation's lines in the page's order, the runtime's refusals by their codes, a preview labelled, an asset held to its digest before anything resolves, no byte of the PDF; the report, the rows, a string, the pages and the answer each at its bound and one past it | `report-mcp/src/render.test.ts` |
| One PDF.js: report-mcp's pin the corpus's, a dependency | `scripts/mirrored-pdfjs.test.mjs` |
| The reader's fractions the corpus's, each | `report-mcp/src/pdf-text.test.ts` |
| The canvas PDF.js loads: every native addon refused unless its build's SBOM was read, the installed build by its digest and its components beyond the policy, every build and version the lockfile names; the never-loaded fonts held by the case they name | `scripts/dependency-licences.test.mjs` |
| The packed bin render-checking the quotation and reading its title back | The install gate's `mcp.ts` |

What it does not see is what PDF.js does not: the lines are text, and
where a line stands on its page is not answered. The two readers are held
equal on the corpus's PDFs and not on every report, and not at every
fraction of their rule: each fraction is held to the corpus's by name,
since the compared PDFs read alike for any word gap from 0.15 to
0.25 em.

**What an agent saves.** Given Report's server and a reference to the
person's token, the MCP's four server tools ask it through report-client
as that person, and send a save once nothing an agent can fix is left
([0088](../decisions/0088-an-agent-gets-reports-checks-over-the-model-context-protocol-from-a-server-of-reports-own.md)):

| Where | What holds it |
|---|---|
| The routes asked exactly `MCP_ROUTES`, none a version's; a save from `If-Match` or with `If-None-Match: *`; a report with what an agent can fix never sent, and one whose language lacks words saved, the payment part's named for the person; a template that is no report id refused before anything is sent; `draft-changed` answered with the revision that stands; a refusal by its code with what to do; an answer of another shape, a gateway's page and a lost save said and never read into -- against report-server itself through a recording fetch | `report-mcp/src/drafts.test.ts` |
| Both settings or neither; a variable's token read once and a file's before each request; a setting refused at start in a sentence that quotes no value; a planted token in no answer, instruction or line the bin writes, on every path | `report-mcp/src/main.test.ts` |
| Without a server the tools that need nothing and the instructions naming the four; with one every tool, their annotations, and a save, a read and a stale save through the protocol | `report-mcp/src/server.test.ts` |
| report-client made in `settings.ts` alone, named for its types elsewhere, and the network named by no module | `report-mcp/src/composition.test.ts` |
| report-client's `whoami` | `report-client/src/client.test.ts` |
| The verdict's languages from one diagnosis, equal to `diagnose`'s, `languageDiagnostics`' and `missingWords`' | `report-core/src/diagnostics/diagnose-by-language.test.ts` |
| The packed bin beside the packed server: one setting alone refused at start, and with both a draft saved, read, saved again as the holder of the token the file holds by then, and a stale save refused | The install gate's `mcp.ts` |

What it does not see: a host's identity provider, a gateway in front of
the server, or a server deployed anywhere but the suites' own process and
the install gate's host; and whether an agent's client hands its model
the instructions that say why the four are missing.

**What an agent is asked to translate.** The MCP's `missing_words` and
`propose_translation` ask an agent what report-ai asks a model for a
language's missing words, and read its answer by report-ai's reader,
held to the hash of the report the request was made of
([0088](../decisions/0088-an-agent-gets-reports-checks-over-the-model-context-protocol-from-a-server-of-reports-own.md),
[0085](../decisions/0085-a-model-is-asked-only-for-the-words-a-language-lacks-and-its-answer-is-one-batch-held-to-the-format-and-the-compiler-before-a-person-sees-it.md)):

| Where | What holds it |
|---|---|
| Every starter asked exactly report-ai's request, by value, with its briefing, its digest and the report's hash; the payment part's words never asked and named for the person; a language not declared `not-found`; a request past `MAX_MODEL_REQUEST_BYTES` refused by report-ai's code; the reviewer's shape, its request exactly at `MAX_MODEL_REQUEST_BYTES`, answered whole; every answer the format allows, built by `wordsAnswer` at its largest, fitting the line the SDK's `ReadBuffer` reads, the worst payment part the format admits within it, each kind of character costing no more than the proof counts, and a component of every kind, its every word place at its last index and nested as deep as the format nests, held to `LONGEST_PLACE`; a slip's word in thousands of runs named by its first places and a count; a decline answered without its reason; a hash that is no string refused as stale; every recorded answer read as report-ai reads a model's, into the same commands, hash, refusals and drops, a decline and an answer it does not read among them; the batch applied by `apply_commands` leaving report-ai's candidate and refused stale over a later edit; an answer to another report's request refused; a proposal past `MAX_ANSWER_BYTES` refused whole | `report-mcp/src/translation.test.ts` |
| The two through the protocol: an answer that refuses an entry proposed as no `isError`, its batch applied, a stale hash `isError`; the translate prompt leading through them in order, stopping at what the agent left empty or saw refused twice with nothing left for later but what a list has no room for, which it names to the person, `save_draft` named only where it is registered; `missing_words`' answer on the wire what the tool answers, its text and its structure | `report-mcp/src/server.test.ts` |
| `translation.ts` importing report-ai, report-spec and the package's own `tools.ts` alone | `report-mcp/src/composition.test.ts` |
| Every e-invoice diagnostic report-core names classified by whose work fixes it | `report-mcp/src/tools.test.ts` |
| The packed bin asking for the quotation's French, under the briefing the packed report-ai gives, reading an answer into a batch and applying it, the French title `Offre` | The install gate's `mcp.ts` |

What it does not see: an agent's model writing an answer -- the answers
read are report-ai's recorded ones and a script's -- and whether a
client hands the briefing to its model as the answer gives it.

**What it does not see.** A rule or a border through a row, a shape over a
line, a clipped glyph, white text on white: none is text or an image to
PDF.js, and the paths it reads are an SVG drawing's and a chart's alone. A
drawing is found by the size of its clip, so another of the same size, a
QR code's, could stand in for it, and a chart beside an SVG image of its
very size is told from it by their order alone. Of a chart: an empty
chart's box, which it draws nothing to mark; a pie's arc up to about half
a point off its circle, which `chart-arcs.test.ts` holds the renderer to
more tightly; document order where columns break across pages; a value's
label or a legend entry in a face whose metrics stand apart from the three
its tolerance was measured on; a colour a reader cannot tell from its
neighbour; and a mark under a word (0058). A run's box is computed from
its baseline and font size, so an accent reaching into the line below is
not seen. Pages are not compared
with approved pictures; decoding a code is not that. That no check reads
an engine's input and no engine is mocked is held by review alone
([0003](../decisions/0003-a-rendered-report-is-proved-on-the-pdf-it-produced.md),
[0020](../decisions/0020-a-qr-code-is-drawn-from-its-own-matrix-and-refused-where-it-may-not-scan.md)).

## 10.2 The gates

`.github/workflows/gates.yml` runs on every pull request and every push to
`main` through `ci.yml`, and before every release through `release.yml`, so
a release passes exactly what CI passes.

| Job | Command | What it proves | What it does not |
|---|---|---|---|
| `verify` | `pnpm build`, `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm check:pkg`, `node scripts/verify-licenses.mjs`, `node scripts/dependency-licences.mjs`, `pnpm test:repo` | Everything builds; no core package reaches a Node or DOM global; the vitest, Vite and tsdown configs type-check, through `tsconfig.tools.json`; every TypeScript and JavaScript file git holds meets the shared lint rules, typed through the tsconfig the typecheck checks it in, and is as Prettier writes it, which the check reads and never writes -- each watched failing on 30 October 2026, on a floating promise and on a double-quoted string planted in `packages/report-spec/src/version.ts`, the file put back byte for byte ([0050](../decisions/0050-every-typescript-and-javascript-file-is-linted-and-formatted-by-the-rules-the-four-repositories-share.md)); each package's manifest and types are right by publint and attw; every published package declares the licence and ships it; every production dependency and font file is under an admissible licence, by its identifier and the font's name table ([0006](../decisions/0006-dependencies-and-fonts-allow-public-source-and-licensed-production.md)); the repository's guards (§10.3) | That a package works outside the workspace, where a symlink to its source no longer resolves it; a licence's terms beyond its identifier, a font inside a script, code a package vendors ([§8.7](08-crosscutting-concepts.md#87-licences)); whether what a lint rule reports is a defect, and whether a disable comment's reason is true |
| `test` | Each package's and app's `test:coverage`, one job each | Each suite passes on a runner of its own. Coverage is reported to Codecov and gated nowhere | A package's suite runs its source, not the `dist` that ships ([0014](../decisions/0014-a-release-report-is-derived-from-the-run-that-gated-it.md)) |
| `browser` | The Studio's `test:browser`, two of its passes at a time, with the build served under `/report/` as formancy.ai serves it, and `test:pictures`, with it served at the root of an origin nothing resolves; then the pages' `test:browser`, their build served under `/report/` with the demo's headers; all three in Chromium | What jsdom cannot see: no sideways scroll down to 320 pixels, the first Tab on the skip link, axe finding nothing on it shown and measuring its contrast, and Enter on it, given the focus where the first Tab missed it, putting the keyboard on `<main>`, axe's contrast and target size at every starter in both builders, every starter's PDF drawn on white with the text it prints and its Download PDF drawing what `docs/images/pictures.json` records, the invoice, the reminder and the data sheet held to the English print the Studio opens them as, the invoice to `docs/images/samples.json`'s invoice-en (0154), each Download PDF read as the Preview offers it when it is downloaded, read again where a render replaced and revoked the address read before the download, and a failure at the address still on the link said as it failed (`apps/studio/scripts/gate-download.mjs`, whose race `gate-download.test.mjs` holds in the Studio's suite), the switch between frameworks, a real pointer's drag, a pane and the Preview hidden and shown again, the Preview where the window has room for it — in the builder's middle up to 2052 pixels, the invoice's QR-bill whole in its first view at 1280, 1366, 1440, 1536 and 1920, at half size or more ([0090](../decisions/0090-a-preview-opens-a-report-that-carries-a-qr-bill-with-its-slip-in-view-and-nothing-moves-the-paper-after.md)), and beside the builder past that — and swapped with the design view both ways by keyboard, a side pane hidden, or on a phone the bar's Preview pressed, the moment an edit prints, the two builders' accessible trees compared, every variable of the installed `@formancy/themes/room.css` and its colour scheme as the built page computes them, an image added in each builder from the keyboard through the platform's file chooser, placed, printed, undone and redone, the file input empty again, and nothing sent: no request but to `blob:` and `data:` addresses and GETs without a query of the files the build wrote, and no WebSocket ([0033](../decisions/0033-a-person-adds-an-image-in-either-builder-and-the-host-keeps-its-bytes.md)), the invoice's QR-bill selected in each builder, an IBAN refused on its field and one typed, and the Swiss QR Code the Download PDF draws, decoded from its pixels, paying it ([0039](../decisions/0039-a-person-selects-a-reports-qr-bill-and-edits-it-field-by-field-in-either-builder.md)), each e-invoice starter's final Download XML in each builder, the keyboard's next stop after Download PDF, the Factur-X's the very bytes its Download PDF embeds and the XRechnung's beside a copy that embeds nothing ([0065](../decisions/0065-the-xrechnung-is-a-starter-beside-the-e-invoice-and-a-final-render-of-either-offers-its-xml-beside-its-pdf.md)), French added to the quotation in each builder from the keyboard, the Preview refusing it while its words are missing and printing the report's own again, undone with its switch (0063), the invoice already holding French and opening in the visitor's language (0154), each starter's Word file as its Download Word gives it in each builder, the keyboard's next stop after Download PDF, read whole by the corpus's `readDocx` in Node, held to the document resolved there and byte for byte the file the writer writes of it there, or, where the writer refuses the report, no link and the note of why, and the Word file of an edit holding the edit ([0068](../decisions/0068-a-report-is-written-as-a-word-file-by-a-writer-of-its-own-and-what-belongs-to-its-pdf-is-refused.md)), and no request or connection hint to any other origin; every pass served under the headers the deploy writes, for the gate's address, the content security policy refusing the page nothing, and PDF.js printing in its worker rather than on the page's thread ([0051](../decisions/0051-the-demo-is-served-under-a-content-security-policy-that-admits-its-own-files-alone.md)); every page of the product pages' built sitemap answering as itself, at 320 pixels with and without the web fonts, a phone, one pixel past each breakpoint their built stylesheet writes in rem, a laptop and a screen, with no sideways scroll and nothing past either edge, axe finding nothing, the first Tab from the load on the skip link and Enter on it putting the keyboard on `<main>`, the released room, every face loaded, nothing fetched or hinted outside the built pages and nothing the policy refused, by the Studio's gate's own reads in `apps/studio/scripts/gate-measure.mjs` ([0053](../decisions/0053-the-product-pages-are-measured-in-chromium-by-a-browser-gate-of-their-own.md)); the README's pictures say what their page says ([0013](../decisions/0013-the-studio-is-the-same-room-and-its-pictures-are-taken-by-a-script.md), [0019](../decisions/0019-a-person-hides-the-panes-the-design-view-needs-the-room-of.md), [0023](../decisions/0023-the-studio-and-the-pages-serve-their-own-faces-and-ask-no-other-site-for-anything.md), [0029](../decisions/0029-the-preview-stands-in-the-design-views-place-where-it-does-not-fit-beside-the-builder.md), [0032](../decisions/0032-the-invoices-and-the-quotation-print-one-invented-wordless-mark-at-the-top-left-of-their-first-page.md), [0034](../decisions/0034-the-studio-and-the-pages-wear-formancys-room-by-importing-the-released-one.md)) | Firefox and WebKit; what a picture or a product page looks like; a link from a product page to the Studio, which is not served beside the pages; the first viewport from 769 to 1279 pixels; a report with no QR-bill opening at its first page's top, which jsdom's `pdf-view.test.tsx` holds over a stand-in for PDF.js |
| `install` | `pnpm test:e2e:install` | The packed tarballs install into plain npm projects, one per kind of host; every entry resolves; the types check with `skipLibCheck` off against that host's types alone; the Node packages run end to end, a render's manifest naming the data's source among them, the Data provider's forms and a form submission a host names, and one holding a full name refused ([0041](../decisions/0041-a-renders-manifest-names-where-its-data-came-from-by-identifiers-alone.md)), the renderer's images among them written in the order pdfmake opened them on the PDFKit the install resolved, each of its three decodes ahead of another image, so that one called past the renderer's wrapper ends the run unsettled (0035), and a PDF/A-2b of the quotation read with Node alone, a Factur-X refused as one (0057), and a report's French written through the packed session, refused while a word is missing and printed in fr-CH once it is whole (0063), and the quotation written as a Word file by the packed writer on the fflate and the pako a clean install gives it, its parts read with Node's zlib alone, its title, its instant and the firm's mark's very bytes in it, the same bytes twice, and the quotation with a QR-bill written with its slip as the file's last section, and refused for its payment part in a currency SIX does not allow ([0068](../decisions/0068-a-report-is-written-as-a-word-file-by-a-writer-of-its-own-and-what-belongs-to-its-pdf-is-refused.md), [0075](../decisions/0075-a-qr-bills-slip-is-written-into-a-word-file-on-a-page-of-its-own-and-every-line-of-it-is-shown-to-fit.md)); each builder is drawn on a server, with and without a host's view in its design view's place, with a host's store for images, with a QR-bill selected and in two languages, the second shown -- its switch in the bar, its boxes marked missing and a field's note (0063) -- and bundled for a browser, at the newest and the oldest release its peer range admits; the report server, in a Node host holding it and report-client and what they declare and nothing else, made over a file store on a directory of its own and listening in that host's process, answering `/health`, the one 401 and whoami for a token signed with `node:crypto` alone, with data-identity 0.10.0 from the registry ([0046](../decisions/0046-report-has-a-server-of-its-own-over-the-hosts-verified-identity.md), [0047](../decisions/0047-report-server-verifies-the-hosts-token-with-formancy-datas-data-identity-0-3-0.md)), and, through the packed client, a draft saved, read back at its version, its revision and its digest, with the token's subject as `savedBy`, and a save from the draft read refused `draft-changed` once another has saved from it, one audit event for each of the client's requests, and, made with a scripted completer, its model named and asked through report-ai's `askThrough` over the packed client under report-ai's briefing, the trail's event saying the kind, the length and how it ended and nothing of what was asked (0084); report-client in a browser's host of its own, type-checked against the DOM's types with `@types/node` refused there, taking a save from a `Draft` or a `DraftSaved` as it came, and what it exports bundled for a browser ([0049](../decisions/0049-a-templates-draft-is-kept-by-the-report-server-one-per-tenant-saved-by-compare-and-swap.md)); report-mcp in a Node host of its own, beside the SDK's client at the release report-mcp declares, its bin launched by the command npm linked through that client's stdio transport, as an agent's client launches it, the tools listed with the descriptions and read-only, closed-world annotations the packed library exports, a report report-spec makes validated with its hash and its diagnostics, a command applied and a stale hash refused as `isError`, and the version the tarball carries, and, beside the packed report-server listening in that host's process, with one setting alone the packed bin refused at start, and with both the four that ask the server listed, a draft saved, read back, saved again from its version as the holder of the token the file holds by then, and a save from the replaced version refused `draft-changed` with the revision that stands ([0088](../decisions/0088-an-agent-gets-reports-checks-over-the-model-context-protocol-from-a-server-of-reports-own.md)); the getting-started guide's code is compiled and run ([0015](../decisions/0015-the-getting-started-guide-is-compiled-and-run-by-the-install-gate.md)) | A builder mounted in a DOM — no focus, key, pointer or re-render there; the registry's copy of a package; the server's image, which is the container gate's; report-client in a browser, and the guide's draft host, which are bundled and never run against a server there; the Word writer's packed declarations against the DOM's types alone, which are checked against Node's, and its file in Word; an agent's own client launching the MCP's bin, and the MCP host's declarations without the one name, `HeadersInit`, it declares for the SDK's |
| `container` | `node scripts/container.mjs`, on the runner's Docker, with nothing installed | The server's image, built from the checkout by `packages/report-server/Dockerfile` on its pinned Node 26 base and run: unconfigured, it stops naming every setting it needs and no module is missing; with a secret reference it cannot resolve, it exits 1 with that one sentence and no stack trace; configured, it answers `/health`, refuses no token, a forgery and a tenantless token with the one 401, answers whoami for a token the gate signed, answers nothing else, says `no-store`, runs as `node`, carries the repository's `LICENSE.md` and `NOTICE` by their digests, writes `/var/lib/formancy-report` and no path of its own code in `/app`, answers an author's `GET /v1/model` with none and a digest for each briefing (0084), logs one audit line per answered request holding no token, no part of one and no claim's value, lives through SIGHUP, stops on SIGTERM with exit 0, and answers whoami on a read-only root file system, the store's directory then a volume, which the server needs writable to start; keeps an author's draft across a restart on the same named volume, the report read back deep-equal at revision 1 under its digest, in the body and the `ETag`, keeps a PNG and reads it back byte for byte by its digest, and saves and reads a draft on a read-only root, its store a volume (0049); given a key set file, it names its kids when it starts and, on SIGHUP, reads it again, a token under the kid added answered after and not before; and the rate limit, the trusted proxies and the origins it is given change what it does, or stop it naming the setting. It writes its record, test-results/container.json, however it ends, and removes every container it started (0046) | A published image, which no release makes yet; the image's operating system packages and their licences; more than one instance; TLS and a proxy in front of it; any architecture but the runner's |
| `e-invoice` | `pnpm build`, then `node scripts/e-invoice.mjs --java "$JAVA_HOME/bin/java"`, on the Java the register names | Mustang and KoSIT's validator accept the XML the runtime writes of each e-invoice sample, KoSIT in its kind's scenario, `EN16931 (CII)` for a Factur-X invoice and `EN16931 XRechnung (CII)` for the XRechnung sample, whose PDF is a copy no tool judges, four controls of it each refused for the one rule of XRechnung's it breaks, and report-spec's XRechnung needs, the contexts and tests of the rules it holds by the format, its Skonto reading and its version held to XRechnung's schematron, and its release to the register ([0038](../decisions/0038-a-reports-e-invoice-may-be-an-xrechnung-3-0-whose-xml-a-host-takes-and-whose-pdf-is-its-labelled-copy.md)), and veraPDF and Mustang the PDF/A-3b the renderer draws of it, the firm's mark drawn in it as an SVG ([0032](../decisions/0032-the-invoices-and-the-quotation-print-one-invented-wordless-mark-at-the-top-left-of-their-first-page.md)), each at the release `docs/release/e-invoice-tools.json` pins and refused unless its SHA-256 is the registered one, veraPDF and the copy inside Mustang no older than the register's floor; and veraPDF and Mustang accept the first sample's e-invoice drawn on variants -- every starter's pages but an XRechnung's, whose copy is no PDF/A (0065), the fonts fixture, a page of every image kind PDFKit embeds with a QR code, a rectangle, a rule and a logo in its header, a page of SVGs in every way svg-to-pdfkit paints one, report-corpus's SVG at every bound an e-invoice holds one to, in the smallest box the renderer draws it in, and a page each of report-corpus's bar, line and pie charts and of a bar in a host's serif face, laid out by ECharts [0058](../decisions/0058-the-renderer-lays-a-chart-out-with-apache-echarts-and-prints-its-marks-and-its-words-where-echarts-placed-them.md); veraPDF alone, in a second run with `--flavour 2b`, each result held to its PDF/A-2b profile, accepts every starter that is no e-invoice drawn as a PDF/A-2b, four variant pages on the quotation's, the corpus's charts among them, and the corpus's two fonts fixtures, and refuses the quotation drawn plain and the e-invoice sample's PDF/A-3b, which it accepts as a 3b when left to detect the flavour, the gate's own reading holding each sample's and variant's XMP to part 2 and B and finding nothing embedded (0057); each control, broken one named way, is judged exactly as the corpus expects, at least one tool refusing it and each tool refusing at least one control of its format, with exactly the messages expected, Java's HTTP and HTTPS proxies pointed at a dead port (a raw socket is not caught); Mustang is judged by its PDF part as well as its exit status, which is 0 on a PDF whose XML is valid whatever its PDF/A says, and pdf-lib counts each PDF's files and compares their bytes with the XML, and the gate's reading of each sample's and variant's XMP holds its file name and its conformance level to the XML it embeds; a warning or a notice fails the run unless `scripts/e-invoice/accepted.json` accepts it with its reason; report-spec's closed lists and rule ids are held to the schematrons the tools run, and its XRechnung rule ids and the two shapes it holds a seller's contact to, each expression's string, the test that reads it and the rule's context, to XRechnung's schematron in the same configuration ([0037](../decisions/0037-an-e-invoice-may-name-electronic-addresses-the-sellers-contact-and-its-business-process-none-needed-for-german-b2b.md)); a run fails where the corpus recorded in `scripts/e-invoice/recorded/` for the judges' tests is not the one it judged, a PDF by a digest of its objects inflated ([0027](../decisions/0027-a-report-carries-one-en-16931-invoice-written-from-the-values-its-page-prints.md), [0031](../decisions/0031-an-e-invoice-is-drawn-as-a-pdf-a-3b-that-embeds-its-xml.md)) | A customer's template, since only the samples, the starters and their variants are judged; the fx namespace, which no tool reads, and the XMP's conformance level against the XML's profile, which no tool compares and the gate's own reading does; CEN's release 1.3.17, which report-spec's rules follow, since the pinned tools run 1.3.16; that a receiver takes the file; that KoSIT's XRechnung scenario takes a customer's XRechnung, since the sample is the one file judged in it; a Leitweg-ID's check digits, which neither tool checks (0038). On 18 October 2026 it had passed on Windows, on Zulu 25 and Temurin 17, and had not run in CI; with 0037's fourth sample and its control it passed on 20 October 2026, and with 0038's XRechnung sample and its four controls on 21 October 2026, on Windows, on Zulu 25; 0057's PDF/A-2b corpus was judged as it expects on 11 November 2026 on a Mac, on Zulu 22.0.1, as evidence, and recorded on 15 November 2026 on an Apple M2 Mac, on Corretto 17.0.6, CI's run on Temurin 17 being the gate |
| `report` | `node scripts/release-report/report.mjs` | Every job above left results of this run; no test or test file was skipped or missed by its suite; every planned browser pass was made; every planned install host was checked whole; the e-invoice gate judged every file as its corpus expects, by the tools of its format, XML, PDF or PDF/A-2b, each tool at its register's version and bytes, no veraPDF below its floor and, in CI, on the register's Java major version; the container gate made every check `scripts/container.mjs` plans and no other, each passed, on an image that said it runs the Node of the base the Dockerfile names, as `node` -- the base itself is the Dockerfile's digest, which Docker verifies and `dockerfile.test.ts` pins, and is not compared again (0046); two builds of a package agree; each release gate's evidence and each limitation's `heldBy` test passed ([0014](../decisions/0014-a-release-report-is-derived-from-the-run-that-gated-it.md), 0027) | Whether a limitation's sentence is still true: the register's fence detects a record's change, not its meaning |

Beside them: `cla.yml` holds every commit author of a pull request to a
signature on the CLA as it stands (`scripts/check-cla.mjs`), and
`security.yml` runs CodeQL and, on a pull request, GitHub's dependency
review. None of these is required to merge: `main`'s ruleset requires no
status check ([`GOVERNANCE.md`](../../GOVERNANCE.md)). No hosted reviewer
comments on a pull request: on 2026-12-22 the repository was taken out of
the CodeRabbit GitHub App, a setting of GitHub's that nothing here reads,
and the settings that kept it to comments went with it, so put back it
would run on its defaults, which write into a description and offer commits
to the branch
([0101](../decisions/0101-coderabbit-reviews-a-pull-request-and-decides-nothing.md)).

**The product pages' suite**, one of the `test` job's, reads the pages the
build writes back with the DOM, as a crawler reads them, and holds them
to these rules
([0021](../decisions/0021-the-product-pages-are-static-html-in-four-languages-beside-the-studio.md)):

| What | What holds it |
|---|---|
| Every page's head, links and their headings, words and sitemap, each check broken once and watched naming its subject | `apps/pages/src/site.test.ts`, `checks.test.ts` |
| Every card's evidence: each file of the checkout, a test or a gate's entry, one list for the card in every language, and the cards a page shows its group's ([0056](../decisions/0056-the-start-page-leads-with-a-card-for-each-topic-report-is-built-around-every-card-on-the-site-names-the-tests-it-rests-on-and-no-page-compares-report-with-another-product.md)) | `apps/pages/src/evidence.test.ts` |
| Every word a page takes from the Studio, in quotes in a scene of `docs/images/readme/captured.json`, and said on every page of its group (0056) | `apps/pages/src/studio-words.test.ts` |
| What the start page says Formancy Report does not do yet, each absence but the one list of detail rows held to report-spec's component kinds and printed blocks, or to the published packages' manifests, the report format said to be a draft while report-spec reads version 0, and every absence listed in every language with the roadmap linked (0056) | `apps/pages/src/limits.test.ts` |
| Every page's status: the site refusing to render, in one error, once the changelog names another release, the start page's line first; the start page's topic cards, totals, hero and dated absences, and its link to the changelog's Unreleased refused once that heading is gone ([0024](../decisions/0024-the-invoice-comes-in-four-languages-as-samples-and-a-qr-bill-page-shows-them.md), [0028](../decisions/0028-the-euro-invoice-comes-as-samples-from-six-euro-countries-and-an-epc-qr-code-page-shows-them.md), 0056) | `apps/pages/src/site.test.ts`, `product.test.ts`, `qr-bill.test.ts`, `epc-qr-code.test.ts` |
| The start page's request for a licence: in every language, the hero's last action leading to the licence section's last heading, whose one paragraph, the section's last, links mail to the licence's address alone (0098) | `apps/pages/src/product.test.ts` |
| Every picture's description: each quote on a line its picture's page prints, or a picture of the Studio's scene records, in every language, every picture but the Studio's quoting its page, and every figure a picture a page shows; and the homepage every published package names, the English start page the build writes, read with the repository from manifests that name one each (`apps/pages/scripts/inputs.test.mjs`) ([0081](../decisions/0081-the-start-page-names-pdf-and-word-pages-for-invoices-word-files-and-each-report-designer-join-it-and-every-package-names-keywords.md)) | `apps/pages/src/figures.test.ts`, `site.test.ts` |

What it does not see: whether a sentence claims more than its tests show,
whether a card's list holds every test its claim needs, and the
translations, which review holds; what a page looks like in a browser,
which no test of the suite opens.

## 10.3 The repository's guards

`pnpm test:repo` runs every `scripts/**/*.test.mjs`. They hold the files
that describe the repository rather than a package. Among them:

| Guard | Fails when |
|---|---|
| `upstream-deps.test.mjs` | An `@formancy/*` dependency from outside the workspace, in the root manifest or a workspace's, is a range, a link or a path ([0002](../decisions/0002-depend-on-upstream-never-copy-it.md)) |
| `dependency-licences.test.mjs` | The licence policy's rules, each on a fixture, then the real tree: a package, a font, an ICC profile no review admits, a font admitted as never loaded at another digest, from another dependent or held by no case of the name it gives, a native addon no review read the SBOM of, a canvas build or version the lockfile names unread, and a Formancy Data package reached from any but the one package it is admitted for ([0089](../decisions/0089-the-mcps-render-check-reads-the-pdf-back-with-pdfjs-at-the-corpuss-pin-the-first-published-package-that-carries-it.md), [0006](../decisions/0006-dependencies-and-fonts-allow-public-source-and-licensed-production.md), [0031](../decisions/0031-an-e-invoice-is-drawn-as-a-pdf-a-3b-that-embeds-its-xml.md), [0047](../decisions/0047-report-server-verifies-the-hosts-token-with-formancy-datas-data-identity-0-3-0.md)) |
| `ignored-optional.test.mjs` | A build of recheck in pnpm-lock.yaml or in the store pnpm installs under node_modules, a `recheck`, `recheck.exe` or `recheck.jar` there, the files recheck's own code runs, a recheck the lockfile installs whose manifest is not there to read, or an optional dependency of the installed recheck that pnpm-workspace.yaml's `ignoredOptionalDependencies` does not name, so that the platform executables `@formancy/server-core`, report-server-core's suite's devDependency, would bring stay off every machine (0084) |
| `container.test.mjs` | The container gate leaves no record when it cannot run Docker, runs anything when the report imports its checks (0046), or stops planning the draft slice's three checks: a restart on one volume, an image read back, a save on a read-only root (0049), or the model's, the image answering none (0084) |
| `licence-status.test.mjs` | A document's licence sentence says another version, date or address than `LICENSE.md` ([0001](../decisions/0001-a-paid-module-in-its-own-repository.md)), or a mail link of a document git tracks, as Markdown's lexer reads it, sends mail elsewhere or to nobody or shows another address in its words, raw HTML in one holds a link, or the README or its request is not read or its top's link to it lands on no heading ([0098](../decisions/0098-a-reader-who-would-run-report-in-production-is-asked-to-request-a-licence-its-price-on-request-from-the-readmes-top-and-the-start-pages-hero.md)) |
| `workflows.test.mjs` | A workflow loses its shape: an unpinned third-party action, a `${{ }}` in a script, a cache in a release, a job without its collect step ([0014](../decisions/0014-a-release-report-is-derived-from-the-run-that-gated-it.md)), `verify` without `pnpm lint` and `pnpm format:check` after the build and the typecheck and before the guards (0050), the `browser` job without the pages' gate before its collect step, or without the pages' files among those it uploads (0053), or cdxgen in another job than `sbom`, or an SBOM pinned before it is held to the report and to a lockfile npm wrote in `check-sbom` (0116), or anything but GitHub's own actions and one script in a job whose identity npm takes (0134) |
| `lint.test.mjs` | A TypeScript or JavaScript file git holds is not linted, has a rule at `warn` or a rule of the recommended sets off beyond the shared relaxations, is in no tsconfig lint types it with but for the install fixtures, or resolves to another style; lint types with other tsconfigs than every `tsc` of the root's and each workspace's typecheck runs; or the format check stops naming a misformatted file of an extension git holds (0050) |
| `prettier-merge.test.mjs` | A merge of `main` across the format through `scripts/prettier-merge.mjs` conflicts where only one side changed what a line says, stops conflicting where both did, or stops merging a side Prettier cannot parse unformatted, as a conflict that says so; Formancy Data's, which nothing compares with Data's (0050) |
| `ci-test-jobs.test.mjs`, `codecov-config.test.mjs` | The `test` matrix or `codecov.yml` and the workspace disagree |
| `getting-started.test.mjs` | A block of the guide escapes the install gate, or a link or anchor in it no longer resolves ([0015](../decisions/0015-the-getting-started-guide-is-compiled-and-run-by-the-install-gate.md)) |
| `palette.test.mjs` | A stylesheet of any kind Vite bundles, or a page's `<style>`, here sets a variable of the installed `@formancy/themes/room.css` or types one of its colours at any alpha, or one of its own but the paper's, or casts a shadow too deep for the muted text beside it ([0125](../decisions/0125-the-studio-and-the-pages-wear-the-light-room-at-its-type-and-no-stylesheet-here-types-a-colour-of-its-own.md)); an app takes the room nowhere, twice, or before the last `@formancy/themes/workbench.css`, or names either outside its entry; the Studio and the pages resolve it to different bytes; the Studio's `theme-color` is not the room's ground, or its font stacks not the workbench's; or the installed room and workbench part ([0034](../decisions/0034-the-studio-and-the-pages-wear-formancys-room-by-importing-the-released-one.md)) |
| `pictures/readme.test.mjs` | A README picture's caption quotes what the parts its capture recorded in `docs/images/readme/captured.json` do not say, or a picture's bytes are not the ones captured ([0013](../decisions/0013-the-studio-is-the-same-room-and-its-pictures-are-taken-by-a-script.md)) |
| `release-report/limitations.test.mjs` | A record has no register entry, or changed since it was read ([0014](../decisions/0014-a-release-report-is-derived-from-the-run-that-gated-it.md)) |
| `release-notes.test.mjs` | A release body carries another section than its version's, a section that folds its detail whole or with no link to the whole section at its tag, a section that folds nothing other than whole, a link to an anchor GitHub does not give the heading, or the newest release's body does not fit GitHub's 125,000 characters with room for the report's summary ([0080](../decisions/0080-a-release-body-carries-its-sections-summary-and-links-the-whole-section-where-the-section-folds-its-detail.md)) |
| `e-invoice/*.test.mjs` | A module of the e-invoice gate stops doing its part: the judges, veraPDF's among them, over the run recorded in `scripts/e-invoice/recorded/`; the registers, the admitted licence, veraPDF's floor and the accepted warnings; the cache's hash check; the corpus, the PDFs and their controls; the reader of the tools' XML; the digest of a PDF's objects; the unzip; the recording, which holds no path of the machine it ran on (0027, 0031) |
| `mirrored-pdfjs.test.mjs` | The corpus, the Studio or report-mcp pins another `pdfjs-dist` than the release whose ends of an inline image report-documents copied, `MIRRORED_PDFJS` in `inline-end.ts`, or pins it by a range ([0054](../decisions/0054-a-pdf-is-read-by-one-reader-of-its-own-which-refuses-what-it-cannot-bound.md)); report-mcp pins it as a devDependency, or at another release than the corpus's, whose `pageLines` its reader is held to ([0089](../decisions/0089-the-mcps-render-check-reads-the-pdf-back-with-pdfjs-at-the-corpuss-pin-the-first-published-package-that-carries-it.md)) |
| `documents-declarations.test.mjs` | report-documents' built declarations, which a host compiles against, name a module -- imports, exports from, or references one -- so that a type of pdf-lib's or pako's would reach a host; or it is missing, the build not run, which in CI runs before this suite (0054) |
| `samples.test.mjs` | A file of [`samples/`](../../samples/README.md), or the README's table of the starters, is not what the packages as built write of every starter: a Word file, an XML, the index or the table by a byte, each row's pages counted by PDF.js and what it holds read from the document, a PDF by its objects with every stream inflated, since its bytes are the zlib's that deflated them; a file is missing or no starter writes it; a render at the samples' one instant is not the same bytes twice; the Factur-X's PDF and an e-invoice's XML are not the files the e-invoice gate recorded and judged; or the README links a sample the folder does not hold, or leaves one unlinked ([0079](../decisions/0079-every-starters-pdf-and-word-file-are-committed-as-samples-held-to-the-build-and-the-readme-draws-every-package-in-a-sketch.md)) |
| `manifests.test.mjs` | A published manifest names no keywords of its own, a keyword not lower case words joined by hyphens, one twice, one that calls it open source, or not "formancy" and "source-available"; or the published packages name more than one homepage, or one not over https; with `finalize-angular-dist.test.mjs`, the Angular builder's built manifest names other keywords or another homepage than its source (0081) |
| `source-size.test.mjs` | A source file passes 600 lines |
| `architecture.test.mjs` | A section of these documents is missing; a workspace package or app has no row in [the building blocks](05-building-blocks.md), or its row names other dependencies than its manifest; a decision record is cited by no section; a relative link here does not reach a file or a heading GitHub would give it; or a path written here as code names nothing the checkout holds ([0026](../decisions/0026-the-architecture-is-documented-in-arc42s-sections-held-to-the-repository-by-a-guard.md)); the sketch of [the building blocks](05-building-blocks.md) and the README leaves out a workspace package or app, draws one hidden, faded, moved, off its canvas or by reference, dashes a box otherwise than its manifest is private, draws a package beside or below one it depends on, paints a colour that is not the installed room's of its name in any rule or attribute, names a box in no colour of text, or opens on no ground of its own, or the README or the building blocks stop showing it ([0079](../decisions/0079-every-starters-pdf-and-word-file-are-committed-as-samples-held-to-the-build-and-the-readme-draws-every-package-in-a-sketch.md)) |
| `heading-anchors.test.mjs` | The one reading of GitHub's heading anchors, which this guard, the guide's and the product pages' link check share, gives one of its fixture headings another anchor than the one written beside it |

What Dependabot is asked to open pull requests for, and that one of them can
be green here, is held by `scripts/dependabot.test.mjs`
([0105](../decisions/0105-dependabot-opens-the-pull-request-for-a-dependencys-advisory-and-merges-nothing.md)): the bot exempt from the CLA by its own address
alone, no security fix ignored, nothing a published package pins exactly
in with the weekly updates, and at most three open at a time for each
ecosystem ([0111](../decisions/0111-dependabot-is-asked-for-at-most-three-open-pull-requests-an-ecosystem.md)).

## 10.4 The release gates

[`gates.json`](../release/gates.json) names each of the delivery plan's
release gates by id, with the evidence a run must pass or the reason it is
open, and the release report states each. G1, G2 and G3 rest on evidence
every run must pass: the install gate, the dependency guards, and the
form bridge's reading of every formancy spec version; the
corpus, the starters and the checks; the builders' scenarios, the switch
across frameworks and the two accessible trees compared. G4 to G7 belong to
later releases and say why, and the legal gate waits for a lawyer
([`../release/README.md`](../release/README.md)).

## 10.5 The honest limits

- **One browser.** The browser gates and the pictures run in Chromium alone
  (`scripts/browsers.mjs`), where Formancy Data's run Firefox and WebKit too.
  report-render-pdf's suite runs all three, for one thing: how wide a text is
  on a canvas ([0121](../decisions/0121-the-lines-a-paragraph-prints-in-are-said-without-rendering-by-the-renderers-rule-and-measured-in-a-browser-as-the-pdf-is.md)).
  No Mac is among them, whose Safari sets text by another engine.
- **The product's pages are opened, not looked at.** Their checks read the
  HTML and stylesheets the build writes, and their own browser gate,
  `apps/pages/scripts/browser-test.mjs`, measures every page of the
  sitemap as numbers and computed results: nothing says what a page looks
  like, and a link to the Studio, which is not served beside them, is not
  followed ([0053](../decisions/0053-the-product-pages-are-measured-in-chromium-by-a-browser-gate-of-their-own.md)). Before it, their reflow and
  contrast were measured by hand in Chromium when each page arrived
  ([0021](../decisions/0021-the-product-pages-are-static-html-in-four-languages-beside-the-studio.md),
  [0024](../decisions/0024-the-invoice-comes-in-four-languages-as-samples-and-a-qr-bill-page-shows-them.md),
  [0028](../decisions/0028-the-euro-invoice-comes-as-samples-from-six-euro-countries-and-an-epc-qr-code-page-shows-them.md)).
- **No real Formancy Data server.** The provider's tests and the install gate
  run against a stand-in that answers 0.10.0's routes in Data's shapes, with
  no database and no policy ([0016](../decisions/0016-the-data-provider-reads-formancy-data-0-1-0-best-effort.md)).
  `apps/demo` does read one, Data's live demo, and is tested over a firm in
  memory and a fetch that answers as that demo does; it was opened over the
  demo's image by hand on 2026-12-25 ([0127](../decisions/0127-one-page-beside-the-studio-prints-from-formancy-datas-live-demo-and-may-ask-it-alone.md)).
- **No identity provider, and one container on one machine.** The server's
  tokens are signed by its tests and its gates with keys of their own;
  nothing here verified a token Entra ID, Auth0 or Keycloak issued. The
  container gate had run the image by hand, on Docker Desktop on one
  Windows workstation, on 22 October 2026, and not yet on a CI runner; and
  no gate puts a proxy or TLS in front of it
  ([0046](../decisions/0046-report-has-a-server-of-its-own-over-the-hosts-verified-identity.md)).
  Its three draft checks had run on no Docker at all when they were
  written, since Docker did not answer, on 28 October 2026, on the machine
  they were written on: their requests were driven against the built
  server under Node, across a restart on one store directory, and CI's
  container job is their first run in a container (0049).
- **No Word, and no schema.** A Word file is read back by the corpus's
  own reader and held to its document and to its PDF; nothing in CI
  opens one in Word or judges one by ECMA-376's schemas, and no other
  reader of the format -- LibreOffice, a previewer, a converter -- was
  tried. The files were validated against the schema once, by hand, and
  the starters' and the fixtures' files opened in Word once, by hand,
  those with a code once too, on 20 November 2026, the euro invoice from
  Austria after its frame was written as the variant approved in Word
  (0074), and those with a chart (0076), those with a QR-bill's slip
  (0075) and those with a copy's label (0077) on the same day.
  The demo is `main`'s, so the files reach the public at a merge
  ([0068](../decisions/0068-a-report-is-written-as-a-word-file-by-a-writer-of-its-own-and-what-belongs-to-its-pdf-is-refused.md)).
- **No phone, no bank, no paper.** ZXing decodes every code a test prints,
  from a PDF's page and from a Word file's picture (0074);
  nothing here scanned one with a phone, paid a bill, initiated a transfer
  from an EPC QR code in a banking app, or printed a slip or a code
  ([0020](../decisions/0020-a-qr-code-is-drawn-from-its-own-matrix-and-refused-where-it-may-not-scan.md),
  [0022](../decisions/0022-a-report-carries-one-swiss-qr-bill-at-the-foot-of-its-last-page.md),
  [0025](../decisions/0025-a-report-prints-an-epc-qr-code-held-to-the-epc-rules-beside-the-qr-bill.md)).
- **No e-invoice received.** The samples' XML is judged by two validators
  and their PDF/A-3b by two more, and both are read back by parsers that
  did not write them; nothing here has handed the file to a receiver, an
  ERP or a platform, nothing reads the XMP's fx namespace against the
  specification's own, which sits behind a registration nobody here has
  made, and a customer's template goes through none of the tools, only
  through the rules and the check that each total is printed
  ([0027](../decisions/0027-a-report-carries-one-en-16931-invoice-written-from-the-values-its-page-prints.md),
  [0031](../decisions/0031-an-e-invoice-is-drawn-as-a-pdf-a-3b-that-embeds-its-xml.md)).
- **An SVG's numbers bounded, not read back, at print.** In an e-invoice
  the renderer refuses an SVG by a bound on the numbers the converter will
  write, never by reading the PDF it wrote. The bound is held on the
  drawings `svg-pdfa.test.ts` reads back, and veraPDF reads none of a
  soft mask's group's numbers, a clip's, which only `readPdfNumbers` in
  the tests does; matrices built to cancel one another term by term could take the
  converter's own arithmetic past the bound's margin, and nothing here
  holds that
  ([0030](../decisions/0030-an-image-asset-may-be-an-svg-of-drawing-elements-alone-cleaned-once-and-refused-at-print-in-any-other-form.md)).
- **No browser's SVG, and no real exporter's.** That the PDF shows what a
  browser draws of the same cleaned drawing is held by report-spec's tables
  and by review; and the samples of what drawing programs write are
  invented, never compared with a real export. The worst drawing's time to
  draw was measured on one machine, in a headless Chromium drawing in
  software
  ([0030](../decisions/0030-an-image-asset-may-be-an-svg-of-drawing-elements-alone-cleaned-once-and-refused-at-print-in-any-other-form.md)).
- **One element found by the DOM, and Space in a browser alone.** The
  builders' scenarios find the hidden file input Add image… opens beside
  the button in the DOM, since it has no role; and Space on Add image… is
  pressed in the Angular builder only by the browser gate, whose
  Playwright chooser fires a change for any file, the same one included,
  so the gate reads the input to see it was cleared ([0033](../decisions/0033-a-person-adds-an-image-in-either-builder-and-the-host-keeps-its-bytes.md)).
- **Copied by hand.** The builder's geometry, `builder.css`, and the
  colours admin.css's rules type that the room does not carry, which the
  Studio's rules type as they do, are copied from formancy.ai's admin.css,
  and nothing fails when upstream moves them
  ([0013](../decisions/0013-the-studio-is-the-same-room-and-its-pictures-are-taken-by-a-script.md));
  the palette, and every tint of it, is imported, released, since
  [0034](../decisions/0034-the-studio-and-the-pages-wear-formancys-room-by-importing-the-released-one.md).
- **The demo is not checked.** Nothing here reads what formancy.ai/report/
  serves, or whether a deploy happened
  ([0018](../decisions/0018-the-studio-demo-is-served-at-formancy-ai-report.md)).
- **A PDF's bounds, on one laptop.** What each of report-documents'
  bounds costs was measured on one Apple M2 on battery, under Node and one
  Chromium, from 6 to 8 November 2026. Every run's times were read for a
  sleep found in its power log: runs a sleep reached were dropped and one
  series discarded whole, one series at 16 ran across sleeps and was kept,
  and whether the 24 series' Chromium half did is unknown, its log gone.
  No runner times a read, and the criterion of a second and 256 MiB gates
  nothing. The files it was measured on are its
  own hostile files and a sample of 1,484 PDFs from one Mac and Report's
  renderer, none of them a customer's, none holding an inline image, the
  largest 1.27 MB ([0054](../decisions/0054-a-pdf-is-read-by-one-reader-of-its-own-which-refuses-what-it-cannot-bound.md)).
- **Automated accessibility is a floor.** axe finds what a machine can, and
  no manual audit is recorded.
- **A page's claims, by their tests' names.** Every card on the product
  pages names files the checkout holds, tests or gates a passing run ran;
  that each still tests what its card says, that a card names every
  test its claim needs, and every sentence outside a card are held by
  review, as is the rule that no page compares Report with another product
  ([0056](../decisions/0056-the-start-page-leads-with-a-card-for-each-topic-report-is-built-around-every-card-on-the-site-names-the-tests-it-rests-on-and-no-page-compares-report-with-another-product.md)).
- **The middle layout, in part.** The README's pictures are taken past
  2052 pixels and at 390, so none shows the Preview in the builder's middle
  at a laptop's width; the camera takes no width between the Studio's
  breakpoints. The gate's 1366 by 657 is a screen less an assumed 111
  pixels of browser, measured on no browser
  ([0029](../decisions/0029-the-preview-stands-in-the-design-views-place-where-it-does-not-fit-beside-the-builder.md)).
- **These documents.** `architecture.test.mjs` holds their shape, their
  links, the paths they name and the building blocks' dependencies; whether
  a sentence here is still true of its record, which layer a package stands
  in, and which package a bare file name is in are held by review, as the
  register's wording is.
