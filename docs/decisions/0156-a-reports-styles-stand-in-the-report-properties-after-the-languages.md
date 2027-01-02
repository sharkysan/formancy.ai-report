# 0156 — A report's styles stand in the report properties, after the languages

- **Status:** accepted; extends [0063](0063-a-reports-own-words-are-written-in-each-language-it-declares-and-a-render-names-the-one-it-prints-in.md)
  and [0145](0145-how-one-text-is-written-is-asked-under-its-words-and-changes-that-text-alone.md)
- **Date:** 2027-01-02
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **Where a print style is named,** `report-builder-core/src/style-uses.test.ts`:
    a date format’s `style` is not counted; the invoice’s `address` at its
    three texts; a table heading, a column rule and a total row.
  - **The list in the editor,** `report-builder-core/src/styles.test.ts`:
    after the languages, used in three places with a jump, the address made
    smaller and one undo, a rename in one step, an unused style deleted
    without a question, a used one only after a replacement, a style
    Anpassen made under a heading of its own, and a style added in one undo.
  - **Both builders,** `scenario-styles.ts` in `BUILDER_SCENARIOS`, run by
    the core and by React’s and Angular’s suites in three languages.
  - **The handbook’s words and pictures,** `apps/studio/src/handbook.test.ts`
    and `apps/studio` `test:pictures`.

## Context

A person who builds a template could pick a style on a text and never
change what that style prints. Styles, like languages, have no place on
the page. The sketch of 2 January 2027 put them in the report properties,
after the languages, as a list.

Daniel said Ja on 2 January 2027 to that list, and to three questions the
sketch left open: the name can change, in one step; **Keiner** is a
replacement; an unused style deletes without a question.

## Decision

**The list is the report’s properties, after the languages.** Each style
says its name and how many places use it, and a jump to each place. Add,
Change and Delete stand there. A style Anpassen made for one text —
named as `page-look.ts` names one — stands in the same list under a
heading of its own.

**A put cannot rename.** Changing the name puts the new style, writes
every user, and takes the old one away, in one undo step.

**A used style is deleted only after a replacement is chosen.** The
replacement may be another style, or none: the text then uses the page
font. An unused style deletes without a question. Every edit goes through
report-core and is one undo step.

**A date format’s `style` is not a print style.** The walk counts a
component’s `style` and `styleWhen`, a table’s `headerStyle`, a column’s
`style` and `styleWhen`, a group’s `headerStyle`, and a footer or totals
row’s `style`.

## Consequences

**What it costs.**

- A style Anpassen made is told from a template’s by the name it was
  minted with. A template style named the same way would stand under the
  other heading.
- A new style is named `fresh`, then `fresh2`, until the name is changed.
- Choosing a replacement is the editor’s own, not an undo step.

**What it forecloses.** Editing a style on the text that wears it, other
than Anpassen’s own questions; counting every property named `style`.

## Alternatives considered

- **A pane of styles beside the outline.** The sketch put them with the
  languages, in the report properties.
- **Delete a used style and leave the session to refuse.** The session
  refuses `unknown-style`; a person would not see what to choose.
- **Forbid renaming.** A name is how a person finds the style again.
