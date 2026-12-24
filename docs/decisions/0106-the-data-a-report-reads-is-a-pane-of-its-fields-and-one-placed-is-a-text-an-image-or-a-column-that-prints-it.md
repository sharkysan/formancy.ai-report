# 0106 — The data a report reads is a pane of its fields, and one placed is a text, an image or a column that prints it

- **Status:** accepted; extended by [0120](0120-a-sample-customers-value-typed-by-hand-is-noticed-and-exchanged-for-the-value-that-prints-it.md), which puts a value into a sentence in the format one placed from the data has
- **Date:** 2026-12-22
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **report-builder-core.**
    - `src/data-fields.test.ts`: the fields listed by dataset, each with a
      word for what it holds in every language, two of one label told
      apart; a field read once per report a text that prints it or an image
      that draws it, a date in the report's language and a number to its
      places; one read once per row a column at any place of a table, its
      width leaving the column that fills the rest its room, or a table in a
      report with none; an image of a row refused with why; a full table
      offered no place; the places between columns found across the table and
      beside a column's row; and a field the report loses let go of.
    - `BUILDER_SCENARIOS`: a field placed on the page and one between two
      columns by the keyboard, each undone, one no place takes, and the pane
      hidden and shown again, run by the core against the model and by each
      builder with Testing Library.
  - **Each builder,** `src/data.test.tsx` in React and `src/data.test.ts` in
    Angular: the keyboard back on the field where a place was not chosen,
    and a field no place takes described by why.
  - **The install gate,** `scripts/install-fixture/structure.ts`: both
    packed builders draw the fields the state lists.
  - **The browser gate,** `apps/studio/scripts/gate-data.mjs`, at every pass
    of the journey, in each builder: a field placed on the order
    confirmation by the keyboard, and one dragged by a real pointer between
    two columns of the equipment register, or placed by the keyboard where
    one pane shows at a time; each Download PDF and Download Word held to
    the document resolved under Node.

## Context

A designer's review of the Studio, whose points the owner approved, found
that nothing in the builder showed what data a report has. A person who
wanted the customer's name on the page inserted a text, looked for the
property that binds a run, and had to know that a field called `customer`
existed. A column for a price was a table's *Duplicate* and three
properties. The fields were in the state's property lists alone, one at a
time, for a component that was there already.

## Decision

**The data a report reads is a pane of its own: every field, by the dataset
that gives it, with what it holds. A field dragged or placed by the keyboard
becomes a component or a column that prints it.**

- **The list.** Beside the outline, in the first column, under a heading a
  dataset: *Once per report* and *Once per row*, which is what decides where
  a field can print. Each says its label, as the data contract has it, and
  its type in the editor's words.
- **What a field becomes.** One read once per report is a text that holds
  it, or an image that draws it. One read once per row is a column of a
  table, titled by its label; in a report with no table it brings one, with
  that column. An image of a row prints in no table, so it stays in the list
  and says so.
- **In a format.** A date prints in the report's language and a number to
  the places it declares, as a report generated from a form prints them
  ([0045](0045-a-report-generated-from-a-formancy-form-is-a-deterministic-first-draft-and-what-it-left-out-is-listed.md)),
  and so does the first column of a table inserted from the palette. Without
  one a date printed as the data writes it.
- **A new column's width is a number,** by its type, and less where the
  column that fills the rest would be left under 96 points. It does not fill
  the rest too: two that do halve it.
- **The places.** A field goes where a component goes, by the same places
  and the same chooser, or between two columns, each place an upright line
  on the edge between them. `placeAt` drops at a place chosen from the list,
  for every subject alike.
- **The pane is one of the editor's:** hidden and shown as the outline is
  ([0019](0019-a-person-hides-the-panes-the-design-view-needs-the-room-of.md)),
  one of the toolbar's views
  ([0103](0103-the-toolbar-stands-in-four-groups-the-core-decides-its-tools-icons-and-its-views-one-switch-that-says-which-panes-are-shown.md)),
  and as high as its list, at most a third of the column.

## Consequences

**What it buys.**
- **A person sees what they can print,** and puts it there in one gesture.
- **A placed field is right the first time:** bound, formatted, aligned as
  its type is, selected, and one undo away.
- **A host's own form is met by its labels,** which the contract holds.

**What it costs.**
- **A full table does not take another column and print.** On 22 December
  2026 each field of the starters' rows was put into its table, at the place
  after the first column. In the order confirmation and the payment reminder
  all but the description print; in the quotation, the invoice and the
  e-invoices, whose columns take the page's width already, almost none do:
  the renderer refuses a word its column does not hold, and the Preview says
  which. The column is there, selected, its width a field away.
- **The outline is shorter.** The two share a column, and the palette stands
  above the tree in the outline's half.
- **A list of a hundred fields is a list of a hundred fields:** no search and
  no order but the contract's.
- **What a field is called is the contract's label** in its own language,
  whatever the editor's or the report's.
- **`DropTarget.location` may be a place among columns,** so a host that
  reads it for a component asks which it is; `placeAt` needs neither.
- **One more view in the toolbar's switch,** which on a screen under 360
  pixels stands alone in a row of its own.

## Alternatives considered

- **The fields in the palette.** The palette is kinds and the data is values;
  together, forty entries with two meanings in one list.
- **A field dropped with its label, "Customer: …".** Half of what is placed
  stands under a heading or in a sentence that has its own words.
- **A row's field anywhere, repeated by itself.** The format repeats a row in
  a table alone.
- **A new column that fills the rest too.** What this first did: the
  description was halved and five of six starters refused to print.
- **The other columns narrowed to make room.** The person set those widths,
  and none of them would be asked.
- **A tree with the fields inside each table.** A field is the dataset's and
  every table of it reads the same ones
  ([0062](0062-a-report-holds-several-tables-over-its-detail-rows-each-printing-and-totalling-the-rows-its-condition-selects.md)).
