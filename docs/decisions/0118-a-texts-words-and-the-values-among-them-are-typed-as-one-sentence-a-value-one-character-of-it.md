# 0118 — A text's words and the values among them are typed as one sentence, a value one character of it

- **Status:** accepted; extends [0061](0061-a-paragraphs-run-may-be-set-below-or-above-the-line-in-any-character-its-face-draws-and-prints-only-beside-a-run-on-the-line.md) (Subscript and Superscript act on what is selected in the sentence), [0094](0094-a-person-adds-a-signing-place-in-either-builder-and-edits-its-signer-its-mark-its-box-and-its-caption-one-field-each.md) (a caption is one), [0108](0108-a-texts-words-are-typed-and-a-width-is-drawn-in-the-design-view-through-the-properties-own-fields.md) (the words opened on the page are that one field, and its alternative of an editable element is taken, for a sentence and not for the page) and [0113](0113-a-text-says-what-prints-when-a-value-it-reads-is-missing-and-one-that-does-not-is-warned-of.md) (so is the text printed in another's place); extended by [0120](0120-a-sample-customers-value-typed-by-hand-is-noticed-and-exchanged-for-the-value-that-prints-it.md), which notices a value typed among the words and exchanges it; extended by [0123](0123-a-text-is-written-on-the-previews-paper-where-it-prints-in-the-lines-and-the-face-of-the-print.md) (the same field set in the lines it prints in)
- **Date:** 2026-12-24
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **report-builder-core.**
    - `src/sentence.test.ts`: runs to a string and back, a value moved,
      repeated and gone with its format and its baseline, words that stay
      below the line through an edit beside them, a selection lowered and
      taken back, whole graphemes, and two runs a host wrote apart left two.
    - `src/sentence-draft.test.ts`: what Ctrl+Z gives back, a paste of what
      was copied out of a sentence and of anything else, a key beside a
      value, the pieces drawn, and the values offered.
    - `src/baselines.test.ts`, `src/writing.test.ts`,
      `src/signing-place-fields.test.ts` and `src/missing-fields.test.ts`:
      each place that holds a sentence, and another language's fields a run
      each.
    - `BUILDER_SCENARIOS`, `src/scenario-sentence.ts`: a value put in where
      the caret is from the keyboard, taken back and written in one step, and
      another in its place.
  - **Each builder,** `src/sentence.test.tsx` in React and
    `src/sentence.test.ts` in Angular: what a browser leaves in the element,
    Enter, copying, Ctrl+Z and Escape, an input method, a state that changes
    while a person types, nothing dragged, and a digit lowered at once after
    a value was put in.
  - **The browser gate,** `apps/studio/scripts/gate-sentence.mjs`, at every
    pass of the journey, in each builder: a line typed, a value reached, put
    in, cut, pasted and given back by real keys and the browser's own
    clipboard, and the Download PDF and Download Word held to the document
    resolved under Node.

## Context

"This offer is valid until 31 January." is three things to the format: words,
a value, words. The editor asked for it as three: "Part 1: Text", "Part 2:
Field", "Part 3: Text", each a field under the other. Nobody who adapts a
letter reads it so. To move the date to the front of the sentence, a person
had to know that the parts are three, and there was no way to do it; to add a
value where there was none, there was no way in the properties at all.

## Decision

**A text's words and values are one field, and a value in it is one
character.**

- **The field is a string.** Each value stands in it as one private-use
  character, its letter, which no face prints and no text of the report
  holds. The state says what each letter is and gives one to every value that
  may be put in. Typing, deleting, cutting and pasting are then what they are
  in any text, and the string read back is runs again: a letter is the run it
  stood for, with its format and its baseline, wherever it stands now.
- **A builder draws a letter as a chip,** its name in a frame, in an element
  the browser edits (`contenteditable`, a text box to the accessibility
  tree). It says what the DOM alone knows: the string there, and where the
  caret is. What a key, a paste or a value put in makes of the string is
  report-builder-core's, once.
- **Insert a value** is a menu under the sentence, of the fields and
  parameters the format takes where the text stands. A menu and not a select:
  a closed select changes at each press of an arrow, and would put in the
  first value a person passed.
- **Subscript and Superscript act on what is selected,** or on all of it, and
  take back what stands so already. Characters set off the line stay so
  through an edit beside them.
- **It is written on leaving it,** as every typed field is, in one step.
  Until then Ctrl+Z takes back a word, a paste or a value, and Escape all of
  it.
- **What a value reads** -- which field, which total, which expression -- is
  a field of its own under the sentence, as it was.
- **The same field** is a signing place's caption, the text printed in
  another's place, and the words opened on the page. A text of a value alone
  can be opened there now, and written around.
- **In another language, a field a run,** as before: a translation is kept by
  each run's exact words (0063), and a value moved there would move in the
  report's own language.

**An arrow, Backspace and Delete beside a value are the field's own keys.**
Tried on 24 December 2026 in Playwright's Chromium 160, Firefox 162 and
WebKit 27.2 on Windows: before a value a text starts with, Firefox's Home puts
the caret inside it, where nothing typed lands, its arrow takes the character
after the value too, and after one its left arrow stays.

## Consequences

**What it buys.**
- **A sentence is read and written as one.** A value is moved by cutting it.
- **Two builders and a host's own have one rule.** What `setProperty` takes is
  a string.

**What it costs.**
- **An element the browser edits is each browser's own.** What it leaves
  there is read as text and drawn again, and the two builders each hold that
  half, written twice. The gate drives Chromium alone; the other two were
  tried by hand. WebKit's Windows build handed back an empty clipboard in
  some runs, whatever the field did. Android, Safari on a Mac and a real
  screen reader were not tried.
- **A value is told from words by its frame.** A screen reader reads its name
  and does not say that it is a value; the values stand by name, each a
  group, under the sentence.
- **A value pasted elsewhere is its name.** Pasted into another text of a
  report it is the value where that text may hold it as it is; one with a
  format of its own, a total or an expression becomes its name in brackets,
  words a person sees.
- **Nothing is dragged** out of a sentence or into it.
- **What is typed is compared with what was there,** to know which characters
  stay below the line. Two texts of 1000 characters with nothing in common
  took 28 ms on that day, on an Intel i9-10900K under Node 26.15.1; past a
  million pairs what lies between was all typed.
- **`setProperty` at `/content/0/text`** is refused as a field there is not,
  in the report's own language. A host that sent it sends `/content`.

## Alternatives considered

- **Placeholders typed as text,** `{{customer}}`. Every mistyped one is an
  error, and a person learns a notation to write a letter.
- **An editor library.** Rules for documents, marks and nested blocks, in a
  package whose text is words, values and two baselines, and a dependency to
  judge (0006).
- **The runs as chips and inputs in one row.** A caret that stops at each
  input's end is the parts again, side by side.
- **A value as its name, found again by it.** Two values of one name, or a
  word that reads like one, would be each other.
- **The DOM half in report-builder-core.** It has no DOM, and a host that
  draws neither builder would carry it.
