# 0145 — How one text is written is asked under its words, and changes that text alone

- **Status:** accepted; adds to [0133](0133-the-studio-opens-on-the-parts-of-the-page-by-their-names-and-asks-each-what-an-office-would-change.md)'s
  questions and to the bar of [0136](0136-the-page-is-worked-on-where-it-is-printed-in-blocks-a-reader-sees-with-the-same-acts-in-the-list-beside-it.md)
- **Date:** 2026-12-30
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **The model,** `packages/report-builder-core/src/page-font.test.ts`: one text changed and no other
    that had its style, whatever wears it; a style made where none says the same, shared where one
    does, and gone with the last text that wore it; a size out of bounds refused; one undo step each.
  - **What prints,** `apps/studio/src/preview/printed-font.test.ts`: a title made larger, slanted and
    coloured, on the PDF and in the Word file, each held whole by the corpus's checks, and every other
    text the size it was.
  - **What somebody does,** `apps/studio/src/questions/font.test.tsx`: a press at a time, a size typed,
    the keys, the browser's own chooser twice in a row, all lines at once; the bar on the page where
    the hand is, press after press.
  - **The colours,** `apps/studio/src/questions/colours.test.ts`.
  - **The browser gate,** `apps/studio/scripts/gate-questions.mjs`: the invoice's title pressed larger on
    the page twice in a row and coloured in the list, its size read from the PDF Chromium saves.

## Context

The Studio's first view asked what a text says and where it stands, and not how it is written. Whoever
wanted a larger title went to the builder, found no size at the text there either, but a style with a
name, and with the style changed every text that wears it. On the invoice "small" is the sender's line
and the page's foot.

The format has styles and no look of a single text, and that stays: a report whose texts each carry a
look of their own is one nobody can change as a whole.

## Decision

**Under the words of a text stands how it is written:** its size, bold, italic and its colour. A press
goes through the sizes a word processor offers; any other from 4 to 96 is typed, with a point or a
comma. Ctrl+B and Ctrl+I do what they do everywhere. On the page, the bar at the open part has smaller,
larger and bold.

**What is changed is that text.** `setFont` in report-builder-core gives it a style nobody else has:
its own, where no other component wears that; else one of the report's that says the same; else a new
one, named after the one it had. A style made so goes when its text goes back. One a template declares
stays, worn or not. Nobody is told of a style.

**Where a part has several texts, it says that this is one line's,** and one press gives the others the
same (`copyFont`). An address of three lines is one thing to whoever makes it larger.

**The colours are few and in one place:** black, a grey, those of the mark where it is an SVG, a red,
then what the page has already. Any other is the browser's own chooser. A colour with less than 4.5 to
1 against white is said to be hard to read, and is taken.

**The bar stays where it is while a hand is on it.** The text grows under it and it would go along, so
that the next press fell on the paper and closed the part. While the page is printed anew, the bar takes
these presses, and lets no other through.

## Consequences

**What it costs.**

- A report whose texts were changed one by one has a style for each look somebody gave one. In the
  builder they stand among the template's own, under names like `title-22`.
- A template's style changed later no longer reaches a text that was given one of its own.
- The colours of a mark that is a PNG or a JPEG are not offered: they are read from the drawing's own
  text, and a picture's pixels are not read.
- Bold is the face the page's font has for it. In the font this repository embeds that is a medium one,
  which on a small text is a small difference.
- The words of a table, its head, groups and totals, are not asked about here, nor the family.

**What it forecloses.** A look that is a text's own in the format, beside its style.

## Alternatives considered

- **The style changed, with a list of the texts that change along.** It is what a designer wants. In an
  office it was one press for a title and a surprise at the page's foot. The builder has it.
- **A size, a colour and a weight on the component,** beside `style`. Two places that say how a text is
  written, in every validator, engine and builder, and a report that refuses to be restyled as a whole.
- **Every colour of the wheel at once.** Most look for the firm's own, which nobody knows the number of.
- **A pale colour refused.** A template may have a line that is meant to be faint.
