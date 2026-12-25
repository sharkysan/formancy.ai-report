# 0125 — The Studio and the pages wear the light room at its type, and no stylesheet here types a colour of its own

- **Status:** accepted; extends
  [0034](0034-the-studio-and-the-pages-wear-formancys-room-by-importing-the-released-one.md),
  whose import brings it
- **Date:** 2026-12-25
- **Deciders:** Daniel Bacher
- **Verified by:**
  - `scripts/palette.test.mjs`, "leaves no stylesheet a colour of its own
    but the paper's": every colour a stylesheet or a page of the repository
    types, but what a rule for `.paper` types. Watched failing on what the dark room had left: a button's white at
    4 %, a select's near black, the ink typed on the light violet. "casts no
    shadow under which its muted text cannot be read": none deeper than 8 % of
    the ink, under which `--muted` keeps 4.5 to 1 on each ground of the
    installed room, worked out there. And the Studio's `theme-color`, the
    room's ground, as before.
  - `packages/report-builder-core/src/css.test.ts`, "sets nothing smaller than
    13 pixels but the rulers' figures" and "reads what the light room added
    with what an older workbench has for it".
  - The Studio's and the pages' browser gates: axe's contrast and target size
    at every starter, page and width, each text decided.
  - What no test holds is that it is pleasant to work in.

## Context

The owner chose a direction for the Studio on 24 December 2026, a tool office
people use every day, and that its colours come from formancy.ai. The same day
formancy.ai made its room light
([formancy.ai 0292](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0292-the-room-is-light-and-has-one-accent.md)):
white sheets on a tinted ground, one violet for what a person acts on, a teal
for what the system says, no gradient, no glass, no capitals, nothing under 13
pixels. Every name stayed and every value changed, so importing 0.17.0 was
enough to change every page here, and to break some of each: what our rules had
typed for the dark room, as admin.css had then, did not move with it.

## Decision

**Report takes `@formancy/themes` 0.17.0 as it stands**, with the rest of
formancy's packages at that release. The Studio, both builders in it and the
product pages are light. There is no dark one beside it.

**No stylesheet of an app types a colour.** 0034 let those stand that
admin.css typed and the room did not carry. The room carries them now --
`--on-client` for the ink on the violet, `--chosen` for a chosen row -- so
none is left. The paper's are the document's: its white,
and the blue PDF.js selects with.

**The rules follow admin.css's of that release**: sheets with a line round
them, buttons round by 8 pixels, a switch as a ground with the chosen one a
sheet on it, a name in the sans and in sentence case. The light behind the
bench, the dot grid under the paper and the glow round a page are gone.

**A shadow is faint, and what floats has a line.** On the dark bench a shadow
helped the words beside an open menu; on white it takes the ground from under
them. Ours were a fifth of the ink, under which an outline's muted names read at
4 to 1, and no gate sees it, since axe reads a text's own ground. Formancy Data's
move to the same room found it.

**The builder's own stylesheet follows the workbench's**: 13 pixels, a line
round a field that says where to type, a chosen row with a line all round. It
serves hosts whose workbench is older, so the two variables 0.17.0 added are
read with the workbench's earlier ones in their place.

**The design view's labels are 13 pixels on the 14 they had**, so a box one
line tall still names itself. The rulers' figures stay smaller, at 10.

**A gate waits for the faces a page's text is set in**, not for every one its
stylesheets declare: with the labels in the sans, a page that shows no path
and no expression asks for no monospaced face, and its browser fetches none.

## Consequences

**What it costs.**
- **Whoever liked it dark has nothing.** formancy.ai says the same of its
  admin, and that a dark one could come back under the same names.
- **formancy.ai's front page and playground are still dark**, so the step from
  there to the Studio changes the room until they follow.
- **The panes are taller.** Words of 13 pixels where 11 and 12 stood wrap
  sooner, and a pane scrolls sooner.
- **A label in the design view is cut sooner**, being a third wider.
- **A host that dresses the builder itself** gets larger type and no capitals
  with this release, whatever its colours.

**What it does not cost.** A PDF or a Word file: nothing of the room reaches
one, and the samples are the same bytes.

## Alternatives considered

- **Staying on the dark room**, by a copy of the old file, as formancy's
  migration notes offer. A copy is what 0034 ended.
- **Light and dark, by the reader's setting.** Twice the colours to hold
  readable in every state, for an interface about to be rebuilt for office
  people. It is upstream's to add, under the same names.
- **A look of Report's own.** The owner decided against one: the same room in
  every product, and what it lacks asked for upstream.
