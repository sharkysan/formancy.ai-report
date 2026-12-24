# 0122 — A render says where each paragraph stands and how it is set, and hands over the faces it prints in

- **Status:** accepted; extends [0102](0102-a-click-on-the-previews-paper-selects-what-printed-there-and-the-paper-outlines-the-selection-where-the-renderer-says-each-component-landed.md) (what is read of the pages beside each component's box) and [0121](0121-the-lines-a-paragraph-prints-in-are-said-without-rendering-by-the-renderers-rule-and-measured-in-a-browser-as-the-pdf-is.md) (the width, the runs and the faces its lines are asked with); extended by [0123](0123-a-text-is-written-on-the-previews-paper-where-it-prints-in-the-lines-and-the-face-of-the-print.md) (what the places and the faces are said for)
- **Date:** 2026-12-24
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **report-render-pdf,** `src/texts.test.ts`: over the corpus's fixtures and
    every starter in every language, each paragraph's words, broken by 0121's
    rule in the width said and measured in the bytes handed over, stand on the
    PDF where PDF.js reads them, at the start and on the baseline said; a text
    that runs on to the next page; each run's face, size, colour and place off
    the line; the browser's entry the same, in the same bytes; nothing of a
    table or of the runtime's own words; and a run drawn nowhere refused.
  - `src/pdfmake.test.ts`: what is read of a line and a word is what pdfmake
    0.3.11 writes there.
  - `src/boxes-drawn.test.ts`: the PDF is still, byte for byte, the one
    `renderPdf` draws.
  - **The install gate,** `scripts/install-fixture/boxes.ts`: the packed
    renderer's.

## Context

A person is to write on the Preview's page (0121). For that the page has to
set a text again in the browser: in the same place, across the same width, in
the same face. A component's box does not say it. It is drawn around the ink,
so it ends where the longest line does and not where a line may; and the size a
report leaves out, its colour and what "bold" is are the renderer's to know.

## Decision

**`renderPdfWithBoxes` gives, beside the boxes, `texts` and `faces`.**

- **A text is one paragraph on one page:** a text's words or a signing place's
  caption. It has its left edge and the width a line may take, how it is
  aligned, each line's top, height and baseline, and how many of its lines
  stand on pages before.
- **Each of its runs says how it prints:** the face, the size as it prints, the
  colour, and whether it is set below or above the line. The words are not
  repeated: they are the document's.
- **A face is its bytes,** the ones the PDF embeds a subset of, under its
  PostScript name, which no two faces of a render share (0043). A page loads
  them as they are, Roboto and a host's font alike, and need not know which
  file is which, nor that a host's prints without its layout tables.
- **All of it is read** from the pages pdfmake drew, as a box is, and nothing is
  worked out a second time. A run of which no word was drawn is refused, since
  every run after it would be said in another's face.

## Consequences

**What it buys.**
- **A page can lay a person's words over the print,** letter on letter, for any
  report and any font a host brought.
- **Nothing more to load:** the faces are in the page already, which printed
  with them.

**What it costs.**
- **More of pdfmake's insides are read:** a line's width and height, a word's
  face, and the bytes fontkit keeps of it. An upgrade that moves one fails
  `pdfmake.test.ts` first.
- **A face's bytes are the renderer's own, not a copy.** Whoever writes into
  them changes what the next page of the same render measures by.
- **A font a host brought reaches whatever page asks for it,** whole. It was in
  that page before, since the page printed with it; it is easier to take now.
- **Only paragraphs.** A table's cells, its headings, a chart's words and the
  QR-bill's slip are not said.

## Alternatives considered

- **The page reads PDF.js's text layer.** It has each run's place, and neither
  the width a line may take nor the face to set a new word in.
- **The Studio works it out of the report.** It would be the renderer a second
  time: page regions, columns, frames and what is kept together.
- **A call of its own beside `renderPdfWithBoxes`.** The one page that asks for
  the one asks for the other, of the same render.
