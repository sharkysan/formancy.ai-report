# 0010 — The runtime resolves a report into a renderer-neutral document, exactly, or refuses it

- **Status:** accepted; extended by [0022](0022-a-report-carries-one-swiss-qr-bill-at-the-foot-of-its-last-page.md), which resolves a QR-bill and refuses one SIX's rules refuse, in a preview too, by [0025](0025-a-report-prints-an-epc-qr-code-held-to-the-epc-rules-beside-the-qr-bill.md), which writes an EPC QR code's payload and refuses one the EPC's rules refuse, by [0027](0027-a-report-carries-one-en-16931-invoice-written-from-the-values-its-page-prints.md), which computes an e-invoice's totals once for the page and its XML, writes the XML, and refuses one EN 16931's rules refuse, by [0030](0030-an-image-asset-may-be-an-svg-of-drawing-elements-alone-cleaned-once-and-refused-at-print-in-any-other-form.md), which fetches an SVG asset, drawn again wherever it prints rather than embedded once, and corrects this record's reason for trusting digests, by [0041](0041-a-renders-manifest-names-where-its-data-came-from-by-identifiers-alone.md), whose manifest names where the data came from, by identifiers alone, by [0042](0042-a-report-reads-a-formancy-forms-submissions-against-the-exact-version-that-collected-them-as-the-host-hands-them-over.md), whose form bridge holds each answer to its type by the runtime's own `readValue` and a submission's id by its `isSubmissionId`, by [0043](0043-a-report-maps-its-font-tokens-to-fonts-the-host-approved-pinned-by-digest-and-the-renderer-embeds-them.md), whose asset resolver is widened to a host's fonts, by [0055](0055-the-runtime-resolves-a-chart-exactly-its-totals-as-every-total-and-every-word-it-prints.md), which resolves a chart into a block of its own, its totals by the function every aggregate is totalled by, by [0059](0059-a-group-header-is-kept-on-its-page-with-as-many-of-its-groups-first-rows-as-the-report-states-or-as-fit.md), whose group header row carries how many of its group's first rows it is kept with, resolved against the group, by [0060](0060-a-reports-first-page-may-print-a-header-of-its-own-or-none-in-place-of-the-page-header.md), whose document carries page 1's own header, headed with every label the page header carries, by [0061](0061-a-paragraphs-run-may-be-set-below-or-above-the-line-in-any-character-its-face-draws-and-prints-only-beside-a-run-on-the-line.md), whose document's run carries the baseline its paragraph's run is set on, the document stating the size and the move it prints at, by [0062](0062-a-report-holds-several-tables-over-its-detail-rows-each-printing-and-totalling-the-rows-its-condition-selects.md), under which each table prints the detail rows its condition selects, ordered, grouped and totalled as its own, and by [0063](0063-a-reports-own-words-are-written-in-each-language-it-declares-and-a-render-names-the-one-it-prints-in.md), under which a render names the locale it prints in, the report's own or one its translations declare, which writes every word, formats every value and orders every row, and an error that names a language refuses a render in that language alone, and by [0074](0074-a-qr-code-and-an-epc-qr-code-are-written-into-a-word-file-and-what-refuses-a-code-stands-below-both-engines.md), under which the runtime holds, beside the document, the rule an engine draws a code's block by, `qrSymbol`, `epcSymbol` and `swissSymbol`, with uqr its dependency, and the document is as it was; extended by [0077](0077-a-report-that-carries-an-e-invoice-is-written-into-a-word-file-as-the-copy-the-runtime-labels-on-every-page.md), under which `resolveReport` resolves an e-invoice's final render as its labelled copy, without the XML, where a host asks for `eInvoice: 'copy'`, and by [0078](0078-a-table-whose-every-column-title-prints-nothing-has-no-header-row.md), under which a table every column of which that a render shows is titled with nothing, or with white space alone, is resolved with no header row and no header style, and by [0092](0092-every-narrow-no-break-space-intl-writes-into-a-formatted-value-prints-as-a-no-break-space.md), under which every narrow no-break space, U+202F, that Intl writes into a formatted value prints as a no-break space, U+00A0, so that the French amount this record's "ICU decides the characters" says the renderer refuses prints; and by [0113](0113-a-text-says-what-prints-when-a-value-it-reads-is-missing-and-one-that-does-not-is-warned-of.md), under which a final render is refused for a value a text says it waits for, and a preview prints the gap and warns
- **Date:** 2026-10-15
- **Deciders:** Daniel Bacher
- **Verified by:** the tests of `@formancy/report-runtime`, run by its
  `test:coverage` job in CI, one file per stage:
  - **The data contract.** `values.test.ts` holds each type's rule: a
    decimal sent as a JavaScript number refused (`decimal-as-number`), a
    decimal with more places than its field's scale refused, an integer
    past 2^53 sent as a number refused, dates on the calendar from the
    year 0001, instants converted to UTC. `data.test.ts` holds an
    undeclared field refused, missing told apart from null, a final render
    refusing incomplete data and a captured count that disagrees, and the
    bounds. `input.test.ts` holds that nothing of the host's objects is
    run: a getter, a throwing proxy, a length that is not a whole number.
    `parameters.test.ts` holds the same rules for parameters.
  - **Exact totals.** `decimal.test.ts` holds the sums, averages and both
    rounding modes against a BigInt reference and upstream's
    `roundDecimal`; `totals.test.ts` holds each aggregate exact, rounded
    once, per group and for the report, and a rounding on a total with no
    places refused.
  - **Formatting.** `format.test.ts` holds every digit of an exact decimal
    printed, display rounding half away from zero, a date printed as its own
    day in every zone, a locale or zone the engine lacks refused, and a
    number Intl would print as infinity refused.
  - **Order, expressions and the document.** `sort-group.test.ts`,
    `evaluate.test.ts`, `resolve.test.ts`, `lower.test.ts` and
    `lower-table.test.ts`.
  - **The editor refuses what the runtime would**, in report-core's
    `diagnostics/diagnose.test.ts` and `expressions/exactness.test.ts`: a
    double, a division, `matches()`, a rounding on an integer, a format
    that rounds a total again.
  - **End to end**, `@formancy/report-render-pdf`'s `starters.test.ts`
    resolves the starters and proves the PDFs they print, totals
    recomputed apart from the runtime in plain BigInt.

  On 15 October 2026 each rule added after review -- the year 0000, the
  proxy's length, one copy of an asset, the asset limit, the bound on
  printed digits, a number that is not a safe integer, the four new
  diagnostics -- was reverted on its own, and its tests failed; the files
  were byte-identical afterwards.

## Context

Plan section 23.4 puts `@formancy/report-runtime` in the first release:
typed datasets, restricted expressions, one grouping level, exact aggregates
with declared rounding, and a document no engine has decided anything
about. Decision [0007](0007-a-report-definition-is-its-own-versioned-document.md)
fixed what a report declares; [0009](0009-an-expression-is-checked-and-bound-member-by-member.md)
how its expressions are compiled and bound; [0005](0005-pdfmake-renders-reports-behind-one-adapter.md)
that pdfmake draws what the runtime hands it. The forces:

- **Exact values** travel as strings with their type and never through a
  JavaScript number (formancy.ai-data 0008). Plan 15: a total formatted
  as currency from a float is still wrong, and calculation precision is not
  display precision.
- **Data is untrusted**, even from the host's own provider, and a report
  must not carry what it does not print (plan 18).
- **Never silently drop or truncate** (0003). A missing binding must not
  become an empty string in a production report (plan 15).
- **A preview runs on samples** and must never be mistaken for the report
  (plan 13.2).
- **One decision, one place** (CLAUDE.md): grouping, aggregates, rounding
  and formatting are decided once, here, never again in a renderer, a
  builder or the server.

## Decision

`resolveReport(report, data, options)` returns a `ResolvedDocument`, a
manifest of what it was resolved from and the warnings of a preview; or
every reason it was refused, from whichever stage found it. Never part of a
document.

- **The report.** Validated again (it arrives as untrusted input), its
  expressions compiled once by report-core, and refused for any error the
  editor's diagnostics give.
- **The data contract** (`checkData`). One header record and one detail
  list, each value held to its field's type before anything reads it:
  - integers as strings of digits, or JavaScript numbers that are safe
    integers; decimals only as canonical strings within the field's scale,
    never as numbers; dates as calendar days from 0001 to 9999; date-times
    as written; instants converted to UTC; an image as an approved
    asset's id and digest, never an address;
  - **a field the report does not declare is refused**: data minimisation,
    so nothing the report was not written to read rides into a render, a
    cache or a log;
  - **missing is not null.** Null prints as nothing. A field the data lacks
    is an error in a final render, and in a preview one warning per field;
  - a final render refuses data the provider calls incomplete, and a
    captured count that differs from the rows given;
  - bounded before it is read: 100,000 detail rows, a string's length,
    a list's length that must be a whole number, the error list.
- **Expressions** evaluate with fixed capabilities, within 20,000 steps
  each and 5,000,000 a render, and a failure names the component, the
  column or the aggregate, and the row, never a value.
- **Exact totals.** Integers as BigInt, decimals as upstream's `Decimal`.
  A declared rounding is applied once, to the exact total: to each group's
  and to the report's apart, so rounded subtotals need not add up to the
  rounded total. The editor refuses a rounding on a total that has no
  places, and a number format that shows a rounded total at fewer places
  than its rounding keeps, which would round it twice.
- **Formatting** (`createFormatter`). Intl is handed the exact digits,
  already rounded half away from zero to the places shown, and never a
  double. A locale or time zone the engine lacks is refused, not replaced.
  A date, and a date and time without a zone, print their own fields in
  UTC, so a date is the same day wherever the report renders; only an
  instant is shown in the zone the host names. A number of more than 308
  integer digits, which Intl would print as '∞', is refused.
- **Order.** Rows by the group key, then the sort keys, each compared as
  its type: decimals by value, text by the report locale's collation,
  nulls last, ties in the provider's order.
- **Final and preview.** A preview prints nothing for what the data lacks,
  says so once per field, labels every page header as a preview of
  incomplete data, and records `completeness.complete: false` in its
  manifest. A final render refuses all of it.
- **Images** come through the host's lookup, by id and digest, once per
  render: every image that draws an asset shares one copy, which the
  renderer embeds once. An answer past 20 MB (`MAX_ASSET_BYTES`, which the
  renderer reads too) is refused before it is copied.
- **The document** names no engine: every value is the string that prints,
  every length a point, every style resolved.

## Consequences

**What it buys.**
- **A renderer that decides nothing about values.** pdfmake draws strings
  it is handed; a total cannot be rounded or formatted twice in two
  places, because there is one place.
- **Errors the editor can show before a render.** What the runtime refuses
  for a report alone -- a double, a division, a rounding with no places --
  the diagnostics refuse while the author edits.
- **A preview that cannot pass for the report**, on every page and in the
  manifest.

**What it costs.**
- **CEL as authors write it elsewhere.** `x / 2`, a double literal and
  `double()` are errors, because a JavaScript number cannot be told from an
  exact integer once upstream hands it back: `int(double("4.35") * 100.0)`
  printed 434 as though it were exact, and `3 / 2` printed 1. An author
  writes `divide(dec(a), dec(b), places)` and `dec("…")`. A remainder,
  `%`, stays: it is exact. `matches()` is refused until upstream offers a
  pattern engine whose time a budget bounds; one pattern took 39 seconds
  in one resolve.
- **Each expression compiled twice per render**: `diagnose` does not hand
  back its compilation.
- **ICU decides the characters.** Grouping marks, currency symbols and
  month names are the engine's ICU's; the same report can print
  differently on two engines. Node 24.21's ICU 78.3 groups de-CH with an
  ASCII apostrophe, and fr-FR with a narrow no-break space, which the
  renderer's font has no glyph for, so it refuses such an amount (0011).
- **The budget is one machine's.** Five million steps were measured
  through `condition()`, binding included, at 1.00 to 1.30 microseconds a
  step on an Intel i9-10900K under Node 24.21 on 15 October 2026: about
  5 to 6.5 seconds. An earlier figure, from upstream's `evaluate` alone,
  missed the binding and put ten million at 8.5 seconds.
- **Digests are trusted.** The runtime has no hash function under ES2023
  without Node or the DOM, so it does not check an image's bytes against
  their digest; the host's lookup is trusted to return what the digest
  pins.
- **An expression cannot read an image field**, not even to ask whether it
  is null (0009). A report that shows a heading only above a photo needs a
  field that says whether one was taken, as the inspection starter has.
- **The preview label is English**, whatever the report's locale.

**What it forecloses.**
- **Floats anywhere in a printed value**, and a renderer that formats,
  rounds or totals.
- **Truncating to fit**: a capped capture is a preview, never a final
  report.

**Added 2026-10-17: a QR-bill.** The document gains `paymentPart`, a
`QrBill` beside the body and never a block of it, as [0022](0022-a-report-carries-one-swiss-qr-bill-at-the-foot-of-its-last-page.md) decides: the
Swiss QR Code's payload and every text the slip prints, its headings in
the slip's language and its values grouped as SIX prints them, so that the
renderer formats nothing. Its texts are read as a paragraph's in the
report's scope, then held to report-spec's QR-bill rules, as
`invalid-qr-bill`. Two of this record's rules have an exception there:
- **Null.** A null run in a bill's text refuses a final render, as in a
  QR code's content
  ([0020](0020-a-qr-code-is-drawn-from-its-own-matrix-and-refused-where-it-may-not-scan.md)).
- **Preview.** A value a preview lacks prints as nothing there too, but a
  preview whose bill then breaks one of SIX's rules is refused, saying it
  lacked the value: the code would scan as a bill no bank pays.

Its amount is a decimal or null, written from its own digits and never
rounded: one with a third decimal is refused, so the rounding stays where
the total is computed, once. `lower-payment-part.test.ts` and
`qr-bill.test.ts` hold it.

**Added 2026-10-17: an EPC QR code.** The document gains an `epcQrCode`
block, as [0025](0025-a-report-prints-an-epc-qr-code-held-to-the-epc-rules-beside-the-qr-bill.md)
decides: the code's id, its square, its caption when asked for, and the
payload the EPC defines, written by the runtime from the code's texts, so
that the renderer formats nothing. Each text is read as a paragraph's,
then held to report-spec's EPC rules, as `invalid-epc-qr-code`. Its amount
is a decimal or null, written from its own digits as short as it can be,
and never rounded. The QR-bill's two exceptions to this record's rules
hold for it: a null run that cuts a text short refuses a final render,
and a preview whose code then lacks a text the EPC requires is refused.
And one of its own: an optional text the data gives empty, blank or null
leaves its element unused, in a final render as in a preview, where a
blank literal one is refused by the validator.
`lower-epc-qr-code.test.ts` holds it.

**Added 2026-10-17: an e-invoice.** The document gains `eInvoice`, the
file a PDF embeds, as [0027](0027-a-report-carries-one-en-16931-invoice-written-from-the-values-its-page-prints.md)
decides: the CII XML of a Factur-X invoice, which the runtime writes, and
the name, the relationship and the conformance level report-spec gives it,
so that the renderer decides none of them. Two of this record's rules
gain a stage between them. **The totals are computed once**: after the
table's named columns are read, once a row, and before anything that
reads a total is lowered, `e-invoice-totals.ts` computes EN 16931's
totals and VAT breakdown in `Decimal`, each category's VAT rounded once,
half away from zero, and binds them as `invoice`, `vatBasis` and
`vatAmount`; the table prints the very value read for the XML, and the
XML is written from the very totals the page reads. **A preview is
labelled always**: a preview of an e-invoice writes no XML and warns
`e-invoice-preview`, so every page carries a label, complete data or not,
`E_INVOICE_PREVIEW_LABEL` where nothing else is lacking and
`PREVIEW_LABEL` where data is. Each text, date and line term is held to
report-spec's EN 16931 rules once the data has resolved it, as
`invalid-e-invoice`, never quoting the value; a table of no rows is
refused in a final render, and a QR-bill or an EPC QR code printed with
it asks for the amount due and the e-invoice's account. A line's net
amount and a paid amount are whole cents, never rounded. The XML has no
bound of its own: `MAX_DETAIL_ROWS` bounds it, and 0027 records what that
costs. `e-invoice-totals.test.ts`, `e-invoice-lines.test.ts`,
`e-invoice-terms.test.ts`, `lower-e-invoice.test.ts` and `cii.test.ts`
hold it.

**Added 2026-10-18: an SVG asset, and a reason corrected.** An image's
asset may be an SVG, as
[0030](0030-an-image-asset-may-be-an-svg-of-drawing-elements-alone-cleaned-once-and-refused-at-print-in-any-other-form.md)
decides. The runtime fetches it through the host's lookup as it fetches a
PNG, once per render, and refuses an answer past `MAX_SVG_BYTES`, a
mebibyte, before it is copied. Whether its bytes are the form
report-spec's `cleanSvg` writes is the renderer's to say, by report-spec's
`checkSvg`, which the runtime hands on beside `cleanSvg`. Two sentences
above say less than is so:
- *Images* says the renderer embeds an asset once. A PNG or a JPEG, yes;
  an SVG is drawn again wherever it prints, on every page of a page
  region.
- *Digests are trusted* gives a reason that did not hold when it was
  written: a pure SHA-256 is in the runtime's dependency closure,
  `@noble/hashes`', through `@formancy/spec`'s `schemaHash`, which
  report-spec's `reportHash` calls. The decision stands, the host's lookup
  trusted to return the bytes the digest pins. Its reason now is that
  checking a digest changes what every host's resolver must satisfy,
  which is a decision of its own.

`lower.test.ts` holds the cap, and that the bytes are not read when it
refuses.

**Added 2026-10-21: where the data came from.** The data may name its
source, and the manifest carries it, as
[0041](0041-a-renders-manifest-names-where-its-data-came-from-by-identifiers-alone.md)
decides: each submission of a formancy form with its form's id and the
`schemaHash` of the version that collected it, or the Formancy Data form
each dataset was read from. `checkData` reads it as it reads the data,
holds it to the syntax of identifiers -- report-spec's form id and
version hash, a submission id of the runtime's own -- refuses a key its
shape does not name, bounds it by the rows given, refuses a provider it
does not know as `invalid-source`, and keeps a frozen copy. The manifest's
comment, "Nothing in it is the data's", holds of what the data printed: a
source names where the data came from, and no field of it. What a syntax
cannot tell from an answer -- a single word, a personal number, a digest
-- passes, and 0041 says so as its cost. `data.test.ts` and
`resolve.test.ts` hold it.

**Added 2026-10-22: the form bridge reads by the runtime's rules.**
[0042](0042-a-report-reads-a-formancy-forms-submissions-against-the-exact-version-that-collected-them-as-the-host-hands-them-over.md)'s `@formancy/report-forms` turns a formancy submission into
the data this runtime renders, and reads by this runtime's rules rather
than a copy of them: every answer it hands over is held to its field's
type by the exported `readValue`, at the answer's path in the submission,
so that a decimal past its scale or a date off the calendar is refused
there, as the runtime refuses it here; and a submission's id by
`isSubmissionId`, newly exported from `source.ts` and used by the source's
own check, so the two cannot read an id differently. The data check
itself is unchanged, and still runs when the report resolves.
`data.test.ts` holds that `isSubmissionId` accepts what a source accepts.

**Added 2026-11-11: a chart.** The document gains a `chart` block, as
[0055](0055-the-runtime-resolves-a-chart-exactly-its-totals-as-every-total-and-every-word-it-prints.md)
decides: a bar, line or pie chart's categories, its series' values, its
value axis's ticks, a pie's slices and its legend, each value held as its
exact digits beside the text it prints, so that the renderer formats,
rounds and ticks nothing. This record's rules hold of it unchanged. Its
rows are grouped by `sort-group.ts`, as a table's, and each series is
totalled by `totalOf`, the function every aggregate and every group's
total is computed by, so a chart's number and a table's over the same rows
are one function's. The value axis is chosen exactly, in BigInt
(`chart-ticks.ts`), and a pie's share is an exact ratio rounded once and
printed by `Formatter.percent`, which refuses a fraction Intl would round
again, as no share is. A chart past `MAX_CHART_CATEGORIES`, or a pie past
its palette, is refused before anything is totalled. `lower-chart.test.ts`
and `chart-ticks.test.ts` hold it.

**Added 2026-11-15: a run's baseline, and what it prints as.** A
paragraph's run may be set below or above the line
([0061](0061-a-paragraphs-run-may-be-set-below-or-above-the-line-in-any-character-its-face-draws-and-prints-only-beside-a-run-on-the-line.md)),
and the document's run of text carries the `baseline` its source run set,
a literal's or a bound value's, and no key where it set none, so a
report that sets none resolves to the document it did. The document is
renderer-neutral, so it states what such a run prints as, for any
engine: `SHIFTED_SIZE`, 0.58 of its paragraph's size, its baseline moved
by `SHIFTED_RISE` of that size, 0.435 up or 0.203 down, which are pdfmake
0.3.11's own figures and which the renderer's bound and the corpus's
reader read from here. The runtime re-exports report-spec's
`BASELINE_SHIFTS`, so the format and the document cannot name different
ones; nothing is refused here that was not before, since the format
refuses a baseline wherever the runtime joins runs into one string.
`lower.test.ts` holds it.

**Added 2026-11-15: several tables, each of the rows it selects.** A
report may hold several tables over its detail rows
([0062](0062-a-report-holds-several-tables-over-its-detail-rows-each-printing-and-totalling-the-rows-its-condition-selects.md)).
Each table reads its condition once per detail row, in the row's scope and
the provider's order, before it orders anything; `sort-group.ts` orders
and groups the rows it selected, each keeping its index in the data, so
an error names the row the provider gave; and its total rows, and its
group's header and footer, read `table`, the aggregates over those rows by
the function a group's are computed with, rounded once. A table without a
condition binds the report's totals themselves as `table`. `totals` is
still every detail row's, for every table and everything else that reads
it. The document is unchanged: a table is the rows it prints, its empty
text where it selected none. `lower-table.test.ts` and
`sort-group.test.ts` hold it.

## Alternatives considered

**Convert decimals through `Number` where they are small.** Rejected:
formancy.ai-data 0008, and plan 15. A value that happens to fit a double
today is one digit away from one that does not.

**Ignore undeclared fields.** Rejected: the host would send data the report
never prints, and it would reach every log and cache a render touches.

**Let the formatter round, and drop declared rounding.** Rejected: plan 15
separates calculation precision from display precision, and Swiss cash
rounding to 0.05 is a calculation, not a display.

**Allow integer division and document that it truncates.** Rejected: a
rounding nobody declared, printed as an exact value. The rule that a total
is rounded once, by its declared rule, would have an exception in every
cell.

**Bind integers past 2^53 as refused.** Rejected for 0009's reason:
comparisons past 2^53 work, and only a result too large to hand back fails,
naming the row.
