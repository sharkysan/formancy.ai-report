# 0136 — The page is worked on where it is printed, in blocks a reader sees, with the same acts in the list beside it

- **Status:** accepted; extends [0123](0123-a-text-is-written-on-the-previews-paper-where-it-prints-in-the-lines-and-the-face-of-the-print.md),
  [0132](0132-a-page-is-asked-about-part-by-part-each-part-worked-out-from-the-outline-and-each-question-a-field-it-already-has.md),
  [0133](0133-the-studio-opens-on-the-parts-of-the-page-by-their-names-and-asks-each-what-an-office-would-change.md)
  and [0135](0135-an-account-typed-beside-the-page-counts-once-it-was-read-under-the-old-one-and-a-picture-is-exchanged-where-it-stands.md);
  extended by [0137](0137-the-space-between-two-parts-is-one-measure-drawn-on-the-page-and-typed-in-millimetres.md), which makes the
  white between two parts a measure and takes "Spacing" from what is inserted;
  amended by [0138](0138-two-parts-stand-beside-each-other-in-a-row-somebody-pulls-together-and-one-at-the-right-is-in-a-row-with-room-before-it.md): a
  part beside others moves by itself;
  and by [0139](0139-a-code-a-chart-a-further-table-and-a-new-page-are-put-on-the-page-each-beginning-as-one-that-prints-and-asked-for-in-an-offices-words.md): four kinds more are offered;
  amended by [0153](0153-the-head-and-the-foot-of-every-page-are-filled-and-moved-in-anpassen.md): the head and the foot of every page are filled and moved in Anpassen
- **Date:** 2026-12-27
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **report-builder-core,** `src/page-blocks.test.ts`: what moves as one, the places between,
    a move over the table and back with the page's white left where it was, something new with
    white of its own, on a page with nothing on it too, a picture put there in one undo step,
    and a part taken off; six of the cases watched failing with the white left out.
  - **The Studio,** `src/preview/page-places.test.ts`: where a place is seen, the one nearest
    the pointer, no two buttons over each other, and a bar that covers nothing;
    `src/questions/arranging.test.tsx`: the same done with the keyboard, from the list and by a
    drag, a hand that shakes and a part brought back, which move nothing, and the links to the
    legal notice.
  - **In Chromium,** `scripts/gate-arranging.mjs`: the tools measured, the bar at four parts held
    to cover no word, and, with real keys and a real mouse, a text put on the invoice, typed
    over, dragged over the payment term and undone, each read from the Download PDF.

## Context

0133 put the page beside a list of its parts, and the page was a picture: whoever wanted
another sentence on the invoice saw the invoice and could not put it there. The owner asked
twice whether that was so. The builder has all of it, inserting, moving, dragging, in an
outline of regions and containers that somebody in an office has no name for.

## Decision

**A page is a sequence of blocks.** A block is a part of the page, or parts that stand beside
each other, with a rule over it. The white between them is the page's: where two sentences
change places it stays where it was, and what now meets a table or a picture gets some. The
regions that print once are one sequence: a block moved over the table goes from one region
into the other, and nobody is told of regions. Between two regions the place is the one the
validator takes, the body last, which is the table's. The payment part and the e-invoice stand
where they stand.

**Between the blocks is a place, and that is where things go,** new or moved. report-core's own
commands do it, one undo step each: `insertOnPage`, `moveOnPage`, `removeFromPage`, and
`addImage(file, { place })`. Something new gets as much white over it as what follows has. A
line and white, which are in no list, get a name there, or nobody would find them again.

**On the page:** a "+" in the margin at each place; a line across the page where it leads; a
small bar at the open part, up, down and remove; any part taken with the mouse and let go at
the line; a click on a text puts the caret in it, and one on white asks what should stand
there, or closes the part that is open. The bar stands beside, under or over its part, where it
covers nothing the page prints, and else in the right margin; while words are written it is
gone. A part let go nearest to where it stood, or to a place that does not take it, stays.

**Words typed there are never lost.** Escape keeps them in this view, where 0123 gives back what
the report holds: Undo is under the list and says what it takes back. What is typed before a
new text is printed goes into its field in the list. A new text nobody wrote is marked.

**In the list, under each open part, the same acts,** and "Insert below". They are the way of
the keyboard and of a phone, where the page is too small to be worked on and a touch only
selects.

**Five things are offered:** text, picture, line, spacing and a place for a signature. The rest
is where the template is built, and the list says so. The report with nothing on it offers them
at once, and begins in the language the Studio is read in.

**The Studio's bar links the legal notice and the privacy notice.** It is the first page of the
site somebody may arrive at, and led to neither.

**It was reviewed twice before anybody was shown it,** by a design critique and by a walk
through it as four people of an office. The first round found a bar over the words being
written, a part that moved when it was let go where it stood, and a white that went with its
block; what this record says of the three is the mend.

## Consequences

**What it buys.** A sentence more on an invoice is a click, a word, and typing it. It is typed
where it prints.

**What it costs.**
- **Nothing is placed freely.** A part stands before, between or after others. A measure in
  millimetres, two parts beside each other and an alignment are the next step's. Free
  coordinates are none: a table of thirty rows would run through what lies there.
- **The head and the foot of every page** were left where the template had them.
  [0153](0153-the-head-and-the-foot-of-every-page-are-filled-and-moved-in-anpassen.md)
  fills and moves them in this view.
- **The page's text cannot be marked and copied in this view.** A press takes a part. The PDF
  and the builder's preview are where words are copied from.
- **Not every place has its "+" on a small page.** Two closer than a button is tall stand beside
  each other in the margin, or the second a little lower; one that would stand further from its
  line than half a button is left out. A drag reaches it, and so does the list.
- **What was pressed on the page shows once it is printed anew,** a second or two later, and
  its tools take no press meanwhile.
- **White is worked out anew at every move,** so a move and the move back may leave a little
  more of it than there was, under what met a table meanwhile. Undo leaves none.
- **Every place is asked of the validator** as a drag begins, so its time is the report's size
  times its places.
- **A name in the list is the editor's language's:** "Linie" put there by somebody working in
  German is called so in French too.
- **Only the Studio draws it.** The blocks, the places and the acts are report-builder-core's,
  for a host's own page; neither builder has a page to draw them on.

## Alternatives considered

- **Buttons in the list first, the page later.** It was the plan. It answers "how do I move
  this" and not "why can I not touch the page", which is what was asked.
- **The builder's drag on the printed page as it is,** with its thirty-one places on the
  quotation: inside a section, inside a column, before a spacer. Seven are what a reader sees.
- **A grip to drag by, and nothing else.** It leaves the page's text to be marked. A part is
  taken where the hand is; the grip stands in the bar for who looks for one.
- **White that goes with what it stood over.** It was the first version. A sentence put over
  another stuck to the total, and the gap stood between the two.
- **"Remove" with a question.** It is undone by the button under the list, and said.
