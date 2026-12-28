# 0093 — A person adds a bar, line or pie chart in either builder and edits every property it has, one field each, its series and its colours lists; the palette offers one Chart, whose kind is a field; every edit is report-core's `updateComponent`; the design view draws it as one box named by its kind and its title

- **Status:** accepted, on the owner's "yes" of 12 December 2026 to the
  proposal "charts in the two builders: the engine already draws bar,
  line and pie charts in the PDF and the Word file, but the designer
  doesn't offer them yet, so a person can't add one". Written before it
  was built, and committed as proposed: the choices the proposal did not
  name are this record's own, listed under *This record's own*. Six
  questions the build raised were answered the same day, and each answer
  is a decision of its own, under *Decided at the build*; where an answer
  changed what the proposal said, the text below says what was built. It
  extends
  [0052](0052-a-report-draws-a-bar-line-or-pie-chart-of-its-detail-rows-each-series-a-total-of-one-field-per-category.md),
  whose palette withholds a chart "until the builders edit a chart's own
  properties", and
  [0012](0012-the-builders-are-native-and-share-one-session.md), whose
  scenarios both builders run; its fields and lists are
  [0044](0044-a-person-edits-a-reports-e-invoice-in-either-builder-one-term-a-field-in-groups.md)'s,
  applied to a component. Extended by
  [0094](0094-a-person-adds-a-signing-place-in-either-builder-and-edits-its-signer-its-mark-its-box-and-its-caption-one-field-each.md),
  which ends *Signing places stay withheld*: both palettes offer a
  signing place, and `NOT_OFFERED` is gone;
  extended by [0139](0139-a-code-a-chart-a-further-table-and-a-new-page-are-put-on-the-page-each-beginning-as-one-that-prints-and-asked-for-in-an-offices-words.md)
- **Date:** 2026-12-12
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **The format's lists.** report-spec's `src/validate-chart.test.ts`
    holds the two lists this record exports, `CHART_SERIES_TYPES` and
    `FORMAT_DISPLAYS`, to what `validate-chart.ts` and
    `validate-inline.ts` refuse, by a chart and a format of every type
    read through the validator.
  - **The currency offered.** report-core's
    `src/diagnostics/parts.test.ts` holds `printedCurrencies` to every
    currency a format of the frozen sample names, by its pointer, and to
    the order the report prints them in.
  - **The fields.** report-builder-core's `src/chart-fields.test.ts`: a
    field for every property of `ChartComponent` that a person edits,
    by a table over its keys that does not compile without one; each
    field's edit one `updateComponent` of one property, undone whole; a
    pie chosen for a chart of two series refused on the Kind field with
    the validator's sentence, the chart unchanged; an average chosen
    for a series without a rounding written with one at its field's own
    places, in the same step, and said; Amount chosen in the currency the
    report prints, a parameter's, past one it reads from a detail row,
    in its QR-bill's where it prints none, and in CHF where it has
    neither; A code chosen after a parameter written in the code the
    report prints; `format-rounds-again` on the value format's Decimal
    places and `rounding-not-decimal` on a series' Places, each a core
    diagnostic standing on the object that holds the field, and a
    problem with the currency on Currency and not on Decimal places;
    and, in a
    language the report declares, each word's field its translation and
    an absent optional word no field.
  - **The lists.** The same file: Add series, Move up, Move down and
    Remove each one step through 0044's `addItem`, `moveItem` and
    `removeItem`, a series' and a colour's Move down from its own
    button; Add series unavailable at `MAX_CHART_SERIES`; the last
    series' Remove refused with the validator's reason, whole; a series,
    a colour and the series' list said to belong to a list when their
    group is added or removed; Choose colours putting `CHART_PALETTE`
    and Use the standard colours taking the palette away, each one step
    through `addGroup` and `removeGroup`; and each series drawn in the
    colour at its place once a series is moved or removed, or a colour
    removed, nothing said of it.
  - **The palette.** `src/palette.test.ts` offers a chart, every kind but
    a signing place, inserts its default and drags it, and keeps the
    default's cases 0052 wrote; `src/outline.test.ts` names a chart's
    box and row by its kind of chart and its title, or its category's
    label where it has none, in three languages; `src/properties.test.ts`
    lists a chart's fields by their keys.
  - **The scenarios.** `src/scenario-charts.ts`'s scenarios, run by the
    core against the model in three languages (`src/scenarios.test.ts`),
    and by React's `src/scenarios.test.tsx` and Angular's
    `src/scenarios.test.ts`, with axe over the end of each.
  - **The Studio.** `apps/studio/src/parity.test.tsx` compares the two
    builders' trees with a chart selected in every starter that holds
    one, its series added to, a pie refused on its Kind, and its colours
    chosen and given back; the browser gate's `gate-chart.mjs` makes the
    sales report's bar chart a line and inserts a chart by the keyboard in
    each builder, and holds each Download PDF to the corpus's chart checks
    and each Download Word to `verifyDocx`'s; `test:pictures` walks the
    pictures retaken.
  - **The pages.** `apps/pages/src/limits.test.ts` holds the React and
    Angular pages' two sentences to builder-core's built `dist`: its
    `EDITOR_LOCALES`, and the palette of its editor offering a chart over
    a report with detail rows (*The gates*, below).

## Context

A chart is in the format (0052), resolved by the runtime (0055), drawn
by the renderer with ECharts (0058) and written into a Word file as
Word's own chart (0076). The monthly sales report starter holds a bar
chart and a pie
([0067](0067-a-monthly-sales-report-is-a-starter-whose-bar-chart-and-pie-print-the-totals-its-table-prints.md)).
A person in either builder can select one, move it and remove it, and
edit only what every component has: its style and its condition. The
palette withholds Chart (`NOT_OFFERED` in builder-core's `palette.ts`),
since one inserted would be a box whose kind, category and series no
builder edits (0052). The default it would insert is already written and
held to the validator.

What there is to build on:
- **0044's machinery is general.** A field writes a value at a pointer
  in what is selected, `propertyChange` makes it the selection's own
  command -- `updateComponent` for a component -- and the editor's
  `addGroup`, `removeGroup`, `addItem`, `moveItem` and `removeItem`
  (`part-actions.ts`) edit an optional group and a list of groups through
  the same `propertyChange`. They were written for a bill and an
  e-invoice, and take a component as they stand.
- **Every control a chart needs exists.** A choice, a number, a length,
  a checkbox, a colour and a text are `PROPERTY_KINDS`, which both
  builders render natively; neither needs a new control.
- **A refused edit shows the validator's sentence on its field**
  (`refusalMessage`), and a core diagnostic shows on the field whose key
  it stands at or inside, or the field's `diagnosed` pointer (0063).
- **A chart's words are words** (0063): report-spec's walk lists its
  null label, each series' label, its empty text, its title and its two
  axis titles, and a language the report declares lacks each until it
  is written.
- **No builder edits a format yet.** A run's format is kept when the run
  is rebound, and never chosen; a chart's value format is the first a
  person needs to choose, since a total of amounts prints as an amount.

## Decision

**Both palettes offer Chart, and a person edits every property a chart
has, one field each, in the properties pane, its series and its colours
lists of groups as an e-invoice's VAT categories are.** Builder-core's
`chart-fields.ts` holds the fields, a table over `ChartComponent`'s
properties, as `invoice-fields.ts` is over an e-invoice's terms; the
builders draw them as they draw every field, and change nothing of their
own.

### What a person edits

In the order the pane shows them; every edit is
`updateComponent(report, id, 'chart', patch)` of the one top-level
property named, `null` removing an optional one.

| Property | Field or group | How it writes |
| --- | --- | --- |
| `chart` | **Kind of chart**: a choice of Bar chart, Line chart, Pie chart, `CHART_KINDS` | `chart` alone; what the new kind refuses is refused (below) |
| `title` | **Title**: an optional word | emptied, removed |
| `width`, `height` | **Width (mm)**, **Height (mm)**: lengths, required, as an image's | points |
| `category.field` | **Category**: a choice of the detail fields whose type `CHART_CATEGORY_TYPES` names, by label | the whole `category`: its order and null label kept, its format kept where `FORMAT_DISPLAYS` says it displays the new field's type, else taken away with it |
| `category.order` | **Order of categories**: as the data gives them, ascending, descending (`CHART_ORDERS`) | the whole `category` |
| `category.format` | **Categories printed as**: as the data gives it, or a format of the field's type that needs no further value -- a date's three `DATE_STYLES`, a text's `TEXT_TRANSFORMS`, a number's digits grouped at the field's places -- and, where the chart holds a format none of those is, **As the report holds it**, so that the choice shows what prints and leaving it changes nothing | the whole `category` |
| `category.nullLabel` | **Rows without a category**: an optional word | refused emptied where the field may be null, by the validator's `missing-property` |
| `categoryTitle`, `valueTitle` | **Category axis title**, **Value axis title**: optional words, shown for a bar and a line, never for a pie, which has no axis | emptied, removed |
| `series` | **Series n**, a group each, each field named after it ("Series 2: label"): **label**, a required word; **function**, a choice of `AGGREGATE_FUNCTIONS` (Sum, Count, Least, Greatest, Average); **field**, a choice of Rows -- a count alone -- and the detail fields the function totals, `CHART_SERIES_TYPES` for all but a count; **places of rounding**, an optional number, emptied no rounding; **rounding rule**, `ROUNDING_MODES`, and **round to a multiple of**, optional, both while a rounding is declared; Move up, Move down, Remove. The list's own group **Series** with **Add series**, unavailable at `MAX_CHART_SERIES` | the whole `series` list, as `/vat` is written |
| `valueFormat` | **Values printed as**: Number or Amount; **Decimal places**; **Group digits**, a number's; **Currency**, an amount's: a code, a text field of the header, or a parameter; **Currency code**, while it is a code | the whole `valueFormat` |
| `emptyText` | **Text when there is nothing to draw**: a required word | |
| `valueLabels` | **Print each value at its mark**: a checkbox | `true`, or removed |
| `palette` | **Colours**: while absent, a group with **Choose colours**, which puts `CHART_PALETTE`'s eight; while present, **Colour n**, a group each, one colour field, `#rrggbb`, with Move up, Move down, Remove, and the list's **Add colour**, unavailable at `CHART_PALETTE.length`, and **Use the standard colours**, which takes the palette away | the whole `palette` |

What is not a field: `dataset`, whose one value is `'detail'`; a series'
`id`, which a diagnostic, a review and a proposal name it by, a new one
`series-n`, the least `n` the chart does not hold; and `id` and `kind`,
which `updateComponent` never changes. Style and condition stay the
fields every component has.

**A new series** -- Add series, and the palette's default's one -- is
made by one function, `freshSeries`: the first number field of the
detail rows that no series of the chart totals yet, summed, labelled as
the field is, or after its function where that label is blank; where
none is left, the rows counted. Its words are in the report's language.

**The one edit that brings another with it.** An average needs a
rounding (0052). Choosing Average for a series that declares none writes
the series with one, in the same step: at its field's own places -- a
decimal's scale, an integer's none -- half away from zero, which its
places of rounding and its rounding rule then show. The live region says
so, "An average is rounded, so it is rounded to 2 places, as its field
is.", as 0039's reference paired with an IBAN is said. Choosing another
function keeps the rounding, and where the total then has no places to
round, report-core's `rounding-not-decimal` says so on its places of
rounding; where the value format prints fewer places than the rounding,
`format-rounds-again` says so on Decimal places (decision 1 under
*Decided at the build*).

**Choosing Amount** writes a currency format at the number's places, in
the first currency the report already prints an amount in that a chart
can read -- a code, a text field of the header or a parameter, since a
chart has no current row -- else its QR-bill's, and only where the
report prints no amount at all, CHF; the Currency field shows it
(decision 2). Currency set back to A code, after a parameter or a field,
writes the first code the report prints, else the QR-bill's, else CHF. Which currencies a report prints, in the order it prints
them, is report-core's new `printedCurrencies`, the parts collector's
list of every format's currency, read once there.

**Two lists report-spec exports**, so that a choice offers what the
validator takes and one list says it: `CHART_SERIES_TYPES`, the types a
sum, an average, a least and a greatest total, now `validate-chart.ts`'s
private `TOTALLED`; and `FORMAT_DISPLAYS`, the types each format kind
displays, now `validate-inline.ts`'s private `FORMATTED`. The validator
reads them as before.

### The commands

**No new command.** Every edit above is `updateComponent`; the lists'
and the colours' buttons are 0044's actions, which reach it through
`propertyChange`; a word in another language is `translateWord` (0063);
inserting, moving and removing a chart are what they are for every
component. So report-core's registry, report-mcp's `describe_commands`
and report-ai's proposals are unchanged, and each edit is validated,
undone and refused as every edit is (0008).

### What a field shows

- **A refused edit** shows the validator's sentence on the field typed
  in: its error at or inside the field's pointer, else the nearest
  around it, else its first (`refusalMessage`). A pie chosen for a chart
  of two series is refused on Kind of chart with "a pie is the shares of one
  series, and this chart has 2"; a pie chosen while an axis is titled,
  with "a pie has no axis to title"; Sum chosen for a series of a text
  field, on Function. Nothing a person wrote is taken away to make a
  kind or a function fit: they remove the series or the title
  themselves, one step each, and choose again.
- **A refused list action** -- Add series on a pie, the last series
  removed, a colour removed below the series' count -- is said in the
  live region with the validator's reason, as 0044's are.
- **`invalid-chart` and the format's other refusals never stand in a
  session**, which refuses a report the validator refuses; they reach a
  person only as a refused edit's sentence.
- **report-core's chart diagnostics stand on the field that fixes
  them**: `format-rounds-again`, which stands at the value format, on
  Decimal places, and `rounding-not-decimal`, which stands at a series'
  rounding, on its Places, each by the field's `diagnosed` pointer, as
  0063's translated expressions are; `word-missing` on a word's field in
  the language that lacks it. Each is in the problems pane too, as now.
  A `diagnosed` pointer takes nothing that stands at another field's
  key: one at the value format's currency stands on Currency, not also
  on Decimal places, whose pointer is the whole format
  (`propertyPanel`).
- **What only the renderer can say** -- category labels that do not fit
  across their slots, words that would meet, bars too thin (0058) -- is
  refused by the render, and the Studio's Preview says so, with a link
  to the chart; no field can say it before a render.

### What the design view draws

**One box, the chart's width and height, as it is drawn today, named by
its kind of chart and its title**: "Bar chart: Umsatz nach Sparte", or by
its category field's label where it has no title, `label.kindDetail` as
an image and a signing place are named
([0071](0071-a-report-marks-where-each-signer-signs-and-dates-and-the-renderer-says-where-each-place-landed-on-the-pdf-it-drew.md)).
Its outline row is named the same. No mark is drawn in it: the canvas's
note says the design view is not the PDF, and the Preview beside it is
the PDF, drawn by the renderer
([0029](0029-the-preview-stands-in-the-design-views-place-where-it-does-not-fit-beside-the-builder.md)).
ECharts stays the renderer's alone (0058, `CONFINED`): no builder depends
on a charting library.

### What the palette offers

**One entry, Chart, inserting the default 0052 wrote**: a bar chart of
the detail rows, its category the first detail field of text, a date or
a number, in the data's order, its rows without one labelled; its
series `freshSeries`'s; its value format a number at the summed field's
places; 300 by 180 points, or the printable area where that is smaller.
Its kind is then a field, as it is a property in the format (0052): a
pie is one choice away, its one series a sum or a count already.
`NOT_OFFERED` becomes the signing place alone.

**A report that cannot hold one** -- no detail dataset, or none of its
fields of text, a date or a number -- draws Chart unavailable, saying
what to declare first (`palette.needsChartData`), and an insert or a
drag of it is refused as `unavailable`. A detail dataset with no number
field charts the count of its rows. The drop targets and the place
chooser offer what the validator takes: the body and the summary, and a
section, a columns block or a keep-together block there; never a page
region.

### A chart's words in a report's languages

In the report's own language each word is the report's own field. In a
language its translations declare, each that holds a letter is that
language's field (`wordField`): empty until written, the report's word
its placeholder, saying in how many places it stands, and written by
`translateWord`. An optional word the chart does not hold -- a title, an
axis title, the label of the rows without a category -- has no field
there: it is added in the report's own language alone. Every other
field is the same in every language and edited in any. The default's
words are written in the report's language, so a chart inserted into a
report that declares another makes that language lack them: its box
says so (0063), and Ask counts them for a model (0086), whose request
already reads a chart's words, as report-spec's walk gives them (0085).

### The scenarios

In builder-core's `scenario-charts.ts`, over a report of its own -- a
month's sales lines, fields of text, a date and numbers, one table of
them in a currency the header holds -- and, from the second to the
tenth, a bar chart beside a pie in a columns block, as the sales report
sets them; the eleventh over a report with no detail rows. Each by
name:

1. **insert a chart from the palette by keyboard into the summary, and
   undo it**: Chart, the place chooser, the summary; the box and its row
   named Bar chart and the category's label, Kind of chart Bar chart;
   undo takes it away.
2. **choose a chart's category and the order of its categories**: the
   Category choice, the order Ascending, each one step, the document
   holding them.
3. **add a series, move it up and remove it**: Add series, Series 2's
   Label typed, Move up, Remove, each one step, the keyboard following
   the series as 0044's lists do.
4. **change a chart's kind to a line, and to a pie, refused on its field
   while it has two series**: Line chart taken; Pie chart refused, its
   sentence on Kind of chart, the document unchanged; Series 2 removed, Pie chart
   taken.
5. **choose an average, which brings its rounding, and print the values
   as an amount**: Average, the live region saying the rounding came
   with it at the field's two places; Amount, in the currency the
   header's field holds, as the report's table prints it.
6. **say a series rounded more finely than its values print, on Decimal
   places**: Series 1's places of rounding 3, the diagnostic on Decimal
   places, which typed 3 clears.
7. **choose a chart's own colours, change one, and give the standard
   ones back**: Choose colours, Colour 2 typed, Use the standard colours.
8. **undo and redo a chart's kind, its series and its colours**: three
   edits undone and redone, the history naming each.
9. **select a bar chart and a pie beside it from their rows and their
   boxes**: each by its name, its properties its own.
10. **write a chart's words in a language the report declares**: French
    chosen, the title's and the empty text's fields empty with the
    German as placeholder, each written, the box no longer saying a
    word is missing.
11. **say what a report needs before it can hold a chart**: the scenario
    report, with no detail rows, draws Chart unavailable with its
    sentence.

The Studio's parity test selects a chart in every starter that holds
one, adds a series, chooses a pie, refused, and chooses its colours and
gives them back, then undoes them; the browser gate is below.

### The gates

- **The Studio's browser gate**, a step of its own, `gate-chart.mjs`: in
  each builder, the sales report's bar chart selected from its row by
  its name, its kind changed to a line, and a chart inserted from the
  palette by keyboard into the order confirmation's summary; each
  Download PDF held by the corpus's `verify`, whose chart checks hold
  each word, bar, line and slice to the block the runtime resolves under
  Node of the report the page holds, and each Download Word by
  `verifyDocx`, whose `check-docx-charts.ts` holds the chart's part to
  the same block; then undone; nothing sent, as `gate-images.mjs`
  holds.
- **The README's pictures**, retaken by `node scripts/pictures.mjs`: the
  palette now draws Chart, and the sales report's act selects
  "Bar chart: Umsatz nach Sparte" where it selected "Chart (by-category)",
  so its caption and its properties change.
- **The product pages.** The start page's limits name no chart, and no
  page names a signing place's absence; the React and Angular pages
  said, in four languages, "No chart in the builder's palette yet, and
  the editor's own words are in English, German (Switzerland) and French
  (Switzerland) only, not yet Italian". That is two sentences now: "The
  newest release has no chart in the builder's palette yet: the source on
  GitHub and the Studio offer one", and the editor's languages as
  before. A case in `limits.test.ts` holds both to builder-core's built
  `dist`, a devDependency no page imports, as report-ai's and
  report-mcp's are: `EDITOR_LOCALES` the three languages, and an
  editor's palette, made by `createReportEditor` over a report with
  detail rows that report-core's `openReportSession` opens -- report-core
  a devDependency of the pages for that alone -- offering a chart, a
  default one and no reason it has none, which a palette that withheld
  the chart again, or offered it only as unavailable, would not.
  `REACT_STATUS` and `ANGULAR_STATUS` send the release's half back at the
  next release (decision 5).

### Signing places stay withheld

A signing place is a component a builder can show and not yet make:
its signer is a role a host maps to a person when it sends to a signing
service (0071,
[0072](0072-a-final-render-and-the-places-it-reports-are-written-as-an-envelope-definition-for-a-signing-service-which-the-host-sends-with-its-own-account.md),
[0091](0091-a-final-render-and-the-places-it-reports-are-also-written-as-the-payload-of-a-self-hosted-signing-services-envelope-which-the-host-uploads-with-the-pdf.md)),
and how a person names a role, and what the builder says of the service
it is for, are decisions of their own. 0071's accepted recommendation
leaves a place's editing in the builders to a record of its own; this
one does not decide it.

## Consequences

**What it buys.**
- **A person adds a chart.** Every property 0052 defined is a field, so
  a chart made in either builder is any chart the format holds, and the
  PDF and the Word file draw it as they draw the sales report's.
- **Nothing new below the builders but two lists and a read.** No
  command, no registry entry, no renderer change: the validator, the
  core's diagnostics and the runtime already hold a chart, and each edit
  is held by them. report-spec exports two lists it held privately, and
  report-core reads which currencies a report prints.
- **Neither builder changed.** React's and Angular's draw a chart's
  fields and lists as they draw every field and group, and run the
  chart's scenarios as they run every scenario: their code is as it was.
- **One list a rule.** The choices offer what the validator takes, read
  from the lists it reads.

**What it costs.**
- **A kind is changed in steps.** A two-series bar becomes a pie only
  once a person removes a series, and an axis-titled one once they empty
  its titles; Kind says which, but it is two or three steps where an
  edit that adapted the chart would be one.
- **Colours follow places, now in a person's hands.** Moving or removing
  a series moves the colour of every series after it, 0052's cost; the
  builder says nothing of it.
- **The first formats a builder edits are a chart's.** A run's, a
  column's and an aggregate's are still not chosen; the record that
  offers them takes the chart's fields as its start, or two places will
  say what a format is.
- **The category's formats are those that need no further value**
  (decision 6). A number category prints at its field's places, grouped,
  and its places are not chosen; a date's style is one of three and its
  pattern is not typed; a text is printed as given, in capitals or in
  small letters, and a text category is never printed as a date or a
  number, though the format takes one. A chart that holds another
  format, written by an agent or by hand, shows "As the report holds it",
  and keeps it until a person chooses another.
- **A default currency is chosen for a person** (decision 2). Choosing
  Amount in a report that prints no amount and has no QR-bill writes
  CHF, and so does A code chosen after a parameter in one that prints
  no code, because the
  product is Swiss-first, until they choose or type another; it is shown
  on the Currency field and its code, never written unseen.
- **The design view says nothing of a chart's layout.** A box too small
  for its labels is refused by the render, not by its field: the person
  learns it from the Preview.
- **Words.** Every new name is in the three catalogues; they go in
  `text-chart-*.ts` files spread into them, as 0086's are, which keeps
  each catalogue under the 600-line bound. Counted on 12 December 2026
  at the build, by the message ids each file declares: 73 a language,
  219 in all, every one new, and no message of the catalogues before
  them changed; `text-en.ts` is 507 lines by then, `text-de-ch.ts` 454
  and `text-fr-ch.ts` 452.
- **Bundle and run time.** builder-core grows by its chart fields and
  their words, and the Studio's builder chunk with it; no dependency is
  added. The scenarios add their run to each builder's suite and the
  core's, and the browser gate a step. Measured on 12 December 2026 under
  Node 24.21 on Windows, the build against its base, 4e0134e, each built
  by turbo in a worktree of its own: builder-core's `dist/index.mjs` from
  434,977 bytes to 489,134 (+12 %; 115,073 to 130,150 by `gzip -9`), and
  the Studio's chunk that holds both builders, `assets/index-*.js`, from
  1,117,576 bytes to 1,146,983 (+2.6 %; 346,072 to 352,549 gzipped),
  every other chunk the same size, ECharts' among them. The chart
  scenarios are 33 cases of each suite, eleven in three languages, run
  with `--maxWorkers=1` and summed from vitest's JSON report: 0.2 s of
  the core's 22 s, 38 s of React's 280 s and 21 s of Angular's 160 s. The
  browser gate's step, both builders over the Studio the gate built,
  timed alone by a script kept outside the repository: 7.5 s in React
  and 6.4 s in Angular at 360 pixels, where one pane shows, and 7.4 s
  and 6.1 s at 1,440, once in each of the gate's passes that walks the
  journey.
- **The pictures and the pages move.** The palette's picture and the
  sales report's are retaken, the latter's caption naming its chart "Bar
  chart: Umsatz nach Sparte" (decision 4); each builder's page says its
  two absences as two sentences in four languages; and `apps/pages` takes
  builder-core as a devDependency no page imports (decision 5).

**What it forecloses.** Nothing that cannot be undone: the fields are
builder-core's, and the format is unchanged.

## Alternatives considered

**Three palette entries, Bar chart, Line chart and Pie chart.** A pie
would be one insert away. But an entry is a component kind -- a drag's
subject, a drop target, a picture's item -- and a chart is one kind whose
kind of chart is a property (0052): three entries would be one kind
offered three ways, the palette's model changed for it, and the same
pie one choice away anyway.

**A dialog that asks for the kind, the category and the series before
it inserts.** It would be a second editor of the same properties, held
to nothing the pane is held to. The palette inserts a default the
validator takes and the pane edits it, as for every kind.

**A kind change that adapts the chart**: a pie chosen taking away the
series past the first and the axis titles. It would drop what a person
wrote, said in the live region but gone from the chart, and a pie chosen
by mistake and changed back would not give them back but by undo. The
one edit that brings another with it adds what the format requires and
takes nothing away.

**Refusing an average until a rounding is declared.** Strictly one
property an edit. But the validator's sentence says an average is
rounded, not how to make it so, and the rounding a person would type is
almost always the value format's places; 0039 pairs a reference with an
IBAN for the same reason.

**The design view drawing the chart**, by ECharts or by a sketch of
bars. ECharts is confined to the renderer (0058), so that no builder
depends on a charting library, and a sketch would be a second drawing
that disagrees with the PDF where it matters. The Preview is the PDF.

**New commands**, `addSeries`, `setChartKind`. Each would be
`updateComponent` again, and one more thing the registry describes to an
agent (0088) that the patch already does.

**The series or the colours as one text field**, JSON or a list typed
with commas. A refusal could not point at the series it concerns, and
neither builder could name a series to a screen reader.

**The formats withheld** until a record gives every run's format. A
chart of amounts would then print as a number, and
`format-rounds-again` would stand on nothing a person could change.

**The signing place in the same record.** Its signer and its service are
a decision someone could undo apart from charts (above).

## This record's own

Within the owner's "yes", what the proposal did not name, and the owner
may object to:

1. One palette entry, Chart, its kind a field.
2. A kind or a function the chart cannot take refused with the
   validator's sentence, never adapted.
3. Average bringing its rounding, half away from zero; its places were
   answered at the build (decision 1, below).
4. The value format edited whole, and the category's as a choice of the
   formats that need no further value (decision 6).
5. CHF where a report prints no amount and Amount is chosen (decision
   2).
6. The colours a list of groups with Move up, Move down and Remove, as
   the VAT categories are, rather than eight fixed fields (decision 3).
7. A chart's box and row named by its kind of chart and its title
   (decision 4).
8. An optional word a chart does not hold having no field in another
   language.
9. report-spec exporting `CHART_SERIES_TYPES` and `FORMAT_DISPLAYS`.
10. The builders' pages held by a case reading builder-core's built
    `dist`, a devDependency of `apps/pages` (decision 5).

## Decided at the build

Six questions the build raised, answered on 12 December 2026. Each is a
decision someone could undo apart from the others.

1. **An average brings its rounding at its field's own places**, a
   decimal's scale and an integer's none, half away from zero, shown on
   the series' places of rounding and rounding rule as any rounding is,
   and said in the live region. Not the value format's places, which
   the proposal named: no rule of a builder's said which, and the
   field's places are what its values hold, so an average of amounts is
   rounded to the centime whatever the chart prints. Where the value
   format then prints fewer places, `format-rounds-again` says so on
   Decimal places.
2. **Amount is offered in the first currency the report prints**: a
   code, a text field of the header or a parameter, in the order report-
   core's `printedCurrencies` finds them; a currency read from a detail
   row is passed over, since a chart has no current row; else the
   QR-bill's; and **CHF only where the report prints no amount**,
   because the product is Swiss-first. It is shown on the Currency field,
   and its code on Currency code, never hidden.
3. **The colours are a list** of groups, Colour n each, with Move up,
   Move down and Remove, Add colour and Use the standard colours, as the
   VAT categories are.
4. **The box's and the row's name changes with the kind**: "Bar chart:
   Umsatz nach Sparte" becomes "Line chart: Umsatz nach Sparte". The
   README's pictures are retaken with `node scripts/pictures.mjs`, never
   by hand, and each caption quotes only text the picture's parts hold.
5. **The pages.** No page names a signing place's absence, so it stays
   unsaid. The React and Angular pages name "not yet Italian", which is
   builder-core's `EDITOR_LOCALES`: `apps/pages` takes builder-core as a
   devDependency, and report-core for the session an editor is made
   over, `limits.test.ts` holds that sentence and the chart's to them,
   the chart's to the palette itself, and the building blocks' row for
   `apps/pages` says so.
6. **The category's formats are those that need no further value**, and
   the costs above say what that leaves out.
