# 0141 — An address stands in an envelope's window whatever is over it, chosen by its side and by no millimetre

- **Status:** accepted; extends [0138](0138-two-parts-stand-beside-each-other-in-a-row-somebody-pulls-together-and-one-at-the-right-is-in-a-row-with-room-before-it.md);
  amends [0068](0068-a-report-is-written-as-a-word-file-by-a-writer-of-its-own-and-what-belongs-to-its-pdf-is-refused.md)
  and [0077](0077-a-report-that-carries-an-e-invoice-is-written-into-a-word-file-as-the-copy-the-runtime-labels-on-every-page.md),
  under which a Word file prints page 1's header in a header of its own
- **Date:** 2026-12-28
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **report-spec,** `src/envelope-window.test.ts`: the measures, and where a row may stand and its
    columns with it, each refused past them.
  - **report-runtime,** `src/address-window.test.ts`: the row found, the white beside it, and what no
    engine places refused.
  - **report-render-pdf,** `src/envelope-window.test.ts`: the row at one height whatever stands over
    it, what follows under the window, and refused where there is no room. Watched failing with the
    row printed as any other.
  - **report-render-docx,** `src/envelope-window.test.ts`: the two rows of page 1, their heights, and
    a copy's label at the top of them.
  - **The corpus,** `src/check-window.ts`, run by `verify` on every PDF with such a row: the address
    whole in what the window always shows, no word and no picture beside it in what it may, by
    measures typed out there; `src/check-docx-window.ts` for a Word file; two fixtures.
  - **report-builder-core,** `src/page-window.test.ts`: which part is asked, what a side brings, why
    it cannot be chosen, and what the rest of the page may no longer do.
  - **The Studio,** `src/preview/printed-window.test.ts`: every template that is a letter, at the left
    and at the right, for each of its sample customers; `src/questions/window.test.tsx`.
  - **In Chromium,** `scripts/gate-window.mjs`: chosen by the three buttons, and read from the
    Download PDF in millimetres of the paper.

## Context

An invoice goes out folded, in an envelope with a window. A row with the address stood wherever
what is over it ended, so that a larger logo moved it. On the templates the address stood in a
window at the left, by luck, and the first line of the table with it: from outside one read what
was bought. None fits a window at the right.

The measures are the Swiss post's for a letter it prints and encloses itself: a C5 envelope with a
window of 50 by 100 mm, at the left or at the right, and an A4 sheet folded once (ePost, "SmartSend
Formatierungsvorgaben", one page for each side, read on 28 December 2026). A sheet slides in its
envelope, so the drawing has two areas:

| From the paper's upper left corner | Window at the left | Window at the right |
| --- | --- | --- |
| Always seen, across | 15 to 95 mm | 117 to 196 mm |
| Always seen, down | 47 to 81 mm | 47 to 81 mm |
| May be seen, across | 0 to 114 mm | 98 mm to the edge |
| May be seen, down | 33 to 95 mm | 33 to 95 mm |

A sketch was shown to the owner, who said yes to it the same day.

## Decision

**A columns block may say `envelopeWindow`, `left` or `right`.** The outermost column on that side
is read through the window. The row stands in the report header, by itself and once, on an A4 page
in portrait. The validator holds its columns to the measures: the address inside what is always
seen, and nothing else in what may be. A report says the side; the millimetres are report-spec's
(`ENVELOPE_WINDOW`), in one place.

**On page 1 the row begins 47 mm down, whatever stands over it, and what follows begins under 95
mm.** The white the report has right over the row and right under it is the window's: over it, it
gives way, and under it, it counts towards the 95 mm.

**What has no room is refused, and never drawn over.** What stands over the address and ends lower
than 47 mm is refused as `content-too-large`, and so is an address taller than 34 mm: six lines at
10 points take 25 mm. A label the runtime puts over a page, a preview's or a copy's, is no part of
the letter: the address stands lower by it where there is no room, and nothing is refused for it.

**The PDF renderer makes the height of white.** pdfmake has no row at a height of the paper but one
drawn free of everything else. So what stands over the row is measured in a pass of its own, and a
spacer of the rest takes the place of the white there.

**A Word file begins page 1 with two rows,** one at least as tall as the page is down to the
address, with everything over it, and one at least as tall as the window may show from there. The
header page 1 prints is in the first of them, and page 1 has none of its own: in a header it would
move the body down by a height that only Word knows. Word 16.0.20625 laid out the files of the
invoice, the quotation and the payment reminder on 28 December 2026, and its own PDFs of them were
read back: the address's first line begins 47.5 mm down in each, and what follows 95.5 mm or lower.
LibreOffice, with another face for the one it lacked, had the invoice's at 47.5 and 96.8 mm.

**Somebody who adapts a page is asked for the envelope.** At the customer's address stand "None",
"Left" and "Right" (`setWindow`). A side brings all of it: the address as wide as the window shows,
what stood beside it on the other side of the page, and the letterhead moved up out of the window
by the white that is in it. "None" gives the row back as it was. The window is drawn on the page,
dashed, while the address or something over it is open. The address is known by what it is: lines
that begin with words of the header, no date or number among them.

**What would be seen in the window is refused before it prints:** a picture made larger, a part put
over the address, white made taller. Only what stands in the window's width counts, a line with a
value in it taken for as wide as it may be: a logo at the other side of the page may grow. Where a picture has more room beside a text than over it, the
reason says beside which. The white around the address is asked of nobody, and the list says that
the window decides it.

**In a window the address stays.** The arrows that move a part by one are off for it, and say why: one
pressed to move it a little took it out. The mouse may still pull it out, and then it is said that it stands
in no window any more. Further down the page it is an address still, and says that one stands in a
window only at the top.

**It was reviewed before anybody was shown it,** by a design critique and by a walk through it as
people of an office, twice. That the sender is said to be seen where it is, the buttons that stay
under the hand as the list changes its order, the arrows, the white that stops at the window and the
row that says which window is set, are what the first round found.

## Consequences

**What it buys.** The address stays in the window as the letterhead grows, and what was bought is
no longer read from outside. Nobody types a millimetre.

**What it costs.**
- **It is one window's measures.** Another envelope has another window. Germany's DIN 5008 has a
  field 45 mm down, 85 by 45 mm, which this address lies in, by teaching material and not by the
  standard, which was not read. A C5/6 envelope's window was not measured.
- **No envelope was held to it.** The measures are the post's drawing, and the proof is the PDF's.
  Whether a printer moves the page, and how a sheet is folded, is seen by who folds it.
- **The invoice has less room.** Its table begins 22 mm lower.
- **What stands over the address may still be seen.** The window's own edge is 39 mm down. The
  letterhead is moved over it where there is white to take, and where there is not, the sender is
  read over the address, as on the quotation. The Studio says so, and offers to make the logo smaller.
- **In a Word file the height is Word's to keep.** A row is at least as tall as it says: lines that
  are taller in Word than the room they have move the address. Three files were laid out by Word by
  hand, and no gate opens one in it.
- **A Word file's page 1 has its header in the body,** a copy's label among it (0077), where a
  person may change it as they may the body.
- **A host with an earlier release refuses a report that has it,** as any property it does not know.
- **Letter paper and a page in landscape have no window.**
- **The room over the address is reckoned where nothing is printed yet,** a line for each text that
  fits one. Where the print finds less, it refuses, and the address says what to do.
- **A page may become two.** The payment reminder's slip goes to a page of its own with the table
  lower, which the Studio says, and that smaller spaces make room.
- **An address is known by its lines.** One that begins with a word typed into the template is not
  asked for a window on the page, and has the field where the template is built.

## Alternatives considered

- **Coordinates.** What follows the address would lie over it or under it. The page is a sequence,
  and one row of it at a height is what the envelope asks for.
- **A kind of its own, an address field.** A row of columns is what the address stands in already,
  with the facts beside it, in every template. A new kind is a change to everything that knows
  kinds, for a side.
- **A setting of the page.** It would name a component that stands elsewhere, and go wrong as that
  is moved or removed.
- **Measures somebody may set.** Nobody in an office knows them, and a report that says 50 mm is
  right for one envelope and says not which. Another window is another name in the format, once
  somebody needs one.
- **Every template with a window from the start.** A letter sent by mail needs none, and the table
  begins lower for it.
- **In Word, a table placed on the page.** What follows is set around it by Word's own rule, over it
  where a line fits there. Nothing here could say where the invoice's table then begins.
- **In Word, a header of page 1's own, and the first row shorter by its height.** The writer measures
  nothing, and Word sets the lines.
