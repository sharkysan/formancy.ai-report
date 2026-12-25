# 0126 — A part of a report may have a name a person calls it by, which prints nowhere

- **Status:** accepted
- **Date:** 2026-12-25
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **report-spec,** `src/validate-name.test.ts`: read back on every kind of
    component, part of the report's hash, absent where nobody gave one, refused
    as `blank-name` where it says nothing, and no word a translation owes;
    `src/words.test.ts` names it among what is none.
  - **report-core,** `src/reach.test.ts`: naming a text that holds an account,
    a code or a signing place reaches nobody, watched failing with the name
    read as a word; `src/facts-notes.test.ts`: the note an agent reads.
  - **report-builder-core,** `src/outline.test.ts`: the label, the kind beside
    it and the title that keeps the words, two parts of one name told apart, and
    a name emptied gone.
  - **`BUILDER_SCENARIOS`:** `scenario-names.ts`, run by the core and by each
    builder.

## Context

The Studio's rework puts a list beside the page: its parts, each with what it
says today, for somebody who adapts a template twice a year. The draft the
owner chose calls them "Validity", "Customer's address", "Positions and total".
A report has no such thing. A component has an id, which is a template author's
shorthand, and the outline calls it by its words: "Diese Offerte ist gültig bis
[Gültig bis]." among rows that begin alike, "Columns (addresses)" for what
everybody calls the address.

A name cannot be worked out. The words of a text say what it prints and not what
it is for, and guessing "Address" from four fields called street and city is
right until a template has two.

## Decision

**Every component may have a `name`**, what a person calls that part, at most a
label's length and something to read. It prints nowhere: the runtime does not
read it, no engine sees it, and no translation owes a word for it. It is written
in one language, by whoever makes the template.

**The editor calls a named part by its name** wherever it says one: the outline,
the design view, a problem, a proposed step, the status. Its kind is said beside
it, since the name does not say it, and the row's title keeps the words. One
nobody named is called as before, and two of one name are told apart by their
ids.

**What is one part to a reader and several texts to the report stands in a named
section.** A section prints nothing of its own, so putting one round the four
lines of an address changes no page.

**It is the last field of a component's properties**, "Name of this part", in
every language a report is edited in.

## Consequences

**What it buys.** A template's author says once what each part is, and everybody
who adapts it finds it by that. A list of parts can be drawn from the report
alone.

**What it costs.**
- **Somebody has to write them.** A report without names is a list of its words,
  which is what it was.
- **One language.** A template used in Zurich and Geneva names its parts in one
  of them. A name a language would be a word nobody prints, owed by every
  translation.
- **A name can be wrong.** Nothing holds "Validity" to a text about payment.
- **A report that has one is refused by a release before this,** as every
  property the format gains is (0007).

## Alternatives considered

- **The id, shown as it is.** `valid-until` is no word of an office's, an id is
  bound to its commands and expressions, and changing one changes both.
- **A name worked out** from a text's fields and place. It is right for the
  starters it is written against.
- **A name on a column of a columns block too,** whose stack is one part to a
  reader. The section there says it with what the format has.
- **Names beside the report,** in the host's own store. They would be lost with
  the first copy of the file, and an agent would not see them.
