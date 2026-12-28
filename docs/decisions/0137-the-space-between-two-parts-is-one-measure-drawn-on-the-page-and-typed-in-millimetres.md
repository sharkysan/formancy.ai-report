# 0137 — The space between two parts is one measure, drawn on the page and typed in millimetres

- **Status:** accepted; extends [0136](0136-the-page-is-worked-on-where-it-is-printed-in-blocks-a-reader-sees-with-the-same-acts-in-the-list-beside-it.md),
  whose fifth thing to insert, spacing, it replaces; extended by
  [0138](0138-two-parts-stand-beside-each-other-in-a-row-somebody-pulls-together-and-one-at-the-right-is-in-a-row-with-room-before-it.md)
- **Date:** 2026-12-28
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **report-builder-core,** `src/page-whites.test.ts`: one measure between two things across
    regions and spacers, a rule and a page's end in it, what the print leaves of itself, set, put
    there and taken away in one undo step, and what is refused; three cases watched failing with
    the second spacer left where it was.
  - **The Studio,** `src/preview/printed-whites.test.ts`: the number held to what every starter
    prints, over and under a rule too; `src/preview/white-bands.test.ts`: where it is on the paper,
    over what printed nothing and at a page's end, what goes along as it is drawn, and when the
    page is full; `src/questions/arranging.test.tsx`: typed with a comma, in centimetres, by an
    arrow, Enter, Escape and undo, drawn in whole millimetres, by the part under it too, let go and
    given back, corrected before it is printed, and opened from the "+" and from the list.
  - **In Chromium,** `scripts/gate-arranging.mjs`: drawn by a real mouse, what stands under it going
    along and staying until its print is there, and typed, the payment term's place on the Download
    PDF held each time to the number that was said, to a tenth of a point; one white pulled after
    another and one corrected at once; and no number over a word or under the bar. That it stays was watched failing on the
    build before it did.

## Context

0136 left it as the next step: a part stands before, between or after others, and how far from
them nobody could say. There was "Spacing" to insert, which put a part on the page that prints
nothing, five millimetres tall, beside the white that was there already. Two spacers made one
gap, each with a height of its own, and one of them in no list at all.

Every starter was measured on 28 December 2026: the white the report states, and the distance
between what its PDF prints over and under it. They are the same to the hundredth of a
millimetre between two texts. Beside a table there are 0.88 mm more, its cells' edge; over and
under a rule 1.06 mm, and after a first page's own header 2.12 mm, which the renderer leaves.

## Decision

**The white between two things that stand under each other is one measure,** however many spacers
make it and whichever region each is in: `pageWhites`. A rule parts it in two, since a reader
sees two. It is known by what stands under it, and called by what it is between. The first is
measured from the paper's upper edge, as a letterhead is.

**The number is what a ruler says.** What the print leaves of itself is in it: the margin over the
first part, some room around a rule and under a first page's own header. Less than that cannot be
set, and the refusal says how much stays.

**Set, it is one spacer of the rest, or none:** the action `setWhite`, in millimetres, one undo
step. The spacer somebody named is the one that stays, and it goes when there is to be no white.

**On the page the white is hatched** under the pointer and over and under the part that is open,
with its number beside it in the margin. Taken by the mouse, its lower edge goes along in whole
millimetres, the number is at the pointer, and what stands under it moves with it: a picture of
what is printed there, which stays until the page is printed anew. Pulled again before that, it goes
on from where it is seen; another one shows its number at once and is drawn when that print is there.
**A part pulled up or down takes
the white over it along,** as long as no other place is nearer to the pointer than its own; at
another it is let go at the violet line, as before. Where the page has no room for more, the pointer
says what goes to the next, the payment part first. What does not move says why at the pointer: the
payment part, and what stands on every page. The number takes a tenth, a comma or a point,
centimetres where they are said, and the arrows a millimetre.

**It was reviewed before anybody was shown it,** by a design critique and by a walk through it as four
people of an office, the walk twice. They found a second pull that did nothing, a page that went back
for a second after each, a full page explained wrongly, and a margin that did not answer; what this
record says of the four is the mend.

**In the list, under the open part, are the same two numbers,** "Space above" and "Space below":
the way of the keyboard and of a phone.

**"Spacing" at a "+" opens that number,** five millimetres more than it was, and puts no part
there. White is at every place already. Under the last part there is none to set, and it is not
offered.

## Consequences

**What it buys.** "Fifteen millimetres under the table" is a pull at the page or a number, and the
number is what a ruler says on the paper.

**What it costs.**
- **It is the white between, and not a place on the paper.** A longer table pushes what is under
  it down as before. An address fixed in an envelope's window is a step of its own.
- **Beside a table a ruler laid to the words measures 0.9 mm more:** the number is to the table's
  own edge, its rule where it has one. And a photo, a place to sign and a framed section begin with
  room of their own under what the number says.
- **What the renderer leaves is stated twice,** there and in `page-whites.ts`, and held by the
  starters' print alone.
- **A page header moves nothing.** On a report that prints one, the first part's white is what is
  under it, and the header itself is where the template is built: it stays at the top of a
  letterhead.
- **A press on a part that goes eight pixels up or down changes the white by a millimetre or two.**
  It is seen as it happens, said, and undone by one press.
- **What stands inside a part has no number:** the white in a section, in a column, or between an
  address and what is beside it is where the template is built.
- **The space over the payment part cannot be set.** It stands at the foot of the last page
  whatever is over it.
- **White is lost at a page's end.** Where a page has no room for all of it, what is under it begins
  the next page without any, as the renderer has it.
- **The picture that goes along is this page's alone.** What it pushes to the next page is gone from
  it until the print is there.
- **A white that is several spacers is one after it was set,** and a report compared with the one
  before shows the others gone.
- **`PAGE_KINDS` holds no `spacer` any more.** It was in no release.
- **Only the Studio draws it.** `pageWhites` and `setWhite` are report-builder-core's, for a host's
  own page.

## Alternatives considered

- **A part pulled a little springs back, and says where to pull.** It was the first version, since one
  act would have one meaning. Of the four people played, one took the sentence, saw it go back and
  believed it cannot be done.
- **The spacer alone as the number.** Under a first page's header it said 0 where two millimetres
  stood, and over the logo 0 on a margin of twenty.
- **A handle over the open part alone, and no white under the pointer.** Whoever wants more room
  looks at the gap, not at a part, and there was nothing to see there.
- **The number of the spacer, as the properties have it.** Where one region ends with a spacer and
  the next begins with one, the number would have been a part of what is seen.
- **Steps, small, medium and large.** It is what a picture's size has. The owner asked for
  millimetres, which an office measures its letterhead in.
- **The report edited with every movement of the mouse.** The page is printed anew after
  each edit, and would have come after the hand; and an undo would have gone back a millimetre at
  a time.
- **A click on the white opens the number.** It asks what should stand there (0136), and one press
  has one meaning. The number stands beside it.
