# 0098 — A reader who would run Report in production is asked to request a licence, its price on request, from the README's top and the start page's hero

- **Status:** accepted, on the owner's decision of 20 December 2026 to
  sell the framework: the call to action is requesting a licence, price
  on request, in English and German texts he gave; extends
  [0056](0056-the-start-page-leads-with-a-card-for-each-topic-report-is-built-around-every-card-on-the-site-names-the-tests-it-rests-on-and-no-page-compares-report-with-another-product.md),
  whose start page's hero gains a fourth action and whose licence
  section the request, under a heading of its own
- **Date:** 2026-12-20
- **Deciders:** Daniel Bacher
- **Verified by:** the pages' suite, which CI's `test` job runs, and
  `pnpm test:repo`. What each case holds:
  - **`apps/pages/src/product.test.ts`.** On the start page in every
    language, the hero's last action says the request's heading and
    leads to `#request-a-licence`, the licence section's last heading,
    whose one paragraph after it is the last of the section and links
    mail to the licence's address and to nothing else.
  - **`apps/pages/src/checks/links.ts`, in `checks.test.ts` and
    `site.test.ts`.** A page's mail link names the address `LICENSE.md`'s
    section names, read by the build, or the site is refused, as it has
    been since the footnote linked it
    ([0021](0021-the-product-pages-are-static-html-in-four-languages-beside-the-studio.md)).
  - **`apps/pages/src/checks/wording.ts` and `body.ts`, in the same
    suites.** No page states an amount of money but one a picture
    prints, and the start page's JSON-LD makes no offer, as since
    [0028](0028-the-euro-invoice-comes-as-samples-from-six-euro-countries-and-an-epc-qr-code-page-shows-them.md)
    and 0056: the request can name no price without failing them.
  - **`scripts/licence-status.test.mjs`, in `pnpm test:repo`.** Every
    mail link a tracked Markdown document holds, the README's request and
    its licence sentence among them, names the licence's address
    (`strayMail`), each link's address read as written (`mailLinks`).
  - **`scripts/release-report/limitations.test.mjs` and
    `scripts/architecture.test.mjs`, in `pnpm test:repo`.** This record's
    costs are in `docs/release/limitations.json`, a section of the
    architecture links it, and 0056, whose Status line it changed, was
    read again and stamped.

  Each guard this record adds was seen failing on 20 December 2026 with
  what it guards undone, then passing with it restored: the hero's fourth
  action taken out failed `product.test.ts`, and so did the offer moved
  above the licence's table, both while the case still named the offer
  of a design partnership this one replaced, by the anchor `#partners`;
  the case is the same with the request's names. The README's offer
  sending mail to `info@formancy.ch` failed `licence-status.test.mjs`,
  naming the README and the address.

  What holds nothing:
  - that each text says that production needs a licence, that its price
    is on request and where to write, and nothing more, in English and
    German as the owner gave them and in the French and Italian written
    to match: review's, as every sentence outside a card is (0056);
  - that the README's link at its top lands on the request's heading,
    which GitHub's anchors resolve and no check follows;
  - a mail link written otherwise than as Markdown's inline link, an
    HTML `<a>` or a reference-style link, which `strayMail` does not
    read; and the inline link's form written as code in a document,
    which it reads as a link;
  - whether a reader who writes is answered.

## Context

`LICENSE.md` has said since its Version 1, in force from 14 October
2026, how a production licence is had: "Production licences are
requested from the Rightsholder at info@formancy.ai." Its section 9 also
says that the software has no published price.

The README's licence table said "Paid licence" for running it in
production, and its licence sentence where to request one. The start
page said the same in its licence section, at its foot. Its hero offered
the Studio, the guide and the source: everything a reader who evaluates
needs, and nothing for a reader who has evaluated and wants to run it.
That reader met "paid", an address at the end of a page, and no word on
what to do.

On 20 December 2026 the owner decided to sell the framework, and that
the call to action is requesting a licence. He gave its words: the
action "Request a licence", "Lizenz anfragen" in German, and the offer

> Running Formancy Report in production needs a licence. Price on
> request: write to info@formancy.ai with what your application prints.

> Für den Einsatz in Produktion braucht es eine Lizenz. Preis auf
> Anfrage: schreiben Sie an info@formancy.ai, was Ihre Anwendung drucken
> soll.

French and Italian are written to match, and nothing else is promised.
An offer of a design partnership, decided earlier the same day, was
replaced by this one before it left its branch. `LICENSE.md` is not
changed.

## Decision

**The README asks from its top.** Beside "Open the Studio", "Download
the samples" and "Get started", a fourth link, "Request a licence",
leads to a section of that name after *What it does*, which holds the
owner's text: "a licence" links the licence's table, and the address is
a mail link to `info@formancy.ai`.

**The start page asks from its hero.** A fourth action, quiet as the
guide's and the source's are, so that the Studio stays the one action
that stands out there, leads to `#request-a-licence`: the licence
section's last heading, after the terms a licence is had under, so that
no row of the terms stands under the request's heading. Its one
paragraph is the offer, the address the licence's, read from
`LICENSE.md` by the build as the footnote's is (`inputs.licence.address`),
and a mail link.

- **The words.** The heading is the action's words, one string in each
  copy (`actions.request`): "Lizenz anfragen", "Demander une licence",
  "Richiedere una licenza" and "Request a licence". The offer is
  `licence.offer`, the owner's English and German, and the French and
  Italian to match: "Prix sur demande", "Prezzo su richiesta".
- **What it does not say.** No price, no range, no date by which there
  will be one, no discount, no support level and no licence metric. What
  a licence costs, and what it is counted by, is the owner's to answer
  each team by mail.
- **Where it is not.** The topic pages keep their status's sentence on
  the licence, which says what is free and what is paid and links the
  address (0081), and carry no request. The JSON-LD still makes no
  offer (0056).

**A mail link in a document names the licence's address.**
`scripts/licence-status.mjs`, which already holds every document's
licence sentence to `LICENSE.md`, holds every mail link a tracked
Markdown document holds to the address its section names, so the
README's request cannot send a reader elsewhere, as the pages' link
check already holds every page's.

## Consequences

**What it buys.**
- **A reader who would run it in production is told what to do,** on
  the first screen of the README and of the start page, in the four
  languages the pages speak.
- **One address, the licence's.** The pages read it from `LICENSE.md`,
  and every mail link in a page or a Markdown document is held to it.
- **No promise beyond the licence.** "Price on request" is what a
  licence that publishes no price already means, so the request adds
  nothing anybody could hold the rightsholder to that `LICENSE.md` does
  not.

**What it costs.**
- **A reader learns no price here.** A team that must budget before it
  writes has nothing to budget with, and learns what a licence costs,
  and what it is counted by, only by writing.
- **`LICENSE.md` says more than the pages.** Its section 9 still says
  the plan is to set the price once the first design partners have
  established what the software is worth to them, which the README and
  the pages do not repeat: a reader of the licence meets a plan the
  pages are silent on, and a later change to that section fails nothing
  here, since `licence-status.mjs` reads the version line and the
  address alone.
- **The request is said by hand.** In the README and in each of the
  start page's languages. It stands under no page status, since a
  release does not change it, so no release commit reads it again.
- **The same sentence twice in the section.** The licence section's
  intro already says production needs a paid licence, and its footnote
  where one is requested; the request says both again, under its own
  heading at the section's end, where the hero's action lands.
- **A fourth action in the hero.** On a narrow screen the four wrap to
  more lines; the pages' browser gate measures that nothing scrolls
  sideways, and how it looks is review's.
- **A copy near its bound.** `product-copy.tsx` holds 585 lines on
  20 December 2026, against the 600 `scripts/source-size.test.mjs`
  allows: the next words added to the start page split it by the reason
  to change, the licence's words into a file of their own the likeliest.
- **Translations nobody reviewed.** The French and Italian are their
  author's, as the rest of the pages' are (0056).
- **The README's anchor and an HTML mail link, by review.** The link at
  the README's top is followed by no check, and `strayMail` reads
  Markdown's link alone.

**What it forecloses.** Nothing that cannot be undone. The action, the
section and the README's link can go once a price is published, and the
guard on mail links holds whatever replaces them.

## Alternatives considered

**A design partnership, the first licences to teams that put it into
production early, the price set once they have seen what it is worth to
them.** The offer decided first on 20 December 2026, in the words of
`LICENSE.md`'s section 9. Lost the same day to the owner's decision to
sell the framework: the call to action is buying a licence.

**A price, or a range, on the page.** Lost: there is none to publish,
and section 9 says so.

**A discount, a support level or a licence metric.** Lost: none was
decided, and a promise on a page is one a reader can hold the
rightsholder to.

**A form to request one with.** Lost: the pages are static HTML that
runs no script (0021) and asks no other site for anything
([0023](0023-the-studio-and-the-pages-serve-their-own-faces-and-ask-no-other-site-for-anything.md));
a form needs a server or another site.

**The hero's action straight to a mail link.** Lost: a press that opens a
mail program surprises a reader who wanted to read first, and the terms
would then stand nowhere a reader sees before writing. The action leads
to the request, whose paragraph holds the mail link.

**The action to the licence section's own heading,** with the request
under its intro. Lost: there it would say again, in the next sentence,
what the intro has just said, and the table and the footnote would stand
between a reader and nothing. At the section's end it follows the terms
it is made under.

**The request on every topic page.** Lost for now: each topic page's
status already says what is paid and links the address (0081), and
every topic page in every language would be one more text to keep by
hand.

**"Contact sales" or "Buy a licence".** Lost: the first names a team
and a process that do not exist; the second promises a purchase a page
cannot complete, where the price is on request.

**The README's section generated from `LICENSE.md`,** as its licence
sentence is. Lost: the request is the owner's words, not the licence's,
so a generator would hold a copy of them anyway. The address, which is
the licence's, is checked instead.
