# 0129 — The demo has a German firm's page, whose invoice to a business is an e-invoice, shown as a sheet and as its data

- **Status:** accepted; extends [0127](0127-one-page-beside-the-studio-prints-from-formancy-datas-live-demo-and-may-ask-it-alone.md) by a second firm (formancy.ai-data 0222) and [0128](0128-the-demo-is-in-four-languages-each-at-an-address-of-its-own-and-what-the-firm-wrote-stays-german.md) by a fifth page, and rests on [0027](0027-a-report-carries-one-en-16931-invoice-written-from-the-values-its-page-prints.md) and [0031](0031-an-e-invoice-is-drawn-as-a-pdf-a-3b-that-embeds-its-xml.md)
- **Date:** 2026-12-25
- **Deciders:** Daniel Bacher
- **Verified by:**
  - `apps/demo/src/germany.test.tsx`, over a firm in memory: a quantity moves the
    sheet and the data by one amount, tinted on both, whichever side was up; the XML
    offered is the very file the PDF of the real renderer embeds; a draft's is not
    offered; a person at home gets a sheet that embeds none and a page that shows
    none; the keyboard goes to what was turned up; axe at each view; no word of the
    Swiss firm's on its lists.
  - `apps/demo/src/e-invoice/read.test.ts`: each term read from its own place in the
    XML the runtime writes; a file cut short, or without a term, refused.
  - `packages/report-corpus/src/firm/order-invoice-de.test.ts`: what either customer is
    asked for against the rule the demo's database books by, on both sides of a half
    cent; the XML against the order; the draft's lines and totals against both invoices'.
  - `packages/report-render-pdf/src/order-invoice-de.test.ts`: on the PDF, one amount on
    the page, in the code a phone reads and in the embedded file; a second page; the
    firm's lists whole in euro.
  - `scripts/e-invoice.mjs`: Mustang, KoSIT's validator and veraPDF judge this report's
    e-invoice and its PDF/A-3b on every change, beside the samples.
  - `apps/pages/src/product.test.ts`: the page on invoices leads there in each language.
  - **Not mechanically enforced:** that a sentence about the law is right. Those on the
    page were read against the BMF's FAQ and its letter of 15 October 2026 on 2026-12-25.

## Context

From 1 January 2027 a German business that billed more than 800,000 euro the year
before must send other German businesses e-invoices, and from 2028 nearly every one
must (0027). Report writes them, and said so on a page; its demo made a Swiss
invoice with a QR-bill. Whoever has to send e-invoices next week has seldom seen
one, since the PDF looks as it always did.

## Decision

**A page of its own for a firm in Cologne**, `/report/demo/deutschland/`, in German as
Germany writes it, over the second firm of the same database: Jonas's books instead of
Nora's. The bar says whose firm it is and leads from either to the other. It names no
other language, since it is in none.

**One invoice, two sides.** Where the customer is a business, the sheet can be turned
over: "Blatt (PDF)" and "Daten (XML)". The other side is what the customer's software
reads, laid out for a person, with the file's own words under it. It is read from the
file, and never from the order it was written of: a page that showed the order again
would show what it meant to send. Both sides tint what a change moved.

**The customer decides.** A business gets the e-invoice, a person at home an ordinary
invoice with the note on keeping it that § 14b UStG asks for; the page says which, and
why, under the order. Both carry the code a banking app reads.

**A draft shows its data and does not give them away.** They say "Entwurf" where the
number will be, and there is no file to keep until the invoice is issued.

**The same report is judged with the samples** (0027), so that what a visitor downloads
is of a form the three judges take, though no judge sees the visitor's own.

**The firms share one text for each list**, `house.ts` saying what of it is a country's:
the name, the tax's word, the currency and what a sum is called.

## Consequences

**What it buys.** Somebody who has never seen an e-invoice changes a quantity and sees
it change in both.

**What it costs.**
- **Every sentence once more**, in `speech/de-de.tsx`: Germany's German is not
  Switzerland's, and half of one page in the other's is worse than two files.
- **A reader of e-invoices that reads one form**, the runtime's own. It is the page's,
  not a package's, and refuses what it does not know.
- **No e-invoice to an authority.** A town is sent an XRechnung with a Leitweg-ID; the
  firm has no such customer, and the page shows none.
- **No correction and no final invoice after payments on account**: Report writes both
  since [0130](0130-an-e-invoice-may-correct-another-which-it-names-and-holds-one-note-for-what-was-paid-on-account.md), and the page shows neither.
- **Sentences about the law that age.** "Ab 2027" is read again when the law or the
  BMF's reading of it changes; nothing here notices.
- **A longer run of the judges**, by one sample.

## Alternatives considered

- **The Swiss firm's order as a German invoice.** One page less, and an invoice no firm
  in Bern would send.
- **The XML as a download alone.** What most products offer, and what nobody opens.
- **The data beside the sheet instead of behind it.** Both in sight at once, at half the
  size each, and on a phone one under the other as now.
- **The page's own words read from the order.** No reader to write, and no proof that the
  file says what the page does.
