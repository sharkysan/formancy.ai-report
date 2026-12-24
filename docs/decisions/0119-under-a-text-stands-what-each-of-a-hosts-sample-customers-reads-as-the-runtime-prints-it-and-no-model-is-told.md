# 0119 — Under a text stands what each of a host's sample customers reads, as the runtime prints it, and no model is told

- **Status:** accepted; extended by [0120](0120-a-sample-customers-value-typed-by-hand-is-noticed-and-exchanged-for-the-value-that-prints-it.md), whose readers give a customer's values too
- **Date:** 2026-12-24
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **report-runtime,** `src/read-texts.test.ts`: a text's reading for one
    data set by each answer to a missing value, named by its label; hidden by
    a condition of its own or of its section's; in the language named; every
    text of the report, and what a preview of the same data prints.
  - **report-builder-core.** `src/samples.test.ts`: a line a customer in the
    editor's language, once where all read the same; read once for a report
    and a language and not before a text is selected; a customer's reader that
    refuses or throws said on its line; and no word of a sample in what a
    model is asked. `BUILDER_SCENARIOS`, `src/scenario-samples.ts`: a value
    put into a sentence and its answer changed, the lines following, run by
    the core and by each builder.
  - **The corpus,** `src/starters/customers.test.ts`, and the renderer,
    `src/customers.test.ts`: three customers for every starter, each a final
    render the runtime gives and the renderer prints.
  - **The Studio,** `src/preview/customers.test.tsx`, and the browser gate,
    `scripts/gate-samples.mjs`, in each builder at every pass: the lines under
    a text, and the page of the customer chosen, which holds her line word for
    word.

## Context

A person who writes a sentence sees "[Customer], [Floor]", and in the Preview
the page of one customer, whose every value is there. The one who has no
floor, or a name twice as long, is met when the letter is out. 0113 warns that
a gap may print; it does not show the sentence a customer then reads.

## Decision

**Under the words of the text selected stands what each of a few sample
customers reads.**

- **A line a customer:** their name, the text as it prints, and, where a value
  is missing, what that does and which it is: "Prints the other text. Missing:
  Floor". One line for all of them where they read the same.
- **The runtime reads it.** `readTexts(report, data, options)` gives every
  text of a report as one data set has it printed. It is `resolveReport`'s own
  path, for a preview, with a listener where `lower-text.ts` decides what
  becomes of a text, so that there is no second rule to disagree with the
  render. A text that would hold a final render back is read as the preview
  prints it, and said to.
- **The editor is given readers, not data.** `samples` in its options is a
  name and a function each, which a host writes in one line over `readTexts`.
  report-builder-core stays below the runtime, holds no customer's data, and
  asks only while a text is selected, once for each report and language.
- **No model is told.** What a model is asked is built from the report alone
  (0085, 0095); a sample stands in the state for a person and in nothing that
  leaves.
- **The Studio has three for each starter,** the corpus's: the one its data is
  of, one with a long name, and, where the starter reads a value that may be
  missing, one who lacks it, each written as what differs in the header. The
  Preview's head has a choice of whose page it prints, "Example".

## Consequences

**What it buys.**
- **The customer nobody thinks of is on the screen** while the sentence is
  written, and their page one choice away.
- **A host shows its own.** Two or three real records, or invented ones; what
  is shown is what it hands over.

**What it costs.**
- **A text is read by resolving the report,** all of it, for each customer
  after each edit: 5 to 26 ms a customer over the starters, the e-invoices
  slowest, and 171 ms for the quotation with 50,000 lines, medians under Node
  26.15.1 on an Intel i9-10900K on 24 December 2026. A host with large data
  gives samples with fewer rows. The editor waits for it.
- **Only a text has lines.** A caption, a cell, a heading and a chart's title
  do not, and a sentence is read as it was last written, not while it is typed.
- **A page's number is "…"** in a line, since no page is laid out.
- **An error in the report hides them all,** as it refuses every render.
- **A line shows a customer's data in the editor.** Whoever may edit the
  template then sees it: which records a host hands over is its decision.

## Alternatives considered

- **The host hands over data, and the editor resolves it.** The editor would
  depend on the runtime, and hold customers' records it does not need.
- **A second, smaller evaluator for one sentence.** Faster, and wrong the day
  the runtime's rule changes.
- **The pages side by side.** Three previews of a page to compare one line in,
  and three renders an edit.
- **Values invented from the field's type.** No customer is called "Text".
