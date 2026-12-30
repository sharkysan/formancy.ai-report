# 0143 — A press on a download saves the print of what is written

- **Status:** accepted; ends a cost of [0065](0065-the-xrechnung-is-a-starter-beside-the-e-invoice-and-a-final-render-of-either-offers-its-xml-beside-its-pdf.md),
  *A download behind an edit*
- **Date:** 2026-12-30
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **The Studio,** `src/preview/save-link.test.tsx`: a press saves what is printed; one made while a
    print is on its way waits for it and saves that one, once; one that comes before the page has
    drawn that a print is on its way waits too; and one whose print came to nothing is forgotten.
    `src/preview/pdf-view.test.tsx`: the PDF, the XML and the Word file alike. Watched failing with
    the plain links, which saved the print before.
  - **The browser gate,** `apps/studio/scripts/gate-questions.mjs`: words typed in a part, Download
    PDF pressed at once, and the words in the file Chromium saved.
  - **The demo,** `apps/demo/src/demo.test.tsx`: a quantity typed and the PDF asked for straight
    away; and none saved where the database did not take the quantity.

## Context

Somebody writes a new payment term and presses Download PDF. That press takes the words from the
field, since they are taken as the field is left. The link was a plain one to the last print, so the
file held the old term. Nothing said so, and a second press three seconds later held the new one.

0065 had it among its costs, and called the paper's busy state the only sign. A reviewer of a post
about Report met it on the live page on 30 December 2026, four times out of four. It was reproduced
the same day in Chromium, in the list, on the page and in the builder. For an XRechnung the older
XML is the invoice.

## Decision

**A press on a download is kept until what it saves is the print of the report as it stands.** Where
nothing is on its way, that is at once. Otherwise the link says that it is busy, and the file is saved
when the print is on the paper.

**It is decided a moment after the press,** once what the press took from the field is drawn. Asked at
the press itself, the page may not know yet that a print is on its way.

**A report that came to no print takes the press with it.** The Preview says why it does not print.
Kept, the press would save a file much later, when nobody asks for it any more.

`SaveLink` is that link, in the Studio and in the firm's demo.

## Consequences

**What it costs.**

- After an edit the file comes when the page is printed anew, about a second later.
- The browser's own "Save link as" still takes the print on the paper, and so does a link dragged away.
- A host that offers its own download beside a builder has the same fault to mend: nothing in the
  packages offers one.

**What it forecloses.** A plain link to a print anywhere an edit may be on its way.

## Alternatives considered

- **The link taken away while a print is on its way.** It goes under the hand that presses it, and the
  press is lost.
- **Printing at once as a field is left.** It shortens the time in which the fault happens, and leaves it.
- **A word beside the link that a newer print is coming.** The person pressed to have the file, and
  would have to press again.
