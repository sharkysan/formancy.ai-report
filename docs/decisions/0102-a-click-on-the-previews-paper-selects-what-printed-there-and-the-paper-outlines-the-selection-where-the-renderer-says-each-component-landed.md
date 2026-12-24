# 0102 — A click on the Preview's paper selects what printed there, and the paper outlines the selection, where the renderer says each component landed

- **Status:** accepted when its pull request merges. Built on the owner's
  go of 21 December 2026 for the first of seven points a design review of
  the builders and the Studio raised -- a person designs blind, and a
  click on the Preview should select what it lands on -- and on the
  owner's decision of the same day that what is selected is marked
  visibly on the Preview's paper. Numbered while 0100 was held by a
  branch not yet merged. It narrows
  [0029](0029-the-preview-stands-in-the-design-views-place-where-it-does-not-fit-beside-the-builder.md),
  under which nothing of the room's reached the paper: one thing does
  now, the selection's mark, over the drawing and never in it. It reads
  where something landed as
  [0071](0071-a-report-marks-where-each-signer-signs-and-dates-and-the-renderer-says-where-each-place-landed-on-the-pdf-it-drew.md)
  reads a signing place, from the pages pdfmake drew, and extends
  [0010](0010-the-runtime-resolves-a-report-into-a-renderer-neutral-document.md)'s
  document by the id of the component each block prints;
  extended by [0122](0122-a-render-says-where-each-paragraph-stands-and-how-it-is-set-and-hands-over-the-faces-it-prints-in.md) (each paragraph said beside the boxes); extended by [0123](0123-a-text-is-written-on-the-previews-paper-where-it-prints-in-the-lines-and-the-face-of-the-print.md) (a double click writes there what a click selects)
- **Date:** 2026-12-22
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **The runtime.** `packages/report-runtime/src/lower.test.ts`: every
    block names the component it was resolved from, in the page header,
    the body and the page footer, inside a section and the kept block in
    it, and an image by its component and never its asset; every other
    case of the file states each block's id among its properties.
    `src/lower-table.test.ts`: a table's columns name the report's columns
    they print.
  - **The renderer.** `packages/report-render-pdf/src/boxes.test.ts`:
    `markBoxes` gives every run, image, SVG and vector the subjects whose
    nodes enclose it, the innermost first, at any depth, through a
    stack, columns and a table's body, a run of a string among them, and
    changes nothing no subject encloses; `readBoxes` reports a box for
    each subject on each page it drew on -- words across two lines one
    box, an image by the box it covers, an SVG, a rectangle, a polyline,
    and a line and an ellipse with half their stroke -- by page, depth,
    top and left, and refuses as `unsupported` an item placed at no
    number and a marked item it cannot measure; either entry refuses a
    render asked for its boxes whose pages pdfmake handed over none of,
    and draws one asked for none as ever; `boxAt` takes the smallest box
    that holds a point, of two as large the deeper, on its page, within
    the play asked for, a box the play alone reaches only inside the
    innermost box that holds the point itself, never beside it, and one
    whose edge, added back, is a rounding error past that box's taken as
    inside it. `src/boxes-drawn.test.ts`: over every document
    of the corpus, its page regions' blocks named where it names none,
    the PDF `renderPdfWithBoxes` returns is the very bytes `renderPdf`
    draws of the document as written, and every run PDF.js reads is in a
    box on its page; a document refused is refused the same way. Over
    every starter and sample, resolved by the runtime as the Preview
    resolves it, in preview and in final mode, the same, and the words
    the runtime writes of its own, a preview's label and a copy's, in no
    box. And on documents whose every paragraph prints words no other
    does, the box a click at a run's middle selects is the component
    that printed it: inside a kept block in a framed section, in a block
    moved whole to the next page, a section with no frame, nested in
    another, found around its blocks one level out, in the page header of every page, a
    table's cell and its header's title by its column, and the QR-bill's
    slip. `src/pdfmake.test.ts`: pdfmake 0.3.11
    copies a run's own property onto every word it breaks it into, keeps
    it on a line moved whole and on a table's header repeated on the next
    page, and keeps an image's and an SVG's on its item.
  - **The corpus.** `packages/report-corpus/src/check-boxes.test.ts`:
    `boxProblems` holds every run in a box on its page, finds one in none
    and one whose box is on another page, takes a middle within
    `BOX_TOLERANCE` and not past it, finds a box past the last page, of a
    negative size or past its paper, and holds a run of the runtime's own
    words in no box, finding one inside one.
  - **The Studio.** `apps/studio/src/preview/pdf-view.test.tsx`: a click
    tells of the innermost component, column or slip it lands on, of
    nothing on paper nothing printed on or on another page, of a box a
    few pixels beside it, and of nothing where it ends a selection of the
    page's text; what the builder has selected is outlined where it
    landed, on every page, a component as itself and not as its column,
    and nothing for no selection or the e-invoice; the marks and the
    picks are by the boxes of the PDF on the paper, not of a newer one
    still opening. `src/preview/click-select.test.tsx`: on the invoice,
    drawn by the real pipeline, a click selects in the builder the
    innermost component, a table's column and the QR-bill, each
    outlined, a row selected by the editor outlined too, and a click on a
    component no outline holds selects nothing. `src/styles.test.tsx`:
    the mark's one rule declares where it lies, its outline, its wash and
    no pointer events, and nothing else; no rule of the room's reaches
    it, beside the builder or in its middle.
  - **The browser gate,** `apps/studio/scripts/gate-preview-select.mjs`,
    in each builder, at every pass of the journey: a real pointer's click
    on the invoice's page 1 at the middle of the box the renderer under
    Node reports for the innermost component, a table's column and the
    QR-bill's slip selects each one's outline row and outlines it on the
    paper there, within a pixel; a row selected in the outline is
    outlined there too. `gate-page.mjs`'s `rulesOnThePaper` admits the
    mark's rule as the paper's own.
  - **The install gate,** `scripts/install-fixture/boxes.ts`: under Node,
    from the packed packages, a letter's final render drawn through
    `renderPdfWithBoxes` is the bytes `renderPdf` draws, its heading one
    subject inside its section, `boxAt` selecting the heading at its
    middle and nothing in the page's corner.
  - **Each watched failing.** The corpus's documents first failed where
    a table's cells were marked, `table-rules.ts`'s `printing` reading a
    marked cell's text as a string, until it read either form; the
    starters' case on the labels the runtime writes of its own, in no
    box, until those words were held apart, and again, with them matched
    as parts of a run, on a component's word found inside the XRechnung's
    label, until a run was matched whole. `boxes.test.ts` against a depth
    counted otherwise, a tie given to the shallower box and a run of a
    string left unmarked, each failing; `check-boxes.test.ts` against a
    check that holds no run as the runtime's own; `pdf-view.test.tsx`
    against a click that ends a text selection taken as a pick, against
    no play around a box, and against marks and picks by the newest
    render's boxes rather than the paper's, each failing;
    `click-select.test.tsx` against a slip's click that selects
    nothing.

## Context

A person designs a report in the design view, which says by its name
that it is not the PDF, and reads the PDF in the Studio's Preview, which
is: PDF.js's drawing of the bytes the renderer wrote (0011, 0029). To
change what they read there they had to find it again in the outline or
in the design view. A click on the Preview did nothing; the paper was
the document's, and nothing knew which component had printed a line.

Nothing could have known. The runtime resolves a report into blocks that
named no component (0010), and where a block lands is the renderer's:
pdfmake breaks its lines, moves a kept block whole to the next page and
repeats a table's header. Its own hook says where a node starts, and
inside a block it keeps together it says, for every node, where the block
started on the page before, correcting the page of a text line with an
id alone and never its top (`pdfmake.test.ts`, 0071). A signing place is
read for that reason from the pages pdfmake hands PDFKit's document,
`_pdfMakePages`, each vector marked with the place's index (0071).

## Decision

**The runtime's document names what printed each block, the renderer says
where each landed, and the Studio's Preview selects by it and outlines the
selection.**

- **The runtime.** Every block the runtime resolves carries `id`, the
  component it was resolved from, set once where every kind is lowered
  (`lower.ts`'s `blockOf`), and every table column the report's column it
  prints. A block the runtime writes of its own, a preview's label or a
  copy's (0038, 0077), names none.
- **The renderer.** `renderPdfWithBoxes`, in both entries beside
  `renderPdf` and `renderPdfWithPlaces`, is the same render, its PDF the
  one `renderPdf` draws, and returns with it, for each component, each
  table column and the QR-bill's slip, every page it drew on and the box
  around what it drew there, in points from the page's top-left corner,
  and how many subjects enclose it (`DrawnBox`). As the definition is
  built, the node that draws a block carries its subject (`content.ts`),
  and after it every section with no frame it stands in, which prints
  nothing of its own and flows as its blocks, so that such a section is
  found around them; a table's cell carries its column too (`table.ts`)
  and the slip its part (`definition.ts`); asked for boxes, the final pass's definition is
  walked once (`boxes.ts`'s `markBoxes`), and every word, image, SVG and
  vector is given the subjects whose nodes enclose it -- a word through
  its run, whose own properties pdfmake copies onto every word it breaks
  it into, an image, an SVG and a vector on itself, which pdfmake copies
  wherever it moves it. Once the PDF is written, the pages are read
  (`readBoxes`): a subject's box on a page is the smallest rectangle
  around everything it and the subjects inside it drew there. An item it
  cannot measure is refused as `unsupported`, never reported at a guess.
  `boxAt`, exported from both entries, is the one rule a click is chosen
  by: the smallest box that holds the point, of two as large the deeper,
  and a box the play alone reaches only where it lies inside the
  innermost box that holds the point itself.
- **The Studio.** The Preview draws every render with
  `renderPdfWithBoxes` (`preview/pipeline.ts`). A click on a page of the
  paper is measured in points at the zoom the page is drawn at and
  handed to `boxAt` with four pixels of play, so that a rule a point
  thick, under half a pixel high at fit width on a phone, is still hit;
  what it finds is looked up in the outline the editor shows now and
  selected there, as its outline row selects it, and the keyboard stays
  on the paper. A click that ends a selection of the page's text is the
  text's. What the builder has selected, from the paper, the outline or
  the design view, is outlined on every page it landed on, by the boxes
  of the PDF on the paper and not of a newer one PDF.js is still
  opening (`preview/pdf-view.tsx`).
- **The mark.** The one thing of the room's on the paper: `.paper-mark`,
  the room's violet, what the person acts on, outlined a pixel outside
  the box, its corners eased, over the wash the design view gives a
  selected box, multiplied with the page as a highlighter is, so that it
  hides no ink, the next line's either, which at fit width in a window
  390 pixels wide was seen drawn a pixel or two from the box -- the page a
  group of its own, so that a ring past the paper's edge, around the
  slip, stays violet over the bench -- under the text layer so the text
  is still selected and found, and taking no click. It lies over
  PDF.js's drawing and is never in the PDF: Download PDF, XML and Word
  are the render's bytes as before. 0029's rule, that no rule of the
  room's reaches the paper but the workbench's inert `.wb *`, holds for
  everything else.

## Consequences

**What it buys.** A person reads the PDF and clicks what they want to
change: the paragraph, a table's column by any of its cells, the
QR-bill's slip, and the builder's properties are that component's. A
component selected anywhere is outlined where it printed, on every page,
so the PDF answers "where is this" as the design view does. A host gets
the same account (`renderPdfWithBoxes`), from the pages drawn, to build a
viewer of its own on.

**What it costs.**

- **What pdfmake draws on its own carries no mark.** A table's rules and
  fills, a framed section's frame, fill and padding are drawn by pdfmake
  without the subject: a click on a section's padding outside what it
  holds selects what encloses it, or nothing, and a section's mark is
  around its content, not its frame.
- **What draws nothing has no box.** An empty paragraph, a spacer and a
  page break are not found by a click, and a selected one is outlined
  nowhere; the outline still selects them.
- **The runtime's own labels select nothing,** a preview's and a copy's,
  which no component prints.
- **A component a held change adds selects nothing.** The Preview of a
  change under review (0095) prints components the outline does not hold
  yet; a click on one selects nothing, and the selection stays.
- **No keyboard path on the paper.** The click is a pointer's way; the
  keyboard's is the outline, as it was, and a screen reader hears nothing
  of a click, whose result the outline's selected row says. Nothing on
  the paper says it can be clicked, and no outline shows on hover.
- **The paper is not scrolled to a selection.** 0090 says nothing moves
  the paper but the person; a component selected in the outline on a
  page out of sight is outlined there, out of sight.
- **The Preview depends on more of pdfmake's insides.** Beside
  `_pdfMakePages`, which 0071 depends on, a run's own properties copied
  onto each word, a line copied with its words and an image's and an
  SVG's properties kept on their items, each pinned by `pdfmake.test.ts`.
  A pdfmake that changes one fails that test; a release that stopped
  handing the pages over would leave every Preview refused as
  `unsupported`, not printed without boxes.
- **Every Preview render is marked and read.** Measured on 22 December
  2026 on an Intel Core i9-10900K under Node 24, the median of seven
  renders of each starter, a Studio suite running beside: the invoice
  464 ms with `renderPdf` and 341 ms with `renderPdfWithBoxes`, the
  sales report 235 and 224 ms, the flat handover 154 and 147 ms -- no
  cost beyond the spread between runs.
- **The paper is no longer the document's alone.** A picture of the
  Preview with something selected shows the mark, which no PDF holds.

## Alternatives considered

- **(a) pdfmake's hook.** `pageBreakBefore` hands every node its
  `startPosition`, and inside a kept block it says where the block
  started, on the page before (0071's finding): a click on a kept block
  moved whole would select by where it was not drawn.
- **(b) The text layer.** Find the component whose words PDF.js read
  where the click landed. Two components that print the same words, a
  heading and a cell, are one guess, and an image, a rule, a chart's
  marks and a QR code have no words.
- **(c) A link or a marked-content tag per component in the PDF,** read
  back by PDF.js. The PDF would no longer be the one a host prints:
  Download PDF would carry what no render of a host does, and a PDF/A's
  structure would change with it.
- **(d) A second layout in the Studio** from the resolved document. Two
  layouts that may disagree, the second unproved on the PDF (0003).
- **(e) Draw the selection into the PDF.** A render per selection, and a
  PDF that is not the report's.
- **(f) Keep the paper the document's alone,** as 0029 had it, and say
  the selection only in the builder. The owner decided otherwise: a
  person reads the PDF, and the mark is where they look.
- **(g) Arrow keys between the boxes on the paper.** Left for later: the
  outline is the keyboard's way and says what is selected.
- **(h) Scroll the paper to a selection made elsewhere.** 0090's rule
  that nothing moves the paper but the person stands.
- **(i) The play around every box alike,** the smallest box within it
  taken. At fit width in a window 320 pixels wide, a line of the
  invoice's address is drawn five pixels high, and four pixels of play
  are most of the next one: the browser gate, run there before this
  record was merged, found a click on the customer's name selecting the
  street under it, a little shorter. The play is for a click that just
  misses something thin, so it reaches only inside what the point is
  on.
