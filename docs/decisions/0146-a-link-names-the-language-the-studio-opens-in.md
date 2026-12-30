# 0146 — A link names the language the Studio opens in, before the browser's

- **Status:** accepted; adds to [0114](0114-the-studio-opens-in-the-visitors-language-and-the-editor-changes-the-one-it-speaks-while-a-person-works.md),
  which opens the Studio in the browser's language
- **Date:** 2026-12-30
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **The choice,** `apps/studio/src/text/text.test.ts`: the address before the browser, in any
    country's form, and as without it where it names no language the editor speaks.
  - **The product pages,** `apps/pages/src/checks.test.ts`: a page whose link to the Studio does not
    name the language its words are in fails the build's checks (`checks/links.ts`).
  - **The browser gate,** `apps/studio/scripts/gate-editor-locale.mjs`: in an English Chromium, `?lang=fr`
    opens the Studio in French and `?lang=it` in English.

## Context

The Studio opens in the browser's language. Whoever comes from a page has read it in that page's
language, which may be another: formancy.ai is in English alone, so somebody with a German browser went
from an English page to a German Studio. The product pages had it the other way round, and worse: each
names the Studio's buttons as the Studio says them in the page's own language, which was a guess about
the reader's browser. On an Italian page, which names the English ones, it was wrong for every reader
whose browser is in German or French.

## Decision

**`?lang=` in the address comes before the browser's languages.** It is read once, as the page opens, by
the rule the browser's own go through: `de`, `de-CH` and `DE` are German, and what the editor does not
speak is passed over. The bar still changes the language, and an address without it is as it was.

**Every link of the product pages to the Studio names one:** the page's own, and English on an Italian
page. A page whose link does not is not built.

## Consequences

**What it costs.**

- The language chosen at the bar is not written into the address: reloaded, the page opens in the one
  the link named.
- The same page has several addresses now. The Studio names no other language to a search engine, and
  its `<head>` is one for all.
- Whoever shares the address from the bar shares the language with it.

**What it forecloses.** Another meaning for `lang` in the Studio's address.

## Alternatives considered

- **An address for each language,** as the product pages and the demo have. 0114 says why not: going to
  another address drops what a visitor has changed.
- **The language of the page somebody comes from, by the referrer.** A browser may leave it out, and a
  link that says nothing cannot be read by whoever writes one.
- **The product pages' own links left alone.** They would go on naming buttons some readers do not find.
