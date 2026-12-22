# 0071 — A report marks where each signer signs and dates, and the renderer says where each place landed on the PDF it drew, read from the pages pdfmake drew and never from where its hook says a node starts

- **Status:** accepted. The user accepted every recommendation under
  *Left to the user* on 17 November 2026 ("do it, word first"): a place is
  withheld from both builders' palettes, and builder editing waits for a
  record of its own after this one merges. Numbered while 0067, 0068 and
  0069 were held by branches not yet merged; 0067 and 0068 have merged
  since, and 0069, a workbook's export, is not built, so no workbook
  writer refuses a place yet. Built on 11 December 2026: what the build
  read where this record was silent, and the details it read otherwise,
  are under *What the build read*, at the end of the decision. It extends
  [0003](0003-a-rendered-report-is-proved-on-the-pdf-it-produced.md),
  [0007](0007-a-report-definition-is-its-own-versioned-document.md),
  [0010](0010-the-runtime-resolves-a-report-into-a-renderer-neutral-document.md)
  and
  [0011](0011-report-render-pdf-draws-the-document-and-refuses-what-it-cannot.md).
  Record 0072, on a branch of its own, writes of the places it reports
  the envelope a host sends for signing. Extended by
  [0094](0094-a-person-adds-a-signing-place-in-either-builder-and-edits-its-signer-its-mark-its-box-and-its-caption-one-field-each.md),
  under which both builders' palettes offer a place and a person edits
  its role, its mark, its box and its caption, the place's row and box
  named by its mark, its role and its caption, and by
  [0100](0100-a-signing-places-caption-prints-words-and-one-of-white-space-alone-is-refused-where-it-is-written-and-where-a-final-render-reads-it-so.md),
  under which a caption prints more than white space, refused where it
  is written, where a final render reads it and by the renderer where a
  place names its signer.
- **Date:** 2026-11-17
- **Deciders:** Daniel Bacher
- **Verified by:** each test below was written before the code it holds
  and watched failing on 11 December 2026, under Node 24 on Windows 11;
  those a review of the build asked for, on 12 December 2026.
  - **The format.** report-spec's `src/validate-signing-place.test.ts`:
    a place's signer a field key and its mark `signature` or `date`; each
    side of its box at least `MIN_SIGNING_PLACE` and held to the page as a
    rectangle's is; its caption literal text, fields and parameters, at
    least one run, an expression, an aggregate, a page number, a detail
    field and a baseline refused; a place in the page header, the page
    footer and page 1's own header `misplaced-signing-place`, and in the
    body, the report header, the summary and columns inside a
    keep-together block admitted; every place of a report that carries an e-invoice, of either
    kind, `signing-place-in-e-invoice`; and each place past
    `MAX_SIGNING_PLACES`, counted through containers, `too-many`. Each new
    code has its case in `src/validate.test.ts`, held to break where its
    rule breaks and nowhere else; `src/words.test.ts` holds its caption
    among the words a translation gives, named after the place, and
    neither its signer nor its mark; `src/walk.test.ts` walks it in
    document order. Before the kind was read, 14 of these cases failed.
  - **The core, the model's request and the builders.** report-core's
    `src/diagnostics/parts.test.ts` names what its caption reads, where it
    reads it, after the place, which failed before `READERS` had the kind;
    report-ai's `src/translation/places.test.ts` says its caption is the
    words under where a signer signs, which failed before the kind had its
    words. builder-core's `src/palette.test.ts` offers every kind but a
    chart and a signing place, refuses both as an insert and holds each
    default to the validator; `src/geometry.test.ts` draws a place as one
    box, its room, its rule and its caption; `src/outline.test.ts` names it
    by its kind and its caption; the words are in the three catalogues.
    With the words and the kind's stubs in, 15 of the core's cases failed,
    and 8 still with the palette, the labels and the geometry, until the
    shared fixture's place stood in the body. React's
    `src/accessibility.test.tsx`, which draws every kind, failed before
    its fixture held a place. Both builders' scenarios, the Studio's
    `src/parity.test.tsx` and `src/journey.test.tsx` pass with the kind
    in the format.
  - **The runtime.** `src/lower-signing-place.test.ts`: a place resolved
    into a block of its own, its caption the runs a paragraph of the same
    content prints; its signer named in a final render alone, a preview's
    drawn the same without one; its style taken and its condition read.
    All three failed before the kind was lowered.
  - **pdfmake as it is.** report-render-pdf's `src/pdfmake.test.ts`, two
    cases on the pdfmake 0.3.11 the renderer pins.
    - **The quirk this record does not rely on.** Every node of an
      unbreakable block reports the block's start, and a block moved to
      the next page corrects the page of a text line with an id alone,
      never its top. Watched failing with the drawn positions expected.
    - **What this record does rely on.** The pages pdfmake hands PDFKit's
      document (`_pdfMakePages`) hold each vector where it is drawn, with
      its own properties kept, in a block moved whole as well, and the
      PDF strokes it there. Watched failing with each vector's own
      properties taken off.
  - **On the PDF (0003).** report-render-pdf's `src/signing-places.test.ts`
    holds every place `renderPdfWithPlaces` reports to the PDF it returned
    by the corpus's `placeProblems`, and the PDF to the document by
    `verify`: its rule among the page's stroked paths along the box's
    foot, from its left to its right, within 0.01 pt, its caption the
    first line under the rule, and nothing drawn in its room but the
    ground it stands on. The cases: a place on page 1 at the body's very
    top, one line down and nine lines down, its box also stated in the
    test, its top to within half a millionth of a point, the nine lines'
    case watched failing with a top reported one point low past 150 pt
    down the page; one pushed whole to the next page; one second in a
    keep-together block that moves; three in columns inside such a block;
    one inside a filled section, a signature block on a grey band, which
    failed on the corpus's room check until it admitted the fill under
    the place; one after a table that runs over pages; one under page 1's
    own header (0060); one on a landscape page. With every reported top
    moved down one point, the seven cases of 11 December failed, each
    strokes no rule there. And
    besides: each place's page width and height held to the MediaBox
    PDF.js reads, an A4 page upright and turned; the bytes equal to
    `renderPdf`'s and the digest their SHA-256 by Node's crypto; a preview
    and a document with no place report none, the preview drawn as the
    final render's bytes, watched failing with the signer printed after
    the caption; a place wider than its
    column and one taller than the body, by its box or by a caption only
    the body's pass measures, `content-too-large`, one in a page
    footer `unsupported`, and so one of no size, of a mark no report
    holds, of a signer that is no field key -- not text, empty or a
    person's name, by report-spec's `isFieldKey`, which the runtime hands
    on, the empty one watched admitted by the check of text alone that
    stood before it -- with a
    page field, a run set off the line or no run in its caption, the last
    watched failing before `check.ts` refused it; two places of one id, in
    a block or beside a preview's, watched drawn before `check.ts` refused
    them;
    and one beside a Factur-X or an XRechnung's copy put together by hand
    refused as `unsupported` by `renderPdfWithPlaces` and `renderPdf`
    both. Before `renderPdfWithPlaces` existed every case failed.
    `src/places.test.ts` reads pages typed as pdfmake hands them over: the
    places by page, then top, then left, a preview's found and not
    reported, and a rule found nowhere, twice, or no pages at all refused,
    naming the place; all three failed with the reader weakened. A rule
    whose end is no number, which slopes, or which is not its box's width
    within 0.01 pt is refused, naming the place, and the box reported is
    the place's own; watched failing, nothing refused. And which entry
    reads the places, each entry's engine handing over no pages:
    `renderPdf` draws, in Node and in a browser, and reads none, watched
    failing while every render read its places; `renderPdfWithPlaces`
    refuses, watched failing with the browser entry asking for none.
    `src/browser.test.ts` holds the browser entry's places to the Node
    entry's, its PDF to its own `renderPdf`'s and its digest to those
    bytes; watched failing with a place dropped.
  - **The checks themselves.** report-corpus's `src/check-places.test.ts`
    reads PDFs typed by hand: a box moved down, up, right or wider by one
    point is refused, which four cases saw fail with the tolerance at 1.5
    pt; so are a rule with other words under it, a caption beside the box,
    text, an image or a path in the room, a page of another size or one the PDF lacks, a
    signer, a mark or a box other than the document's, a place left out,
    reported twice, not held or a preview's, and places out of order; a
    wrapped caption is found by its first line, one drawn a run a word,
    the right one first, is read left to right, watched failing with the
    runs read the other way, what touches the box's
    edges is not in its room, and two places alike are two rules. A fill
    under the whole room, stroked nowhere and painted before the rule, is
    the ground the place stands on; a fill over part of the room, one
    stroked, and one painted after the rule are refused: watched failing
    before the check admitted the fill, and again with the stroke left out
    of its rule. `src/fixture.test.ts` derives every place in
    document order through every container, and no key from a row its
    caption prints again; both failed with the derivation broken.
  - **The other writers.** report-render-docx's `src/refusals.test.ts`
    refuses a place as `unsupported`, naming it by its id, in the body and
    in a column of a keep-together block, after a block no engine prints
    that stands before it and before one after it; watched failing, the
    refusal naming `body[0]`. The corpus's
    `src/check-docx.test.ts` derives that refusal by `wordRefusal`, which
    failed without its line, and `src/trial/undrawn.test.ts` holds both
    trial adapters to refusing one, which failed without the kind.
  - **The packed packages.** The install gate's
    `scripts/install-fixture/signing-places.ts`: a lease with a place for
    each party validated and one in the page footer refused; its final
    render through the packed `renderPdfWithPlaces` the bytes `renderPdf`
    draws, named by the SHA-256 Node computes, both places on page 1 side
    by side; its preview none.

## Context

The request: "add the option for a digital signature using docu sign". A
report prints and a person signs it, but nothing in Report says where. A
signing service puts a tab where a host tells it to, and only the
renderer knows where a place landed. This record is that half. 0072
writes the envelope.

**What Report has.**

- **The hook.** The renderer runs its keep rules (keep-with-next, a group
  header kept with its rows) from pdfmake's `pageBreakBefore` hook. It
  reads a node's `startPosition` there (`content.ts`, `table-rules.ts`).
- **The quirk, already met.** It already knows that pdfmake corrects a
  moved node's page only for text with an id (`build.ts`, `content.ts`'s
  `anchorOf`, and `pdfmake.test.ts`'s cases). For that reason it reads a
  node's top only outside a kept block.
- **No network.** Nothing in a package reaches the network or holds a
  credential, and a host sends.
- **The chart's precedent.** builder-core withholds a chart from its
  palette (`NOT_OFFERED`) until both builders edit its properties (0052).

**Where pdfmake 0.3.11 says a node is**, read in its source on 17 November
2026:

- **Every position inside an unbreakable block is the block's start.**
  `getCurrentPositionOnPage` reads `contextStack[0]`, the outer context
  (ElementWriter.js 428-429).
- **A moved block corrects its page alone.** When a block that does not
  fit moves to the next page, `addFragment` corrects `positions[0]
  .pageNumber`, and only that, and only of a text line with a node
  (ElementWriter.js 339-341). It never corrects a top or a left.
- **The hook is asked once per node.** It runs in the layout in which the
  node was first asked (`pageBreakCalculated`, LayoutBuilder.js 109-110).
  So what it reads is that layout's, not the one drawn.
- **But the pages it draws are where everything is.** pdfmake hands the
  pages it laid out to PDFKit's document before drawing them
  (Printer.js 84-99; Renderer.js 48, `this.pdfDocument._pdfMakePages =
  pages`, marked "TODO: Why?").
  - Each item stands at the place it is drawn. `addFragment` offsets
    every vector it copies into a moved block (`offsetVector`,
    helpers/tools.js 19-39).
  - It copies each vector with its own properties (`pack`,
    helpers/tools.js 1-16).
  - The renderer is handed that document in `finish` (`engine.ts`'s
    `written`).

**A probe** of pdfmake 0.3.11 under Node 24.21 on the same day, outside
the repository, saw this. A place that fitted inside an unbreakable stack
was reported by the hook at 658.75 pt, for its rule and its caption both:
that is the stack's start. Its rule was drawn at 712.8 pt. A place moved
whole to page 2 inside a keep-together block was reported on page 1 at
737.4 pt for its rule, and on page 2 at 737.4 pt for its caption, which
had an id. Its rule was drawn on page 2 at 108.1 pt, and `_pdfMakePages`
held it there.

**The writers being built beside this.** 0068 writes a resolved document
as a Word file, and 0069 is reserved for a workbook. Each walks the
resolved document's blocks, and neither knows a block this record adds.
By the time this record was built 0068 had merged, and 0069 was not
built.

## Decision

**A place is a component, `signingPlace`.** `{ kind: 'signingPlace', id,
signer, mark, width, height, caption }`, with a condition and a style as
any component has.

- **`signer`** is a role: a field key such as `owner` or `tenant`, which
  a host maps to a person when it sends. A person's name, address or id is
  never in a report.
- **`mark`** is `signature` or `date`, one tab each. So a signature and
  its date stand side by side in columns, as the report lays them out.
- **`width` and `height`**, in points, are the box the signer's mark goes
  in. Each side is at least `MIN_SIGNING_PLACE`, and the box is no wider
  than the printable width.
- **`caption`** is the report's own words under the box: literal text, a
  field or a parameter, translated as every word is (0063).

It prints the box as room, then a rule along its foot as wide as the box,
then the caption under the rule, never split over pages. A report holds at
most `MAX_SIGNING_PLACES`. Both bounds are chosen at build and said to be
chosen. Nothing here measures the size a service draws its tab at
(0072).

**It stands where it prints once.** It may stand in the body: in the
report header and the summary, and in columns, sections and keep-together
blocks.

- **In a page region** -- the page header, the page footer or page 1's own
  header -- it is `misplaced-signing-place`. Those regions print on every
  page, or before the pages are counted.
- **In a report that carries an e-invoice** it is
  `signing-place-in-e-invoice`. An invoice is signed by none of its
  parties. A Factur-X's invoice is the XML its PDF/A-3b embeds, which a
  service that seals the PDF would write the file again around. An
  XRechnung's PDF says on every page that it is not the invoice. A PDF/A-2b
  carries no invoice, and is admitted. What a service does to its
  conformance is 0072's cost.
- **Where it does not fit**, the renderer refuses it as
  `content-too-large`, never clipped, as it refuses a picture or a
  rectangle. That is a place wider than where it stands, its column among
  it, or taller than the body. The validator holds the box to the
  printable width, and the renderer holds it to where it stands.

**The core and the builders.**

- report-core names its caption's readers in `READERS`. It inserts and
  removes a place by the commands that insert and remove any component.
- builder-core's palette withholds it, as it withholds a chart
  (`NOT_OFFERED`), until both builders edit its signer, its mark, its box
  and its caption. Meanwhile its default is held to the validator. The
  design view draws it as one box, its room, its rule and its caption
  together, as it draws a rectangle, and the outline names the kind, with
  its caption, in every language the builders speak.

**The runtime** resolves it into a block of its own, with its caption's
runs. It names the block's signer in a final render alone, as it writes an
e-invoice in a final render alone (0027). A preview's place draws its rule
and its caption, and names no signer.

**The renderer** draws the block as one unbreakable stack: the box's room,
the rule, the caption. The rule is 0.5 pt, centred on the box's foot, so
half of it stands in the box; the caption stands 3 pt under the rule,
laid out at the box's width, so a word wider than the box is refused as
any paragraph's is.

**Where each place landed is read from the pages pdfmake drew.**

- The renderer marks each place's rule, a vector, with the place's index.
- Once the PDF is written, in `finish`, it reads every page of
  `_pdfMakePages`, and finds each mark exactly once. From the rule it
  reads:
  - its page: the page's index plus 1;
  - its left and its right: the rule's `x1` and `x2`;
  - its foot: the rule's `y1`;
  - its page's width and height: the `pageSize` of the page that holds
    it.
  The box's top is the foot less its height. All are in points, from the
  page's top-left corner, where pdfmake drew them.
- A place whose rule the pages hold other than once is refused as
  `unsupported`. It is never reported at a guess.
- This holds in a kept block, in columns, and in a block moved whole,
  because pdfmake moves the vector it draws.

**The second entry.** `renderPdf` is unchanged. A second entry,
`renderPdfWithPlaces`, runs the one render and returns `{ pdf, places,
digest }`:

- **`places`**: every place that names a signer, by page, then top, then
  left. Each has its id, its signer, its mark, its page, its page's width
  and height, and its box. The page's size is there for a writer that
  places a field as a share of its page, which reads no PDF.
- **`digest`**: the PDF's SHA-256, by report-spec's `assetDigest`, which
  the runtime already hands on. So the renderer's manifest is unchanged.

It is exported from both `node.ts` and `browser.ts`. A preview returns no
place.

**A place is never drawn beside an e-invoice.** `pdfa-check.ts` decides
once what a document is drawn as. It refuses a document that carries a
`signingPlace` block and an e-invoice, as `unsupported`. So a resolved
document put together by hand is refused, as the validator refuses the
report. The e-invoice gate's variants are put together that way: they lay
a sample's e-invoice on another document.

**Proved on the PDF it produced (0003).** The corpus's new
`check-places.ts` reads the PDF back. It holds every reported place to
what was drawn: its rule among the page's painted paths, along the box's
foot from its left to its right, and its caption's run under the rule.

- **What the rule is known by.** The box itself is room and paints
  nothing, so the rule is what proves the place. A rule is known by its
  length and its caption, as a drawing is known by its size. A `line`
  component of the same length, with the same words under it, could stand
  in for one. The tests' documents hold none.
- **The count.** The number of places reported is held to the number of
  `signingPlace` blocks in the resolved document that name a signer. That
  count is read from the document, not from the PDF.

**A writer that is not the PDF's refuses a place.** 0068's Word writer
refuses a `signingPlace` block as `unsupported`, naming it by its id,
until a record of its own decides how it prints. A place says where on a
PDF's page a signer signs, and a file whose pages its reader lays out has
no such place. 0068 merged first, so this record adds that refusal. No
workbook is written yet: 0069 is not built, and whichever record builds
it meets the kind in its switch over the block kinds.

**The Studio** shows the places in its Preview as the PDF draws them, and
nothing more.

**What the build read.** Where this record was silent the build took the
reading that refuses. Where it read a detail otherwise than the first
draft -- the design view's one box, the caption held by its place on
the PDF, the room's ground, and the workbook -- it says why. Each is held
by the test it names, but the workbook, which is not built.

- **A caption's runs** are literal text, fields and parameters, at least
  one, none set below or above the line: an expression, an aggregate and a
  page number are `not-one-of`, a baseline `misplaced-baseline`, and an
  empty caption `too-few` (`validate-signing-place.test.ts`). A caption
  says who signs; a computed one would say it differently in a preview.
- **`too-many`** is reported at every place past the bound, not once.
- **The renderer refuses again what the validator refuses**, for a
  resolved document put together by hand: a place in a page region, a
  box of no size, a mark no report holds, a signer that is no field key,
  held to report-spec's own `isFieldKey`, which the runtime hands on
  rather than the renderer copying it, two places of one id, which
  report-spec refuses as `duplicate-component-id` and a host keys a
  place's tab by, and a caption that holds a page field, a baseline or no
  run, as `unsupported` (`signing-places.test.ts`). And a place beside an
  e-invoice is refused
  by `renderPdf` too, not only by `renderPdfWithPlaces`, since
  `pdfa-check.ts` decides what every render draws. The refusal names the
  first place in document order.
- **`renderPdf` reads no place**, as the Decision says. The first build
  read places in every render of a document that held one, `renderPdf`'s
  too, and no test held it; the review of 12 December put it back.
  `renderPdfWithPlaces` alone reads them, and refuses as `unsupported`
  where it cannot (`places.test.ts`, each entry's engine handing over no
  pages); the bytes of both are one (`signing-places.test.ts`).
- **A rule is read whole.** `readPlaces` refuses as `unsupported`, naming
  the place, a rule whose ends are not finite numbers, which slopes, or
  whose length is not its box's width within 0.01 pt, PDFKit's six
  decimals; and the box it reports is the place's own width and height,
  never the rule's length (`places.test.ts`).
- **The least height** `bound.ts` counts for a place is its box, half its
  rule and the gap; its caption is measured in the body's pass, which
  refuses a place taller than the body, caption and all, as
  `content-too-large`.
- **The design view draws one box** for the place, its room, rule and
  caption, where the first draft said "its box and its rule": the design
  view draws a box a component, and none draws inside another's. Its
  default is 180 by 36 pt, chosen, signed by a `signer` and captioned in
  the report's language (`palette.test.ts`).
- **The caption on the PDF is held by its place, not by a distance.**
  `check-places.ts` holds the rule within 0.01 pt of the box's foot and
  ends, and the caption as the first line under the rule between its
  ends, opening with the caption's words, spaces aside. Where pdfmake puts
  a line's baseline under the rule is its font's ascent, which the corpus
  does not state again; the rule is what proves the box. The room is held
  to no text, image or path inside it, 0.5 pt in from its edges, but its
  ground: a path filled and stroked nowhere, painted before the rule,
  whose box covers the whole room to within 0.5 pt, as pdfmake paints a
  section's fill before what the section holds. A path stroked over the
  room is refused all the same, the reading that refuses, since the
  check does not trace where a stroke runs; and text or an image over
  the room is refused whatever its order, since the page's text and
  images are not read in order with its paths.
- **The page's size** is held to the viewport PDF.js reads, which is the
  MediaBox, since PDFKit writes no CropBox.
- **The workbook is dropped.** 0069 is not built, so no workbook writer
  refuses a place, and nothing here tests one.

## Consequences

**What it buys.**
- **A report says where to sign**, in its own words.
- **The place is where the PDF draws it**, read from what pdfmake drew and
  proved on the PDF. It holds inside a kept block, in columns, and on the
  page a block moved to.
- **One render.** The PDF the places were read from is named by its
  digest, so 0072 sends no other.

**What it costs.**
- **An undocumented property of pdfmake.** `_pdfMakePages` is written "TODO:
  Why?" in pdfmake's source. `pdfmake.test.ts` pins it. A pdfmake release
  that drops it fails that test, and every render with a place with it.
- **The builders do not offer it yet** (choice 1). A place is added by a
  host's report or a starter. Both builders show it, and edit nothing of
  it.
- **No place in an e-invoice.** A Factur-X, or an XRechnung's copy, prints
  none.
- **A rule is known by its length and its caption** on the PDF. A line of
  that length with the same words under it could stand in for one.
- **Chosen sizes.** `MIN_SIGNING_PLACE` and the box a starter gives are
  chosen. The room a service's tab needs is not measured (0072).
- **The Word writer refuses a place.** A report with a place has no Word
  file until a record decides otherwise.
- **Merges in parallel.** 0070's form photos and signature are another
  branch, and its documents and this record's meet in the changelog, the
  architecture and the register of limitations. 0069's workbook, when it
  is built, meets this record's block kind.

**What it forecloses.**
- a place in a page region;
- a place's position taken from where pdfmake's hook says a node starts.

## Alternatives considered

**The position from the hook's `startPosition`**, as the renderer's keep
rules read a node. Rejected: inside an unbreakable block it is the
block's start, and after a move only a text line's page is corrected
(ElementWriter.js 339-341, 428-429). So a place in a kept block, or one
pushed to the next page, would be sent at the wrong page or the wrong
height.

**A place kept together by the renderer's own rule**, not by pdfmake's
unbreakable block. Rejected: a place inside a keep-together block would
still report the block's start, so it would have to be refused there.
The hook also runs in the layout it was first asked in.

**The top worked out from the corrected page's body top and an offset
`measure.ts` measured.** Rejected: it is a second account of where pdfmake
put the place. It would disagree silently the day pdfmake moved something
by another rule, a repeated table header among them.

**A property on an existing component**, a rule or a rectangle. Rejected:
a rule has no height for the mark, and a rectangle is a drawing. Every
kind would carry a property that matters to one.

**Return the places from `renderPdf`.** Rejected: it changes what every
host receives.

**Render twice, once to measure.** Rejected: one render is cheaper, and
its digest ties the places to its bytes.

**Anchor tabs, placed by a string a service finds in the text.** Rejected
here and in 0072: the string would be invisible text drawn into the page.

## Left to the user

1. **Whether the builders edit a place now.** This record withholds it
   from both palettes, as the chart is withheld, until both builders edit
   its role, its mark, its box and its caption. The Studio still shows it
   in the design view and the Preview. The request asked for "the option",
   so builder editing may be wanted in this work. Recommended: keep it
   withheld, and give builder editing a record of its own after this one
   merges. That keeps new scenarios for both builders, axe over each and
   parity in three languages out of this pull request.
