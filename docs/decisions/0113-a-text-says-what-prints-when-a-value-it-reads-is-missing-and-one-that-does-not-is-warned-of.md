# 0113 — A text says what prints when a value it reads is missing, and one that does not is warned of

- **Status:** accepted; extended by [0118](0118-a-texts-words-and-the-values-among-them-are-typed-as-one-sentence-a-value-one-character-of-it.md), which makes the other text one field
- **Date:** 2026-12-24
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **report-spec,** `src/validate-when-missing.test.ts`: the four answers and
    what is refused of each, the other text's runs held to the text's own
    rules, and its words asked of every language.
  - **report-runtime,** `src/lower-text.test.ts`: each answer in a final
    render and in a preview, white space counted as missing, the refusal
    naming the value by its label, and a text without an answer printing as
    before.
  - **report-render-pdf,** `src/when-missing.test.ts`: each answer read back
    from the PDF, with the value and without; the handover that names no floor;
    and the invoice refused while its period has no end.
  - **report-core,** `src/diagnostics/gaps.test.ts` and
    `src/expressions/present.test.ts`: what is warned of, what a condition
    proves, and where the warning stays silent; `src/commands/readers.test.ts`:
    a field the other text alone reads takes the answer with it and leaves the
    text; `src/reach.test.ts`: an account in the other text is found, and an
    answer that leaves out an account, or an e-invoice's total, is named; `src/facts-notes.test.ts`: the note an
    agent reads.
  - **`BUILDER_SCENARIOS`:** `scenario-missing.ts`, run by the core and by each
    builder; `src/missing-fields.test.ts`: every answer the format has, worded
    in each language.
  - **report-forms,** `src/starter.test.ts`: the lines the generator writes, to
    the starters' hashes.

## Context

Null prints as nothing
([0007](0007-a-report-definition-is-its-own-versioned-document.md)). A field
that is declared as one that may be null is allowed to be, in a final render
too, so "This offer is valid until 31 January 2027." printed as "This offer is
valid until ." for the one customer whose date nobody had entered: no error, no
warning, and a letter in the post. Three of our own starters had such a text.

An author could avoid it with a condition or an expression, and had to think of
it unasked. Someone who writes letters in an office does not, and the plan for
the Studio's everyday use, which the owner approved on 24 December 2026, starts
here: a person who trusts the page must be able to.

## Decision

**A text may say what prints when a value it reads is missing, `whenMissing`,
and a text that would print a gap and does not say is warned of.**

- **Four answers,** `MISSING_KINDS`. `refuse`: a final render is refused, as
  `no-text-value`, naming the value by its label, until it is there. `omit`:
  the whole text is left out, as by a condition that does not hold. `replace`:
  another text prints in its place, its `content`, held to every rule the
  text's own runs are and asked of every language. `blank`: the text prints
  with nothing where the value would stand.
- **Missing is null, or white space alone.** A field or a parameter that holds
  only white space prints the same gap. An expression's empty text is not
  missing: its author computed it. Its null is.
- **A preview is never refused for it.** Under `refuse` it prints the gap and
  warns, as it does for everything the data lacks
  ([0010](0010-the-runtime-resolves-a-report-into-a-renderer-neutral-document.md)).
  The other text of `replace` waits for its own values in the same way.
- **The warning,** `gap-in-text`, is report-core's: a text of more than one
  thing that prints, which reads a field that may be null, or a parameter a
  host may leave out, and says nothing. It is silent where the text's own
  condition, or that of what it stands in, proves the value there, read from
  the conditions joined by `&&` that say `header.until != null`.
- **A report that says nothing prints as it did.** The property is optional
  and the warning refuses nothing.
- **Both builders ask it,** "When a value is missing", under the words of a
  text that reads a value and of no other, its first choice "Not decided: a gap
  prints", with the warning standing on it.
- **An answer that hides a payment is a change that reaches one.** A step a
  model proposes which lets a text leave out an e-invoice's total, or an
  account, where a value is missing is refused as every such step is
  ([0095](0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md)).
- **Our own reports answer it.** The form generator writes `blank` on the line
  of an answer that may be missing, because "Remarks:" with nothing after it is
  what an empty form says; the flat handover prints the address alone where no
  floor is named; and the two e-invoices wait for the end of a period that has
  a start.

## Consequences

**What it buys.**
- **A sentence with a hole in it is seen while it is written,** and not by the
  customer who gets it.
- **The answer is a choice of four,** in words, where it was an expression.

**What it costs.**
- **Reports written before show new warnings.** One a text, until it is
  answered, or its field is declared as one that is always there.
- **The answer is one for the whole text.** A text that reads two values cannot
  leave the place of one empty and refuse for the other; it is written as two
  texts, or as an expression.
- **An older release refuses a report that says it,** whole, as
  `unknown-property`: 0.4.0 and before.
- **What proves a value there is read narrowly.** `header.until != null` joined
  by `&&` is understood; the same said by `!(header.until == null)`, by `||` or
  by a comparison is not, and is warned of though it is right.
- **The e-invoice starters refuse a period that has a start and no end,** which
  EN 16931 allows and their page has no sentence for.
- **A value of white space is not warned of beforehand,** since only the data
  shows it, and a text that says nothing prints its gap as before.
- **Only a text is asked.** A table's cell, a group's header, a chart's title
  and a code's content are as they were: an empty cell is read as one, and a
  payment code refuses a missing value already.
- **An expression that joins text to a missing value is not seen.** The warning
  reads what a text's runs read, not what an expression does with it.

## Alternatives considered

- **Refusing every gap by default.** It would refuse, on the day of an update,
  reports that print today, "Remarks:" on every empty form among them.
- **A placeholder for every missing value,** a dash or "n/a". Right in a table,
  wrong in a sentence: "valid until –." is as broken as the gap.
- **An answer for each value, not for each text.** Two values in one sentence
  would ask twice, and could be answered so that they contradict each other:
  the sentence is what is left out or replaced.
- **Leaving it to conditions and expressions.** They still work and are what
  silences the warning in the reports that have them; nobody who does not know
  they are needed writes them.
