# 0103 — The toolbar stands in four groups the core decides, its tools icons and its views one switch that says which panes are shown

- **Status:** accepted
- **Date:** 2026-12-22
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **report-builder-core.**
    - `src/toolbar.test.ts`: the groups, their tools and their order; the
      same tools in every group whatever is selected; every tool named
      once in each language, by its text, its title or its `aria-label`; an
      icon for every tool but Move to… and the views; what undo and redo
      say they would do; Move to… for a component and for nothing else; and
      which views the switch says are shown, where the panes stand beside
      each other, where one stands at a time, with panes hidden and with a
      host's view in the design view's place.
    - `src/css.test.ts`: the stylesheet shows one pane at a time by
      `ONE_PANE`, the query the switch asks, and no tool has a border of
      its own.
    - `BUILDER_SCENARIOS`: a pane hidden and shown again, a view that is
      pressed pressed again and its pane still there, and a host's view come
      and gone, each with the views pressed after it, run by the core
      against the model and by each builder with Testing Library.
  - **Each builder,** `src/toolbar.test.tsx` in React and
    `src/toolbar.test.ts` in Angular: the core's groups drawn as groups,
    named, one tab stop through all of them; an icon hidden from the tree
    and its button named; and the switch following the window as its answer
    to `ONE_PANE` changes, with no listener left behind once the builder is
    gone.
  - **The install gate,** `scripts/install-fixture/structure.ts`: both
    packed builders, drawn on a server, hold the core's groups, each with
    its own tools by name and the views pressed as the core says.
  - **The browser gate,** `apps/studio/scripts/gate-page.mjs`, at every
    state it measures, in each builder: the switch says a pane is shown
    exactly where Chromium draws it, beside the gate's width, contrast and
    target-size checks.

## Context

A designer's review of the Studio, whose points the owner approved, found
the toolbar's tools drawn as equals: a row of bordered pills, every one a
word, undo beside a pane's name beside the zoom, in the order they had been
added. Nothing in it said which belonged together, or which acted on the
component selected. At 1366 pixels the row broke in two. At 390 it stood
283 pixels high and cut the report's title to "Rechnung mit QR-…".

The four buttons named after the panes said nothing of what was shown.
[0019](0019-a-person-hides-the-panes-the-design-view-needs-the-room-of.md)
had left them so: made toggles, they would have meant one thing in a narrow
window, which shows one pane, and another in a wide one. So on a phone,
where they are the only way from pane to pane, nothing said which pane a
person was in.

The list of tools was written twice, once in each builder, with the
scenarios to find a difference.

## Decision

**The toolbar is four named groups, decided once in report-builder-core and
drawn by each builder: the history, the selection's tools, the zoom, and
the views, which are a switch that says which panes are shown.**

- **What stands where.** `toolGroups(state, onePane)`, in `toolbar.ts`,
  gives the groups in order, and each tool's name, icon, title,
  availability and what activating it does. History and Selection stand
  beside the report's title, Zoom and Views at the bar's far end. Each is a
  `group` with a name in the toolbar's one tab stop, parted by space and by
  no rule.
- **Icons.** A tool a picture says plainly is drawn as one path of strokes
  the core holds, with no border until a pointer is on it. Move to… and the
  views keep their words. An icon is named by its `title`, which a pointer
  is shown too, and has an `aria-label` only where the title says more, as
  Undo's does once there is an edit to undo: with both saying the same,
  Chromium's tree read the name again as the description. Outdent stands
  before Indent, so that each arrow points the way its tool stands.
- **The selection's tools stay.** With nothing selected all of them are
  dimmed together and still focusable, as an unavailable tool was before
  (0012), and none comes or goes.
- **The switch.** A view's button is pressed while its pane is shown.
  Pressing one does what it did: shows the pane and takes the keyboard into
  it. Pressing one that is pressed never hides its pane, which a pane's own
  Hide does (0019). While a host's view stands in the design view's place
  ([0029](0029-the-preview-stands-in-the-design-views-place-where-it-does-not-fit-beside-the-builder.md)),
  Design view is not pressed.
- **Asked of the window.** Whether the panes stand beside each other is the
  stylesheet's, by the window's width, so a builder asks its window the
  same query, `ONE_PANE`, and follows the answer. A server has no window,
  and says the panes stand beside each other.

This narrows 0019, which refused `aria-pressed` on these buttons for
saying different things at different widths. It does: it says what is shown,
and what is shown differs. What 0019 refused, and this keeps refusing, is a
press that means one thing in one window and another in the next.

## Consequences

**What it buys.**
- **The bar is one row on a laptop.** On the invoice as it opens, in
  Chromium on 22 December 2026, it is 47 pixels high at 1366 pixels, where
  it was 79, and 146 at 390, where it was 283, with the report's title
  whole. At 1024 it still takes two rows, 81 pixels where it was 79.
- **What belongs together stands together,** for an eye by the space and
  for a screen reader by the group's name.
- **A person on a phone can see which pane they are in.**
- **A tool is added in one place,** and stands in both builders.

**What it costs.**
- **An icon has to be learned.** A tool's word is in its title, which a
  mouse shows after a wait and a finger never does, so on a touch screen
  nothing shown names Outdent or Duplicate.
- **The selection's tools are there with nothing to act on** whenever
  nothing is selected.
- **A pressed view that does not come up when pressed.** Someone who takes
  the switch for a set of toggles presses Outline to hide it, and the
  keyboard goes into the outline instead.
- **The width is written twice,** in the stylesheet and in `ONE_PANE`. A
  test holds the two equal. A host that lays the panes out by a stylesheet
  of its own gets a switch that answers by Report's width and not by its
  own.
- **A host that styled or found the tools by their text** finds icons:
  `data-report-part="tool-group"`, `data-tools` and `tool-icon` are the new
  hooks, and the names have not changed.
- **Drawn on a server for a narrow window,** the switch shows every pane
  pressed until the builder runs in the browser.

## Alternatives considered

- **The selection's tools in a menu beside what is selected,** or shown
  only while something is. The review proposed them bound to the
  selection. Coming and going, they would move every tool after them under
  the pointer, and take away the button the keyboard stands on as Delete
  empties the selection. In a menu, a move is two presses instead of one,
  and the menu a second keyboard pattern beside the toolbar's. Grouped,
  named and dimmed together they are bound to it without either.
- **Words beside every icon.** The row it was, longer.
- **The views as toggles,** each hiding its pane when pressed again.
  0019's refusal stands: in a window that shows one pane there is nothing
  to leave shown.
- **The views as tabs.** `role="tab"` promises one panel at a time, true
  only of a narrow window.
- **The zoom as a slider.** The steps are few and named, and a slider in a
  toolbar takes the arrow keys that move between its tools.
- **The answer of the window kept in the editor's state.** Two builders
  over one session may stand in windows of two widths, and the core knows
  no window.
- **Icons from a library.** A dependency and its licence for a few paths
  (0006), drawn to another weight than the room's.
