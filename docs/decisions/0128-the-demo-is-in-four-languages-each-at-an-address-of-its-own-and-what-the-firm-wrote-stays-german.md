# 0128 — The demo is in four languages, each at an address of its own, and what the firm wrote stays German

- **Status:** accepted; extends [0127](0127-one-page-beside-the-studio-prints-from-formancy-datas-live-demo-and-may-ask-it-alone.md), whose page was German alone, and rests on [0063](0063-a-reports-own-words-are-written-in-each-language-it-declares-and-a-render-names-the-one-it-prints-in.md); extended by [0129](0129-the-demo-has-a-german-firms-page-whose-invoice-to-a-business-is-an-e-invoice-shown-as-a-sheet-and-as-its-data.md), whose German firm has a page in German alone
- **Date:** 2026-12-25
- **Deciders:** Daniel Bacher
- **Verified by:**
  - `apps/demo/src/demo.test.tsx`, *the page and its sheets are in %s, from the
    order to the year*: the whole way in each language over a firm in memory, with
    no German word left on the page or, read back from the PDF, on a sheet; what the
    page says an invoice comes to is on the sheet as the page writes it; each link
    resolved from the page's own address; axe at each view. And *knows the visitor's
    invoice still, in whichever language* and *forgets it where the copy is another one*.
  - `apps/demo/src/speech/speech.test.ts`: every sentence is there in each language
    and is not the German one; French keeps a double mark with its word; the four
    pages' heads name their language, their own address and the others'.
  - `packages/report-corpus/src/firm/firm-words.test.ts`: every sheet has every word
    in every language and no other, by report-core's diagnosis.
  - `packages/report-render-pdf/src/firm-languages.test.ts`: the six sheets print
    whole in the three languages, on the PDF.
  - `apps/pages/src/product.test.ts` and `scripts/demo.test.mjs`: each product page
    leads to the demo in its own language, where the deploy stages it.
  - **Not mechanically enforced:** that a sentence means what the German one does.
    They were read against each other once, on 2026-12-25, by a model's review and by
    nobody of Romandy or Ticino.

## Context

The product's pages are in German, French, Italian and English, and led from each to
a demo in German. A French-speaking firm was shown somebody else's.

That a report prints in the language it is asked for, its slip, dates and amounts
with it, is one of the things Formancy Report is bought for (0063), and the demo did
not show it.

## Decision

**One address for each language.** `/report/demo/` stays the German page; `fr/`, `it/`
and `en/` under it are the others: four HTML files over one script, which reads its
language from `<html lang>`. Each names the other three to search engines, and the
bar links them. A product page leads to the demo in its own language.

**One template for each sheet.** The firm's six reports hold their words in the three
languages as translations (0063), in the terms the invoice starters use, and the page
asks for its own language's print. No sheet is written twice.

**What the firm wrote stays German.** Its articles and its customers are data, as a
firm in Bern keeps them, and an invoice in French over German articles is what such a
firm sends to Lausanne. The page says so before the demo starts.

**Its headings are translated on the way.** The database names a month "Mär 26", an
article group "Heizung" and a table "Kundschaft". Between the firm and the sheet the
page writes the month from its date and looks the others up; what it does not know
prints as the database has it.

**Every sentence is in one object for each language**, whose shape the compiler holds.
Amounts, quantities and days come from `Intl` in the Swiss locale the sheet is printed
in, so that the page and the sheet write one number alike.

**A change of language loses nothing.** It loads another page, over the same copy. The
tab keeps which invoices are the visitor's own and the year before the first of them
(`visit.ts`), and drops both where the demo has made another copy meanwhile: an order
it saw invoiced waits there for its invoice.

## Consequences

**What it buys.** Whoever reads French, Italian or English sees their own invoice, and
sees that the template was one.

**What it costs.**
- **Four of every sentence.** A change to what the page says is made in four files,
  three of them in languages no test can read.
- **Changing the language starts the page again**, at its opening, one press from where
  the visitor was.
- **A heading the demo's database gets later is German** on the other three pages until
  it is added here.
- **Formancy Data's own demo is in English**, and so is the page the last view leads to.

## Alternatives considered

- **One address, in the visitor's language**, as the Studio has it (0114). A link from
  the French page would open what the browser prefers, and a search engine would know
  one of the four.
- **Changing the language in place.** Nothing would start again, and every sentence
  already said, every sheet already printed and the address would have to change
  beneath a person at work.
- **A database in each language.** Four images to build and to start, to translate the
  names of screws.
- **A report for each language.** Three more of each sheet, to be kept alike by hand:
  what translations are there to end.
