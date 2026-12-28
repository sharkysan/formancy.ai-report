# 0139 — A code, a chart, a further table and a new page are put on the page, each beginning as one that prints and asked for in an office's words

- **Status:** accepted; amends [0136](0136-the-page-is-worked-on-where-it-is-printed-in-blocks-a-reader-sees-with-the-same-acts-in-the-list-beside-it.md),
  in which five things were offered; extends [0132](0132-a-page-is-asked-about-part-by-part-each-part-worked-out-from-the-outline-and-each-question-a-field-it-already-has.md)
  and [0093](0093-a-person-adds-a-chart-in-either-builder-and-edits-every-property-it-has-one-field-each-its-series-and-its-colours-lists.md);
  extended by [0140](0140-a-name-with-no-room-under-its-bar-is-broken-at-its-spaces-over-at-most-three-lines.md), which breaks a name under its bar
- **Date:** 2026-12-28
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **report-builder-core,** `src/page-kinds.test.ts`: what is offered at a place and why the rest
    is not; a new page put, moved and taken off with no white left behind, refused where one of two
    pages would be empty and gone where one has come to be; a further table without the total; what
    a chart begins with, for rows of every shape, what it is asked and why it does not print; a code
    and a chart made larger and smaller.
  - **The Studio,** `src/questions/inserting.test.tsx`: the four put there from the list and asked
    in German, the code marked until somebody wrote in it, a chart without room given one, the end
    of a page on the paper pressed; `src/preview/printed-kinds.test.ts`: each as it begins, on four
    templates, its PDF and its Word file held by the corpus's own checks.
  - **In Chromium,** `scripts/gate-inserting.mjs`: the code decoded from the Download PDF's pixels,
    the chart's names on it, and the payment term on the first or the second page, the end of the
    page pulled with the mouse.

## Context

0136 offered a text, a picture, a line, spacing and a place for a signature, and sent whoever
wanted anything else to where the template is built. The owner asked on 27 December 2026 why there
is so little to choose. An office asks for a code that leads to its page, for the next page to
begin here, for a chart, and for the rows once more with fewer columns.

The builder has all four, in the format's words: a chart is a series, a function, a category and a
format, and what it begins with is the first field that fits. On the corpus's invoice that was a
bar for each description, which the renderer refuses: five of them do not stand beside each other.
Whoever put a chart on the page got a page that could not be printed.

## Decision

**Four kinds more are offered at every place,** after the five: a QR code, a chart, a further table
and a new page. One that cannot stand there is grey and says why, and where it could: "That can
stand under “…” at the earliest." It is asked of the validator as the menu opens (`pageOffers`).

**Each begins as the page has it already.** A further table prints the rows of the one
over it, by the same columns, and none of its totals and groups, which are said once. A chart shows
what the report adds up, in the format the table prints it in.

**A chart begins as one that prints.** Whoever draws the page has a customer's rows, and
`chartFits` makes of them how it may split and in which form: a pie by what each row is, where that
is a handful and nothing is under zero; and bars by the first words whose names stand beside each
other across the page. The editor holds no rows: the action carries the answer. It is split by
words and dates the page's table prints, and not by a code of the data, which stood on a German
page as "goods" and "service". It has a title that says what it shows, which goes along with every
answer until somebody writes another, and a pie has its numbers beside its colours.

**What is asked is what an office would say.** Of a code, what it holds; until somebody writes in it
that it still leads to the example page, and then that it is empty, or that its "https://" is
missing or mistyped, which a press mends. The note has its room there whether or not anything is
said: as it came it pushed the next button from under the hand. Of a chart, what it shows -- one number of the rows, or how many there are --, by
what that is split, and its form, each called as the table calls it (`chartChoices`, `showChart`).
Of a table, which columns. Of a new page nothing: it says what it does. A code and a chart are made
larger and smaller as a picture is; a chart keeps the height its words need.

**A chart that does not print says why,** and offers the splits and forms that do, a press each: its
names do not stand beside each other, it has more entries than a pie has colours, an amount under
zero, or it was made too small (`chartFault`). Bars are not made so narrow that their names would
not stand (`chartSteps`). The renderer says it in points.

**A new page never leaves an empty one.** It is refused over the first thing on the page, under
the last, and beside another; under the last it is taken where a payment part follows, which then
has the page to itself. Where what stood between two of them is taken off or away, one goes with
it, in the same step. It takes no white, so that taken off again it leaves the page as it was.

**The end of a page is drawn on the paper,** dashed, with its name, where the print has no ink for
it. It is pressed, pulled and taken off there as any part is. The place after it is at the head of
the next page.

**It was reviewed before anybody was shown it,** by a design critique and twice by a walk through it
as four people of an office. The first round found a code printed empty, the advice to make a chart
larger that was as wide as the page, a pie without a title or an amount, the data's own codes on
paper and a page with nothing on it; the second a press that was lost, and a step smaller after
which no page was printed. What this record says of them is the mend.

## Consequences

**What it buys.** The four are a press each, and what stands there prints.

**What it costs.**
- **How wide a word of a chart is, is reckoned from its letters.** The renderer measures; a font
  much wider than the ones the starters print in may still be refused, and is said.
- **What fits one customer's rows may not fit the next one's.** The Studio's sample customers share
  their rows. A host gives `chartFits` the rows of as many as it has.
- **Bars by a long word do not print.** The names under them are broken between their words over
  three lines (0140), and never within one.
- **A chart of several series, or of an average, is asked for its split and its form alone,** and a
  code with a value of the data in it for nothing: both are put together where the template is built.
- **Which rows a further table prints is not asked.** They are those of the table over it. Others
  are a condition, and that is the template's.
- **An e-invoice has one table,** which its lines are, and takes no second.
- **What is offered at a place is asked of the validator** each time the menu opens, three times
  the whole report.

## Alternatives considered

- **A question before the chart stands there,** "What should it show?", and the chart after it. Two
  more presses for whoever would have taken the first answer; and what it shows is seen on the page
  beside the question.
- **Bars that lie on their side,** which have room for any name: the format's, the renderer's, the
  Word file's and both builders'. Names broken over lines (0140) have it on an invoice.
- **The new page as a tick at a part,** "begins on a new page". The format has a page break, which
  the builders show and move, and a tick would be a second way to say the same.
- **An empty table to be filled column by column.** An office wants the list it has, with less in it.
