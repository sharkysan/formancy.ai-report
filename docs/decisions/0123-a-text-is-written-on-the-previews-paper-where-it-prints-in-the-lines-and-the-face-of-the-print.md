# 0123 — A text is written on the Preview's paper, where it prints, in the lines and the face of the print

- **Status:** accepted; extends [0102](0102-a-click-on-the-previews-paper-selects-what-printed-there-and-the-paper-outlines-the-selection-where-the-renderer-says-each-component-landed.md) (a second click on the paper writes what the first selected, and a second thing of the room's lies over the page), [0118](0118-a-texts-words-and-the-values-among-them-are-typed-as-one-sentence-a-value-one-character-of-it.md) (the same field, set in lines), [0121](0121-the-lines-a-paragraph-prints-in-are-said-without-rendering-by-the-renderers-rule-and-measured-in-a-browser-as-the-pdf-is.md) and [0122](0122-a-render-says-where-each-paragraph-stands-and-how-it-is-set-and-hands-over-the-faces-it-prints-in.md), which it was made for; extended by
  [0136](0136-the-page-is-worked-on-where-it-is-printed-in-blocks-a-reader-sees-with-the-same-acts-in-the-list-beside-it.md),
  under which Escape keeps the words in the Studio's first view, and a click there opens them
- **Date:** 2026-12-24
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **The browser gate,** `apps/studio/scripts/gate-on-paper.mjs`, in Chromium,
    in each builder at every pass: a text opened from the keyboard, in letters
    large enough to write in, stands
    within half a pixel of the PDF's own words; a sentence typed over a line's
    end, with a value put in, stands in the very lines the new Download PDF
    prints; that PDF and the Download Word are the runtime's; Backspace at a
    line's start takes one character; Escape writes nothing; one undo takes all
    of it back; a table says why it is not written there; and axe, the contrast
    of the words measured.
  - **The Studio,** `src/preview/on-paper.test.tsx`: when the words open, that
    they lie over the old ones until the page has the new, that a refused text
    stays open and says why, and each reason a text does not open;
    `src/preview/writable.test.ts`: which text may be written, and how it is set.
  - **report-builder-core,** `src/sentence-lines.test.ts`: a sentence in its
    lines, a value over two of them one letter, and the keys at a line's end;
    **report-builder-react,** `src/sentence.test.tsx`: the field so set.
  - **The handbook,** `docs/handbook/de/auf-der-seite-schreiben.md`, its words
    held to the screen by `apps/studio/src/handbook.test.ts`.

## Context

People in small firms adapt a template a few times a year. What they know is the
page. The design view is a plan of it, with boxes and names, and the page that
prints was something to look at: they found a word on it, looked for its row in
the outline, for its field in the properties, and then for the word again.

## Decision

**A text is written on the Preview's paper, at the place it prints.**

- **A double click opens it,** the caret where the pointer was; so do Enter on
  the paper and the viewer's "Write on the page", for the text selected. It is
  the sentence of the properties (0118): its string, its undo while typing, its
  paste and its menu of values. It is written on leaving it, or with
  Ctrl+Enter, in one undo step, and Escape leaves the report as it was.
- **It is set as it prints:** in the face the render handed over, at its size,
  in its colour, on the ground it is printed on, each line broken where the PDF
  will break it and each word where the PDF will have it. A value stands as
  what this customer reads, on a light wash.
- **On a page large enough to write on.** Fitted to a narrow pane, a page's
  letters stood three pixels tall. Under eleven, the page is drawn larger
  first, as far as that takes and never past full size, and stays so: the
  person asked to write there, and Fit width is one press away.
- **It stays until the page has it.** Written, the words lie over the old ones,
  inert, until the new page is drawn; the rest of the page follows then.
- **The end of a line and the start of the next are one place** in the text and
  two on the page. The arrows go past it in one press, and Backspace and Delete
  take a character there: left to it, every browser took the line's end.
- **It opens only where the page shows the text as it is written:** in the
  report's own language, whole on one page, and read by this customer in its
  own words. Otherwise the Preview says why, and the properties have it.
- **It is the Studio's.** What decides anything is report-builder-core's
  (`sentenceLines`, `pastBreak`), with no knowledge of the renderer: a host
  hands it the lines, as it hands it a customer's reader (0119). The field is
  report-builder-react's `Sentence`, exported, since the Preview's page is React
  whichever builder stands beside it.

## Consequences

**What it buys.**
- **The word a person sees is the word they change.** No outline, no field to
  find, and no surprise where the line breaks.

**What it costs.**
- **report-builder-react has a part report-builder-angular lacks,** the
  sentence set in lines. Neither builder draws it; an Angular host that wants
  its own page to write on waits for it.
- **What stands below does not move while a text grows.** A third line lies
  over what follows until the page is drawn again, some 0.7 to 1.3 seconds
  after the text is left, 0.4 of it the wait for the next edit, in the built
  Studio in three browsers on an Intel i9-10900K on 24 December 2026.
- **Only a text.** A table's cells and headings, a caption, a text over a page
  break and another language are written in the properties.
- **The gate runs Chromium.** On 24 December 2026 every text of every starter
  that may be written was opened by a script in Chromium 160, Firefox 162 and
  Playwright's WebKit 27.2, 555 in all, each line beginning within 0.12 pixels
  of the PDF's, and one was written in each, with the same lines in the PDF;
  nothing in CI holds the last two. No input method, no phone's keyboard and no
  Safari on a Mac was tried on the paper.
- **A ground that is not one colour** is covered with the colour at the line's
  empty end: over a picture, the words stand on a plain strip.

## Alternatives considered

- **The page itself made editable,** PDF.js's text layer or an HTML page beside
  it. One has no paragraphs, only runs at places; the other is a second
  renderer, and its page another page.
- **The report written at every key.** The page would follow the typing, a
  second late, and undo would go letter by letter.
- **The field in a box beside the text.** It is what the design view does
  (0108), and the line breaks elsewhere.
- **A field of the Studio's own.** Four hundred lines of caret, paste and undo,
  a second time.
