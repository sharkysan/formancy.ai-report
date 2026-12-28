# 0138 — Two parts stand beside each other in a row somebody pulls together, and one at the right is in a row with room before it

- **Status:** accepted; extends [0137](0137-the-space-between-two-parts-is-one-measure-drawn-on-the-page-and-typed-in-millimetres.md);
  amends [0136](0136-the-page-is-worked-on-where-it-is-printed-in-blocks-a-reader-sees-with-the-same-acts-in-the-list-beside-it.md),
  in which what stands beside each other moved together only; extended by [0141](0141-an-address-stands-in-an-envelopes-window-whatever-is-over-it-chosen-by-its-side-and-by-no-millimetre.md),
  in which such a row may stand in an envelope's window
- **Date:** 2026-12-28
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **report-builder-core,** `src/page-rows.test.ts`: a part put to either side of another, in a
    row of its own and in one that is there, swapped, wrapped to stay a part, given a picture's
    width and its words' where both have room, its room from where some is, refused beside a
    table, where a word would break, in a full row and where it stands; taken out, with what stays where it stood and the room among others
    given back; the edge moved and its bounds; a text and a picture at each side and back.
  - **The gap between columns,** `report-spec/src/validate-placement.test.ts`,
    `report-render-pdf/src/blocks.test.ts`, `report-render-docx/src/blocks.test.ts`, the corpus's
    `check-docx-blocks.ts` for every Word file, and two documents of `MALFORMED` both engines refuse.
  - **The Studio,** `src/preview/printed-rows.test.ts`: where the logo and a text stand on the
    quotation's PDF, to a point, with the whole page and its Word file held by the corpus's own
    checks; `src/preview/sides.test.ts`: which part a pointer is beside;
    `src/preview/use-edges.test.ts`: what goes along with an edge; `src/questions/arranging.test.tsx`:
    all of it by the keyboard from the list, and by a drag, an edge and a pull to the side.
  - **In Chromium,** `scripts/gate-arranging.mjs`: the logo pulled beside the sender, the edge
    between them and a text at the right, each held to the Download PDF, and undone.

## Context

A sketch of three pictures was shown to the owner on 28 December 2026: a part pulled to the side
of another, the edge between them, and three buttons for left, middle and right. The format has
had the row from the start, a columns block with fixed widths and ones that fill what is left.
No product of this repository made one of two parts that are there: in the builder one inserts a
columns block, and moves each part into a column of it.

A text's alignment is its style's. An image, a code and a box have none in the format.

## Decision

**The format has a gap between columns:** `gap` of a columns block, in points, none where it is
absent. Without it two texts beside each other run into each other: "Bäckerei Müller AGRechnung"
stood on the invoice once the address was put at the right of its column. The PDF leaves it free,
a Word file has an empty cell of that width, both builders have a field for it, and a report that
says nothing prints as it did.

**A part put beside another makes a row of the two,** with five millimetres free between them: the
action `putBeside`. The left one has half of the room, or more where its words need that for one
line and leave the other its own; a picture at the left is as wide as it is. Between two that stand
in a row, a part takes its room from the one at its left, on whichever side it was put, so that the
one at its right stays where it is. Where that one has too little, the room comes from where most
is free. Where the row has too little for all of them on one line, the short ones keep theirs and
the long ones break. No word is broken, no picture has less than its width, and no column less than
ten millimetres. Where that leaves no room, four stand there, one is a table, or it stands there
already, it is refused in a sentence.

**A part in a row goes by itself,** to another place, up over the row or down under it. Among
others its room goes back to the one beside it. What is left alone stands where it stood: an empty
column keeps the room, and the next to be put there takes it. Left alone at the left end it is in no
row any more.

**The edge between two is `setEdge`,** in millimetres, the one as much wider as the other gets
narrower. What fills the rest of the row fills it still.

**Left, middle and right are `alignOnPage`.** A text gets a style of its own that differs in that
alone, the same one for all texts that are to look alike, and goes back to the one it had. A
picture, a code or a box is put in a row with room before it, or on both sides of it. That row is
the part's own place: nobody is told of it, it goes when the part goes back to the left, and it
grows with a picture made larger.

**On the page,** a part lands beside the part the pointer is level with, in the free space at its
side whatever the way there, and over its words where it was taken to the side. Where it will stand
is drawn before it is let go, at its place and as large as it is, and what is said at the pointer
names what it stands beside, under or over; where the ones beside it make room for it, the line
alone is drawn, at the one it goes beside. What cannot be says so, in grey, and lands nowhere. In a
row a part pulled a little to the side stays in that.
Level with itself a part goes to the left, the middle or the right of the room it has. To the side
is sixty pixels, and a third of its way up or down: a hand that takes a part down drifts. The edge
is dashed in the middle of the gap, says both widths while it goes, takes what stands on either
side of it along, and stops where it would break a word.

**A part under the pointer is ringed, with a grip beside it,** or nobody learns that it can be
taken. The bar at a part is not drawn until the hand has gone on after a pull: it opened under it,
and the next press took the part off the page.

**In the list** a part in a row says what it is beside, and the same acts are under the open part:
its column's width, three buttons, and "Right of" the part over and under it.

**It was reviewed before anybody was shown it,** by a design critique and by a walk through it as four
people of an office, twice. The gap, the landing that is where it is shown, the free space beside a
part, the ring and the bar that waits are what the first round found; the room taken from where some
is, the words that are not broken and the pull to the side that stays in the row, the second.

## Consequences

**What it buys.** The logo at the right of the sender is one pull. Nobody inserts a columns block.

**What it costs.**
- **The words are broken anew only where they print.** While the edge goes, the page under it is
  the one from before, and what stands beside it a picture of itself.
- **How wide words are is read from the page,** by the lines they are printed in; from the list,
  where there is no page, it is reckoned from their number, and a word may break there.
- **A row that had too little room does not remember who gave it.** The part taken out again, its
  room goes to the one beside it, which is who gave it as long as that one had enough. Undo brings
  back what was.
- **The gap is a change of the format.** A host with an earlier release refuses a report that has
  one, as it refuses any property it does not know.
- **The template gets what somebody did not name:** a columns block, an empty column in it, a
  section around a text so that two texts nobody named are not read as one line, and a style
  called after another with `-right` behind it. A style nobody uses any more stays.
- **A row that stands in a section, or in another row, has no edge on the page.** Its widths are
  where the template is built.
- **What prints on every page takes no part in it.**
- **A row somebody wants to move as a whole is moved by moving what is over or under it.** Only a
  host's page can send the row's own key.

## Alternatives considered

- **An alignment of its own for images, codes and boxes in the format.** Cleaner in the template,
  and a change of the format, the runtime, both writers and both builders for what a row says
  already. It is what to do if a second reason for it comes.
- **What stands beside each other goes on moving together** (0136). The logo put beside the sender
  could not have been taken back out, and the address would have gone with it.
- **A row closes up when one leaves it.** The invoice's facts jumped to the left as the address
  went.
- **A drop on the left or right third of a part, however straight the way there.** Most parts begin
  at the left edge, and a logo taken straight down would have landed to the left of all it passed.
- **A narrow empty column for the gap.** A row holds four, and two gaps would have left room for two
  parts.
- **Free widths in points, as the builder's fields have them.** An office measures in millimetres.
