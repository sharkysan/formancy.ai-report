# 0148 — A page is written in another family or size by one press, its tables' columns fitted to what the renderer says their words need

- **Status:** accepted; adds to [0133](0133-the-studio-opens-on-the-parts-of-the-page-by-their-names-and-asks-each-what-an-office-would-change.md)'s
  questions, on [0043](0043-a-report-maps-its-font-tokens-to-fonts-the-host-approved-pinned-by-digest-and-the-renderer-embeds-them.md)'s
  font map and [0147](0147-all-text-of-a-report-prints-at-one-per-cent-of-its-sizes.md)'s per cent
- **Date:** 2026-12-30
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **What prints,** `apps/studio/src/faces/families.test.ts`: every starter through each family and
    size, there and back, each step rendered; and the invoice's own text in the family chosen, its slip
    in Liberation Sans, read from the PDF.
  - **What a column needs,** `packages/report-render-pdf/src/column-needs.test.ts`: a table whose columns
    are as wide as is said prints, and each of them a tenth of a point narrower is refused.
  - **The model,** `packages/report-builder-core/src/page-letters.test.ts`: which columns give and which
    take, one undo step, a refusal in words, no font left behind, and the very report it began with once
    each is chosen back.
  - **The Word file,** `packages/report-render-docx/src/fonts.test.ts`: a page in a serif is listed as one.
  - **The command,** `mapFont`, in report-core's `declarations.test.ts` and `registry.test.ts`.
  - **What somebody does,** `apps/studio/src/questions/whole-page.test.tsx`.
  - **The browser gate,** `apps/studio/scripts/gate-questions.mjs`: a page in the classic family and
    larger, both read from the PDF Chromium saves.

## Context

A firm wants its invoice to look like its letters, and older customers want it larger. The format could do
both: a report maps its `sans`, which text prints in that names no font, to fonts a host approved (0043),
and says in one number how large all its text prints (0147). Neither was in the first view.

One thing stood in the way. A word a table's column does not hold is refused, never broken and never cut.
At 110 per cent "Zwischensumme" no longer fits the column it just fitted, so the whole invoice was refused,
and whoever pressed "Larger" had touched no column. Three ways to widen the columns were tried on the
starters, on 30 December 2026. All of them as much wider left the description too narrow. The widths on the
print, times how much wider a family runs, grew with every change until a column that had been wide enough
was not. What was left was to ask.

## Decision

**"Whole page" is the first row of the list,** and asks two things: the family, each shown in itself, and
the size, of four, from 90 to 120 per cent. It is no part of the report, so nothing is selected while it is open.

**The renderer says how narrow each column may be:** `columnNeeds(document)`, the widest word of each
column in the face and size it prints in, measured by the very pass that would refuse it.

**The builder fits the table to that,** in the same undo step (`setPageLetters`): a column that holds its
words stays; one that does not takes what it lacks, from the columns that share the rest first and then from
those with some to spare; and where a table has no room for its words, nothing changes and the list says so.
It is fitted each time from the widths the report had before any of it, which the editor keeps while it is
open: whoever tries three and goes back to the first has the page they began with, to the width of every
column.
A host works out the report beforehand by `writtenSo`, asks the needs of that, and sends both.

**The families are the Studio's:** the renderer's own Roboto as "Modern", Liberation Sans as "Plain" and
Liberation Serif as "Classic". Their fonts go with the page as scripts, each loaded once it is asked for, as
its policy lets it fetch nothing. A family a page leaves takes its fonts along.

**A text's own size is said as it prints** (0145): 17.6 where its style says 16 and the page 110 per cent.

## Consequences

**What it costs.**

- Eight scripts of about half a megabyte each, four for a family, two of them for its sample. They load
  once "Whole page" is opened.
- What a column needs is asked of the rows on the page. A longer word in another month's data is refused
  then, as it would have been before.
- The widths a report had are not in the report: saved larger and opened again, it keeps the columns it was
  fitted with when its text is made smaller.
- A Word file names the family and holds no font. For a computer without it, it names Arial or Times New
  Roman, whose widths these fonts have, and what Word does with that no test here sees.
- Liberation Serif has smaller letters than Roboto at one size: "Classic" at 110 per cent is about as large as
  "Modern" at 100, to the eye. The fourth size is for that.
- A template whose `sans` is mapped to a firm's own font says "the template's own", and loses it by a press
  on another. Undo gives it back, and the row does not.
- An application of a host's own does not have this row. The Studio's first view is in no package.

**What it forecloses.** Columns that change by themselves at print.

## Alternatives considered

- **A typewriter family,** as the first sketch had. In Liberation Mono five of thirteen starters did not
  print before the columns were fitted, and few offices want their invoice so.
- **The renderer making room by itself.** Two renders of one report would have other columns by what is in
  them, and a refusal says something that a page quietly rearranged does not.
- **The needs reckoned from the print before,** times a factor for each family. It is what grew.
- **Free text for a font's name.** A name is no font: what prints is a file somebody approved.
