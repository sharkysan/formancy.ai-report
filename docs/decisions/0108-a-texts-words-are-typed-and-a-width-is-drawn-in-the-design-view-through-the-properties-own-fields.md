# 0108 — A text's words are typed, and a width is drawn, in the design view, through the properties' own fields

- **Status:** accepted; extended by [0118](0118-a-texts-words-and-the-values-among-them-are-typed-as-one-sentence-a-value-one-character-of-it.md), which makes the words opened on the page one field, its values among them
- **Date:** 2026-12-23
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **report-builder-core.**
    - `src/writing.test.ts`: the words of a text, a signing place, a chart
      and a column's heading opened as their fields, what prints data
      standing between them; refused, and said why, for what has none; in
      the language edited; and closed by another selection.
    - `src/widths.test.ts`: the edges of the selection alone, whose width
      each moves by where the column that fills the rest stands, each going
      where it is drawn; the page laid out so with the report as it was; the
      last width the report takes held; one undo step at the end.
    - `BUILDER_SCENARIOS`: a text opened with F2, written and undone, and a
      component with no words, run by the core and by each builder.
  - **Each builder,** `src/on-page.test.tsx` in React and
    `src/on-page.test.ts` in Angular: the double click, Ctrl+Enter, Escape,
    the words left for another control and for nothing, one refused, and a
    pointer's drag, let go of and given up.
  - **The browser gate,** `apps/studio/scripts/gate-on-page.mjs`, at every
    pass of the journey, in each builder: a real double click and a real
    mouse, axe over the open words and the edges, and each Download PDF and
    Download Word held to the document resolved under Node.

## Context

A designer's review of the Studio, whose points the owner approved, found the
page inert. A click on it selected, and everything else was done elsewhere: a
word was changed in the properties, a glance away from the line it stands on,
and a column was made wider by typing millimetres until it looked right.

## Decision

**What stands on the page is edited there, and by the fields the properties
have.**

- **Words.** A double click on a box, or F2 on its row, opens its words over
  it: a text's, a signing place's caption, a chart's title, a column's
  heading. What prints data stands between them as what it is, "[Customer]",
  and is not typed in. Anything else says that it has no words of its own.
- **Leaving writes,** as it does in the properties. Enter in a single line,
  or Ctrl+Enter, writes and closes; Escape gives back what the report holds.
  What is refused stays open, and says why.
- **Widths.** The selection's edges are drawn as lines a mouse takes hold
  of: a table's and a layout's columns, an image, a chart, a rectangle, a
  signing place and a code. While one is drawn the page is laid out as it
  would be and the width stands beside it, in half millimetres. The report
  changes once, as it is let go of.
- **An edge goes with the hand.** Past the column that fills the rest, a
  column made wider moves its left edge, so there the edge moves the width of
  the column after it. Of several columns that fill, the first is given a
  width by its edge; between that one and the last an edge would move by less
  than the hand, and there is none.
- **One way to write a property.** `property-edits.ts` is what the form, the
  words on the page and a drawn width all write through, so a value is read,
  rounded, translated, refused and undone by one rule wherever it came from.

An edge is no tab stop: the width's field is the keyboard's way to it, as the
place chooser is to a drag (formancy.ai 0046).

## Consequences

**What it buys.**
- **A word is changed where it is read,** and a column set by looking at it.
- **Nothing new can go wrong with a value.** The page has no rule of its own.

**What it costs.**
- **The words are not set as they print.** They are the editor's fields over
  a box whose size is a rule of thumb, wider than the box where they need to
  be. The design view is not the PDF, and does not begin to look like it.
- **A drawn width is what the design view shows, and not whether it prints.**
  A column narrower than a word it holds is drawn like any other; the
  Preview says so.
- **A run's subscript, a binding and an expression** are still the
  properties': the page has the words alone.
- **Heights are not drawn,** nor is a box moved by its edge.
- **A touch draws no edge.** It scrolls the page, as it does over a box, and
  the width's field is there.
- **A move of the mouse validates the report.** On 23 December 2026 it took
  0.9 to 4.7 ms over the starters, on an Intel i9-10900K under Node 26.15.1;
  a report near its bounds takes longer.

## Alternatives considered

- **The page itself editable, `contenteditable`.** A browser's editing makes
  markup, and a text here is runs; two builders would each have to turn one
  into the other, in every browser's own way.
- **The words set in the report's faces and sizes.** It would look like the
  print and not be it: the renderer breaks the lines.
- **A dialog.** It would cover the line a person is changing.
- **A width written on the way.** An undo step a pixel.
- **The columns beside a drawn one narrowed to make room.** Nobody asked
  their width to change; the one that fills the rest is there to give way.
