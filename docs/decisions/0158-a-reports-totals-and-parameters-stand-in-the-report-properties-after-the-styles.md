# 0158 — A report’s totals and parameters stand in the report properties, after the styles

- **Status:** accepted; extends [0156](0156-a-reports-styles-stand-in-the-report-properties-after-the-languages.md)
- **Date:** 2027-01-02
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **Where a total or a parameter is read,** `report-builder-core/src/declaration-uses.test.ts`:
    the billed total at the payment part, and a parameter at the text that reads it.
  - **The lists in the editor,** `report-builder-core/src/declarations.test.ts`:
    after the styles, a total added that sums the amount, put into a sentence,
    an unused total deleted without a question, a used one only after a
    replacement, none not offered where the payment part pays the total, a
    parameter added with a default and moved, and no name to change.
  - **Taking a total away,** `report-core/src/rewrite-reads.test.ts`: a footer
    expression rewritten, none refused while a footer cell still reads the
    total, and the payment part’s amount named.
  - **Both builders,** `scenario-declarations.ts` in `BUILDER_SCENARIOS`, run by
    the core and by React’s and Angular’s suites in three languages.
  - **The PDF,** `apps/studio/src/preview/declarations.test.ts`: a new total put
    into the invoice’s payment term, the PDF printing that number.
  - **The handbook’s words and pictures,** `apps/studio/src/handbook.test.ts`
    and `apps/studio` `test:pictures`.

## Context

A report already prints totals and reads parameters. The editor could put a
parameter into a sentence and never declare one, and could not declare a
total at all. The sketch of 2 January 2027 put both lists in the report
properties, after the styles.

Daniel said the sketch and these points fit on 2 January 2027: the group is
called Summen, while a sentence part may still be called Total; the name
stays fixed, because expressions read `totals.<id>`; an unused total or
parameter is deleted without a question; none is not offered when the
payment part pays that total; a total may take a field or an expression of
each row; Angabe einfügen offers totals as well as parameters; parameters
move up and down; the preview keeps the starter value and the default.

## Decision

**The lists are the report’s properties, after the styles.** Summen, then
Parameter. Each says its name and how many places use it, and a jump to
each place. Add, Change and Delete stand there. The name stays the id.

**A put cannot rename.** Expressions read `totals.<id>` and `params.<id>`.

**An unused total or parameter deletes without a question.** A used one
asks what should stand there. None is offered unless the payment part pays
that total; then another total is the replacement. A footer cell or an
expression that still reads the id is not deleted silently.

**A total may take a field or an expression of each row.** The invoice’s
total needs the expression.

**Angabe einfügen offers totals as well as parameters.**

**Parameters move** through `moveParameter`.

**The preview keeps the starter value and the default.** There is no new
form for typing a parameter.

**A table’s footer row is not this step.**

## Consequences

**What it costs.**

- A new total is named `summe1`, then `summe2`. A new parameter is named
  `parameter1`.
- A new parameter comes with an empty text default, and the editor says
  that print otherwise fails.
- Choosing a replacement is the editor’s own, not an undo step.

**What it forecloses.** Renaming a total or a parameter in the editor;
offering none as the replacement of the total the payment part pays.

## Alternatives considered

- **The same word Total for the group.** The sentence part is already
  called Total; the group is Summen.
- **Rename in one step, as a style.** Every expression would have to follow,
  and the name is the key those expressions read.
- **Leave a used declaration to the session’s refusal.** A person would not
  see what to choose.
