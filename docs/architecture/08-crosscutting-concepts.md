# 8. Cross-cutting concepts

Concepts that run through more than one building block, and that a reader
needs in order to follow any of them.

## 8.1 Exact values

A decimal or a large integer travels as a string with its type and never
passes through a JavaScript number, as in Formancy Data
([formancy.ai-data 0008](https://github.com/sharkysan/formancy.ai-data/blob/main/docs/decisions/0008-exact-values-travel-as-strings.md)).

| Where                   | How                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Data in                 | A decimal only as a canonical string within its field's scale, never a number; an integer as digits or a safe integer ([0010](../decisions/0010-the-runtime-resolves-a-report-into-a-renderer-neutral-document.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| A formancy number       | A double already in the submission, turned into digits once and never the reverse: a safe integer's digits, or, nearer zero than 2^53, the shortest decimal that is the double when it has at most 15 significant digits, which every decimal of at most 15 significant digits a person typed comes back as, and refused as `inexact-number` otherwise, never rounded; a property test holds the 15 digits rather than a citation. A number typed with more digits was rounded when formancy stored it, and prints as that double where its shortest decimal is short ([0042](../decisions/0042-a-report-reads-a-formancy-forms-submissions-against-the-exact-version-that-collected-them-as-the-host-hands-them-over.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Expressions             | Each member bound as what it was checked as: an integer a `bigint`, a decimal upstream's `Decimal` ([0009](../decisions/0009-an-expression-is-checked-and-bound-member-by-member.md)). A double literal, `double()` and `/` are errors where they are written, because upstream hands an integer and a double back alike: `3 / 2` printed 1                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Totals                  | Computed exactly and rounded once, to the exact total, as declared: each group's and the report's apart, so rounded subtotals need not add up to the rounded total ([0010](../decisions/0010-the-runtime-resolves-a-report-into-a-renderer-neutral-document.md)). A table that selects its rows totals them as `table` by the same function, rounded once, and one without a condition is handed the report's totals themselves; `totals` stays every detail row's under every table ([0062](../decisions/0062-a-report-holds-several-tables-over-its-detail-rows-each-printing-and-totalling-the-rows-its-condition-selects.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Printing                | Intl is handed the exact digits, already rounded half away from zero to the places shown. A format that would round a rounded total again is a diagnostic ([0009](../decisions/0009-an-expression-is-checked-and-bound-member-by-member.md)). Intl decides every character it writes, but one: each narrow no-break space, U+202F, prints as a no-break space, U+00A0, decided once in the runtime's `format.ts` for both engines ([0092](../decisions/0092-every-narrow-no-break-space-intl-writes-into-a-formatted-value-prints-as-a-no-break-space.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| A payment code's amount | A QR-bill's and an EPC QR code's alike: written from its own digits and never rounded; a third decimal is refused, so rounding stays where the total is computed. An EPC QR code's is written as short as it can be, as Austria's PSA asks ([0022](../decisions/0022-a-report-carries-one-swiss-qr-bill-at-the-foot-of-its-last-page.md), [0025](../decisions/0025-a-report-prints-an-epc-qr-code-held-to-the-epc-rules-beside-the-qr-bill.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| An e-invoice's totals   | Computed once, in `Decimal`, from the very values the table prints: each VAT category's tax is its basis times its rate over 100, rounded once, half away from zero, and never per line; a line's net amount and a paid amount are whole cents, refused rather than rounded, and a net amount other than its quantity times its net price rounded once is refused; a rate is compared by value, so `19` and `19.00` are one rate. The XML writes each amount from its own digits at two places, and the page reads the totals by name, so that it prints what the XML holds ([0027](../decisions/0027-a-report-carries-one-en-16931-invoice-written-from-the-values-its-page-prints.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| A chart                 | Each series totalled by the function every aggregate is, `totalOf`, in the decimals the compiler types it in, so a bar and the table's subtotal of one definition, over the same rows, are one value; its value axis one, two or five times a power of ten, found by BigInt division on a decimal's units; a pie's share the exact ratio of its value to the sum of its slices, rounded once, half away from zero, and printed by `percent`, which refuses a fraction Intl would round again. The block holds each value twice, its exact digits and its text: a renderer is handed strings to print and makes a coordinate of the digits, never a number to print ([0055](../decisions/0055-the-runtime-resolves-a-chart-exactly-its-totals-as-every-total-and-every-word-it-prints.md)). The renderer places a value by its distance from the lowest tick in the ticks' interval, and a slice by its share of the slices' sum, each worked out in BigInt on the decimals' units to 17 places, `QUOTIENT_UNIT`, and made a double only as the coordinate ECharts is handed; ECharts is handed no value, so it rounds and formats none [0058](../decisions/0058-the-renderer-lays-a-chart-out-with-apache-echarts-and-prints-its-marks-and-its-words-where-echarts-placed-them.md) |
| Lengths                 | Points, on the hundredth of a point; a finer one is refused, not rounded, so one layout has one stored value and one hash ([0007](../decisions/0007-a-report-definition-is-its-own-versioned-document.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |

## 8.2 Refusals

A refusal says what stopped the work and where, and the work leaves nothing
half done behind it. Each layer has its own kind:

| Layer            | A refusal is                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | And leaves                                                                                                                                                                                                                             |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Format           | A validation error: a stable code, a JSON Pointer, the component it is inside                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | No hash for an invalid report ([0007](../decisions/0007-a-report-definition-is-its-own-versioned-document.md))                                                                                                                         |
| Editing core     | A command's `Refusal`, with a stable code                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | The session as it was, its listeners unnotified ([0008](../decisions/0008-edits-are-commands-and-a-refused-edit-changes-nothing.md))                                                                                                   |
| Diagnostics      | An error or a warning on a valid report, at the component and the column it is about, and the language it is about where it is one of a translation's                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | An error is what the runtime would refuse, one that names a language a render in that language alone; a warning renders as written ([0009](../decisions/0009-an-expression-is-checked-and-bound-member-by-member.md), 0063)            |
| Runtime          | Every reason, each with the stage that found it, a stable code and a JSON Pointer                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | No document ([0010](../decisions/0010-the-runtime-resolves-a-report-into-a-renderer-neutral-document.md))                                                                                                                              |
| Renderer         | A `RenderRefusal`: `too-many-pages`, `content-too-large`, `invalid-asset`, `cancelled` or `unsupported`, naming the block, table or asset                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | No PDF ([0011](../decisions/0011-report-render-pdf-draws-the-document-and-refuses-what-it-cannot.md))                                                                                                                                  |
| Word writer      | The same `RenderRefusal`, the runtime's, as `unsupported`, `content-too-large` or `invalid-asset`: what no engine prints by the code and the subject the renderer refuses it by, what belongs to the PDF by a sentence that says to print the report as one, each naming the block, table, asset or part of the document; a QR code or an EPC QR code by the very refusal the renderer throws, since both ask the runtime's one rule ([0074](../decisions/0074-a-qr-code-and-an-epc-qr-code-are-written-into-a-word-file-and-what-refuses-a-code-stands-below-both-engines.md)); and a chart by the renderer's code and the chart's id for what no engine prints of its block, never for what the renderer refuses of ECharts' layout, which Word lays out itself ([0076](../decisions/0076-a-chart-is-written-into-a-word-file-as-words-own-chart-from-the-runtimes-block-and-no-workbook.md)); and a QR-bill by the very refusal the renderer throws for what the runtime's one rule refuses of a bill, by the renderer's sentence for information taller than its section, and by sentences of its own for a character with no width and a line wider than its place ([0075](../decisions/0075-a-qr-bills-slip-is-written-into-a-word-file-on-a-page-of-its-own-and-every-line-of-it-is-shown-to-fit.md)) | No file, decided before a byte is written ([0068](../decisions/0068-a-report-is-written-as-a-word-file-by-a-writer-of-its-own-and-what-belongs-to-its-pdf-is-refused.md))                                                              |
| Provider         | Every reason, each with a JSON Pointer                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | No data ([0016](../decisions/0016-the-data-provider-reads-formancy-data-0-1-0-best-effort.md))                                                                                                                                         |
| Form bridge      | Every reason, each with a stable code and a JSON Pointer into what was handed over or into the report, a field the version cannot fill naming the field and the version's hash                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | No data ([0042](../decisions/0042-a-report-reads-a-formancy-forms-submissions-against-the-exact-version-that-collected-them-as-the-host-hands-them-over.md))                                                                           |
| Report generator | Every reason, each with a stable code and a JSON Pointer into the form or the options: what the format or the page cannot hold, or a label no font draws, by its place, never cut to fit                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | No report, and no notes ([0045](../decisions/0045-a-report-generated-from-a-formancy-form-is-a-deterministic-first-draft-and-what-it-left-out-is-listed.md))                                                                           |
| Form review      | Every reason, a stable code and a JSON Pointer, a version the report names missing by its hash; and a resolution the session refuses -- stale, leaving a report the validator refuses, or a step of a batch that throws on what the steps before it left -- refused whole as any edit is                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | No review; the report as it was, its listeners unnotified ([0048](../decisions/0048-a-form-version-that-removes-moves-or-retypes-a-field-a-report-reads-blocks-that-reports-submissions-of-it-until-reviewed-anything-else-prints.md)) |

**Fail closed** is upstream's rule, and every reader here inherits it
([formancy.ai 0022](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0022-fail-open-fail-closed.md)).
A version, a component kind or a property a release does not know is refused
whole, never skipped: the field ignored could be the one that hides a row or
changes a total ([0004](../decisions/0004-three-version-lines-each-refused-when-unknown.md)).
So 0.1.0 refuses a report with a QR code, a payment part, an EPC QR code,
an e-invoice or an SVG asset, though each is an addition to the same draft
version
([0020](../decisions/0020-a-qr-code-is-drawn-from-its-own-matrix-and-refused-where-it-may-not-scan.md),
[0022](../decisions/0022-a-report-carries-one-swiss-qr-bill-at-the-foot-of-its-last-page.md),
[0025](../decisions/0025-a-report-prints-an-epc-qr-code-held-to-the-epc-rules-beside-the-qr-bill.md),
[0027](../decisions/0027-a-report-carries-one-en-16931-invoice-written-from-the-values-its-page-prints.md),
[0030](../decisions/0030-an-image-asset-may-be-an-svg-of-drawing-elements-alone-cleaned-once-and-refused-at-print-in-any-other-form.md)),
and 0.2.0 one with a chart
([0052](../decisions/0052-a-report-draws-a-bar-line-or-pie-chart-of-its-detail-rows-each-series-a-total-of-one-field-per-category.md))
or with a second table, a table's condition or a table's own total, the
one as `second-detail-table`, which now refuses a second table only in
an e-invoice, and the others as `unknown-property` and `not-one-of`
([0062](../decisions/0062-a-report-holds-several-tables-over-its-detail-rows-each-printing-and-totalling-the-rows-its-condition-selects.md)),
or with translations (0063), or with a run set below or above the line,
rather than print that run on the line
([0061](../decisions/0061-a-paragraphs-run-may-be-set-below-or-above-the-line-in-any-character-its-face-draws-and-prints-only-beside-a-run-on-the-line.md)).
A property that means nothing where it is written is refused there too,
rather than accepted and ignored: a run's baseline in what a code encodes
or in a table's cell is `misplaced-baseline`, and on a page counter
`unknown-property` (0061).
An SVG construct the cleaner's tables do not name is refused, named, never
dropped: a construct nobody decided about is one a browser may draw and
the converter not (0030).
And the renderer refuses an e-invoice whose file it does not know, whole,
rather than embed it as something else or draw it as a plain PDF without
the XML that, in Germany, is the invoice (0027), and what any PDF/A
cannot hold, a Factur-X's PDF/A-3b or the PDF/A-2b a host asks for -- a
CMYK JPEG, an SVG past its integers or its nesting, a title its XMP
cannot write -- rather than draw a PDF that says it is a PDF/A and is not
one
([0031](../decisions/0031-an-e-invoice-is-drawn-as-a-pdf-a-3b-that-embeds-its-xml.md),
0030 for the SVG's bound,
[0057](../decisions/0057-a-report-that-is-no-e-invoice-is-drawn-as-a-pdf-a-2b-where-the-host-asks-for-one.md));
an XRechnung's plain PDF it draws only as its copy, labelled so (0038),
and refuses it, a Factur-X and a labelled preview as a PDF/A-2b, which
none of them may be.

**A stage that does not handle something yet refuses it.** A chart arrives
a stage at a time, and each stage merges on its own. The format holds a
chart where it is written to what a reader could use -- a category of
text, a date or a number with a label for its rows without one, series
that total numbers or count rows, a pie the shares of one sum or count --
and refuses the rest as `invalid-chart`, or by the code every component's
fields are refused by; the editing core names what it reads, so a removed
field takes its series. The runtime resolves one (0055), and the renderer
draws one (0058); the builders' palettes offered one only once the
builders edited every property a chart has, one field each, every edit
report-core's `updateComponent` of one property, which the validator
holds whole ([0093](../decisions/0093-a-person-adds-a-chart-in-either-builder-and-edits-every-property-it-has-one-field-each-its-series-and-its-colours-lists.md)).
What only the data can say is left to the stages that resolve and draw a
chart, to be refused there, never cut to fit: the runtime refuses more
categories than `MAX_CHART_CATEGORIES` and a pie of more slices than its
palette has colours, before anything is totalled; the renderer refuses,
as `content-too-large`, a chart whose words would meet, leave its box or
stand in its plot, whose category labels do not fit across their slots,
whose bars would be narrower than `MIN_BAR_WIDTH` or whose pie narrower
than `MIN_PIE_DIAMETER`, and a render whose
charts together weigh more than `MAX_CHART_DRAWING`, and never cuts,
hides or turns a word to make it fit [0058](../decisions/0058-the-renderer-lays-a-chart-out-with-apache-echarts-and-prints-its-marks-and-its-words-where-echarts-placed-them.md).

**A code is read from a closed list.** An e-invoice's units, countries, VAT
prefixes and schemes are lists someone chose (`UNIT_CODES`,
`COUNTRY_CODES`, `VAT_PREFIXES`, `SCHEME_IDS`), narrower than CEN's and held
to CEN's by the e-invoice gate. A code outside them is refused, though CEN
might take it, because a check of the code's shape would pass `UK` or
`Stk`, which every validator refuses, and only after the render was called
final (0027). An electronic address's scheme is one of `ADDRESS_SCHEMES`,
five codes of the CEF's list, held to BR-CL-25's list and FeRD's the same
way
([0037](../decisions/0037-an-e-invoice-may-name-electronic-addresses-the-sellers-contact-and-its-business-process-none-needed-for-german-b2b.md)).

**A shape another validator warns of is its own expression.** Where
report-spec holds a text to a shape a validator only warns of -- a
contact's telephone number and email address, XRechnung's BR-DE-27 and
BR-DE-28 -- the shape is the validator's expression as its schematron
writes it, read as XPath reads it, and the e-invoice gate holds the string,
the test that reads it and the rule's context to that schematron on every
run; a shape of its own would refuse or take what the validator does
otherwise, and nobody would see the two part. Where the expression run as
written would take time that grows with the square of a text's length, as
BR-DE-27's does, report-spec runs what it asks, a count of digits, and a
test holds the two equal on every short text. That the validator takes
the file was not judged until a file was one it reads in that scenario
(0037); the XRechnung sample is, and KoSIT's XRechnung scenario takes it,
the rules an XRechnung needs, and those report-spec holds by the format,
held the same way, each to its rule's context and test ([0038](../decisions/0038-a-reports-e-invoice-may-be-an-xrechnung-3-0-whose-xml-a-host-takes-and-whose-pdf-is-its-labelled-copy.md)).

**A message never quotes a value.** A refusal names the field, the rule and
the place, never the text that broke it: the data and the bill are the
customer's ([0009](../decisions/0009-an-expression-is-checked-and-bound-member-by-member.md),
[0022](../decisions/0022-a-report-carries-one-swiss-qr-bill-at-the-foot-of-its-last-page.md)).
An EPC QR code holds a name, an account and a reference, so its rules say a
length and a character's position, never a character; `invalid-epc-qr-code`
names the code, the field and the rule, from the validator and the runtime
alike; and the renderer names the code by its id, never its payload (0025).
A plain QR code that opens as a payment's payload is refused by its tag
alone: `payment-in-qr-code` and `qrSymbol`'s `unsupported` quote nothing
after `BCD` or `SPC`
([0099](../decisions/0099-a-plain-qr-code-refuses-content-that-opens-as-a-payment-codes-payload-as-the-standards-write-it-and-common-line-readers-take-it.md)).
A string written where a payment code expects runs is refused unquoted,
where the shared readers quote what they find (`validate-payment-text.ts`).
An e-invoice holds names, addresses, accounts and VAT identifiers, so
`invalid-e-invoice` names the business term and the rule, never the value,
and the renderer's refusals of an e-invoice never quote its XML (0027).
The validator's refusals of a chart are located by their path, and say
"this chart" where they name it at all; the core's diagnostics and the
runtime's refusals name the chart, and a series, by id. Each says what is
wrong by a count, a size, a type, a function or a colour, never quoting a
label, a title or the empty text, which may be a customer's words (0052).
The renderer's refusals of a chart name it, and its box where it does not
fit, and say the sizes that do not hold, a slot's width or a bar's, never
a word of it (0058).
A paragraph refused for a run set below or above the line that could
stand alone on a line is named by its block, and the refusal says what to
write -- the run against its word, or a no-break space -- never quoting
the paragraph's text (0061).
An SVG's refusal names the element path and the construct, and what
cleaning removed a kind, a name and a count: a link's address, a script's
text and a style's content are never repeated, and a name is repeated
only when it is short ASCII, so neither grows with what a file holds
(0030).

## 8.3 Final and preview

A **final** render is the report: it refuses what the data lacks, data the
provider calls incomplete, and a captured count that differs from the rows
given. A **preview** runs on what it has: it prints nothing for a missing
value and warns once per field, and when it lacks anything it labels every
page as a preview of incomplete data and says so in its manifest, so it
cannot pass for the report
([0010](../decisions/0010-the-runtime-resolves-a-report-into-a-renderer-neutral-document.md)).
The label is English, whatever the report's locale.

A code does not carry the page's label. A QR code in a preview encodes what
its content resolved to, and can scan to a shorter reference than the final
one ([0020](../decisions/0020-a-qr-code-is-drawn-from-its-own-matrix-and-refused-where-it-may-not-scan.md));
a QR-bill that breaks SIX's rules is refused even in a preview, because it
would scan as a bill no bank pays
([0022](../decisions/0022-a-report-carries-one-swiss-qr-bill-at-the-foot-of-its-last-page.md)).
So is an EPC QR code that breaks the EPC's rules. A preview that lacks the
values of a text the EPC requires prints that text as nothing, so its code
is refused, saying the preview had no value for it. An optional text of that code which the
data gives empty, blank or null is not missing: its element is left unused,
in a final render as in a preview, because a nullable field's null is how
data says "none"
([0025](../decisions/0025-a-report-prints-an-epc-qr-code-held-to-the-epc-rules-beside-the-qr-bill.md)).

An e-invoice is not written by a preview. Its XML is the invoice, so a
preview writes none, warns `e-invoice-preview`, and labels every page,
complete data or not: "Preview: not an e-invoice, and not a final report",
or a preview of incomplete data's label where it lacks something. A final
render writes the XML or refuses
([0027](../decisions/0027-a-report-carries-one-en-16931-invoice-written-from-the-values-its-page-prints.md)),
and the renderer draws a final render as the PDF/A-3b that embeds it, and
a preview as a plain PDF that embeds nothing
([0031](../decisions/0031-an-e-invoice-is-drawn-as-a-pdf-a-3b-that-embeds-its-xml.md)).

A preview is never an archive. The renderer has no mode, so it reads the
runtime's label: a document whose page header opens with a preview's
label is refused as a PDF/A-2b, since it would be kept as the report. A
preview that lacks nothing and is of no e-invoice carries no label, is
the same document as its final render, as the tests show for the
quotation, and is drawn as a PDF/A-2b as that is (0057) -- but for a
report with a signing place: there the preview's place names no signer
and the final render's does, so the two documents differ, though the
renderer draws each as the same bytes, a signer being no word the page
prints (`report-render-pdf/src/signing-places.test.ts`).

A preview is never signed. Its signing places draw their rule and their
caption and name no signer, so `renderPdfWithPlaces` reports none of them,
and a host has nothing to send for signing but a final render's
([0071](../decisions/0071-a-report-marks-where-each-signer-signs-and-dates-and-the-renderer-says-where-each-place-landed-on-the-pdf-it-drew.md)).

## 8.4 Untrusted input

Templates, expressions, datasets, fonts, images and PDFs are untrusted even
when an administrator wrote them ([`SECURITY.md`](../../SECURITY.md)).

| Input                               | How it is read                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A report                            | Read once, through property descriptors, so a getter never runs and a proxy that throws is refused; every array, string and number bounded by a constant with its reason in `limits.ts` ([0007](../decisions/0007-a-report-definition-is-its-own-versioned-document.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| An expression                       | CEL, typed member by member, within a step budget each and a step budget a render; no clock, no randomness, no `matches()`, whose time no budget bounds ([0009](../decisions/0009-an-expression-is-checked-and-bound-member-by-member.md), [0010](../decisions/0010-the-runtime-resolves-a-report-into-a-renderer-neutral-document.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Data                                | Read once without running anything, held to the declared types, a field the report does not declare refused, so nothing it was not written to read rides into a render, a cache or a log ([0010](../decisions/0010-the-runtime-resolves-a-report-into-a-renderer-neutral-document.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Where the data came from            | Read as the data is, and held to the syntax of identifiers, since the manifest that carries it is kept beside the PDF longer than any log: a form's id and a version's hash by report-spec's provenance rules, a submission's id by one that refuses a space, an `@`, a `/`, a `:`, a letter beyond ASCII and a 129th character, nothing a provider's source does not name, no more submissions than the detail rows given, a provider the runtime does not know refused; never a Data record's token, which spells its key. Its syntax is checked, not its meaning or its truth: a single word, a personal number or a digest of an answer passes ([0041](../decisions/0041-a-renders-manifest-names-where-its-data-came-from-by-identifiers-alone.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| A formancy form and its submission  | Read once through their descriptors, own members only, a getter never run, an own `__proto__` refused in a form and unknown in a submission; the form validated by the pinned `@formancy/spec` and named by the hash computed of it, never one handed over; the submission walked by the version's model, an answer under no data path of it refused, a matrix's answer held whole to the version, and only the answers the report reads inspected; lists bounded by `MAX_DETAIL_ROWS` before an item is read, a string answer by `MAX_STRING_LENGTH` before it is read and a rich text before formancy's parser reads it, nothing nested past `MAX_DOCUMENT_DEPTH`; a host's `labels` that throws refused, its exception kept from the read; each version's scopes and options indexed once, so a read is linear in what it is handed; no answer in a message or a path, a refusal of what an answer holds at the field's own path ([0042](../decisions/0042-a-report-reads-a-formancy-forms-submissions-against-the-exact-version-that-collected-them-as-the-host-hands-them-over.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| An image                            | An approved asset's id and digest, resolved by the host, never an address; its bytes checked as the PNG or JPEG they say they are, a JPEG's frame header read where PDFKit reads it, or, for an SVG, as exactly the drawing report-spec's `cleanSvg` writes, before pdfmake sees them, and bounded per asset and per render ([0010](../decisions/0010-the-runtime-resolves-a-report-into-a-renderer-neutral-document.md), [0011](../decisions/0011-report-render-pdf-draws-the-document-and-refuses-what-it-cannot.md), [0030](../decisions/0030-an-image-asset-may-be-an-svg-of-drawing-elements-alone-cleaned-once-and-refused-at-print-in-any-other-form.md), [0031](../decisions/0031-an-e-invoice-is-drawn-as-a-pdf-a-3b-that-embeds-its-xml.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| An SVG                              | Read once, where it is approved, by report-spec's own tokenizer on bytes, which is iterative, so that no nesting reaches the stack before the depth bound is checked; the passes after it recurse, to `MAX_SVG_DEPTH` levels at most. What never draws is removed and listed, text, embedded pictures, `use`, references out of the file and entities beyond XML's own refused, the rest written in one canonical form that every reader between it and the page reads alike; bounded in bytes, depth, elements, stops, dashes, rules, the cascade's work, what it costs to paint and the page-sized groups it makes, and read in time linear in its bytes. Every refusal says what was found and what to do. The renderer draws that form alone, behind its own list of elements and the converter's callbacks; in an e-invoice it also refuses one whose numbers, at the image's box, could pass the integers a PDF/A-3 holds, or whose nesting its graphics state, by a bound from the extent the cleaner measured ([0030](../decisions/0030-an-image-asset-may-be-an-svg-of-drawing-elements-alone-cleaned-once-and-refused-at-print-in-any-other-form.md), [0031](../decisions/0031-an-e-invoice-is-drawn-as-a-pdf-a-3b-that-embeds-its-xml.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| A chart's drawing                   | ECharts' SVG, made of the data's words, read as untrusted: held whole to what ECharts 6.1.0 was seen to write before anything of it is used -- its elements, attributes and values, zrender's five entities, every number within its box's reach, its nesting to PDF/A's, every colour one the option named -- and refused, quoting nothing of it, otherwise; each `<text>` taken out and its one style sheet of `:hover` rules removed, so the converter is handed marks alone, under callbacks that refuse rather than open an image or draw past a warning [0058](../decisions/0058-the-renderer-lays-a-chart-out-with-apache-echarts-and-prints-its-marks-and-its-words-where-echarts-placed-them.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| A file a person adds                | Its size held to `MAX_ASSET_BYTES` before it is read; recognised from its bytes by report-spec's `sniffImage`, never by its name or a type a browser guessed; a PNG's or a JPEG's structure, every chunk's CRC and its sides read by `imageHeader`, the renderer's own reader, a PNG's image data held in one array however many chunks it holds, a CMYK JPEG refused in a Factur-X invoice, and an SVG cleaned whole by `cleanSvg`; kept by the host before the report declares it, the store keyed by digest since the id it is handed is the one the add means, and its id, folded from its name, the one thing of the name the report holds. A PNG's image data and a JPEG's scan are first read when it prints ([0033](../decisions/0033-a-person-adds-an-image-in-either-builder-and-the-host-keeps-its-bytes.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| A model's answer                    | Text a host's model wrote, read as any untrusted input: one JSON object found in it by the turn's reader, then each member read by its own key against the request, never a source the model echoed; every entry it writes held, before a person sees it, to report-spec's `refusedCharacter`, an expression's escapes as CEL decodes them, a word's spaces at either end, the validator and report-core's diagnostics, each refused at its own entry, and applied only as report-core's commands against the report's hash. What report-ai sends a model for a translation is the words a language lacks and nothing else of the report: no data, no parameter's value, no payment part, no e-invoice ([0085](../decisions/0085-a-model-is-asked-only-for-the-words-a-language-lacks-and-its-answer-is-one-batch-held-to-the-format-and-the-compiler-before-a-person-sees-it.md)). For a change a person describes, the report's layout, every string that holds an account withheld whole, and none of its data, defaults, translations, payment part, e-invoice terms or codes' content; each step the model answers held in order to the registry, the validator, `reachChanges`, the characters a report prints and report-core's diagnoses, and refused alone ([0095](../decisions/0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md)). A coding agent's answer to report-mcp's `propose_translation` is a model's answer too, read by the same reader, a text or a JSON value written out as one, and only against the request made of the report whose hash `missing_words` answered ([0088](../decisions/0088-an-agent-gets-reports-checks-over-the-model-context-protocol-from-a-server-of-reports-own.md), 2026-11-29). An answer a person pasted into a relay is read the same way, the relay's pre-check the run's own reader, and is bound to no request: the review and the request's keys stand against one written for another ([0087](../decisions/0087-in-the-studio-a-person-carries-the-models-turn-and-the-same-reader-reads-the-pasted-answer.md)) |
| A host's token                      | Verified offline by Formancy Data's verifier, in its compact form alone, under the algorithm the key's kind pins, `iss`, `aud`, `exp` and `sub` required, its tenant claim required; nothing else a request carries -- a body, a query, another header -- contributes to who is asking. Every bad token is the one 401, its reason in the log naming a check or a claim and never the token or a claim's value; no audit event holds either, who asked named by keyed hash ([0046](../decisions/0046-report-has-a-server-of-its-own-over-the-hosts-verified-identity.md), [0047](../decisions/0047-report-server-verifies-the-hosts-token-with-formancy-datas-data-identity-0-3-0.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| A request to the server             | A path that is not plain -- an escape, one that does not decode, a dot or empty segment -- refused before any route, by formancy.ai-data 0037's rule; a method or a path the API does not hold answered before its body is read, counted, its connection closed; a preflight with a body refused unread; what Node's parser cannot read, and an error of the server's own, each answered with a fixed refusal that quotes nothing of the request; a request that takes over 300 s to arrive cut; the log names a request by its method and route, never the path, the query or the Host header it was sent with ([0046](../decisions/0046-report-has-a-server-of-its-own-over-the-hosts-verified-identity.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| A server setting                    | Read once, by `main.ts`, from the environment it was started with; every sentence about one names the setting and never repeats its value, since the commonest mistake is a secret pasted where its reference goes; a `FORMANCY_REPORT_` variable the server does not read stops it, and so does a secret reference to one of its own variables, an audit key under 32 bytes or one that is the identity key, and trusted proxies that together trust a whole family (0046)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| A draft a host saves to the server  | Its body no byte past report-spec's `MAX_REPORT_BYTES`, refused by the length it declares before it is read, and none before the token is verified; JSON alone, parsed by Fastify's own parser; then, after `can`, held to report-spec's identifier for the template's id, to a precondition naming a revision by `isRevision`, to `validateReport`, to the report's own `id`, and to every image it declares kept for the tenant as the kind it declares, and no font; stored as the report the validator returned, and `savedBy` the verified token's subject, never anything the body says of who wrote it. A refusal's errors, the revision that stands and the assets not kept go to the requester alone, never to a log or the trail ([0049](../decisions/0049-a-templates-draft-is-kept-by-the-report-server-one-per-tenant-saved-by-compare-and-swap.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| An image a host keeps on the server | Its bytes no more than `MAX_ASSET_BYTES`, refused by the length declared before they are read; recognised by `sniffImage`, the media type claimed held to what the bytes are, a PNG's or a JPEG's header read by `imageHeader`, an SVG held to `MAX_SVG_BYTES` and to the form `cleanSvg` writes by `checkSvg`, and the bytes' SHA-256 held to the digest in the path, all before the store sees them; read back checked against that digest (0049)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| A file in the server's store        | Read only under the names the store writes; a draft's record held to its `format`, to JSON and to the SHA-256 of its report's text, and never validated again, so a later report-spec meets it where it is opened; a template id, a digest and a tenant claim checked again before any file operation, a tenant named by the SHA-256 of its claim; a record that fails a check never served, and logged by its path inside the tenant's directory and the tenant's keyed reference, never its absolute path, whose tenant directory is the claim's unkeyed hash (0049)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| A PDF                               | Read by one reader, report-documents' `readDocument`, and by no other code, though nothing calls it yet: a Uint8Array of the host's own realm, anything else refused before a property of it is read, and copied before a byte is; then held to its byte bound, its header, its end and its last trailer's `/Encrypt` before a byte is parsed; every object, table and stream read in order by a strict loop of the reader's own, nothing between them skipped and no `endstream` searched for, every token measured before it is copied and every cross-reference claim before a row is read, nesting held to its bound and the page tree and the objects the pages draw with walked without recursion; one count of values a document, a decoder counted as it is built, every stage of every stream decoded from one budget, chunk by chunk, an image never decoded and held to its pixels instead; what prints held to what a viewer shows -- a shadowed revision, optional content, XFA, NeedAppearances, an annotation that would print otherwise and an inline image PDF.js would end elsewhere refused; a stream in another file refused unread; and a refusal in the reader's own words, naming a page and an annotation by its own count, never a byte the file wrote. What does not survive printing is counted and never named. Each bound was measured at it and one past it, within a second and 256 MiB of heap on one machine, which nothing gates ([0054](../decisions/0054-a-pdf-is-read-by-one-reader-of-its-own-which-refuses-what-it-cannot-bound.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| A string a Word file holds          | Every string a document carries -- a title, a run, a cell, a font's family -- becomes XML in one module of the writer, `xml.ts`, whose markup is a type only it makes, so that a string from a document does not compile where markup stands; each is escaped whole, as an element's text or an attribute's value, and held, before anything is written, to the characters a report prints and an XML document holds: a control character but a line's end, U+2028, U+2029 and half a surrogate pair refused, naming the block and the code point. Nothing a document carries is a part's name, a relationship's target or a field's instruction, and the file holds no relationship to an address, which the corpus's reader refuses one for. An SVG's bytes, the one place bytes from outside enter the file as XML Word parses, are embedded only in the form `checkSvg` accepts, and a PNG's or a JPEG's once they are read as the picture they are declared as ([0068](../decisions/0068-a-report-is-written-as-a-word-file-by-a-writer-of-its-own-and-what-belongs-to-its-pdf-is-refused.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| A font file                         | Read from its own name table by the licence guard, and refused when it cannot be read; a font inside a script the guard does not see ([§8.7](#87-licences), [0006](../decisions/0006-dependencies-and-fonts-allow-public-source-and-licensed-production.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| A font's bytes                      | Read once, by report-spec's reader, which the renderer reads its own faces' character maps through today, and a builder and a host's approval will read a host's font through (`readFont`): every table's offset and length held to the bytes, its recorded length read as fontkit reads it, every read checked against them, every count against the bytes it counts before anything is read by it, every loop bounded by them and nothing recursing; the character map read as fontkit, which PDFKit prints with, reads it, its segments sorted and apart; the PostScript name, which PDFKit writes into the PDF unescaped, held to characters that write no PDF syntax and to encodings fontkit decodes alike; the name strings fontkit decodes, a glyph's points times its contours and the characters mapped bounded; the line the horizontal header makes, by which pdfmake lays every line out and the renderer counts the page limit, held above nothing and within a measured range; and an fsType that forbids embedding a subset of the outlines refused, with no override. The licence the font states is handed back for a person to read and judged by nothing. The layout tables fontkit runs at print, GSUB, GPOS, kern and morx, are not read, and a crafted one can make a render throw or never end ([0040](../decisions/0040-a-font-is-read-by-report-specs-own-reader-which-says-what-it-may-be-embedded-as-and-which-characters-it-draws.md)); the renderer strips those records from a host face before it embeds it, so fontkit builds no engine to run them, and prints Latin, Greek and Cyrillic alone, refusing every other script, which would need them; it refuses a host face PDFKit would draw as another, of another face's PostScript name with other bytes or of a name PDFKit's font table holds already, by every name the reader hands back; and the reader bounds a font's outlines together, since a subset holds every glyph a printed character reaches ([0043](../decisions/0043-a-report-maps-its-font-tokens-to-fonts-the-host-approved-pinned-by-digest-and-the-renderer-embeds-them.md))                                          |
| An ICC profile                      | PDFKit's own file, which an e-invoice's render reads and embeds as its output intent: admitted by the licence guard by the SHA-256 of its bytes, which a review read, and refused under any other; a profile inside a script the guard does not see, and the renderer's browser test holds pdfmake's copy to the reviewed digest ([§8.7](#87-licences), [0031](../decisions/0031-an-e-invoice-is-drawn-as-a-pdf-a-3b-that-embeds-its-xml.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

**Nothing in a package reaches the network but the provider and the
client.** The provider only through the Data client the host made, to the
server and with the token the host chose
([0016](../decisions/0016-the-data-provider-reads-formancy-data-0-1-0-best-effort.md));
report-client only through the `fetch` the host gives it, to the report
server at the base URL the host names, with the token the host answers,
following no redirect (0049).
The report server answers requests and sends none: its verifier fetches no
key set and no key a token names ([0047](../decisions/0047-report-server-verifies-the-hosts-token-with-formancy-datas-data-identity-0-3-0.md)).
The form bridge fetches nothing: the host hands each form version and
submission over ([0042](../decisions/0042-a-report-reads-a-formancy-forms-submissions-against-the-exact-version-that-collected-them-as-the-host-hands-them-over.md)),
and each version a report is generated from, which it reads the same way
and walks by its model, its notes and its refusals quoting none of the form's words -- no title, label, option, value or locale -- and a pointer formancy's validator writes cut before a catalogue's locale or a message's id ([0045](../decisions/0045-a-report-generated-from-a-formancy-form-is-a-deterministic-first-draft-and-what-it-left-out-is-listed.md)), and each version a review compares a new one with, read the same way, an item naming the report's field by its id and what the version did by the diff's kind, never the diff's own words, which quote labels and values ([0048](../decisions/0048-a-form-version-that-removes-moves-or-retypes-a-field-a-report-reads-blocks-that-reports-submissions-of-it-until-reviewed-anything-else-prints.md)), and each photo a submission stored, whose bytes the host fetches by the list `filesToRead` gives and hands over through a lookup, the bridge never fetching one by its storage key, its refusals naming no file's name, storage key or content type and no point of a mark, and a photo written again without its metadata, a JPEG's Exif, XMP, IPTC and MPF blocks, its ICC profile and its comments and a PNG's `eXIf`, text and `tIME`, so that where and when it was taken reaches neither the PDF nor the Word file ([0070](../decisions/0070-a-formancy-forms-signature-and-photos-print-as-image-fields-a-drawn-mark-as-the-drawing-of-its-strokes-and-each-photo-from-the-bytes-the-host-hands-over.md)).
pdfmake reads no file but the fonts it is given and, for an e-invoice,
the ICC profile PDFKit reads from its own package, and no address at all,
which the renderer's tests pin through `fs.readFileSync`
([0005](../decisions/0005-pdfmake-renders-reports-behind-one-adapter.md),
[0031](../decisions/0031-an-e-invoice-is-drawn-as-a-pdf-a-3b-that-embeds-its-xml.md)).
That is pdfmake's own reading: the SVG converter it vendors would open an
`<image>`'s file past pdfmake's access policy, or a virtual file in a
browser, which `pdfmake.test.ts` pins; an SVG's `<image>` is refused by the
cleaner, by the renderer's list of elements and by the converter's image
callback, each on its own
([0030](../decisions/0030-an-image-asset-may-be-an-svg-of-drawing-elements-alone-cleaned-once-and-refused-at-print-in-any-other-form.md)).
The corpus hands ZXing its WebAssembly from the package's own file, where
the library would fetch it from a CDN
([0020](../decisions/0020-a-qr-code-is-drawn-from-its-own-matrix-and-refused-where-it-may-not-scan.md));
the Studio and the pages ask no other site for anything, which the
Studio's browser gate, the pages' own and the pages' checks fail on
([0023](../decisions/0023-the-studio-and-the-pages-serve-their-own-faces-and-ask-no-other-site-for-anything.md),
[0053](../decisions/0053-the-product-pages-are-measured-in-chromium-by-a-browser-gate-of-their-own.md)).

**Digests are trusted.** The runtime does not check an image's bytes
against the digest that names them, and trusts the host's lookup to return
what the digest pins
([0010](../decisions/0010-the-runtime-resolves-a-report-into-a-renderer-neutral-document.md)).
0010 gave as its reason that the runtime has no hash function without Node
or the DOM. A pure SHA-256 has been in its dependency closure since 0.1.0:
`@noble/hashes`', which `@formancy/spec`'s `schemaHash` uses and
report-spec's `reportHash` calls, and report-spec's `assetDigest` takes an
added image's digest with it ([0033](../decisions/0033-a-person-adds-an-image-in-either-builder-and-the-host-keeps-its-bytes.md)). Checking digests changes what every host's resolver must satisfy,
and is a decision of its own, still not taken. The report server keeps an
image only under the SHA-256 of its bytes and checks it again as it reads
one (0049); the runtime checks nothing of what a host's lookup returns,
and the getting-started guide's cache takes the server's answer as it
comes. Until then, what prints of an SVG is in the
approved form, and that it is the approved drawing is the host's
([0030](../decisions/0030-an-image-asset-may-be-an-svg-of-drawing-elements-alone-cleaned-once-and-refused-at-print-in-any-other-form.md)).

## 8.5 Determinism

A report rendered twice from the same data and parameters prints the same
thing. An expression may not call `now()`, `today()` or `random()`, and the
runtime evaluates with fixed capabilities besides
([0009](../decisions/0009-an-expression-is-checked-and-bound-member-by-member.md)).
The PDF's creation date is the host's, passed in, so one document renders to
the same bytes ([0005](../decisions/0005-pdfmake-renders-reports-behind-one-adapter.md)).
That holds of its images too only because the renderer orders them. PDFKit
numbers the soft mask of a PNG with an alpha channel or a palette's
transparency, and writes such an image and an interlaced one, when its
decode calls back, in whatever order the decodes finish, and two renders
of one document differed so; the renderer has those images written in the
order pdfmake opened them, which `report-render-pdf/src/image-order.test.ts`
holds in both entries on the PDF it produced, and the install gate on the
PDFKit a clean install resolves
([0035](../decisions/0035-the-renderer-writes-the-images-pdfkit-decodes-in-the-order-pdfmake-opened-them.md)).
Rows with equal keys keep the provider's order
([0007](../decisions/0007-a-report-definition-is-its-own-versioned-document.md)).
The hash is taken over a canonical form, so key order never changes it
([0007](../decisions/0007-a-report-definition-is-its-own-versioned-document.md)).
An SVG asset's bytes are a function of the file alone, written from
`cleanSvg`'s own tree, and cleaning them again gives them back, which
report-spec's `svg.test.ts` holds over every sample and a thousand
mutations
([0030](../decisions/0030-an-image-asset-may-be-an-svg-of-drawing-elements-alone-cleaned-once-and-refused-at-print-in-any-other-form.md)).
An e-invoice's XML is written one way and reads no clock, so the same
report and data are the same bytes, which
`report-runtime/src/lower-e-invoice.test.ts` holds, and
`report-runtime/src/cii.test.ts` pins those bytes
([0027](../decisions/0027-a-report-carries-one-en-16931-invoice-written-from-the-values-its-page-prints.md)).
Its PDF/A-3b dates the embedded file with the document's creation date, so
one e-invoice draws to the same bytes each time within an entry, which
`report-render-pdf/src/corpus.test.ts` and `browser.test.ts` hold. The two
entries do not draw the same bytes: pdfmake's browser build deflates with
a zlib of its own, and its PDF of the first sample was 37,307 bytes where
Node's was 37,578 on 18 October 2026. They draw the same objects, every
stream inflated, which `browser.test.ts` holds with report-corpus's
`inflatedDigest`; and the e-invoice gate records each PDF by that digest,
so that another zlib, which may deflate them otherwise, does not fail it
([0031](../decisions/0031-an-e-invoice-is-drawn-as-a-pdf-a-3b-that-embeds-its-xml.md)).
A document of charts renders to the same bytes twice in a process and
once more in another, though zrender numbers the ids and classes of its
SVG by counters that run on through the process, which the PDF does not
carry; `report-render-pdf/src/chart-content.test.ts` holds it, and
`browser.test.ts` holds the browser entry's charts to the Node entry's
objects, every stream inflated. ECharts lays a chart out by the widths it
is answered, which are the faces' own, and by those zrender kept from an
earlier render, keyed by the digest of the face they were measured in, so
a width it kept is that face's [0058](../decisions/0058-the-renderer-lays-a-chart-out-with-apache-echarts-and-prints-its-marks-and-its-words-where-echarts-placed-them.md).
A Word file is the same bytes for the same document. A zip writer stamps
each entry with the clock unless it is told otherwise, so the writer
dates every entry 1 January 1980 by the local fields of a date it makes
as it writes each file, where neither the clock nor a machine's time
zone reaches, whenever the process set it; the creation date in the core
properties is the document's, which must state an instant -- a date and
time without a zone is read in the machine's own, and the one document
was three files in three time zones, so it is refused; and fflate
deflates with its own code wherever it runs. `report-render-docx/src/stable.test.ts` holds one
document to the same bytes twice in a process and to the same digest in
four more, one fourteen hours ahead of UTC, one eight behind, and two
that set their zone once they have loaded the writer, and the
Studio's browser gate holds the file Chromium downloads to the bytes the
writer gives under Node. The bytes are a release's: a later one may
write the file otherwise
([0068](../decisions/0068-a-report-is-written-as-a-word-file-by-a-writer-of-its-own-and-what-belongs-to-its-pdf-is-refused.md)).
A code's picture is the one part the writer makes itself, and it is the
same bytes for the same symbol at the same size: a PNG of the header,
the image data and the end alone, deflated by fflate at a stated level
([0074](../decisions/0074-a-qr-code-and-an-epc-qr-code-are-written-into-a-word-file-and-what-refuses-a-code-stands-below-both-engines.md)).
A slip's Swiss QR Code is such a picture too, with the Swiss cross in
its pixels, and the same bytes for the same bill
([0075](../decisions/0075-a-qr-bills-slip-is-written-into-a-word-file-on-a-page-of-its-own-and-every-line-of-it-is-shown-to-fit.md)).
A copy of an e-invoice is the same bytes for the same copy, and holds no
part but a report's: the copy carries no XML to embed
([0077](../decisions/0077-a-report-that-carries-an-e-invoice-is-written-into-a-word-file-as-the-copy-the-runtime-labels-on-every-page.md)).
A chart's part is text the writer makes of the block, each part named
by the order the body meets its chart in, and the same text for the same
block
([0076](../decisions/0076-a-chart-is-written-into-a-word-file-as-words-own-chart-from-the-runtimes-block-and-no-workbook.md)).

What it does not cover: the characters Intl prints are the engine's ICU's,
so the same report can print differently under another Node
([0010](../decisions/0010-the-runtime-resolves-a-report-into-a-renderer-neutral-document.md),
[0024](../decisions/0024-the-invoice-comes-in-four-languages-as-samples-and-a-qr-bill-page-shows-them.md)),
or in a browser: an fr-CH amount groups its thousands with an apostrophe
under Node and with a no-break space in Chromium, the narrow one its ICU
writes printed as U+00A0
([0092](../decisions/0092-every-narrow-no-break-space-intl-writes-into-a-formatted-value-prints-as-a-no-break-space.md));
and best-effort data from Formancy Data is read at several moments
([0016](../decisions/0016-the-data-provider-reads-formancy-data-0-1-0-best-effort.md)).

## 8.6 Four version lines

A report meets three version lines, none of them a package version:
formancy's form spec, Report's own `reportSpecVersion`, and Formancy Data's
contract. [0004](../decisions/0004-three-version-lines-each-refused-when-unknown.md)
decided that each document says its version inside itself and that a reader
refuses one it does not know, naming it and the ones it reads; the server
added a fourth, its API and its records ([0046](../decisions/0046-report-has-a-server-of-its-own-over-the-hosts-verified-identity.md)). Three
lines are read that way today:

| Line                         | How it is read                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `reportSpecVersion`          | Read by report-spec's `version.ts` before anything else in a report; another version is refused, naming it and the one the package reads (`report-spec/src/version.test.ts`). It is `'0'`, a draft: nothing written under it is promised to a later release                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| formancy's form spec         | Read by report-forms, the one package that reads a form ([0042](../decisions/0042-a-report-reads-a-formancy-forms-submissions-against-the-exact-version-that-collected-them-as-the-host-hands-them-over.md)): a `specVersion` the pinned `@formancy/spec` does not read is refused before the form is validated, naming it and the ones that release reads, 1 to 7; every other form goes through upstream's `validateSchema`, which the bridge adds no reading to (`report-forms/src/read.test.ts`, forms at every spec, one Formancy Data generated at spec 3 among them), and an answer to a time or a date and time is held to the width its spec 6 `precision` gives, and a spec 7 version's answers are read as stored, what spec 7 adds changing how a form shows a field and when it fills one (`report-forms/src/kinds.test.ts`). A form handed to report-spec is still refused as not a report, its `specVersion` named |
| The server's API and records | Its API by its path: every route a token reaches is under `/v1` (report-server-core's `API_PREFIX` and `ROUTES`, `wire.test.ts`), a route nothing names is the one 404, and a shape a client could not read as before is a route under `/v2` beside it. Its records each carry a `format` from the record that introduces them, refused when unknown (0046). The first is a draft's, `DRAFT_FORMAT`, 1: the file store refuses a record of another number, naming it, and one that is no record, and serves neither (`report-server/src/file-store.test.ts`, [0049](../decisions/0049-a-templates-draft-is-kept-by-the-report-server-one-per-tenant-saved-by-compare-and-swap.md)). An image is kept as its bytes, under the kind they sniff as, and carries no format of its own                                                                                                                                                 |
| Formancy Data's contract     | The provider reads no version Data states, which is less than 0004 decided. It is built against 0.5.0 exactly, and a Data server of another release, whose routes or replies differ, is refused by the client's checks of their shape, as `unexpected`, or refuses the client ([0016](../decisions/0016-the-data-provider-reads-formancy-data-0-1-0-best-effort.md))                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

The tuple a release was tested with is the release report's, derived from
its run
([0014](../decisions/0014-a-release-report-is-derived-from-the-run-that-gated-it.md)).

## 8.7 Licences

The product is source-available ([0001](../decisions/0001-a-paid-module-in-its-own-repository.md)).
Every published package declares `SEE LICENSE IN LICENSE.md` and carries
`LICENSE.md` and `NOTICE`, which `scripts/sync-licenses.mjs` copies in at
build time and `scripts/verify-licenses.mjs` checks. Every production
dependency and every font file a published package ships is held to an
allow-list of permissive licences by `scripts/dependency-licences.mjs`,
reading a font's licence from the font; an exception records a person's
reading of a package's own licence file, at one exact version, and an ICC
profile, which states no terms, is admitted by the digest of its bytes
and the licence sentence a review read ([0031](../decisions/0031-an-e-invoice-is-drawn-as-a-pdf-a-3b-that-embeds-its-xml.md))
([0006](../decisions/0006-dependencies-and-fonts-allow-public-source-and-licensed-production.md)).

0006 lists what the guard cannot see. Each, and what holds it instead, if
anything:

- **A licence's terms.** The guard trusts the identifier, so a package that
  declares MIT and ships GPL code passes. Nothing holds this: 0006 says the
  inventory review owed before the first paid release is still owed.
- **A font or a profile inside a script.** pdfmake's vfs_fonts.js carries
  Roboto as base64, and the renderer's browser build carries Liberation
  Sans so, for the slip and for an EPC QR code's caption; pdfmake's browser
  build carries the sRGB profile a PDF/A embeds, an e-invoice's or a
  PDF/A-2b, as base64 too. The renderer's `browser.test.ts` holds the fonts to the bytes of
  the font files the guard does read, and the profile to the digest the
  guard reviewed in PDFKit's file
  ([0022](../decisions/0022-a-report-carries-one-swiss-qr-bill-at-the-foot-of-its-last-page.md),
  [0025](../decisions/0025-a-report-prints-an-epc-qr-code-held-to-the-epc-rules-beside-the-qr-bill.md),
  0031).
- **Code a package vendors** under a licence of its own. pdfmake's
  svg-to-pdfkit draws every QR code, an EPC QR code's frame and caption,
  and every SVG asset (0030);
  review read its MIT licence on 17 October 2026, and the guard judges it
  by pdfmake's field alone
  ([0020](../decisions/0020-a-qr-code-is-drawn-from-its-own-matrix-and-refused-where-it-may-not-scan.md)).
  ECharts holds code it took from d3.js, under d3's BSD-3-Clause, which
  its `LICENSE` names and the review of 12 November 2026 read; d3's text
  lies in a directory the Studio's notices plugin does not read, so the
  Studio names it (`embedded-notices.ts`), which its `notices.test.ts`
  holds [0058](../decisions/0058-the-renderer-lays-a-chart-out-with-apache-echarts-and-prints-its-marks-and-its-words-where-echarts-placed-them.md).
- **Code a package ports.** pdf-lib's stream decoders are ports under
  Apache-2.0, as their headers in the source map pdf-lib 6.2.4 publishes
  say, read on 11 November 2026: ASCIIHex, ASCII85, RunLength and LZW, and
  the `Stream` and `DecodeStream` they extend, of PDF.js's, Copyright 2012
  Mozilla Foundation, and Flate of XPDF's through PDF.js, its header both
  Copyright 1996-2003 Glyph & Cog and Copyright 2012 Mozilla Foundation.
  The one PDF reader runs the first three and the two they extend; the
  Flate and LZW ports come with the function it calls, and it never runs
  them. `@pdfme/pdf-lib/dist/index.js` keeps none of the headers and
  pdf-lib's `LICENSE.md` is MIT alone, so the guard judges them by
  pdf-lib's MIT field, and `scripts/third-party-notices.mjs` would list
  pdf-lib under MIT alone. `pdfjs-dist` 6.4.299 ships no NOTICE, so as far
  as pdfjs-dist shows section 4(d) asks nothing; section 4(a) asks that the
  licence go with a bundle that holds them, and section 4(c) that the
  headers' attribution be kept: an entry of
  `apps/studio/src/embedded-notices.ts` for
  `@pdfme/pdf-lib/dist/index.js`, which nothing fails without, and which
  lands with the pull request that first bundles the reader. Nothing
  bundles it yet. Unchecked: a NOTICE in
  PDF.js's own repository, which of the modules a bundler keeps, and
  whether pdf-lib's MIT label over ported files is sound, a lawyer's
  question ([0054](../decisions/0054-a-pdf-is-read-by-one-reader-of-its-own-which-refuses-what-it-cannot-bound.md)).
- **What the e-invoice gate runs, and what was copied from it.** Its
  downloads carry works under their own licences -- Saxon in both, veraPDF
  under the GPL or the MPL in Mustang's, CEN/TC 434's EUPL-1.2 schematron
  in Mustang's and in KoSIT's configuration -- which nobody here reviewed
  one by one. They run in CI and no package carries them, so 0006, which
  governs what a package ships, does not reach them. veraPDF's own pin,
  under GPL-3.0-or-later OR MPL-2.0, is admitted for the gate at its
  pinned release alone (0031). But report-spec's
  closed lists hold codes copied out of CEN's EUPL-1.2 lists, and the gate's
  recorded reports quote CEN's rule texts; whether either is acceptable
  under 0006 is the rightsholder's open question. The ZUGFeRD and Factur-X
  marks are AWV e.V.'s, and their conditions have not been read
  ([0027](../decisions/0027-a-report-carries-one-en-16931-invoice-written-from-the-values-its-page-prints.md)).

**A font a host supplies is the host's, under its licence.** The guard
reads the fonts a published package ships; a host's font ships in no
package, so 0006 does not reach it, and nothing here reads its licence:
report-spec's reader refuses a font whose fsType forbids embedding a
subset, and hands back the licence description it states, for a person to
read ([0040](../decisions/0040-a-font-is-read-by-report-specs-own-reader-which-says-what-it-may-be-embedded-as-and-which-characters-it-draws.md)).

**Formancy Data's packages are admitted, each for its own package.**
Data's client and core at exactly 0.5.0 for the provider
([0016](../decisions/0016-the-data-provider-reads-formancy-data-0-1-0-best-effort.md)),
and Data's identity verifier at exactly 0.5.0 for the server
([0047](../decisions/0047-report-server-verifies-the-hosts-token-with-formancy-datas-data-identity-0-3-0.md)), each by the digest of the licence file a
review read; Data reached from any other package is refused. Running either
package in production needs a production licence for Data as well.

**ECharts and zrender are confined to the renderer.** Both are
permissive, and the policy judges them as any package. `CONFINED`, in
`scripts/dependency-licences/reviews.mjs`, further admits each at exactly
6.1.0, by the digests of the licence files a review read, for
`@formancy/report-render-pdf` alone: another version, a licence file of
other bytes, and any other published package that depends on either
itself, ECharts on zrender aside, are refused, so that no builder depends on a
charting library. The tslib 2.3.0
both pin is judged by the policy alone, since the Angular builder and
rxjs depend on a tslib of their own [0058](../decisions/0058-the-renderer-lays-a-chart-out-with-apache-echarts-and-prints-its-marks-and-its-words-where-echarts-placed-them.md).

A built app carries the licence and notice texts of everything it bundles
(`scripts/third-party-notices.mjs`, after
[formancy.ai-data 0046](https://github.com/sharkysan/formancy.ai-data/blob/main/docs/decisions/0046-a-built-app-carries-the-licence-and-notice-texts-of-everything-it-bundles.md)).
The SBOM describes what a consumer installs, not the workspace
([0017](../decisions/0017-the-sbom-describes-what-a-consumer-installs.md)),
and names no package npm does not install of the release
([0116](../decisions/0116-the-sbom-is-judged-in-another-job-than-the-one-that-makes-it.md)).

## 8.8 Languages

Several sets of words, and they are kept apart:

- **The report's own words** are the author's, in the report's locale,
  and in each language its `translations` declare: each word written in
  that language, looked up by its exact text in the report's own, and
  each expression that prints words written as an expression of that
  language. Which strings are words is report-spec's one walk,
  `reportWords`; a string the walk does not yield prints as written in
  every language, and its reason is named beside the walk. A render names
  the locale it prints in, the report's own or a declared one exactly,
  and that locale writes every word, formats every value by Intl and
  orders the rows, through report-spec's `reportIn`, so that no stage of
  the runtime has a language step of its own; a form's labels are read
  in it, and refused when they were read in another. A word
  missing in it refuses the render, an error of that language alone; it
  is never printed in another, and no locale falls back to another, nor
  de-CH to de-DE
  ([0010](../decisions/0010-the-runtime-resolves-a-report-into-a-renderer-neutral-document.md),
  [0063](../decisions/0063-a-reports-own-words-are-written-in-each-language-it-declares-and-a-render-names-the-one-it-prints-in.md)).
  The builders edit one language at a time, the one their bar's switch
  shows, and every language's missing words are problems named by it.
- **The builders' words** are report-builder-core's one catalogue, in
  English, Swiss German and Swiss French; both builders read it, and the
  scenarios run in all three. A session's undo labels are English sentences
  each editor puts back into its own language
  ([0012](../decisions/0012-the-builders-are-native-and-share-one-session.md)).
  A host changes the language of an open editor, `setEditorLocale`: every
  action reads its words, numbers and lists where it says them, from the one
  `EditorWords` it is handed, and keeps none, so that nothing goes on in the
  language before. The Studio opens in the browser's, says it in
  `<html lang>`, and keeps its own words in three catalogues under
  `apps/studio/src/text/` ([0114](../decisions/0114-the-studio-opens-in-the-visitors-language-and-the-editor-changes-the-one-it-speaks-while-a-person-works.md)).
  The validator's and the diagnostics' sentences are English: they are
  keyed by stable codes, and their translation is a later step. Why an
  added image was refused is the builders' own sentence for each code,
  report-spec's and 0030's, in the three languages, and the host's
  refusal is shown in the host's words ([0033](../decisions/0033-a-person-adds-an-image-in-either-builder-and-the-host-keeps-its-bytes.md)).
- **A QR-bill's headings** are in the slip's own language, one of SIX's
  five, which may differ from the report's
  ([0022](../decisions/0022-a-report-carries-one-swiss-qr-bill-at-the-foot-of-its-last-page.md)).
  A render in a translation's locale prints them in that locale's
  language where SIX has headings in it, and in the slip's own where it
  has none, so no such render keeps the slip's own language; the bill's
  message is a word, and its account, parties, reference and billing
  information print as written in every language (0063).
- **An EPC QR code's caption** is Austria's words, "Zahlen mit Code", as the
  PSA prints them, whatever the report's language, in the PDF and in a
  Word file (0074). The builders call the
  code "EPC payment code", "EPC-Zahlcode" or "Code de paiement EPC"; the
  name some banks give it is not used, because nothing here found who owns
  it or what rules come with it
  ([0025](../decisions/0025-a-report-prints-an-epc-qr-code-held-to-the-epc-rules-beside-the-qr-bill.md)).
- **The product's pages** are German, French, Italian and English, every
  page in each ([0021](../decisions/0021-the-product-pages-are-static-html-in-four-languages-beside-the-studio.md)),
  and so is the invoice, as the corpus's samples
  ([0024](../decisions/0024-the-invoice-comes-in-four-languages-as-samples-and-a-qr-bill-page-shows-them.md)),
  and as one report written in the four, beside them (0063).
  The euro invoice's samples are in German for Austria, French, Italian,
  Spanish, Dutch and English for Ireland, each in its locale; Spanish and
  Dutch are seen only as pictures, since no page is in either. The German
  pages are Switzerland's spelling, and are read by Germans and Austrians
  ([0028](../decisions/0028-the-euro-invoice-comes-as-samples-from-six-euro-countries-and-an-epc-qr-code-page-shows-them.md)).
  No native speaker's review of the translations is recorded.

Body text prints in Roboto alone, so a script Roboto lacks — CJK, Hebrew,
Arabic, Thai — is refused rather than printed in boxes
([0011](../decisions/0011-report-render-pdf-draws-the-document-and-refuses-what-it-cannot.md)).
A value Intl formats prints in it in every locale: French groups its
thousands with U+202F, which Roboto has no glyph for, and the runtime
prints every U+202F Intl writes as U+00A0, the no-break space French
grouped with before CLDR 34, which every face the product ships draws
and which, as U+202F, offers pdfmake no break: an amount that does not
fit after the words before it moves to the next line whole, and breaks
only where any word wider than its line breaks. The gap is as wide as a
space, and the
PDF's text map and the Word file hold U+00A0 where CLDR writes U+202F; a
U+202F the author or the data wrote is theirs, and is refused where its
face lacks it
([0092](../decisions/0092-every-narrow-no-break-space-intl-writes-into-a-formatted-value-prints-as-a-no-break-space.md)).
Liberation Sans prints a QR-bill's slip and an EPC QR code's caption. The
caption is drawn in that face or the render fails: where pdfmake's SVG
converter cannot open a face it would warn and draw the text in the last
face it used, and the renderer refuses the warning instead (0022, 0025).

A run of a paragraph set below or above the line -- a formula's digits, a
unit's power, a footnote's mark -- is the paragraph's own characters in
the paragraph's own face, drawn smaller and moved, so it prints in any
character that face draws, where Unicode's raised and lowered forms are a
few, and fewer in any one face. It prints only inside a word that holds
a run on the line, as pdfmake breaks words, and is refused otherwise,
whether the template's text or the data decides it ([0061](../decisions/0061-a-paragraphs-run-may-be-set-below-or-above-the-line-in-any-character-its-face-draws-and-prints-only-beside-a-run-on-the-line.md)).

## 8.9 Accessibility

Of the builders, by construction: every drag has a keyboard path, which
report-core's commands are shaped for
([formancy.ai 0046](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0046-keyboard-before-drag.md));
keys are decided once by `actionForKey`, and a key pressed in a host's view
the builder draws in its middle is the host's and never reaches it
([0029](../decisions/0029-the-preview-stands-in-the-design-views-place-where-it-does-not-fit-beside-the-builder.md)); and the tests find elements by role
and accessible name, the rule upstream's
[0034](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0034-accessible-name-only.md)
set for its drivers, so markup a screen reader cannot navigate is markup the
scenarios cannot drive. Where the accessibility tree cannot answer — which
framework drew the builder, a stylesheet's reach, a canvas's pixels — a test
reads the DOM, and its header says why
([`CLAUDE.md`](../../CLAUDE.md)). axe runs at the end of every scenario in each builder, and
the Studio's browser gate measures colour contrast and target size in
Chromium ([0012](../decisions/0012-the-builders-are-native-and-share-one-session.md),
[0013](../decisions/0013-the-studio-is-the-same-room-and-its-pictures-are-taken-by-a-script.md)).
Automated checking is a floor, not a conformance claim.

The toolbar is one tab stop through four named groups, and a tool with
nothing to act on is `aria-disabled` and keeps the keyboard. A tool drawn as
an icon is named by its title, and the views' switch says which panes are
shown, by the window's own answer, so that a person in a window that shows
one pane hears and sees which one
([0103](../decisions/0103-the-toolbar-stands-in-four-groups-the-core-decides-its-tools-icons-and-its-views-one-switch-that-says-which-panes-are-shown.md)).

Of the PDF, nothing yet: no record decides how a generated PDF is read by
assistive technology, and no test reads one so. An e-invoice's PDF/A is
level b, which asks for no structure tree, since pdfmake builds none
([0031](../decisions/0031-an-e-invoice-is-drawn-as-a-pdf-a-3b-that-embeds-its-xml.md)). A QR code's text is not the
PDF's text at all — search, copy and a screen reader find nothing in it —
so a template that wants it read prints it beside the code
([0020](../decisions/0020-a-qr-code-is-drawn-from-its-own-matrix-and-refused-where-it-may-not-scan.md)).
The EPC means its code to be printed so, beside the details it holds, and
the euro invoice does, which its test reads; nothing checks that any other
template does. An EPC QR code's caption is text, which a reader finds
([0025](../decisions/0025-a-report-prints-an-epc-qr-code-held-to-the-epc-rules-beside-the-qr-bill.md)).
A run set below or above the line is text a reader finds as it was typed,
on the line: "H2O", not "H₂O", and nothing in an untagged PDF says where
it was set (0061).

## 8.10 The room

The builders and the Studio are formancy.ai's interface concept applied, as
Formancy Data's apps are, not a new one. `report-builder.css` is the
builders' only stylesheet; it selects by the hooks both builders render and
colours only through the workbench's `--wb-*` variables. It is one entry,
its export's name, that imports its rules from `styles/` beside it, a file
per reason to change, which the package publishes, and every guard reads it
with those imports resolved ([0039](../decisions/0039-a-person-selects-a-reports-qr-bill-and-edits-it-field-by-field-in-either-builder.md)). The palette is
formancy's own, released as `@formancy/themes/room.css`: the Studio's
`main.tsx` imports it after the workbench, whose `--wb-*` it sets, and the
product's pages import it first and then the Studio's stylesheets, never a
copy of either. `scripts/palette.test.mjs` refuses a stylesheet here that
sets one of its variables or types one of its colours, both read from the
installed file -- a tint is `color-mix()` of the variable -- and an app
that takes it before the workbench; the browser gate reads its variables
on the built page
([0012](../decisions/0012-the-builders-are-native-and-share-one-session.md),
[0013](../decisions/0013-the-studio-is-the-same-room-and-its-pictures-are-taken-by-a-script.md),
[0021](../decisions/0021-the-product-pages-are-static-html-in-four-languages-beside-the-studio.md),
[0034](../decisions/0034-the-studio-and-the-pages-wear-formancys-room-by-importing-the-released-one.md)).
The one copy of the room's colours is an image's: the sketch of the
packages, `docs/images/architecture.svg`, can import no stylesheet, so it
types each colour it paints under the room's own name, and
`scripts/architecture.test.mjs` holds each to the installed file
([0079](../decisions/0079-every-starters-pdf-and-word-file-are-committed-as-samples-held-to-the-build-and-the-readme-draws-every-package-in-a-sketch.md)).
The Studio's own are the text's two font stacks, the page's rules and
`builder.css`, admin.css's geometry for the workbench: admin.css's rules,
still copied, with the colours they type that the room does not carry,
since the room carries no rule.
The Studio's bar is one shell for the playground
([formancy.ai 0106](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0106-one-shell-for-every-page-of-the-site.md)).

**The page is the document, not the room.** What prints is the report's own
serialisable styles; no rule of the editor's or the host's reaches a
customer's PDF. The design view is not the PDF and says so by its name; the
Studio's Preview is the PDF, drawn by PDF.js on white paper that no rule of
the room's reaches but one: the selection's mark, the room's violet over
PDF.js's drawing, multiplied with it so that it hides no ink, which takes
no click and is in no PDF, so that a person
sees on the page they read what the builder has selected, and selects by a
click what printed there
([0102](../decisions/0102-a-click-on-the-previews-paper-selects-what-printed-there-and-the-paper-outlines-the-selection-where-the-renderer-says-each-component-landed.md)).

**A host's view in the builder is the host's.** Where the Studio's Preview
stands in the builder's middle, in the design view's place, it is inside
the workbench but in no pane of it: the region the builder draws carries no
workbench class, so no rule of `@formancy/themes/workbench.css` or
`report-builder.css` dresses its controls, and the Studio's own rules do.
One rule of the
builder's reaches it and its paper all the same: the workbench's `.wb *`,
which turns transitions off when motion is reduced and draws nothing. The
Studio's stylesheet test and the browser gate admit that selector while it
declares transitions alone, and refuse any other
([0029](../decisions/0029-the-preview-stands-in-the-design-views-place-where-it-does-not-fit-beside-the-builder.md)).

## 8.11 Whom a payment reaches

A report's payment codes -- the QR-bill at its own level, an EPC QR code in
a region -- and an e-invoice's BT-84 name an account, the one term a person
can edit that changes whom money reaches. Every edit of one is a command, so
a review of a proposal can find it by name: report-core's registry lists the
commands that may change the bill and the e-invoice (`PART_COMMANDS`),
`replaceDocument` among them, whose parts a review compares whole, and
`batch`, whose steps a review will read by the same names once proposals
are reviewed ([0048](../decisions/0048-a-form-version-that-removes-moves-or-retypes-a-field-a-report-reads-blocks-that-reports-submissions-of-it-until-reviewed-anything-else-prints.md)),
and an EPC code's account is an `updateComponent` of its `iban`. In a
report with an e-invoice the one account is changed everywhere at once,
by `setPaymentAccount`, wherever a person types it where every place
writes it in the report -- where one reads it from the data, each field
writes its own -- and a review finds that command by its name ([0044](../decisions/0044-a-person-edits-a-reports-e-invoice-in-either-builder-one-term-a-field-in-groups.md)). The checks are report-spec's, the
same for a literal the editor refuses and data the runtime refuses: an IBAN's
country, length and check digits, the QR-IBAN's pairing with its reference,
and, with an e-invoice, one account for the page and its XML
([0022](../decisions/0022-a-report-carries-one-swiss-qr-bill-at-the-foot-of-its-last-page.md),
[0025](../decisions/0025-a-report-prints-an-epc-qr-code-held-to-the-epc-rules-beside-the-qr-bill.md),
[0027](../decisions/0027-a-report-carries-one-en-16931-invoice-written-from-the-values-its-page-prints.md)).
What none of it can tell is whether an account is the creditor's: the
editor confirms no changed account, warns of SIX's examples alone -- its
example accounts, and the creditor, the debtor and the QR reference a builder
puts in -- and leaves who may change whom a bill pays to the host ([0039](../decisions/0039-a-person-selects-a-reports-qr-bill-and-edits-it-field-by-field-in-either-builder.md)).

What an edit changes of whom a payment reaches, or of whom a signature is
asked, is decided once, by comparing the report it found with the report
it left: report-core's `reachChanges`, by value throughout, since an edit
hands back the validator's copy. A component's effective condition is
what keeps it from printing: the page header on page 1 where page 1 has
a header of its own, the page footer on the last page where a QR-bill's
slip stands there -- report-spec's `REGION_LEFT_OFF`, which the runtime
hands the renderer and the renderer draws the regions by, so the two
cannot part -- then the condition of each container that holds it and
its own; nothing else leaves a component out (`reach-held.ts`). It
names the payment part and the e-invoice's block, each compared whole;
the e-invoice for another value a column its lines are read from prints
them by, another order of its lines -- its table's group, its sort, or
the locale its text is sorted in -- and another total its page prints,
by what the compiler says reads `invoice`, `vatBasis` or `vatAmount`,
printed otherwise, again, nowhere or under another condition, though a
column's format, header and width change no line; an EPC QR code put
in, duplicated or taken away, or one whose payment terms, the members
its payload encodes, which `EPC_MEMBERS` names by their type,
report-spec's `EpcPayloadFields`, or whose effective condition changed;
every QR code put in, taken away, given other content or another
effective condition, since report-spec does not refuse a payment's
payload in one and no list of what a scanner pays from is complete
([§11.2](11-risks-and-debt.md)); and, in every report, a component whose
words hold an account, put in, taken away, given any other string but
its style's, in its own words or in a language it declares, written by
report-spec's `writtenIn` as `reportIn` writes it, or given another
effective condition, since which account a payer is shown cannot be
compared: two texts that exchange their words or their conditions print
the same accounts (`reach-accounts.ts`). Whether a component holds one
is report-spec's lenient `holdsAccount` over each string it holds, a
list of runs with its literal runs and its expressions' literals joined,
and each expression's literals, its conditions' among them, read by
`celLiteralText`, a text whose expression chooses among its literals
held wherever it holds a digit and one whose expression computes, by a
call but `string()` or a string with a prefix, held unread, as
report-spec's `celPrinting` says, a condition read joined, each
parameter it prints read as nothing and as its default in the report
before and in the report after, a default of another type than a
string read as a choice, where the
parser places each read, a read it cannot place held wherever any
parameter has a default and a text past `MAX_DEFAULT_CHARACTERS` held
unread,
a component it holds read on its own, known by its
identity and never by its members' shape: each look-alike of a Latin
letter or a digit read as that (`LOOK_ALIKES`, the Latin letters a
stroke or a hook sets apart among them), decomposed without its marks,
its format characters, which print nothing a reader sees, and the
spaces narrower than a space, which a reader sees as none, and in
capitals, read so that a second reading changes nothing, with all
but letters and digits dropped, then every run of a country's IBAN
length, `ibanLength`, holding a digit past its country code, whose check
digits pass by `checkIbanCheckDigits`, the rule the QR-bill and the EPC
QR code are held to, each 0 and O, 1, I and L read as the other where
what stands beside it, or a digit written in its run, calls for one,
the question answered yes past `MAX_ACCOUNT_READINGS` runs read by its
table, so that it stays bounded; and a component that reads a
parameter whose default holds an account holds one, since the runtime
prints the default where the host supplies none. Such a component is
reached, too, where what its words read -- an aggregate or a parameter
a ternary or a table's condition reads, a parameter it prints -- is
declared otherwise. A payment is reached through what it reads as
well: an aggregate any of those reads, to the end of the chain, or a
parameter they read, declared otherwise, and every payment that asks for
the e-invoice's totals wherever the e-invoice is reached
(`reach-reads.ts`). Of a signature, it names a signing place that asks
another role, which a host maps to a person (0071), and a role whose
places' effective conditions, or whose signing places' alone, are
another set, a role the report asks for the first time or no longer
asks among them, and a role whose place is styled otherwise -- its
style, its style rules, a container's laid under it, or a style any of
them names declared otherwise -- since the renderer draws a place's
rule in its style's colour. It names each by its part, its id or its
role and never quotes a value, and names nothing for a code moved,
resized or restyled where it prints as it did, a component that holds
an account moved, resized or restyled, or for a place to date put in
beside a signature that prints on the same condition, a place
duplicated, or one taken away while its role stays asked as it was.
Which of a role's places is which, a caption, words that point at an
account from a component of their own, an account split between
components or printed by an image, a restyle that hides an account or
a total, an amount no payment reads and a picture that depicts a code
are not compared
([§11.2](11-risks-and-debt.md)). A model's proposed change refuses every
step it names, compared with the report the proposal is held against,
the steps kept before it applied (report-ai's `change/proposal.ts`), and
report-builder-core's review says those steps first, above the rows
(`change-words.ts`); a person's own edit is never refused by it. The same
detector keeps the accounts out of what a model is asked: every string
of a change's request in which it finds one is withheld whole, read
within `MAX_ACCOUNT_READINGS` by report-spec's `holdsAccountWithin` and
withheld unread past it, and a request past `MAX_REQUEST_READINGS`
refused; and an expression that computes, or chooses among literals
that hold a digit, is withheld unread by report-core's `printedText`,
the rule the reach reads a component's texts by, exported for it
(`change/withheld.ts`)
([0095](../decisions/0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md)).
A model's fix of a problem report-core finds is that change, and leaves
nothing a change of the same report would not, but the problem's own
words: report-ai's `change/fix.ts` offers one only where the request
shows the value at the problem's pointer as the report holds it, so a
payment term, a code's content, a withheld string and an expression that
computes are never named to a model by a fix; and only where report-core's
sentence, the compiler's hint and the component's and column's ids each
hold no account, read alone by the same detector, since the description
is sent as written. Read whole, the detector found an account across a
pointer and the words beside it in descriptions nobody wrote; an account
split between those strings is not found, as 0095 says of two strings
of one report. Both builders offer the fix beside the problem and put
report-ai's description of it in the change's box, so the box shows
every word of the problem that leaves. With a host's model those words
leave on the press of Fix; only with a relay does a person read them
before anything leaves, carrying the turn by hand, as the relay's
sentence of what leaves says
([0097](../decisions/0097-a-problem-report-core-finds-is-fixed-by-a-model-as-a-described-change-asked-only-where-its-place-is-shown-and-shown-only-where-its-rows-leave-it-gone-and-nothing-new.md)).

## 8.12 Who is asking, and what they may do

The server's one answer to both questions
([0046](../decisions/0046-report-has-a-server-of-its-own-over-the-hosts-verified-identity.md)):

- **Who.** The host's token, verified offline with Formancy Data's
  verifier under Data's rules ([0047](../decisions/0047-report-server-verifies-the-hosts-token-with-formancy-datas-data-identity-0-3-0.md)): a subject, a
  tenant from the claim `FORMANCY_REPORT_ATTRIBUTES` maps, required, and
  roles from the roles claim. That is report-server-core's `ReportIdentity`,
  and nothing else a request carries contributes to it. There is no
  session, no password and no key of the server's own.
- **What.** Three capacities, author, publisher and administrator, given to
  the host's roles by the operator's settings, and one table of actions,
  each with the capacities that may take it. A route that takes an action
  asks `can` with it -- the draft slice's five do, each through its use
  case and before it reads the request or asks the store, and whoami takes
  none (0049); the model's two take `model.read` and `model.ask`, an
  author's alone, before a model, a kind or a digest is looked at
  ([0084](../decisions/0084-a-model-is-asked-through-the-host-and-reports-server-asks-the-completer-its-embedder-gives-under-the-briefing-it-writes.md))
  -- an action the table does not hold is nobody's, and no
  capacity implies another. whoami answers `actionsOf`, which agrees with
  `can` action by action, so the host's wiring shows before anything
  depends on it. A malformed precondition, a body past its route's limit
  and a media type the route does not read are answered before the use
  case, so before `can`, and so is the model's count per author, the
  token's tenant and subject, 10 requests a minute unless the embedder
  says otherwise, which only a request `can` gives `model.ask` spends: a
  publisher's 403 and a forged token's 401 do not.
- **From which page.** A page on an origin the operator lists may send the
  headers the routes read and nothing more, `CROSS_ORIGIN_REQUEST_HEADERS`
  -- the token, the body's media type, `If-Match` and `If-None-Match` --
  and read the `ETag` a save names a draft's version by,
  `CROSS_ORIGIN_RESPONSE_HEADERS`; a token-bearing request a browser marks
  cross-site from any other origin is refused before its token or its body
  is read (0046, widened by 0049, `wire.test.ts`, `cors.test.ts`).
- **Which tenant.** Every request has exactly one, the token's, and no
  request can name another: there is no tenant in a path, a query or a
  body, and no single-tenant mode without the claim. The store is asked
  with that tenant first and never reads across tenants; a draft and an
  image are the tenant's, and a template's id names a template within it
  (0049).
- **For an agent.** report-mcp's four server tools ask as the person
  whose token the host gives the bin, through report-client, so the
  server takes an agent for that person and nothing else: no claim of the
  agent's own, no role it holds apart, and every action the table gives
  the person's roles is the agent's, a save over a colleague's draft from
  the version it read among them. The bin reads the token from where its
  setting names -- a variable once, a file before each request -- and
  mints, refreshes, logs and writes none
  ([0088](../decisions/0088-an-agent-gets-reports-checks-over-the-model-context-protocol-from-a-server-of-reports-own.md)).
- **What is said of it.** One audit event per answered request: the route,
  the status, the outcome's code, whether it was identified, and the tenant
  and the person by HMAC-SHA-256 under the operator's audit key, over a
  JSON array so that no two people share a reference, or `null` without
  one; the key at least 32 bytes and not the identity key. Never a token, a claim's value, a path or a body -- so
  never a template's id, a title, a digest or `savedBy`, which the store
  keeps and the trail does not; the log names a template's id or a digest
  only in the line about a stored file the store did not write and in the
  line about the file system failing the store, each by the file's path
  inside the tenant's directory (0049) -- and never evidence: Data's
  limits, formancy.ai-data 0023. A request to the model that passed every
  check adds `model`: the kind, as the server's table names it, the user
  part's length and how it ended, and the provider's status where it gave
  one; never what was asked, what the model answered or what the provider
  said of an error (0084). A request whose body went with a client gone
  while its token was checked, or that named its media type and carried
  none, is answered `bad-request` where its token is,
  so it is one event too.
- **Whose model.** The embedder's, given to `createReportServer` with the
  completer its composition root built; the server writes the briefing by
  the kind and reads none a request carries, and the container gives none
  (0084).

## 8.13 The code's own rules

Every TypeScript and JavaScript file git holds is linted and formatted by
the rules the four formancy repositories share, and `verify` fails a change
that breaks either
([0050](../decisions/0050-every-typescript-and-javascript-file-is-linted-and-formatted-by-the-rules-the-four-repositories-share.md)):

- **The rules.** `@eslint/js`'s recommended set and typescript-eslint's
  type-aware one, every rule at error and none at `warn`; React's hooks
  rules where a workspace declares React; a disable comment only with its
  reason after `--`. A test is spared seven rules -- the `no-unsafe-*`
  family, `unbound-method` and `no-explicit-any` -- and `require-await` is
  off in every file; test support is held to every rule
  ([formancy.ai-health 0017](https://github.com/sharkysan/formancy.ai-health/blob/main/docs/decisions/0017-every-typescript-and-javascript-file-is-linted-by-the-recommended-type-aware-rules-and-formatted-by-prettier.md)).
- **Types where the typecheck has them.** A file is linted with the types
  of the tsconfig `pnpm typecheck` checks it in, `tsconfig.tools.json` for
  the vitest, Vite and tsdown configs; the install fixtures, which import
  the packed tarballs, without types; and the scripts that drive
  Playwright with a page's globals.
- **A member handed off its object says so.** A member of a published
  interface that a store hook calls off its object -- `ReportSession`'s
  `subscribe`, `document` and `hash`, `ReportEditor`'s `subscribe` and
  `state` -- is declared `this: void` and stays a method, so that an
  implementation with a narrower parameter still compiles.
- **The format.** Prettier, at 160 columns, without semicolons, in single
  quotes, over TypeScript and JavaScript alone; every other file is as it
  was written.
- **Released, and pinned.** The rules and the style are formancy.ai's
  `@formancy/code-style`, a root devDependency at an exact version, as
  [0002](../decisions/0002-depend-on-upstream-never-copy-it.md) has every
  upstream package; `eslint.config.mjs` and `prettier.config.mjs` call it
  with this repository's paths. A rule changes in the package and arrives
  here with a pin moved. Until formancy 0.12.0 published it, on 31 October
  2026, the repository's scripts carried Formancy Health's copy of it.

**What it costs.** A finding is fixed before a change merges, or disabled
with a reason review reads; an `async` that awaits nothing passes, and so
does an `any` a test reads; and nothing compares the merge driver with
Formancy Data's, which it copies ([§11](11-risks-and-debt.md#113-known-technical-debt)).

## 8.14 What the pages claim

The product's pages say what Formancy Report does, and every claim a card
makes rests on named tests
([0056](../decisions/0056-the-start-page-leads-with-a-card-for-each-topic-report-is-built-around-every-card-on-the-site-names-the-tests-it-rests-on-and-no-page-compares-report-with-another-product.md)):

- **A card names its evidence.** Each card is a title, its words and one
  list of files, written once in its page's copy and shared by every
  language's card. `apps/pages/src/checks/evidence.ts` holds each file to
  the checkout and to a test or a gate's entry, and the cards a page shows
  to the ones its group declares. A test the release report did not see
  run and pass, or a gate whose job did not succeed, fails the run
  ([0014](../decisions/0014-a-release-report-is-derived-from-the-run-that-gated-it.md)),
  so a card rests on what a passing run ran. Whether it still tests what
  the card says, and every sentence outside a card, is review's.
- **A claim no test holds is cut,** not reworded until it sounds safe.
- **An absence is held to the code where a predicate reads it.** The
  start page's list of what Formancy Report does not do yet is held by
  `apps/pages/src/limits.test.ts` to report-spec's component kinds and
  printed blocks and to the published packages' manifests, but for one
  detail table grouped by one field at most.
- **What a release can make false stands under a status.** A page whose
  words a release outdates names the release it was written against, and
  the site refuses to render once the changelog names another, every such
  page in one error
  ([0024](../decisions/0024-the-invoice-comes-in-four-languages-as-samples-and-a-qr-bill-page-shows-them.md),
  [0028](../decisions/0028-the-euro-invoice-comes-as-samples-from-six-euro-countries-and-an-epc-qr-code-page-shows-them.md)).
  The invoices, Word files and report designer pages name what they do
  not do among the sentences their status sends a release back to
  ([0081](../decisions/0081-the-start-page-names-pdf-and-word-pages-for-invoices-word-files-and-each-report-designer-join-it-and-every-package-names-keywords.md)).
- **A page is named for what a reader searches for.** Each page's title,
  description and slug are its own language's words for its subject: the
  start page's head names PDF and Word, the German "Reportdesigner", and
  each topic page's slug is a word of its language (0081). Whether a
  search engine shows a page for them is measured by nothing here.
- **The Studio's words are the Studio's pictures'.** A word a page takes
  from the Studio is one `docs/images/readme/captured.json` records it
  saying, held by `apps/pages/src/checks/studio-words.ts`. What a
  description of a picture of the Studio quotes is text that file records
  of the scene, as the README's descriptions are held to it
  (`apps/pages/src/figures.test.ts`, 0081).
- **No page compares.** No page names a competing product or compares
  Report with one, which review alone holds: a check would list the names.
- **A licence is requested, its price on request.** The start page's
  hero leads, by its last action, "Request a licence", to the licence
  section's last heading, which says that production needs a licence,
  its price on request, and where to write, and nothing more, as the
  README's section of that name does
  ([0098](../decisions/0098-a-reader-who-would-run-report-in-production-is-asked-to-request-a-licence-its-price-on-request-from-the-readmes-top-and-the-start-pages-hero.md)):
  no price, which the wording check would refuse, no offer in the
  JSON-LD, and a mail link to the licence's address alone, held on the
  pages by the link check and in every tracked Markdown document by
  `scripts/licence-status.test.mjs`, which reads a document's mail links
  by `marked`'s lexer, the README's request among them, holds a link's
  words where they are an address to the address it sends to, refuses
  raw HTML that holds a link, whatever it names, and holds the README's link to the request
  to a heading the README has. That each text promises nothing more is
  review's.
- **npm says it too.** Every published manifest names keywords for what
  its package does, "source-available" among them and never "open
  source", and the English start page as its homepage, held by
  `scripts/manifests.test.mjs` and the pages' `site.test.ts`, and the
  Angular builder's built manifest, which npm shows, to its source's by
  `scripts/finalize-angular-dist.test.mjs` (0081).
