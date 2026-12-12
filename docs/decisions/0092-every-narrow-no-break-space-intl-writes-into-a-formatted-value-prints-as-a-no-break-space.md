# 0092 — Every narrow no-break space Intl writes into a formatted value prints as a no-break space, so that a French amount of a thousand or more prints in every face the product ships

- **Status:** accepted when its pull request merges. Recommended on 12
  December 2026 by the session the owner asked that day to "make the next
  thing that brings most value to the product", which chose this defect
  for breaking invoices, the product's core use, in its two French
  markets, and this rule over the alternatives below, and built the same
  day, so that the owner can object to it before it merges. It extends
  [0010](0010-the-runtime-resolves-a-report-into-a-renderer-neutral-document.md),
  whose formatter it changes by one character,
  [0011](0011-report-render-pdf-draws-the-document-and-refuses-what-it-cannot.md),
  whose Roboto no longer refuses a French amount, and
  [0087](0087-in-the-studio-a-person-carries-the-models-turn-and-the-same-reader-reads-the-pasted-answer.md),
  whose gate it lets check the French Preview, and answers the reason
  [0028](0028-the-euro-invoice-comes-as-samples-from-six-euro-countries-and-an-epc-qr-code-page-shows-them.md)
  gave for keeping its samples' amounts under a thousand
- **Date:** 2026-12-12
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **The rule.** `packages/report-runtime/src/format.test.ts`: fr-FR's
    grouping mark read from the engine and held to U+202F or U+00A0; a
    French number, amount and percentage of a thousand or more, and an
    fr-BE amount, printed with U+00A0 between their thousands; a number,
    an amount and a date and time of each style in fr-FR, fr-BE, fr-CH,
    fr-CA, en-FR, de-CH and en-US printed as the engine writes them but
    for U+202F, and holding none; a date, and a date and time, where the
    engine writes U+202F -- an engine that hands ICU's text on, stood in
    for by `formatToParts`, en-US's `9:41 AM` with U+202F before the AM
    and Russian's medium date with U+202F before its `г.`, each read from
    the engine and held to hold one -- printed as the engine writes it
    with U+00A0 in its place; and a field's U+202F kept under a text
    format, an upper case and none. `lower.test.ts`: an fr-FR report
    resolved, its amount's thousands parted by U+00A0, the narrow space
    its author typed before a colon and the one its data holds as
    written.
  - **On the PDF.** `packages/report-render-pdf/src/grouping.test.ts`: an
    fr-FR amount of a million euro, formatted by the runtime and drawn
    alone in Roboto, the one face's /ToUnicode map holding U+00A0 and no
    other space, read by the corpus's `readPdfObjects`; and the same
    amount after `Montant dû : ` in a column of 90 pt, moved whole to the
    next line, where the same text parted by U+0020 ends its first line
    at `1 234`. `euro-samples.test.ts`: the French euro sample at ten
    times its quantities, every amount but the smallest of a thousand or
    more, resolved by the runtime and drawn in Roboto on one page, each
    line's amount and the totals exactly as a BigInt reference computes
    them and Intl groups them for fr-FR, its digits in groups of three --
    which space parts them PDF.js does not say -- and its EPC QR code,
    decoded from the page's pixels, asking for the total printed,
    EUR6294.3. `glyphs.test.ts`: a U+202F the data typed is refused,
    naming it, as before. `packages/report-corpus/src/objects.test.ts`:
    the reader of each font's map, on a PDF pdfmake wrote, a no-break
    space and a space two characters of the map where PDF.js reads both
    as U+0020, and on maps pdf-lib wrote, a code mapped alone and a range
    counted up, and a map it cannot read whole refused.
  - **In the Word file.** `packages/report-render-docx/src/text.test.ts`:
    the same document written, held by the corpus's `verifyDocx` to its
    expectation, its runs holding `3 120,00 €`, `5 245,25 €` and
    `6 294,30 €` with U+00A0 and no U+202F.
  - **In Chromium.** The browser gate's
    `apps/studio/scripts/gate-translate.mjs`: on the invoice, carried into
    fr-CH by a turn by hand in each builder, the Preview prints the French
    heading on its paper, and the invoice's total, `Total 1 416.52 CHF` as
    Chromium's Intl writes it for fr-CH, every space read as one; an
    invoice whose data totals under a thousand fails the check, saying
    so. The constant that held the check back, `PRINTS_IN_CHROMIUM`, is
    gone. The install gate's `scripts/install-fixture/languages.ts` holds
    the packed runtime's fr-CH amount to Intl's text with U+00A0 for every
    U+202F, so that an ICU that groups fr-CH with one passes it.
  - **Seen failing, on 12 December 2026**, on Windows 11 and Node
    24.21.0: the runtime's cases against the formatter as it was, each
    French value received with U+202F between its thousands; with the rule
    applied to a text format and to a value printed under none as well,
    the cases that keep a field's and an author's U+202F, in both files;
    without it in a date, the date's case, `1/31/26, 9:41 AM` received
    with U+202F; without it in a percentage, the French percentage. The
    renderer's French sample against the runtime as it was, the invoice
    refused whole, `table positions, row 0, column 6, prints U+202F, which
    Roboto has no glyph for`; its grouping cases against a runtime that
    printed U+0020 for U+202F, the map holding `' '` and the column's
    lines `Montant dû : 1 234` and `567,00 €`. The corpus's map cases
    before the reader read a map, the objects' fonts undefined. The Word
    writer's case against the runtime as it was, its runs holding U+202F.
    The browser gate's translate checks, run alone in React in Playwright's
    Chromium 156 against the Studio built on the runtime as it was: the
    French heading not printed, the Preview saying `table positions, row
    5, column 6, prints U+202F, which Roboto has no glyph for`, and no line
    `Total 1 416.52 CHF`; and with the invoice's total planted at nothing,
    the total's check saying the invoice totals 0.00 francs, under a
    thousand. The install fixture's oracle was not seen failing: Node 24
    groups fr-CH with an apostrophe, and the gate runs no other engine.
    With the rule, the browser gate passed whole in Playwright's Chromium
    before the total's check was added, the French heading printed in
    both builders in each of the eight passes that make the whole
    journey; with that check, it ran until the machine's memory ran short
    and it was stopped, six of its thirteen passes begun, every one of its
    6,084 checks passing, the French heading and total eleven times among
    them, in both builders. CI's browser job runs it whole.

## Context

The runtime formats every number, amount, percentage and date through
Intl, for the report's locale, and decides no character of it: grouping
marks, currency symbols and month names are the engine's ICU's (0010,
`report-runtime/src/format.ts`). The renderer holds every character to
the face it prints in, and refuses one the face has no glyph for, naming
it, rather than print an empty box (0011,
[0040](0040-a-font-is-read-by-report-specs-own-reader-which-says-what-it-may-be-embedded-as-and-which-characters-it-draws.md),
[0043](0043-a-report-maps-its-font-tokens-to-fonts-the-host-approved-pinned-by-digest-and-the-renderer-embeds-them.md)).
There is no fallback across faces.

Since CLDR 34 (2018), French groups the digits of a number with U+202F
NARROW NO-BREAK SPACE, where it grouped them with U+00A0 NO-BREAK SPACE
before. Roboto, pdfmake 0.3.11's face and the renderer's default, has no
glyph for U+202F. So a French amount of a thousand or more was refused in
the default face: 0010 and 0011 said so, 0028 kept every amount of the
euro invoice's French sample under a thousand for it, and 0087's browser
gate found that Chromium groups fr-CH with U+202F too, where Node writes
an apostrophe, so that the Studio's Preview refused the invoice in French.
France is the market of Factur-X, the e-invoice the renderer draws (0031).

**What Intl writes, measured on 12 December 2026** on Windows 11, by one
script run in each engine: every two-letter language the engine's Intl
has in its number and date formats and its collation, by the lookup
`supportedLocale` makes, alone and with each of the 280 regions
`Intl.DisplayNames` names, kept where `supportedLocale` accepts the tag;
each formatted as `format.ts` formats -- 1234567.89 as a number at two
places, grouped; 1234.50 as an amount in EUR, CHF and USD; 0.125 as a
percentage at one place and 12.5 at none; 31 January 2026 in each date
style, and at 09:41:07 in each style with the time `format.ts` gives it,
in UTC.

| | Node 24.21.0, ICU 78.3, CLDR 48.0 | Playwright's Chromium 156.0.8078.4 |
|---|---|---|
| Tags read | 30,910, of 110 languages | 15,736, of 56 languages |
| A number, an amount, a percentage of a thousand or more, holding U+202F | 561 tags: French in every region but fr-CA, fr-CH, fr-LU and fr-MA; Esperanto; en-FR, en-FX and en-GE | 281 tags: French in every region but fr-CA, fr-LU and fr-MA, fr-CH among them; en-FR, en-FX and en-GE |
| fr-FR, an amount | `1 234,50 €`, U+202F, then U+00A0 | the same |
| fr-CH, an amount | `1'234.50 €`, an apostrophe | `1 234.50 €`, U+202F |
| A percentage under a hundred holding U+202F | none: fr-FR's `12,5 %` puts U+00A0 before the sign | none |
| A date, or a date and time, holding U+202F | none | none |

Dates are the engine's, not ICU's. Measured again on 12 December 2026,
by a second script over the same tags in each engine: the six date
formatters `format.ts` makes of a tag -- a date alone in each style, and
a date and time, short with short, medium with medium and long with
medium -- each in UTC, of 31 January 2026 at 09:41:07, and whether the
text `formatToParts` gives, its parts joined, and the text `format`
gives hold U+202F. In Node 24.21.0 `formatToParts` writes U+202F in
14,772 of them: 10,278 dates and times, of 3,894 tags in 22 languages,
en-US's `9:41 AM` between the time and the AM among them; and 4,494
dates alone, of 1,966 tags in seven languages -- be, bg, kk, mk, mn, ru
and uk -- between the year and the abbreviation that follows or leads it,
Russian's `31 янв. 2026 г.`. `format`, which `format.ts` calls, writes
U+202F in none of them: V8 writes U+0020 there instead, in that text
alone. In Chromium 156 neither does, in any of its 15,736 tags, its ICU
data having none there. Engines other than V8 were not measured. Intl also wrote U+00A0 in thousands of tags,
U+200E, U+200F and U+061C in right-to-left locales' amounts and
percentages, and U+2009 THIN SPACE between the date and the time of
zh-HK, zh-MO and zh-TW: every one of those is outside this record, the
marks and the Chinese refused as they were (0043).

**What the faces draw**, read with fontkit 2.0.4 on the same day, in
units of 2048 to the em:

| Face | U+0020 | U+00A0 | U+2009 | U+202F |
|---|---|---|---|---|
| Roboto Regular, pdfmake 0.3.11 | 508 | 508 | 418 | none |
| Roboto Medium | 509 | 509 | 418 | none |
| Roboto Italic | 503 | 503 | 415 | none |
| Liberation Sans 2.1.5 Regular and Bold, the slip's | 569 | 569 | 410 | 410 |
| Liberation Serif 2.1.5, the corpus's host face | 512 | 512 | 410 | 410 |
| Liberation Mono 2.1.5, the corpus's host face | 1229 | 1229 | none | none |

**Where pdfmake breaks an amount.** linebreak 1.1.0, which pdfmake 0.3.11
splits text into words with, finds these breaks in `1 234 567,89 €`, its
last space U+00A0: after each group where the groups are parted by U+0020
or U+2009, at positions 2, 6 and 14, and at the end alone where they are
parted by U+00A0 or U+202F. pdfmake laying the amount out at 10 pt in
Roboto, in a cell 40 pt wide, read back with PDF.js 6.4.299: parted by
U+2009 it printed `1 234` and `567,89` on two lines, the number cut in
two; parted by U+00A0 it was one word, which pdfmake broke inside, at
`1 234 56` and `7,89`, as it breaks any word wider than its line, and
which the renderer refuses in a table's cell as a word wider than its
column (0011).

## Decision

**Every U+202F that Intl writes into a formatted value prints as U+00A0.**
`format.ts` replaces it in the text Intl gives for a number, an amount, a
percentage and a date, in every locale, before the text leaves the
formatter, whatever face it will print in. Nothing else is changed: a
text the data or the author wrote -- a literal run, a value printed
without a format or under a text format -- keeps every U+202F it holds,
and is refused where its face lacks one, as before.

The rule is the runtime's, below both engines, as what refuses a code and
where a slip's parts stand are
([0074](0074-a-qr-code-and-an-epc-qr-code-are-written-into-a-word-file-and-what-refuses-a-code-stands-below-both-engines.md),
[0075](0075-a-qr-bills-slip-is-written-into-a-word-file-on-a-page-of-its-own-and-every-line-of-it-is-shown-to-fit.md)):
the PDF and the Word file print the one text.

## Consequences

**What it buys.** A French amount of a thousand or more prints in Roboto,
in Node and in a browser, and in Liberation Mono; an fr-CH one prints in
the Studio's Preview; its Word file holds the same text. U+00A0 is in
every face this product ships and every host face the corpus holds, and
it offers pdfmake no break, as U+202F offers none: linebreak 1.1.0 finds
one break in `1 234 567,89 €` parted by U+00A0, at its end, where it
finds three parted by U+0020 or U+2009. So an amount that does not fit
after the words before it moves to the next line whole, and breaks only
where any word wider than its line breaks: inside, as pdfmake breaks a
word, in a paragraph (`words.ts`, up to `MAX_WORD_LINES` lines), and
refused in a table's cell, as the Context measured. It is the character
French grouped with before CLDR 34,
a form French readers know, not one invented here. No starter, sample,
e-invoice recording or picture changes: none printed a U+202F, since none
could.

**What it costs.**

- **A wider gap.** U+00A0 is as wide as a space: 508 units of 2048 in
  Roboto, where its U+2009 is 418, and 512 in Liberation Serif, where its
  U+202F is 410. An amount of a million is two such gaps wider, 0.996 pt
  at 10 pt in Liberation Serif, so a column sized to the last hundredth
  of a point for the narrow gap may now refuse it as wider than its
  column.
- **Not the character CLDR writes.** The resolved document and the Word
  file hold U+00A0 where French typography and CLDR write U+202F, and so
  does the PDF's text map: PDFKit maps the glyph to the character it was
  handed, as the committed `samples/euro-invoice.pdf` shows, its Roboto's
  map writing U+00A0 for the gap before each euro sign, and as the
  renderer's `grouping.test.ts` holds of an amount's thousands. PDF.js
  6.4.299, which the corpus reads a PDF with, gives that gap back as
  U+0020, a plain space: its `getTextContent` normalises U+00A0, U+2000
  to U+200A and U+202F to NFKC, U+0020, unless it is asked not to, and
  the corpus's `readPdf` does not ask, so no text read back by it tells
  one space from another. Software that reads the amounts back and
  expects CLDR's text sees another character, and which one depends on
  its reader.
- **A face that draws U+202F loses it too.** Liberation Serif and a host
  face that maps it print the wider gap: the rule is the formatter's, and
  the formatter knows no face.
- **What an author or the data typed is not changed.** A literal U+202F
  in a report's own words, a form's label or a field's text is still
  refused where its face lacks a glyph for it, which is 0043's rule and
  no formatter's.
- **fr-CH prints otherwise in Chromium and in Node.** It prints in both
  now, and not alike: `1 234.50 €` in Chromium, its gap U+00A0, and
  `1'234.50 €` under Node, as each engine's ICU groups it. That is the
  cost 0010 states of carrying no locale database, stated again, and the
  Studio's Preview and the PDF a server draws of one report can differ.
- **Another engine's dates are covered but not measured.** V8 writes no
  U+202F into a date, and so no date changes under Node or in Chromium;
  an engine that hands ICU's text on, as `formatToParts` shows it, prints
  en-US's `9:41 AM` with U+00A0 where it would print U+202F, and the test
  that holds it stands that engine in with `formatToParts`.

## Alternatives considered

- **(a) Draw U+202F with the face's U+2009 glyph where the face lacks
  one.** The nearest in typography, and the text keeps its character
  where PDFKit could write it. But it is a fallback inside a face, which
  0043's rule, a character refused where its face lacks it and never
  drawn as another, forbids; and pdfmake breaks a line after U+2009, as
  measured above, so a renderer that handed pdfmake U+2009 would cut an
  amount across two lines where U+202F holds it together, and one that
  kept U+202F for the breaks would need PDFKit to map it to another
  glyph, which is (b). The renderer alone would hold it, and the Word
  writer would need the same rule twice.
- **(b) Rewrite the face's character map as it is embedded**, U+202F to
  the glyph of U+2009 or of a space. Invasive, and the renderer would
  embed a font that is not the bytes the host approved by their digest
  (0043), nor pdfmake's Roboto.
- **(c) Ship another default face**, one that maps U+202F, such as
  Liberation Sans. Every starter's PDF, sample, e-invoice recording and
  picture would change, and every width measured in Roboto with them,
  for one character.
- **(d) Leave it, and say so.** The French e-invoice, France's own
  format, could not print an amount of a thousand euro in the default
  face; a host would have to map a face that draws U+202F before its
  first French invoice of any size.
- **(e) Replace U+202F with U+2009 or with a plain space.** Either parts
  the word: an amount cut after its thousands at the end of a line, the
  very thing a no-break space is there to prevent.
- **Replace it only where the face lacks it.** The formatter knows no
  face, and the renderer and the Word writer would each decide it, by
  faces the writer does not hold; a report would print one text in
  Roboto and another in a host face.
