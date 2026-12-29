# @formancy/report-runtime

Formancy Report's runtime: it resolves a report definition against the data
a host hands it, and returns the renderer-neutral document a PDF engine
draws, or every reason it will not. It holds the data to the report's
dataset contracts, evaluates the report's expressions, groups, sorts and
totals with exact decimals, and formats each value for the report's locale,
once. No framework, no PDF engine, no Node. What it decides, and why, is
decision
[0010](../../docs/decisions/0010-the-runtime-resolves-a-report-into-a-renderer-neutral-document.md).
It also holds the one rule every engine draws a code's symbol by
([A code's symbol](#a-codes-symbol)).

A value is formatted by the engine's `Intl`, for the locale the render
prints in, and every character of it is the engine's ICU's but one: each
narrow no-break space, U+202F, prints as a no-break space, U+00A0
([0092](../../docs/decisions/0092-every-narrow-no-break-space-intl-writes-into-a-formatted-value-prints-as-a-no-break-space.md)).
French groups its thousands with U+202F, and Roboto, the renderer's own
face, has no glyph for it; U+00A0 is in every face the product ships, so
the PDF and the Word file print one text, and offers pdfmake no break, as
U+202F offers none, so an amount breaks only where any word wider than
its line breaks. A text the data or the author wrote keeps every
character it holds.

## Resolve

```ts
import { resolveReport } from '@formancy/report-runtime'
import type { ImageResolver, ReportData } from '@formancy/report-runtime'

const data: ReportData = {
  header: { customer: 'Bäckerei Müller AG', quotedOn: '2026-10-15' },
  detail: [{ article: 'A-1001', quantity: '1.00', amount: '480.00' }],
  completeness: { complete: true, captured: 1 },
  consistency: 'host-captured',
}
// The host's approved assets, by id and digest: the runtime never follows an address.
const images: ImageResolver = ({ asset, digest }) => approvedAssets.get(`${asset}@${digest}`)

const resolution = resolveReport(report, data, { mode: 'final', parameters: { copies: '2' }, images, creationDate: '2026-10-15T08:00:00Z', timeZone: 'Europe/Zurich' })
if (resolution.ok) {
  resolution.document // what @formancy/report-render-pdf draws
  resolution.manifest // the report's hash, locale, zone, mode, consistency, completeness, parameters, and the data's source where it names one
} else {
  resolution.errors // each with the stage that found it, a stable code, a JSON Pointer, never a value
}
```

`resolveReport` refuses, with every reason at once up to a bound:

- a report `validateReport` refuses, or one `diagnose` gives an error for
  (stage `report` or `expressions`): the editor and the runtime refuse the
  same reports;
- parameters and data that break their contracts (`parameters`, `data`);
- an expression that fails for a row (`evaluation`), naming the component,
  the column or the aggregate and the row;
- a value a format cannot show, a locale or time zone the engine lacks
  (`format`);
- an image the host has no bytes for, or bytes past 20 MB -- an SVG's past
  1 MiB, `MAX_SVG_BYTES` -- and a total that cannot be computed
  (`resolve`);
- a QR-bill that breaks one of SIX's rules once its data has resolved it
  (`resolve`, `invalid-qr-bill`): an account, a reference, an address part,
  a message or an amount, named by the field and the rule, never by the
  value;
- an EPC QR code that breaks one of the EPC's rules once its data has
  resolved it (`resolve`, `invalid-epc-qr-code`): an IBAN, a BIC or none
  where the account needs one, a name, a reference, a text, an amount, or a
  payload past 331 bytes, named by the code, the field and the rule, never
  by the value;
- an e-invoice that breaks one of EN 16931's rules once its data has
  resolved it (`resolve`, `invalid-e-invoice`): a text, a date, a line's
  term, a table of no rows in a final render, or a payment code that asks
  for another amount or account than the e-invoice names, each named by
  where it stands, its business term and its rule, never by the value;
- a chart of more categories than `MAX_CHART_CATEGORIES`, or a pie of
  more categories than its palette has colours (`resolve`,
  `chart-too-many-categories`), and a pie with a negative value
  (`chart-negative-share`), each naming the chart by its id and saying
  counts, never a value or a category: see [A chart](#a-chart);
- a locale the report is not written in (`resolve`, `undeclared-locale`),
  and a word missing in the one it names (`expressions`, `word-missing`):
  see [A report in several languages](#a-report-in-several-languages).

It never returns part of a document.

A table's group header row carries `keepWithRows`, how many of its group's
first rows an engine keeps it on its page with: the number its group
states, or the group's rows where it has fewer, and only where that is
more than one. How many rows a group has is this package's grouping,
counted once, and a report that states no count resolves to the document
it did before
([0059](../../docs/decisions/0059-a-group-header-is-kept-on-its-page-with-as-many-of-its-groups-first-rows-as-the-report-states-or-as-fit.md)).

A table every column of which a render shows is titled with nothing, or
with white space alone, resolves with no `header` and no `headerStyle`,
decided here once, so that no engine prints a band of nothing over its
rows: code that reads a resolved table's `header` takes one without it
([0078](../../docs/decisions/0078-a-table-whose-every-column-title-prints-nothing-has-no-header-row.md)).

## What a text reads

`readTexts(report, data, options)` gives every text of a report, by its
component's id, as `data` has it printed, for an editor that shows what each
of several customers will read
([0119](../../docs/decisions/0119-under-a-text-stands-what-each-of-a-hosts-sample-customers-reads-as-the-runtime-prints-it-and-no-model-is-told.md)).
It is a preview's resolution with a listener, so the options are
`resolveReport`'s but for `mode`, and it refuses what a preview is refused
for. A reading is the `text`, a page's number and their count "…"; `missing`,
what is missing by its label; and its `kind`:

- `printed`: its words and values, nothing missing.
- `gap`, `replaced`, `omitted`: a value is missing, and the text prints
  without it, prints its other text, or is left out (0113).
- `refused`: a final render is refused until the value is there; `text` is
  what the preview prints.
- `hidden`: a condition of its own, or of what holds it, does not hold.

`readValues(report, data, options)` gives each value a text may hold as `data`
has it printed, the `run` a text would hold and its `text`, for an editor to
notice one typed by hand
([0120](../../docs/decisions/0120-a-sample-customers-value-typed-by-hand-is-noticed-and-exchanged-for-the-value-that-prints-it.md)):
the header's fields and the parameters, a date in each of its styles, a number
as it is and grouped, and what the report's texts print already, in their
formats. None is missing or blank, and a report or data that is refused has
none.

## The data

One header record and one detail list, with what the provider says about
them. Every value is held to its field's type before anything reads it:

| Type | Accepted as |
|---|---|
| `integer` | a string of its digits, or a JavaScript number that is a safe integer |
| `decimal` | a canonical string within the field's scale; never a number, which has already lost digits |
| `date` | `YYYY-MM-DD`, a day on the calendar from 0001 to 9999 |
| `datetime` | `YYYY-MM-DDTHH:mm:ss`, with up to nine digits of a second, no zone |
| `instant` | an ISO 8601 date-time with its zone, held in UTC |
| `image` | `{ asset, digest }`, an approved asset, never an address: a PNG, a JPEG or an SVG |

A field the report does not declare is refused: a report never carries what
it does not print. Null prints as nothing; a field the data lacks is an
error in a final render, never an empty cell. A text may say otherwise of a
null, and of a field or a parameter of white space alone (`whenMissing`,
[0113](../../docs/decisions/0113-a-text-says-what-prints-when-a-value-it-reads-is-missing-and-one-that-does-not-is-warned-of.md)):
it is left out, prints another text, or refuses a final render until the
value is there (`no-text-value`, at the run, naming the value by its label
and never the data), where a preview prints the gap and warns. A code is
stricter: a
final render refuses a value that is null in a QR code's content or in a
QR-bill's or an EPC QR code's text (`no-qr-value`) -- but in an EPC QR
code's optional text that prints nothing else, which is that text left
out -- and a QR code whose content prints nothing
(`empty-qr-code`), since a scanner cannot see the gap a reader would.
Any render, a preview too, refuses a QR code whose content resolves to a
payment's payload, an EPC QR code's or a Swiss QR Code's, by report-spec's
`paymentHeader` (`payment-in-qr-code`), naming the code and never the
value: a banking app would pay from it, held to none of the rules the
EPC QR code and the QR-bill are
([0099](../../docs/decisions/0099-a-plain-qr-code-refuses-content-that-opens-as-a-payment-codes-payload-as-the-standards-write-it-and-common-line-readers-take-it.md)). A
final render refuses data the provider calls incomplete. A **preview**
prints what it has, encodes a QR code as its content resolves, warns once
for each field it lacks, labels every page as a preview of incomplete
data, and says so in its manifest. A QR-bill is held to SIX's rules in a
preview too, and an EPC QR code to the EPC's: one that a missing value
leaves without a text its rules require is refused, and the error says the
preview lacked a value for it, since its code would scan as a payment no
bank makes. The host's objects are read
once, as data: a getter is never run, and a proxy that throws is refused.

**Where it came from.** The data may name its `source`, and the manifest
carries it as `source`, so that a PDF kept with its manifest says what
collected its data
([0041](../../docs/decisions/0041-a-renders-manifest-names-where-its-data-came-from-by-identifiers-alone.md)):

```ts
// Read from a formancy form: each submission, with the form's id and the schemaHash of the version that collected it.
source: { provider: 'formancy-form', submissions: [{ id: 'b682a5ed-ed01-4f8c-8d80-cf53db4e8380', form: 'site-visit', formHash: '767a65b36d4c02adf432d91ccdf7f8f285eebdbfc2987fb08fecd846b721dc42' }] }
// Read from Formancy Data: the published form each dataset was read from, as @formancy/report-data-provider names it.
source: { provider: 'formancy-data', forms: { header: 'order', detail: 'order-line' } }
```

The form's id is each submission's, since a new version of a form may
change it. A source is for identifiers alone, since a manifest is kept
longer than any log, and is held to their syntax, not their meaning. A form's id
and a version's hash are held to the rules a report's provenance is,
report-spec's `isFormId` and `isSchemaHash`; a submission's id is
letters, digits, `.`, `_` and `-`, starting with a letter or a digit, at
most 128 characters, the rule `isSubmissionId` exports, which the form
bridge holds an id to before it reads a submission
([0042](../../docs/decisions/0042-a-report-reads-a-formancy-forms-submissions-against-the-exact-version-that-collected-them-as-the-host-hands-them-over.md)).
So a space, an `@`, a `/`, a `:`, a letter beyond
ASCII or a 129th character is refused, and with them a full name or an
email address; a single word, a personal number or any 64 hex digits as a
hash fits, and the syntax cannot tell it from an identifier. A key a
source's shape does not name, more submissions than the detail rows given
(or than one where none are), a submission named twice, a Formancy Data
source naming no form, a form for a dataset the report does not declare
or none for one it does, and a provider the runtime does not know are
each refused, as `invalid-source`, never naming the value or the key. Its
syntax is checked, not its truth: that the host read what it names is the
provider's word, as its completeness is. Data that names no source is
read as before, and its manifest has none. A formancy form's source names
the `locale` its labels were read in, where that is not the report's own,
held to the syntax a report's locale is (report-spec's `isLocale`): see
[A report in several languages](#a-report-in-several-languages).

## A report in several languages

A report may write its own words in each language its `translations`
declare, and a render names the one it prints in with `locale`
([0063](../../docs/decisions/0063-a-reports-own-words-are-written-in-each-language-it-declares-and-a-render-names-the-one-it-prints-in.md)):

```ts
const french = resolveReport(report, data, { mode: 'final', creationDate: '2026-10-15T08:00:00Z', locale: 'fr-CH' })
```

- **A declared locale, exactly.** The report's own `locale` or one its
  translations declare; any other is refused as `undeclared-locale`, a
  near one among them: `fr-FR` is not `fr-CH`, and `fr` is neither. A
  render that names none prints in the report's own, and one that names
  the report's own prints the same document as one that names none.
- **The report written in it.** What every stage reads is report-spec's
  `reportIn`: each word and each expression that prints words in that
  language, `locale` the render's, so that its values are formatted, its
  rows, groups and a chart's categories ordered, in it, and a QR-bill's
  headings in its language where SIX has headings in it. No stage of the
  runtime has a language step of its own.
- **An error refuses its own language.** Of report-core's diagnostics, an
  error that names a language -- a word missing in it, `word-missing`, a
  translated expression that would print another thing -- refuses a
  render in that language alone; one that names none refuses every
  render. A report whose French lacks a word prints in German as the same
  report without translations does. A word is never printed in another
  language than the one a render names.
- **The manifest** names the template's hash, translations and all, and
  the locale the render printed in.
- **A form's labels in it.** Data read from a formancy form whose labels
  were read in another locale than the render's is refused as
  `labels-locale-differs`: a source that names no locale was read in the
  report's own, so submissions read once in German are refused in a French
  render rather than print German labels in it. A report's other data, a
  parameter's value among it, prints as the host hands it over, in
  whatever language the host chose.

The runtime's own words -- a preview's label, an XRechnung copy's label and
paragraph, a boolean's `true` and `false` -- are English in every
language. The one exception is the label of a copy of an e-invoice, which
is written in the language the render prints in, or refused
([0077](../../docs/decisions/0077-a-report-that-carries-an-e-invoice-is-written-into-a-word-file-as-the-copy-the-runtime-labels-on-every-page.md)). A translation's locale the engine's `Intl` cannot write is
refused as `unsupported-locale`, at the translation that declares it.

## Several tables

A report may hold several tables over its detail rows
([0062](../../docs/decisions/0062-a-report-holds-several-tables-over-its-detail-rows-each-printing-and-totalling-the-rows-its-condition-selects.md)), and each prints the rows its own condition selects:

- **Its condition**, `rowsWhen`, is read once a detail row, in the row's
  scope and the data's order, before anything is ordered, each reading
  within the render's step budget; a table without one has every row.
  One that fails for a row refuses the render (`evaluation`), naming the
  row by its index in the data. A preview whose data lacks a field it
  reads leaves the row out of that table, warned once for the field.
- **Its order and groups** are `sort-group.ts`'s, over the rows it
  selected, each kept at its index in the data, so an error names the row
  the provider gave and a total reads the right row's value.
- **Its totals** are the declared aggregates over those rows, by the
  function a group's are, `Totals.over`, rounded once, read as
  `table.<id>` in its total rows and its group's header and footer. A
  table without a condition is handed the report's totals themselves, so
  `table.net` and `totals.net` are one value there, and a report without
  conditions resolves to the document it did. `totals` is every detail
  row's everywhere, under such a table as in the summary, a payment code,
  the e-invoice and a chart.
- **A table that selects no row** prints its empty text, and its total
  rows beneath it, a count and a sum of nothing 0 and the rest nothing.

The document is unchanged: a table is the rows it prints, and the
renderer draws any number of them.

## A QR-bill

A report's payment part resolves to the document's `paymentPart`
([0022](../../docs/decisions/0022-a-report-carries-one-swiss-qr-bill-at-the-foot-of-its-last-page.md)): the
Swiss QR Code's payload, in the order of SIX's Table 8, and every text its
slip prints -- the headings in its language, the account, the reference
and the amount grouped as SIX prints them, the addresses line by line. The
rules a text is held to are report-spec's, the same functions its
validator applies to a literal. An amount is a decimal, or null for the
payer to fill in, and is never rounded: one with a third decimal is
refused. The bill has no "do not use for payment" variant and no
alternative procedure, and its ultimate creditor is empty, as SIX keeps it
for later use.

## An EPC QR code

An `epcQrCode` component resolves to an `epcQrCode` block
([0025](../../docs/decisions/0025-a-report-prints-an-epc-qr-code-held-to-the-epc-rules-beside-the-qr-bill.md)): its id, its
square, Austria's caption when the template asks for it, and the payload
of EPC069-12 version 3.1, section 2.2 -- `BCD`, the version, character set
`1` for UTF-8, `SCT`, then the BIC, the name, the IBAN, the amount in euro,
the purpose, the reference, the text and the information, each on its own
line, every element up to the last the code holds a line, empty when it is
unused, and nothing after the last. A code with a BIC is version `001`, as
the EPC's first example is: version 3.1 of the guidelines keeps both
versions, and a code with a BIC is what `001` asks for. One without is
`002`, the version that lets the BIC be left empty. The EPC's first
example is written byte for byte; its second, which is in ISO 8859-1, is
written in UTF-8: character set `1` where the example has
`2`, and one byte longer for its ç. No other character set is written.

Every text is read as a paragraph with the same runs prints it, and held to
report-spec's rules, the same functions its validator applies to a
literal: the IBAN's spaces are dropped and its letters made capitals, and
it must be of a country of SEPA, of that country's length, its check
digits right, and no QR-IBAN; the BIC, when there is one, a BIC of the
account's country, and required for an account outside the EEA; the
reference a creditor reference (ISO 11649), checked as a QR-bill's is and
written in capitals. Which texts are optional, and what a refusal calls
each, is report-spec's `EPC_TEXT_FIELDS`. An optional text the data gives
empty, blank or null is an element the code leaves unused, in a final
render as in a preview: a nullable field's null is how data says "none".
A null among runs that print something is refused, as a text cut short. The amount is a decimal,
or null for the payer to fill in, written as short as it can be --
`EUR12.3`, `EUR45` -- from 0.01 to 999999999.99, and never rounded: one
with a third decimal is refused. The whole payload is at most 331 bytes in
UTF-8, counted in bytes, not in characters.

## A code's symbol

What a QR code, an EPC QR code and a QR-bill's Swiss QR Code are drawn
from, and what each is refused by, is decided here once, for every
engine
([0074](../../docs/decisions/0074-a-qr-code-and-an-epc-qr-code-are-written-into-a-word-file-and-what-refuses-a-code-stands-below-both-engines.md)).
The document carries a code's text; an engine asks for its symbol when it
checks the document, once, and draws what it is handed:

```ts
import { epcSymbol, qrSymbol, swissSymbol } from '@formancy/report-runtime'

qrSymbol(code, width) // a `qrCode` block's symbol where it stands `width` points wide
epcSymbol(code, width) // an `epcQrCode` block's
swissSymbol(payload) // a QR-bill's Swiss QR Code's
```

Each returns a `QrSymbol`, the rows of its modules without a quiet zone,
or throws the `RenderRefusal` an engine refuses the document with, naming
the code by its id and never quoting what it holds. The text is encoded by
[uqr](https://github.com/unjs/uqr) 0.1.3, this package's one dependency
that is not formancy's: as UTF-8 in byte mode, or in the denser modes for
digits and capitals, in the smallest version that holds it at its level,
which is never raised.

- **A QR code** ([0020](../../docs/decisions/0020-a-qr-code-is-drawn-from-its-own-matrix-and-refused-where-it-may-not-scan.md)) is refused as `unsupported` where its size is
  no positive number, its level none of L, M, Q and H, its text no
  string or half of a surrogate pair, or its text a payment's payload,
  which a document the runtime resolved never holds (0099); and as `content-too-large` where it
  is wider than where it stands, holds more than `QR_MAX_CHARACTERS`
  characters, 7089, refused before it is encoded, or more bytes than a
  version holds at its level, or would have modules finer than
  `QR_MIN_MODULE`, 0.4 mm, in its square with its `QR_QUIET_ZONE` of four
  modules a side.
- **An EPC QR code** ([0025](../../docs/decisions/0025-a-report-prints-an-epc-qr-code-held-to-the-epc-rules-beside-the-qr-bill.md)) is encoded at level M, in version 13 at
  the most, and held to the same square and, without a caption, the same
  floor; with Austria's caption, to the squares report-spec's
  `epcCaptionBreak` prints one in, before it is encoded, and at the least
  version whose modules are the PSA's (`epcLeastVersion`), to that
  version's modules after.
- **A Swiss QR Code** ([0022](../../docs/decisions/0022-a-report-carries-one-swiss-qr-bill-at-the-foot-of-its-last-page.md)) is encoded at level M, in version 25 at
  the most, and refused past `SWISS_QR_MAX_CHARACTERS`, 997, naming the
  payment part. SIX prints it at 46 mm whatever its version, so it is
  held to no floor.

`qrSymbolVersion(symbol)` is the version a symbol is. Whether a page is
tall enough for a code is an engine's to say: the PDF renderer measures
its body, and the Word writer its printable area. Resolving a report
calls none of these: a report whose code is too long for its square
resolves, and is refused where it is drawn or written.

## A QR-bill's slip

What refuses a QR-bill before an engine lays its slip out, and where SIX
puts each part of the slip, stand here too, below every engine
([0075](../../docs/decisions/0075-a-qr-bills-slip-is-written-into-a-word-file-on-a-page-of-its-own-and-every-line-of-it-is-shown-to-fit.md)):
the PDF renderer draws the slip at the foot of the last page and the
Word writer on a page of the file's own, from one set of numbers, and
both refuse the same bills in the same words.

`checkQrBill(bill, page, undrawn)` returns the bill with its Swiss QR
Code's symbol, encoded once, or throws the `RenderRefusal` an engine
refuses the document with, naming `paymentPart` and the field and never
quoting a value: a kind nobody knows, a page that is not A4 upright or
whose top margin reaches into the slip (`refuseBillPage`, report-spec's
`qrBillPageBreak`), text that is not text, a value longer than any SIX
allows, an address of other than two or three lines, more than two lines
of additional information, a currency that is none of
`QR_BILL_CURRENCIES`, and an amount not written as a slip prints one or
past SIX's range. `undrawn` is the one thing an engine says itself, since
only it knows the face it draws in: for a text and the face it prints in
(`BillFace`, each heading's in `BILL_HEADING_FACES`), the rest of the
sentence that says what its face does not draw, or nothing.

`SLIP_RECEIPT` and `SLIP_PAYMENT_PART` are the two parts as SIX's style
guide lays them out, in points from the slip's top left: where the
title, the information and the amount section stand, the sizes of
headings and values and the pitch of their lines, and the blank fields.
`slipBlocks(bill, part)` is a part's information in SIX's order, each
heading over its values or over a blank field. Beside them stand
`SLIP_RECEIPT_WIDTH`, `SLIP_CODE`, `SLIP_ACCEPTANCE`, `SLIP_INSTRUCTION`,
`SLIP_SEPARATION`, `SLIP_CORNER`, `SLIP_FIELD_GAP` and `SLIP_TITLE`, and
the code's `SWISS_CODE_SIZE`, 46 mm, and `SWISS_CROSS`. Resolving a
report calls none of these.

## An address in an envelope's window

`addressWindow(document)` is the row of a resolved document whose address is
read through an envelope's window, for an engine to put it there: its place in
the body, which of its columns the window shows, what stands over it without
the white right over it, and, in points from the top of the paper, where it
begins, where its address ends at the latest and what follows it begins at the
earliest. `label` is the runtime's own paragraph at the top of page 1, a
preview's or a copy's, for which no engine refuses a page. A document without
such a row gives nothing; one no engine places, a second one, one inside
another block or on another page than an A4 in portrait, is refused as
`unsupported`. The measures are report-spec's `ENVELOPE_WINDOW`, handed on
([0141](../../docs/decisions/0141-an-address-stands-in-an-envelopes-window-whatever-is-over-it-chosen-by-its-side-and-by-no-millimetre.md)).

## An e-invoice

A report's `eInvoice` (report-spec's, [0027](../../docs/decisions/0027-a-report-carries-one-en-16931-invoice-written-from-the-values-its-page-prints.md)) resolves, in a final render, to the
document's `eInvoice`, an `EInvoiceFile` of its kind:

- **A Factur-X file** (`FacturXFile`, `kind: 'facturX'`): the CII XML of a
  Factur-X 1.09.2 / ZUGFeRD 2.5.2 invoice in the EN 16931 profile, and what
  the renderer embeds it as, `fileName`, `relationship` and
  `conformanceLevel`, report-spec's `FACTUR_X` and `FACTUR_X_PROFILES` [S].
- **An XRechnung's file** (`XRechnungFile`, `kind: 'xrechnung'`,
  [0038](../../docs/decisions/0038-a-reports-e-invoice-may-be-an-xrechnung-3-0-whose-xml-a-host-takes-and-whose-pdf-is-its-labelled-copy.md)):
  the CII XML of an XRechnung 3.0, the invoice itself, which a host takes
  from the document and sends -- to a portal, by email or over Peppol, as
  the buyer asks; nothing here sends it -- with its `syntax`, `'cii'`, its
  `guideline`, BT-24, and its `version`, report-spec's `XRECHNUNG`. Its XML
  is the very XML a Factur-X invoice of the same terms is, BT-24 apart: one
  writer. Every page of the document is headed `XRECHNUNG_COPY_LABEL`,
  since a PDF drawn of it is a copy, in the paragraph the runtime exports
  frozen as `XRECHNUNG_COPY_PARAGRAPH`, small, bold and red; the renderer
  draws the document as a plain PDF that embeds nothing, and refuses one
  whose page header, or page 1's own header where it has one, does not
  open with that paragraph, style and all.

```ts
const resolution = resolveReport(xrechnung, data, { mode: 'final', creationDate })
if (resolution.ok && resolution.document.eInvoice?.kind === 'xrechnung') send(resolution.document.eInvoice.xml)
```

- **The lines are the table's.** Each row of the table the e-invoice names
  is a line. The four columns it names -- the item, the quantity, the net
  price and the net amount -- are read once for every row, before the
  totals, and the table prints the value kept, so the page and the XML read
  one evaluation of each line, in the order the table prints them. The
  line's identifier, unit and VAT category are read from each row. A net
  amount is refused unless it is its quantity times its net price, rounded
  once to the cent, as EN 16931 defines it and Mustang recomputes it; a
  line identifier unless no earlier line has it; and a quantity or a net
  price that its column's format prints at fewer places than it has.
- **The totals are computed once, here** (`e-invoice-totals.ts`), in
  `Decimal`: the sum of the lines, each category's basis, its tax -- the
  basis times the rate over 100, rounded once to two places, half away from
  zero, per category and never per line -- the VAT, the total with it, and
  the amount due: the total less what was paid. The page reads them as
  `invoice`, `vatBasis` and `vatAmount`, the very values the XML is written
  from; a category no line is in is null, and has no breakdown in the XML.
- **Every text is held to EN 16931's rules**, report-spec's functions, the
  ones its validator applies to a literal, once the data has resolved it:
  a code from its closed list, a VAT identifier's prefix, an IBAN and a
  BIC, a day on the calendar, a net price not below zero, a net amount of
  whole cents, never rounded, a category the invoice declares, a character
  XML can hold, and no white space a token collapses in an identifier or a
  code the XML writes as one, and a contact's telephone number and email
  address to XRechnung's shapes, and an electronic address under 0204 to a
  Leitweg-ID's shape and check digits. An XRechnung's texts are held to its
  kind's rules: each term XRechnung needs is needed, the contact's three
  among them, and its payment terms hold no line led by `#`, which
  XRechnung reads as its Skonto syntax. An optional text that prints nothing is
  left out -- the business process, an electronic address with its scheme,
  and the contact whole where it has none of its three, though a contact
  given in part is refused at each term it lacks, since a contact gives
  all three or none
  ([0037](../../docs/decisions/0037-an-e-invoice-may-name-electronic-addresses-the-sellers-contact-and-its-business-process-none-needed-for-german-b2b.md)); a needed one is
  refused by the rule that needs it; one that prints something around a
  null is refused as cut short. What only the whole says -- the seller's
  and the buyer's identifiers, the time of supply, an exempt category's
  reason -- is said of the categories the lines are in.
- **A payment code printed with it** -- the QR-bill, an EPC QR code -- asks
  for the amount due, or leaves the amount to the payer, and to be paid to
  the e-invoice's account, compared by value once both have resolved.
- **The XML** is written one way (`xml.ts`, `cii.ts`, `cii-parties.ts`):
  its declaration, no byte order mark, a line feed after each line, two
  spaces a level, each element in the profile XSD's order at the path
  CEN's binding gives its term, amounts at two places from their own
  digits, dates as format 102. Text is escaped, a carriage return as a
  reference so that a parser gives it back; a character XML 1.0 cannot hold
  is refused where it is read. The same report and data are the same
  bytes.
- **A copy, where a host asks for one**
  ([0077](../../docs/decisions/0077-a-report-that-carries-an-e-invoice-is-written-into-a-word-file-as-the-copy-the-runtime-labels-on-every-page.md)).
  `resolveReport(report, data, { mode: 'final', eInvoice: 'copy' })`
  resolves the same final render as its copy: the page header, and page
  1's own where the report has one, each open with the copy's label, the
  manifest says `eInvoice: 'copy'`, and the document carries no
  `eInvoice`, so nothing can embed or send an invoice from it. It is
  what a Word file is written of. The terms are held and the XML written
  as for the invoice, then dropped, so a copy is refused wherever the
  invoice is. The label says that the page is a copy, what the invoice
  is -- the PDF that embeds its XML, of a Factur-X, or its XML, of an
  XRechnung, whose copy carries this label in the place of
  `XRECHNUNG_COPY_LABEL` -- and that this document is not it, in the
  language of the render's locale: `E_INVOICE_COPY_LABELS`, written in
  `E_INVOICE_COPY_LANGUAGES`, German, English, Spanish, French, Italian
  and Dutch, four of which no native speaker has read.
  `eInvoiceCopyParagraph(kind, locale)` is the paragraph as the runtime
  writes it, frozen, and `readCopyLabel(header)` says which label a
  header opens with and whether it stands as written, which is how an
  engine knows a copy. Refused, `no-e-invoice-copy`: a copy of a preview,
  which writes no XML to be a copy of; a copy in a language no label is
  written in, at the locale; and any other value of the option. Of a
  report that carries no e-invoice the option says nothing.
- **A preview is not the invoice.** It prints the totals of what it has,
  takes a term it has no value for as one it lacks and holds what the data
  does give to the rules; it writes no XML, warns `e-invoice-preview`, and
  labels every page, `E_INVOICE_PREVIEW_LABEL` where nothing else is
  lacking and `PREVIEW_LABEL` where data is.

At `MAX_DETAIL_ROWS` the XML is large: 100,000 lines of short names wrote
117,280,919 bytes, 1,173 a line, and `resolveReport` took a median of 5.4
seconds, against 2.0 for the same report and rows without the e-invoice;
10,000 lines wrote 11,710,910 bytes in a median of 0.44 seconds, against
0.23 (five runs each, from the built package, Node 24.21.0, an Intel
i9-10900K, 17 October 2026). The e-invoice has no bound of its own yet.

## A chart

A `chart` component resolves to a `chart` block (`Chart`, an `AxisChart`
or a `PieChart`), which holds every word the chart prints and every number
as its exact digits beside its text
([0055](../../docs/decisions/0055-the-runtime-resolves-a-chart-exactly-its-totals-as-every-total-and-every-word-it-prints.md),
[0052](../../docs/decisions/0052-a-report-draws-a-bar-line-or-pie-chart-of-its-detail-rows-each-series-a-total-of-one-field-per-category.md)):

```ts
// A bar chart of sales by region, beside a table grouped by region, in a format of two places:
const chart = resolution.document.body.find((block) => block.kind === 'chart')
if (chart?.kind === 'chart' && chart.chart !== 'pie' && chart.empty === undefined) {
  chart.categories // ['North', 'South', 'No region']: each key in the category's format, the rows without one under nullLabel
  chart.series[0]?.values[0] // { exact: '10.25', text: '10.25' }: a coordinate from exact, the text printed; null where a series has no value
  chart.ticks.map(({ text }) => text) // ['0.00', '5.00', '10.00', '15.00', '20.00', '25.00']: the value axis, fixed
}
```

- **Its categories** are grouped where a table's rows are: sorted by the
  table's own order, the rows without one last, or in the order the data
  first gives each, one key each, so that 1.0 and 1.00 are one category,
  printed with no format as its first row in the data's order spells it.
  The rows without a category are one category under its `nullLabel`. A
  chart with no `nullLabel`, possible only over a field that may not be
  null, prints an empty label in a preview that lacks the field, the data
  check having warned; one with a label prints its label.
- **Each series** is totalled by `totalOf`, the function every aggregate
  and every group's total is, in the decimals report-core's `seriesType`
  gives an aggregate of the same function over the same field: a bar
  prints what the table's group footer of the same rows prints in the same
  format, a declared rounding applied once, and a rounding of an integer
  total refused as `rounding-not-decimal`, as an aggregate's is.
- **The value axis** of a bar or a line chart is one, two or five times a
  power of ten, the finest step that covers every value of every series
  in at most `MAX_TICK_INTERVALS` intervals and no finer than the value
  format prints, found by BigInt division. A bar's axis holds zero, and
  so does a flat line's; any other line's is ticked over its own range.
  An author cannot set either.
- **A pie's share** of each slice is its exact ratio to the sum of its
  slices as they are totalled, rounded once, half away from zero, to
  `SHARE_PLACES` places of a percentage, and printed by the formatter's
  `percent`, which refuses a fraction Intl would round again
  (`percent-rounds-again`), as no share is. Shares need not add up to
  100.0 %, and a legend entry that labels its value reads
  `label: value (share)` in every language. A slice's value prints only
  in its legend entry, and a pie whose values its format cannot print is
  refused though it labels none of them.
- **Nothing to draw** -- no rows, a bar or a line chart with no value, a
  pie whose values are all zero -- is the chart's title and its empty text
  alone, with no axis and no axis title.
- **Its colours** are the chart's own `palette` or `CHART_PALETTE`, a
  series' at its place and a slice's at its category's.

A renderer prints the block's strings and no others, a pie's values only
in its legend, makes a coordinate of a value's `exact`, and formats no
number. This release's renderer does not
draw a chart yet, and refuses one.

## Page 1's own header

A report whose regions hold `firstPageHeader` gives page 1 a header of its
own, which page 1 prints in place of the page header
([0060](../../docs/decisions/0060-a-reports-first-page-may-print-a-header-of-its-own-or-none-in-place-of-the-page-header.md)).
The document carries it as `firstPageHeader`, beside `pageHeader`, present
exactly when the report's is:

- **Lowered as the page header is**, each component to the block it
  prints, a component whose condition does not hold left out; one whose
  every component is hidden is an empty list, page 1 with no header, never
  the page header's blocks: the choice is the report's, not the data's.
- **An empty list is none.** Page 1 prints no header, and its body starts
  at the top margin. A report without the region resolves to a document
  without the key, as it always did.
- **Labelled as the page header is.** A preview's label, an e-invoice
  preview's and an XRechnung's `XRECHNUNG_COPY_PARAGRAPH` head it too,
  each header with a paragraph of its own, so that page 1 says it as every
  page does; page 1's header that is none is the label alone.
- **No page field.** report-spec refuses a page number or count in it,
  since the renderer draws it before the pages are counted; which page
  prints which header is the renderer's to decide, and nothing here
  evaluates anything per page.

## A signing place

A report's `signingPlace` component, where a signer signs or dates
([0071](../../docs/decisions/0071-a-report-marks-where-each-signer-signs-and-dates-and-the-renderer-says-where-each-place-landed-on-the-pdf-it-drew.md)),
resolves to a `signingPlace` block of its own: its id, its mark, its box
and its style, and its caption's runs resolved as a paragraph's of the same
content prints them, in the render's language. Its `signer`, a role, is
named in a final render alone, as an e-invoice's XML is written in a final
render alone: a preview's place is the same block without one, so no
engine reports it as a place to sign. A final render refuses a place
whose caption its values leave printing nothing (`blank-caption`), by
report-spec's `blankText`, white space and default-ignorable code points
alone, which this package hands on to the engines;
a preview prints its rule with nothing under it
([0100](../../docs/decisions/0100-a-signing-places-caption-prints-words-and-one-of-white-space-alone-is-refused-where-it-is-written-and-where-a-final-render-reads-it-so.md)). A place whose condition does not
hold prints nothing. The runtime evaluates nothing per page: where a place
lands is the renderer's, which alone knows the pages. `isFieldKey` is
report-spec's, handed on, so that an engine holds a signer to the rule a
report names it by, never to a copy.

## A run below or above the line

A paragraph's run carries the `baseline` its report's run sets,
`subscript` or `superscript`, a field's, a parameter's, an expression's
and an aggregate's value as literal text's, and a run that sets none
carries no key, so the document of a report that sets none is the one it
was ([0061](../../docs/decisions/0061-a-paragraphs-run-may-be-set-below-or-above-the-line-in-any-character-its-face-draws-and-prints-only-beside-a-run-on-the-line.md)).
A table's cell joins its runs into one string, as before, where
report-spec refuses a baseline. What such a run prints as is the
document's, for any engine:

```ts
import { SHIFTED_RISE, SHIFTED_SIZE } from '@formancy/report-runtime'

SHIFTED_SIZE // 0.58: the run's size, of its paragraph's, in the paragraph's face
SHIFTED_RISE // { superscript: 0.75 * 0.58, subscript: -0.35 * 0.58 }: its baseline's move, of the paragraph's size, up positive
```

They are pdfmake 0.3.11's own figures, 0.435 up and 0.203 down, which
the renderer has pdfmake draw and the corpus reads a PDF by: a renderer
that drew another fails there. `BASELINE_SHIFTS` and `BaselineShift` are
report-spec's, handed on, so that the format and the document name a
shift alike.

## What else is exported

Each stage is exported for a host or a tool that needs one alone:
`checkReport`, `checkData`, `checkParameters`, `readValue`,
`isSubmissionId`, `prepareExpressions`, `createFormatter`, `orderTable`
-- given the rows a table's condition selected, as its optional fourth
argument, those alone, each kept at its index in the data (0062) -- and
the decimal arithmetic; the form bridge reads `readValue`,
`MAX_STRING_LENGTH`, `isSubmissionId` and `SUBMISSION_ID_SYNTAX`, the
words a refusal says that rule in, so that it holds an answer and an id
by this package's rules, and says them in its words, rather than a copy
of them (0042). `checkReport(report, locale?)` checks a report for a
render in a locale and hands back both the copy validation read and
`printed`, that copy written in the locale; `checkData` checks data
against the printed copy, told the report's own locale by
`reportLocale` (0063). The document's types, `RenderRefusal` and `REFUSAL_CODES` are
the renderer's contract, declared here so that no engine defines them; a
chart's among them, and `MAX_CHART_CATEGORIES`, `MAX_TICK_INTERVALS` and
`SHARE_PLACES`, the runtime's bounds on a chart, which a host that tells an
author of them reads rather than copies (0055), with report-spec's
`MAX_CHART_SERIES` beside them, which the renderer holds a chart's block to;
and `MAX_KEEP_WITH_ROWS`, report-spec's bound on the rows a group header
row keeps, is handed on for an engine to hold that row to (0059).
What report-spec decides of a QR-bill that an engine needs to draw its
slip is handed on as report-spec's own objects: `QR_BILL_SIZE` and
`QR_BILL_TOP`, the slip's size and place; `qrBillPageBreak` and its type
`QrBillPageBreak`, the page it is printed on; `QR_BILL_CURRENCIES`;
`checkQrBillAmount`, the amounts a bill pays; and
`MAX_QR_BILL_ADDITIONAL_INFORMATION`, the longest value SIX allows. So is
`REGION_LEFT_OFF`, with its types `LeftOffPage` and `LeftOffBy`, the page
each page region is left off and what of a report leaves it off there,
which the renderer draws the regions by and report-core reads a
component's pages by (0095). So is
what report-spec decides of how an EPC QR code is printed:
`EPC_MAX_BYTES` and `EPC_MAX_VERSION`, the most bytes and the largest
version the EPC allows; `qrSymbolModules`
and `epcModule`, the modules a symbol has and the side of one in a square;
and `EPC_FRAME`, `EPC_CAPTION`, `EPC_CAPTION_MODULE`, `epcLeastVersion`
and `epcCaptionBreak`, Austria's frame and caption, the modules' widths
they are printed at and the least version that prints them. And of how an
e-invoice is embedded: `FACTUR_X`, the file's name and media type and the
XMP's namespace, prefix, document type and version, and
`FACTUR_X_PROFILES`, each profile's specification identifier,
conformance level and relationship [S]; and of what an XRechnung's file
says it is: `XRECHNUNG` and `XRECHNUNG_VERSIONS`, each version's
specification identifier, release and syntax (0038). And of an SVG asset
([0030](../../docs/decisions/0030-an-image-asset-may-be-an-svg-of-drawing-elements-alone-cleaned-once-and-refused-at-print-in-any-other-form.md)):
`checkSvg`, which accepts only the drawing `cleanSvg` writes and says what
it costs to draw and how far the numbers the converter writes for it reach
(`SvgExtent`); `cleanSvg` itself, for a host that approves assets beside
its render code; `SVG_REFUSAL_CODES`; `SVG_ELEMENTS`, the elements an
approved drawing is written with, which an engine's own guard is held to;
`MAX_SVG_BYTES`; `MAX_SVG_SEGMENTS` and `MAX_SVG_GROUPS`, what a page
may cost a reader to paint; and `MAX_SVG_COORDINATE` and `MAX_SVG_DEPTH`,
from which an engine derives how far its arithmetic may stray from that
extent. And of an image's bytes, where a builder reads them when a person
adds an image (0033): `MAX_ASSET_BYTES`, the most an asset may have, which
this package held before and report-spec holds now, exported under the same
name; `MAX_ASSET_SIDE`, the most pixels a side of a PNG or a JPEG;
`sniffImage`, what bytes are by their first bytes; and `imageHeader` with
`IMAGE_REFUSAL_CODES`, a PNG's or a JPEG's structure, read whole but for a
PNG's image data, which an engine inflates itself. And of a font's bytes
([0040](../../docs/decisions/0040-a-font-is-read-by-report-specs-own-reader-which-says-what-it-may-be-embedded-as-and-which-characters-it-draws.md)):
`readFont`, a font read whole or refused, for a host that approves fonts
beside its render code; `characterMap`, the characters a face maps as
fontkit maps them, which an engine reads its own faces with;
`FONT_REFUSAL_CODES`, `FONT_FORMATS` and `FONT_EMBEDDING_REFUSALS`; and
`MAX_FONT_BYTES` and `MAX_FONT_CHARACTERS`; `MIN_FONT_LINE` and
`MAX_FONT_LINE`, the line in ems a face may lay out, and `MIN_FONT_SIZE` and
`MAX_FONT_SIZE`, the sizes a report's text is set at, which an engine's page
bound counts a line by; and `PRINTED_BLOCKS`,
`BIDI_CONTROLS` and `refusedCharacter`, the characters a report prints,
Latin, Greek and Cyrillic and what is written with them (0043). An engine
depends on the runtime alone, and draws and refuses by the one decision the
editor refuses by.

A report that **maps** a font token to a host's font resolves to the bytes
the engine embeds ([0043](../../docs/decisions/0043-a-report-maps-its-font-tokens-to-fonts-the-host-approved-pinned-by-digest-and-the-renderer-embeds-them.md)):
`resolveReport` asks the host's lookup -- the image resolver, widened and
renamed `AssetResolver`, with `ImageResolver` kept as an alias -- for each
face by id and digest, reads its bytes with `readFont` before it hands them
on, and refuses the render where a mapped face cannot be had, is past
`MAX_FONT_BYTES`, which it holds before it copies the bytes, or the reader
refuses it, in a preview too. `ResolvedDocument.fonts` holds each token's
faces, bytes and all.

## What it does not do

- **Fetch anything.** The data and the asset bytes are the host's to hand
  over; the runtime reads no database and follows no address.
- **Check an image's digest.** The host's lookup is trusted to return the
  bytes the digest pins. Not for want of a hash: a pure SHA-256,
  `@noble/hashes`', reaches the runtime through `@formancy/spec`, and
  report-spec's `assetDigest` names an added image by it; checking
  digests changes what every host's resolver must satisfy, and is a
  decision of its own
  ([0030](../../docs/decisions/0030-an-image-asset-may-be-an-svg-of-drawing-elements-alone-cleaned-once-and-refused-at-print-in-any-other-form.md)).
  So what prints of an SVG is in the approved form, and that it is the
  approved drawing is the host's to keep.
- **Format with one engine's results everywhere.** Grouping marks, month
  names and currency symbols are the engine's ICU's, so the same report can
  print differently on two engines: an fr-CH amount groups its thousands
  with an apostrophe under Node and with a no-break space in Chromium,
  whose ICU writes the narrow one (0092).
- **Embed an e-invoice, make a PDF/A, or send an XRechnung.** It writes a
  Factur-X invoice's XML and names the file; the engine embeds it, changed
  in nothing, in the PDF/A-3b it draws
  ([0031](../../docs/decisions/0031-an-e-invoice-is-drawn-as-a-pdf-a-3b-that-embeds-its-xml.md)).
  An XRechnung's XML no engine embeds: the host takes it from the
  document and sends it, and nothing here sends it (0038).
- **Encode a QR code.** It hands the engine the text a QR code's content
  prints, formatted as a paragraph with the same content prints it, and a
  QR-bill's and an EPC QR code's payloads; the engine encodes and draws
  them, lays the slip out, and frames and captions the EPC QR code.
- **Compile once per render.** Each expression is compiled twice: once by
  `diagnose`, once to evaluate.

Source-available, not open source: see [`LICENSE.md`](../../LICENSE.md).
