# 0155 — The logo asks whether it is already on the letter paper, and the Preview offers a mail PDF and a letter-paper PDF

- **Status:** accepted; extends [0133](0133-the-studio-opens-on-the-parts-of-the-page-by-their-names-and-asks-each-what-an-office-would-change.md)
  and [0135](0135-an-account-typed-beside-the-page-counts-once-it-was-read-under-the-old-one-and-a-picture-is-exchanged-where-it-stands.md),
  under which a picture is asked beside the page; numbered while 0153 was held
  by a branch not yet merged, and says so
- **Date:** 2027-01-02
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **The letter-paper print,** `apps/studio/src/preview/letter-paper.test.ts`:
    the logo and the sender of a letterhead, a spacer of the height the mail
    print measured, the invoice without the sender, the address where it was,
    and the mail PDF with both.
  - **The question beside the page,** `apps/studio/src/questions/letter-paper.test.tsx`:
    asked on the logo, No at first; Yes marks the letterhead on the preview
    and offers a PDF to email, a PDF for letter paper, and Word.
  - **The browser gate,** `apps/studio/scripts/gate-letter-paper.mjs`: on the
    invoice in Chromium, Yes marks the preview, the letter-paper PDF has no
    sender and the address where it was, the mail PDF still has the sender,
    Word stays, and No takes that back.
  - **The handbook's words and pictures,** `apps/studio/src/handbook.test.ts`
    and `apps/studio` `test:pictures`.

## Context

An office often prints an invoice on letter paper that already carries the
logo and the sender line, and mails the same invoice as a PDF that must
still show them. The Studio's view **Change** asked the logo for another
file and a size, and offered one PDF, today's print.

Daniel said Ja on 2 January 2027 to the sketch of 2 January: on the logo,
the question whether it is already on the letter paper, **No** or **Yes**;
Yes leaves that place white on the letter-paper PDF and keeps logo and
sender on the mail PDF; the preview marks the block; two buttons, a PDF
to email and a PDF for letter paper. The sketch did not show **No**, nor
what **Save Word** writes.

## Decision

**The choice is the Studio's, not the format's.** The template keeps the
logo and the sender. The mail PDF prints them as today. The letter-paper
PDF is a second render of the same report, in which the stretch from the
logo to the sender, and the white between them, is one spacer of the
height the mail print measured, so the address and what follows stay
where they were. Found by the ids the starters give a letterhead: the
image `logo` at the head of the report or of page 1, and the text
`sender` in the same region.

**Asked on the logo, in Change.** **Already printed on your letter paper?**
**No** or **Yes**. No is the first look, and prints as today: the
letter-paper PDF is then the mail PDF. Yes marks the letterhead on the
preview, which still shows the mail print, and says that on letter paper
the place stays white. Size, margins and alignment stay the ones the logo
already had.

**Two PDFs beside the parts.** **PDF to email** is the mail print. **PDF
for letter paper** is the other. **Build the template** still offers
**Download PDF**, today's print. **Download Word** is the mail print's
Word file, with logo and sender: the sketch did not say otherwise, and a
Word file is what one mails or edits, not what one prints onto letter
paper.

**The choice is not an undo step.** It is not an edit of the report. A
reload, or another starter, begins with No.

## Consequences

**What it costs.**

- A letterhead the starters do not name `logo` and `sender` is not asked.
- The choice lives in the tab. A reload forgets it.
- The preview shows the mail print, marked, not the letter-paper PDF.
- Word is the mail print's, with logo and sender.
- Two renders while Yes is chosen.

**What it forecloses.** Writing the choice into the report; a Word file
for letter paper; showing the letter-paper PDF on the paper while Yes is
chosen.

## Alternatives considered

- **Take the logo and the sender out of the template.** The mail PDF
  would lose them too.
- **Hide them with a condition in the report.** A person adapting a
  template twice a year would be editing a condition.
- **Show the letter-paper PDF on the preview.** The sketch marks the
  mail print.
- **Word as the letter-paper PDF.** The sketch did not show it; Word is
  what one mails.
