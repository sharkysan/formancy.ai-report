# 0121 — The lines a paragraph prints in are said without rendering, by the renderer's rule, and measured in a browser as the PDF is

- **Status:** accepted; extends [0005](0005-pdfmake-renders-reports-behind-one-adapter.md) (what the adapter knows of pdfmake's lines has an entry of its own) and [0043](0043-a-report-maps-its-font-tokens-to-fonts-the-host-approved-pinned-by-digest-and-the-renderer-embeds-them.md) (a host's face has its layout tables' records taken out, where they were given no length); extended by [0122](0122-a-render-says-where-each-paragraph-stands-and-how-it-is-set-and-hands-over-the-faces-it-prints-in.md) (what a page asks its lines with, said by the render); extended by [0123](0123-a-text-is-written-on-the-previews-paper-where-it-prints-in-the-lines-and-the-face-of-the-print.md) (what the lines are said for)
- **Date:** 2026-12-24
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **report-render-pdf, the rule,** `src/lines.test.ts`: every text pdfmake
    laid out -- a paragraph's, a cell's, a caption's, a page header's -- of
    the corpus's fixtures, of every starter in every language and of 400
    random paragraphs, broken where it broke it and each word where it placed
    it, to a millionth of a point; each piece named by its place in its run;
    and 80 paragraphs' lines read back from the PDF with PDF.js, their words
    and where each starts; and the linebreak it breaks by the one pdfmake
    resolves.
  - **The measure,** `src/lines-in-browsers.test.ts`, in Chromium, Firefox and
    WebKit: every width the rule asks for of those texts, in every face the
    renderer prints a report's text in and in a host's, the very number
    PDFKit gives, but for the two kinds of word named below.
  - `src/strip-layout.test.ts`: a face's directory without the layout tables,
    every other record as it was; and `src/host-fonts.test.ts`: a face whose
    header lies in its directory, read whole as it came, refused as
    `invalid-asset` as it would be embedded.
  - **The install gate:** the packed entry said a paragraph's lines under
    Node, its declarations read without the DOM's types, and was bundled for a
    browser without the renderer (`scripts/install-fixture/lines.ts`).
  - `scripts/workflows.test.mjs`: the job installs the browsers the suite
    launches.

## Context

A person is to write on the page itself. What they see while they type must
be the page that prints, and a browser does not give it: left to break a
paragraph, Chromium broke 48 of 360 random ones elsewhere than the PDF on
24 December 2026, since it breaks at other places and kerns across a space,
which pdfmake does not. A
line that moves when the file is opened is what the design view already is,
and says it is.

Rendering a PDF for every key takes longer than a key.

## Decision

**`@formancy/report-render-pdf/lines` says which lines a paragraph prints in
and where each word stands, without a renderer.**

- **`paragraphLines(runs, width, align, measure)`** is pdfmake 0.3.11's rule,
  written again in the order it is applied there (`lines.ts`): where a line
  may break, by linebreak, read across the runs; what a line takes; how a word
  wider than its line is cut; and where the line stands. It is written again
  because pdfmake exports none of it, and held to pdfmake's own lines by a
  test, not by reading.
- **It lives with the renderer,** the one package that knows pdfmake, in an
  entry of its own that loads neither pdfmake nor PDFKit. A builder is handed
  it by its host, as it is a customer's reader (0119).
- **`measureOnCanvas(context, faces)`** gives the width PDFKit gives. A width
  there is a whole number of the font's units, so the canvas is asked at a
  size at which a unit is a pixel, a half or a quarter of one, and its answer
  taken to the nearest unit. Three engines then answer one number, and no line
  is close enough to its edge to tell them apart. The parts a text is measured
  in are PDFKit's, each up to a space; a no-break space is measured alone,
  since WebKit kerns against it and the renderer's faces do not.
- **A host's face is the same bytes on both.** The renderer prints it without
  its layout tables (0043). It had set their recorded lengths to zero, which
  fontkit reads as no table and Chromium and Firefox refuse as no font. The
  records are taken out now, and `withoutLayoutTables` is exported beside.
  The renderer reads a face, and holds it to its bounds, after that and as it
  is embedded: a crafted font may keep a table in its own directory, which is
  other bytes once records are gone from it.
- **The three browsers run in the renderer's own suite,** not in a gate: what
  they are asked is one number a word, and the suite's report says so already.

## Consequences

**What it buys.**
- **A page can show the line that prints while it is typed.** Its lines are
  not close to the PDF's; they are the same sums.
- **A pdfmake release that breaks a line otherwise fails here,** by the text
  whose line moved.

**What it costs.**
- **pdfmake's rule stands twice.** A change of its release is made in
  `lines.ts` by hand, after the test says where.
- **linebreak is a dependency of its own,** at exactly 1.1.0, the release
  pdfmake 0.3.11 resolves; pdfmake asks for `^1.1.0`, so another could stand
  beside it in a host's install.
- **Two kinds of word are measured a few hundredths of their size wider** than
  they print, because fontkit kerns there and no browser does: one that goes
  from one script to another with no space between, and a capital before a
  soft hyphen. A line filled by one may break a word early on the page.
- **Safari is held by Playwright's WebKit** on Linux and Windows, not by a
  Mac, whose text is set by another engine.
- **Whoever runs the renderer's tests needs three browsers installed,** and
  its CI job fetches WebKit's system libraries, some 40 seconds with those
  apt kept, a few minutes without, and all of it in a release.
- **It says lines, not pages.** Where a paragraph stands down the page, how
  high its line is, a table's cells and what moves to the next page stay the
  PDF's to say.
- **It is another 9.6 kB,** minified and compressed, on a page that loads it,
  the break rules' data most of it. A paragraph of 50 words took 1 ms at the
  most and one of 1,000 words 4 to 13 ms, medians in the three browsers on an
  Intel i9-10900K on 24 December 2026.

## Alternatives considered

- **The browser's own lines, corrected where they differ.** One would have to
  know the right ones to see that they differ.
- **pdfmake's own classes imported.** `TextBreaker` and `Line` are no part of
  its API, and reading them loads the renderer into the page.
- **fontkit in the page.** It measures as PDFKit does because it is what
  PDFKit measures with, and the page would still draw by the browser's: its
  lines right, and its words where the browser puts them.
- **The rule in report-runtime,** below both engines, where a code's symbol
  is. A Word file's lines are Word's: the rule is this engine's alone.
- **A gate and a job of its own for the three browsers.** Another reader,
  another section of the report and another install, to ask what a test asks.
