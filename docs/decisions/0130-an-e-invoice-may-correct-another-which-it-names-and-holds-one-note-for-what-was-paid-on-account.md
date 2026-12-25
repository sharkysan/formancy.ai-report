# 0130 — An e-invoice may correct another, which it names, and holds one note, in which a final invoice says what was paid on account

- **Status:** accepted; extends [0027](0027-a-report-carries-one-en-16931-invoice-written-from-the-values-its-page-prints.md), whose costs named both as missing, for either kind of e-invoice ([0038](0038-a-reports-e-invoice-may-be-an-xrechnung-3-0-whose-xml-a-host-takes-and-whose-pdf-is-its-labelled-copy.md)), and [0044](0044-a-person-edits-a-reports-e-invoice-in-either-builder-one-term-a-field-in-groups.md) by their fields
- **Date:** 2026-12-25
- **Deciders:** Daniel Bacher
- **Verified by:**
  - `packages/report-spec/src/validate-e-invoice.test.ts`: type 384 without the
    invoice it corrects, and any other type with one, refused; the number a token; a
    note of several lines taken and a blank one refused.
  - `packages/report-core/src/diagnostics/parts.test.ts`: every expression in the three
    terms compiled where it stands.
  - `packages/report-runtime/src/cii.test.ts` and `e-invoice-terms.test.ts`: each at the
    path and in the order the schemas ask, the rest of the file byte for byte as it was;
    a note and a date the data gives as nothing left out; a correction whose data names
    no invoice refused.
  - `packages/report-corpus/src/starters/e-invoice.test.ts`: a correction below nought and
    a final invoice, their totals against `BigInt`, their pages against their XML, the
    note among them, and nothing on the correction that asks the buyer to pay.
  - `scripts/e-invoice.mjs`: Mustang, KoSIT's validator and veraPDF take both, and
    BR-DE-26 is the rule this one was read against.
  - `packages/report-builder-core/src/invoice-fields.test.ts`, and the scenario "make the
    invoice a correction" that both builders play in three languages.
  - **Not mechanically enforced:** that a correction says what was wrong, or that a note
    adds up to the amount paid.

## Context

A German seller that must issue e-invoices, from 1 January 2027 or 2028 by its turnover,
corrects one by an e-invoice too, "unter Verwendung des Rechnungstyps für eine
Berichtigung", and takes payments on account off a final invoice as one sum, with their
details in a free text, until 30 June 2030 (the BMF's letter of 15 October 2026, Rn. 20
and 3). Report wrote neither, so such a seller needed another tool for both.

What a correction must do is § 31 Abs. 5 UStDV's: refer "spezifisch und eindeutig" to
the invoice it corrects. How it does it is open: the letter says no type is settled for
one that replaces, one that adds to and one that credits, and takes any that fits as long
as all the documents together say what was supplied (Rn. 20 and 21).

What a final invoice must take off is § 14 Abs. 5 UStG's: the payments received before
the supply and the tax on them, where they were invoiced.

## Decision

**A type for a correction, 384, and the invoice it corrects** (`corrects`, BG-3): its
number (BT-25), and its issue date (BT-26) where the data gives one. The two stand
together or not at all. A 384 that names nothing is a second invoice for one job; an
ordinary invoice that names another claims to correct it.

**The author says how it corrects.** The whole invoice again, as it should have been, or
the difference alone, in lines of negative quantities: both are the same type, the same
reference and the same rules, and Report favours neither.

**One note** (`note`, BT-22), of as many lines as it needs, read as any text of the
e-invoice is. A final invoice is an ordinary one (380) with an amount paid (BT-113) and
a note that says what each payment was, without VAT, and the VAT on it. The host writes
that text: how many payments there were, only its data knows.

**Choosing the type is one step.** In a builder, 384 brings the invoice it corrects with
it, with words where its number will be, and leaving it takes them away; the live region
says so. Either alone would be refused, and the choice could never be made.

## Consequences

**What it buys.** The two e-invoices a German firm needs beside the ordinary one, taken
by the judges that take the others.

**What it costs.**
- **Nothing knows the invoice that is corrected.** Report holds one report and its data.
  A number nobody issued, or a difference that is not one, prints.
- **Words where a number belongs.** A correction made in a builder says "Number of the
  corrected invoice" until somebody gives it, and nothing warns that it still does.
- **A note is a text.** Nothing adds it up against the amount paid, and the page prints it
  only where the author put it there too, as with every text of an e-invoice (0027).
- **A sum and a text are good until 30 June 2030**, as the letter reads the law. After
  that, or for a buyer whose software wants each payment as data, this is not enough.
- **No credit note.** Type 381 is still refused (below).
- **An invoice for a payment on account is an ordinary one**, 380: neither 326 nor 386.
- **0.4.0 and earlier refuse such a report whole**, as every property they do not know.
- **The administration's own directive was not read.** The letter points to Abschnitt 14.8
  Abs. 7 and 8 of the UStAE for what the details are; no public copy that was tried
  gave them on 25 December 2026. The sample gives each payment's invoice, day, net amount and tax. None
  of this is a tax adviser's reading.

## Alternatives considered

- **A credit note, 381.** Its amounts are what the seller owes, so the amount due, the
  payment account and the code a banking app reads would each mean the reverse of what
  they mean on every other sheet, and a page that kept its code would ask the buyer to
  pay what they are owed. In Germany its name is taken as well: a "Gutschrift" is the
  invoice a buyer writes. The letter needs none of it for a correction.
- **Naming the invoices before on a final invoice too.** EN 16931 allows it by the same
  group. The D16B schema XRechnung is judged by takes one reference, so an invoice after
  two payments on account could name one of them.
- **Several notes.** EN 16931 allows them (BG-1, 0 to n), each with a subject code. One
  text of several lines says what several would, and a list needs its Add, its Remove and
  its order in both builders. A buyer who asks for a note by its code is not served.
- **A list of payments, from which the runtime writes the note.** It would add up by
  construction, and put sentences of a tax document, in each language, into the runtime.
  It is worth another look when the letter's easing ends and the format has terms for it.
- **An attachment the invoice names**, the letter's other way (Rn. 4): a file inside the
  file, for what four lines say.
- **The type read from the reference**, with no code to choose: BT-3 is the first thing a
  receiver sorts by, and a report that names it can be read without knowing the rule.
