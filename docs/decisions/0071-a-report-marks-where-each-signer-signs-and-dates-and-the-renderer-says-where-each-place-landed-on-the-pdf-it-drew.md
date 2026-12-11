# 0071 — A report marks where each signer signs and dates, and the renderer says where each place landed on the PDF it drew, read from the pages pdfmake drew and never from where its hook says a node starts

- **Status:** accepted. The user accepted every recommendation under
  *Left to the user* on 17 November 2026 ("do it, word first"): a place is
  withheld from both builders' palettes, and builder editing waits for a
  record of its own after this one merges. Numbered while 0067, 0068 and
  0069 were held by branches not yet merged; 0069 is held still, for a
  workbook's export. It extends
  [0003](0003-a-rendered-report-is-proved-on-the-pdf-it-produced.md),
  [0007](0007-a-report-definition-is-its-own-versioned-document.md),
  [0010](0010-the-runtime-resolves-a-report-into-a-renderer-neutral-document.md)
  and
  [0011](0011-report-render-pdf-draws-the-document-and-refuses-what-it-cannot.md).
  [0072](0072-a-final-render-and-the-places-it-reports-are-written-as-an-envelope-definition-for-a-signing-service-which-the-host-sends-with-its-own-account.md)
  writes of the places it reports the envelope a host sends for signing.
- **Date:** 2026-11-17
- **Deciders:** Daniel Bacher
- **Verified by:** written at design, before the code. Each test below is
  to be written first and watched failing. This list is then rewritten
  with what was seen, as 0066's is.
  - **The format.** report-spec's new `validate-signing-place.test.ts`,
    and a case for each new code in `validate.test.ts`:
    - A place's signer is a field key, and its mark is `signature` or
      `date`.
    - Its box is at least `MIN_SIGNING_PLACE` and within the printable
      width.
    - Its caption's runs are read as a caption's are.
    - A place in the page header, the page footer or page 1's own header
      is `misplaced-signing-place`.
    - One in a report that carries an e-invoice is
      `signing-place-in-e-invoice`.
    - A place past `MAX_SIGNING_PLACES` is `too-many`.
    - Its caption is among the words report-spec's walk gives a
      translation (0063, `translation.test.ts`).
  - **The core and the builders.**
    - report-core's `parts.test.ts`: its caption's readers in `READERS`.
    - builder-core's `palette.test.ts`: the kind withheld by `NOT_OFFERED`
      and refused as an insert, its default held to the validator.
    - builder-core's `geometry.test.ts`: its box and its rule drawn in the
      design view.
    - The outline's words for the kind, in the three languages the
      scenarios run in.
    - The builder scenarios still green in both builders.
  - **The runtime.** A new `lower-signing-place.test.ts`: a place resolved
    with its caption's runs, its signer named in a final render alone, and
    a preview's place naming none.
  - **pdfmake as it is.** report-render-pdf's `pdfmake.test.ts` gains two
    cases.
    - **The quirk this record does not rely on.** Inside an unbreakable
      block, every node reports the block's start. When the block moves to
      the next page, only a text line with an id is corrected, and that
      for its page alone.
    - **What this record does rely on.** The pages pdfmake hands PDFKit's
      document (`_pdfMakePages`) hold each vector where it is drawn, with
      its own properties kept, in a block moved whole as well.
  - **On the PDF (0003).** report-render-pdf's new
    `signing-places.test.ts`. Every place `renderPdfWithPlaces` reports is
    held to the PDF it returned by the corpus's new `check-places.ts`: its
    rule among the page's painted paths along the box's foot, from its
    left to its right, and its caption's run under it, each within 0.01
    pt. The cases:
    - a place on page 1;
    - a place pushed whole to the next page;
    - a place second in a keep-together block that moves;
    - a place in columns inside such a block;
    - a place after a table that runs over pages;
    - a place under page 1's own header (0060);
    - a place on a landscape page.
    And besides:
    - Each place carries the width and height of the page pdfmake drew it
      on, an A4 page upright and turned, held to that page's MediaBox read
      back by PDF.js.
    - A place wider than its column, and one taller than the body, are
      each `content-too-large`.
    - A preview reports none.
    - The PDF of `renderPdfWithPlaces` is equal byte for byte to
      `renderPdf`'s of the same document, and the digest it names is the
      SHA-256 of those bytes.
    - A resolved document that carries a place beside an e-invoice is
      refused by `pdfa-check.ts`.
    `check-places.test.ts` is watched failing with a box moved by one
    point. The corpus's `expectation` and `verify` gain the kind: its
    caption's words expected, and its room.
  - **The other writers.** Whichever of this record, 0068's Word writer
    and 0069's workbook merges second adds the refusal below with a test
    in that writer's suite.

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
  design view draws its box and its rule as it draws a rectangle, and the
  outline names the kind in every language the builders speak.

**The runtime** resolves it into a block of its own, with its caption's
runs. It names the block's signer in a final render alone, as it writes an
e-invoice in a final render alone (0027). A preview's place draws its rule
and its caption, and names no signer.

**The renderer** draws the block as one unbreakable stack: the box's room,
the rule, the caption.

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

**A writer that is not the PDF's refuses a place.** 0068's Word writer and
0069's workbook refuse a `signingPlace` block as `unsupported`, naming it,
until a record of their own decides how it prints. A place says where on a
PDF's page a signer signs, and a file whose pages its reader lays out has
no such place. Whichever of these records merges second adds that refusal,
since an exhaustive switch over the block kinds makes the gap a type
error.

**The Studio** shows the places in its Preview as the PDF draws them, and
nothing more.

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
- **The other writers refuse a place.** A report with a place has no Word
  file and no workbook until their records decide otherwise.
- **Merges in parallel.** 0067's starter, 0068's Word writer and 0069's
  workbook are other branches. Whichever lands second meets this record's
  block kind and the picker's order.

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
