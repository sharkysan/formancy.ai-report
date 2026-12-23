# 0109 — What a person inserts stands in a menu of four groups, behind one button in the outline pane's header

- **Status:** accepted
- **Date:** 2026-12-23
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **report-builder-core,** `src/insert-menu.test.ts`: every kind the format
    has in one group and once, the groups named in every language; the menu
    closed by a place chosen, a drop, a drag let go of and another
    selection, and open while an image is added. The table of the groups
    does not compile without a kind the format gains.
  - **`BUILDER_SCENARIOS`:** every scenario that inserts opens the menu
    first, run by the core and by each builder.
  - **Each builder,** `keyboard.test` and `pointer.test`: the menu walked
    with the arrows, given back on Escape, closed as the keyboard leaves it,
    and dragged out of.
  - **The install gate,** `scripts/install-fixture/structure.ts`, on both
    packed builders with the menu open.
  - **The browser gate,** `apps/studio/scripts/gate-interactions.mjs`: a real
    pointer drags an item onto a row the menu stood over, at every pass of
    the journey, and axe finds nothing on the open menu; and
    `gate-parity.mjs` compares the two builders' trees with it open.

## Context

The palette stood above the outline, a tile for each of the format's
fourteen kinds and one more to add an image, in the format's own order. Since
[0106](0106-the-data-a-report-reads-is-a-pane-of-its-fields-and-one-placed-is-a-text-an-image-or-a-column-that-prints-it.md)
the outline shares its column with the data, and the tiles took most of what
was left: of the invoice's outline, before it was scrolled, no row was in
view in a window of 1366 by 768, two in one of 1440 by 900 and seven in one of
1920 by 1080, counted in Chromium on 23 December 2026. A person inserts
something now and then, and reads the outline
all the time. A designer's review of the Studio, whose points the owner
approved, asked for a menu with groups.

## Decision

**One button, Insert, in the outline pane's header, opens a menu of the kinds
in four groups by what a person is after.**

- **Text and images:** Text, Image and, where the host keeps images, Add
  image…. **Data:** Table, Chart. **Layout:** Columns, Section, Keep
  together, Line, Rectangle, Spacer, Page break. **Codes and signatures:** QR
  code, EPC payment code, Signing place.
- **It is a menu, as a screen reader knows one:** `menu`, `group` and
  `menuitem`, one stop for the keyboard, walked with the arrows, given back
  to its button by Escape.
- **What it does is what the tiles did.** An item opens the place chooser, or
  is dragged; one the report cannot hold yet stays, and says what to declare
  first.
- **It gets out of the way.** It closes as a place is asked for, as something
  is dropped or let go of, and as the keyboard goes elsewhere. Adding an
  image leaves it open, since the next thing a person wants of it is Image.
- **Dragged out of, it stays on the page** and lets the pointer through to
  the rows under it: a browser ends a drag whose source is taken away.

Which group a kind stands in, and whether the menu is open, are the editor's,
so both builders draw one menu and a switch between them keeps it.

## Consequences

**What it buys.**
- **The outline has its pane.** In the same three windows, nine, twelve and
  thirteen rows are in view.
- **A kind is found by its purpose,** and one the format gains needs a group
  before it compiles.

**What it costs.**
- **An insert is one press more.**
- **What there is to insert is seen only once the menu is open.**
- **It stands over the outline while it is open.** A row cannot be read while
  the kind to put beside it is chosen.
- **Focus after Cancel is on Insert,** not on the kind: its item went with
  the menu.
- **A builder of a host's own finds the kinds in `insert`,** grouped, or in
  `palette`, as before, and gives its menu an element to float in.

## Alternatives considered

- **The tiles in groups, always there.** The headings would have made the
  palette longer still.
- **A section that folds.** Open, it pushes the outline down under the hand;
  shut, it is a row that says less than a button.
- **In the toolbar.** The bar's four groups act on what is there
  ([0103](0103-the-toolbar-stands-in-four-groups-the-core-decides-its-tools-icons-and-its-views-one-switch-that-says-which-panes-are-shown.md)),
  and an insert lands in the outline, which is where a person looks for it.
- **A search field over the kinds.** Fourteen words in four groups are read
  faster than one is typed.
