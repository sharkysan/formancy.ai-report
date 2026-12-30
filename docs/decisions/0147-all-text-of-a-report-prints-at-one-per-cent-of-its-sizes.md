# 0147 — All text of a report prints at one per cent of its sizes, a number of its page

- **Status:** accepted; adds an optional property to the draft format
  ([0007](0007-a-report-definition-is-its-own-versioned-document.md)), and takes the default sizes both
  engines stated, [0068](0068-a-report-is-written-as-a-word-file-by-a-writer-of-its-own-and-what-belongs-to-its-pdf-is-refused.md),
  into it
- **Date:** 2026-12-30
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **The format,** `packages/report-spec/src/validate-text-percent.test.ts`: a whole number from
    `MIN_TEXT_PERCENT` to `MAX_TEXT_PERCENT`, part of the report's hash, and refused where a style would
    print smaller or larger than text may.
  - **The runtime,** `packages/report-runtime/src/text-percent.test.ts`: every size in the document is the
    one that prints, a text's, a cell's, a section's inside it; and a report without the number gives the
    document it gave.
  - **What prints,** `packages/report-render-docx/src/text-percent.test.ts`: three starters larger and
    smaller, each run of the PDF at its per cent of what it was, the QR-bill's slip as it was, and the PDF
    and the Word file of those without one held whole by the corpus's checks.
  - **The builder,** `properties.test.ts` and `geometry.test.ts` of report-builder-core.

## Context

An invoice in 10 points is small for somebody who reads it at a kitchen table, and large for a list with
twelve columns. A report had no size of its own: each style says one, and what names none prints in the
engine's, 10 points for a paragraph, 9 in a table and 8 in a chart. To have all of it a little larger, every
style was changed, and each text and table without one was given one.

The engine's three sizes were stated twice, in the PDF renderer and in the Word writer, and a third time in
the design view, where a table was drawn as if it were in 10.

## Decision

**`page.textPercent` is how large all text prints,** in per cent of the size its style names, or of its
kind's own: a whole number from 50 to 200, and absent, 100. A title and the small print go along. What is
not the report's to size stays: a QR-bill's slip, which SIX sets, the caption of an EPC code, and the label
on a preview and a copy.

**The runtime resolves it.** Every size in the document it hands on is the one that prints, so an engine
knows of no per cent, and neither does whoever writes another engine. Sizes are kept to the hundredth of a
point, as lengths are.

**The sizes of text that names none are the format's,** `DEFAULT_TEXT_SIZES`, read by both engines and the
design view.

**A style that would print below 4 or above 96 points is refused,** at the number, naming the style.

It is set by `setPage`, and in either builder by a field of the report's own properties.

## Consequences

**What it costs.**

- **Only text grows.** The widths of a table's columns, a picture, a line and the space between two parts
  are the report's lengths and stay. A word its column no longer holds is refused, as ever: the quotation
  and the invoice do not print at 110 until their first column is wider.
- A builder shows a style's own size, 16, where 17.6 prints.
- A release before this one refuses a report that carries the number.
- A line of text may be a line more, and a page a page more.

**What it forecloses.** Another scale of a report's text, by a region or by a language.

## Alternatives considered

- **Every style written anew,** by whoever makes the page larger. It needs a style for each text and table
  that has none, and going back is another round of rounding.
- **A size of the page's own for text that names none,** 11 for 10. A table's 9 and a chart's 8 would be two
  more, and a title stays where it was.
- **`textSize: 'small' | 'normal' | 'large'`.** An application would want the step between.
- **The columns as much wider with it.** Measured on the quotation at 110: the columns with a width of their
  own took so much that the description's was too narrow for a word. Which of them needs more is known from
  what they print, and not from the format.
