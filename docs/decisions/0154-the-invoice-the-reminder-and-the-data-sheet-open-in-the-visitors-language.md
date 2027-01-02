# 0154 — The invoice, the reminder and the data sheet open in the visitor's language

- **Status:** accepted; supersedes [0082](0082-the-studio-opens-on-the-invoice-and-lists-it-first-and-the-corpus-keeps-its-order.md)'s
  cost "A German first look"; extends [0114](0114-the-studio-opens-in-the-visitors-language-and-the-editor-changes-the-one-it-speaks-while-a-person-works.md),
  under which the Studio's own words follow the visitor, and [0063](0063-a-reports-own-words-are-written-in-each-language-it-declares-and-a-render-names-the-one-it-prints-in.md),
  under which a report's words are written in each language it declares;
  the invoice's French and English parties are [0024](0024-the-invoice-comes-in-four-languages-as-samples-and-a-qr-bill-page-shows-them.md)'s
  samples; numbered while 0153 was held by a branch not yet merged, and says so
- **Date:** 2027-01-01
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **The invoice prepared for the page,** `apps/studio/src/starters/codec.test.ts`:
    the plugin hands the page the invoice written in four languages, with
    each language's sample beside it; the first sample customer of French
    and of English is that language's, the others stay the German ones;
    every other starter as the corpus has it.
  - **Which language a starter prints in,** `apps/studio/src/workspace.test.ts`:
    the invoice, the payment reminder and the product data sheet open in
    the language the Studio is read in; the quotation stays German, the
    inspection English; a blank report is begun in the visitor's language.
  - **What a visitor sees,** `apps/studio/src/visitor-language.test.tsx`:
    French opens the invoice with the firm in Lausanne and the customer
    in Genève, and names its parts in French; English with Basel; German
    with Zollikofen and Bern. The reminder and the data sheet open in
    French and in English, still from Zollikofen. A word changed in
    French stays when German is chosen and French again; a size changed
    stays in every language.
  - **The sample firm is no undo step,** `packages/report-core/src/session.test.ts`,
    `rewrite`: every document the session holds is rewritten, and Undo
    still takes a person's edit.
  - **A text's words in another language,** `packages/report-builder-core/src/questions.test.ts`:
    beside the page a text in another language is asked as a field a run.
  - **A part put on a report in several languages,** `packages/report-builder-core/src/page-kinds.test.ts`:
    each language it declares gets the new words, a default in that
    language's words, and Undo takes them with the part.
  - **A signing place whose caption is still the default,** `packages/report-builder-core/src/signing-place-fields.test.ts`:
    each language holds that default, Date brings the date's word, and
    each language gets it.
  - **The browser gate,** `apps/studio/scripts/browser-test.mjs`: Chromium
    opens the Studio in English, so the invoice's pictured page is the
    English sample's, and the reminder and the data sheet are held to
    the English print; arranging types a new text beside the page, since
    writing on the paper is the report's own language; a language added
    is added to the quotation, which is German alone.

## Context

The Studio opens in the visitor's language (0114). The invoice it opens
on was in German for German-speaking Switzerland, whatever that language
(0082). A visitor who read French met "Facture" on the bar and "Rechnung"
on the paper, with Formancy Haustechnik AG in Zollikofen. The payment
reminder and the product data sheet already held French and English
words, and still opened in German.

The invoice in French and in English is already a sample (0024), with
the firm, the customer and the addresses of that language. A payment
part's parties are not words a translation writes: a French slip needs
the sample's creditor, not a translated heading over a German firm.

0082 rejected a starter picked by the visitor's language: those invoices
were samples, not starters, and the README's pictures and the browser
gate would have to take every one. The samples stay samples. The Studio
now opens the one invoice in the visitor's language, billed as that
language's sample, and the corpus keeps its German starter.

## Decision

**The invoice, the payment reminder and the product data sheet open in
the language the Studio is in,** where the report has that language. The
Preview prints it, and the list beside the page names its parts in the
same language.

**The invoice is billed as that language's sample.** French: Formancy
Technique du Bâtiment SA, Chemin des Artisans 7, 1004 Lausanne, and
Boulangerie Favre SA, Rue du Marché 18, 1204 Genève. English: Formancy
Building Services AG, Gewerbestrasse 14, 4053 Basel, and Riverside Coffee
Roasters AG, Rheingasse 21, 4058 Basel. German stays Formancy Haustechnik
AG in Zollikofen and Bäckerei Müller AG in Bern. The reminder and the
data sheet keep the firm in Zollikofen; their words change, their
addresses stay as the data holds them.

**The corpus's `STARTERS` stay as they are.** The plugin prepares the
invoice for the page (`starters/prepare.ts`): the four-language report,
and each language's sample beside it. The samples, the PDF tests and the
README's table still read the German starter.

**A language switch keeps the session.** Size, bold, colour, a picture,
a space, an account and a place stay. A word stays in the language it
was written in: "Facture" changed to "Facture janvier" is still that
when French is chosen again, and German shows "Rechnung". The sample
firm follows the language while the slip still names a sample firm; one
a person wrote stays. That rewrite is no undo step (`session.rewrite`).

**A starter that has only German words stays German.** The quotation is
one. The inspection stays English. Translating by opening would invent
words nobody wrote.

**The Studio still speaks no Italian.** An Italian browser opens English,
as 0114 has it. The invoice, the reminder and the data sheet then print
in English.

## Consequences

**What it costs.**

- The first look differs from one visitor to the next: a German invoice
  from Zollikofen, a French one from Lausanne, an English one from Basel.
  The browser gate's Chromium is English, so it holds the English print.
- The corpus's pictures of the starters stay German. The Studio as a
  visitor opens it does not.
- The invoice's other sample customers stay the German ones; the first
  is that language's. A reminder's street names stay as the data holds
  them.
- A name a person wrote on a part stays. The German default names are
  shown in French or English only while they are still those defaults.
- Writing on the paper is still the report's own language. In French or
  English the words of a text are in the properties, and beside the page.
- A part put on the page keeps each language whole. Its own words are the
  report's language. Each other language it declares gets that default in
  its words, or the own-language word where the default has none, so the
  page a visitor is looking at still prints. A signing place whose caption
  is still that default in every language still brings the other mark's
  word, and each language gets it.

**What it forecloses.** Opening every visitor on the German invoice.

## Alternatives considered

- **Keep the German first look.** A visitor who reads French still met
  "Rechnung" under "Facture".
- **Open on `INVOICE_FR` or `INVOICE_EN` as further starters.** Each
  would be a thirteenth starter in `samples/`, the README's table and
  the e-invoice gate, which 0082 already refused.
- **Translate the German parties.** A payment part's creditor is not a
  word a translation writes; the slip would still name Zollikofen.
- **Pick a starter by the browser's language.** The Studio opens on the
  invoice (0082); the language of that invoice is what changes.
