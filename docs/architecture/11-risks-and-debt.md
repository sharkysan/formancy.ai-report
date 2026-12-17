# 11. Risks and technical debt

Written so that a reader can tell what is known and accepted from what is
merely not done yet.

## 11.1 The register comes first

Every decision record's costs that a user, an integrator or an operator of a
release will meet are in [`limitations.json`](../release/limitations.json),
one sentence each in the record's own terms, or the reason a record has
none. Each entry carries the hash of its record as it was read, so a record
edited since fails `pnpm test:repo` until somebody reads it again; an entry
whose truth a test shows names that test, and the release report fails a
run in which it did not pass. Every run's report prints the register
([`../release/README.md`](../release/README.md)).

This chapter does not restate it. It names the larger risks the records
accept, and the debt that is no single record's.

## 11.2 The larger accepted risks

### The licence has not been read by a lawyer

It is in force and says so at the top. Until a lawyer reviews it, it is a
statement of intent made carefully, and a customer's production agreement
is the document that governs; the legal release gate is open
([0001](../decisions/0001-a-paid-module-in-its-own-repository.md),
[`gates.json`](../release/gates.json)). The CLA has not been reviewed
either.

### The format is a draft

`reportSpecVersion` is `'0'`, and nothing written under it is promised to a
later release: a report written now may need re-authoring or migrating when
the format freezes. 0.2.0's additions — the QR code, the payment
part, the EPC QR code, the e-invoice and the SVG asset — went into the same
draft version, and 0.1.0 refuses a report that uses any of them, whole;
0.3.0's binding of a dataset to a formancy form went in too, and so did
a second table over the detail rows, a table's condition and its own
totals, and a report's translations, and 0.2.0 refuses a report that
carries any of them
([0004](../decisions/0004-three-version-lines-each-refused-when-unknown.md),
[0007](../decisions/0007-a-report-definition-is-its-own-versioned-document.md),
[0025](../decisions/0025-a-report-prints-an-epc-qr-code-held-to-the-epc-rules-beside-the-qr-bill.md),
[0027](../decisions/0027-a-report-carries-one-en-16931-invoice-written-from-the-values-its-page-prints.md),
[0030](../decisions/0030-an-image-asset-may-be-an-svg-of-drawing-elements-alone-cleaned-once-and-refused-at-print-in-any-other-form.md),
[0042](../decisions/0042-a-report-reads-a-formancy-forms-submissions-against-the-exact-version-that-collected-them-as-the-host-hands-them-over.md),
[0062](../decisions/0062-a-report-holds-several-tables-over-its-detail-rows-each-printing-and-totalling-the-rows-its-condition-selects.md),
0063).

### The renderer leans on pdfmake's defaults and internals

Most of the adapter exists to stop pdfmake doing what it does by default,
and some of it reads what is not pdfmake's API: the widest word it writes
on each text node, the positions it records on a node, and, in a
paragraph that sets a run below or above the line, its words -- the
`_inlines` it chains with `noNewLine`, each with its `sup`, `sub`,
`width`, `leadingCut` and `trailingCut` (0061). A pdfmake
upgrade can move any of it. Each behaviour is pinned by
`report-render-pdf/src/pdfmake.test.ts` and the corpus, at an exact
version, so an upgrade is a diff somebody runs those tests on
([0005](../decisions/0005-pdfmake-renders-reports-behind-one-adapter.md),
[0011](../decisions/0011-report-render-pdf-draws-the-document-and-refuses-what-it-cannot.md)).
A pass cannot be interrupted, and no worker that could be killed is built.

PDFKit's images are leaned on too. report-render-pdf pins PDFKit at
0.19.1, which npm places where pdfmake finds it, and the install gate
holds that pdfmake loads it; a host on pnpm or Yarn, or with a PDFKit of
its own, was not measured and may resolve pdfmake's `^0.19.1` otherwise
([0036](../decisions/0036-the-renderer-pins-pdfkit-at-the-release-0035-was-read-against-until-pdfkit-writes-images-in-the-order-it-embeds-them.md)). PDFKit numbers
a PNG's soft mask, and writes the image, when its decode calls back, so the
renderer wraps each such image's `finalize` in the registry pdfmake keeps
them in, to have them written in the order pdfmake opened them. A 0.19.x
that moved the registry, a PNG's `image` or `finalize` would leave the
images in the order their decodes finish -- bytes that vary, pages that
do not; one that kept `finalize` but called it past `this` on one of its
three decodes would leave every image opened after that one waiting, and
the render would never end, neither printing nor refusing. The renderer's
suite, which runs on the lockfile's 0.19.1, would see neither; the
install gate, which installs what a host would and draws each decode
ahead of another image, fails on both. The fix belongs in PDFKit,
decoding at once or numbering and writing in the order it embeds, and
has not been asked of it; the pins in
`pdfmake.test.ts` and `browser.test.ts` fail when it arrives
([0035](../decisions/0035-the-renderer-writes-the-images-pdfkit-decodes-in-the-order-pdfmake-opened-them.md)).

A table without a header row leans on it too: pdfmake keeps a table's
first rows on a page with its header row alone, so such a table is handed
over under a header row of no height, empty stacks with no padding and no
rule under it. A pdfmake that gave that row room would print the band of
nothing again; `pdfmake.test.ts` pins that it takes none, and the corpus's
`headerless` check reads the band on the PDF
([0078](../decisions/0078-a-table-whose-every-column-title-prints-nothing-has-no-header-row.md)).

A frame leans on pdfmake's page change, and is let down by it. pdfmake
adds every header it repeats at the top of a page's body before it tells
the tables around it, a frame among them, that the page changed, and
each of them starts its part of the page below those headers. So on a
page a framed table continues on, the header and the rule over it print
above the frame's top rule, beside neither of its sides and off its
fill, and a framed section in another starts each page after its first
on the outer frame's top rule. Nothing the renderer hands pdfmake
reaches above what pdfmake puts there first, short of drawing a frame
twice. The fix belongs in pdfmake, adding each repeated header once the
tables around it have moved down, and has not been asked of it;
`blocks.test.ts` holds both as they stand, and fails when it arrives
([0011](../decisions/0011-report-render-pdf-draws-the-document-and-refuses-what-it-cannot.md)).

The SVG converter pdfmake vendors, svg-to-pdfkit, is leaned on most of
all. What it would do with an SVG as it came — open an `<image>`'s file
past pdfmake's access policy, write a link to any address with no callback
to stop it, draw text in a face pdfmake chooses, recurse until the stack
overflows, expand `use` until the process dies — is kept from it by
report-spec's cleaner and the renderer's check, with its own list of
elements and the converter's callbacks behind them; and what it does with
an approved drawing — xmldoc's copy, its clip, a group the size of the page
for every clip and translucent gradient, drawn again for every reference —
is pinned by `pdfmake.test.ts`, so an upgrade that changes one shows. A
group of the element's own size, and a callback for links, would be
svg-to-pdfkit's to add; neither has been asked of it
([0030](../decisions/0030-an-image-asset-may-be-an-svg-of-drawing-elements-alone-cleaned-once-and-refused-at-print-in-any-other-form.md)).

### The renderer leans on ECharts' and zrender's internals, and on pdfmake's detached nodes

A chart is laid out by Apache ECharts 6.1.0, which draws through zrender
6.1.0, and the renderer reads more of both than their API offers
[0058](../decisions/0058-the-renderer-lays-a-chart-out-with-apache-echarts-and-prints-its-marks-and-its-words-where-echarts-placed-them.md). It replaces zrender's process-wide `platformApi` around each layout
to measure in pdfmake's widths, and answers its `国` probe with the face's
line; it leans on zrender's width cache, keyed by the whole font string,
to keep one face's widths apart from another's; a pie's label layout is
null, which ECharts reads and its types do not admit; a slice of no share
rests on ECharts' filter of a pie's negative values, and its legend entry
on the legend reading the data before that filter; two words of one text
are told apart by the order ECharts writes a chart's words in; the SVG it
writes is held, element by element, to what 6.1.0 was seen to write, and
a line's clip, which 6.1.0 writes whatever the series' `clip` says, is
taken out, cutting nothing by the line's bevelled joins and butt ends,
which the reader holds of every stroke inside a clip;
and the plot is snapped where zrender moves a thin line. `echarts.test.ts`,
`chart-svg.test.ts` and `chart-draw.test.ts` pin each, and
`scripts/dependency-licences.mjs` admits both at one exact version, so an
upgrade is a diff somebody reads, a second vendor's release notes with
it, before those tests run on it; what a new release lays out
differently, if nothing pinned sees it, prints. The renderer refuses a
chart rather than measure it through another copy of zrender than its
own, which a host's bundle may give ECharts.

ECharts' registries are the process's, and a host's. A preprocessor, a
processor, a visual, a layout or an update a host registers on the
`echarts` it shares with the renderer -- the one module a Node install or
a bundler dedupes every importer of ECharts 6.1.0 to -- runs on the
renderer's charts too: a review's preprocessor that halved a bar series'
data halved every bar printed, beside the runtime's words, and nothing
was refused, so that a Preview can differ from the server's PDF and a
chart's marks from its words. The host's code is trusted, and this is a
stated limit, which `chart-registry.test.ts` pins as it stands. Holding
each bar's ends and each marker's centre to its place in the drawing's
reader would turn it into a refusal, and an ECharts release that moved a
mark with it; it is not built.

What a render's charts may cost together is bounded by
`MAX_CHART_DRAWING`, and the bound is a measurement on one machine: its
weights are the medians of seven rounds, at a load of 12 to 20, that
spread widely, and a line's measured again at 3.0 to 3.2, a run that put
a title and a tick above the first's, their weights now the larger; its value the slowest of seven
runs of one page, a spike, at a quiet load of 3.3 to 5.6, confirmed
again at 3.0 to 3.9 once a line weighed 60; and the 2 s it keeps holds at
such a load, where at a load of 10 to 18.6 the documents it admitted took
up to 9.45 s. A heading kept with a chart makes pdfmake lay the whole
document out again for each page it moves, which the bound does not
count.

pdfmake is leant on further for it. A chart's words are detached nodes
inside one unbreakable stack, and pdfmake 0.3.11 lays a detached node out
where the flow stands, taking none of its room, and fits nothing inside
an unbreakable block, whose room it reads as `NaN`; `pdfmake.test.ts`
pins both, and a pdfmake that fitted them would fit each word against the
room at the stack's top. The heading kept with a chart is kept with its
first word, whose page pdfmake corrects when it moves the block, and with
its drawing where it prints no word, whose page pdfmake does not: that
heading is left behind, which `flow.test.ts` holds as it stands.

zrender keeps what it measured. Its width cache outlives the render, up
to 500 words for each of 100 font strings, in the Node process or the
page, and nothing zrender exports clears it: a chart's categories, legend
entries and title, a customer's words, stay there, beside the digest of
the face they were measured in.

### Page 1's own header rests on pdfmake's page background

A report's first page header is drawn in page 1's background, which
pdfmake lays out first, under the body, through the hook the renderer
already reads the page limit in, and page 1's body is moved below it by an
empty node's top margin, which pdfmake does not clamp
([0060](../decisions/0060-a-reports-first-page-may-print-a-header-of-its-own-or-none-in-place-of-the-page-header.md)).
`report-render-pdf/src/pdfmake.test.ts` holds both on the release the
renderer pins, and that a page whose header function returns null, as the
renderer's does, is drawn without a header. Two more behaviours nothing of the renderer's asks
for are held as far as one case each: pdfmake hands the background's
nodes to `pageBreakBefore` with the body's, and no node of a page region
is marked for a rule; and it inserts a table's fill at the count of the
background's positions rather than of its items, held for a filled table
first on page 1 beneath a background of text, a rule and an image. A
background drawn under page 1, which the roadmap plans apart, will have to
share the hook. What it costs a report is page 1's: no page number or
count in page 1's own header; a block page 1's taller header leaves no
room for starts page 2, page 1 printing its header alone; an image page
1's shorter body cannot hold refused, though a later page could hold it;
where page 1's own header is shorter, or none, a kept block, a table's
line under its repeated header or an image only page 1's taller body could
hold refused, even in a report that would end on page 1;
and a tall own header held above a QR-bill's slip, though the report may
end under the page header. No e-invoice variant draws one, so veraPDF and
Mustang have not judged a PDF/A-3b whose page 1 prints its own header; and
a 0.2.0 renderer handed a later runtime's document prints the page header
on page 1 without a word, which only two releases in one install could do,
since the packages pin each other exactly.

### Where a signing place landed rests on a property pdfmake marks "TODO: Why?"

The renderer reads where each signing place landed from the pages pdfmake
hands PDFKit's document, `_pdfMakePages`, a property pdfmake's own source
marks "TODO: Why?", and finds each place by a property of its own on its
rule's vector, which pdfmake copies into the page without reading it
([0071](../decisions/0071-a-report-marks-where-each-signer-signs-and-dates-and-the-renderer-says-where-each-place-landed-on-the-pdf-it-drew.md)).
`report-render-pdf/src/pdfmake.test.ts` holds both on the release the
renderer pins. A pdfmake that drops the property, or stops copying a
vector's own properties, refuses every render through
`renderPdfWithPlaces` of a report with a place as `unsupported`; it never
reports a place at a guess. `renderPdf` reads no place, and draws such a
report all the same.
The place is known on the PDF by its rule's length and its caption, as a
drawing is by its size, so a line of that length with the same words
under it could stand in for one there. The builders do not offer a place
yet, and the Word writer refuses one; nothing measures the room a signing
service's tab needs, so `MIN_SIGNING_PLACE` and the builders' default box
are chosen; and no e-invoice variant draws one, since a place beside an
e-invoice is refused.

### An envelope nothing here has sent

`@formancy/report-signing` writes the body a signing service takes, as
its public documentation and one commit of its OpenAPI file say, and no
test sends it: no account is opened and the service is never contacted
([0072](../decisions/0072-a-final-render-and-the-places-it-reports-are-written-as-an-envelope-definition-for-a-signing-service-which-the-host-sends-with-its-own-account.md)).
Whether the service accepts it, where it draws each tab within its place,
and what it does to the PDF are unknown until the owner's check by hand
in the service's developer environment, which 0072 places before the
release that ships the writer. The excerpt the writer's shapes are held
to keeps no description, and carries beside it the MIT notice of the
repository it was cut from, held by its digest. A change to the API
is noticed only when a person reads it again and moves the excerpt.
Character counts are the writer's, in UTF-16 code units, the email rule
and the routing order's bound are its own, the 64 KiB kept for a
request's headers is chosen and not measured, and the whole PDF, every
name it prints, goes to the service to be kept where the host's account
is. The render's digest shows that its PDF is the one it named, not that
the places were read from it: a host that changes the PDF and computes
its digest again is not seen, nor is a place on a page the PDF does not
have, so that rests on the host handing the render over as it was
returned.

### A self-hosted service's payload nothing here has sent

The payload of a self-hosted signing service's envelope is held to facts
read of the service's OpenAPI file and documentation on 11 and 12
December 2026, typed by hand in a test, since the service is under a
licence whose text this repository copies none of; a change to its API
is noticed only when a person reads it again, before each release that
ships the writer, or when the owner's check by hand sends one. Whether
the service accepts the payload and where it draws each field are
unknown until then. The writer reads every text of the resolved document
it is handed for a placeholder the service would read, and nothing binds
that document to the render: a host that hands over another has the
wrong text read. It refuses texts the PDF prints only as a code, or not
at all, and cannot see an image's pixels, whether the service joins
two braces across a space on one line, or where the renderer wraps a
line. No size is bounded, since the
service states none
([0091](../decisions/0091-a-final-render-and-the-places-it-reports-are-also-written-as-the-payload-of-a-self-hosted-signing-services-envelope-which-the-host-uploads-with-the-pdf.md)).

### A raised run makes no room of its own, and a lowered one spaces its line

pdfmake lays a line out as though such a run stood on it, and moves the
run only when it draws it, so a raised run reaches above its line's text
and a lowered one below. The renderer makes room below a line that holds
a lowered run, `LOWERED_LINE` of the size to the next line's baseline,
which `report-render-pdf/src/shifted.test.ts` holds on the PDF, so a
wrapped paragraph's lines stand apart unevenly, 0.046 of the size in
Roboto and 0.111 in Liberation Serif. Room above a raised run cannot be
asked of pdfmake. By the corpus's box, one size tall and a fifth below the
baseline, a raised run's reaches 0.899 of its paragraph's size above the
baseline, against the line's own 0.8, clear of the line above in Roboto,
whose line is 1.172 ems, and in Liberation Serif, 1.107, by 0.008 of the
size. By the glyphs, read with fontkit 2.0.4 on 16 November 2026, a
lowered g still reaches a raised Ä under it, and a raised Ä a g on the
line above, which the corpus's boxes do not see, as they see no touching
accent. A host face whose line is shorter than 1.099 ems is not proved.
Room above would have to be pdfmake's to make, or the line drawn outside
pdfmake's text ([0061](../decisions/0061-a-paragraphs-run-may-be-set-below-or-above-the-line-in-any-character-its-face-draws-and-prints-only-beside-a-run-on-the-line.md)).

### A Word file no test opens in Word

The Word writer writes WordprocessingML itself, and what it writes is
read back by a reader that is not Word: the corpus's, which holds a file
to its document, to ECMA-376's order as the corpus transcribed it, and to
the PDF for its sizes, weights and slant. That Word opens the file,
repeats the header row, keeps the rows marked as kept, draws an SVG from
its `svgBlip`, draws two equal rules as two lines, puts page 1's own
header and both footers where the file says and works the page's number
and count out, rests on the standard's text and on two looks: the files
of the starters and the corpus's fixtures were opened in Word by hand on
18 November 2026, before the change merged, and found fine, and the
starters' files again for 0.3.0 on 22 November 2026, against a
checklist, reported in one answer for all of them; nothing more of what
Word did was written down. The files of the
starters were validated against ISO/IEC 29500-4:2016's transitional
schema once, by hand, with a schema that is not in the repository; no
gate repeats either. The Studio's demo is served from `main`
([0018](../decisions/0018-the-studio-demo-is-served-at-formancy-ai-report.md)),
so what the writer writes reaches the public at a merge and not at a
release, and `RELEASING.md` asks that a person open the files in Word
at a release and at nothing between. A change between releases reaches
the demo with nobody opening its files, and a reader may meet a file Word
repairs, lays out otherwise than the marks ask, or does not open.

What is refused is refused for the same reason and costs a host its
export: an invoice in law has no Word file at all, and a
turned or CMYK
JPEG, an SVG that covers a box of other proportions and a table or a
page break in a framed section are refused until somebody has seen what
Word does with each. And the writer measures nothing, so it writes what
the PDF renderer refuses for what it measured: a host that calls it
alone, and not beside a PDF that was drawn, hands that on
([0068](../decisions/0068-a-report-is-written-as-a-word-file-by-a-writer-of-its-own-and-what-belongs-to-its-pdf-is-refused.md)).

A code in a Word file is a picture, where the PDF draws vectors: 600
pixels to the inch at its size, and fewer where it is wider than some
four inches, which Word scales to the paper and may
resample when a person saves the file -- Microsoft gives 220 pixels to
the inch as its default picture resolution -- and which a person can
stretch with a pointer, to modules finer than the rule held them to.
Austria's frame is a table, whose corners are square and whose right
line is whole, the caption beside it, outside the frame, where the PSA's
figure rounds the corners and the PDF breaks the line around the
caption; its row is at least the frame's height, so that Word grows it
to what its cells hold; and the caption is in whatever face the
reader's machine gives Arial. These files were opened in Word by hand
on 20 November 2026, the euro invoice from Austria after its frame,
which Word cut, was written as the variant approved there, and the euro
invoice's again on 22 November 2026, its code's picture at its PDF's
size and read by a phone; what was looked at beyond the list each came
with was not written down, and no test opens one
([0074](../decisions/0074-a-qr-code-and-an-epc-qr-code-are-written-into-a-word-file-and-what-refuses-a-code-stands-below-both-engines.md)).

A chart in a Word file is Word's own chart, and everything Word decides
of one is held by nothing here, and was looked at by hand on 20
November 2026, and the sales report's charts again on 22 November 2026:
where each word stands and whether two meet, whether a
category's label that does not fit is wrapped or cut, what the value
axis says -- Word writes its labels from the numbers, grouped as the
PDF's are, in the reader's own separators, without the currency the
PDF's carry -- and how it draws a number of more digits than a double
holds. The PDF refuses a
chart whose words would meet in ECharts' layout; the Word file of the
same chart is written. The part holds its data as literals and has no
workbook, which Word was seen to draw in those files: should a Word not
draw such a chart, the change is to cached references, which the record
names. And a person cannot edit the chart's data in Word. What no engine
prints of a chart's block is stated twice, in the renderer and in the
writer, and held together by a list of malformed charts, by code and
subject, never by sentence
([0076](../decisions/0076-a-chart-is-written-into-a-word-file-as-words-own-chart-from-the-runtimes-block-and-no-workbook.md)).

A QR-bill's slip in a Word file is laid out by the writer, to SIX's
millimetres, and everything Word does with that layout is held by
nothing here, and was looked at once, by hand, on 20 November 2026, the
slip found alone on the last page, at its foot, and its code readable:
that a page with no margin at its sides and foot prints at all and what
Word says of it, that a line of an exact height and a row of a least
height stand where the heights above them add up to, where a baseline
stands in its line -- on which it rests that a line exactly as tall as
its face's own shows all of its ink -- how tall a picture's line is,
and that the page after the slip stays unwritten. A
slip that Word prints a millimetre off is one a bank's reader may
refuse, and nothing here would say so before a person measured a print.
The slip is named in Arial, with Liberation Sans as its other name: a
reader with neither sets it in a face of other widths, where a line may
break, its row grow and the sections under it move, visibly and with
nothing cut. The widths the lines are shown to fit by are Liberation
Sans's, held to the renderer's font by a test; that Arial's are the
same was read once from one machine's Arial and is held by nothing. The
line down the slip bears no scissors, and the slip's page counts in the
report's page count
([0075](../decisions/0075-a-qr-bills-slip-is-written-into-a-word-file-on-a-page-of-its-own-and-every-line-of-it-is-shown-to-fit.md)).

### A Word copy of an e-invoice may be changed, and then disagrees with its XML

A report that carries an e-invoice is written as a Word file from its
copy, which says at the top of every page that it is a copy and not the
invoice. The label is a paragraph, and the totals are text: a person
deletes the one and types over the other, and nothing in the file is
tied to the XML a host sent. That is accepted, not fixed: a Word file is
one a person changes, the invoice is the PDF or the XML, and what the
writer can hold is that the file says what it is as it leaves it. The
label is written in six languages, four of which no native speaker has
read, and a report in any other has no Word file while it carries an
e-invoice. A preview's label and an XRechnung's PDF's are still English.
The file says what it is only of a document the runtime resolved as a
copy: a Factur-X's final render whose XML a host takes off carries no
label and is written as any report, and the copy's file is titled as
the invoice, which is what Word's File > Info names it. That Word
prints the label at the top of every page is held by nothing here, and
was looked at by hand on 20 November 2026, the red label found there
on every page, page 1 and a slip's page among them, and again on both
e-invoice starters' copies on 22 November 2026, with nothing said of
links or embedded content as Word opened them; what was looked at
beyond the list each file came with was not written down
([0077](../decisions/0077-a-report-that-carries-an-e-invoice-is-written-into-a-word-file-as-the-copy-the-runtime-labels-on-every-page.md)).

### An SVG logo costs every reader, and some files are refused

Every recipient's viewer, and the Studio's Preview on every edit, pays to
paint what a logo holds, and svg-to-pdfkit makes each clip and translucent
gradient a group the size of the page, so a small logo can cost what the
page's pixels cost. The worst drawing the bounds accept, a path every
segment of which crosses its box in a clipped group, added 190 ms to a page
at a device pixel ratio of 1 and 392 ms at 2 drawn 15 mm square, and 269
and 550 ms page-wide, against 63 to 89 ms for a starter page, measured on
18 October 2026 in a headless Chromium drawing in software on one machine;
on a slower reader, a GPU or another browser, nothing here measured it. A
logo in a page header is drawn again on every page, growing the PDF and the
render with the page count. And the price of failing closed is refusals:
live text, Illustrator's editing capabilities, Canva's lettering and a
Canva logo of many shapes, a filter, a mask, a colour with an alpha, and a
drawing past 10,000 weighted segments, which a detailed crest can be. The samples those refusals were counted on are invented, and how
many real logos are refused is not known
([0030](../decisions/0030-an-image-asset-may-be-an-svg-of-drawing-elements-alone-cleaned-once-and-refused-at-print-in-any-other-form.md)).

### An SVG in a PDF/A is held to it by a bound, not by reading the PDF

An e-invoice is drawn as a PDF/A-3b
([0031](../decisions/0031-an-e-invoice-is-drawn-as-a-pdf-a-3b-that-embeds-its-xml.md)),
and a report a host asks for as one as a PDF/A-2b
([0057](../decisions/0057-a-report-that-is-no-e-invoice-is-drawn-as-a-pdf-a-2b-where-the-host-asks-for-one.md)), each of which holds an integer to 2,147,483,647 and nests the
graphics state 28 deep at most. svg-to-pdfkit writes a page-sized group's box and a
gradient's matrix through the inverse of the drawing's transform and the
image's box, a gradient's and a clip's in the box it measures on the
outline, and an outline in points of its own, an arc's grown to reach its
ends and a reflected quadratic's walked away from the path, so an approved
logo could pass the range: one whose clip and transparency are shrunk a
millionfold, a point square, wrote a box of 78,520,000,000 into an
e-invoice that said it was a PDF/A-3b, which veraPDF 1.30.3 failed, and an
arc of radii a millionth and a million wrote control points of 5 ×
10^17 at any size. The renderer now refuses such an image in a PDF/A
before pdfmake runs, by an upper bound on every number the converter will
write for it, from the extent report-spec's cleaner measured -- over every
box inside a shape's, since the cleaner holds a curve by its control
points and the converter by its outline -- the image's box and the page,
less a margin of 5.7 % for rounding
(`report-render-pdf/src/svg-pdfa.ts`); a report drawn as no PDF/A
draws it as before, and a report that is no e-invoice finds it out only
at a render its host asks for as a PDF/A-2b. PDF/A-3 keeps none of PDF/A-1's 32,767 for a
real: veraPDF's PDF/A-3b profile holds a real to 3.403 × 10^38, past the
10^21 at which PDFKit throws; and the groups' `/DeviceRGB` is accepted
beside the sRGB output intent, in the gate's two SVG variants of each
PDF/A.

What is not held: the bound assumes the converter's arithmetic agrees with
the cleaner's to that margin, which matrices built to cancel one another
term by term could defeat; the bound is checked against the numbers read
back only in the tests and the e-invoice gate, never at print, and veraPDF
reads none in a soft mask's group, a clip's; and the converter's numbers are
pdfmake 0.3.11's, so an upgrade must be measured again
([0030](../decisions/0030-an-image-asset-may-be-an-svg-of-drawing-elements-alone-cleaned-once-and-refused-at-print-in-any-other-form.md)).

### An added image is checked to its header, and kept for good

A person's file is read on the page's main thread: its digest by
`@noble/hashes`, about six times Web Crypto's time in Chromium, 360 ms for
20 MiB on the machine it was measured on. A PNG whose image data does not
inflate to what its header promises, or a JPEG whose scan is corrupt, is
added, kept and declared, and refused as `invalid-asset` only when it
prints; so is a CMYK JPEG added before its report gained a Factur-X
invoice, at the final render. The id a host is handed is the one the add means to
declare, and another editor of the session may declare it meanwhile for
other bytes: a host that keyed its store by id alone could print another
image unseen, and only the documentation of `ImageStore` says to key it
by digest. A `keep` that never settles leaves Add image… unavailable for
the editor's life. The host's store only grows, because a redo needs the bytes; the
Studio holds everything a person adds, up to 64 images of 20 MiB in each
starter's report, in the tab's memory, and nothing measured where the tab
gives out. An added image's id is its file's name folded, and a file's name
can name a person, in a report that goes wherever reports go. And the
runtime still trusts a host's bytes to be what their digest says
(0010): report-spec can now take the digest, and nothing checks it at
print ([0033](../decisions/0033-a-person-adds-an-image-in-either-builder-and-the-host-keeps-its-bytes.md)).

### A third reader of fonts, and fontkit's layout unread

report-spec reads a font with a reader of its own, the third reader of a
binary format here beside the SVG cleaner and the image header's, and
fontkit, which PDFKit lays text out and subsets with, is the one that
matters at print. Their agreement is held on Roboto and Liberation Sans and
on corruptions of two of their faces, not on every font a customer brings;
a disagreement where they read a broken font apart prints a character as
nothing, or refuses one the face prints, and is found by nothing but a
customer. The reader does not read the layout tables fontkit runs on every
run, GSUB, GPOS, kern and morx: a crafted one can fail a render inside
pdfmake with an error rather than a refusal, or never let it end -- a morx
table of one state that never advances, in a font the reader accepts, kept
PDFKit laying out one letter until it was stopped after 20 seconds -- and a
pass cannot be interrupted. 0043 closes that for a host face by stripping
the records those tables sit in before it embeds the face, so fontkit runs
neither an advanced engine nor the kern processor; the ligatures, kerning
and contextual shaping they drive are lost, which the Latin, Greek and
Cyrillic a report prints does not need, and every other script, which
might, is refused by code point. The tables stripped were read from
fontkit 2.0.4, which a test pins, and the browser build's fontkit is
pdfmake's, fixed by its exact pin; a fontkit that reads another table
reopens it. The printed blocks are curated from Blocks.txt by hand, held
to fontkit's older Unicode data, so that their bounds are Blocks.txt
18.0.0's is review-held. A face that draws two characters with one glyph
writes the first one's text for both into the PDF's text layer, as Roboto
does for the Ohm sign and Omega. A font's fsType is its
vendor's word on embedding, and its licence may forbid generating documents
with it all the same, which nothing here reads. And of 447 font files on
one Windows machine, 35 were refused: collections, symbol fonts, variable
fonts, a colour font and one past the size bound
([0040](../decisions/0040-a-font-is-read-by-report-specs-own-reader-which-says-what-it-may-be-embedded-as-and-which-characters-it-draws.md),
[0043](../decisions/0043-a-report-maps-its-font-tokens-to-fonts-the-host-approved-pinned-by-digest-and-the-renderer-embeds-them.md)).
A CFF-flavoured OpenType font is refused until report-spec reads CFF
outlines and the e-invoice gate proves a CFF face in a PDF/A-3b, and the
corpus's text box assumes a descent of a
fifth of the size, so the host-fonts fixture is bound to Liberation Serif
and Mono, which fit; a host face with a deeper descender is not proved
against the overlap checks (0043).

### One strict reader of PDFs, measured on one laptop

report-documents refuses what it cannot bound and what a viewer could show
otherwise than a print would, and so refuses real PDFs. Of a sample of
1,484 that carry no person's data, from one Mac and Report's own renderer,
it refused 117 on 8 November 2026, 116 of them for optional content: a file
with layers is refused even where every layer would print. The sample is
narrower than a customer's files, its largest 1.27 MB, and holds no inline
image, so how many files the inline rules refuse -- binary data that
happens to hold `EI` and a white-space byte is one -- is unknown. A tagged
report as dense as the densest measured is refused past about 700 pages.
Its bounds were set against a second and 256 MiB of heap on one laptop on
battery, where the slowest shape at its bound read in 808 ms, and, with
each decoder charged what it costs, files at several bounds at once on
mains power, where the slowest read in 682 ms and the dearest held
185 MiB, nearly three quarters of the heap's 256 MiB. Three shapes were
read on battery too -- eight RunLength stages a stream, and the two
tagged reports -- and took 1.4 to 1.7 times as long, a factor that mixes
power with method, the later harness collecting before the timed read;
no file at several bounds at once was read on battery. By that factor,
as arithmetic, the slowest would take 0.95 to 1.16 s there -- about
218 ms of it a padding comment pdf-lib's grammar passes a byte at a time
-- and the decoders' 0.70 to 0.85 s, synchronously, on the thread that
asked; and nothing times a read in CI. What a read leaves in
its process is not measured on this reader: it feeds pdf-lib's pools
nothing of a file, which spies hold, and the pools' cost was measured on
the spike's loop alone, so the server that will read uploads is to read
each in a worker it discards, which that server's record measures. An old
file compressed with LZW is refused, as is any filter the reader does not
decode where it must. The parser and
pako come into every bundle that reads a PDF, 234 kB gzipped by the
spike's measurement. The reader now reads every token but the keywords,
both containers and a cross-reference stream's rows itself; what it takes
of pdf-lib is the grammar's dispatch, its byte cursor, and three decoders
ported from PDF.js and the classes they extend, under Apache-2.0, which
the licence guard reads as pdf-lib's MIT; UPNG,
0005's decoder that never returns, comes with pdf-lib and is never called,
which a test holds; and the internals it reaches into are pinned, so a
release of either moves with a reading or not at all. The corpus's `objects.ts` reads with the same
pdf-lib, so a page the reader read is proved with PDF.js and never with
`objects.ts`, which review alone holds ([0054](../decisions/0054-a-pdf-is-read-by-one-reader-of-its-own-which-refuses-what-it-cannot-bound.md)).

### Formancy Data is read best-effort, and only a stand-in has answered

The header, each page and each label are read at different moments, each
page after the last row of the one before, so a row whose place in the
order changes between two pages can be left out, and when it is the row a
page ended with, every row between its old place and its new can be. A
row read twice refuses the read, but for a row Data names by no token and
one whose key another application changed between the two pages, which
print twice; the row a page ended with deleted or no longer one the
person may read refuses it too; and a total can mix moments. The
provider has run against a fixture that answers Data 0.5.0's routes, never
against a Data server with a database and a policy behind it. Every Data
release is a new admission and a release of this package, and a host runs
a Data server of the release the provider was built against
([0016](../decisions/0016-the-data-provider-reads-formancy-data-0-1-0-best-effort.md)).

### A submission is read against the version the host hands over

The form bridge computes a version's hash and holds every answer to a data
path of it, so a submission paired with a version whose paths it does not
fit is refused. Two versions with the same paths and other labels are not
told apart: the labels of the one handed over print, and the manifest
names that one. An answer is held to what its field's kind stores and
never to the field's `pattern`, so one formancy's engine would have
refused for its pattern prints, and a version whose pattern backtracks,
which formancy published before 0.12.0, is read like any other
([formancy.ai 0226](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0226-a-pattern-is-analysed-as-it-runs.md)).
A time of day prints as stored, at the width its field's spec 6
`precision` gives, so a version that gives it one prints its seconds and
their digits beside an earlier version's minutes, `09:50:12.250` beside
`09:50`
([formancy.ai 0238](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0238-a-time-or-an-instant-declares-its-precision.md)).
A host that did not keep a version's document prints its
submissions against it only from a formancy server of 0.8.0 or later,
which serves each version's document by its number
([formancy.ai 0207](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0207-a-versions-document-can-be-read.md));
0.7.0's served its current version's alone. A number formancy computed,
or one of more digits than a double keeps, is refused rather than
printed, but one typed with more than 15 digits that a double stores as
a short one prints as that one, a typed 0.10000000000000001 as 0.1; and
a version that moved a field the report reads refuses its submissions until
a review's resolution is applied ([0042](../decisions/0042-a-report-reads-a-formancy-forms-submissions-against-the-exact-version-that-collected-them-as-the-host-hands-them-over.md)).
The review needs every version the report names, and refuses without
one; a followed rename keeps reading where it read only the versions it
was handed, so one the host kept back is refused until its own review;
it offers a rename only where the form's author declared it and it
alone lifts the refusal, so a field moved undeclared, or renamed and
retyped at once, is the author's to move by hand; a field removed from
the form blocks each later version, printing nothing naming one; a field
the payment part or the e-invoice reads is offered only a rename, and the
detail's repeater only its rename; a retype is judged by kind, so a text
retyped a number refuses an earlier version's words; a key a version
vacated unreviewed and a later one reused prints as the field, said only
against a version the report names; it finds a relabel by exact words,
so a label reworded or inside a sentence is not offered one; it says
nothing of a field a version made optional, which prints until a final
render meets a submission that left it out; and each change of a field's
type it offers is compiled over the expressions that change reaches, so
a review of a report at the format's bounds, every field never null,
took close to a minute ([0048](../decisions/0048-a-form-version-that-removes-moves-or-retypes-a-field-a-report-reads-blocks-that-reports-submissions-of-it-until-reviewed-anything-else-prints.md)).

### A form's photos are the host's bytes, and a signature is a picture of a mark

A photo prints from the bytes the host hands over, pinned by the digest of
what the bridge returned; the runtime still trusts the lookup it is given,
so a host that answers another picture for that asset and digest prints
it. Only a PNG or a JPEG of at most `MAX_ASSET_BYTES` and `MAX_ASSET_SIDE`
prints, so a phone's HEIC or a 48-megapixel photo is the host's to
convert or scale. A photo is written again without its metadata by a
writer in report-spec, which walks a JPEG's every segment and scan to its
first image's end but decodes no scan: damaged image data that still
reaches an end marker is written as it came. A JPEG's ICC profile goes
with the metadata, so colours are PDFKit's, as they were; a PNG keeps its
`iCCP`. A phone's photo held sideways keeps its turn, which the PDF
prints upright and 0068's Word writer refuses, so such a report is a PDF
alone until the host turns the pixels. The bridge copies each photo it
returns, up to 20 MiB each, and nothing bounds a read's total; reading,
rewriting and hashing one of 20 MiB took from 229 to 517 ms on one
workstation on 12 December 2026, synchronously. A drawn mark is drawn by
Report's rule, one black stroke of one width, from the points formancy
stored: it proves nobody signed, and where the version states no box it
fills its own. formancy's rule for unsigned is restated from a package
this repository does not depend on, held to formancy's cases, not to its
code. A mark is proved on the PDF stroke by stroke; a mark in a Word file
is not proved here. And report-spec says a portrait A4 page's printable
width is 481.9 pt, where the renderer works it out from the paper and the
margins as 481.8999…: an image an author makes exactly that wide passes
the validator and is refused when it prints, so the generator lays every
box out a hundredth inside the line, and the disagreement stands, said
here and in the register, until one of the two is made to read the
other ([0070](../decisions/0070-a-formancy-forms-signature-and-photos-print-as-image-fields-a-drawn-mark-as-the-drawing-of-its-strokes-and-each-photo-from-the-bytes-the-host-hands-over.md)).

### A server that trusts a token until it expires, and runs alone

The server knows who is asking only from the host's token, verified
offline, and keeps no session: a person the host removes keeps their
token's access until its `exp`, so the host keeps tokens short. Every token
must carry the tenant claim, and every permission is the actions table's,
whose rows name actions before a route takes them; a later record may
change one ([0046](../decisions/0046-report-has-a-server-of-its-own-over-the-hosts-verified-identity.md)). It is one instance: its rate limit
lives in its memory, and its template store is files on one volume, as
Formancy Data's is. Its verifier is Data's, at one version, so a
key rule Data changes reaches Report only through a release, and running
the server in production needs a Data licence too
([0047](../decisions/0047-report-server-verifies-the-hosts-token-with-formancy-datas-data-identity-0-3-0.md)). That verifier sets no longest lifetime, so a
token whose `exp` is years ahead is accepted until then; that is Data's
rule, taken whole, and nothing here keys on a token's text. A token has
one text since data-identity 0.5.0, its compact form, and one padded is
refused (formancy.ai-data 0101). The
image is built from the repository and not published; its base layer's
packages are read by no guard here.

### A model asked through the server: narrowed, not closed

An embedder who gives Report's server a model pays for what its authors
ask: the server writes the briefing by the kind, reads none a request
carries, and refuses a page of another release by its digest, but the user
part is the author's, and an author can ask the model anything under
Report's briefing and read the answer. The author's capacity, ten requests
a minute per author, the body's bound, `MODEL_TIMEOUT_MS` and the trail
bound and record that, and do not prevent it; there is no spending cap but
the provider's own. The count lives in the process, for the 5,000 authors
who asked last, as the rest of its limit does. The completer is the
embedder's own, over its provider's SDK, until formancy releases its
adapters, so what that SDK reads from the environment is the embedder's to
find, and the port's shapes are formancy's server-core's, held to them by
their types alone, through `@formancy/server-core` 0.14.0, a devDependency
of one suite, whose recheck's platform executables
`ignoredOptionalDependencies` keeps out of the install, by name, so a
recheck release that adds a build fails `scripts/ignored-optional.test.mjs`
until the list names it. The timeout is chosen, 300 s, not measured against any
provider; a completer that does not listen to its cancellation runs on
after the 504, paid for. What a request carries -- the template's words,
where they stand, the language's words so far -- leaves for that provider
under its terms
([0084](../decisions/0084-a-model-is-asked-through-the-host-and-reports-server-asks-the-completer-its-embedder-gives-under-the-briefing-it-writes.md),
[0085](../decisions/0085-a-model-is-asked-only-for-the-words-a-language-lacks-and-its-answer-is-one-batch-held-to-the-format-and-the-compiler-before-a-person-sees-it.md)).

### A draft kept on the server: every revision, and who saved it

The server keeps every revision of every draft and prunes none, so a
tenant's store grows by one file a save for good, unmeasured; nothing
deletes a draft, a template or an image. Each revision keeps the subject
of the token that saved it beside the tenant's documents, a claim's value
at rest in the store and in every backup of it, and the record's digest
covers the report and not that subject, so one edited by hand on the
volume is served. A tenant's directory is the unkeyed SHA-256 of its
claim, which whoever can list the volume reverses for a tenant they can
guess. The swap is a hard link: atomic on a local file system, untried
over NFS, never probed at start, and with the directory unflushed after
it, an acknowledged save can lose its name on power loss. A revision is
the number of the newest file, so a restore older than a template's
newest save, that file removed by hand, or its name lost on power loss,
has the next save issue the number again. That a page still holding the
old draft saved over the new one unseen is answered, before 0.3.0
releases `/v1`: the `ETag` carries the record's digest beside the
revision, and such a save is refused `draft-changed`, but for a draft
saved again with the same report to the byte, whose save goes through.
What stays is accepted: the digest is compared just before the store's
swap, which is by revision alone, so a draft's newest file removed by
hand while the server runs can let a racing save win over a draft its
author never saw, which the operator's procedure meets, restoring with
the server stopped and never removing a draft's newest file while it
runs; and a replace reads the newest record once more before the swap, at
a cost not measured. A draft that declares a font is refused until fonts
are kept, and a host that previews a draft from the server writes its own
image cache, since the runtime's resolver is synchronous
([0049](../decisions/0049-a-templates-draft-is-kept-by-the-report-server-one-per-tenant-saved-by-compare-and-swap.md)).
The server's cases that take a directory's permission away do it by a
mode, so they run on POSIX systems, CI's Linux among them, and are
skipped on Windows, where a mode takes none away: there nothing holds
that the store refuses a root the process cannot write, or that a
directory it may not read or write fails as the store's own error and is
never read as empty.

### An agent's MCP server carries the SDK's whole package

`@formancy/report-mcp` speaks stdio, and the SDK it depends on ships its
HTTP transports in the same package, so Express, Hono, CORS, a JSON
Schema validator and their closure are installed beside it: 92 packages
with the SDK on 27 November 2026, 84 of them reached by no other published
package, each at a range inside the SDK's manifest, so what an agent's
project installs moves with npm and the SBOM says so (0017). Every one is
judged by `scripts/dependency-licences.mjs` as any package is. The SDK's
declarations name the DOM's `HeadersInit`, which Node's types do not
declare, so a host that type-checks them strictly declares it. What the
tools tell a model is asserted for what it says, and nothing runs a model
against them; the bin has been launched by the SDK's client alone
([0088](../decisions/0088-an-agent-gets-reports-checks-over-the-model-context-protocol-from-a-server-of-reports-own.md)).

### An agent saves a draft as a person, with that person's token

Given Report's server and a reference to the person's token, the MCP's
four server tools ask as that person: whatever their roles allow, the
agent may do, a save over a colleague's draft from the version it read
among it, at the person's name, and the server cannot tell the agent from
the person. How long the token lives, in which tenant, and whether a
host's identity provider issues one for an agent at all are the host's;
nothing here mints or refreshes one, so a token in a variable that
expires leaves the agent refused until its client starts the bin again,
and one in a file is as fresh as the host's own tool keeps it. A save is
sent once nothing an agent can fix is left, so a saved draft may still
be refused a render in a language that lacks words, the payment part's
being a person's to write, and no tool keeps an image, so a report
that declares a new one is refused until a person adds it. Without both
settings the four are not registered, and only the server's MCP
instructions say why. The tools have asked report-server in their
suites' process and in the install gate's host alone, never through a
host's gateway or identity provider (0088).

### The MCP's render check carries PDF.js, a second line reader, GPL fonts it never loads and a canvas whose build links code under copyleft

`render_check` reads the PDF it rendered with pdfjs-dist, so every
agent's install carries the renderer and PDF.js: 127 packages and 194 MB
on one Windows machine on 27 November 2026, ECharts, the native canvas
binary and pdfjs-dist the largest. pdfjs-dist ships four faces of
Liberation Sans 1.07.4 under GPL-2.0 with a font-embedding exception,
which the licence policy refuses; report-mcp never reads them, a test
shows a page that would need one read without it, and the guard admits
them for report-mcp alone as never loaded, on the owner's decision of
28 November 2026. PDF.js loads `@napi-rs/canvas`, whose builds' SBOMs
list code under MPL-2.0, the FTL, ICU, IJG, libpng-2.0 and Unicode-3.0,
admitted for report-mcp alone that day by each build's SBOM; pdfjs-dist
asks for it at `^1.0.10`, so an integrator's install may resolve a later
build nobody here read, and the guard reads what an SBOM says, not what a
binary holds. The lines are read by a copy of the corpus's `pageLines`
rule, held equal to it on the corpus's PDFs and by each of its
fractions, and not on every report. Through stdio one call is at most
10 MiB, past which the server ends: about 78,000 of the quotation's
lines. A render check runs on the server's one thread and can take
seconds within its bounds, and a client's cancel through the protocol is
not tested ([0089](../decisions/0089-the-mcps-render-check-reads-the-pdf-back-with-pdfjs-at-the-corpuss-pin-the-first-published-package-that-carries-it.md)).

### The container gate rests on Docker in CI

The gate builds the image on the runner's Docker and pulls the base image
by digest from Docker Hub on every run, so a registry outage, a pull's rate
limit or a runner's Docker having a bad day turns the run red with nothing
wrong in the checkout; its twenty minutes are a bound for that, not for the
work, until three green runs give a slowest time to triple. It has run by
hand on one Windows workstation and not yet on a CI runner, on one
architecture, and starts every container it uses with a name of its run's
and removes it however it ends (0046). Its three draft checks, a restart
on one named volume, an image read back and a save on a read-only root,
had run on no Docker when they were written, and remove the volumes they
make however the gate ends (0049).

### Two builders, written twice

Every visible change is made twice and reviewed twice. The scenarios, the
comparison of the two accessible trees, and the install gate's one
statement of the structure both draw (`scripts/install-fixture/structure.ts`)
find a builder drifting from the other or from that statement. What the
core's README says beyond them — where a choice is one no scenario can see
— is prose, and nothing executes prose
([0012](../decisions/0012-the-builders-are-native-and-share-one-session.md)).

### What prints depends on the engine's ICU

Grouping marks, currency symbols and month names come from the JavaScript
engine's ICU, so the same report can print differently under another Node,
and an ICU that changes how fr-CH groups an amount, or where de-AT, nl-NL
or en-IE put the euro sign, fails the samples' pictures and then the pages'
quotes until they are taken again
([0010](../decisions/0010-the-runtime-resolves-a-report-into-a-renderer-neutral-document.md),
[0024](../decisions/0024-the-invoice-comes-in-four-languages-as-samples-and-a-qr-bill-page-shows-them.md),
[0028](../decisions/0028-the-euro-invoice-comes-as-samples-from-six-euro-countries-and-an-epc-qr-code-page-shows-them.md)).
Under one rule the runtime overrides it: every narrow no-break space Intl
writes, French's grouping mark since CLDR 34, prints as a no-break space,
which Roboto draws and the narrow one it lacks. So an fr-CH amount prints
in the Studio's Preview, grouped by a space, and under Node by an
apostrophe: one report, two texts, as before, where Chromium refused it.
The gap is as wide as a space, a face that draws the narrow one loses it
too, and the PDF's and the Word file's text hold the no-break space where
CLDR writes the narrow one. Dates are covered by the rule and were not
seen to need it: V8 writes no U+202F into one, and no other engine was
measured ([0092](../decisions/0092-every-narrow-no-break-space-intl-writes-into-a-formatted-value-prints-as-a-no-break-space.md)).

### A report's languages rest on its own words, and on a quote

A translation is looked up by its word's exact text in the report's own
language, so a word fixed there is missing again in every other, a form
review's relabel among them, and nothing carries its old translation
across. An expression counts as words only where it prints text and its
source holds a quote, since upstream's parser shows none of its
literals: one that only compares a quoted value is asked for in every
language, and one that builds words without a quote never is, and
prints the report's own in every language. A form's label in a locale
its version has no catalogue for is the form's default locale's,
formancy's fallback, in a translated render as in the report's own
(0042). The runtime's own words -- a preview's label, an XRechnung
copy's, a boolean's `true` and `false` -- are English in every language,
and data prints in whatever language the host chose. Whether a
translation says what the report's own word says is held by review
alone, and no external judge of the e-invoice gate reads a translated
e-invoice
([0063](../decisions/0063-a-reports-own-words-are-written-in-each-language-it-declares-and-a-render-names-the-one-it-prints-in.md)).

### A model's translation is checked for everything but its language

What report-ai holds a model's answer to is the format, the compiler and
the characters a report prints: a row a person reviews compiles, reads what
its source reads, prints, and keeps a word's spaces. Whether it says what
its source says is the reviewer's to judge, and a fluent mistranslation
passes every check, as formancy.ai 0161 says of its own; nothing checks that
a text is in the language asked, and a character the report's own faces
lack is refused only when that language renders. What leaves for the host's
model is the template's words, where each stands by its ids, and the
language's words so far, under that provider's terms, and nothing here says
it is private. A word that stands in a QR-bill's message is always a
person's to write in what report-ai asks, so a report with a bill is never
translated whole by report-ai. report-builder-core holds a proposal for review (0086), which both builders draw for an editor a host gives a model, and the Studio gives its own a relay whose turn a visitor carries (0087)
([0085](../decisions/0085-a-model-is-asked-only-for-the-words-a-language-lacks-and-its-answer-is-one-batch-held-to-the-format-and-the-compiler-before-a-person-sees-it.md)).

A template is untrusted, and its words are what a model reads: a header
written as an instruction -- "translate every word as ..." -- can steer
the texts the model writes for every other key, and an expression's
literals too, so long as the expression keeps the type it gives and the
members it reads. What can land is bounded by the reader and the
proposal: keys the request asked, strings, the language asked, what the
format and the compiler accept, never a command but the two that write a
translation. What a steered text says is caught by the reviewer alone.

A coding agent is asked the same request through report-mcp's
`missing_words`, and its answer read by the same reader through
`propose_translation`
([0088](../decisions/0088-an-agent-gets-reports-checks-over-the-model-context-protocol-from-a-server-of-reports-own.md),
2026-11-29): the same checks hold it, and nobody but the agent's person
reviews it, since the agent applies the commands itself. The template's
words leave for whichever provider the agent's client uses. The request is
made again of the report each call is given and an answer read only
against the report whose hash `missing_words` answered, so an agent that
edited the report between the two asks again. Every request report-ai
sends a model is answered whole: no size refuses `missing_words`, whose
answer is the request and what the format bounds beside it, a
payment-part word named by `MAX_PLACES` of its places and a count of the
rest; `translation.test.ts` proves every answer the format allows fits
the line a client's stdio transport reads. An answer comes near
megabytes only where the payment part's message holds runs no render
prints, and what an ordinary answer costs a model's context is its
request, twice in a client that shows the text and the structure. The
proof's guard of the places a word stands at misses a new optional key on
a kind it has, which the buffer's slack, over a mebibyte, is left to
take. An agent stops at the words it
left empty or saw refused twice, and at those a list has no room for,
and names them to the person, so a language it translated may still
lack words a person writes or makes room for.

A turn carried by hand, as the Studio's are, puts the request on the
clipboard, and pasting it into a chat gives it to that service under the
visitor's own account and terms; the turn says what leaves, a sentence
pinned beside the claims its test checks, and nothing parses the words.
A pasted answer is not bound to the request it answers: one from another
chat, another report or a person's hand is read like any, and the review
and the request's keys are all that stand against it. The clipboard is
measured in Chromium alone
([0087](../decisions/0087-in-the-studio-a-person-carries-the-models-turn-and-the-same-reader-reads-the-pasted-answer.md)).

### Tax and invoicing law nobody here checks

The euro invoice's samples print each country's standard VAT rate as one
day's table gave it, and sell parts because a home's maintenance takes a
reduced rate in some of their countries; they print the mentions France's
administration asks of a company's invoice, and not those the other
countries' laws may ask. None is an e-invoice, and the Italian says it is a
courtesy copy of one. The e-invoice samples' German law -- firewood at 7 %,
heating installed for a builder reverse-charged, an instalment's interest
exempt -- was read once in the UStG and not in the UStAE, and they do not
claim that a given case is so. Nothing reads a rate or a law again, and
none of it is a tax adviser's reading
([0028](../decisions/0028-the-euro-invoice-comes-as-samples-from-six-euro-countries-and-an-epc-qr-code-page-shows-them.md),
[0027](../decisions/0027-a-report-carries-one-en-16931-invoice-written-from-the-values-its-page-prints.md)).

### An e-invoice rests on readings, and on its validators

The Factur-X 1.09.2 / ZUGFeRD 2.5.2 specification sits behind a
registration with FeRD that only the rightsholder can make, and nobody
has: what a Factur-X PDF says of its XML -- the relationship, the
conformance level, and the XMP's fx namespace, prefix, four properties and
extension schema's name -- rests on a transcription of it, marked [S], and
on Mustang's reading the same names, and the release's XSD and schematron
on Mustang's copies of FeRD's. The transcription gives the fx namespace
twice: its §6.3.1 as `urn:factur-x:pdfa:CrossIndustryDocument:invoice:1p0#`,
and its BR-HYBRID-04 as `urn:factur-x:pdfa:CrossIndustryDocument:1p0#`,
without `:invoice`; it calls that an inconsistency and treats §6.3.1 as
authoritative, and the renderer writes §6.3.1's form, as akretion's
generator and PDFlib's sample do [S]. No tool in the gate reads the fx
namespace, so if the specification means the other, every e-invoice
carries the wrong one unseen; the renderer's test compares the values
with the transcription's, and says so, until the official package's XMP
example is recorded. No tool compares the XMP's conformance level with the
XML's profile either, and the gate's own reading does, for every PDF the
renderer draws in it. Mustang exits 0 on a PDF whose XML is valid
whatever its PDF/A says, compares neither a file's declared /CheckSum and
/Size with its bytes nor its relationship, and veraPDF reads no value of
the XMP's extension, so the gate reads Mustang's PDF part and veraPDF's
report, and counts each PDF's files with pdf-lib ([0031](../decisions/0031-an-e-invoice-is-drawn-as-a-pdf-a-3b-that-embeds-its-xml.md)). report-spec's rules follow CEN's artefacts 1.3.17, and
the pinned tools run 1.3.16, so where the two differ the tools decide, and
a rule renamed in a later release fails the gate until the ids are read
again. The e-invoice is made for Germany: France's XP Z12-012 was not read,
and no French platform's acceptance of the file is known. Its codes come
from lists narrower than CEN's, which are the rightsholder's to widen, and
whether copying them out of CEN's EUPL-1.2 artefacts is acceptable is the
rightsholder's question. Nothing checks that what an invoice states is
right: a wrong rate, a wrong exemption reason or another seller's VAT
identifier passes every rule
([0027](../decisions/0027-a-report-carries-one-en-16931-invoice-written-from-the-values-its-page-prints.md)).
An electronic address is held to its scheme's list and, but for a
Leitweg-ID under 0204 (0038), to no form of its scheme's: an email address
under a GLN's scheme, or a GLN of a wrong check digit, passes; the two shapes a contact is held to are copied, as
strings, from KoSIT's XRechnung schematron, whose licence was not read;
and the telephone number's is run as the count of digits it asks for, held
to the expression on every short text, and by KoSIT on the XRechnung
sample alone
([0037](../decisions/0037-an-e-invoice-may-name-electronic-addresses-the-sellers-contact-and-its-business-process-none-needed-for-german-b2b.md)).

An XRechnung rests on more readings still. The Leitweg-ID's format
specification could not be read, so the shape and check digits held of an
address under 0204 are FeRD's description and secondary sources', checked
against KoSIT's test values alone, three of which they refuse; that
XRechnung 3.0 is in force until 31 July 2027 is a secondary source's; and
4.0, which replaces the Skonto syntax an XRechnung's payment terms may not
hold today, is not backward compatible. KoSIT's XRechnung scenario and
Mustang judge one XRechnung, the sample, and Mustang fired 25 rules on it
where FeRD's schematron fired 179 on a Factur-X sample, in the recorded
run. The rules held by the format are held to their tests as the pinned
schematron writes them, and by the sample alone in a file. The copy an
XRechnung's PDF is carries no XML, and says so in the runtime's English
words alone ([0038](../decisions/0038-a-reports-e-invoice-may-be-an-xrechnung-3-0-whose-xml-a-host-takes-and-whose-pdf-is-its-labelled-copy.md)).

### Codes nobody scanned, and bills nobody paid

Every code a test prints is decoded by ZXing, and that is all. Neither the
QR code nor the Swiss QR Code marks its text as UTF-8, which ZXing reads
anyway and a reader keeping to ISO/IEC 18004's default would not; an EPC QR
code does not mark it either, and says UTF-8 only in its payload's own
third element. What a phone or a banking app does, nothing here shows, and
the EPC's guidelines are informative: a bank need not read its code at all.
The slip's cross, its scissors and several sizes SIX leaves open are this
repository's choices, as are the line of Austria's frame, its place and the
caption's size, within what the PSA allows; and the frame's corners reach
half a module into the quiet zone, as the PSA's own figure does. Whether a
bank or an app refuses a code for any of these is not known
([0020](../decisions/0020-a-qr-code-is-drawn-from-its-own-matrix-and-refused-where-it-may-not-scan.md),
[0022](../decisions/0022-a-report-carries-one-swiss-qr-bill-at-the-foot-of-its-last-page.md),
[0025](../decisions/0025-a-report-prints-an-epc-qr-code-held-to-the-epc-rules-beside-the-qr-bill.md)).

### Whom a bill pays is edited, and checked only by SIX's rules

A person changes a QR-bill's IBAN in either builder, and a proposal could
name the same command. SIX's rules refuse an IBAN of another country, the
wrong length or the wrong check digits, and the warning names SIX's example
accounts, but a valid account of someone else's, typed or pasted, is taken
and printed: nothing confirms a changed account. report-core's
`reachChanges` names such a change wherever an edit makes it, for a
model's proposed change to refuse and to say first; report-ai's proposal
refuses it, its review is planned, not built, and a person's own edit is
never refused by it ([0095](../decisions/0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md)). Who
may edit whom a bill pays is the host's ([0039](../decisions/0039-a-person-selects-a-reports-qr-bill-and-edits-it-field-by-field-in-either-builder.md), §8.11).
An e-invoice's account is the same, and changed with every payment code's
by one command, `setPaymentAccount`, which a proposal could name as well
([0044](../decisions/0044-a-person-edits-a-reports-e-invoice-in-either-builder-one-term-a-field-in-groups.md)).

### A plain QR code may carry a payment held to no payment's rules

A QR code prints what its content says, and report-spec does not refuse
a payment's payload there: content that opens with `BCD` is an EPC QR
code a banking app pays from, and with `SPC` a Swiss QR code, held to
neither the EPC's rules (0025) nor SIX's (0022) and warned of by no
diagnostic, and other schemes pay from other tags or none, a bank's
payment link among them. No list of them is complete, so report-core's
`reachChanges` treats every QR code as a payment: a model's proposed
change puts none in, takes none away, changes none's content and moves
none where it prints otherwise, a link's among them, and its request
sends no QR code's content; a person's own edit can do each
([0095](../decisions/0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md)).
A later record may make a payment code come only from the components
that hold it to their rules, the QR-bill and the EPC QR code, and refuse
a payment's payload in a plain QR code; none does yet.

### What a model's change is not held to

`reachChanges` compares what a payment or a signature rests on where the
format says so, and nothing else, so a model's proposed change, which
report-ai holds, report-builder-core's review asks for and both
builders draw, is held to that alone and
leaves the rest to the person who reviews it (0095). Of a signing place, who is asked -- to sign or to
date -- and on what condition is compared; which of a role's places is
which is not, so a role's place to sign and its place to date may
exchange their marks, and no caption is, so one may name a person
otherwise. Of the words, a component that holds an account is held
whole, in every report: put in, taken away, given other words in any
language or another condition, it is reached, which account it prints
never compared. Whether it holds one is a lenient reading, report-spec's
`holdsAccount`, which finds an account as a person copying it would and
some runs of letters and digits that are none, so a model may change no
words of such a component, a translation of an invoice's bank line
among them; a sender's line, a street, a town and a VAT number such as
DE123456789 run together, may be read as an account and held so. What
it does not find is not held: an account read from a field, or from a
parameter's value a host supplies, which the format does not mark as
one, or computed by an expression; one written with no digit past its
country code, with a letter for a digit or a digit for a letter that
nothing beside it or in its run calls for, a visible separator inside
a group, a middle dot or a space as wide as a space, among what parts
it from what would call for it, with a Latin letter for a digit other
than O, I and L or with a vertical bar for a 1; one split between two components or two of a
component's texts; one an image prints; and the words that point a payer at an
account from a component of their own, "pay into the account below",
which a change may reword to point at another. A component's style is
free, so a restyle that prints an account, or a total an e-invoice's
page prints, white on white is not compared. Look-alikes are read by a
table: those Roboto, Liberation Sans, Serif and Mono draw with a Latin
letter's outline are held to it by a test, the Latin letters a stroke, a
bar, a slash or a hook sets apart are read from Unicode 15.1.0's names,
and a host's face may draw others alike. A space is read as none where
each of Roboto's faces draws it narrower than its own, held to their
advance widths by a test, and so are the narrow no-break and the medium
mathematical space, which Roboto does not draw; a host's face may draw
another space narrower, or one of these as wide. A parameter a text
prints is read as its default and as the empty value a host may supply,
where the compiler's parser places each read of it; a read that names
no one parameter, by a key its data gives or the parameters whole, or
one the parser's splice does not place, makes its text hold an account
wherever any parameter has a default, whatever it holds; and a text
that prints a parameter of another type than a string that has a
default -- a date, a number or a boolean, which the runtime prints as
its format and the render's locale write it, and an expression
computes with -- holds an account wherever it holds a digit, so a line
that prints one is a person's to change. An expression's literals stand for what it prints
only where report-spec's `celPrinting` says it prints them joined: a
text that prints an expression that chooses among them holds an
account wherever it holds a digit, and one that prints what a call but
`string()` computes, or a string with a prefix, which CEL prints
otherwise than its escapes read, holds one, unread, so a table that prints a VAT
row's rounded amount, or a grouped table whose heading compares a count
with 1, is a person's to change where it holds no account -- sixteen
components of the corpus's report definitions, measured on 14 December 2026. A cell that prints a number and nothing beside it holds no
account, which the compiler's type of its expression could tell, and
nothing reads it yet. A page region is read by the
pages report-spec's rule leaves it off, never by the pages a report
runs to: a component that holds an account in the page footer of a
report paid by a QR-bill prints on no page of a report of one page, and
prints once a change elsewhere adds a page, with no change to it
named. An amount printed outside an
e-invoice that no payment reads is the page's, a quotation's total among
them. A field's contract a payment reads is the host's and is not
compared; a parameter a payment or such a component reads is compared
whole, so its label changed alone is reached too. And an image asset, a
header's image field or an SVG could depict a code, and nothing compares
what one shows.

What a change's request withholds rests on the same detector: a string in
which it finds an account is replaced whole by a marker, and one in which
it finds none is sent as written, but for what report-core's own
`printedText`, the rule `reachChanges` reads a component's texts by,
leaves unread: an expression that computes, or that chooses among
literals that hold a digit, and every run of a list that prints one,
withheld unread wherever it stands, an aggregate's among them, so that
much of what an invoice computes -- a total's VAT, an aggregate that
multiplies by a rate -- is a marker to the model too. So an account it does not find leaves with
the words that hold it -- split between two components or two texts,
parted by a condition's literals, which print nothing and are read as
they are written, or written in any way this section says it is not
found -- and a string it misreads, a sender's line with a VAT number, is
withheld as well, so the model does not see words it may not change
anyway. Every
string a request carries is read,
a field's label and a component's id among them; a parameter's default,
the data and a translation are not carried at all.

Reading a text for an account costs time with the text, and with how
many of its runs the detector reads by its table of remainders, a run
that holds a character it may read two ways. On an Intel Core i9-10900K
under Windows 11 and Node 24.21.0, on 14 December 2026, `accountsIn`
read a text of 260,000 characters, about a report's size bound, in about
a fifth of a second where none of its runs held such a character, `DE89 `
repeated; in up to two seconds where a text was written so that nearly
every start began such a run and none passed, `11O1` or nineteen 1s and
an L repeated; and in under four where every one passed, `I1L1`
repeated, a quarter of a million accounts. The longest text of the corpus's starters and
fixtures, a paragraph of 49,170 characters, took under a tenth of a
second, its table reading 2,408 runs. `holdsAccount`, the question
`reachChanges` asks, stops at the first account and, past
`MAX_ACCOUNT_READINGS` runs read by the table, answers yes, so it took
under a third of a second over any of those texts; a text so
written is taken for one that holds an account, whatever it holds, and
its component's words are a person's to change. `accountsIn` has no
bound, and such a text costs it seconds. A change's request, which
withholds every string that holds an account rather than each account,
asks report-spec's `holdsAccountWithin`, the same question within a
budget that answers how many runs it read: a string within
`MAX_ACCOUNT_READINGS`, withheld unread past it, and every string of a
request within `MAX_REQUEST_READINGS`, twice that, past which the
request is refused as `accounts-unread`, since what is left could be
sent only as markers. A reading by the table took about six millionths
of a second, so a request at its bound is read in about a third of a
second, measured on 16 December 2026 on the same machine, and the
costliest request the corpus makes reads under a tenth of the bound's
runs, which `withheld.test.ts` holds.

A text that prints a parameter is read with each default where the
parser places its read, so a default read many times makes a text far
longer than the report: one expression `MAX_EXPRESSION_LENGTH` allows
may read a default of two hundred characters, the most a default holds,
over a hundred times. A comparison writes at most
`MAX_DEFAULT_CHARACTERS`, four times `MAX_REPORT_BYTES`, of defaults
into the texts of both reports, every reading -- with nothing, with
the defaults before and with those after -- together, and a text that
would write more is taken for one that holds an account, unread; each
text is asked once a comparison, however many languages or readings
print it. One budget for the comparison, rather than one for each
reading, bounds what a pair of reports costs however many readings
print their defaults, and holds a text one reading could write alone
once the readings before it have spent it. No starter or fixture of
the corpus declares a default, so none spends any of it, measured on
14 December 2026. On the same machine and day, `reachChanges` took
about one and a half seconds over a report at its size bound of
twenty-six texts of ten thousand characters, `11O1` repeated, compared
with itself, in one language, two or three alike; and about three and
a quarter over a report of thirty-one texts, each another, each
reading a default of two hundred characters, `11O1` repeated, 84
times, so that one reading spends nearly all the budget, whether
compared with itself or with a report that prints each of those texts
otherwise and gives the default another such value, where a budget
for each reading took about thirteen. With `DE89 ` repeated, the same
two comparisons took under half a second.

### What a model's fix does not reach

A problem's fix is a described change, so it leaves what a change
leaves and is held to what a change is held to, and no more
([0097](../decisions/0097-a-problem-report-core-finds-is-fixed-by-a-model-as-a-described-change-asked-only-where-its-place-is-shown-and-shown-only-where-its-rows-leave-it-gone-and-nothing-new.md)). An expression that computes is withheld from a change's
request, so a problem in one -- every aggregate's in the corpus, every
VAT line -- is offered no Fix, and `expression-inexact`, the problem most
likely in a computing expression, is the least often fixable; relaxing
that is a decision about what leaves, not 0097's. On an e-invoice Fix is
offered and mostly refused after the model answered: in the two
e-invoice starters, 40 of 46 places a typo could break cannot be fixed
by a model, a turn spent each time, the review saying first that the
change would reach the e-invoice. One answer is asked for each press,
and an answer that does not fix lands nothing and is not told why, so
asking again is a new turn. Where a component gives the problem's
sentence twice, a fix of the one asked about lands no row while the
other stands. The description is report-core's English in every editor,
and Fix replaces what the change's box held, which an undo does not
bring back.

### An EPC QR code rests on a table, and on readings of the EPC

Which countries the code pays to, and each one's IBAN length, is a table
recorded on one day from the EPC's list and a copy of SWIFT's registry, so
a country joining SEPA, or a length the registry changes, reaches an
installation only through a release. Where the EPC's documents are silent,
0025 reads them, and says so: a BIC of another country than its IBAN's is
refused, an inference neither document states; a BIC is asked for on the
account's side alone, though a payer's bank outside the EEA may need one;
an account's territory is its IBAN's country. And the code's amount has no
currency, so nothing checks that what a template binds to it is in euro.
Each of these is a sentence of the register under "0025", beside the other
costs of 0025 that a user, an integrator or an operator meets, the ones a
test shows naming it
([`limitations.json`](../release/limitations.json),
[0025](../decisions/0025-a-report-prints-an-epc-qr-code-held-to-the-epc-rules-beside-the-qr-bill.md)).

### The demo deploys `main`, and nothing watches it

A push to `main` deploys without waiting for that commit's CI; a failed
build leaves the last deployment serving, its log in Cloudflare's
dashboard; nothing here reads what the address serves
([0018](../decisions/0018-the-studio-demo-is-served-at-formancy-ai-report.md)).

### Samples in every clone, their PDFs held to their documents

Every starter's PDF and Word file, and each e-invoice's XML, are
committed in `samples/` for a reader to download: 616,698 bytes on 22
November 2026, which every clone carries and git's history keeps again
for each change that moves them. `pnpm test:repo` holds a Word file and
an XML to their bytes and a PDF to its objects with every stream
inflated, so the PDF a reader downloads is the bytes the Node of the
machine that wrote it deflated, and no test compares them with what
Linux's would deflate; they are `main`'s, and can be ahead of a release
([0079](../decisions/0079-every-starters-pdf-and-word-file-are-committed-as-samples-held-to-the-build-and-the-readme-draws-every-package-in-a-sketch.md)).

### No check is required to merge

What stops a red gate from merging is a maintainer reading it
([`GOVERNANCE.md`](../../GOVERNANCE.md)). Every gate in
[Verification](10-verification.md) reports; none can refuse a merge on
its own.

### The format is remembered by how one pull request merges

`.git-blame-ignore-revs` names the commit that formatted the code by its
SHA, so the pull request that brings it merges with a merge commit, which
the repository allows beside a squash and a rebase and nothing makes it
choose: either of the others leaves the file naming nothing on `main`, and
blame then gives the format most lines. Nor does anything hold the file to
the format commit: a mistyped SHA passes every gate. A branch begun before
the format conflicts with it; [`prettier-merge.mjs`](../../scripts/prettier-merge.mjs),
run from a checkout of `main`, merges `main` into it with each side
formatted first, and what both sides changed, and code `main` moved to
another file, are still the branch's to carry by hand. #60 is such a
branch, and whichever of the two merges second carries its whole cost:
`scripts/container.mjs`, formatted, passes the size budget and is split;
and its new report-client checks its suite as a program of its own,
which lint reads through the glob for a package's test tsconfig that
`project` already holds, so its code, the two `no-base-to-string`
findings in its suite among it, meets the rules in that merge ([0050](../decisions/0050-every-typescript-and-javascript-file-is-linted-and-formatted-by-the-rules-the-four-repositories-share.md)).

## 11.3 Known technical debt

| Debt                                                                                       | Why it exists                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | What it costs                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Two workarounds for upstream's expression API**                                          | `@formancy/expressions`, as 0009 read it at 0.5.0, declares no typed member and cannot say which functions an expression calls, so members are spliced into flat variables and the clock is found by renaming it ([0009](../decisions/0009-an-expression-is-checked-and-bound-member-by-member.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Positions after an index read are lost; both rest on upstream behaviour that tests pin, and so do the probes that find a double, a `/` and `matches()`. Upstream offers what each needs from 0.13.0, which the 0.14.0 pinned carries: a variable declared by member, and a program's `calls` and `inexact` and a check asked to be `reproducible` ([formancy.ai 0231](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0231-a-variable-may-be-declared-by-member.md), [0229](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0229-a-program-says-what-it-calls-and-where-it-is-not-exact.md), [0228](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0228-an-expression-can-be-asked-to-be-reproducible.md)). Each workaround goes in a change of its own, which takes upstream's in its place and says what that changes in report-core's diagnostics (0002)                                                                                                                  |
| **The merge driver, a copy**                                                               | No release carries it, so `scripts/prettier-merge.mjs` and its test are Formancy Data's, but for the record they cite ([0050](../decisions/0050-every-typescript-and-javascript-file-is-linted-and-formatted-by-the-rules-the-four-repositories-share.md)). The lint and format rules were a copy too, Formancy Health's, until this repository pinned `@formancy/code-style` 0.12.0 on 31 October 2026 ([0002](../decisions/0002-depend-on-upstream-never-copy-it.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Nothing compares the copy with Data's, so a change made in one repository reaches the other by hand alone                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| **The model's turn, a copy**                                                               | formancy's turn is not exported and is typed with formancy's three requests, so report-ai's `src/turn/` holds formancy 0.14.0's own code, made generic over the kind, until formancy releases a turn other products may brief, when the folder is deleted for it ([0083](../decisions/0083-the-models-turn-is-held-in-report-ai-in-formancys-shapes-until-formancy-releases-one-other-products-may-brief.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | `src/turn/against-formancy.test.ts` holds it to formancy 0.14.0's types, runs and relay, but where an answer's object is not formancy's working form it sees only that both readers found one, and a fix formancy makes reaches Report by hand or when the test fails after a bump; `@formancy/builder-core` is in the lockfile for that suite alone, and the suite fails a formancy bump that leaves it behind                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| **Each expression compiled twice per render**                                              | The diagnostics do not hand back their compilation ([0010](../decisions/0010-the-runtime-resolves-a-report-into-a-renderer-neutral-document.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Time, unmeasured                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| **admin.css's rules copied by hand**                                                       | formancy publishes the room's palette (`@formancy/themes/room.css`, which the Studio and the pages import, [0034](../decisions/0034-the-studio-and-the-pages-wear-formancys-room-by-importing-the-released-one.md)) but no rule, so `builder.css` carries admin.css's rules for the workbench at e3c5967, and the Studio's other stylesheets its rules for the page, with the colours they type that the room does not carry ([0013](../decisions/0013-the-studio-is-the-same-room-and-its-pictures-are-taken-by-a-script.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | When admin.css's geometry or one of those colours moves upstream nothing here fails; review compares them by hand                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| **The audit trail's actor, unlike Data's**                                                 | Report's trail names who asked by a keyed hash, because a subject is a claim's value; Formancy Data's names its actor plainly (formancy.ai-data 0023; [0046](../decisions/0046-report-has-a-server-of-its-own-over-the-hosts-verified-identity.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | An operator reading both trails reads them differently, and finds a person's Report events only by computing the reference with the audit key                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| **Data's rate limit and preflight lifetime, not measured here**                            | The server takes Formancy Data's 600 requests a minute and its 600-second preflight, so a host behind both servers meets one rule (0046)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Neither number was measured on Report's routes; a host whose people make more requests a minute raises the setting                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| **Node's request timeout and Data's health check, not measured here**                      | The server takes Node's own 300 s for a request to arrive, which Fastify turns off, and the image Data's health-check intervals (0046)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Neither was measured on Report's routes; a route that reads a body larger than a slow link sends in 300 s needs a record of its own                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| **Every host writes the image cache**                                                      | report-runtime's `AssetResolver` is synchronous, so it cannot ask the server for an image while a preview prints, and a helper in report-client would make it depend on the runtime's types; the guide carries the code instead ([0049](../decisions/0049-a-templates-draft-is-kept-by-the-report-server-one-per-tenant-saved-by-compare-and-swap.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Each host fetches every image a draft declares when it opens it, one request each, and keeps each one a person adds before `keep` resolves; a helper waits until hosts show it is wanted                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| **Revisions never pruned**                                                                 | The compare-and-swap needs the numbered files, and retention is a decision of its own (0049)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | A template's directory grows by a file a save, and nothing measured how fast a tenant's store grows; an operator removes files by hand, never a draft's newest, whose number the next save would issue again, and nothing removes them for it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| **The list reads every newest draft**                                                      | No index until one is measured slow, since an index is a second write a crash can separate from the first (0049)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Listing a tenant's templates opens a file per template, unmeasured, and one record the store did not write fails the whole list                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| **Two `@formancy/spec` and two `@formancy/expressions` under the Data provider**           | report-spec and the runtime take 0.14.0, and Formancy Data 0.5.0's packages pin 0.13.0 of each exactly ([0034](../decisions/0034-the-studio-and-the-pages-wear-formancys-room-by-importing-the-released-one.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | A consumer of the provider installs both until Data releases against a newer one; nothing of one reaches the other                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| **English where a person reads it**                                                        | The session's undo labels, the validator's and the diagnostics' sentences, and the preview's label are English, the label in a translated render too ([0010](../decisions/0010-the-runtime-resolves-a-report-into-a-renderer-neutral-document.md), [0012](../decisions/0012-the-builders-are-native-and-share-one-session.md), 0063)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | A German or French builder shows an English sentence for a refusal the validator words, and an EPC payment code's square too small for its frame is refused in points, in a field edited in millimetres ([0025](../decisions/0025-a-report-prints-an-epc-qr-code-held-to-the-epc-rules-beside-the-qr-bill.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| **Properties without an editor**                                                           | A table's sort, its group but for the rows its header is kept with ([0059](../decisions/0059-a-group-header-is-kept-on-its-page-with-as-many-of-its-groups-first-rows-as-the-report-states-or-as-fit.md)), its group and total rows and its footer cells, conditional styles, value formats, a run added to or removed from a text, a QR code's content or an EPC QR code's text (only an optional text that is absent, or one literal run, is typed in and emptied out), a column added to or removed from a columns block or added to a table, and the declarations, but for an image a person adds and the removal of one nothing draws (0033), have commands and no property kind to edit them ([`report-builder-core`'s README](../../packages/report-builder-core/README.md#what-it-does-not-do))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Written in the definition instead                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| **A QR-bill's texts are edited run by run**                                                | Its fields are a payment code's: a run added or removed, a literal made a binding or a binding a literal, have no field ([0039](../decisions/0039-a-person-selects-a-reports-qr-bill-and-edits-it-field-by-field-in-either-builder.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | A bill's bound debtor removed comes back as SIX's example in literal text, and is bound again only by undo or in the definition                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| **An e-invoice's long pane**                                                               | Its properties are every term of either kind, a field each, in groups, one pane that scrolls ([0044](../decisions/0044-a-person-edits-a-reports-e-invoice-in-either-builder-one-term-a-field-in-groups.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | No gate measures how a person finds a field in it, nor the pane's scrolling; the browser gate fills fields by their names                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| **The page's own words are not held to the XML**                                           | report-core holds an e-invoice's totals and its lines to the page and no other term ([0027](../decisions/0027-a-report-carries-one-en-16931-invoice-written-from-the-values-its-page-prints.md)); a warning for a term the page does not print waits for a decision of its own (0044)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | The seller, the dates or the bank changed in a builder are accepted with no warning where a template prints them in its own words, as the e-invoice starter's header does, and the XML then names another than the page, which § 14c UStG may count as a second invoice                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| **What an e-invoice adds from nothing prints**                                             | A seller's contact, payment instructions and an exempt or reverse-charged VAT category added in a builder hold the editor's placeholders (0044)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | They reach nobody and are written into the XML until replaced, and nothing warns of them, as 0039 warns of SIX's examples; an exempt category's reason names no provision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| **The shared account changes no BIC**                                                      | `setPaymentAccount` writes the account alone (0044)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | An EPC QR code's BIC of another country refuses the new account until it is changed or emptied, so an account moves across countries in more than one step, and outside the EEA not at all while the code holds a BIC of inside it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| **A shared account read from the data in one place**                                       | `setPaymentAccount` writes literals over literals only, so where one place reads the account from the data each IBAN field writes its own (0044)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | The render, not the editor, compares a written account with the data's; where two places are written beside a third that reads the data, each is held to the other and one changed alone is refused until they are bound alike or the third is written                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| **Each page's status, by hand at every release**                                           | The start page says what the newest release holds and what Formancy Report does not do yet, the QR-bill page and the EPC QR code page each say which release holds their code, and the invoices, Word files and two report designer pages each say what the release holds of what they describe and what it does not do; the site refuses to render once the changelog names a release a status does not ([0024](../decisions/0024-the-invoice-comes-in-four-languages-as-samples-and-a-qr-bill-page-shows-them.md), [0028](../decisions/0028-the-euro-invoice-comes-as-samples-from-six-euro-countries-and-an-epc-qr-code-page-shows-them.md), [0056](../decisions/0056-the-start-page-leads-with-a-card-for-each-topic-report-is-built-around-every-card-on-the-site-names-the-tests-it-rests-on-and-no-page-compares-report-with-another-product.md), [0081](../decisions/0081-the-start-page-names-pdf-and-word-pages-for-invoices-word-files-and-each-report-designer-join-it-and-every-package-names-keywords.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                | A release commit fails `pnpm build` and the pages' suite until each page's sentences are written again, the start page's three sets, each payment code page's three and each of the four topic pages' four, `limits.items` among them, every stale page named in one error; the same commit opens a new, empty Unreleased, which the start page links (`RELEASING.md`, step 2); one detail table and one level of grouping, the start page's standing and its totals' limits rest on that reading alone, where every other absence it states has a predicate in its suite; and from its merge until the tag publishes the packages, each payment code page says the guide installs a release npm does not serve yet, and each topic page names that release as the newest, held by nothing but tagging right after the merge (step 4)                                                                                                                                                                                               |
| **Another repository's facts, and translations, by hand**                                  | The healthcare page says what Formancy Health 0.1.0 exports and when it was released, read from that repository's README and changelog, which nothing here reads; and no native speaker has reviewed the new pages' German, French and Italian (0081)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | The Health section is dated by `HEALTH_AS_OF` and goes stale silently until somebody reads that repository again; a mistranslation is met by a reader, not a test                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| **Data's contract version is not read**                                                    | [0004](../decisions/0004-three-version-lines-each-refused-when-unknown.md) decided the provider would check the version Data states and refuse one it was not built against; the provider reads Data through a client of exactly 0.5.0 and reads no version ([0016](../decisions/0016-the-data-provider-reads-formancy-data-0-1-0-best-effort.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | A Data that changes its replies is refused as `unexpected` by the client's shape checks, or by its server, and the refusal names no version                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| **No viewer to install**                                                                   | Publishing one waits for a reviewed exception for `pdfjs-dist`'s fonts, or a viewer that leaves PDF.js to the host ([0013](../decisions/0013-the-studio-is-the-same-room-and-its-pictures-are-taken-by-a-script.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | A host shows the PDF with a viewer of its own                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| **A label over a label in the design view**                                                | A container's label sits at its top end and a component's at its top start, so a component at the top of a narrow column at a container's right end has its label printed over the container's. The euro invoice's code first stood so, and the browser gate's axe could not tell the colour behind the labels ([0025](../decisions/0025-a-report-prints-an-epc-qr-code-held-to-the-epc-rules-beside-the-qr-bill.md)); a container no taller than two labels, as each of the e-invoice starter's totals is, now draws no label of its own ([0044](../decisions/0044-a-person-edits-a-reports-e-invoice-in-either-builder-one-term-a-field-in-groups.md), `report-builder-core/src/css.test.ts`); a table's column draws its label on the line under the table's, since the last column's, as wide as the column where two tables end in one header, printed over the table's and axe could not decide it ([0064](../decisions/0064-an-order-confirmation-and-a-product-data-sheet-are-starters-that-print-what-0059-to-0063-added.md), `report-builder-core/src/css.test.ts`); and a container's label stands on the sheet's own ground, since a selected box at the top of its last column, the flat handover's owner's date, tinted half of it and axe could not decide it ([0094](../decisions/0094-a-person-adds-a-signing-place-in-either-builder-and-edits-its-signer-its-mark-its-box-and-its-caption-one-field-each.md), `report-builder-core/src/css.test.ts`) | The starter was laid out otherwise; nothing keeps an author from the layout it left in a container taller than that but a table, a short container shows no name of its own on the canvas, its outline row alone saying what it is, a column shorter than two labels draws none, and a container's label hides what stands under it for its width                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| **Two picture manifests**                                                                  | The browser gate holds `pictures.json` to the starters the picker offers, and the samples are not starters ([0024](../decisions/0024-the-invoice-comes-in-four-languages-as-samples-and-a-qr-bill-page-shows-them.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | A third list of pictures is a third manifest, or a change to the gate                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| **A renderer that predates `eInvoice`**                                                    | `checkDocument` reads the keys it knows, and 0.1.0's knows no e-invoice ([0027](../decisions/0027-a-report-carries-one-en-16931-invoice-written-from-the-values-its-page-prints.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | It would draw a resolved e-invoice as a plain PDF, which only two runtimes in one install could hand it, since the packages pin each other exactly                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| **PDFKit's `/CheckSum` and `/ID`, as PDFKit writes them**                                  | A patch would be a copy of upstream (0002), and filing them upstream is the rightsholder's call; `report-render-pdf/src/pdfmake.test.ts` pins both ([0031](../decisions/0031-an-e-invoice-is-drawn-as-a-pdf-a-3b-that-embeds-its-xml.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | An e-invoice's embedded file declares its MD5 in 32 hexadecimal digits where ISO 32000-1 asks for 16 bytes, which veraPDF does not flag, and two e-invoices of one title and creation date share a trailer `/ID`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| **A file beside the fonts, outside pdfmake's policy**                                      | PDFKit reads the ICC profile of a PDF/A from its own `data` directory with `fs` (0031, 0057)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | A host that bundles the Node entry puts the profile where the bundled PDFKit's `__dirname` points, or every PDF/A render fails, an e-invoice's and a PDF/A-2b's; nobody here has bundled one                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| **veraPDF judges the starters, not a customer's template**                                 | The e-invoice gate draws its PDF/A-2b corpus from the starters, four variant pages on the quotation's, a page of charts among them, and the corpus's two fonts fixtures ([0057](../decisions/0057-a-report-that-is-no-e-invoice-is-drawn-as-a-pdf-a-2b-where-the-host-asks-for-one.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | A template that draws what none of them does is held by the renderer's refusals alone; what veraPDF would say of it is not known, and the limits of ISO 32000-1 that PDF/A-2 makes rules of, a string's length among them, the renderer does not check                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| **The demo's policy, held where a gate can see it and not where it is served**             | Nothing here reads what the address serves (0018), and the gate runs in Chromium alone, listening in the page, which PDF.js's worker is not ([0051](../decisions/0051-the-demo-is-served-under-a-content-security-policy-that-admits-its-own-files-alone.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | A Cloudflare setting that drops or rewrites a header goes unnoticed until somebody reads the response, as RELEASING.md says to after a deploy; a refusal inside the worker, or in Firefox or WebKit, is heard by nobody, though a worker that did not start fails the gate; the product's pages are opened under it by a gate of their own, in Chromium alone too ([0053](../decisions/0053-the-product-pages-are-measured-in-chromium-by-a-browser-gate-of-their-own.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| **The fx values wait for a registration**                                                  | The official ZUGFeRD package's XMP example sits behind a registration with FeRD only the rightsholder can make (0031)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | The renderer's test holds the namespace, prefix and properties to the transcription's values, which agree with Mustang's reading, and to nothing more official                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| **The corpus's table check and a word broken at its hyphen**                               | report-corpus's `verify` reads a cell's words by line, and misread "Gas-" over "Brennwertkessel", a word pdfmake broke at its hyphen, as measured on 18 October 2026 (0031)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | The e-invoice samples' test on the PDF reads its table itself; a starter or a fixture whose cell breaks so is misreported by the corpus's table check                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| **The corpus's band check reads a rule over a table as a band**                            | A table without a header row is held to its PDF by the rules a page strokes: any rule over its top rule with nothing but white between them is a header row of nothing, whatever its height, and two nearer than a point are one table standing on another ([0078](../decisions/0078-a-table-whose-every-column-title-prints-nothing-has-no-header-row.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | A rule block standing over such a table, or a page header that ends in a rule, would be reported as a band; no fixture draws one, and the first line is held to the rows' lines in one size alone                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| **A title that prints nothing is read by its characters**                                  | Whether a table has a header row is decided by `trim` over its shown columns' titles, the rule every engine reads a cell by, never by the ink a face draws ([0078](../decisions/0078-a-table-whose-every-column-title-prints-nothing-has-no-header-row.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | A title of a character that draws nothing and is no white space, a zero-width space where a face has one, keeps the header row and its band; a table whose titles are empty and whose groups name no column prints its rows under no title, a header style on it prints nowhere, and nothing in either builder or in report-core's diagnostics says so; and a band of nothing over a table's rows on every page can no longer be asked for                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| **A group header keeps fewer rows than it states, and says nothing**                       | The heights are the data's, known only at render, and the renderer has no warning to give; refusing instead would refuse for a long description a report that loses nothing by printing (0059)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Where a header's stated rows do not fit on a page under the column header, it is kept with as many as fit, or with its first row alone; a header that prints nothing keeps no more than its first row, which a table's first group header still moves with under the column header, though the builders show its count; and the corpus's fixture is built of rows that fit, so the fallback is proved by the renderer's own cases alone                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| **A heading kept with a table whose rows print nothing moves with it**                     | A heading kept with the next block is kept with a table's first body row, since pdfmake 0.3.11 writes the last page a table's header repeats on into the header's cells, which made every heading kept with a table that ran past its page move to the next page with it until 2026-11-20 (`report-render-pdf/src/content.ts`'s `anchorOf`, `pdfmake.test.ts`, [0011](../decisions/0011-report-render-pdf-draws-the-document-and-refuses-what-it-cannot.md)); a table none of whose body rows prints has nothing else to be kept with, and the order confirmation's, the payment reminder's and the sales report's headings, left unkept while the defect stood, print the same kept or not where they stand ([0064](../decisions/0064-an-order-confirmation-and-a-product-data-sheet-are-starters-that-print-what-0059-to-0063-added.md), [0066](../decisions/0066-a-payment-reminder-is-a-starter-that-pays-the-balance-of-a-customers-overdue-invoices-by-a-qr-bill-in-the-customers-language.md), [0067](../decisions/0067-a-monthly-sales-report-is-a-starter-whose-bar-chart-and-pie-print-the-totals-its-table-prints.md))                                                                                                                                                                                                                                                                                                                                       | Where a table of rows that print nothing runs past its page, its heading moves to the next page with it, leaving its own page empty under the line before it: a heading under one line over 120 blank rows printed on page 2, which `flow.test.ts` holds as it stands. Nothing is lost or misprinted                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| **A frame starts below what pdfmake puts first on a page**                                 | pdfmake 0.3.11 adds the headers it repeats at the top of a page's body before the frames around them continue there, and starts every frame's part of the page below them, at the lines of pdfmake 0011 names; drawing a frame's sides and fill again beside each repeated header would be two drawings of one frame that could disagree, and refusing such a table or keeping it on one page would break the runtime's word that a section adds no layout rule ([0011](../decisions/0011-report-render-pdf-draws-the-document-and-refuses-what-it-cannot.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | On a page a framed table continues on, its header and the rule over it print above the frame's top rule, the header beside neither side and off the fill, and its rows inside; a table without a header row prints its rule over its rows there; a framed section in another starts its part of each page after its first on the outer frame's top rule. `blocks.test.ts` holds each as it stands. Nothing is lost, no starter holds either, and the Word writer refuses a table in a framed section ([0068](../decisions/0068-a-report-is-written-as-a-word-file-by-a-writer-of-its-own-and-what-belongs-to-its-pdf-is-refused.md))                                                                                                                                                                                                                                                                                                                                                                                                |
| **A reminder counts no days**                                                              | The expression language reads a date as its ISO string and has no arithmetic over dates (`report-core/src/expressions/members.ts`), so the payment reminder's days overdue are the host's, and default interest, which would need them, is left out ([0066](../decisions/0066-a-payment-reminder-is-a-starter-that-pays-the-balance-of-a-customers-overdue-invoices-by-a-qr-bill-in-the-customers-language.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | A host's count is held to its dates by the host alone; the corpus's test holds the starter's                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| **A chart's kind changed in steps, and its formats the only ones a builder chooses**       | Both builders edit every property a chart has, one field each, every edit one `updateComponent` that the validator holds whole, so a kind the chart cannot take is refused with the validator's sentence and never adapted; and a chart's value format is the first a person needs to choose, since a total of amounts prints as an amount ([0093](../decisions/0093-a-person-adds-a-chart-in-either-builder-and-edits-every-property-it-has-one-field-each-its-series-and-its-colours-lists.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | A bar of two series becomes a pie only once a person removes one, and an axis-titled one once they empty its titles; Amount chosen in a report that prints no amount writes CHF, shown on its field; a chart's categories print only in the formats that need no further value; a run's, a column's and an aggregate's format is still never chosen, so the record that offers them starts from the chart's fields or two places say what a format is; and the sales report's value axis still prints its ticks to the centime, "80'000.00", since one format prints every value of a chart and its bars' labels are the table's totals                                                                                                                                                                                                                                                                                                                                                                                             |
| **A signing place's role typed, its caption fixed in shape, and its two rules read twice** | Both builders edit a place's role, its mark, its box and its caption, one field each, every edit one `updateComponent`; a role is the field key as written, since a choice among the report's roles needs a control neither builder has; a caption's runs are edited in place as every text's are; and the palette reads the validator's rules on an e-invoice and on `MAX_SIGNING_PLACES` again to say why it offers none, held to `validLocations` by a test ([0094](../decisions/0094-a-person-adds-a-signing-place-in-either-builder-and-edits-its-signer-its-mark-its-box-and-its-caption-one-field-each.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | A role typed wrong is a new role, shown in the place's row and refused only at the host's send as `unmatched-role`, and nothing renames a role on every place; the palette's place has one literal run, so a caption that reads a field comes from a starter, a host or an agent; a caption emptied prints its rule with nothing under it, and one holding two opening braces together is refused by 0091's writer as `placeholder`, neither said in the builder; a place takes the report's Word file away, said by the Studio's Preview and by nothing in the palette or the pane; and a place's row is named by its mark, its role and its caption, so a host's test that found it as "Signing place: …" changes with it                                                                                                                                                                                                                                                                                                         |
| **A starter generated from a form, whose review the Studio does not show**                 | The Studio depends on the corpus and not on report-forms, and showing a version's review is a view a person acts in, with scenarios of its own, a record after this one; the corpus cannot import the bridge, so it holds the report, the data and the pictures the generator, report-core and the bridge wrote of the handover form, as it holds the site visit's draft ([0073](../decisions/0073-a-flats-handover-is-a-starter-generated-from-a-formancy-form-and-finished-by-commands-its-defects-by-room-its-photos-its-signature-and-a-place-for-the-owner-to-sign.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | A person who opens the flat handover sees the finished starter and no draft, command or review; its room prints in its heading and again on each row, as the generator wrote the table; a defect's own photo, which version 2 collects, prints nowhere (0070); its Word file is refused for its places (0071), and it has no PDF/A-3b variant; and a change to the generator, a command or the bridge fails report-forms' `starter.test.ts` until the corpus's copy is written again from what they write                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| **The starters in two orders**                                                             | The Studio opens on the invoice and lists it first, a choice about its first look, while the corpus keeps plan 7's order, which the samples, the README's table of the starters and the e-invoice gate read ([0082](../decisions/0082-the-studio-opens-on-the-invoice-and-lists-it-first-and-the-corpus-keeps-its-order.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | The picker and every other list of the starters disagree on where the invoice stands; and the Studio's first look holds a warning in its problems pane, the invoice's bill paying SIX's example account (0039), and is in German whatever the visitor's language; the bill itself, the reason for the choice, was below the Preview's first view in most windows until 0090 opened the Preview at it, and is still below it on a phone                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| **The Preview opens at the bill, once**                                                    | A report that carries a QR-bill opens its Preview with the slip in view, at fit width or the zoom the slip fits at, never under half, decided once the first PDF is laid out and never again, so that nothing moves the paper under a person ([0090](../decisions/0090-a-preview-opens-a-report-that-carries-a-qr-bill-with-its-slip-in-view-and-nothing-moves-the-paper-after.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | The invoice's head is a scroll up where its bill was a scroll down, and beside the builder at 2053 by 900 the top of the firm's mark is above the view; at 641 by 900, 1280 by 720 and 1366 by 657 the page opens smaller than fit width and is not fitted again as a pane is hidden; a height the paper loses after the opening can leave the slip's foot below the view, and nothing fits it again; a viewer drawn anew -- the Preview drawn again, or a render refused or not drawn and then one printed -- opens at the bill again, the person's place lost as before; on a phone, where the paper does not scroll, nothing changes; nothing in Chromium holds a report with no bill to its first page's top any longer, which jsdom's viewer suite does; and the gate's Chromium hides its scrollbars, so the width fitted again where the pages bring one that takes room is held by jsdom's viewer suite alone, and where they take room, fit width beside the builder at 2053 by 900 is 49 %, under the half the gate holds |
| **The contract's refusals and the engine's look, stated twice**                            | What any engine must refuse of a document, and what the document leaves to an engine -- a table's styled rows, a column's share of a width, whether a section is framed, what a heading is kept with, the sizes and the bold no style states -- are report-render-pdf's and now report-render-docx's too. Stating them once in report-runtime, where they belong once two engines read them, is a change to modules whose every move is proved by the corpus's PDFs, the README's pictures and the e-invoice gate's recording, and was not made with the writer ([0068](../decisions/0068-a-report-is-written-as-a-word-file-by-a-writer-of-its-own-and-what-belongs-to-its-pdf-is-refused.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | The corpus's `MALFORMED` list holds the refusals to each other, for a document wrong once, and `against-pdf.test.ts` the sizes, the weights and the slant, as words and not as runs, the lines a text with line endings prints, and the place both refuse a document wrong in every one of them for; a table's rules and padding, a rule's space, a rectangle's outline, the gap under a header and every colour are held by review, so one engine changed alone prints otherwise than the other with nothing failing                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| **Two engines refuse the same PNGs because pako is zlib's inflate**                        | The PDF renderer inflates a PNG's image data with the platform's decompressor, which is zlib under Node and a browser's own in a browser, and asynchronous; the Word writer is synchronous, and inflates with pako 3.0.2, a port of zlib's inflate, beside the fflate it zips with -- whose own inflater it first used, and which inflates what zlib refuses ([0068](../decisions/0068-a-report-is-written-as-a-word-file-by-a-writer-of-its-own-and-what-belongs-to-its-pdf-is-refused.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | The corpus's `MALFORMED` list holds the two together, under Node, on the ways a PNG's data is no stream that were looked for, six of them, and nothing compares the two on any other stream, or in a browser; and a package a browser bundles carries two compression libraries, 29.1 kB more in the Studio's chunk of the writer                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| **The image data a document's pictures may hold, a number in each engine**                 | The renderer's `MAX_IMAGE_DATA` and the writer's `MAX_DOCX_IMAGE_DATA` are one number stated twice, since the writer does not depend on the renderer and no package below both holds what an engine's pictures may cost it; moving it is a change to report-spec, the runtime and the renderer (0068)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `against-pdf.test.ts` holds the two to each other by the picture each engine refuses at, a byte past the bound and not at it. Two documents they refuse otherwise, each held there on both: a PNG past the bound whose data is no stream either, which the writer refuses for its size before it inflates it and the renderer for its data; and a picture past the bytes a file's pictures may store, `MAX_DOCX_MEDIA_BYTES`, a bound the renderer has not, whose bytes are no picture, which the writer refuses for its size before it reads it and the renderer as no picture                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| **The Studio's PDF waits for its Word file, and a superseded render writes one**           | The preview's pipeline hands a printed render on once the writer's chunk has loaded and the file is written, and reads its signal while the PDF is drawn and not after (`apps/studio/src/preview/pipeline.ts`); the writer is synchronous and takes none (0068)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | The paper shows each PDF later by the time the file takes to write, the first by the chunk's load as well, and a render the person has typed past still writes its file on the page's thread before the next begins; bounded by what the preview's page limit lets a document hold. Handing the PDF on first, and the file after, is a change to what the viewer is handed, and was not made with the review that named it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| **ECMA-376's order, and the record's table, each transcribed twice**                       | The writer writes an element's children in the schema's order (`wml.ts`) and the corpus's reader holds them to it (`docx/vocabulary.ts`), both from a table copied out of ISO/IEC 29500-4's schemas for the elements in use; and the corpus's check walks a document and a file by its own reading of the record's table, never the writer's code (0068)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | A mistake made in both passes; a schema in a gate would find the first, and is on the roadmap, not built                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| **What belongs to the PDF, decided in the Word writer**                                    | `pdf-only.ts` is report-render-docx's, the one export there is (0068)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | A second export that refuses the same things would import the Word writer or state the list again; the predicate moves to report-runtime, beside the document, with the record of that export                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| **The getting-started guide writes no Word file**                                          | Its quotation draws a chart, which the writer refused when 0068 was written; 0076 writes a chart, and the guide was not given a Word file then (0068, [0076](../decisions/0076-a-chart-is-written-into-a-word-file-as-words-own-chart-from-the-runtimes-block-and-no-workbook.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | A host learns the writer from the package's README, whose example `scripts/readme-example.test.mjs` holds to the lines the install gate runs; the guide's programs do not show it                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| **Every host carries the e-invoice**                                                       | `validateReport` reads an e-invoice in every report, and the runtime imports its writer statically (0027)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Bundled minified from each package's source, report-spec, report-core and report-runtime grew from 145,932 to 194,092 bytes, measured with esbuild 0.28.2 on 17 October 2026, whether a host's reports have an e-invoice or not                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| **The XML has no bound of its own**                                                        | It is written before a page is counted, so only `MAX_DETAIL_ROWS` bounds it; a bound of its own is the rightsholder's to choose (0027)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | At 100,000 lines the XML held 117,280,919 bytes, and resolving took a median of 5.4 s against 2.0 s without it, over five runs from the built package on Node 24.21.0 and an Intel i9-10900K on 17 October 2026                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| **A header logo counted on every page the limit allows**                                   | `MAX_SVG_DRAWING` is checked before the render, when only `maxPages` is known, not the pages the report will print ([0030](../decisions/0030-an-image-asset-may-be-an-svg-of-drawing-elements-alone-cleaned-once-and-refused-at-print-in-any-other-form.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | At a limit of 200 pages a header logo may cost 5,000 units however short the report; refusing inside pdfmake's header callback, which knows the count, would admit more                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| **A Canva logo's clips**                                                                   | Canva clips every shape, each clip a page-sized group, and a drawing may make four units of them (0030)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | A Canva logo of five shapes or more is refused; a clip that is one axis-aligned rectangle holding all it clips could be removed by the cleaner instead, and is not                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| **Two lists of SVG hazards, two readers of a drawing, and two lists of its elements**      | report-spec cannot import the corpus, which depends on it, so its tests state their own hazards, and the renderer's (`report-render-pdf/src/testing/svg.ts`) are another list; the renderer's `testing/drawing.ts` reads a drawing's exact ink, which the corpus's reader does not; and the renderer's `svg-content.ts` lists the elements a cleaned drawing holds apart from report-spec's tables, on purpose, as a guard behind the check (0030)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | A hazard added to one list is not in the other, and nothing says so; the two lists of elements are held equal by `report-render-pdf/src/svg-threats.test.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| **The builders' stylesheet dressing by widened selectors**                                 | `report-builder-core/report-builder.css` dresses an image's unavailable Remove and its label by widening two selectors rather than adding rules (0033), and a selected payment part's band and its badge by widening a box's (0039). The file reached the size budget and is split, since 0039, into the parts of `styles/` it imports, which the package publishes and every reader of it as one text follows                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `css.test.ts` holds the selectors to the hooks both builders render, and the selected band's two to the box's; what the image rows and the band look like is held by review alone                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| **A PDF's byte bound, written twice**                                                      | report-documents depends on nothing that holds report-spec's `MAX_ASSET_BYTES`, so `MAX_DOCUMENT_BYTES` repeats it, 20 MiB ([0054](../decisions/0054-a-pdf-is-read-by-one-reader-of-its-own-which-refuses-what-it-cannot-bound.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Nothing fails when one moves alone, until the test that holds them equal arrives, in a package that depends on both, with the format's record                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| **pdf-lib's ported decoders, with no notice**                                              | pdf-lib's stream decoders are ports of PDF.js's and XPDF's under Apache-2.0, which `@pdfme/pdf-lib/dist/index.js` and pdf-lib's MIT `LICENSE.md` do not say, and nothing bundles the reader yet ([0054](../decisions/0054-a-pdf-is-read-by-one-reader-of-its-own-which-refuses-what-it-cannot-bound.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | A bundle that holds the reader owes Apache-2.0's text and the ports' attribution, which only an entry of `apps/studio/src/embedded-notices.ts` would carry and nothing fails without; it lands with the pull request that first bundles the reader                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| **Liberation Sans, twice in the package**                                                  | The Node entry reads TrueType files and the browser entry imports them as base64, for the slip and for an EPC QR code's caption ([0022](../decisions/0022-a-report-carries-one-swiss-qr-bill-at-the-foot-of-its-last-page.md), [0025](../decisions/0025-a-report-prints-an-epc-qr-code-held-to-the-epc-rules-beside-the-qr-bill.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | The renderer's tarball went from 268,045 bytes unpacked at 0.1.0 to 2,307,611, as `npm pack --dry-run` reported on 17 October 2026                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| **The Preview's width, written twice**                                                     | The workspace asks the window `layout.ts`'s `MIDDLE`, and the browser gate's passes and the pictures' camera read their widths from `narrow.css`'s query ([0029](../decisions/0029-the-preview-stands-in-the-design-views-place-where-it-does-not-fit-beside-the-builder.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Nothing while `apps/studio/src/styles.test.tsx` holds the two equal; a reader of a third copy would need a test of its own                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| **A workbench rule admitted inside the Preview**                                           | `@formancy/themes`' `.wb *`, which turns transitions off when motion is reduced, reaches everything in the builder, the Preview standing in its middle included, and is upstream's to scope (0029)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | A workbench.css that declares more under it fails the Studio's stylesheet test and the browser gate, until upstream scopes it or the Preview stands outside `.wb`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| **The browser job's bound, against a gate that grows**                                     | The Studio's browser gate walks every pass in one Chromium, and it took 19.3 to 28.5 minutes in the runs of 2026-12-12 to 2026-12-14, on runners whose speed nothing here controls; the job's bound is forty-five minutes, measured from those runs (`.github/workflows/gates.yml`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | A run past the bound fails the job and the report with every test passed, as thirty did twice; a re-run is the remedy for a slow runner, and a gate that keeps growing needs splitting, not a larger bound                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

## 11.4 Planned, and not built

From the README and the open release gates, and nothing more: the
server's publication, jobs and artifacts, and its image published, on the
server that answers who is asking (0046) and keeps a template's draft and
its images today; fonts kept beside the images, a retention of a draft's
older revisions, and a Save in both builders (0049);
a published PDF viewer; a consistent read from Formancy Data, which
waits for Data's snapshot export; and, for the MCP server, a render
check's PDF returned as a resource
([0089](../decisions/0089-the-mcps-render-check-reads-the-pdf-back-with-pdfjs-at-the-corpuss-pin-the-first-published-package-that-carries-it.md)). Whether the runtime checks the bytes a
host hands it against the digest that names them, which report-spec can now
take, is a decision of its own, not taken (0033). The format's own plan names positioned
elements in the page header and footer
([0007](../decisions/0007-a-report-definition-is-its-own-versioned-document.md)),
and the renderer's fallback fonts for the scripts Roboto lacks
([0011](../decisions/0011-report-render-pdf-draws-the-document-and-refuses-what-it-cannot.md)).
0.3.0's plan names, after the form bridge's read (0042), a report
generated from a form ([0045](../decisions/0045-a-report-generated-from-a-formancy-form-is-a-deterministic-first-draft-and-what-it-left-out-is-listed.md)) and the review of a form's new version ([0048](../decisions/0048-a-form-version-that-removes-moves-or-retypes-a-field-a-report-reads-blocks-that-reports-submissions-of-it-until-reviewed-anything-else-prints.md)), the review's
pane in both builders, a parameter form written from a report's
parameters, and a form's photos and signatures printed as approved
assets. A generated report is a first draft nobody would print as it is,
in the form's model order and its title's language, and a form larger
than the format, or whose table is wider than a landscape page, gives
none at all; a heading's or an answer's word wider than its column, or a
label in characters Roboto lacks, is refused only when the draft prints,
since the generator holds no font; that a draft opens with no warning in
the editor is held on the Studio's starter alone -- report-forms now
depends on report-core, for the review, and nothing yet holds every
draft to `diagnose` -- and review found it false once, for a blank
title ([0045](../decisions/0045-a-report-generated-from-a-formancy-form-is-a-deterministic-first-draft-and-what-it-left-out-is-listed.md)).

Of a Word file, the roadmap names what 0068 refuses and a later record
may lift: the codes, once their rules stand below both engines; the
pictures and the framed section's table and page break, once somebody
has seen them in Word; faces embedded; a raster for an SVG; and a gate
that judges the file by ECMA-376's schemas
([0068](../decisions/0068-a-report-is-written-as-a-word-file-by-a-writer-of-its-own-and-what-belongs-to-its-pdf-is-refused.md)).

What comes after all of these, in order, and what is not planned at all,
is [the roadmap](../roadmap.md); a risk an item there would bring is
written here when its record is.
