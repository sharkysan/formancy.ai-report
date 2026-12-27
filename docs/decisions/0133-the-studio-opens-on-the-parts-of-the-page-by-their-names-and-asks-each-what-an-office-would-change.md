# 0133 — The Studio opens on the parts of the page by their names, and asks each what an office would change

- **Status:** accepted; extended by [0135](0135-an-account-typed-beside-the-page-counts-once-it-was-read-under-the-old-one-and-a-picture-is-exchanged-where-it-stands.md),
  under which this view asks for an account and a picture too, and "All settings" is called
  "Build the template"; extended by
  [0136](0136-the-page-is-worked-on-where-it-is-printed-in-blocks-a-reader-sees-with-the-same-acts-in-the-list-beside-it.md),
  under which something new is put on the page, and a part moved and taken off it, there
- **Date:** 2026-12-26
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **The Studio,** `src/questions/questions.test.tsx`: the parts listed by name with what
    each says for the customer shown, a part opened from the list and from the page, words
    taken while the keyboard is still in them and one Undo for the visit, a column left out,
    what a missing date prints, and all settings opened on what was selected; axe over it.
  - **In Chromium,** `scripts/gate-questions.mjs`: the view measured at every width the
    gate walks, from 320 pixels; and in each whole pass the same things done with the
    keyboard and the pointer, held to the text of the Download PDF.
  - **The starters' names print nowhere:** `scripts/samples.test.mjs` holds every sample
    file to what it was, and report-corpus's `customers.test.ts` prints each starter for
    each of its customers.
  - **report-builder-core,** `src/geometry.test.ts`: whose label the design view draws where
    two stand in one place.
  - **report-core,** `src/diagnostics/gaps.test.ts`: which values of a text may be missing.

## Context

The Studio opened on the builder: an outline, a design view, fourteen fields for a
sentence and the PDF beside them. That is right for whoever builds a template. Somebody in
an office who has to write "30 days" instead of "14" found the words in the third column of
a screen that names everything else first. 0126 gave a part of a report a name, and 0132
worked the page's parts out of the outline. Nothing drew them.

## Decision

**The Studio has two views, and opens on the first.** "Change" is a list of the page's
parts and the page. "All settings" is the builder as it was. The bar's switch goes from one
to the other over the same editor, so the edits, their undo and what is selected are the
same in both. A host that draws the Studio's code chooses, `opensWith`; without it the
builder opens, as before.

**A part says what it says today**, for the customer chosen above the page, in the words the
renderer printed. Opened, it asks 0132's questions and nothing more. A press on the page
opens the part that was pressed. What this view does not ask, it says so and opens all
settings on it.

**An answer is the builder's own field**, `EditorField` and `EditorSamples` of
report-builder-react, so the refusals, the samples and the undo are the ones that field has.
In this view it takes the words 600 ms after the last key, and one visit to a field is one
undo step. The page stays as it last could be printed while words are half typed, and says
so.

**The question of a missing value is asked where a value can be missing**, in four answers
of plain words: do not print, leave the text out, print another, leave a gap. `missingValues`
in report-core says which values those are.

**The starters name their parts**, in the language each is written in: `nameParts` in
report-corpus puts what belongs together into a section with a name. A section prints
nothing of its own. The site visit and the flat handover, which a script writes from a form,
have no names yet. In the design view a named part's label stood under or over that of the
frame round it, both at the top end: the innermost is drawn and the frame's is not, which
the model says of every box (`labelled`).

## Consequences

**What it buys.** Twelve of the thirteen starters are a list of twelve parts or fewer,
counted on 26 December 2026; the e-invoice's page was 28. The whole way from opening the
Studio to a changed payment term is a press on the page and two keys.

**What it costs.**
- **No person from an office has tried it.** What is said here comes from two reviews and a
  walk through nine tasks, none of them by its users. That trial is the next step.
- **A person who knows the builder presses once more** to reach it.
- **A picture, a measure, a font, a new part and an account** are changed in all settings
  alone. So is anything of another language than the report's own.
- **The order of the parts and what one holds come from the template.** One whose author
  gave no names is listed by its words, as the flat handover is, with 16 parts.
- **Only React draws it.** The view is the Studio's and in no published package; the fields
  it is made of are report-builder-react's, and Angular's builder has no such two yet.
- **The browser gate and the camera walk the builder in "All settings"**, a step more, and
  what the gate measures is Chromium.
- **A draft may be fifteen times the largest starter and no longer sixteen** (0049): the
  names made that starter larger.

## Alternatives considered

- **A guided tour of the builder.** It explains fourteen fields to somebody who needs one.
- **The builder with most of its fields hidden.** Its panes would still be an outline's, and
  every hidden field needs a rule for when it comes back.
- **Typing on the page alone** (0123). It has no place for what a missing date prints, nor
  for a table's columns, and nobody sees what can be changed.
- **The view in report-builder-react from the start.** A host would have to be promised its
  shape before one person has used it.
