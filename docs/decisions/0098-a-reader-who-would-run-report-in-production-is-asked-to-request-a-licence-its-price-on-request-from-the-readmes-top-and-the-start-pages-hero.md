# 0098 — A reader who would run Report in production is asked to request a licence, its price on request, from the README's top and the start page's hero

- **Status:** accepted, on the owner's decision of 20 December 2026 to
  sell the framework, "ich will ja das framwork verkaufen?": the call to
  action is requesting a licence, price on request, in texts proposed in
  German, French, Italian and English, of which the owner approved the
  German with "ja passt"; extends
  [0056](0056-the-start-page-leads-with-a-card-for-each-topic-report-is-built-around-every-card-on-the-site-names-the-tests-it-rests-on-and-no-page-compares-report-with-another-product.md),
  whose start page's hero gains a fourth action and whose licence
  section gains the request, under a heading of its own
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
    mail link a tracked Markdown document holds, read by `marked`'s
    lexer -- an inline link, with a title or in angle brackets, a
    reference and its definition, an address in angle brackets and one
    GitHub links by itself, each a form GitHub renders as one -- sends
    mail to the
    licence's address alone, in any case, each recipient a `to`, `cc` or
    `bcc` after its `?` adds read too and a subject or a body naming
    nobody, a link whose words are an address, read as GitHub renders
    them, code and emphasis as their text, shows the address it sends mail
    to, and a mail link that names no recipient is said to send mail to
    nobody; raw HTML that holds a link -- an `href`, an `action`, a
    `formaction` -- is refused whatever it names, since a browser decodes
    entities in it (`mailLinks`, `mailProblems`, `strayMail`). The case
    reads every tracked Markdown document, `README.md` among them, and the
    README's request among their links, under the heading its top links
    to, and that link's fragment is one of the anchors
    `scripts/heading-anchors.mjs` gives the README's headings.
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
  naming the README and the address. With the mail links read by the
  lexer, each rule undone failed its case: the inline link alone read,
  the case of the forms a document sends mail by and that of a link's
  words; what follows `?` kept, the case kept, and `to`, `cc` and `bcc`
  unread, each a case of who is a recipient; a link's words unread,
  theirs, and read from the link's source rather than as rendered, the
  case of an address in code or in bold; no word for a link to nobody,
  its case; raw HTML tested for `mailto:` as written, the case of code
  and HTML, which writes it in entities; the walk reading no document,
  the repository's; no link read at all, those and the README's; the
  README's top linking `#request-licence`, the README's case; its
  request copying another address by `cc`, that case and the
  repository's, naming the README;
  and 0072's address written bare again, as it stood, the repository's,
  naming 0072.

  What holds nothing:
  - that each text says that production needs a licence, that its price
    is on request and where to write, and nothing more, in German as
    the owner approved it and in the English, French and Italian
    translated to the same offer: review's, as every sentence outside a
    card is (0056);
  - a mail link `marked`'s lexer reads otherwise than GitHub's renderer,
    and an address in a file that is neither Markdown nor a page;
  - whether a reader who writes is answered.

## Context

`LICENSE.md` has said since its Version 1, in force from 14 October
2026, how a production licence is had: "Production licences are
requested from the Rightsholder at info@formancy.ai." Its section 9 also
says that the software has no published price.

The README's licence table said "Paid licence" for running it in
production, and its licence sentence, near the README's foot, where to
request one. The start page said the same in its licence section's
footnote, and each topic page in its status, its last section. The
start page's hero offered the Studio, the guide and the source:
everything a reader who evaluates needs, and nothing for a reader who
has evaluated and wants to run it. That reader met the address only
near the foot of a page, in a footnote or a sentence on the licence,
and nothing at the top said where to ask.

On 20 December 2026 the owner first chose a design partnership, in the
owner's words "design partner, no price", and then, the same day, wrote "ich
will ja das framwork verkaufen?": the framework is sold, and the call to
action is requesting a licence. The texts were proposed to the owner, the
action's label and the offer in German, French, Italian and English,
all four in one table. Asked whether the German fitted as it stood, with
the capital of "Schreiben" after the colon, as German writes a sentence
that follows a colon, the owner answered "ja passt": the action "Lizenz
anfragen" and the offer

> Für den Einsatz in Produktion braucht es eine Lizenz. Preis auf
> Anfrage: Schreiben Sie an info@formancy.ai, was Ihre Anwendung drucken
> soll.

The English, French and Italian are that proposal, translated to the
same offer; in English, the action "Request a licence" and the offer

> Running Formancy Report in production needs a licence. Price on
> request: write to info@formancy.ai with what your application prints.

French and Italian do not capitalise after the colon, and nothing else
is promised. The design partnership was replaced by this offer before it
left its branch. `LICENSE.md` is not changed.

## Decision

**The README asks from its top.** Beside "Open the Studio", "Download
the samples" and "Get started", a fourth link, "Request a licence",
leads to a section of that name after *What it does*, which holds the
English offer: "a licence" links the licence's table, and the address
is a mail link to `info@formancy.ai`.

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
  `licence.offer`: the German the owner approved, and the English,
  French and Italian translated to the same offer, "Price on request",
  "Prix sur demande", "Prezzo su richiesta".
- **What it does not say.** No price, no range, no date by which there
  will be one, no discount, no support level and no licence metric. What
  a licence costs, and what it is counted by, is the owner's to answer
  each team by mail.
- **Where it is not.** The topic pages keep their status's sentence on
  the licence, which says what is free and what is paid and links the
  address (0081), and carry no request. The JSON-LD still makes no
  offer (0056).

**A mail link in a document sends mail to the licence's address.**
`scripts/licence-status.mjs`, which already holds every document's
licence sentence to `LICENSE.md`, reads every mail link a tracked
Markdown document holds by `marked`'s lexer, as
`scripts/architecture.test.mjs` reads a document's links, and holds
each to the address the licence's section names: every recipient it
names, before its `?` and by a `to`, a `cc` or a `bcc` after it, in any
case, a subject or a body naming nobody; and a
link whose words are an address, as GitHub renders them, to that
address, so that the words a reader copies and the link a reader
presses agree; a mail link that names nobody is said. Raw HTML that
holds a link -- an `href`, an `action`, a `formaction` -- is refused
rather than read, whatever it names: a browser decodes the entities in
an attribute, so `&#109;ailto:` sends mail as `mailto:` does. A code
span or a code block is shown and never linked, so an address there is
none. So the README's request
cannot send a reader elsewhere, as the pages' link check already holds
every page's.

## Consequences

**What it buys.**
- **A reader who would run it in production is told what to do,** on
  the first screen of the README and of the start page, in the four
  languages the pages speak.
- **One address, the licence's.** The pages read it from `LICENSE.md`,
  and every mail link in a page or a tracked Markdown document is held
  to it, as the lexer reads it.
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
- **Only the German approved.** The owner saw all four languages in
  one table, and the "ja passt" answered whether the German fitted: the
  English, French and Italian are the proposal's, translated to the same
  offer, and nobody else reviewed them, as the rest of the pages'
  translations (0056).
- **Another lexer than GitHub's.** `strayMail` reads a document as
  `marked` does, not as GitHub's renderer: a mail link the two read
  differently would pass unread. An address in a file that is neither
  Markdown nor a page is read by nothing.

**What it forecloses.** Nothing that cannot be undone. The action, the
section and the README's link can go once a price is published, and the
guard on mail links holds whatever replaces them.

## Alternatives considered

**A design partnership, the first licences to teams that put it into
production early, the price set once they have seen what it is worth to
them.** The offer decided first on 20 December 2026, in the words of
`LICENSE.md`'s section 9 and in the owner's, "design partner, no
price". Lost the same day to the owner's decision to
sell the framework: the call to action is requesting a licence.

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

**A pattern for `](mailto:`, the guard's first form.** Lost before it
left its branch: it read the inline link alone, so a link with a title or
in angle brackets, a reference, an address in angle brackets and one
GitHub links by itself passed unread; it refused a subject after `?`,
which sends mail to the same address; it read the form written as code
as a link; and it passed a link whose words show another address than
it sends to. The lexer the architecture's guard reads links by reads
each of them.

**The README's section generated from `LICENSE.md`,** as its licence
sentence is. Lost: the request's words are the offer's, not the
licence's, so a generator would hold a copy of them anyway. The
address, which is the licence's, is checked instead.
