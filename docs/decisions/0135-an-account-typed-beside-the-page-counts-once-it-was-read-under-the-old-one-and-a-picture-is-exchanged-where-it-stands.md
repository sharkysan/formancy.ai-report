# 0135 — An account typed beside the page counts once it was read under the old one, and a picture is exchanged where it stands

- **Status:** accepted; extends [0132](0132-a-page-is-asked-about-part-by-part-each-part-worked-out-from-the-outline-and-each-question-a-field-it-already-has.md)
  and [0133](0133-the-studio-opens-on-the-parts-of-the-page-by-their-names-and-asks-each-what-an-office-would-change.md),
  whose second view it calls "Build the template"; extends
  [0033](0033-a-person-adds-an-image-in-either-builder-and-the-host-keeps-its-bytes.md);
  amends [0039](0039-a-person-selects-a-reports-qr-bill-and-edits-it-field-by-field-in-either-builder.md),
  which left a reference the data gives beside a QR-IBAN where it was, and
  [0044](0044-a-person-edits-a-reports-e-invoice-in-either-builder-one-term-a-field-in-groups.md),
  under which two places that write one account, beside a third that reads it from the
  data, could not be changed; extended by
  [0136](0136-the-page-is-worked-on-where-it-is-printed-in-blocks-a-reader-sees-with-the-same-acts-in-the-list-beside-it.md),
  under which `addImage` puts a picture at a place of the page too
- **Date:** 2026-12-27
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **report-builder-core,** `src/payment-places.test.ts`: an account, its BIC and its name
    written in the code and in every line that prints them, in every language, in one undo
    step, and no other line touched; `src/payment-question.test.ts`: what is said of an account
    while it is typed, the BIC asked with another bank, the reference that goes and comes back,
    and which terms are asked; `src/payment-part.test.ts`: an ordinary IBAN takes a reference
    the data gives with it; `src/e-invoice.test.ts`: two written places beside one the data
    gives; `src/image-size.test.ts`: a picture's box as it is exchanged and stepped. Each new
    case on the places watched failing with the following left out.
  - **The Studio,** `src/questions/payment.test.tsx`: nothing changes until the new account is
    taken, Enter leads to the button and does not press it, an account not taken waits and is
    said to wait, and a picture exchanged and refused.
  - **In Chromium,** `scripts/gate-questions.mjs`: an account typed with real keys, a digit
    wrong and then right, left waiting, taken, and read back from the QR code on the Download
    PDF; on the euro invoice the code and the line beside it both read from that PDF; a logo
    exchanged through the platform's file chooser; each undone.

## Context

0133 left the account and the pictures to the builder. They are what an office changes when
it moves to another bank or gets a new logo, and the two worst things to look for among
fourteen fields. An account is also no field like another: a digit swapped pays somebody
else, or nobody. And typed into the template invoice, an ordinary IBAN made the page vanish.
Its reference comes from the data, 0039 left such a reference alone, and SIX allows an
ordinary IBAN no QR reference, so every bill was refused.

Two reviews of the first version, on 27 December 2026, found the same thing apart from each
other: on the euro invoice the code paid the new account, and the line beside it printed the
old one, with nothing said. Both also lost an account they had typed and not yet confirmed.

The view's second name was "All settings". It read as preferences of the program, and not as
the place where a template is made.

## Decision

**A payment is one thing, wherever the page names it.** The QR-bill, the e-invoice, each EPC
QR code and the lines that print them: where one's account, BIC or name is changed, every
place that named the same payment changes with it, in one undo step (`payment-places.ts`).
That holds in the builder's fields too. An account is found in any text, however it is
spaced; a BIC and a name only at the end of a line beside the account, since the firm's name
elsewhere is the firm's. A line's words in another language follow. Another account's line
stays.

**An account is checked at every key and changes nothing until it is taken.** What is wrong
is said for somebody with a bank statement: a digit is wrong or two are swapped, too long,
not of Switzerland or Liechtenstein. A right one is shown under the old one, both in fours,
with what changes with it. At another bank its BIC is asked for in the same place, since no
rule holds a BIC to an account and the old one stayed. One button takes it, the action
`setAccount`. Enter leads to the button and does not press it. `checkAccount` says all of
this and asks report-core whether the report takes it, by the very command `setAccount` runs.

**What is typed and not taken is kept, and said to wait,** on its part, at the list's foot and
over the page, while the part is closed, the other view is open or another template is shown.

**A QR reference goes with its QR-IBAN, also where the data gives it,** and comes back when a
QR-IBAN is typed again in the same visit. Without one to bring back, SIX's example stands
there as before, and the view says where to replace it.

**A line that prints the account or the BIC leads to where it is changed,** and one that
prints another than the code in the same block, a digit typed wrong among them, is marked
there and said over the page.

**A picture is exchanged where it stands.** `addImage(file, into)` keeps the file as 0033
does, draws it in the image it is given and lets go of the old one where nothing else draws
it, in one undo step. Its box takes the new picture's proportions and as much of the page as
the old one had, so that a wide wordmark is no line in a square. "Smaller" and "Larger" are
`resizeImage`, both sides by a quarter, never wider than the column it stands in and no side
under 5 mm.

**The view the builder stands in is called "Build the template".**

## Consequences

**What it buys.** A new account and a new logo without the builder, and an ordinary IBAN on
the template invoice prints. No edit of a person's leaves a code and its line paying two
accounts, unless they type over the line itself.

**What it costs.**
- **A right account of somebody else's is taken.** The check digits find a slip of the hand,
  not another person's account. The page asks for a look and cannot do more.
- **Only this view says that a line and its code differ,** and never of a name. It is no
  diagnostic of report-core's: a page may print a second account of the firm's, and which of
  them is meant is not written in a report. So the builder, a final render and an agent say
  nothing of it.
- **A line whose account is put together from several runs, or comes from the data, does not
  follow.** Nor does an account in a table, a chart or an image.
- **An account is two presses more** than any other field, and only here: in the builder it
  is written as it is typed.
- **An account not taken is kept by the page alone,** and gone when it is loaded again.
- **The BIC is asked for by the first eight characters of the bank's part of the account,**
  Germany's length. Where a country's code is shorter, it is asked for another account of the
  same bank too.
- **An exchanged picture is kept by the host for good,** the old one too, as undo needs it
  (0033). It is not cut or moved here.
- **The seller's address in an e-invoice is changed in the builder,** and the line that
  prints it on the page is its own.

## Alternatives considered

- **Taking an account as it is typed,** as every other field does. The last digit would change
  whom every bill pays, and the reference with it, before anybody had read either.
- **A dialog that asks "Are you sure?"** It is pressed away unread; the old and the new one
  under the other are what there is to read.
- **Saying that the line is still the old one, and leaving it.** It is one more thing to do,
  found by whoever reads the sentence, and the bill is wrong until then.
- **Dropping the BIC with the old bank.** In the EEA a code needs none, but a line that prints
  the old one would stay, and an account in Switzerland needs one.
- **Making a QR reference from the data for an ordinary IBAN.** SIX gives an ordinary IBAN a
  creditor reference (ISO 11649) at most, which is another number the bookkeeping has to know.
- **Millimetres for the picture.** They are in the builder; nobody in an office knows how wide
  a logo should be, and everybody sees when it is right.
