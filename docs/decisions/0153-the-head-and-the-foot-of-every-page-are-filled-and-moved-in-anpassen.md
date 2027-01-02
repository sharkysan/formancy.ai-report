# 0153 — The head and the foot of every page are filled and moved in Anpassen

- **Status:** accepted; amends [0136](0136-the-page-is-worked-on-where-it-is-printed-in-blocks-a-reader-sees-with-the-same-acts-in-the-list-beside-it.md),
  which left the head and the foot where the template had them; extends
  [0060](0060-a-reports-first-page-may-print-a-header-of-its-own-or-none-in-place-of-the-page-header.md)
  and [0133](0133-the-studio-opens-on-the-parts-of-the-page-by-their-names-and-asks-each-what-an-office-would-change.md)
- **Date:** 2027-01-01
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **report-builder-core,** `src/page-running.test.ts`: the head and the
    foot listed even where neither holds anything; text, a picture, a line
    and a page number offered, a table, a chart, a signing place and a new
    page grey; a page number refused on page 1's own header; something put
    there, moved within the head or the foot and taken off, one undo step
    each; page 1 as the page header, a header of its own without a page
    number, or none; a part that prints once taken onto every page, a
    table refused; a report with a payment part still taking a foot.
  - **The Studio,** `src/questions/running.test.tsx`: "On every page" on the
    invoice that has no head, with the sentence of the payment part; the
    four kinds offered and what prints once grey; the quotation's header
    opened, Down staying on that page; the payment term taken onto every
    page; the order confirmation's three choices for page 1.
    `src/questions/arranging.test.tsx`: a body part dragged by the places
    between the parts, the head's and the foot's "+" left out of that walk.
  - **The handbook,** `src/handbook.test.ts`: every word in bold one the
    screen says, and the chapter listed in the index. Its pictures,
    `handbook-running` and `handbook-running-add`, are taken by the
    README pictures' script.

## Context

0136 worked the page where it is printed, and left the head and the foot
of every page where the template had them. A pull on the quotation's header
said to move it under "Build the template". The format already has
`pageHeader`, `pageFooter` and, where page 1 differs, `firstPageHeader`
(0060). Word already writes a header and a footer, and already leaves a
footer off a last page that carries a payment part.

The owner asked for this in Anpassen, and decided three things: a footer
is offered even with a payment part, earlier pages print it and the last
does not; a part that today prints once may be taken onto every page; page
1's top is "As on every page", "Its own" or "Nothing".

## Decision

**"On every page" stands in the list, even where the head and the foot are
empty,** with "Above" and "Below". On the paper a "+" at the head and at
the foot asks what should stand there: text, a picture, a line and a page
number. A table, a chart, a signing place and a new page stay grey, with
the sentence that they stand only once. A page number is refused on page
1's own header.

**A click opens the part in the list.** Under it, Up, Down, Insert below
and Remove stay inside that head or that foot. Down at the last of the
head, and Up at the first of the foot, stay there. A drag from the header
into the body stays off. The list has the same acts, and the buttons
"Add something above" and "Add something below", for a phone, where the
page is too small to be worked on.

**A part that prints once may be taken onto every page.** One from the
report header or page 1's own header goes into the page header; any other
into the page footer. A table, a chart, a signing place and a page break
may not.

**Page 1's top is a choice of three.** The same as every page takes
`firstPageHeader` away. Its own copies the page header without a page
number, or one empty text where that copy would be empty, so that its own
is not nothing. Nothing is an empty `firstPageHeader`. The parts of page
1's own top stay in the list of what prints once, because they print once.

**A payment part leaves the last page's foot.** The footer is still
offered, the list says that it prints on the pages before, and the paper
draws no "+" for the foot of that last page. Word already did this.

report-builder-core's `page-running.ts` holds the offers and the acts:
`runningParts`, `runningOffers`, `insertOnRunning`, `moveOnRunning`,
`removeFromRunning`, `takeOnEveryPage` and `setFirstPageTop`. A picture
goes there by `addImage(file, { region, place })`. The Studio draws it in
`questions-pane.tsx`, `running-choice.tsx`, `running-acts.tsx` and
`preview/use-arranging.tsx`.

## Consequences

**What it buys.** A header, a footer and a page number are a click in
Anpassen, in the words of that view. A sentence that stood once can stand
on every page. Page 1 keeps a letterhead of its own.

**What it costs.**

- **A part of every page is not dragged into the body.** It stays above
  or below, and the list moves it there.
- **Page 1's own header is in the list of what prints once.** "Above" is
  what prints from page 2 where page 1 has its own.
- **A footer on a billed invoice is not on the last page.** Whoever looks
  at a one-page invoice sees none, and the list says why.

## Alternatives considered

- **Leave the head and the foot to "Build the template".** It was 0136.
  Whoever adapted a quotation could not change the line at its top.
- **Offer no footer with a payment part.** A two-page invoice then had
  none on the first page either, and Word already printed one there.
- **Take nothing from the page onto every page.** A payment term that
  should stand on every page had to be written twice.
