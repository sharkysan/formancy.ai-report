# 0120 — A sample customer's value typed by hand is noticed, and exchanged for the value that prints it

- **Status:** accepted; extends [0106](0106-the-data-a-report-reads-is-a-pane-of-its-fields-and-one-placed-is-a-text-an-image-or-a-column-that-prints-it.md) (a value put into a sentence is printed as one placed from the data is), [0118](0118-a-texts-words-and-the-values-among-them-are-typed-as-one-sentence-a-value-one-character-of-it.md) (what is exchanged is a piece of the sentence) and [0119](0119-under-a-text-stands-what-each-of-a-hosts-sample-customers-reads-as-the-runtime-prints-it-and-no-model-is-told.md) (a customer's reader gives their values beside the texts)
- **Date:** 2026-12-24
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **report-runtime,** `src/read-values.test.ts`: a date in each of its
    styles, a number as it is and grouped, a parameter, and a total in the
    format a text prints it in; each printing, put into a text, what it was
    read as; none that is missing, and none of a report or data refused.
  - **report-builder-core.** `src/typed-values.test.ts`: a name and a date
    found and exchanged in one step, in the format that was typed; not a short
    word, a small number, a value all share, a part of a word, or one with
    nobody to tell it from; the longest that stands there; in the report's own
    language alone; and an exchange of a sentence that is another by now
    refused. `src/properties.test.ts`: a value chosen anew keeps its format
    where that shows it. `BUILDER_SCENARIOS`, `src/scenario-samples.ts`: a
    name typed, said and exchanged, in each builder.
  - **The Studio,** `src/preview/customers.test.tsx`: not one false alarm in
    any text of any starter, and a quotation's date and customer typed; and
    the browser gate, `scripts/gate-samples.mjs`, in each builder.

## Context

A person writing a letter types what they see: "Dear Mia Frei". On the one
page beside them it reads right. The next tenant's letter greets Mia Frei too.
The report is valid, nothing is missing, and no test of the template finds it,
because the mistake is in the words.

## Decision

**A piece of a text that is a sample customer's own value is said to be, with a
button that puts the value there.**

- **What is looked for** is what the values print. `readValues`, in the
  runtime, gives each value a text may hold as one data set has it printed:
  the header's fields and the parameters, a date in each of its styles, a
  number with its places and grouped, and what the report's texts print
  already, a total among them, in theirs. It is a report of nothing but those
  values, read by `readTexts`, so no format is written twice.
- **What is found** is that text, word for word, in the words of the text
  selected, not inside a longer word, and only where another customer has the
  value otherwise. What all of them share may be the sender's.
- **What is too short to tell is left:** a finding is two words, or holds a
  digit and has five characters, or has eight. "Köln", a customer's town, is
  the sender's in three starters.
- **One press puts the value there** that prints what was typed, its format
  among it, in one undo step, and the keyboard goes back into the sentence.
- **A value put into a sentence is printed as one placed from the data**
  (0106): a date in the report's language. 0118 put it in without a format,
  and it printed as the data writes it, 2026-12-24. A value chosen in another's
  place keeps the format where that shows its type.
- **And is named as the data's pane names it,** in the sentence, in its menu
  and on this button: "Name (tenantName)" where two fields are labelled
  "Name", which 0118 left alike.

## Consequences

**What it buys.**
- **The mistake no check of a template finds** is said while it is made.
- **A value is learnt by typing.** Whoever does not know that a name can be
  put in is shown it.

**What it costs.**
- **Only what a sample has is noticed.** A real customer's name that is no
  sample's, or one typed with another word order, is words like any other.
- **Only in a text, while it is selected,** in the report's own language, and
  at most three at a time. It is no problem in the list: it depends on whom the
  host gives as samples.
- **A long town is a false alarm.** "Winterthur" has ten letters.
- **Another reading of the report a customer an edit,** 1 to 5 ms over the
  starters under Node 26.15.1 on an Intel i9-10900K on 24 December 2026.

## Alternatives considered

- **A warning of report-core's.** It has the report and no data, and could
  only guess from capitals and digits.
- **Exchanged at once, as it is typed.** A person who means the words would
  watch them change.
- **The field's raw value looked for.** Nobody types 2027-01-31.
- **A model asked.** It would have to be told the customers.
