# @formancy/report-spec

The Formancy Report definition: what a report template is, whether a document
is a valid one, and the hash that names it. No framework, no PDF engine, no
Node. Why a report is a document of its own, and what it holds, is decision
[0007](../../docs/decisions/0007-a-report-definition-is-its-own-versioned-document.md).

## Validate

```ts
import { validateReport } from '@formancy/report-spec'

const outcome = validateReport(JSON.parse(text))
if (!outcome.valid) {
  for (const error of outcome.errors) {
    // error.code is stable ('unknown-field', 'misplaced-detail-field', ...),
    // error.path a JSON Pointer, error.componentId the component it is in.
    console.warn(`${error.path}: ${error.message}`)
  }
} else {
  render(outcome.report) // a ReportDefinition, read once, sharing nothing with the input
}
```

`validateReport` takes anything and never throws. It refuses:

- a formancy form, named as one, and a report of another version;
- anything a shape does not have, and every reference to something the
  report does not declare;
- a value standing where it has none: a detail field outside the table's
  cells, a page number outside the page header and footer -- in the first
  page's own header too, which is drawn before pages are counted -- or
  anywhere in a QR code, an EPC QR code or a QR-bill, whose content is
  resolved before there are pages; and a run set below or above the line
  anywhere but in a text's paragraph (`misplaced-baseline`): see
  [A run below or above the line](#a-run-below-or-above-the-line);
- more than `MAX_TABLES` tables, counted in every region and container,
  the one past the bound refused at its own path (`too-many`); a
  table's own total, `over: 'table'`, outside its total rows and its
  group's header and footer (`misplaced-table-aggregate`); and, in a
  report that is an e-invoice, a second table (`second-detail-table`)
  or a condition on its lines' table (`invalid-e-invoice`): see
  [Several tables](#several-tables);
- a QR code of no runs, which would encode nothing;
- a QR code whose written runs before its first value open as a
  payment's payload (`payment-in-qr-code`): a first line that is `BCD`,
  an EPC QR code's service tag, or `SPC`, a QR-bill's QR type, after
  white space, what prints as nothing and lines of nothing, in any case,
  a payload or not, and ended by any line end a common line reader
  takes -- the standards' line feed, or carriage return and line
  feed, among them -- which `paymentHeader` finds -- a
  payment a banking app pays from that no rule of the EPC's or SIX's
  held; the EPC QR code and the QR-bill are what print one
  ([0099](../../docs/decisions/0099-a-plain-qr-code-refuses-content-that-opens-as-a-payment-codes-payload-as-the-standards-write-it-and-common-line-readers-take-it.md));
- a fixed size the page cannot hold, a QR code's and an EPC QR code's
  square measured against `squareRoom`;
- a payment part on a page other than A4 in portrait, or whose top margin
  reaches past the slip's top (`QR_BILL_TOP`, 544.25 pt), refused as
  `payment-part-page` on `/page` or `/page/margins/top`; and a text of its
  QR-bill, written in literal runs, that SIX's rules refuse, or one that
  reads data whose literal runs alone already pass its length or, with
  the billing information, the 140 characters the two share
  (`invalid-qr-bill`);
- an EPC QR code that the EPC's rules refuse where it is written
  (`invalid-epc-qr-code`): a literal text that breaks its rule, a name, a
  text or information that reads data whose literal runs alone already
  pass its length, a reference and a text together, a BIC its IBAN does not go with or none where one is
  needed, literal texts already past 331 bytes, or, with Austria's caption,
  a size in which no version prints the modules the PSA allows with a
  symbol as tall as the caption beside it;
- an e-invoice that EN 16931's rules, or this version's narrower ones,
  refuse where it is written (`invalid-e-invoice`), each refusal naming the
  business term and the rule: a literal text, code or rate that breaks its
  rule; parties, a time of supply, a period or VAT categories that cannot
  make a valid invoice; lines that are not what the table over the detail
  dataset prints; a QR-bill or an EPC QR code that asks to be paid to
  another account, or a QR-bill in another currency; or a title holding
  `&`, `<` or `>`;
- a chart that is no chart of the detail rows -- a category that is not a
  detail field of text, a date or a number, or that may be null and has no
  label for its rows without one, and a series that totals what is not a
  number -- or that would draw what no reader could use (`invalid-chart`):
  see [A chart](#a-chart);
- a dataset read from a formancy form's submissions
  ([0042](../../docs/decisions/0042-a-report-reads-a-formancy-forms-submissions-against-the-exact-version-that-collected-them-as-the-host-hands-them-over.md))
  that is not read whole -- a field of it that says nowhere it is read, or
  one dataset read from a form beside one that is not
  (`incomplete-form-binding`) -- or that reads what it is not: the header
  rows, the detail one record, or a header beside a detail of one row per
  submission (`misplaced-form-binding`); a data path or a repeater that is
  not field keys joined by dots, at most `MAX_FORM_PATH_KEYS` of them, or
  an empty member (`invalid-form-path`); a field that says how a
  choice prints but is no string (`binding-type-mismatch`); and an
  override for a form version that says both a path and nothing, or
  neither, or prints nothing of a field that may not be null
  (`invalid-form-override`).

**Read from a form.** A dataset contract may say what of a formancy
form's submissions it reads, and each of its fields where:

```ts
{ id: 'visit', form: { kind: 'submission' }, fields: [{ id: 'inspector', type: 'string', label: 'Inspector', nullable: true, form: { path: 'inspector.name' } }] }
{ id: 'findings', form: { kind: 'repeater', repeater: 'findings' }, fields: [{ id: 'severity', type: 'string', label: 'Severity', nullable: true, form: { path: 'severity', read: 'value' } }] }
```

A path is in the dataset's scope, the submission's or a repeater row's; a
`member` names a matrix row or an option of ticked boxes; a choice prints
its label, or its stored value with `read: 'value'`. The label has no
spelling of its own, and `read: 'label'` is refused, so that one binding
has one hash. The binding names no form, and is part of the report's hash. Whether a version of a
form holds a field there is `@formancy/report-forms`' to say, per render;
`isFormPath` is the syntax a path is held to.

**Overridden per version.** A review of a form version
([0048](../../docs/decisions/0048-a-form-version-that-removes-moves-or-retypes-a-field-a-report-reads-blocks-that-reports-submissions-of-it-until-reviewed-anything-else-prints.md))
writes what it decided on the binding, keyed by the version's
`schemaHash`: a field's `overrides` read it at a path in that version,
`{ path }`, or print nothing of it from that version, `{ omit: true }`,
which only a field that may be null takes (`FieldFormOverride`); the
detail's read its rows from a repeater, `{ repeater }`. Every version not
named reads the binding's own path, and an override may read that own
path too: a followed rename names so the version it moved the binding
to. At least one override, at most `MAX_FORM_OVERRIDES`, each key a hash,
and all of them part of the report's hash, in no order.

A message names the field and the rule, and never quotes a payment code's
text. It reports up to `MAX_ERRORS` errors and says when there were more.
It checks structure, and what a payment code's literal texts say, and of
a text that reads data the length its literal runs already hold, which no
value can shorten
([0096](../../docs/decisions/0096-a-payment-codes-text-that-reads-data-is-held-where-it-is-written-to-the-length-its-literal-runs-already-hold.md)):
whether an expression compiles, what a code's data resolves to, and
whether the rendered output fits, are the runtime's and the renderer's
questions.

## Several tables

A report may hold up to `MAX_TABLES` tables over its detail dataset
([0062](../../docs/decisions/0062-a-report-holds-several-tables-over-its-detail-rows-each-printing-and-totalling-the-rows-its-condition-selects.md)), each where a table may stand: in the body and the
summary, and in a section there. Each prints the detail rows its own
`rowsWhen` selects, an expression read once a row in the row's scope,
before anything is ordered; absent, every row. Its sort keys, group,
empty text and totals act on those rows alone:

```ts
{
  id: 'services',
  kind: 'table',
  dataset: 'detail',
  rowsWhen: { cel: 'row.kind == "service"' },
  columns: [/* its own */],
  sort: [{ field: { dataset: 'detail', field: 'amount' }, direction: 'desc' }],
  totals: [{ cells: [{ column: 'amount', value: { kind: 'aggregate', aggregate: 'net', over: 'table' } }] }],
  emptyText: 'No services on this order.',
  repeatHeader: true,
}
```

A table's total rows are read in a scope of their own, `table`
(`VALUE_SCOPES`), which binds what the report's scope binds and
`table`: each declared aggregate over the rows the table prints. A
group's header and footer read `table` too (`EXPRESSION_NAMES`), and an
aggregate run is taken `over: 'table'` (`AGGREGATE_SCOPES`) there and
nowhere else. `totals` is every detail row's wherever it is read. A
report that is an e-invoice holds one table, which selects every row,
since its lines are every detail row. A release that predates it, 0.2.0
among them, refuses a second table as `second-detail-table`, a condition
as `unknown-property` and a total over a table as `not-one-of`.

## A table's group

A table groups the rows it prints by one detail field, one level in
version 0: its `group` names the field (`by`) and its order, a
header of runs read once per group, its style, and the footer rows that
total the group. A group header is kept on its page with the group's first
row; `keepWithRows` states how many of its first rows instead
([0059](../../docs/decisions/0059-a-group-header-is-kept-on-its-page-with-as-many-of-its-groups-first-rows-as-the-report-states-or-as-fit.md)).

```ts
import { MAX_KEEP_WITH_ROWS } from '@formancy/report-spec'

// An order's lines, grouped by delivery:
const group = {
  by: { dataset: 'detail', field: 'delivery' },
  direction: 'asc',
  header: [{ kind: 'field', field: { dataset: 'detail', field: 'delivery' } }],
  keepWithRows: 3,
  footer: [],
} as const
// keepWithRows 0 or 33: out-of-range at /group/keepWithRows. 2.5: not-an-integer. '3': wrong-type.
MAX_KEEP_WITH_ROWS // 32: chosen, not measured
```

- **A whole number from 1 to `MAX_KEEP_WITH_ROWS`**; absent, it is one,
  the rule every group header has had. One written out is accepted, as a
  flag's default is, and hashes apart from the member's absence.
- **The group's own**, so that each level of a later nesting states its
  own; on the table it is `unknown-property`.

What it does not check: whether that many rows fit on a page under the
table's column header, which only the data says. 0059 has the runtime
resolve the count against the group it made, and the renderer keep as many
of them as fit.

## A QR-bill

A report may carry one payment part, `paymentPart`: a Swiss QR-bill, printed
at the foot of its last page
([0022](../../docs/decisions/0022-a-report-carries-one-swiss-qr-bill-at-the-foot-of-its-last-page.md)).
Its texts are runs, as a paragraph's: the account, both parties' structured
addresses, the reference, the message and the billing information. Its
amount is an expression; its language is one of SIX's five, its currency
CHF or EUR.

```ts
import { checkQrBillAccount, checkQrBillAmount, checkQrBillReference, checkQrBillText, emptyReport, QR_BILL_ADDRESS_RULES, QR_BILL_SIZE, QR_BILL_TOP, qrBillPageBreak, qrBillPairing } from '@formancy/report-spec'

checkQrBillAccount('CH44 3199 9123 0008 8901 2') // { ok: true, value: { iban: 'CH4431999123000889012', qrIban: true } }
checkQrBillReference('RF18 5390 0754 7034') // { ok: true, value: { type: 'SCOR', reference: 'RF18539007547034' } }
checkQrBillText('Seldwyla ', QR_BILL_ADDRESS_RULES.town) // { ok: true, value: 'Seldwyla' }
checkQrBillAmount('1191.005') // { ok: false, rule: 'has more than two decimals; ...' }
qrBillPairing('qrIban', 'SCOR', 'CHF') // [{ field: 'reference', rule: 'a QR-IBAN is paid to with a QR reference, ...' }]
QR_BILL_SIZE // { width: 595.28, height: 297.64 }: 210 by 105 mm
QR_BILL_TOP // 544.25: the slip's top, in points down the A4 page
const { page } = emptyReport('invoice', 'Rechnung', 'de-CH') // A4 portrait, 20 mm margins
qrBillPageBreak(page) // undefined: the slip has its room
qrBillPageBreak({ ...page, margins: { ...page.margins, top: 544.26 } }) // { field: 'topMargin', rule: "the top margin reaches 544.26 pt down the page, past the top of the QR-bill's slip at 544.25 pt, ..." }
qrBillPageBreak(page, 500) // the same rule, 500 pt a render measured above the slip counted with the margin: 'the top margin, with the page header ..., reaches 556.69 pt ...'
```

These are the rules of SIX's Swiss Implementation Guidelines for the
QR-bill, version 2.3, and version 2.4's QR-IBAN and QR reference for CHF
only. The validator applies them to a text no data can change, and to a
text that reads data the length its literal runs already hold, measured
as the whole text is; the runtime applies the same functions to what the
data resolves a text to. Around a text, a space, a no-break space, a tab,
a carriage return and a line feed are dropped, by one list in every
engine -- the two blanks SIX allows, and what a form's field or a
spreadsheet's cell leaves at a value's ends -- and any other white space
there is refused by its position. A rule broken is said without the value. `qrBillPageBreak` is the page's rule:
the validator passes the page alone, and the renderer, which reaches it
through the runtime, adds the page header's height and the instruction to
separate above the slip, so a header that reaches into the slip is
refused only by a render, in the same words. What they do not check:

- that a country code is one ISO 3166-1 assigns, beyond two capitals;
- the syntax of the billing information past its leading `//` and the
  two characters that name it;
- a postal code written with its country's prefix, which SIX forbids and
  no pattern tells from a country whose codes begin with letters;
- the code's 997 characters, which only the whole bill has.

`QR_BILL_EXAMPLE_ACCOUNTS` lists the accounts of SIX's examples (IG 2.4,
Annex A), as the code holds them: accounts to test with, which pay no
creditor. `QR_BILL_EXAMPLE` is what a builder starts a bill from, as SIX
prints it: example 3's account and creditor, example 1's debtor, and
example 1's QR reference, which a bill whose account is made a QR-IBAN is
given. report-core warns of a bill that holds any of them, written in the
report
([0039](../../docs/decisions/0039-a-person-selects-a-reports-qr-bill-and-edits-it-field-by-field-in-either-builder.md)).

## An EPC QR code

A component, `epcQrCode`, prints the code a SEPA credit transfer is
initiated from: the European Payments Council's EPC069-12, version 3.1
([0025](../../docs/decisions/0025-a-report-prints-an-epc-qr-code-held-to-the-epc-rules-beside-the-qr-bill.md)).
It stands wherever a QR code may; Austria's PSA asks for the lower edge of
the page, where the author puts it. Its beneficiary, IBAN, BIC, reference,
text and information are runs, as a paragraph's; its amount is an
expression; its purpose is four capital letters; and its `caption`,
`'zahlenMitCode'`, draws Austria's frame and "Zahlen mit Code" inside its
square. A reference and a text are never both given.

```ts
import { checkEpcAmount, checkEpcField, checkEpcIban, checkEpcReference, epcCaptionBreak, epcLeastVersion, epcPairing, epcPayload } from '@formancy/report-spec'

checkEpcIban('de71 1102 2033 0123 4567 89') // { ok: true, value: 'DE71110220330123456789' }
checkEpcIban('FO2000400440116243') // { ok: false, rule: 'is not the IBAN of an account in SEPA: ...' }
checkEpcIban('CH44 3199 9123 0008 8901 2') // { ok: false, rule: 'is a QR-IBAN, which SIX keeps for QR-bills in francs ...' }
checkEpcReference('rf18 5390 0754 7034') // { ok: true, value: 'RF18539007547034' }: the QR-bill's own check, then capitals
checkEpcField('information', ' ') // { ok: false, rule: 'is blank, and an element the code holds has one character at least ...' }
checkEpcAmount('184.60') // { ok: true, value: '184.6' }: as short as it can be written
epcPairing('CH9300762011623852957', null) // [{ field: 'bic', rule: "an account outside the EEA is paid to with its bank's BIC: ..." }]
epcPayload({ bic: 'BHBLDEHHXXX', beneficiary: 'Franz Mustermänn', iban: 'DE71110220330123456789', amount: '12.3', purpose: 'GDDS', reference: 'RF18539007547034' })
// 'BCD\n001\n1\nSCT\nBHBLDEHHXXX\nFranz Mustermänn\n...\nRF18539007547034': the EPC's first sample, byte for byte
epcCaptionBreak(68.05) // 'with the caption, a code needs a square of at least 68.06 pt, and this one is 68.05 pt: ...'
epcLeastVersion(85.04, 'zahlenMitCode') // 8: version 7's modules would be 0.515 mm
```

What the code holds is SCT in euro, in UTF-8, at most 331 bytes, version
002 without a BIC and 001 with one. An IBAN is of a country of SEPA, of
its length and with its check digits right, and no QR-IBAN, which SIX
keeps for QR-bills in francs; a BIC is of a bank in SEPA, of the IBAN's
country -- this module's inference from EPC409-09's territory codes --
and given for an account outside the EEA. Which countries those are, and
each IBAN's length, is one table, recorded from EPC409-09 version 8.0 and,
for the lengths, python-stdnum's copy of release 101 of SWIFT's IBAN
Registry; SWIFT's own file was not read. The IBAN's check digits and the
creditor reference are checked by the QR-bill's own functions, and the
QR-IBAN's range is the QR-bill's; the IBAN and the reference are written
in capitals. An amount is from 0.01 to 999999999.99, never rounded, and
written as the PSA writes one: `EUR45`, `EUR184.6`. A free text holds no
control character or line break, which would end its line of the code.
No text is blank: `checkEpcField` refuses a blank name or IBAN as needed,
and a blank optional text as the text left out, by `EPC_TEXT_FIELDS`, the
one table of the code's texts the validator and the runtime read. A name,
a text or information that reads data is refused where it is written once
its literal runs alone pass its length, unless they are blank in a text
or the information, which a value may leave unused; a name's blanks are
counted, as the EPC trims nothing.
With the caption, `epcModule` and `epcCaptionBreak` hold the modules to
15 to 20 mil and the symbol to at least the caption's length, 51.36 pt in
Liberation Sans at 7 pt, since the caption stands beside it: the validator
refuses a size in which no version does both, which leaves squares of
68.06 to 118.6 pt, and the renderer the version it encodes. A payload too
short for its square is drawn in a larger version of itself, from
`epcLeastVersion`, rather than refused.

What they do not check:

- a purpose code against ISO 20022's list, beyond four capitals;
- that the amount a template binds is in euro: it is a decimal, and has no
  currency;
- that a payer's bank is in the EEA, where a code without a BIC may be
  refused outside it;
- a structured reference other than a creditor reference: a Belgian
  structured communication is refused, and goes in the text;
- the payload's bytes before a render, beyond what the literal texts
  write alone;
- that a bank's app accepts the code, which nothing here can show.

## An account in a report's words

An invoice prints the account it is paid into beside its codes, as a line
of text. `accountsIn(text)` finds every account a text holds the way a
person copying it reads it (0095). `accountText(text)` reads each
character that looks like a Latin letter or a digit as it
(`LOOK_ALIKES`: the Greek, Cyrillic and Latin letters a face draws or a
reader takes as one, and every Latin letter a stroke, a bar, a slash or a
hook sets apart, an eth among them, `MARKED_LATIN`, derived from
Unicode's names), drops every space narrower than a space -- a
six-per-em, a thin and a hair space, which each of Roboto's faces draws
narrower than its own, and a narrow no-break and a medium mathematical
space -- which a reader sees as none, takes the compatibility
decomposition (NFKD) and drops its marks and every format character, a
zero-width space or a soft hyphen, which print nothing a reader sees,
reads the
look-alikes again, writes the text in capitals and reads them once more,
so that an accented look-alike, or a small letter whose capital is one, is
read as the look-alike, and a second reading changes nothing; and drops
everything but A to Z and 0 to 9. Then every run that begins with a
country code the IBAN Registry names, as long as that country's IBANs
(`ibanLength`, SEPA's lengths from `sepa.ts` and the rest's in
`IBAN_LENGTHS_ELSEWHERE`), that holds a digit past its country code, and
whose check digits pass is an account, its characters read where 0 and O,
or 1, I and L, look alike: the country code as letters, the check digits
as digits, and each character after them as itself or as the one it looks
like where what stands beside it in its group calls for one -- a letter as
a digit beside a digit, or in a run of look-alikes a digit is written
in, a digit as a letter beside a letter, and I and L as each other
beside a letter -- the cheapest reading that passes found in one pass
over the run, and a run none of whose characters may be read two ways
read as written. `holdsAccount(text)` is whether a text holds one: it
stops at the first, and answers yes once its table of remainders has
read more runs than `MAX_ACCOUNT_READINGS`, so that a text written to
have nearly every run read so costs it a fraction of a second, where
`accountsIn` takes seconds over it and gives every account all the same.
`celLiteralText(cel)` is what an expression's literals print, its escapes
decoded by `escapedPoints`, the one reading of a CEL escape, which
report-ai holds a model's text by too (0085). `celPrinting(cel)` says,
by the same lexer, whether it prints them `'joined'`, `'chosen'` -- a
conditional, a list or a map, a number, a constant or an operator but
`+` may print one branch without the other, or a literal in another
form -- or `'computed'`, by any call but `string()`, or by a string
with a prefix, `r` or `b`, which CEL prints otherwise than its escapes
read, either of which may print any character; report-core takes a text that prints a choice and holds
a digit, and one that prints anything computed, for one that may hold
an account.

```ts
import { accountsIn, celLiteralText, celPrinting, holdsAccount } from '@formancy/report-spec'

accountsIn('IBANDE89 3704.0044‑0532 0130 00') // ['DE89370400440532013000']
accountsIn('DЕ89 3704 0044 0532 0130 00') // a Cyrillic E: ['DE89370400440532013000']
accountsIn('GB29 NWвK 6016 1331 9268 19') // a small Cyrillic ve, whose capital is a B: ['GB29NWBK60161331926819']
accountsIn('NL44 RAB0 0123 4567 89') // a 0 for the O of the bank's code: ['NL44RABO0123456789']
accountsIn('NL20 INGBOOO1 2345 67') // O for 0 in a run a 1 is written in: ['NL20INGB0001234567']
accountsIn('NL44 RAB\u200a0 0123 4567 89') // a hair space, read as none: ['NL44RABO0123456789']
accountsIn('CH93 ØØ76 2Ø11 6238 5295 7') // slashed zeros: ['CH9300762011623852957']
holdsAccount('Rechnung 2026-0042 vom 12.03.2026') // false
celLiteralText('"\\x44E89 3704" + row.name + " 0044"') // 'DE89 3704 0044'
celPrinting('"Ref. " + string(row.number)') // 'joined'
celPrinting('(header.paid ? "CH93 0076 2011 6238 5295 " : "Ref ") + "7"') // 'chosen'
celPrinting('"CH93 0076 2011 6238 5295 X".substring(0, 25) + "7"') // 'computed'
```

report-core takes a component whose words hold one for a component that
may tell a payer where to pay, so a run of a text's letters and digits
that passes its check digits by chance costs a person a question -- a
sender's line, a street, a town and a VAT number such as DE123456789 run
together, may be read as one. It reads past what separates an account's
groups and the look-alikes it is written with, and no further: it reads
a character as another only where what stands beside it in its group,
or a digit written in its run, calls for one, and takes no run without
a digit, since every
reading more passes a run of words by chance as often; what that leaves
unfound is listed. Not found: an account that is no IBAN, of a country
the registry does not name or at a length it does not give; one written
with no digit past its country code; one written with a letter for a
digit, or a digit for a letter, that nothing beside it or in its run
calls for -- an O for a 0 within a word, a 0 for an O among digits -- a
visible separator inside a group, a middle dot, a hyphen or a space as
wide as a space, among what parts it from what
would call for it; one written with a Latin letter for a digit other
than O, I and L, or with a vertical bar for a 1, which separates in real
text; one an expression computes, or reads from a field or from a
parameter's value a host supplies -- report-core reads each read of a
parameter as its default and as nothing, where its parser places it;
and one split between two of a component's texts,
between two components, or printed by an image.

## An e-invoice

A report may carry one e-invoice, `eInvoice`: an EN 16931 invoice, which the
runtime writes as Factur-X 1.09.2 / ZUGFeRD 2.5.2 CII in the EN 16931 profile
([0027](../../docs/decisions/0027-a-report-carries-one-en-16931-invoice-written-from-the-values-its-page-prints.md)). It is of kind `facturX`, or of kind `xrechnung` (below), a commercial
invoice (380) or a corrected one (384, below), in euro, its VAT categories
standard rated, exempt or reverse-charged, with no allowances or charges: a
discount is a line of negative quantity at a positive price. Its seller, its
buyer, their addresses and its payment instructions are runs, as a
paragraph's, read in the report's scope and written into the XML, so none
holds a page number or count; its dates and its paid amount are
expressions. Its lines are the rows of the table over the detail dataset:
`lines` names that table and the four columns that print each line's name,
quantity, net price and net amount, so the page and the XML read one
evaluation of each line, and reads the line's identifier, unit and VAT
category from each row.

It may name four things a German B2B invoice does not need, and XRechnung
does ([0037](../../docs/decisions/0037-an-e-invoice-may-name-electronic-addresses-the-sellers-contact-and-its-business-process-none-needed-for-german-b2b.md)): its business process (`businessProcess`, BT-23), the
seller's and the buyer's electronic addresses (`electronicAddress`, BT-34
and BT-49, each an identifier and a scheme of `ADDRESS_SCHEMES`), and the
seller's contact (`contact`, BG-6: its name, telephone number and email
address, all three or none). The types are `ElectronicAddress`,
`AddressScheme` and `SellerContact`. An invoice that names none is written
as before, byte for byte.

An e-invoice of type 384 corrects another, which it names in `corrects`: its
number (BT-25), and its issue date (BT-26) where there is one. The two stand
together or not at all (`correctionBreak`). It may state the whole invoice as it
should have been, or the difference alone, in lines of negative quantities. Any
e-invoice may hold one `note` (BT-22), of several lines, in which a final invoice
says what each payment on account was beside their sum, `paid`
([0130](../../docs/decisions/0130-an-e-invoice-may-correct-another-which-it-names-and-holds-one-note-for-what-was-paid-on-account.md)).
Nothing holds a correction to the invoice it names, or adds a note up.

```ts
import { checkAddressScheme, checkCountryCode, checkEInvoiceDecimal, checkEInvoiceText, checkVatIdentifier, checkVatRate, FACTUR_X, FACTUR_X_PROFILES, sellerIdentificationBreaks, vatCategoryBreaks } from '@formancy/report-spec'

checkCountryCode('UK') // { ok: false, rule: "is not a country code of those this release takes, a list narrower than ISO 3166-1's (BR-CL-14)" }
checkVatIdentifier('DE 123 456 789') // { ok: true, value: 'DE123456789' }
checkEInvoiceText('BT-1', ' ') // { ok: false, rule: 'is empty, and an e-invoice needs it (BR-02)' }
checkEInvoiceText('BT-84', 'DE83 0123 4567 0012 3456 78') // { ok: true, value: 'DE83012345670012345678' }: the EPC QR code's account rule
checkEInvoiceDecimal('BT-131', '10.500') // { ok: true, value: '10.50' }
checkEInvoiceDecimal('BT-131', '10.505') // { ok: false, rule: 'is not a whole number of cents, ... (BR-DEC-23)' }: never rounded
checkEInvoiceDecimal('BT-146', '-1') // { ok: false, rule: 'is negative, and a net price never is: ... (BR-27)' }
checkVatRate('S', '19.00') // { ok: true, value: '19' }: compared by value
checkVatRate('S', '0.4') // { ok: false, rule: 'is below 0.5, which BR-CO-17 rounds to 0, ... (BR-CO-17)' }
checkEInvoiceText('BT-37', ' ') // { ok: false, rule: 'is empty, and a German invoice gives the full address ... (§ 14 Abs. 4 Satz 1 Nr. 1 UStG)' }
checkEInvoiceText('BT-1', 'RE-2026  0820') // { ok: false, rule: 'holds white space the XML would not keep: ...' }: a token
checkAddressScheme('0060') // { ok: false, rule: "is not an electronic address scheme of those this release takes, ... (BR-CL-25)" }
checkEInvoiceText('BT-42', 'Zentrale') // { ok: false, rule: "has fewer than three digits, which a telephone number has at least (XRechnung's BR-DE-27)" }
vatCategoryBreaks([{ code: 'S', rate: '19' }, { code: 'S', rate: '19.00' }]) // [{ index: 1, field: 'rate', rule: '... (BR-S-08)' }]
sellerIdentificationBreaks({ vatId: false, taxNumber: true, legalId: false }, ['S']) // ['the seller has neither a VAT identifier (BT-31) nor a legal registration identifier (BT-30), ... (BR-CO-26)']
FACTUR_X_PROFILES.en16931.guideline // 'urn:cen.eu:en16931:2017': BT-24
FACTUR_X.fileName // 'factur-x.xml'
```

`en16931.ts` and the `en16931-*.ts` beside it, one for each kind of term,
hold EN 16931's rules as functions over text, each answering
the value the XML is written with or the rule broken, named by its business
term and its business rule and never by the value. The validator applies
them to a literal; the runtime applies the same functions to what the data
resolves a text to, and names its refusals by the same tables,
`E_INVOICE_TEXTS`, `E_INVOICE_DECIMALS` and `E_INVOICE_DATES`, and
reads which term each text is by where it stands from one table,
`E_INVOICE_TEXT_TERMS`, as each line term names its own; a date
the data resolved is held to a day on the calendar by `checkEInvoiceDate`,
since the editing core types a date term as any text.
`EN16931_RULES` is every rule they name, and the e-invoice gate holds each
to a fatal rule of its pinned schematron. Two things they hold are not
CEN's: the seller's and the buyer's street, post code and city, which
§ 14 Abs. 4 Satz 1 Nr. 1 UStG asks for (`FULL_ADDRESS`), where CEN asks
only the country; and an identifier or a code the XSD types as a token,
which holds no tab, line break, double space or space at either end, since
a schema-aware reader collapses them. The payment account and its BIC are
the EPC QR code's rules. A contact's telephone number and email address
are held to the shapes XRechnung warns of, BR-DE-27 and BR-DE-28, in every
e-invoice: each the pinned schematron's own XPath expression, exported as
`XRECHNUNG_PATTERNS`, its rule id in `XRECHNUNG_RULES`, which the
e-invoice gate holds, with the test that reads each expression, to KoSIT's
XRechnung schematron as it holds `EN16931_RULES` to CEN's. The email
address's expression runs as XPath reads it; the telephone number's three
ASCII digits are counted, which is what its expression asks, since the
expression run as written takes time that grows with the square of a
text's length, and a test holds the count to the expression on every
short text. Both are reached through `checkEInvoiceText('BT-42', …)` and
`('BT-43', …)`. The totals and the VAT breakdown are not here: the
runtime computes them once.

A report that is an e-invoice gives its expressions three names beside
`EXPRESSION_NAMES`'s, and no other report has them (`E_INVOICE_NAMES`):
`invoice`, whose members `INVOICE_TOTALS` names by business term, and
`vatBasis` and `vatAmount`, each declared category's taxable and tax
amount by its id (`VAT_BREAKDOWN`). Whether an expression reads them
where it may is the editing core's to check, as every name is.
`E_INVOICE_LINE_COLUMNS` and `E_INVOICE_LINE_CODES` say which types of
field each term of a line is read from: the validator holds a field to
them, and the editing core an expression.

The codes come from closed lists that someone chose, narrower than CEN's,
and held to CEN's 1.3.17 and the pinned 1.3.16 lists on 17 October 2026:
`UNIT_CODES`, the units of UN/ECE Recommendation 20 a German invoice
counts, times, weighs and measures in; `COUNTRY_CODES`, the
EU's members, the EEA's, Switzerland and the United Kingdom; `VAT_PREFIXES`,
those and Greece's `EL`, which CEN's 1.3.16 takes and its 1.3.17 does not;
and `SCHEME_IDS`, SIREN, SIRET, D-U-N-S and GLN; and, since 0037,
`ADDRESS_SCHEMES`, an electronic address's: an email address, the
Leitweg-ID, France's addressing scheme, a German VAT identifier and a GLN.
A rate is a percentage
below 100 with two decimals at most, and a standard rate 0.5 or more, which
BR-CO-17 would otherwise round to 0. `FACTUR_X` and `FACTUR_X_PROFILES` are
the names the PDF carries -- the file, its relationship and the XMP's values
-- which rest on a transcription of the specification, not on the
specification itself, until the owner's copy is read.

What they do not check:

- that a VAT identifier is one its country issued, past its prefix;
- that a rate is one a country applies, or the right one for a line;
- that an exemption reason says what the law says;
- the amount a payment code asks for, which is an expression: the render
  compares it with the amount due;
- an account, a date or a total read from the data, before a render;
- that an electronic address is of its scheme's form, a GLN's check digit
  among it, but for a Leitweg-ID's under 0204 (below);
- France's rules (BR-FR).

## An XRechnung

An e-invoice of kind `xrechnung` is an XRechnung 3.0, KoSIT's CIUS of EN
16931 a German public buyer asks for, written as CII alone
([0038](../../docs/decisions/0038-a-reports-e-invoice-may-be-an-xrechnung-3-0-whose-xml-a-host-takes-and-whose-pdf-is-its-labelled-copy.md)). It holds
every term a Factur-X invoice does, by the same rules, with `version`, of
`XRECHNUNG_VERSIONS`, where Factur-X has its profile; `XRECHNUNG` names
each version's specification identifier (BT-24), KoSIT's `XR-CIUS-ID`, the
release of KoSIT's it was read from, 3.0.2, and its syntax. The type is
`XRechnungInvoice`, and the terms both kinds hold `EInvoiceTerms`.

It needs what XRechnung's schematron needs past EN 16931, each refused
where it is missing by the fatal rule that needs it (`XRECHNUNG_NEEDS`):
the business process (PEPPOL-EN16931-R001), the buyer's reference, a
public buyer's Leitweg-ID (BR-DE-15), the payment instructions (BR-DE-1),
the seller's contact (BR-DE-2) and both electronic addresses
(PEPPOL-EN16931-R020, -R010); and each of those texts, and the contact's
three (BR-DE-5 to -7), to say something (`XRECHNUNG_TEXT_NEEDS`). Its texts
are held by `E_INVOICE_KIND_TEXTS.xrechnung`, EN 16931's table with those
needed and its payment terms held to BR-DE-18: no line of them may begin
with `#`, which XRechnung reads as a Skonto line of its own syntax, and
this release writes no Skonto (`skontoBreak`). A refusal names the rule as
XRechnung's, `(XRechnung's BR-DE-15)`. The rules no refusal names, since
nothing the format can say breaks them, are in `XRECHNUNG_HELD`, each with
what holds it; the e-invoice gate holds every id of both lists to a rule of
KoSIT's pinned XRechnung schematron, the test of each rule a need names to
the element the runtime writes the term as, and the context and test of
each held rule to the ones its reason was read against, so that one KoSIT
rewrites fails the gate; and `XRECHNUNG`'s guideline and release to the
schematron's `XR-CIUS-ID` and to the release the register pins.

```ts
import { checkEInvoiceText, checkElectronicAddress, leitwegIdBreak, skontoBreak, XRECHNUNG } from '@formancy/report-spec'

XRECHNUNG['3.0'].guideline // 'urn:cen.eu:en16931:2017#compliant#urn:xeinkauf.de:kosit:xrechnung_3.0'
checkEInvoiceText('BT-10', ' ', 'xrechnung') // { ok: false, rule: "is empty, and an XRechnung needs it (XRechnung's BR-DE-15)" }
checkEInvoiceText('BT-10', ' ') // { ok: false, rule: 'is blank: a term the e-invoice does not hold is left out of it' }: a Factur-X invoice may leave it out
skontoBreak('Zahlbar binnen 14 Tagen\n#SKONTO#TAGE=14#PROZENT=2.00#\n') // "hold a line that begins with #, ... (XRechnung's BR-DE-18)"
checkElectronicAddress('BT-49', '0204', '991-33333TEST-34') // { ok: false, rule: "is under 0204, a Leitweg-ID, and has check digits that do not match the rest of it (the Leitweg-ID's check digits, ISO/IEC 7064 MOD 97-10)" }
leitwegIdBreak('991-33333TEST-33') // undefined: KoSIT's own test value
```

**A Leitweg-ID** is checked where scheme `0204` says an electronic address
is one, in an e-invoice of either kind: a coarse address of 2 to 12
digits, a fine address of up to 30 letters and digits where it has one,
and two check digits by ISO/IEC 7064 MOD 97-10, joined by hyphens
(`leitwegIdBreak`). The buyer's reference is not: a business buyer's
XRechnung carries an order number there, and BR-DE-15 asks only that it be
given. Neither validator the gate runs checks a Leitweg-ID's digits; the
format specification could not be read when this was written, so its
shape rests on FeRD's description of it and on KoSIT's test suite, whose
every Leitweg-ID with right digits it takes, and whose three with wrong
digits, which KoSIT's validator takes, it refuses. The expression is
anchored at both ends and its repeats bounded, so a text of any length is
decided within its first 46 characters.

What it does not do:

- **UBL.** CII alone: KoSIT's configuration has UBL scenarios, which a
  second writer of one invoice would need.
- **A Skonto.** XRechnung 3.0's `#SKONTO#` lines are refused, not written;
  a structured discount waits for XRechnung 4.0.
- **XRechnung 4.0**, the extension and CVD scenarios, credit notes (381), and
  anything EN 16931's terms here do not hold.
- That a Leitweg-ID belongs to a buyer, or that a portal takes the file.

## What a part is called

A component's optional `name` is what a person calls that part of the page,
"Validity" or "Customer's address"
([0126](../../docs/decisions/0126-a-part-of-a-report-may-have-a-name-a-person-calls-it-by-which-prints-nowhere.md)).
It is for whoever edits the report: it prints nowhere, no translation owes a
word for it, and `reportHash` covers it. At most `MAX_LABEL_LENGTH` characters,
and refused as `blank-name` where it says nothing. What is one part to a reader
and several texts to the report stands in a named section, which prints nothing
of its own.

## How large all text prints

`page.textPercent` is a whole number from `MIN_TEXT_PERCENT`, 50, to
`MAX_TEXT_PERCENT`, 200: every text prints at so many per cent of the size its
style names, or of its kind's own, `DEFAULT_TEXT_SIZES`, 10 points, 9 in a table
and 8 in a chart
([0147](../../docs/decisions/0147-all-text-of-a-report-prints-at-one-per-cent-of-its-sizes.md)).
Absent, each prints in its own. `printedSize(size, percent)` is the size that
prints, to the hundredth of a point. A style that would print below
`MIN_FONT_SIZE` or above `MAX_FONT_SIZE` is refused as `out-of-range`, at
`/page/textPercent`. Nothing but text grows: a column, a picture and a space
between two parts are lengths of their own, and a word its column no longer
holds is refused at print. A QR-bill's slip and an EPC code's caption are not the
report's to size.

## What prints when a value is missing

A field that may be null prints nothing where it is, and a sentence around it
prints with a gap: "valid until .". A text component's optional `whenMissing`
says what happens then
([0113](../../docs/decisions/0113-a-text-says-what-prints-when-a-value-it-reads-is-missing-and-one-that-does-not-is-warned-of.md)).

```ts
import { MISSING_KINDS } from '@formancy/report-spec'

MISSING_KINDS // ['refuse', 'omit', 'replace', 'blank']
const valid = {
  id: 'valid', kind: 'text',
  content: [
    { kind: 'text', text: 'This offer is valid until ' },
    { kind: 'field', field: { dataset: 'header', field: 'until' } },
    { kind: 'text', text: '.' },
  ],
  whenMissing: { kind: 'replace', content: [{ kind: 'text', text: 'This offer is valid on request.' }] },
} as const
```

- **`refuse`** refuses a final render until the value is there, **`omit`**
  leaves the whole text out, **`replace`** prints its `content` instead, at
  least one run, held to the rules of the text's own, and **`blank`** leaves
  the value's place empty.
- **Absent, the gap prints**, as it did before the property, and report-core
  warns of it.
- **The other text's words are the report's words**: every language it
  declares is asked for them.

## Space between columns

The columns of a columns block stand edge to edge, so that a word at the end
of one meets the first of the next. An optional `gap`, in points and never
negative, is what stays free between each two:

```ts
{ id: 'top', kind: 'columns', gap: 14, columns: [{ width: 232, components: [/* … */] }, { width: 'fill', components: [/* … */] }] }
```

The columns' widths do not take it: fixed widths and the gaps together fit
where the block stands, and `fill` columns share what both leave. A block
without one prints as it did before the property
([0138](../../docs/decisions/0138-two-parts-stand-beside-each-other-in-a-row-somebody-pulls-together-and-one-at-the-right-is-in-a-row-with-room-before-it.md)).

## An address in an envelope's window

A columns block in the report header may say that its address is read through
an envelope's window, on the `left` or on the `right`:

```ts
{ id: 'addresses', kind: 'columns', envelopeWindow: 'left', columns: [{ width: 212.6, components: [/* the address */] }, { width: 'fill', components: [] }, { width: 190, components: [/* the facts */] }] }
```

The outermost column on that side is the one in the window. On page 1 the row
begins 47 mm down the paper whatever stands over it, and what follows it
begins under 95 mm. `ENVELOPE_WINDOW` holds the measures, the Swiss post's for
a C5 envelope with a window of 50 by 100 mm and an A4 sheet folded once. The
validator holds the row to them: once a report, by itself in the report
header, on an A4 page in portrait, its address inside what the window always
shows and no other column with anything in it inside what it may show.
`columnSpans` says where each column of a row stands, and `windowColumn`
which of them the window shows
([0141](../../docs/decisions/0141-an-address-stands-in-an-envelopes-window-whatever-is-over-it-chosen-by-its-side-and-by-no-millimetre.md)).

## A run below or above the line

A run of a text's paragraph may be set below the line, a formula's digit,
or above it, a unit's power, an exponent or a footnote's mark, in any
character its face draws
([0061](../../docs/decisions/0061-a-paragraphs-run-may-be-set-below-or-above-the-line-in-any-character-its-face-draws-and-prints-only-beside-a-run-on-the-line.md)):

```ts
import { BASELINE_SHIFTS } from '@formancy/report-spec'

BASELINE_SHIFTS // ['subscript', 'superscript']
const formula = {
  id: 'formula', kind: 'text',
  content: [
    { kind: 'text', text: 'H' },
    { kind: 'text', text: '2', baseline: 'subscript' },
    { kind: 'text', text: 'O, 10' },
    { kind: 'field', field: { dataset: 'header', field: 'exponent' }, baseline: 'superscript' },
  ],
} as const
// In a table column's value: misplaced-baseline at /regions/body/0/columns/0/value/baseline.
```

- **A property of the run.** Literal text, a field, a parameter, an
  expression and an aggregate take an optional `baseline`, one of
  `BASELINE_SHIFTS`; absent, the run stands on the line. A page number and
  a page count take none (`unknown-property`).
- **In a paragraph alone**, in any region. What a QR code, an EPC QR code,
  a QR-bill or an e-invoice encodes is its text alone, and a table's cell,
  footer cell, totals cell or group header prints one string at one size,
  so a `baseline` there is refused as `misplaced-baseline`, whatever its
  value.
- **Part of the hash.** A report that sets none validates and hashes as it
  did.

What it does not check: whether the run prints beside a run on the line,
which only the data and the engine's line breaks say, and the size and the
move it prints at, which are not the format's but the resolved document's,
report-runtime's `SHIFTED_SIZE` and `SHIFTED_RISE`.

## A chart

A component, `chart`, is a bar, line or pie chart of the detail rows
([0052](../../docs/decisions/0052-a-report-draws-a-bar-line-or-pie-chart-of-its-detail-rows-each-series-a-total-of-one-field-per-category.md)).
Its categories are the values of one detail field, and each of its series
a total of one detail field for each category, by a function an aggregate
takes. Its types and lists are `chart.ts`'s, and `validate-chart.ts` holds
a chart to them where it is written.

```ts
import { CHART_PALETTE, MAX_CHART_SERIES, MIN_CHART_SIDE, PIE_FUNCTIONS } from '@formancy/report-spec'

// In the body, over a detail dataset whose `area` is a string that may be null and whose `hours` is a decimal:
const chart = {
  id: 'hours-by-area', kind: 'chart', chart: 'bar', dataset: 'detail', width: 400, height: 200,
  category: { field: { dataset: 'detail', field: 'area' }, order: 'data', nullLabel: 'No area' },
  series: [
    { id: 'hours', label: 'Hours', fn: 'sum', of: { dataset: 'detail', field: 'hours' } },
    { id: 'findings', label: 'Findings', fn: 'count' },
  ],
  valueFormat: { kind: 'number', scale: 2, grouping: true },
  emptyText: 'No findings.',
} as const
// Without `nullLabel`: missing-property at /category/nullLabel. As a pie of two series: invalid-chart at /series.
CHART_PALETTE[1] // '#d95f02': the second series' colour, unless the chart names a palette of its own
MAX_CHART_SERIES // 8: a series a colour of the palette
MIN_CHART_SIDE // 72: an inch, the least a side may be
PIE_FUNCTIONS // ['sum', 'count']: a pie is the shares of one total
```

- **Its kind of chart is a property**, `chart`, of `CHART_KINDS`, so a bar
  chart becomes a line chart in place.
- **Its box** is `width` and `height` in points, each at least
  `MIN_CHART_SIDE` and within the printable area, as an image's. It
  stands in the body and the summary, and in a section, a columns block or
  a keep-together block there.
- **Its category** is a detail field of `CHART_CATEGORY_TYPES` -- text, a
  date, an integer or a decimal -- in the order the data first gives each
  (`data`) or sorted by it (`asc`, `desc`), and printed in a format that
  displays its type. A field that may be null asks for `nullLabel`, the
  label its rows without one print under, never blank.
- **Its series**, one to `MAX_CHART_SERIES`, each with an id unique in the
  chart, are `{ id, label, fn, of?, rounding? }`: one of the aggregates'
  functions over a detail field, a count of rows where `of` is left out,
  a sum, an average, a minimum or a maximum of an integer or a decimal,
  and an average with its rounding. A series is no reference to a
  declared aggregate.
- **Its values** print in one number or currency format, `valueFormat`,
  read where the report is: a currency is a literal or a header field,
  never a detail field.
- **Its colours** are `CHART_PALETTE`'s, a series' at its place and a
  pie's slice at its category's: eight, each at least 3:1 against white
  paper, which `chart.test.ts` computes. A chart's own `palette` of one to
  eight colours replaces it, read the same way; a bar or a line chart's
  has a colour for each series.
- **`invalid-chart`** refuses a blank series label, `emptyText` or
  `nullLabel`, a palette that names a colour twice or, in a bar or a line
  chart, has fewer colours than the chart has series, a pie of more than
  one series, of a function outside `PIE_FUNCTIONS` or with an axis title,
  and value labels on a line chart of several series. Its messages never
  quote a label, a title or a value.

What they do not check:

- whether a chart's categories fit its box, or how many a pie has, and
  so whether a pie's own palette has a colour for each slice, which only
  the data says: the runtime refuses a pie of more categories than its
  palette has colours when it renders
  ([0055](../../docs/decisions/0055-the-runtime-resolves-a-chart-exactly-its-totals-as-every-total-and-every-word-it-prints.md));
- what a chart prints, which the runtime resolves, and whether its words
  fit its box, which the renderer reads once it has laid the chart out
  ([0058](../../docs/decisions/0058-the-renderer-lays-a-chart-out-with-apache-echarts-and-prints-its-marks-and-its-words-where-echarts-placed-them.md)).

## A signing place

A component, `signingPlace`, is a box where a signer's mark goes, with the
report's own words under it
([0071](../../docs/decisions/0071-a-report-marks-where-each-signer-signs-and-dates-and-the-renderer-says-where-each-place-landed-on-the-pdf-it-drew.md)).
Its types and `SIGNING_MARKS` are `signing-place.ts`'s, and
`validate-signing-place.ts` holds a place to them where it is written.

```ts
const place = {
  id: 'tenant-signs', kind: 'signingPlace', signer: 'tenant', mark: 'signature', width: 180, height: 36,
  caption: [{ kind: 'text', text: 'Tenant' }],
}
```

- **Its signer** is a role, a field key such as `tenant`, which a host
  maps to a person when it sends; a person's name or address is never in
  a report.
- **Its mark** is `signature` or `date`, one tab each: a signature and its
  date stand side by side in columns.
- **Its box** is `width` and `height` in points, each at least
  `MIN_SIGNING_PLACE` and within the printable area, as a rectangle's.
- **Its caption** is literal text, fields and parameters, one run at
  least, none set below or above the line, translated as every word is: an
  expression, an aggregate or a page number is `not-one-of`. Written in
  literal runs alone, it prints more than white space and default-ignorable
  code points -- a zero-width space, a byte-order mark, a soft hyphen --
  or it is `blank-caption`: a rule with nothing under it says nobody who
  signs. `blankText`, in `blank.ts`, is the rule, which the runtime asks
  of a final render's caption once its values are read, the renderer of a
  place that names its signer, and the validator of a translation
  ([0100](../../docs/decisions/0100-a-signing-places-caption-prints-words-and-one-of-white-space-alone-is-refused-where-it-is-written-and-where-a-final-render-reads-it-so.md)).
- **Where it stands**: where it prints once, in the body, the report
  header and the summary, and in columns, sections and keep-together
  blocks there. In the page header, the page footer or page 1's own header
  it is `misplaced-signing-place`, and in a report that carries an
  e-invoice, of either kind, every place is `signing-place-in-e-invoice`:
  an invoice is signed by none of its parties.
- **How many**: at most `MAX_SIGNING_PLACES` in a report, counting those
  inside containers; each place past it is `too-many`.

Both bounds are chosen, and say so: nothing here measures the room a
signing service's tab needs. Where a place lands on the page is the
renderer's to say, once it has drawn it.

## A report in several languages

A report is written in its own `locale`, and may declare `translations`:
for each other language, its words written in that language, each looked
up by its exact text in the report's own, and each expression that
prints words by its exact source ([0063](../../docs/decisions/0063-a-reports-own-words-are-written-in-each-language-it-declares-and-a-render-names-the-one-it-prints-in.md)). Its types and its
walk are `translation.ts`'s, the report written in one of its languages
`report-in.ts`'s, and `validate-translations.ts` holds a translation to
what it may be.

```ts
import { declaredLocales, isWord, MAX_LANGUAGES, MAX_WORDS, renderLocale, reportIn, reportWords, writtenIn } from '@formancy/report-spec'
import type { ReportDefinition, Translation } from '@formancy/report-spec'

const french: Translation = {
  locale: 'fr-CH',
  words: [{ word: 'Quantity', text: 'Quantité' }, { word: 'No lines.', text: 'Aucune ligne.' }],
  expressions: [{ cel: 'row.count == 1 ? "item" : "items"', expression: { cel: 'row.count == 1 ? "article" : "articles"' } }],
}
declare const report: ReportDefinition // one the validator accepts, its translations [french]
reportWords(report) // each word at each place it stands: { path, text, componentId?, columnId? }
declaredLocales(report) // ['de-CH', 'fr-CH']: the report's own first
renderLocale(report, 'fr') // { ok: false, message: '"fr" is not a locale this report is written in; ...' }
reportIn(report, 'fr-CH') // the report in French, whole, locale 'fr-CH', no translations; throws where a word is missing
writtenIn(report, 'fr-CH') // the same, a missing word left in the report's own: what each language is validated as
isWord('12.50') // false: a text with no letter prints as written in every language
MAX_LANGUAGES // 24, the report's own among them
MAX_WORDS // 1024 words, and as many expressions, in each translation
```

- **The words** are the title; each literal run of a text, of a table's
  cells, its group's header and its footer rows' cells; a table's column
  headers and its empty text; a chart's titles, its empty text, the label
  of its rows without a category and each series' label; and a QR-bill's
  message. A literal is a word only where it holds a letter. Every other
  string prints as written in every language -- a QR code's content, an
  EPC QR code's texts, a bill's account, parties, reference and billing
  information, an e-invoice's texts, a field's and a parameter's label, a
  parameter's default, a table's row condition, so that a render selects
  the same rows in every language -- and `NOT_WORDS`, beside the walk,
  names each, which `words.test.ts` holds every string of the format to.
- **An expression run where a word stands** is translated whole, by its
  source; which of them print words, report-core's diagnostics say.
- **The validator** holds a translation's shape: a locale written as the
  report's is, never the report's own nor twice (`duplicate-language`), a
  word that holds a letter (`not-a-word`), once in a language
  (`duplicate-word`), and never translated blank (`blank-translation`),
  by `blankText`: white space and default-ignorable code points alone.
  Then it writes the report in each language and reads it again, so that
  a translation is held to every rule each place of its word holds the
  word to, and an error is reported at the translation, naming the place
  and the language.
- **In a translation's locale** the QR-bill's headings are printed in that
  locale's language where SIX has headings in it, and in the bill's own
  where it has none. In the report's own locale the report prints as it
  did, without its translations.

What they do not check: whether a language holds every word, which
report-core's `languageDiagnostics` says, and the runtime refuses a render
for.

## An SVG asset

An image asset may be `image/svg+xml`, held to one form: what `cleanSvg`
writes ([0030](../../docs/decisions/0030-an-image-asset-may-be-an-svg-of-drawing-elements-alone-cleaned-once-and-refused-at-print-in-any-other-form.md)).
A host approves a customer's SVG by cleaning it and keeping the bytes
`cleanSvg` returns, whose digest the asset carries; the renderer draws an
SVG only when `checkSvg` finds it already in that form, and refuses it
otherwise, so nothing is cleaned, dropped or rewritten at print.

```ts
import { checkSvg, cleanSvg } from '@formancy/report-spec'

const approved = cleanSvg(file) // the file's bytes; there is no TextDecoder in this package's world, and none is needed
// { ok: true, bytes: <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#1f4e79"/></svg>,
//   viewBox: { x: 0, y: 0, width: 40, height: 40 }, segments: 20, groups: 0, drawn: { lines: 2, curves: 6, elements: 2, stops: 0 },
//   extent: { groups: { inverse: 0, origin: 0 }, patterns: { linear: 0, offset: 0 }, local: 0, own: 39.11426010499247, nesting: 3 },
//   removed: [declaration, attribute width, attribute height, element title], removedMore: 0 }
checkSvg(approved.bytes) // { ok: true, … }: what cleanSvg wrote, unchanged
checkSvg(file) // { ok: false, code: 'unsupported', message: 'the drawing holds a declaration, which cleaning removes; clean it with cleanSvg first' }
cleanSvg(lettered) // { ok: false, code: 'text', message: 'svg/text is text; convert the text to outlines' }
```

What a cleaned SVG holds, in `svg-allow.ts`'s tables:

- **Drawing elements alone**, `SVG_ELEMENTS`: `g`, `defs`, the seven
  shapes, linear and radial gradients and their stops, clip paths of
  shapes. Text, embedded pictures, `use`, `symbol`, patterns, masks,
  markers, filters, `foreignObject`, `switch` and a nested `svg` are
  refused. Every refusal says what to do after what it found -- convert
  the text to outlines, add the picture as an asset of its own, save it
  without Illustrator's editing capabilities -- or, where it knows nothing
  more particular, its code's own advice.
- **What never draws is removed and listed** -- comments, the declaration,
  a plain DOCTYPE, titles, metadata, scripts, animations, an editor's
  elements and attributes in their own namespaces, event handlers, data and
  accessibility attributes, rendering hints, text and vendor-prefixed
  properties, what draws nowhere on the element it is written on (paint
  and clips on a gradient, a stop or `defs`, a stop's colour anywhere
  else), hidden elements, shapes of no size, what nothing that draws
  refers to, ids nothing refers to --
  by name and count, never by value, the first `MAX_SVG_REMOVED_NAMES`
  names and a count of the rest. A link is the group it draws as, its
  address removed.
- **CSS flattened into attributes**: a `style` attribute and `<style>`
  rules of types, classes, ids and their compounds, in CSS's cascade. A
  combinator, an at-rule, `!important` or an escape is refused.
- **Colours as `#rrggbb`**, from `#rgb`, `#rrggbb`, `rgb()` and CSS
  Color 4's names; one with an alpha, `hsl()`, `transparent` and the system
  colours are refused. `currentColor` is written as the colour it stands
  for.
- **References inside the file alone**: a fill or a stroke may name a
  gradient, a clip path a clip path; a gradient's `href` chain is flattened
  into it. Anything else that names anything is refused, so nothing outside
  the file is ever read. A clip rule a clip path would inherit from what
  holds it is written on it, so that its clip never rests on `defs`.
- **Absolute numbers in one written form**: path data in absolute commands
  whose relative steps sum exactly, transforms composed into one matrix,
  units converted, nothing below a millionth, and nothing past
  `MAX_SVG_COORDINATE`: no number, no transform composed from the root and
  no inverse of one, which the converter computes for every clip, and no
  matrix a gradient is drawn under in any box inside its shape's, which
  the converter's box of a curve is. The root keeps its namespace and its
  viewBox alone; its paint and transform move onto a group inside it, so a
  transform can never move the drawing off the report's box.
- **Bounded**: `MAX_SVG_BYTES` in and out, `MAX_SVG_DEPTH`,
  `MAX_SVG_ELEMENTS`, `MAX_SVG_STOPS`, `MAX_SVG_DASHES`, `MAX_SVG_RULES`,
  the cascade's work (`MAX_SVG_CASCADE`), and what a reader will paint:
  `MAX_SVG_SEGMENTS` weighted segments, a clip path counted for every
  element it clips and a gradient's stops for every shape painted with it,
  and `MAX_SVG_GROUPS` units of page-sized transparency groups. Each bound
  but `MAX_SVG_REMOVED_NAMES` says in `limits.ts` how it was measured, and
  the reader's time is linear in the bytes: a mebibyte of each shape of
  value a pattern could have made quadratic is cleaned in a test's
  ceiling.
- **Its extent measured, `SvgExtent`** (`svg-extent.ts`): how far the
  numbers svg-to-pdfkit writes for the drawing reach wherever it is
  placed -- the inverses of the matrices its page-sized groups are drawn
  under and where they take the viewBox's origin, the matrices its
  gradients are drawn under outside a group and inside one, and the box
  a clip in objectBoundingBox units clips to, each over every box inside
  a shape's, and the points the converter draws its outlines with, an
  arc's grown to reach its ends among them -- and how deep it nests the
  graphics state. Nothing is refused by it here; the renderer holds an
  image in a PDF/A to it, an e-invoice's PDF/A-3b or the PDF/A-2b a host
  asks for, which holds an integer to 2,147,483,647 and the nesting to 28
  ([0057](../../docs/decisions/0057-a-report-that-is-no-e-invoice-is-drawn-as-a-pdf-a-2b-where-the-host-asks-for-one.md)).

Cleaning is a fixed point: `cleanSvg` of what it wrote gives the same bytes
with nothing removed, which is what `checkSvg` tests for.

**A host shows the approver the cleaned drawing, or the PDF, never the
file as uploaded.** A browser draws the file as it came, with what
cleaning removes: an animation runs to its end, where the PDF shows the
drawing before it starts, and a script may change what is drawn. The
cleaned bytes are what prints, and what an approver says yes to.

What it does not do: draw text, inline `use`, convert
a colour with an alpha into an opacity, or follow a reference out of the
file; and that a browser draws the cleaned drawing as the PDF does is held
by the tables and review, not by comparing the two.

## An image's bytes

What an image a person adds is, and the digest a report pins it by, are
read here, so that a builder refuses at the door what the renderer would
refuse at every print, and names the image as the validator reads a name
(0033):

```ts
import { assetDigest, imageHeader, isDigest, sniffImage } from '@formancy/report-spec'

sniffImage(bytes) // 'image/png', 'image/jpeg' or 'image/svg+xml', by the first bytes alone; undefined for anything else
imageHeader(png) // { ok: true, mediaType: 'image/png', width: 120, height: 40, bitsPerPixel: 32, interlaced: false, data: every IDAT chunk's bytes, joined }
imageHeader(jpeg) // { ok: true, mediaType: 'image/jpeg', width: 40, height: 120, components: 3, orientation: 6 }: as it is shown, after its Exif turn
imageHeader(wide) // { ok: false, code: 'too-large', message: 'is 5000 × 300 pixels; the limit is 4096 pixels a side', width: 5000, height: 300 }
assetDigest(bytes) // 'sha256:' and 64 lower-case hex digits, what an asset's digest is
isDigest(value) // true where value is such a digest, by the rule a declaration is validated by
```

- **`sniffImage`** judges by a PNG's signature, a JPEG's start of image,
  and `<` after an optional UTF-8 byte order mark and white space, never by
  a file's name or a type a browser guessed. A UTF-16 or UTF-32 byte order
  mark is an SVG too, so that `cleanSvg` can tell the person to save it as
  UTF-8. A sniff is no check: the bytes are read whole next.
- **`imageHeader`** reads a PNG's chunks, each with its length and CRC,
  the header, the palette it needs and the end chunk with nothing after
  it; and a JPEG's segments up to its scan, the frame header where PDFKit
  reads it, the first Exif block's orientation and the end marker. A
  JPEG that block turns or mirrors says how, `orientation`, 2 to 8, with
  its sides already the turned picture's, and an upright one says none:
  the PDF draws it turned, and a writer that embeds the bytes as they are
  and cannot say what its reader does with the tag, the Word writer,
  refuses one that has it (0068). Its
  refusals, `IMAGE_REFUSAL_CODES`, are in the words the renderer says them
  in after an asset's name, and one of a picture's size carries the size.
  A picture is held to `MAX_ASSET_SIDE` pixels a side, and every reader of
  an asset's bytes to `MAX_ASSET_BYTES`. A PNG's image data comes back in
  one array, copied once however many chunks it was split over, and
  nothing of a chunk is kept but its length: a person's 20 MiB file can
  hold 1,747,622 empty ones, which a view kept of each held in 237 MB of
  heap, and which are now read in 38 ms keeping nothing (Node 24.21.0 on
  an Intel i9-10900K, 19 October 2026).
- **`assetDigest`** is `@noble/hashes`' SHA-256, synchronous, on the
  caller's thread: Web Crypto's is asynchronous and no part of this
  package's library. A TypeError for anything that is not a `Uint8Array`.
- **`isDigest`** is the syntax alone, the one rule for it: the report
  server judges the digits a path carries by it, with `sha256:` put back,
  and its store names a file by it (0049), so that nothing a declaration
  accepts is a digest the store refuses.

A photo's metadata is dropped here before it reaches a document: PDFKit
embeds a JPEG into a PDF whole, and the Word writer packs a picture's
bytes whole, a PNG's every chunk (0070):

```ts
import { withoutImageMetadata } from '@formancy/report-spec'

withoutImageMetadata(photo) // { ok: true, bytes }: the JPEG written again of what a decoder reads, its orientation alone kept of its Exif block
withoutImageMetadata(png) // { ok: true, bytes }: the PNG written again of the chunks its pixels print from
```

- **`withoutImageMetadata`** writes a JPEG again of what a decoder
  reads. It keeps, up to the first image's end and in their order, the
  segments a decoder reads -- the tables, the frame, the restart interval
  and each scan with its data -- and Adobe's APP14, at Adobe's length; it
  drops every other application segment (JFIF, Exif, XMP, IPTC, an ICC
  profile, MPF, an APP14 of another identifier), every comment, and
  whatever follows the first image's end, a phone's second image, a
  Samsung camera's SEF trailer and a motion photo's MP4 video among it.
  The end is found by a walk of its own, through the segments and each
  scan's data, and the file cut there before `imageHeader` reads it,
  since `imageHeader` holds a file to ending with an end marker and such
  a trailer ends with none. An orientation of 2 to 8 is written back as
  an Exif block of that one tag, so a photo held upright prints upright.
- It writes a PNG again of the chunks that say how its pixels print, each
  whole and in its order -- `IHDR`, `PLTE`, `tRNS`, `gAMA`, `cHRM`,
  `sRGB`, `iCCP`, `sBIT`, `IDAT` and `IEND` -- and drops every other chunk
  whole: `eXIf`, `tEXt`, `zTXt`, `iTXt` and an XMP packet in one, `tIME`,
  and a chunk of any type not named, a C2PA manifest among them. The image
  data is kept byte for byte.
- What it wrote is read again by `imageHeader` before it is returned, and
  refused unless it reads at the image's size and turn. It refuses, in
  `imageHeader`'s words, what it cannot write again whole: of a JPEG, an
  image whose end never comes, a segment past the end, fill bytes in a
  scan, a segment that is neither one a decoder reads nor metadata, an
  APP14 that names Adobe at another length, which a decoder may read, and
  what `imageHeader` refuses of the image so cut; of a PNG, what
  `imageHeader` refuses. The form bridge writes every photo a form hands
  over through it; an image a person adds in a builder keeps its
  metadata, as it does today (`jpeg-metadata.test.ts`,
  `png-metadata.test.ts`).

`imageHeader` does not inflate a PNG's image data. `pngScanlinesHold`
does, on pako at exactly 3.0.2, and a keep and an add refuse a PNG whose
data does not inflate to the scanlines its header promises
([0149](../../docs/decisions/0149-the-trust-boundaries-the-security-review-named-are-held-in-code.md)).
Nothing decodes a JPEG's scan, so a scan cut short inside its data is
written as it came and refused at print.

## A font's bytes

What a font is, whether its licence bits allow it to be embedded, and
which characters it draws, are read here, once: today for the renderer,
which reads its own faces' character maps here, and for a builder where a
person adds a font and a host where it approves one once they take fonts
([0040](../../docs/decisions/0040-a-font-is-read-by-report-specs-own-reader-which-says-what-it-may-be-embedded-as-and-which-characters-it-draws.md)):

```ts
import { characterMap, readFont } from '@formancy/report-spec'

readFont(ttf)
// { ok: true,
//   names: { family: 'Liberation Sans', subfamily: 'Regular', postScriptName: 'LiberationSans', postScriptNames: ['LiberationSans'], version: 'Version 2.1.5', licence: '...', ... },
//   embedding: 'installable', fsType: 0,
//   metrics: { unitsPerEm: 2048, ascender: 1854, descender: -434, lineGap: 67 },
//   style: { weight: 400, italic: false, bold: false, regular: true },
//   glyphs: 2620, characters: Set(2327) { 0x20, 0x21, ... } }
readFont(otf) // { ok: false, code: 'cff', message: 'is an OpenType font with CFF outlines; use the TrueType edition of the font (.ttf), ...' }
readFont(restricted) // { ok: false, code: 'embedding', embedding: 'restricted', message: 'allows Restricted License embedding alone (fsType 0x0002), ...' }
characterMap(ttf) // { ok: true, characters: Set(2327) { ... } }: the character map alone, of any sfnt
```

- **Accepted:** one static TrueType font, an sfnt of 0x00010000 or Apple's
  `true`, with TrueType outlines, the eight tables every OpenType font
  needs, a Unicode character map in format 4 or 12, and an OS/2 fsType
  that allows embedding a subset of its outlines: Installable, Preview &
  Print, since a PDF is opened read-only, or Editable.
- **Refused**, each with one of `FONT_REFUSAL_CODES` and what to do: a
  collection, WOFF, WOFF2, EOT and Type 1 (`format`, naming which of
  `FONT_FORMATS`); CFF and CFF2 outlines (`cff`); a variable font; a
  colour font, whose glyphs PDFKit would print as their outlines alone; a
  font of bitmaps alone; Restricted License, No subsetting and Bitmap only,
  and an fsType the specification does not define for its OS/2 version
  (`embedding`, naming which of `FONT_EMBEDDING_REFUSALS`), with no
  override; no Unicode map, or one fontkit takes in another format
  (`character-map`); what is malformed; and a font past `MAX_FONT_BYTES`,
  mapping more than `MAX_FONT_CHARACTERS` characters, with a glyph of more
  than `MAX_FONT_GLYPH_WORK` points times contours, or whose glyphs hold
  more than `MAX_FONT_POINTS` points, `MAX_FONT_OUTLINE_WORK` points times
  contours or `MAX_FONT_COMPONENTS` composite components together, which
  is what a subset of them can cost PDFKit (`too-large`, 0043).
- **A line pdfmake can lay out**: the horizontal header's ascender above
  the baseline, its descender at it or below, and the line they make
  `MIN_FONT_LINE` to `MAX_FONT_LINE` ems tall, a range that holds every one
  of the 425 fonts measured on one machine on 22 October 2026 with a
  margin, since pdfmake lays every line of
  a face out by it and a line of nothing let a report far past its page
  limit print on one page (`malformed`, 0040).
- **The characters are fontkit's**, which PDFKit lays text out with: the
  subtable it takes, (3, 10) first and (0, 0) last, whatever the order of
  the records, its segments or groups sorted and apart so that a walk finds
  what its binary search finds, and a code point mapped where its glyph is
  not glyph 0. `readFont` holds every glyph a character maps to to the
  glyph count, and the variation sequences fontkit reads beside the map to
  the file; `characterMap` reads the map alone, whatever length the
  directory records for it, holds no glyph to a count it does not read,
  and is what the renderer reads its own faces with: a font a host brings
  is held to `readFont`'s characters.
- **The names are handed back as the font states them, never judged**,
  each the best record's, Windows English first, and the typographic family
  before the family; where a font states both, the family of name ID 1 is
  handed back beside it, `legacyFamily`, the name an application that
  lists four faces to a family knows the face by, Word among them (0068).
  The licence description and its address are the
  customer's to read. The PostScript name, which PDFKit writes into the PDF
  as it stands, is held in every record to printable ASCII with none of
  `[ ] ( ) { } < > / % #`, a space admitted, since PDFKit writes it as an
  underscore, and every record to an encoding fontkit decodes as this does;
  a record fontkit could not decode the naming table with is refused. Every
  name the records hold is handed back too, once each, as
  `postScriptNames`, since fontkit names a font by its last English record
  and PDFKit keeps a document's faces by that name (0043).
- **A font is untrusted bytes**: every table's offset and length is held
  to them and every read checked against them, a count against the bytes
  it counts before anything is read by it, every loop bounded by them,
  nothing recursing on what a font holds, and nothing the font chose
  repeated in a refusal but a number the reader decoded. A table is read
  where its record says, as fontkit reads it: refused where its recorded
  length is 0, since fontkit then sees no table, and an index to location
  held to the offsets its recorded length holds, since fontkit reads them
  to there. The bounds were measured, as `limits.ts` says: the costliest
  font they admit read in 15 ms in Node, and the costliest subset found
  under them took PDFKit 1.3 to 1.4 s to embed.

What it does not do: read the layout tables fontkit runs at print, GSUB,
GPOS, kern and morx, a crafted one of which can make a render throw or
never end -- the renderer strips them from a host face before it embeds it
(0043); judge what an outline draws; read a font's licence, which may
forbid what its fsType allows.

A report **maps** its font tokens to the fonts a host approved (0043): the
definition's `fonts` is `{ sans?, serif?, mono?, face-1? … face-8? }`, each `{ normal, bold?,
italic?, boldItalic? }` of asset ids, the assets `font/ttf` and pinned by
digest like an image. `validateReport` refuses a face mapped to an image
(`asset-not-a-font`), an image that draws a font (`asset-not-an-image`) and
a print style that sets bold or italic in a mapped family without that face
(`missing-face`); `reportHash` covers the map. `PRINTED_BLOCKS`,
`BIDI_CONTROLS` and `refusedCharacter` are the characters a report prints,
by code point, which the renderer applies in every face: the Latin, Greek
and Cyrillic blocks and the punctuation, symbols and marks written with
them, from Unicode's `Blocks.txt` 18.0.0, but for the bidirectional
controls of its `PropList.txt`; every other character is refused, its
script being one nothing here has proved.

## Hash

```ts
import { reportHash } from '@formancy/report-spec'

const hash = reportHash(outcome.report) // 64 lower-case hex digits
```

`reportHash` is `@formancy/spec`'s `schemaHash` over an envelope that names
the format, so key order never changes it and a form never shares one with a
report. It validates first, and throws a `RangeError` for a report the
validator refuses: only a valid report has a hash.

## Start, find and measure

```ts
import { componentAt, emptyReport, heldRegions, mmToPt, printableArea, squareRoom, walkComponents } from '@formancy/report-spec'

const blank = emptyReport('site-visit', 'Site visit', 'de-CH') // A4 portrait, 20 mm margins
const margin = mmToPt(15) // 42.52: lengths are points, stored to the hundredth
const { width } = printableArea(blank.page) // what the margins leave
const { side, length } = squareRoom(printableArea(blank.page)) // the largest square, a QR code's room
for (const { component, path, depth } of walkComponents(blank)) console.log(depth, path, component.id)
componentAt(blank, 'title') // where a component is, by id: the path its errors use
heldRegions(blank.regions).map(([region]) => region) // ['reportHeader', 'pageHeader', 'body', 'pageFooter', 'summary']
```

A report holds five regions, and may hold a sixth (`REGION_NAMES`, in the
order a reader meets them): `firstPageHeader`, which page 1 prints in place
of the page header, the page header then printing from page 2 on
([0060](../../docs/decisions/0060-a-reports-first-page-may-print-a-header-of-its-own-or-none-in-place-of-the-page-header.md)).
Its presence is the choice: absent, page 1 prints the page header; present
and empty, page 1 prints no header. `OPTIONAL_REGIONS` names it, and
`Regions` holds it optionally, so `report.regions[name]` over
`REGION_NAMES` may be `undefined`; `heldRegions` gives the regions a report
holds, each with its components, and the walk visits those alone. What
stands in it is what the page header holds -- no table, chart, page break
or keep-together block -- but no page number or count, refused as
`misplaced-page-counter`: page 1's number and count print in the page
footer. `REGION_LEFT_OFF` is the page each page region is left off and
what leaves it off there -- the page header page 1, where page 1 has a
header of its own, and the page footer the last page, where a QR-bill's
slip stands in its place -- and `pageLeftOff(report, region)` that page
in a report, or none: one rule, which the renderer draws the regions by
and report-core reads a component's pages by (0095).

`REPORT_SPEC_VERSION` is `0`, the draft: nothing written under it is promised
to be read by a later release. Nor by an earlier one: a kind the draft gains
is refused as `unknown-kind` by a release that predates it, never skipped. A
report with a `qrCode` or an `epcQrCode` is refused so by 0.1.0, and one
with a `paymentPart` or an `eInvoice` as `unknown-property`; a report with
a `chart` is refused so by 0.2.0, and one whose table's group states
`keepWithRows`, or with a `firstPageHeader` or a run's `baseline`, as
`unknown-property`.

Source-available, not open source: see [`LICENSE.md`](../../LICENSE.md).
