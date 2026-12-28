# 0132 — A page is asked about part by part, each part worked out from the outline and each question a field it already has

- **Status:** accepted; extended by [0135](0135-an-account-typed-beside-the-page-counts-once-it-was-read-under-the-old-one-and-a-picture-is-exchanged-where-it-stands.md),
  under which a payment and a picture are asked about too; extended by
  [0136](0136-the-page-is-worked-on-where-it-is-printed-in-blocks-a-reader-sees-with-the-same-acts-in-the-list-beside-it.md),
  under which what somebody put on the page with a name, a line or white, is a part of it too;
  extended by [0139](0139-a-code-a-chart-a-further-table-and-a-new-page-are-put-on-the-page-each-beginning-as-one-that-prints-and-asked-for-in-an-offices-words.md)
- **Date:** 2026-12-26
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **report-builder-core,** `src/questions.test.ts`: the parts in the order they
    print, a named component, a stack, a line of texts and a heading with what it leads
    one part each, what asks nothing left out, every problem of the outline on some part,
    and what each kind is asked; the line and the heading each watched failing first.
  - **report-builder-core,** `src/table-columns.test.ts`: a column hidden and shown again
    leaves the report as it was, in one undo step each, and the ones not offered are
    refused in the words beside them.

## Context

The Studio's rework puts a list beside the page, for somebody in an office who adapts a
template twice a year (0126). The outline is no such list. It shows the report's structure:
every frame, every white space, a row for each column of a table. The properties beside it
have fourteen fields for a sentence, a condition in CEL among them.

Counted over the thirteen starters on 26 December 2026, one row a component would have
made the e-invoice's page a list of 28, a total's word and its amount two rows each, every
second one called "[expression]".

## Decision

**`pageParts` works the list out of the outline**, in the order the page prints, and never
from the report a second time. One part is
- a component somebody named, with everything in it;
- what stands in one column of a columns block;
- texts side by side, at most one a column, such as a total's word and its amount;
- a heading and what it leads. The report says which text is one: it is kept with what
  follows it. A frame that a heading opens is one part.

White, a rule, a rectangle and a page break are none. What prints on every page stands
apart, and the QR-bill and the e-invoice stand last.

**What a part asks is some of the fields it has**, `askedFields`, by a table over every
kind: a text's sentence and what prints when a value is missing, a picture's source, a
heading, a title, a caption, what a table says without rows. A code, a payment, a measure,
a style and a condition are asked in all settings alone. There is no second way to change
a report: a question is the very field, with its refusals, its undo and its samples.

**A table's columns are ticks**, `columnChoices` and the action `showColumn`. A column is
hidden by a condition that says no, and shown again by taking exactly that away. A tick is
not offered, and says why, for a column a total stands in, for one with a condition of its
own, and for the last one shown.

## Consequences

**What it buys.** Nine of the thirteen starters are a list of twelve parts or fewer. The
Studio draws it from the state it already has.

**What it costs.**
- **Four are longer:** both e-invoices, with 19, and the product data sheet and the flat
  handover, with 16 each. Only names, in sections, make them shorter.
- **A heading the report does not keep with what follows is a part of its own**, beside a
  table called "Table".
- **A list depends on the frames of a template.** Two that print alike may be asked
  differently.
- **A hidden column is a condition** that a person finds in all settings as `false`.
- **No person from an office has tried it.** The Studio draws it since
  [0133](./0133-the-studio-opens-on-the-parts-of-the-page-by-their-names-and-asks-each-what-an-office-would-change.md),
  whose starters have names.

## Alternatives considered

- **A list the template's author writes**, part by part with its questions. It is right
  where somebody writes it, and a template without one has none. A name is the part of it
  worth writing.
- **Grouping by what is near on the page.** Where a part ends would change with the data.
- **A `hidden` property for a column.** The format has a condition that does it, and two
  ways to hide one thing disagree some day.
