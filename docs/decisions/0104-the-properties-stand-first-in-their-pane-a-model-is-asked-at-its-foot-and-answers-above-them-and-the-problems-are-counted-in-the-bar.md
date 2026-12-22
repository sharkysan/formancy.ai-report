# 0104 — The properties stand first in their pane, a model is asked at its foot and answers above them, and the problems are counted in the bar

- **Status:** accepted
- **Date:** 2026-12-22
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **report-builder-core.**
    - `src/change-review.test.ts` and `src/translation-review.test.ts`:
      `answered` is true while an answer is held, and false before one,
      after one that ended without rows, and for the sentence a language's
      removal leaves, whose Discard stands with it.
    - `src/toolbar.test.ts`: the problems counted on their view, in the
      colour of the worst, the view's name unchanged and its title saying
      how many; nothing counted where there are none, and on no other tool.
    - `BUILDER_SCENARIOS`: a described change and a problem's Fix, asked
      with the keyboard left on Ask, whose answer takes it to its Apply, run
      by the core against the model and by each builder with Testing
      Library.
  - **Each builder,** `src/change.test.tsx` in React and
    `src/change.test.ts` in Angular: the answer above the form, what it was
    asked with under the form and apart from it, and the keyboard left in
    the box where a person types as the answer arrives.
  - **The install gate,** `scripts/install-fixture/structure-change.ts`,
    `structure-translation.ts` and `structure.ts`: in both packed builders,
    drawn on a server, the answer above the form exactly while one is held,
    the asking after it, and the count on the problems' view.
  - **The browser gate,** `apps/studio/scripts/gate-page.mjs`, at every
    state it measures, in each builder: the pane's foot covers no field and
    leaves them room.

## Context

A designer's review of the Studio, whose points the owner approved, found
the properties pane opening on the box a change is described in, with the
fields a person came for under it, in what a tall column left: the pane
shared its column in halves with the problems, which with nothing to list
said so in half a column of empty room. On an invoice in a window 900
pixels high, the first field stood under 160 pixels of the box.

[0086](0086-a-person-reviews-a-models-translation-word-by-word-in-either-builder-and-applies-what-they-accepted-as-one-undo-step.md)
and
[0095](0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md)
had put both of the model's parts at the pane's top for a reason that is
the review's alone. The focus moving to a row selects what the row is
about, which swaps the form for another of another height: under the form,
a row would move from under the pointer pressing it. Nothing about the box
or Ask needs the top.

How many problems a report has was said in their pane's header, so not at
all where a person had hidden the pane, or on a phone looking at another.

## Decision

**The properties' form comes first in its pane. A model is asked at the
pane's foot and its answer stands above the form while it is held. The
problems take the room they need, and the toolbar counts them.**

- **Two places.** Each of the model's parts is drawn in two: what it is
  asked with -- the box, Ask, Stop, its status, a turn a person carries --
  at the foot, a model's translation and then a described change; and what
  it answered -- the rows, what a proposal never changes, the notes,
  Apply, Discard -- at the top of the body, above the form.
  report-builder-core says which holds, `answered`, so no builder decides
  it.
- **The foot is the column's, not laid over it.** It stands under the body
  that scrolls, always in sight, and hides no field. A turn longer than
  three fifths of the column scrolls in it.
- **The keyboard goes to the answer from Ask.** The answer is now above
  what asked for it, so an answer that arrives while the keyboard is still
  on Ask takes it to its Apply, as it went from Stop before. Anywhere else
  -- in the box, in a field -- it stays.
- **The problems' room.** Under the properties their list is as high as
  what it lists, at most two fifths of the column. With the properties
  hidden the column is theirs.
- **The count.** The toolbar's Problems
  ([0103](0103-the-toolbar-stands-in-four-groups-the-core-decides-its-tools-icons-and-its-views-one-switch-that-says-which-panes-are-shown.md))
  shows how many there are, in the colour of the worst, whatever pane is
  shown. Its name stays "Problems", its title says the count, and pressing
  it opens the list, whose entries select what they are about, as before.

This narrows 0086 and 0095 in where the parts stand. What they decide of
the review itself stands.

## Consequences

**What it buys.**
- **The first thing under a component's name is its first field.** In
  Chromium on 22 December 2026, on the invoice in a window of 1440 by 900,
  the form has 372 pixels of the column with nothing before it.
- **The box is always there,** at the foot, however long the form is.
- **No problems cost a line** and not half a column.
- **A phone says there is a problem** before a person opens the pane.

**What it costs.**
- **An answer appears away from where it was asked for.** The status at
  the foot says it is ready; a person looking at the foot of a pane
  scrolled down, with the keyboard in a field, sees that sentence and not
  the rows.
- **The foot takes its height always,** from every form, for a person who
  never asks a model too. A host that gives the editor no model has none.
- **In a window under about 700 pixels high the form is a few fields
  tall,** between the header and the foot. A column too short for even
  that scrolls whole.
- **A host that arranges Angular's parts itself draws no answer** until it
  places `ReportChangeAnswer` and `ReportTranslationAnswer` too: the
  parts it placed no longer hold it.
- **An answer arriving pushes the form down,** as a review growing at the
  top did before.

## Alternatives considered

- **The whole part under the form.** One place, and a row moves from under
  the pointer that presses it, since pressing it swaps the form above.
- **The whole part moved to the top while an answer is held.** The box
  would move as a person types the next change in it, and moving an
  element takes the keyboard from it.
- **The box folded behind a button at the top.** One line instead of
  several, still before every field, and one press more each time.
- **The box laid over the form's foot, sticking there as it scrolls.** The
  same picture, and a field the keyboard reaches could stand hidden
  behind it (WCAG 2.4.11).
- **The problems' pane hidden until there is one.** A pane that comes and
  goes by itself moves what a person is looking at, and hidden by the
  editor it could not be told from hidden by the person (0019).
- **The count in the button's name, "Problems 2".** Its name would change
  with every edit, for whatever finds it by name and for a voice that
  speaks it.
