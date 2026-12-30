# 0144 — The Studio, the product pages and the demo carry formancy's mark, held here once until a package has it

- **Status:** accepted; narrows [0002](0002-depend-on-upstream-never-copy-it.md) for the four shapes of
  the mark; amends [0013](0013-the-studio-is-the-same-room-and-its-pictures-are-taken-by-a-script.md),
  whose bar had the product's name and no mark
- **Date:** 2026-12-30
- **Deciders:** Daniel Bacher
- **Verified by:**
  - `apps/studio/src/mark.test.tsx`: the bar's mark and the tab's icon draw the four shapes, in the
    places and colours formancy.ai's favicon has; nothing reads the bar's out; and each page the
    Studio and the demo are built from has the line the build writes the icon in, once.
  - `apps/pages/src/site.test.ts`: every product page, in every language, has it once in its bar and
    once in its tab.
  - **Not mechanically enforced:** that formancy.ai still draws it so. Its favicon was read at v0.21.0
    on 30 December 2026.

## Context

The owner opened the Studio and asked where the logo was. The bar said the product's name alone, and
every page named an empty icon, `data:,`, so that no load asks for `/favicon.ico`. The start page of
formancy.ai, its product pages, the playground and the documentation all have the mark in both places,
looked at that day. Whoever comes to the Studio from there arrives somewhere that does not show whose
it is, and does not find the tab again among a dozen others.

The bar had none on purpose. No package carries the mark, and a mark drawn here would have been one
more copy, where formancy.ai had just made one mark out of four
([formancy.ai 0144](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0144-one-mark-and-the-sites-favicon-is-it.md)).

## Decision

**The mark is held here once,** `apps/studio/src/mark.ts`: four shapes and three colours. The bars draw
it from there, and the build writes it from there into each page's own HTML as its icon, a `data:`
address. No page asks for a file or another site for it, and the policy of the demo's address takes it
as it is (0051).

**It goes once a package has it.** `@formancy/themes` is where it belongs; then it is imported, as the
room's colours are (0034).

It is formancy's mark, and this repository's licence gives nobody the right to use it.

## Consequences

**What it costs.**

- A copy: when formancy changes its mark, somebody has to change it here, and nothing here fails.
- The Studio, the product pages and the firm's demo look like formancy.ai's own pages, which they are. A host's own page has nothing of it: no package draws the mark.
- A picture for a phone's home screen is not made; a phone takes one of the page.

**What it forecloses.** A mark of Report's own.

## Alternatives considered

- **A file asked for, `/favicon.svg` of formancy.ai.** It would never be out of step. The pages promise
  to ask nothing of anything but their own files (0023), and served elsewhere they would have none.
- **Waiting for a package.** The page stands without it until then, for four rectangles.
- **An image in the bar.** The product pages' check takes a `data:` address for an icon alone, and a file
  is one more to ask for before the bar is whole.
