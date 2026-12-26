# 0127 — One page beside the Studio prints from Formancy Data's live demo, and may ask it alone

- **Status:** accepted; narrows [0051](0051-the-demo-is-served-under-a-content-security-policy-that-admits-its-own-files-alone.md) for this page's directory, extends [0016](0016-the-data-provider-reads-formancy-data-0-1-0-best-effort.md) by a filter on the detail rows and [0018](0018-the-studio-demo-is-served-at-formancy-ai-report.md) by a third build; extended by [0129](0129-the-demo-has-a-german-firms-page-whose-invoice-to-a-business-is-an-e-invoice-shown-as-a-sheet-and-as-its-data.md) for a German firm and by [0128](0128-the-demo-is-in-four-languages-each-at-an-address-of-its-own-and-what-the-firm-wrote-stays-german.md), in four languages
- **Date:** 2026-12-25
- **Deciders:** Daniel Bacher
- **Verified by:**
  - `apps/demo/src/demo.test.tsx`, over a firm in memory: the page's whole way,
    each sheet read back from the PDF the real runtime and renderer printed. A
    quantity righted against the work report and what it did; no invoice while a
    quantity is none; the button pressed straight after typing; two quantities one
    after the other; a quantity typed just before another order is chosen; the
    order chosen last, whatever was read meanwhile; a save that failed and the next
    that did not; the turnover before and after an invoice; a copy that is gone. axe
    at each state, contrast aside.
  - `apps/demo/src/firm-over-data.test.ts`: what the page asks Formancy Data, and
    the German sentence for each refusal.
  - `scripts/demo.test.mjs`: the page's policy is every other page's but for its own
    directory and one address to connect to, and `_headers` takes the general one
    off before it says this one.
  - `packages/report-corpus/src/firm/order-invoice.test.ts` and the renderer's
    `order-invoice.test.ts`, `turnover.test.ts` and `open-invoices.test.ts`: the
    five sheets on their PDFs, an invoice's total against the rule the demo's
    database books it by, at every sum up to 200 francs, and its code decoded.
  - `packages/report-data-provider/src/read.test.ts`: *asks Data for the binding's
    filter on every page* (watched failing before the provider sent it).
  - **Not mechanically enforced:** that the page works over the real demo. It was
    opened in Chromium over the demo's image, under this policy, on 2026-12-25; no
    gate here starts that image, which is built in Formancy Data's repository.

## Context

The Studio shows a report being made, and Formancy Data's demo shows records
being kept. Neither shows what a firm buys the two for: work that is written down
once and is an invoice, a list of who owes and a year's turnover from then on.

Formancy Data's live demo now has a building services firm to print from
([formancy.ai-data 0215](https://github.com/sharkysan/formancy.ai-data/blob/main/docs/decisions/0215-the-live-demo-has-a-building-services-firm-of-its-own-whose-sums-the-database-keeps.md)):
a server and a PostgreSQL database for each visitor, on the same site.

## Decision

**A private app, `apps/demo`, served at formancy.ai/report/demo/.** It is static as
the Studio is. A press signs the visitor in to Data's demo as the firm's
bookkeeper, and everything after it is asked through `@formancy/data-client` and
`report-data-provider`, resolved and drawn in the page. No server of Report's
stands behind it.

**It may ask one address.** Every other file under `/report/` keeps the policy that
connects nowhere. This page's directory has a rule of its own, the same but for
`connect-src`, which names Data's demo and nothing else.

**The sheet is the page.** It lies there before anything is pressed, and what a
person does is seen on it: the texts that changed are tinted where they print, by
their row, over the drawing and never in the file.

**What is done is done in order.** Saving, reading and printing are jobs that
follow each other, so that nothing typed or pressed while another runs is lost, and
each belongs to its own order, whichever order lies there by then.

**A draft cannot be paid.** Until an order is invoiced its sheet has no payment part
and no number, and says that it is a draft. The two sheets are one definition, the
draft's less those parts.

**The provider's detail rows take a filter**, Data's own terms, sent on every page.
Twelve months of sixty and what is open of seven thousand invoices cannot be asked
for otherwise.

## Consequences

**What it buys.** The two products seen doing one job, on what a customer would run.

**What it costs.**
- **It works only while Data's demo does**, and speaks to the release that demo runs:
  a Data release that changes its answers breaks this page until the provider moves.
- **Ten visitors at once**, shared with Data's own page; the eleventh is told to come
  back, as is a fourth from one internet connection (formancy.ai-data 0227), an office's
  among them. The page says so before a start, with what is kept to count them: a code made
  from the visitor's address, a little over an hour at the most, from which whoever runs
  the demo could work the address out. Three and the hour are that demo's, written here as
  read on 26 December 2026, and nothing fails when it changes them. A start takes about ten seconds.
- **A visitor's copy is gone** some minutes after the last press, and an hour after it was
  made at the latest (formancy.ai-data 0225), and with it what they
  did. How many is that demo's to say, so the page names no number.
- **German alone.** The firm, its articles and its sheets are, and the page is.
- **Nothing in the data says that a filter narrowed it.** A report of part of the
  records says so in its own words.
- **An app here depends on Formancy Data's client**, which no published package but
  the provider may.

## Alternatives considered

- **In the Studio.** One page for everything, and the Studio's promise, that nothing
  typed into it leaves it, would be gone.
- **Recorded answers in place of a server.** Nothing to start and nothing to wait
  for, and nothing changed that anybody could not have drawn.
- **The payment part on the draft too.** The slip is the finest thing on the sheet,
  and whoever holds it can pay it.
- **A gate here that starts Data's image.** It would be built from another
  repository's source on every pull request, or pulled from a registry it is not
  published to.
