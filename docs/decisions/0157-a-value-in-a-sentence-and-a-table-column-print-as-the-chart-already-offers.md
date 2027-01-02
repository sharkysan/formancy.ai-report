# 0157 — A value in a sentence, and a table column, print as the chart already offers

- **Status:** accepted; extends [0093](0093-a-person-adds-a-chart-in-either-builder-and-edits-every-property-it-has-one-field-each-its-series-and-its-colours-lists.md)
  and [0118](0118-a-texts-words-and-the-values-among-them-are-typed-as-one-sentence-a-value-one-character-of-it.md)
- **Date:** 2027-01-02
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **The fields,** `report-builder-core/src/value-format-fields.test.ts`:
    the label names the value; a date is offered its styles; capitals only
    for a text; a format the choices do not know held as the report holds
    it; an e-invoice refusal on Decimal places, in the core’s sentence;
    no format field on a table’s totals or a payment part’s amount.
  - **Both builders,** `scenario-formats.ts` in `BUILDER_SCENARIOS`, run by
    the core and by React’s and Angular’s suites in three languages.
  - **The PDF,** `apps/studio/src/preview/formats.test.ts`: on the invoice,
    a long date and a quantity at no decimal places, and one undo of each.
  - **The handbook’s words and pictures,** `apps/studio/src/handbook.test.ts`
    and `apps/studio` `test:pictures`.

## Context

A chart’s values already print as a number or an amount, with decimal
places. A date in a sentence and a quantity in a table column held a
format the builders did not show. The sketch of 2 January 2027 put the
same fields the chart has on those values, in Vorlage bauen.

Daniel said Ja on 2 January 2027 to that sketch, and to six points: the
label names the value; upper and lower case only for text; a format the
choices do not know stays as the report holds it; the truncated choice
becomes Unchanged; table totals wait for step 7, and a payment part’s
amount for the payment step; field sentences keep Sie.

## Decision

**The fields stand with the value.** A value in a sentence has them in
that value’s group. A table column has them under Value. The label is
`{name} printed as`.

**Only what fits the type is offered.** A text may be capitals or small
letters. A date, a datetime and an instant may be a short, medium or long
date. An integer and a decimal may be a number or an amount, with the
places, the grouping or the currency a chart’s values have. Unchanged
writes no format. A chart’s category still says As the data gives it.

**A format the choices do not know stays as the report holds it,** shown
as As the report holds it, with the places and the rest while it is a
number or an amount.

**An e-invoice refusal stands on the field,** in report-core’s sentence.
Decimal places is diagnosed at the whole format, as a chart’s is. The
field a diagnostic is most closely about shows it: Value does not take
the format’s.

**Table totals and a payment part’s amount wait.** This step adds no
format field there.

## Consequences

**What it costs.**

- A table’s total cells still print as the report holds them, until
  step 7.
- A payment part’s amount still prints as the report holds it, until the
  payment step.
- Choosing Unchanged takes the format away; the runtime then prints the
  value as the data gives it.

**What it forecloses.** Offering capitals for a number; renaming a
chart’s category choice to Unchanged in this step.

## Alternatives considered

- **The same label as the chart, Values printed as.** The label names
  the value, so a sentence with two values has two fields a person can
  tell apart.
- **Keep As the data gives it.** The words were cut off on the closed
  choice; Unchanged is the word chosen for this step.
