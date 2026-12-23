# 0110 — An outline row shows its kind by the insert menu's icon, on one line, and the Preview says whether it is up to date

- **Status:** accepted
- **Date:** 2026-12-23
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **report-builder-core,** `src/outline.test.ts`: each row's icon by its
    kind, the kind in words where the label does not name it, and a title
    that holds a long text whole; `src/insert-menu.test.ts`: the menu's
    icons the outline's, and no two alike. The table of the icons does not
    compile without a kind the format gains.
  - **`BUILDER_SCENARIOS`:** a text's row described by its kind, run by the
    core and by each builder.
  - **The install gate,** `scripts/install-fixture/structure.ts`: every row
    and every item of the menu drawn with its icon, and every row with its
    title, in both packed builders.
  - **The browser gate,** `apps/studio/scripts/gate-interactions.mjs`: every
    row of the outline one line high, in both builders at every pass.
  - **The Studio,** `src/studio.test.tsx` and
    `src/preview/change-preview.test.tsx`: what the Preview's status says
    printed, refused, while an edit is on its way and once a render of one
    failed, and what Final is described by.

## Context

A row of the outline said what a component prints and seldom what it is. In
the order confirmation "Leistungen", a text, "Table (services)" and
"Leistung", a column of it, stood one under the other and read alike; only
the column was told apart, by a typewriter's letters. A label is cut at
forty characters, and the rest could be read nowhere but in the properties,
once the row was selected; in a narrow pane a row still broke onto a second
line, which read as a second row.

Beside it, the Preview's status said "Preview: printed.", which to a person
who has not read our documents says that something went to a printer. While
an edit was on its way it said "printed" too, of pages that no longer were
the report, and a refusal named the package that refused, which is ours to
know. A designer's review of the Studio, whose points the owner approved,
named the outline's rows and the status's words.

## Decision

**A row shows its kind, and the status says whether the pages are the
report as it stands.**

- **One icon a kind,** drawn by report-builder-core and given to both
  builders as the toolbar's are
  ([0103](0103-the-toolbar-stands-in-four-groups-the-core-decides-its-tools-icons-and-its-views-one-switch-that-says-which-panes-are-shown.md)):
  before each row of the outline, and before each item of the insert menu
  ([0109](0109-what-a-person-inserts-stands-in-a-menu-of-four-groups-behind-one-button-in-the-outline-panes-header.md)),
  where the kind's name beside it teaches it.
- **Who does not see it hears it.** A row whose label does not name its
  kind -- a text, a column, a signing place -- is described by it. The name
  stays the label, by which a row is found and spoken of.
- **A row is one line,** cut where the pane ends. Resting on it shows the
  whole of its words, after its kind.
- **The Preview says "up to date",** "rendering the latest edit…" while it is
  not, "not up to date" where that render failed, or "not printed" with how
  many problems, whichever package refused: the list under it holds each
  one's code and sentence.
- **Final keeps its name and says what it does:** a final render refuses data
  that lacks anything, where a preview prints it and says what it lacks.

## Consequences

**What it buys.**
- **The outline is read by shape as well as by word,** and a kind picked in
  the menu is known again in the tree.
- **A stale page is never called done.**

**What it costs.**
- **An icon is a picture to learn.** The menu is where it is taught, and the
  row's title is where it is looked up.
- **What a row's label cut is read by a pointer alone.** On a touch screen,
  and by a keyboard, it is read in the properties, as before.
- **A row takes 22 pixels more of a narrow pane for its icon,** so a long
  text is cut a few letters sooner.
- **The status no longer says which package refused.** The code in the list
  does, to who knows them.

## Alternatives considered

- **The kind in words on every row.** "Text: Offerte" on row after row puts
  the same word in front of the one that differs, and changes the name every
  test, message and screen reader finds a row by.
- **Longer labels.** The label is also an accessible name and part of every
  message about a component; a paragraph is neither.
- **Scrolling the Preview's pages as one.** The review asked for it, and it
  was there: every page stands on the paper, one under another, and Next page
  goes on from the one in view.
- **"Final render" as the switch's name.** The product pages name the switch
  in four languages, and it is what it does that was unclear.
