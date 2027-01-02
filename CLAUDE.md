# Working in this repository

## What this is, and what it is not

Formancy Report is a **paid, source-available** module that designs and
renders paginated PDF reports. It builds on the Apache-2.0
[formancy](https://github.com/sharkysan/formancy.ai) packages and, optionally,
on [Formancy Data](https://github.com/sharkysan/formancy.ai-data). It lives
in its own repository, on Formancy Data's licence terms, so that formancy's
licence and its promise -- a self-hoster never hits a paywall -- stay true
without qualification
([0001](docs/decisions/0001-a-paid-module-in-its-own-repository.md)).

Three things follow, and each has a guard:

- **Depend on upstream, never copy it.** `@formancy/*` packages are
  dependencies at **exact** released versions; `scripts/upstream-deps.mjs`
  refuses a range, a `workspace:` link or a path
  ([0002](docs/decisions/0002-depend-on-upstream-never-copy-it.md)). That
  includes Formancy Data's packages: `report-data-provider` depends on
  `@formancy/data-client` at exactly 0.10.0
  ([0016](docs/decisions/0016-the-data-provider-reads-formancy-data-0-1-0-best-effort.md)),
  `report-server` on `@formancy/data-identity`, Data's token verifier, at
  exactly 0.10.0
  ([0047](docs/decisions/0047-report-server-verifies-the-hosts-token-with-formancy-datas-data-identity-0-3-0.md)),
  and nothing published besides depends on Data; the private `apps/demo`
  takes `@formancy/data-client` at the provider's release (0127).
  A generic improvement goes upstream through that
  repository's own contribution rules, not into a patched copy here;
  a fix to report-ai's turn is offered upstream as well (0083).
  The lint and format rules are formancy.ai's `@formancy/code-style`,
  pinned exactly as a root devDependency and called with this
  repository's paths by `eslint.config.mjs`: a rule changes there, never
  here
  ([0050](docs/decisions/0050-every-typescript-and-javascript-file-is-linted-and-formatted-by-the-rules-the-four-repositories-share.md)).
  Three copies are carried. One is tooling that no package carries: the
  merge across the format, `scripts/prettier-merge.mjs` and its test, is
  Formancy Data's, which no release replaces, so a change to it is made in
  both repositories. The other two are in packages:
  `packages/report-ai/src/turn/` is formancy 0.21.0's model turn, generic
  over the kind, importing nothing of Report's (`generic.test.ts`), held
  by `against-formancy.test.ts` to `@formancy/builder-core` at exactly
  0.21.0, a devDependency of that suite alone, which moves with every
  formancy bump; it stays until formancy releases a turn other products
  may brief, and is then deleted for an exact dependency
  ([0083](docs/decisions/0083-the-models-turn-is-held-in-report-ai-in-formancys-shapes-until-formancy-releases-one-other-products-may-brief.md));
  and report-server-core's `model.ts` holds formancy 0.21.0's server-core
  completer port, `CompletionPrompt`, `Cancellation`, `Completion` and
  `Completer`, member for member, held to it by `against-formancy.test.ts`,
  types alone, over `@formancy/server-core` at exactly 0.21.0, a
  devDependency of that suite alone, recheck's platform builds kept out of
  the install by `ignoredOptionalDependencies` and
  `scripts/ignored-optional.test.mjs`, until formancy releases a completer
  port other products may take
  ([0084](docs/decisions/0084-a-model-is-asked-through-the-host-and-reports-server-asks-the-completer-its-embedder-gives-under-the-briefing-it-writes.md)).
- **Every package declares the source-available licence**, never Apache-2.0.
  `scripts/verify-licenses.mjs` refuses a manifest that says otherwise and a
  tarball without `LICENSE.md` and `NOTICE`. The realistic mistake is a
  manifest copied from upstream.
- **Never call it open source.** Not in a README, a package description, a
  commit message or a landing page. "Source-available" is the phrase, and the
  licence table in `README.md` is the explanation. The product pages' wording
  check refuses the phrase unless it is denied, and `scripts/manifests.test.mjs`
  refuses a published manifest's keyword that says it
  ([0081](docs/decisions/0081-the-start-page-names-pdf-and-word-pages-for-invoices-word-files-and-each-report-designer-join-it-and-every-package-names-keywords.md)).

A dependency must allow both public source and licensed production use:
permissive licences only, no GPL or AGPL, no source-available or
non-commercial licence. The one exception is Formancy Data's packages, on
this repository's terms from the same rightsholder: they are admitted each
for one package alone -- Data's client and core for `report-data-provider`,
Data's identity verifier for `report-server` -- at an exact version, with
the licence file a review read (`FORMANCY_DATA`, 0006 as 0016 and 0047
extend it). Apache ECharts and zrender, which the renderer lays a chart
out with, are permissive and judged so, and admitted further for
`report-render-pdf` alone, each at exactly 6.1.0, by the digests of the
licence files a review read (`CONFINED`, 0006 as 0058 extends it):
another version, a licence file of other bytes, and any other published package
that depends on either itself, ECharts on zrender aside, are refused, so
that no builder depends on a charting library; the tslib 2.3.0 they pin
is judged as any package. A commercial
component needs written redistribution rights. Fonts must be licensed for embedding in generated PDFs.
`scripts/dependency-licences.mjs` holds this for the production dependencies
of every publishable package and every font they ship, reading a font's
licence from the font, and refuses what it cannot read
([0006](docs/decisions/0006-dependencies-and-fonts-allow-public-source-and-licensed-production.md)).
An ICC profile, which a PDF/A embeds as its output intent and which states
no terms of its own, is admitted by the SHA-256 of its bytes alone, with
the licence sentence a review read (`ICC_PROFILES`, 0006 as 0031 extends
it): a profile it finds by its name or its header that no review holds is
refused. pdfjs-dist 6.4.299, which `report-mcp` reads its render
check's PDF with, is the first package that ships fonts under a licence
the policy refuses -- four faces of Liberation Sans 1, GPL-2.0 with a
font-embedding exception -- in a published closure: they are admitted
for `report-mcp` alone as never loaded, by the SHA-256 of each file, held
by the case that shows nothing reads them, `file#test name`, which the
guard finds in that file (`NEVER_LOADED`); its Foxit faces are
exceptions, file by file, and its CMYK profile is in `ICC_PROFILES`. A
package that ships a native addon, a `.node` file, is refused unless a
review read its build's SBOM: `@napi-rs/canvas` 1.0.11, which PDF.js
loads, is admitted for `report-mcp` alone by the SHA-256 of each of its
eleven builds' `sbom.cdx.json`, the components beyond the policy that
SBOM lists -- MPL-2.0's cssparser crates and dtoa-short, FreeType, ICU,
libjpeg-turbo, libpng, unicode-ident -- the review's, every package that
depends on it one the review saw, and every build and version
`pnpm-lock.yaml` names one it read, by the integrity the lockfile records
(`BUILDS_READ`). Both
are the owner's decisions of 28 November 2026, 0006 as
[0089](docs/decisions/0089-the-mcps-render-check-reads-the-pdf-back-with-pdfjs-at-the-corpuss-pin-the-first-published-package-that-carries-it.md) extends it. What it cannot see -- whether a licence's terms are what its
identifier says, code a package vendors, a font or a profile inside a
script -- is held by review, and 0006 lists it.

## How the pieces fit

Data in, a PDF out, a Word file beside it, the builders and the Studio
around them are built.
`@formancy/report-spec` defines the format, validates a report structurally
and hashes it
([0007](docs/decisions/0007-a-report-definition-is-its-own-versioned-document.md)).
`@formancy/report-core` changes a report through commands, holds it in a
session with undo, says where a component may go, and compiles every
expression for the diagnostics and the runtime
([0008](docs/decisions/0008-edits-are-commands-and-a-refused-edit-changes-nothing.md),
[0009](docs/decisions/0009-an-expression-is-checked-and-bound-member-by-member.md)),
and says what an edit changes of whom a payment reaches or of whom a
signature is asked: `reach.ts`'s `reachChanges`, by value, each
component placed by its effective condition, the page region that
leaves it off page 1 or the last page and every `visibleWhen` from its
outermost container to its own (`reach-held.ts`), names the payment
part and the e-invoice's block, each compared whole, an EPC QR code put
in, duplicated or taken away, or whose terms -- the members its payload
encodes, report-spec's `EpcPayloadFields`, which `EPC_MEMBERS` names by
their type -- or effective condition changed, every QR code put in,
taken away, given other content or another effective condition, the
e-invoice where the values or the order its lines are read in, or the
totals its page prints, change, a payment whose aggregate, to the end
of the chain, or a parameter they read, whose default the runtime
prints where the host supplies none, is declared otherwise
(`reach-reads.ts`), in every report a component whose words hold an
account, or that reads a parameter whose default holds one, in its own
language or any it declares, put in, taken away, given other words,
words reading an aggregate or a parameter declared otherwise or another
effective condition, an account found leniently by report-spec's
`holdsAccount`, a parameter's default and nothing read where the
parser places each read, a read it cannot place and a text past
`MAX_DEFAULT_CHARACTERS` held, a text that prints an expression that
chooses held where it holds a digit and one that computes held, as
report-spec's `celPrinting` says, the question
answered yes past `MAX_ACCOUNT_READINGS` (`account-text.ts`,
`latin-marked.ts`, `iban-lengths.ts`, `cel-literals.ts`,
`reach-accounts.ts`), a signing place that asks another role, and a
role whose places' effective conditions, or whose signing places'
alone, are another set, or whose place is styled or filled under
otherwise, the page
regions read by report-spec's `REGION_LEFT_OFF`, which the renderer
draws them by, for the model's proposed change, which report-ai's
`proposeChange` refuses and report-builder-core's review says first, held by
`reach.test.ts` and over
every report the corpus holds, and against what the runtime prints, by
report-corpus's `reach.test.ts`
([0095](docs/decisions/0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md)).
`@formancy/report-runtime` resolves a report against its data into the
renderer-neutral document, exactly, or refuses it
([0010](docs/decisions/0010-the-runtime-resolves-a-report-into-a-renderer-neutral-document.md)),
each value formatted by the engine's Intl, every U+202F it writes printed
as U+00A0 (`format.ts`'s `printed`,
[0092](docs/decisions/0092-every-narrow-no-break-space-intl-writes-into-a-formatted-value-prints-as-a-no-break-space.md)),
and `@formancy/report-render-pdf` draws that document with pdfmake and
refuses what it cannot draw whole
([0005](docs/decisions/0005-pdfmake-renders-reports-behind-one-adapter.md),
[0011](docs/decisions/0011-report-render-pdf-draws-the-document-and-refuses-what-it-cannot.md)).
A report's Swiss QR-bill runs through all four: SIX's rules are
report-spec's `qr-bill.ts`, which the validator applies to literals, and to
a text that reads data the length its literal runs already hold
([0096](docs/decisions/0096-a-payment-codes-text-that-reads-data-is-held-where-it-is-written-to-the-length-its-literal-runs-already-hold.md)),
and the runtime to data; the core compiles its amount; and the renderer
draws the slip in the Liberation Sans it ships in its `fonts` directory
([0022](docs/decisions/0022-a-report-carries-one-swiss-qr-bill-at-the-foot-of-its-last-page.md)).
Both builders select the bill, from its outline row or its band, and edit
it field by field through report-core's `putPaymentPart`,
`updatePaymentPart` and `removePaymentPart`, which `PART_COMMANDS` lists;
a bill added from nothing starts from report-spec's `QR_BILL_EXAMPLE`,
and report-core warns of SIX's examples until each is replaced
([0039](docs/decisions/0039-a-person-selects-a-reports-qr-bill-and-edits-it-field-by-field-in-either-builder.md)).
An EPC QR code, a component, runs through all four the same way: the EPC's
rules are report-spec's `epc-payload.ts`, its countries `sepa.ts` and its
print `epc-print.ts`, and the IBAN's check digits and the creditor
reference are `payment-reference.ts`, which the QR-bill's rules read too;
the runtime writes the payload, and the renderer draws Austria's caption
in the same Liberation Sans
([0025](docs/decisions/0025-a-report-prints-an-epc-qr-code-held-to-the-epc-rules-beside-the-qr-bill.md)).
A plain QR code is refused where its content opens as an EPC QR code's
payload or a Swiss QR Code, by its first element alone: report-spec's
`paymentHeader` (`payment-header.ts`) finds `BCD` or `SPC` at a text's
start, after lines of nothing, U+001C to U+001E ending one too, in any
case, with white space and default-ignorable code points around it,
ended by any line end Java's, Kotlin's, Swift's or Python's line readers
take, so that any text whose first line is the word alone is refused, a
payload or not; the validator refuses a QR code whose written runs
before its first value open so, and the runtime one whose content
resolves so, a preview's too, each as `payment-in-qr-code`, naming the
code and quoting nothing after the tag, and `qrSymbol` refuses such a
text as `unsupported` for both engines; `MALFORMED`'s
`qr-code-epc-payload` and `qr-code-swiss-payload` are a hand-made
document of each that both engines refuse in the same words; the
runtime's tests hold each writer's payload to the header; and
report-core's `reachChanges` still holds every QR code as a payment,
other schemes remaining
([0099](docs/decisions/0099-a-plain-qr-code-refuses-content-that-opens-as-a-payment-codes-payload-as-the-standards-write-it-and-common-line-readers-take-it.md)).
A report's e-invoice runs through all four: the
block is report-spec's `e-invoice.ts` and EN 16931's rules its
`en16931.ts` and the `en16931-*.ts` beside it, one for each kind of
term, with the closed code lists, which the validator applies to
literals and the runtime to data, and the account rule is the EPC QR
code's; the core binds `invoice`, `vatBasis` and `vatAmount` in an
e-invoice alone; the runtime computes the totals once, in
`e-invoice-totals.ts`, and writes the CII XML, in `cii.ts`
([0027](docs/decisions/0027-a-report-carries-one-en-16931-invoice-written-from-the-values-its-page-prints.md));
and the renderer draws a final render of a Factur-X, and of no other
report, as a PDF/A-3b that embeds that XML as `factur-x.xml` (`pdfa.ts`),
through PDFKit's own document on the last pass, the ICC profile PDFKit
embeds admitted by `scripts/dependency-licences.mjs` by its digest
([0031](docs/decisions/0031-an-e-invoice-is-drawn-as-a-pdf-a-3b-that-embeds-its-xml.md)).
An e-invoice of either kind may be a corrected one, type 384, which names
the invoice it corrects (`corrects`, BG-3), the two together or not at all
(`en16931-correction.ts`'s `correctionBreak`), and hold one `note`
(BT-22), in which a final invoice says what each payment on account was
beside their sum; builder-core's `pairedCorrection` brings or takes the
reference with the type in one step, and a credit note, 381, is refused
([0130](docs/decisions/0130-an-e-invoice-may-correct-another-which-it-names-and-holds-one-note-for-what-was-paid-on-account.md)).
An XRechnung is the same block of the other kind, its German rules
report-spec's `xrechnung.ts`: the host takes its XML from the resolved
document and sends it, and the renderer draws its PDF as a plain copy,
refused unless its header leads with the runtime's
`XRECHNUNG_COPY_PARAGRAPH`
([0038](docs/decisions/0038-a-reports-e-invoice-may-be-an-xrechnung-3-0-whose-xml-a-host-takes-and-whose-pdf-is-its-labelled-copy.md)).
A report that is no e-invoice is drawn as a PDF/A-2b where the host asks,
`pdfa: '2b'`, what a document is drawn as decided once in the renderer's
`pdfa-check.ts`, which refuses a Factur-X, an XRechnung's copy and a
labelled preview as one, and holds the PDF/A-3b's refusals of a title and
a CMYK JPEG, and 0030's bound on an SVG, for it
([0057](docs/decisions/0057-a-report-that-is-no-e-invoice-is-drawn-as-a-pdf-a-2b-where-the-host-asks-for-one.md)).
Both builders select a report's e-invoice, from its outline row after the
bill's, and edit it field by field -- report-builder-core's
`invoice-fields.ts` is a table over every term of either kind, its VAT
categories a list -- through report-core's `updateEInvoice`, Delete
through `removeEInvoice`, `putEInvoice` being a host's, a paste's or a
proposal's; the account it shares with its QR-bill and every EPC QR code
is one edit, `setPaymentAccount`, wherever a person types it, where every
one of them writes it in the report, and the field's own command where
one reads it from the data, which `setPaymentAccount` refuses as
`read-from-data`; `PART_COMMANDS` lists all four, and a payment code added
to such a report pays its account; only its totals and its lines are held
to the page, and an e-invoice is edited and never added from nothing, the
corpus's e-invoice sample a starter
([0044](docs/decisions/0044-a-person-edits-a-reports-e-invoice-in-either-builder-one-term-a-field-in-groups.md)),
and its XRechnung sample one beside it, the Studio's picker naming each by
its kind and its Preview offering a final render's XML, the runtime's,
beside its PDF
([0065](docs/decisions/0065-the-xrechnung-is-a-starter-beside-the-e-invoice-and-a-final-render-of-either-offers-its-xml-beside-its-pdf.md)).
An SVG asset runs through three of them and passes the core by: its rules
are report-spec's `svg.ts` and the `svg-*.ts` beside it, `cleanSvg`, which
cleans the file once where a host approves it into the one form the
renderer draws, and `checkSvg`, which accepts only that form; the runtime
hands both on and refuses an answer past `MAX_SVG_BYTES`; and the renderer
draws only what `checkSvg` accepts, as vectors, behind its own list of
elements in `svg-content.ts` and converter callbacks that refuse, a logo
in the page header or footer counted on every page against
`MAX_SVG_DRAWING`, and one in page 1's own header once
([0030](docs/decisions/0030-an-image-asset-may-be-an-svg-of-drawing-elements-alone-cleaned-once-and-refused-at-print-in-any-other-form.md)).
A font is read once, by report-spec's own reader: `readFont`, in
`font.ts` and the `font-*.ts` beside it, reads a static TrueType font
whole as fontkit, which PDFKit lays text out with, reads it, and says
what it may be embedded as and which characters it draws, or refuses it;
the runtime hands it on, and the renderer reads the faces it embeds
through its `characterMap`
([0040](docs/decisions/0040-a-font-is-read-by-report-specs-own-reader-which-says-what-it-may-be-embedded-as-and-which-characters-it-draws.md)).
A report maps its font tokens to `font/ttf` assets a host approved,
pinned by digest (report-spec's `font-map.ts`, validated in
`validate-font-map.ts`), and prints Latin, Greek and Cyrillic, with the
punctuation, symbols and marks written with them, and nothing else:
`font-scripts.ts` lists the Unicode blocks that print, from `Blocks.txt`
18.0.0, and `refusedCharacter` refuses every other character in any face,
the bidirectional controls among them; the reader bounds a font's outlines
together (`MAX_FONT_POINTS`, `MAX_FONT_OUTLINE_WORK`, `MAX_FONT_COMPONENTS`),
which is what a subset can cost PDFKit, and its line between
`MIN_FONT_LINE` and `MAX_FONT_LINE`. The runtime resolves each face through
the host's `AssetResolver`, the image resolver widened, and reads its bytes
with `readFont` before it hands them over (`lower-fonts.ts`); the renderer
reads each face again in every render, keeping nothing for the next
(`host-fonts.ts`), refuses one PDFKit would draw as another face of the
render by its PostScript name (`face-identity.ts`), removes from its table
directory the layout tables fontkit runs (GSUB, GPOS, GDEF, kern and
`morx`, `strip-layout.ts`, read from the fontkit 2.0.4 a test pins), embeds
the result through pdfmake's virtual files under names of the render's
own, measures each line in the face it prints in and a table's cells by
the one walk that lays them out (`styledRows`), and refuses a face the
family does not map and a character the face lacks, a page field's digits
included; the QR-bill's slip and the EPC caption keep Liberation Sans
([0043](docs/decisions/0043-a-report-maps-its-font-tokens-to-fonts-the-host-approved-pinned-by-digest-and-the-renderer-embeds-them.md)).
The lines a paragraph prints in are said without rendering by the renderer's
third entry, `@formancy/report-render-pdf/lines`, which loads neither pdfmake
nor PDFKit: `lines.ts`'s `paragraphLines` is pdfmake 0.3.11's rule written
again over `linebreak` at exactly 1.1.0, held by `lines.test.ts` to every line
pdfmake laid out over the corpus and by a case to the PDF; and
`measure-canvas.ts`'s `measureOnCanvas` a text's width on a browser's canvas,
taken in the font's own units so that it is PDFKit's number, held in Chromium,
Firefox and WebKit by `lines-in-browsers.test.ts`, the one suite that launches
a browser and the one place the last two run, in faces of the bytes the
renderer embeds, a host's as `withoutLayoutTables` gives them; and
`texts.ts`, which `renderPdfWithBoxes` reads beside the boxes, says where each
paragraph stands on each page, the width a line of it may take and how each
run prints, and hands over the faces, held to the PDF by `texts.test.ts`
([0122](docs/decisions/0122-a-render-says-where-each-paragraph-stands-and-how-it-is-set-and-hands-over-the-faces-it-prints-in.md)).
The Studio's Preview writes a text on its paper by the three, a double
click, Enter on the paper or the viewer's tool opening the properties' own
sentence over the print: report-builder-core's `sentence-lines.ts` turns the
lines a host lays a sentence out in back into its pieces, and says where a
key goes at a line's end; report-builder-react's `Sentence`, exported, is
set in them where it is given a `setting`, which neither builder gives it;
and the Studio's `preview/writable.ts`, `use-paper-writing.tsx` and
`paper-writing.tsx` say which text is written there, open it and cover the
old words until the page has the new, held to the PDF by the browser gate's
`gate-on-paper.mjs`
([0123](docs/decisions/0123-a-text-is-written-on-the-previews-paper-where-it-prints-in-the-lines-and-the-face-of-the-print.md);
the lines
([0121](docs/decisions/0121-the-lines-a-paragraph-prints-in-are-said-without-rendering-by-the-renderers-rule-and-measured-in-a-browser-as-the-pdf-is.md)).
A run of a paragraph may be set below or above the line, in any character
its face draws: report-spec's `BASELINE_SHIFTS` on a run of literal text,
a field, a parameter, an expression or an aggregate in a text component
alone, refused as `misplaced-baseline` wherever else a run is read and as
`unknown-property` on a page counter (`validate-inline.ts`); the runtime's
document carries it and states what it prints as, `SHIFTED_SIZE` and
`SHIFTED_RISE`, pdfmake 0.3.11's own (`document.ts`); the renderer hands
pdfmake its `sub` and `sup` (`content.ts`), gives a line that holds a
lowered run `LOWERED_LINE` of room and counts it (`bound.ts`), and from
pdfmake's own words refuses a word that holds such a run and no run on the
line printing a character as `unsupported`, and one wider than its line as
`content-too-large` (`shifted.ts`); the corpus's `lines.ts` reads such a
run into its line and `shiftedRuns` holds its size and its move on the
PDF; and builder-core's `baselines.ts` sets the characters a builder says
were selected in a text's sentence, or all of it, or a value, or in another
language a run, whole, in one undo step, each a group with its Subscript
and Superscript (0118)
([0061](docs/decisions/0061-a-paragraphs-run-may-be-set-below-or-above-the-line-in-any-character-its-face-draws-and-prints-only-beside-a-run-on-the-line.md)).
A text says what prints when a value it reads is missing, `whenMissing`,
one of report-spec's `MISSING_KINDS` (`when-missing.ts`): the runtime
(`lower-text.ts`) refuses a final render as `no-text-value`, naming the
value by its label, where a preview prints the gap and warns, leaves the
text out, prints another text's runs in its place, or leaves the place
empty, a field or a parameter of white space alone missing as a null is; a
text that says nothing prints the gap as before, and report-core warns of
it, `gap-in-text` (`diagnostics/gaps.ts`), unless a condition proves the
value there (`expressions/present.ts`); a field its other text alone reads
takes the answer with it and leaves the text (`commands/readers.ts`); both
builders ask it under the words of a text that reads a value
(builder-core's `missing-fields.ts`, `scenario-missing.ts`); and
report-forms' generator writes `blank` on a line whose answer may be
missing
([0113](docs/decisions/0113-a-text-says-what-prints-when-a-value-it-reads-is-missing-and-one-that-does-not-is-warned-of.md)).
A component may have a `name`, what a person calls that part, which prints
nowhere and no translation owes a word for (`validate-components.ts`,
`blank-name`); builder-core's `labels.ts` calls the component by it wherever
the editor says one, its kind beside it, and both builders edit it as every
component's last field (`scenario-names.ts`)
([0126](docs/decisions/0126-a-part-of-a-report-may-have-a-name-a-person-calls-it-by-which-prints-nowhere.md)).
For somebody who adapts a template now and then, builder-core works a list
of the page's parts out of the outline, `questions.ts`'s `pageParts`, a
named component, a stack in a column, a line of texts and a heading with
what it `leads` one part each; `askedFields` is the few of a component's
fields asked there, by a table over every kind, and `table-columns.ts` a
table's columns as ticks, `showColumn`, a hidden one a condition that says
no
([0132](docs/decisions/0132-a-page-is-asked-about-part-by-part-each-part-worked-out-from-the-outline-and-each-question-a-field-it-already-has.md)).
The Studio opens on that list beside the page, `apps/studio/src/questions/`,
over the editor its other view, "Build the template", draws a builder of: each part
says what it prints today, and asks through report-builder-react's
`EditorField` and `EditorSamples`, words taken as they are typed and one undo
a visit; report-core's `missingValues` says which values of a text may be
missing; and the starters name their parts by report-corpus's `nameParts`
([0133](docs/decisions/0133-the-studio-opens-on-the-parts-of-the-page-by-their-names-and-asks-each-what-an-office-would-change.md)).
A payment and a picture are asked there too. A payment is one thing wherever
the page names it: builder-core's `followed` (`payment-places.ts`), which every
edit of an account, a BIC or an account's name goes through, changes the bill,
the e-invoice and each code that named the same payment, and the lines that
print it, in every language, and `accountLine` says where a line prints another
account than the code beside it. `checkAccount` (`payment-question.ts`) says
what an account typed would do before it does it, and nothing changes until
the new one, shown under the old, is taken by `setAccount`, its bank's BIC with
it; an IBAN typed over a QR-IBAN takes the QR reference with it, one the data
gives too (`payment-part.ts`'s `pairedReference`); what is typed and not taken
is kept and said to wait (`draft.ts`); and `addImage(file, into)` exchanges a
picture where it stands, in its own proportions, `resizeImage` steps its size
(`image-size.ts`)
([0135](docs/decisions/0135-an-account-typed-beside-the-page-counts-once-it-was-read-under-the-old-one-and-a-picture-is-exchanged-where-it-stands.md)).
That page is worked on where it is printed: builder-core's `page-blocks.ts`
makes a sequence of blocks of the regions that print once, `pageBlocks`, with
a place before, between and after them, `pagePlaces`, and `insertOnPage`,
`moveOnPage`, `removeFromPage` and `addImage(file, { place })` put, move and take
off, the page's white left where it was; the Studio draws a "+" at each place, a
bar that covers no ink and a drag over the paper (`preview/use-arranging.tsx`,
`page-places.ts`), and the same acts under each part of the list
(`questions/part-acts.tsx`)
([0136](docs/decisions/0136-the-page-is-worked-on-where-it-is-printed-in-blocks-a-reader-sees-with-the-same-acts-in-the-list-beside-it.md)).
The head and the foot of every page are filled and moved in that view:
builder-core's `page-running.ts` lists them even where they are empty,
offers text, a picture, a line and a page number, greys a table, a chart,
a signing place and a new page, takes a part that printed once onto every
page, and chooses page 1's top as the page header, a header of its own, or
none; the Studio draws "On every page" in the list, a "+" at the head and
the foot of the paper, and the same acts under each of those parts
(`questions/running-choice.tsx`, `running-acts.tsx`), a billed last page
leaving its foot empty (`preview/use-arranging.tsx`)
([0153](docs/decisions/0153-the-head-and-the-foot-of-every-page-are-filled-and-moved-in-anpassen.md)).
A report's styles stand in the report properties, after the languages:
builder-core's `style-fields.ts` lists them, each with how many places
`style-uses.ts` finds, a jump, add, change and delete; a rename is a new
style, every user and the old one gone, in one step; a used style is
deleted only after a replacement, none allowed; a style Anpassen made
stands under a heading of its own
([0156](docs/decisions/0156-a-reports-styles-stand-in-the-report-properties-after-the-languages.md)).
A value in a sentence, and a table column, print as the chart already
offers: builder-core's `value-format-fields.ts` puts `{name} printed as`
in the value's group and under the column's Value, offers only what fits
the type, holds a format the choices do not know as the report holds it,
and shows an e-invoice refusal on the field; table totals and a payment
part's amount wait
([0157](docs/decisions/0157-a-value-in-a-sentence-and-a-table-column-print-as-the-chart-already-offers.md)).
A report's totals and parameters stand in the report properties, after the
styles: builder-core's `declaration-fields.ts` lists Summen then Parameter,
each with how many places `declaration-uses.ts` finds, a jump, add, change
and delete; the name stays fixed; an unused one deletes without a question;
a used one asks for a replacement, and none is not offered when the payment
part pays that total; a total may take a field or an expression of each
row; Angabe einfügen offers totals as well as parameters; parameters move
through `moveParameter`
([0158](docs/decisions/0158-a-reports-totals-and-parameters-stand-in-the-report-properties-after-the-styles.md)).
The white between two things on it is one measure, however many spacers make
it: `page-whites.ts`'s `pageWhites`, which `setWhite` makes one spacer of so
many millimetres, or none; the Studio hatches it where the render says it is
(`preview/white-bands.ts`), draws its lower edge with what stands under it and
sets it once it is let go (`preview/use-whites.tsx`), and types it there and in
the list (`questions/measure.tsx`)
([0137](docs/decisions/0137-the-space-between-two-parts-is-one-measure-drawn-on-the-page-and-typed-in-millimetres.md)).
A part put beside another stands in a row, a columns block nobody is told of
(`page-rows.ts`: `putBeside`, `setEdge`), its room taken from where some is and no
word broken for it (`page-room.ts`), leaves it by itself with its column kept, and stands at the left, in the middle or at the right (`page-align.ts`:
`alignOnPage`), a text by a style of its own, a picture by a row with room before
it; the Studio finds what the pointer is beside (`preview/sides.ts`) and draws
the edge (`preview/use-edges.tsx`), where a part will land drawn before it is let
go (`preview/asides.ts`), by the widths the page prints (`preview/measured.ts`); a columns block's `gap`, points free between each two,
is the format's, through both writers
([0138](docs/decisions/0138-two-parts-stand-beside-each-other-in-a-row-somebody-pulls-together-and-one-at-the-right-is-in-a-row-with-room-before-it.md)).
Such a row in the report header may say `envelopeWindow`, the side of an envelope
its address is read through, by the post's measures, report-spec's `ENVELOPE_WINDOW`
alone: report-runtime's `addressWindow` finds it for both engines, the PDF renderer
puts it at its height by white it measured (`envelope-window.ts`), a Word file by two
rows that hold page 1's header too (`blocks.ts`'s `bodyNodes`), what has no room is
refused, and the corpus reads both (`check-window.ts`, `check-docx-window.ts`);
builder-core asks it of the address alone (`page-window.ts`: `windowQuestion`,
`setWindow`), and the Studio draws the window (`preview/window-pane.tsx`)
([0141](docs/decisions/0141-an-address-stands-in-an-envelopes-window-whatever-is-over-it-chosen-by-its-side-and-by-no-millimetre.md)).
How one text is written, its size, bold, italic and colour, is asked under its words
and on the bar at it: builder-core's `setFont` and `copyFont` (`page-font.ts`) change that
text alone, by a style nobody else wears (`page-look.ts`: `dressed`), and the Studio draws
it (`questions/font.tsx`), with the mark's own colours offered (`questions/colours.ts`) and
the bar kept under the hand (`preview/use-bar-stays.ts`)
([0145](docs/decisions/0145-how-one-text-is-written-is-asked-under-its-words-and-changes-that-text-alone.md)).
The whole page is written in another family or size by `setPageLetters`
(`page-letters.ts`), the report's `sans` mapped by report-core's `mapFont` or its
`page.textPercent`, which report-spec bounds and the runtime works into every size, so that
no engine knows of it; its tables' columns are fitted to report-render-pdf's `columnNeeds`,
and the Studio carries the families' fonts as scripts (`src/faces/`,
`questions/whole-page.tsx`)
([0147](docs/decisions/0147-all-text-of-a-report-prints-at-one-per-cent-of-its-sizes.md),
[0148](docs/decisions/0148-a-page-is-written-in-another-family-or-size-by-one-press-its-tables-columns-fitted-to-what-the-renderer-says-their-words-need.md)).
A font of one's own is one static TrueType file, read by `readFont`
(`src/faces/own-font.ts`): adding it puts it on the list under "Whole page"
and leaves the page; pressing its row writes the page, after a trial print
([0151](docs/decisions/0151-a-page-is-written-in-a-truetype-file-of-ones-own-read-as-the-renderer-reads-it-tried-once-and-named-yours.md),
[0152](docs/decisions/0152-a-text-is-written-in-a-font-from-the-list-beside-the-page-and-one-that-names-none-follows-the-page.md)).
Each text shows one closed line, "Font: As the page", which opens that list
only when tapped; a text with no choice follows the page, and choosing a
listed font changes that text alone, by a further token `face-1` to `face-8`
(`page-block-font.ts`).
What may be put at a place, a code, a chart, a further table and a new page among
it, is `page-kinds.ts`'s `pageOffers`, with why the rest may not; a table begins as
the one that is there, and a chart as one the host's rows have room for
(`chart-question.ts`: `chartFits`), asked what it shows, by what and in which form
(`chartChoices`, `showChart`), and says why it does not print (`chartFault`); the Studio draws where a page ends (`preview/page-ends.ts`)
([0139](docs/decisions/0139-a-code-a-chart-a-further-table-and-a-new-page-are-put-on-the-page-each-beginning-as-one-that-prints-and-asked-for-in-an-offices-words.md)).
A report may hold up to `MAX_TABLES` tables over its one detail dataset,
but for an e-invoice, whose lines are its one table: a table's optional
`rowsWhen`, a condition read once a detail row in the row's scope, selects
the rows it prints and totals, with its own columns, order, group and
totals, its total rows reading the `table` scope (report-spec's
`validate-table.ts` and `limits.ts`, report-core's
`diagnostics/tables.ts`); the runtime selects each table's rows once and
orders and groups them alone (`lower-table.ts`'s `selectedRows`,
`sort-group.ts`'s `orderTable`, `render-context.ts`'s `tableScope`), a
chart still reading every detail row, and the condition is named as no
word, so every language selects the same rows; and both builders edit a
table's "Show rows only when" and add a further table by duplicating one
([0062](docs/decisions/0062-a-report-holds-several-tables-over-its-detail-rows-each-printing-and-totalling-the-rows-its-condition-selects.md)).
A chart, a component, runs through report-spec, report-core, the
runtime, the renderer and both builders: its rules are report-spec's
`chart.ts`, the palette `CHART_PALETTE` and the
lists beside it, and `validate-chart.ts`, which holds its category and
each series to the detail fields' types and the kinds' own rules, a bar's
or a line's palette to its series among them, as `invalid-chart`, its
bounds `MAX_CHART_SERIES`, derived from the palette, and `MIN_CHART_SIDE`
in `limits.ts`; the core names what it reads in `parts.ts`'s
`READERS.chart`, takes a series alone where a removed field is what it
totals (`readers.ts`), and says of a series rounded with no places, or
twice, as of an aggregate (`diagnostics/chart.ts`), typing it by
`seriesType`, the compiler's `fieldTotalType`; and builder-core's palette
offers it, its default, which labels the rows without a category, held to
the validator
([0052](docs/decisions/0052-a-report-draws-a-bar-line-or-pie-chart-of-its-detail-rows-each-series-a-total-of-one-field-per-category.md)).
Both builders edit every property a chart has, one field each, through
builder-core's `chart-fields.ts`, its series and its colours lists of
groups (`chart-lists.ts`), every edit report-core's `updateComponent` of
one property, a kind or a function the chart cannot take refused on its
field in the validator's sentence; the choices read report-spec's
`CHART_SERIES_TYPES` and `FORMAT_DISPLAYS`, an average brings its
rounding at its field's own places, and Amount is offered in the first
currency the report prints that a chart can read, report-core's
`printedCurrencies`, else its QR-bill's, else CHF (`format-fields.ts`);
the design view draws a chart
as one box named by its kind and its title, and `scenario-charts.ts`
holds both builders to each other
([0093](docs/decisions/0093-a-person-adds-a-chart-in-either-builder-and-edits-every-property-it-has-one-field-each-its-series-and-its-colours-lists.md)).
The runtime resolves a chart into the `chart` block of
`chart-document.ts`, which holds every word it prints and each value's
exact digits beside its text (`lower-chart.ts`): its categories grouped
where a table's rows are (`sort-group.ts`'s `categoryGroups`), at most
`MAX_CHART_CATEGORIES` and a pie no more than its palette's colours, both
refused as `chart-too-many-categories` before anything is totalled; each
series totalled by `totals.ts`'s `totalOf`, the function every aggregate
and group is, in the decimals `seriesType` gives it, so rounded and
refused as an aggregate is; its value axis one, two or five times a power
of ten, exactly, at most `MAX_TICK_INTERVALS` intervals
(`chart-ticks.ts`); a pie's negative value refused as
`chart-negative-share`, and its shares ratios rounded once to
`SHARE_PLACES` (`decimal.ts`'s `ratioRounded`) and printed by
`format.ts`'s `percent`, which refuses rather than rounds again
([0055](docs/decisions/0055-the-runtime-resolves-a-chart-exactly-its-totals-as-every-total-and-every-word-it-prints.md)).
The renderer draws the block, laid out by Apache ECharts 6.1.0 and drawn
by pdfmake ([0058](docs/decisions/0058-the-renderer-lays-a-chart-out-with-apache-echarts-and-prints-its-marks-and-its-words-where-echarts-placed-them.md)): `check-chart.ts` holds it, before anything is laid out, to
where it stands, the runtime's bounds, its parts, its words and its
numbers, and weighs a render's charts together, refusing them past
`MAX_CHART_DRAWING`; `chart-draw.ts`, the one module that imports
ECharts' code, which
`render.ts` loads through `loadOnce` for the first chart with marks, so
that a browser loads it as a chunk of its own, lays it out three times, a
pie twice, the plot only snapped, and refuses as `content-too-large` words
that would meet, leave the box or stand in the plot, category names that do not fit across
over three lines, broken at their spaces and never turned
([0140](docs/decisions/0140-a-name-with-no-room-under-its-bar-is-broken-at-its-spaces-over-at-most-three-lines.md)), a plot too short for two tick
labels and bars under `MIN_BAR_WIDTH`, measured, its words held by
their one rule, `chart-held.ts`, which an empty chart's words meet too;
`chart-measure.ts`
replaces zrender's platform for one layout, answering in the widths each
engine's `widths` measures in the faces the render embeds
(`chart-faces.ts`, each named by the digest of its bytes);
`chart-option.ts` hands ECharts the ticks' places, each value's worked
out in BigInt, a pie's exact shares and every word by index, so that it
decides no number and no word; `chart-svg.ts` holds the SVG ECharts
writes to what 6.1.0 was seen to write and takes its words out, after
`chart-arcs.ts` writes a pie's arcs again on its own circle;
`chart-content.ts` prints one unbreakable stack, the marks through the
converter and each word as pdfmake's text where ECharts placed it; and
`chart-empty.ts` places a chart with nothing to draw without ECharts.
A report's first page may print a header of its own, or none, in place
of the page header, through all four and both builders: report-spec's
optional sixth region, `firstPageHeader`, between the report header and
the page header in `REGION_NAMES`, named by `OPTIONAL_REGIONS`, read by
name in `validate.ts` and walked only where a report holds it
(`heldRegions`), its presence the choice and its empty list none, a page
field refused in it by `validate-inline.ts`; report-core's
`putFirstPageHeader` and `removeFirstPageHeader`
(`commands/first-page-header.ts`); the runtime's
`ResolvedDocument.firstPageHeader`, headed with every label the page
header carries; the renderer's `definition.ts` drawing it in page 1's
background, page 1's body moved by the difference between the two
headers' rooms, `render.ts` measuring it in a pass of its own, a kept
block held to the later pages' body and a block of fixed height to the
shorter, and `check-images.ts` counting its drawings once; the corpus's
`FIRST_PAGE_FIXTURES`, apart from `ALL_FIXTURES`, and `regionsOn`, which
reads page 1 by its own header; and builder-core's `report-fields.ts`,
the report's properties choosing it, and `scenario-first-page.ts`
([0060](docs/decisions/0060-a-reports-first-page-may-print-a-header-of-its-own-or-none-in-place-of-the-page-header.md)).
A report marks where each signer signs and dates through all four:
report-spec's `signingPlace` component (`signing-place.ts`,
`validate-signing-place.ts`), a role for its signer, a mark of
`SIGNING_MARKS`, a box each side at least `MIN_SIGNING_PLACE` and a
caption of text, fields and parameters, at most `MAX_SIGNING_PLACES` a
report, refused in a page region as `misplaced-signing-place` and in a
report that carries an e-invoice as `signing-place-in-e-invoice`; a
caption that prints nothing -- white space and default-ignorable code
points alone, report-spec's `blankText` (`blank.ts`), by which
`blank-translation` reads a translation too -- refused as
`blank-caption` by the validator where every run is literal and by the
runtime where a final render's values leave it so, a preview printing
its bare rule, and by the renderer as `unsupported` where a place names
its signer, while a caption that reads a field or a parameter is taken
where it is written
([0100](docs/decisions/0100-a-signing-places-caption-prints-words-and-one-of-white-space-alone-is-refused-where-it-is-written-and-where-a-final-render-reads-it-so.md));
report-core's `READERS` naming what its caption reads; builder-core's
palette offering it, unavailable beside an e-invoice and at
`MAX_SIGNING_PLACES`, a new place signing for the report's last role,
and `signing-place-fields.ts` editing its role, its mark, its box and
its caption, each one `updateComponent`, the design view drawing it as
one box named by its mark, its role and its caption
([0094](docs/decisions/0094-a-person-adds-a-signing-place-in-either-builder-and-edits-its-signer-its-mark-its-box-and-its-caption-one-field-each.md));
the runtime's `signingPlace` block,
its signer named in a final render alone; and the renderer drawing it as
one unbreakable stack, its room, a rule along its foot marked with its
index (`PLACE_MARK`) and its caption under it, with `renderPdfWithPlaces`
beside `renderPdf` in both entries, the one render, returning `{ pdf,
places, digest }`: each place's page, that page's size and its box, read
in `finish` from the pages pdfmake handed PDFKit's document
(`places.ts`'s `readPlaces`, `_pdfMakePages`, which `pdfmake.test.ts`
pins) and never from the hook's `startPosition`, a mark found other than
once or a rule drawn otherwise than a place's refused as `unsupported`,
`renderPdf` reading none, a preview reporting none, and
`pdfa-check.ts` refusing a place beside an e-invoice; the corpus's
`check-places.ts` holds each reported place to its rule and its caption
on the PDF, `placesDrawn` among `verify`'s checks; and the Word writer
refuses a place as `unsupported`, naming it
([0071](docs/decisions/0071-a-report-marks-where-each-signer-signs-and-dates-and-the-renderer-says-where-each-place-landed-on-the-pdf-it-drew.md)).
Where every component landed is read the same way: each block of the
runtime's document names the component it was resolved from, and each
table column the report's column; `renderPdfWithBoxes`, beside them in
both entries, the one render, returns `{ pdf, boxes }`, each component's,
column's and the QR-bill slip's box on each page and its depth,
`boxes.ts`'s `markBoxes` marking every run, image, SVG and vector of the
final pass's definition with the subjects whose nodes enclose it and
`readBoxes` reading the marks back from `_pdfMakePages`, what it cannot
measure refused as `unsupported`; `boxAt` picks the smallest box at a
point, the deeper of two as large; the corpus's `check-boxes.ts` holds
every run in a box on its page and the runtime's own words in none; and
the Studio's Preview draws every render so, selects by a click what
printed there and outlines what is selected on the paper
([0102](docs/decisions/0102-a-click-on-the-previews-paper-selects-what-printed-there-and-the-paper-outlines-the-selection-where-the-renderer-says-each-component-landed.md)).
`@formancy/report-signing` writes that result as an envelope definition
for the Docusign™ eSignature REST API v2.1, which the host posts with its
own account: `envelopeDefinition`, in `envelope-definition.ts`, takes
the render by a type of its own, `RenderWithPlaces`
(`render.ts`), and gives the request's JSON text -- one document, the PDF
in base64 (`base64.ts`, ES2023's library alone); a signer for each role a
place names, numbered in the order of its first place; a Sign Here or a
Date Signed tab for each place by its mark, through a table typed by
every `SigningMark`, at its page and its box's corner rounded to whole
points, labelled by its id -- or throws a `SigningRefusal` of
`SIGNING_REFUSAL_CODES`, whose message names a role and a limit and
quotes nothing of the host's: no place, a PDF whose SHA-256 is not the
render's digest, a render that is no render, a place's box past its page,
a role and its signers out of step, a text past the API's bound in UTF-16
code units (`texts.ts`), an email, a routing order, more than
`MAX_SIGNERS` and a body past `MAX_ENVELOPE_BYTES`, `MAX_REQUEST_BYTES`
less a `HEADER_HEADROOM_BYTES` chosen for the headers it never sees
(`envelope-definition-limits.ts`), its size reckoned before the PDF is
hashed or encoded. The digest shows the PDF is the one the render named,
not that the places were read from it, so a host hands the render over
as `renderPdfWithPlaces` returned it. It sends nothing and holds no
account, token or address. `openapi.test.ts` holds every property it
writes to an excerpt of the service's OpenAPI file at one commit, by that
file's digest, kept in `fixtures/openapi/` outside the manifest's
`files`; the install gate's `signing` host holds the writers with what
they declare alone -- report-spec, and the runtime with report-core,
`@formancy/expressions` and uqr -- and neither Node's types nor the DOM's, its
`packed-files.mjs` the tarball to its manifest, README, licence files and
`dist/`, and the Node host writes the envelope of a render the packed
renderer drew (`envelope-definition.ts`); nothing here has sent one, the
check by hand before the release put off by the owner. The
product pages do not name the service, and the mark is written as 0072's
"The name and the words" says
([0072](docs/decisions/0072-a-final-render-and-the-places-it-reports-are-written-as-an-envelope-definition-for-a-signing-service-which-the-host-sends-with-its-own-account.md)).
Beside it, `envelopeCreatePayload`, in `envelope-create-payload.ts`,
writes the same render and the runtime's resolved document it was drawn
from as the payload of an envelope for the Documenso API v2, a service a
host may run itself: `{ payload, pdf }`, the JSON text of the part
`payload` of `POST /envelope/create` -- a `SIGNER` for each role, a
`SIGNATURE` or a `DATE` field for each place on the first file, each
edge in percent of its page rounded to `PAYLOAD_POSITION_PLACES`, the
envelope's signing order and distribution the host's every time -- and
the render's very bytes for the part `files`, which the host uploads as
one multipart request with its own key. What both writers refuse of a
render, its places and its signers is shared (`places.ts`, `signers.ts`,
`texts.ts`'s `heldText`); the payload's writer refuses besides, as
`placeholder`, a document any of whose strings holds two opening braces
together or one that ends it or a line of it, white space aside, the
service scanning the PDF for placeholders,
read by one walk of the document as data with no case for any kind of
block (`placeholders.ts`), so report-signing depends on report-runtime for
that type and none of its code, which `runtime-types.test.ts` holds; it
reads the document it is handed,
which nothing binds to the render, and bounds no size, the service
stating none. `documenso-shapes.test.ts` holds the payload to the facts
read of the service's OpenAPI file and documentation, typed by hand with
the address each was read at, nothing of the AGPL service's copied; the
Node host writes the flat handover's payload (`envelope-create-payload.ts`,
its starter copied in `handover.ts`); no test sends one, one sent by
hand to the service's own image run locally was accepted, each field on
its place, and no
product page names the service
([0091](docs/decisions/0091-a-final-render-and-the-places-it-reports-are-also-written-as-the-payload-of-a-self-hosted-signing-services-envelope-which-the-host-uploads-with-the-pdf.md)).
A report may be written in several languages: its own `locale` and the
`translations` beside it, each a language's words keyed by their exact
text in the report's own and the expressions that print words keyed by
their source. Report-spec's `translation.ts` is the one walk of the words
a report prints, `NOT_WORDS` every other string with its reason,
`validate-translations.ts` holds each language to the rules every report
is held to, and `report-in.ts`'s `reportIn` writes the report in a
declared locale; report-core diagnoses each language as a report
(`diagnostics/words.ts`'s `languageDiagnostics`), a word missing being
`word-missing`, an error of that language alone, and edits one through
`addLanguage`, `removeLanguage`, `translateWord` and
`translateExpression`; the runtime prints in the locale a render names,
the report's own or a declared one exactly, refusing a render only for
its own language's errors (`languages.ts`), every word, value, row
order, a form's labels and the slip's headings in that locale and never
another's; and both builders edit one language at a time (builder-core's
`languages.ts`)
([0063](docs/decisions/0063-a-reports-own-words-are-written-in-each-language-it-declares-and-a-render-names-the-one-it-prints-in.md)).
`@formancy/report-render-docx` writes the resolved document as a Word
file, beside the renderer and never through it: `renderDocx`, in
`render.ts`, synchronous, gives the bytes or throws the runtime's
`RenderRefusal`, on the runtime, `fflate` at exactly 0.8.3, which zips
the file, and `pako` at exactly 3.0.2, which inflates a PNG's image data
as zlib does, alone. `check.ts` refuses before a byte is written, once
`fonts.ts` has read the faces, by where a thing stands: the creation
date and the title, what belongs to the PDF of the document itself, the
page, then each region's blocks in document order, the pictures'
bytes, and a QR-bill's payment part last. It refuses what belongs to the PDF (`pdf-only.ts`:
the document that carries an e-invoice, which is written from its copy
instead, a preview the runtime labelled, and an XRechnung's PDF copy);
what nobody has seen Word print as the PDF
does (a JPEG its Exif block turns, by report-spec's
`JpegHeader.orientation`, or of four components, in `assets.ts`, which
reads every picture's bytes as the renderer does, a PNG's image data
inflated by pako to one whole zlib stream of its scanlines; an SVG that
covers a box of other proportions, and a table or a page break in a
framed section); what no engine prints, by the PDF renderer's code and
subject; what Word's units do not state; and what is past `limits.ts`'s
`MAX_DOCX_PARAGRAPHS`, a rectangle and a section's frame two of them
(`ONE_CELL_TABLE`), `MAX_DOCX_CHARACTERS`, `MAX_DOCX_RUNS`, a line ending
one of them, `MAX_DOCX_PICTURES`, `MAX_DOCX_MEDIA_BYTES` and
`MAX_DOCX_IMAGE_DATA`, the renderer's `MAX_IMAGE_DATA` stated again and
counted from a picture's header before a PNG is inflated, and
`MAX_DOCX_CODES` and `MAX_DOCX_CODE_MODULES`, a file's codes and the
modules of their symbols, and `MAX_DOCX_CHARTS`, `MAX_DOCX_CHART_POINTS`
and `MAX_DOCX_CHART_DIGITS`, a file's charts, their points and a
number's digits.
`xml.ts` is the one place a string becomes markup, a type of its own, and
`check-text.ts` holds every string to what a report prints and XML
holds; `fonts.ts` names a mapped token by its normal face's name ID 1,
report-spec's `FontNames.legacyFamily` beside a typographic family,
refuses a family of more than `MAX_DOCX_FAMILY_LENGTH` characters, which
is what Word reads of one, says what a family within it is written
longer, which the walk counts with the characters, and embeds none;
`look.ts`, `rows.ts` and `widths.ts` state again what the
document leaves to an engine, held to the PDF by `against-pdf.test.ts`;
`units.ts` rounds once; `nodes.ts`, `blocks.ts` and `table.ts` map the
blocks and mark what is kept, `wml.ts` writes them in ECMA-376's order,
and `package.ts` zips the parts, every entry dated 1 January 1980 by a
date made as the file is written, so the same document is the same
bytes. Lines, pages and their count are
Word's. The Studio's Preview offers the file as Download Word, or says
why the writer refused it
([0068](docs/decisions/0068-a-report-is-written-as-a-word-file-by-a-writer-of-its-own-and-what-belongs-to-its-pdf-is-refused.md)).
A QR code and an EPC QR code are in the file as pictures. What decides a
code's symbol, and what refuses one, is report-runtime's, below both
engines: `qrSymbol` and a QR-bill's `swissSymbol` in `qr-symbol.ts`,
`epcSymbol` in `epc-symbol.ts`, on `uqr` at exactly 0.1.3, the runtime's
dependency and no engine's, `qrSymbol` and `epcSymbol` given the width a
code stands at and `swissSymbol` its payload alone, each throwing the
`RenderRefusal` an engine refuses with; the renderer's
`qr.ts` and `epc.ts` are the drawing alone. The writer's `codes.ts` asks
the rule once, where `check.ts` meets a code, holds a file's codes to
their bounds, and maps one to a picture's paragraph exactly its size, or,
in Austria's frame, to an empty line kept with a table of one row at
least the frame's height -- the picture in a cell bordered on each side
by half a module, and beside it, outside the line, "Zahlen mit Code" in
Arial in a cell turned `btLr` -- and an empty line under it;
`code-png.ts` makes the picture, a PNG of one bit a pixel, whole pixels a
module (`modulePixels`: `CODE_RESOLUTION` to the inch, `MAX_CODE_SIDE` a
side at the most), a repeated scanline nothing but PNG's filter, deflated
by fflate, the same bytes for the same symbol. The corpus proves a code
on that picture: `docx/png.ts` reads the PNG back by its own walk and
Node's zlib, `code-picture.ts` holds its pixels to a symbol in whole
pixels a module, four modules in from every side (`codeGrid`), and has
ZXing read them (`readPictureCode`), through `codes.ts`'s `codesIn`,
which refuses a code read only mirrored, turned or light on dark, a
PDF page's too: the grid cannot tell a symbol from its mirror, nor ZXing
one from a symbol in a larger square. `check-docx-codes.ts` holds each
code to its document, and the picture's version to ZXing's, which is why
`verifyDocx` is waited for, `readDocxCodes` reads a file's codes for a
test, `CODE_FIXTURES` are the documents both engines draw, and each way
a code is refused is a document of `MALFORMED`
([0074](docs/decisions/0074-a-qr-code-and-an-epc-qr-code-are-written-into-a-word-file-and-what-refuses-a-code-stands-below-both-engines.md)).
A chart is in the file as Word's own chart, from the runtime's block
alone, with no ECharts: `charts.ts` holds which of a chart's words
print, trimmed, and the face they are set in, maps a chart with
something to draw to a paragraph of one inline chart exactly its box and
one with nothing to draw to a cell at least as tall, its title and its
empty text in its middle, and counts it; `chart-xml.ts` writes the part,
`word/charts/chartN.xml`, DrawingML's `c:chartSpace` -- literal data
(`c:strLit`, `c:numLit`), so no workbook, no formula and no
relationship, each value the block's digits through `xml.ts`'s
`decimal`, the value axis the lowest and the highest tick and their
step, a value's label a point's own text, and what DrawingML leaves to
Word unless it is said, said; the value axis's labels alone are Word's;
`chart-exact.ts` reads a number's digits into BigInt; and
`chart-check.ts` states again what no engine prints of a chart's block,
the renderer's `check-chart.ts`, by its codes, and holds a file's
charts to their bounds, each before the work it bounds. What the
renderer refuses of ECharts' layout the writer writes: the layout is
Word's. The corpus proves a chart on its part: `docx/chart-vocabulary.ts`
is the closed vocabulary of a `c:chartSpace`, `docx/chart.ts`'s
`readChart`, over `docx/chart-parts.ts`, `docx/chart-series.ts` and
`docx/chart-axes.ts`, holds a part to the one form a report's chart is written in
and to leading nowhere, `check-docx-charts.ts` holds each chart to its
block, `docxCharts` reads a file's charts for a test,
`docx/testing/hand-charts.ts` is the file typed out by hand those are
proved on, and `fixtures/malformed-charts.ts` the charts of `MALFORMED`
([0076](docs/decisions/0076-a-chart-is-written-into-a-word-file-as-words-own-chart-from-the-runtimes-block-and-no-workbook.md)).
A QR-bill's slip is in the file on a page of its own, its last section.
What refuses a bill and where each part of its slip stands are
report-runtime's, below both engines: `checkQrBill` in `bill-check.ts`,
which asks an engine one thing, whether its face draws a text
(`BillUndrawn`), and `slip-print.ts`'s `SLIP_RECEIPT`,
`SLIP_PAYMENT_PART`, `slipBlocks` and the constants beside them, with
the code's `SWISS_CODE_SIZE` and `SWISS_CROSS`; the renderer's `bill.ts`
is its glyphs' answer and its `slip.ts` the drawing, scissors and all.
The writer's `slip-plan.ts` plans a slip before a byte is written: the
runtime's rule, each value broken into lines (`broken`: at a space,
after a hyphen that no digit follows, inside a word only where it is
wider than a line), every other text held to its place on one line, and
each part's information to its section's height, in the renderer's
words, by the widths `slip-widths.ts` states -- Liberation Sans 2.1.5's
advances for the characters SIX allows a bill, which
`slip-widths.test.ts` holds to the renderer's font files -- in the face
it names, Arial (`SLIP_FAMILY`), with Liberation Sans as its other name
in the font table. `slip.ts` maps the plan to the page: the instruction
to separate and a table of one row and three cells, every paragraph a
line or white of an exact height, in twentieths of a point summed once,
its amounts tables of their own, a blank field a table of four corner
marks, its lines borders with no scissors, no line shorter than its
face's own at its size (`faceLine`: the payment part's 10 pt on 11.2 pt,
where SIX's pitch is 11), which would cut ink, and no row that holds
text of an exact height, which would cut a line; `slip-code.ts` draws the
Swiss QR Code, a PNG of whole pixels a module with no quiet zone and
the Swiss cross in its pixels; `package.ts` ends the report's section
with the last paragraph its body holds and gives the slip's an empty header and
footer where the report prints one; and `page.ts` is the report's paper.
The corpus proves a slip on its page: `docx/read.ts` reads the two
sections apart (`Docx.slip`), `check-docx-slip.ts` holds every line to
where the exact heights the file states put it, by SIX's millimetres
written out there, and the code's pixels to a symbol with the cross
(`swissVersion`), which ZXing reads with the white the slip leaves
around it, `readSlipCode` reads a file's slip's code for a test,
`docx/testing/hand-slip.ts` is the file typed out by hand those are
proved on, and `fixtures/bills.ts` the bills both engines' tests draw
([0075](docs/decisions/0075-a-qr-bills-slip-is-written-into-a-word-file-on-a-page-of-its-own-and-every-line-of-it-is-shown-to-fit.md)).
A report that carries an e-invoice is written into a Word file as its
copy, never as the invoice: the runtime's `resolveReport` takes
`eInvoice: 'copy'` and resolves a final render whose every header opens
with the copy's label, in the render's language, and which carries no
XML (`e-invoice-copy.ts`: `E_INVOICE_COPY_LABELS` by kind and language,
`eInvoiceCopyParagraph`, frozen, and `readCopyLabel`, by which an engine
knows a copy; `page-label.ts` is the paragraph every label is), refused
as `no-e-invoice-copy` of a preview, in a language no label is written
in, and as any other value; the writer's `copy.ts` holds every header to
that label and decides no word of it, `package.ts` writes it once more
as the header of a slip's page, 5 mm down and in (`COPY_LABEL_INSET`),
and `pdf-only.ts` still refuses the document that carries the XML, in a
sentence that says to ask for the copy, and an XRechnung's PDF copy, its
XML taken off, by the label on either header; the renderer's
`pdfa-check.ts` refuses a copy as a PDF/A-2b, whichever header carries
its label; the corpus's `check-docx-copy.ts` holds
every header the file states to the label, a slip's page's among them;
and the Studio's `preview/pipeline.ts` resolves an e-invoice's final
render once more as the copy for Download Word alone
([0077](docs/decisions/0077-a-report-that-carries-an-e-invoice-is-written-into-a-word-file-as-the-copy-the-runtime-labels-on-every-page.md)).
`@formancy/report-documents` is the one reader of PDFs, beside report-spec,
which holds no PDF engine, and nothing calls it yet: `readDocument`, in
`read.ts`, reads a PDF's bytes whole, synchronously, into a neutral model
of its own (`model.ts`) that no pdf-lib type leaves, which
`scripts/documents-declarations.test.mjs` holds of its built declarations,
or refuses them with
one of `DOCUMENT_REFUSAL_CODES` in its own words, a page and an annotation
by its own count and never a byte of the file, and never throws. It drives
`@pdfme/pdf-lib` 6.2.8's object grammar with a strict loop of its own
(`parse.ts`, `xref.ts`), every token but the keywords, both containers and
a cross-reference stream's rows read by its own code (`grammar.ts`,
`reading.ts`), and inflates with `pako` 3.0.2 from one budget a document
(`inflate.ts`); every bound is `limits.ts`'s, held before the work it
bounds and measured at it and one past it in Node, the costliest in
Chromium too, one count of values a document, on which each decoder, each
annotation a page lists, the encryption peek and each walk the closure
makes again are counted. The pages are read
as a viewer shows them (`page-tree.ts`, `pages.ts`), their annotations
flattened by the print rule (`annotations.ts`), every object they draw
with collected (`closure.ts`), an image held to its pixels and passed on
undecoded (`images.ts`), an inline image ended only where the PDF.js the
corpus pins ends it (`inline-images.ts`, `inline-end.ts`, `MIRRORED_PDFJS`,
which `scripts/mirrored-pdfjs.test.mjs` holds), and what does not survive
printing counted and never named (`notices.ts`); an encrypted, damaged,
shadowed or layered file, XFA, NeedAppearances, an annotation that would
print otherwise than a viewer shows it, a filter it does not decode (LZW,
Crypt, a TIFF predictor), a stream in another file, and a form or an image
that names one to print in its place (`/Ref`, `/OPI`) are refused;
pdf-lib's own name pool is never fed a file's names, and its PNG decoder,
UPNG, never called (`read.test.ts`)
([0054](docs/decisions/0054-a-pdf-is-read-by-one-reader-of-its-own-which-refuses-what-it-cannot-bound.md)).
`@formancy/report-data-provider` reads that data from a Formancy Data 0.10.0 server
through `@formancy/data-client`, as the person whose token the host
supplies, labelled best-effort
([0016](docs/decisions/0016-the-data-provider-reads-formancy-data-0-1-0-best-effort.md)).
`@formancy/report-server-core` holds who may do what -- one actions table
over the host's verified identity -- the wire, the audit port, the use
cases that decide a tenant's drafts and images over a store's port,
`TemplateStore`, judged by report-spec, and those that decide what an
author asks the embedder's model over a completer's port, `Completer`, in
formancy's server-core's shapes, with no Node; `@formancy/report-server`
is the server over it, on Fastify: the host's token verified offline by
Data's verifier, the tenant from a required claim, `/health`, `/v1/whoami`,
a template's draft and the images it declares, and `GET /v1/model` and
`POST /v1/model/complete`, an author's alone, asked under report-ai's
briefing for the kind once the page's digest is the server's, and nothing
else, a path that is not plain refused before any route, a trusted-proxy
list that would trust every client of a family refused as
`@fastify/proxy-addr` matches it, its settings read once by `main.ts`, its
image built and run by the `container` gate, with no model, and not
published
([0046](docs/decisions/0046-report-has-a-server-of-its-own-over-the-hosts-verified-identity.md),
0047, [0084](docs/decisions/0084-a-model-is-asked-through-the-host-and-reports-server-asks-the-completer-its-embedder-gives-under-the-briefing-it-writes.md)). A draft is one per template of a tenant, the template named by its
report's `id`, saved from the version `If-Match` names, its revision and
its record's digest (`draftTag`), and refused 412 `draft-changed` from a
stale one, nothing written, the swap a hard link in
`file-store.ts` on the directory `FORMANCY_REPORT_STORE_DIR` names; checked
by `validateReport` on the way in, a font refused, and served as saved by
its record's digest, with `savedBy` the token's subject; an image kept by
its digest once report-spec has read it; no body read before the token,
and the body bounded by report-spec's `MAX_REPORT_BYTES`.
`@formancy/report-client` asks it over the host's fetch, with no Node,
answering every refusal but `completeModel`'s, which it throws in the
server's sentence for report-ai's `askThrough` (0084), and following no
redirect
([0049](docs/decisions/0049-a-templates-draft-is-kept-by-the-report-server-one-per-tenant-saved-by-compare-and-swap.md)).
`@formancy/report-forms` reads that data from a formancy form's
submissions, against the exact form version that collected each, as the
host hands them over, fetching nothing: each version validated by the
pinned `@formancy/spec` and named by the `schemaHash` computed of it, its
scopes indexed once and held to formancy's `modelDataPaths`
(`version.test.ts`), every field the report reads checked against each
version before an answer is read, formancy's kinds mapped once in
`kinds.ts`, a number by its digits or refused (`numbers.ts`), labels from
that version in the locale the render names (0063), and the data
host-captured, its
source naming each submission and its version; the binding is
report-spec's, on the dataset contract (`validate-form-binding.ts`)
([0042](docs/decisions/0042-a-report-reads-a-formancy-forms-submissions-against-the-exact-version-that-collected-them-as-the-host-hands-them-over.md)).
Its `generateReport` starts a report from a form version: a first draft in
model order (`generate-walk.ts`), each field typed by `KINDS`, bound as a
read finds it and never null only where the version proves it answered
(`generate-fields.ts`), its labels read as formancy reads them, on one
line, and refused where no font draws them (`generate-labels.ts`), laid
out a line per answer and a section per group on an A4 page that gives
each of its table's columns `MIN_COLUMN_WIDTH`, landscape where portrait
does not (`generate-layout.ts`), the version named by its hash, and
`notes` by `NOTE_CODES` of what it left out and assumed, quoting none of
the form's words; what the format or the page cannot hold is refused,
never cut to fit
([0045](docs/decisions/0045-a-report-generated-from-a-formancy-form-is-a-deterministic-first-draft-and-what-it-left-out-is-listed.md)).
Its `reviewFormVersion` reviews a new form version for a report: a version
that holds a field the report reads, or the detail's repeater, elsewhere
than the binding reads it, not at all, or as another kind blocks that
report's submissions of it until a resolution is applied, and every other
version prints, a later one that keeps a field where a followed rename put
it among them. It compares the version through formancy's `diffSchemas`
with each version the report names, which the host hands over with any
other it keeps, and offers report-core commands as data computed against
the report's hash (`review-fields.ts`, `review-resolutions.ts`): a declared
rename first, labelled declared and never followed by itself, which moves
the binding to where the field is now and keeps every version handed over
reading as it did, or where the rename put the field if it already holds it
there; a path a version the report names reads, where the diff finds the
same field; nothing printed from that version; another type; or the field
removed with its readers by report-core's `removeFieldWithReaders` -- a
relabel's texts as one `batch` -- and nothing that changes what the payment
part or the e-invoice prints, each change of a field's type judged by the
compiler over the expressions report-core's `fieldReaders` says it reaches.
A path is never guessed from a name; a relabel is offered, and a new field
or a reused key said, never followed; the override per version is the
binding's, keyed by the version's hash
([0048](docs/decisions/0048-a-form-version-that-removes-moves-or-retypes-a-field-a-report-reads-blocks-that-reports-submissions-of-it-until-reviewed-anything-else-prints.md)).
A form's signature and photos print in the header alone: `kinds.ts` reads
a file field there as an `image` by its place, `member` `"1"` the first,
and as an `integer` by `count`, how many it holds, which no other kind
is read by, and a signature as an `image` by `drawn`
and a `string` by `typed`, a row reading the count and the typed name
alone; `signature.ts` writes a drawn mark as an SVG of one stroked path, a
subpath a stroke, in the version's box widened by half its stroke, which
report-spec's `cleanSvg` cleans, a box it draws no mark in (`boxRefusal`,
`MAX_SIGNATURE_RATIO`) refusing a submission signed by drawing alone and
blocking the review on the mark, and reads formancy's
unsigned, restated from its `answered.ts`, as null; `files.ts` reads each
photo from the bytes the host's `files` lookup hands over, asked once
every other answer is read and never past `MAX_ASSET_BYTES`, known by its
bytes as one of `PHOTO_TYPES`, a PNG or a JPEG, held to its stored size
and to `imageHeader`, written again by report-spec's
`withoutImageMetadata` (`image-metadata.ts`: a JPEG cut at its first
image's end, its orientation and the segments a decoder reads alone kept,
a PNG the chunks its pixels print from, either read again), and pinned by
`assetDigest` as the asset `form-image-<n>`, the
read's `images` answering the runtime for exactly those; `filesToRead`
lists the stored files a read would ask for; the generator lays both out
(`generate-media.ts`), the typed name on the label's line, the mark under
it and, where `accept` admits `PHOTO_TYPES` alone, up to
`MAX_GENERATED_PHOTOS` places two to a row, every box a
hundredth inside the renderer's line; and the review reads them as any
field, no type offered to or from an image
([0070](docs/decisions/0070-a-formancy-forms-signature-and-photos-print-as-image-fields-a-drawn-mark-as-the-drawing-of-its-strokes-and-each-photo-from-the-bytes-the-host-hands-over.md)).
`@formancy/report-builder-core` is the editor model over that session, and
`@formancy/report-builder-react` and `@formancy/report-builder-angular` render
it natively; `BUILDER_SCENARIOS` in the core is what both must do
([0012](docs/decisions/0012-the-builders-are-native-and-share-one-session.md)).
An image a person adds runs through report-spec's `sniffImage`,
`imageHeader` and `assetDigest`, report-core's `nextAssetId` and
`addAsset`, and builder-core's `addImage`, into the host's `ImageStore`,
keyed by digest, before the report declares it
([0033](docs/decisions/0033-a-person-adds-an-image-in-either-builder-and-the-host-keeps-its-bytes.md)).
The toolbar is builder-core's `toolGroups`, in `toolbar.ts`, which each
builder draws: four named groups, the history, the selection's tools, the
zoom and the views, every tool but Move to… and the views an icon named by
its title, the selection's tools dimmed together and never coming or
going, and the views a switch pressed while their panes are shown, by the
window's answer to `ONE_PANE`, which `css.test.ts` holds to the
stylesheet's query, a press showing a pane and never hiding one, the
problems' view counting them, their list as high as what it holds
([0103](docs/decisions/0103-the-toolbar-stands-in-four-groups-the-core-decides-its-tools-icons-and-its-views-one-switch-that-says-which-panes-are-shown.md)).
The data the report reads is a pane beside the outline: `data-fields.ts` lists
its fields by dataset, and one placed, by a drag or the place chooser, is
builder-core's to make -- a text that prints it, an image, a column at a
place between two (`columnTargets`), or a table where the report has none,
in the format a generated report gives it (`printedField`) and a width
chosen from what the starters print
([0106](docs/decisions/0106-the-data-a-report-reads-is-a-pane-of-its-fields-and-one-placed-is-a-text-an-image-or-a-column-that-prints-it.md)).
The page is edited on itself: a double click, or F2 in the outline, opens
the selection's words over its box (`writing.ts`), and an edge of it is
drawn to another width by a pointer (`widths.ts`), the page laid out so and
the report as it was until it is let go of; both write the properties' own
fields through the one `property-edits.ts`
([0108](docs/decisions/0108-a-texts-words-are-typed-and-a-width-is-drawn-in-the-design-view-through-the-properties-own-fields.md)).
A text's words and the values among them are one field, there and in the
properties: `sentence.ts` writes its runs as a string, each value one
private-use character, and the string back as runs, `sentence-draft.ts`
says what a key, a paste or a value put in makes of it, and each builder's
`sentence.tsx` or `sentence.ts` draws it in an element the browser edits;
in another language a field a run
([0118](docs/decisions/0118-a-texts-words-and-the-values-among-them-are-typed-as-one-sentence-a-value-one-character-of-it.md)).
Under it stands what each of a host's sample customers reads: the runtime's
`readTexts` hears from `lower-text.ts` what becomes of every text for one data
set, builder-core's `samples.ts` is given a name and a reader each, never
their data and never for a model, and the corpus's `starters/customers.ts`
has three for each starter, whose page the Studio's Preview prints where
chosen
([0119](docs/decisions/0119-under-a-text-stands-what-each-of-a-hosts-sample-customers-reads-as-the-runtime-prints-it-and-no-model-is-told.md)).
A value of theirs typed by hand is said to be, and `typed-values.ts` puts the
value there that prints it, by the runtime's `readValues`
([0120](docs/decisions/0120-a-sample-customers-value-typed-by-hand-is-noticed-and-exchanged-for-the-value-that-prints-it.md)).
What a person inserts stands in a menu behind Insert, in the outline
pane's header: `insert-menu.ts` puts every kind in one of four groups
([0109](docs/decisions/0109-what-a-person-inserts-stands-in-a-menu-of-four-groups-behind-one-button-in-the-outline-panes-header.md)).
`kind-icons.ts` draws each kind one icon, before its item there and before
its rows in the outline, a row one line, its kind said where its label does
not name it and its words whole in its title
([0110](docs/decisions/0110-an-outline-row-shows-its-kind-by-the-insert-menus-icon-on-one-line-and-the-preview-says-whether-it-is-up-to-date.md)).
A diagnostic says what is wrong as data, `sentence`, one of report-core's
`SENTENCES` with its values (`diagnostics/sentences.ts`), its `message`
the English of it; report-builder-core's `problem-words.ts` writes it in
the editor's language from `text-problems-*.ts`, tables over every
sentence, and report-mcp answers the English alone
([0115](docs/decisions/0115-a-problem-is-said-in-the-editors-language-from-the-sentence-and-values-its-diagnostic-carries.md)).
The language the editor speaks is changed while it is open by
`setEditorLocale`: every action is handed one `EditorWords` (`words.ts`)
and reads `locale`, `number` and `list` where it says something, never
once, held by `scenarios.test.ts`, which runs every scenario over an
editor made in another language beside one made in this; the Studio opens
in the browser's, its own words in `apps/studio/src/text/`
([0114](docs/decisions/0114-the-studio-opens-in-the-visitors-language-and-the-editor-changes-the-one-it-speaks-while-a-person-works.md)).
`@formancy/report-mcp` gives a coding agent Report's checks over the
Model Context Protocol, a published package whose bin,
`formancy-report-mcp`, an agent's client launches over stdio:
`describe_format` and `describe_commands` answer report-core's
`reportFacts()` and `describeCommands()`, derived from report-spec's
constants and the registry; `validate_report` answers the validator's
errors, the report's size against `MAX_REPORT_BYTES` and its diagnostics
and each language's; `apply_commands` a session's batch through the
registry, with an optional `expectedHash`, an edit applied past the size
bound not `ok` and never `isError`; and `render_check`, in `render.ts`,
the report resolved by the runtime with the data, the parameters, the
locale, the zone and the mode an agent passes in, its assets as base64
bytes each held to its digest first, drawn by `renderPdf` within
`MAX_CHECK_PAGES`, and each page's lines read back by `pdf-text.ts` with
pdfjs-dist at the corpus's pin, by the corpus's `pageLines` rule written
again and held equal to it and to its fractions in `pdf-text.test.ts`,
the answer's data held to `MAX_ANSWER_BYTES` and never the PDF, the
renderer and PDF.js imported with the first check, and the whole call
under the SDK's 10 MiB stdio bound, which the description names; a
language's words in the payment part are listed for a person,
`forPerson`, by report-core's `missingWords`, and the translate prompt
leaves them out
([0089](docs/decisions/0089-the-mcps-render-check-reads-the-pdf-back-with-pdfjs-at-the-corpuss-pin-the-first-published-package-that-carries-it.md)).
`translation.ts`'s `missing_words` answers report-ai's
`translationRequest` for a language the report declares, its JSON read
back, with the briefing and its digest, `later`, `noRoom`, `forPerson`,
each payment-part word by its first `MAX_PLACES` places and a count of the
rest, and the report's hash, built by `wordsAnswer` and refused for no
size, every request report-ai sends answered whole and every answer the
format allows proved to fit a client's stdio line, and
`propose_translation` reads an agent's answer
by report-ai's `readAnswer` and `checkTranslation` against the request
made again of the report whose hash it is given, refused
`stale-document` otherwise, into `proposeTranslation`'s commands, which
`apply_commands` takes with the hash it answers, never `ok: false` for a
refused entry, a decline answered without its reason, the proposal held
to `MAX_ANSWER_BYTES`, now `tools.ts`'s, and a request past
`MAX_MODEL_REQUEST_BYTES` refused as report-ai refuses it; the translate
prompt leads through them, stops at what the agent left empty or saw
refused twice once nothing is left for later but what `noRoom` has no room for, and names `save_draft` only where it is registered (0085,
0088). It stands on report-spec,
report-core, report-ai, the runtime, the renderer, the SDK at exactly 1.32.2, zod at
exactly 4.6.7 and pdfjs-dist at exactly 6.4.299, which
`scripts/mirrored-pdfjs.test.mjs` holds to the corpus's; `main.ts`
alone touches the process, and `src/composition.test.ts` reads every
directory of `src/` and holds each module to the specifiers it may
import; it publishes and fetches nothing. Given Report's server and a
reference to the person's token, `FORMANCY_REPORT_URL` and
`FORMANCY_REPORT_TOKEN`, both or neither, which `settings.ts` reads from
what `main.ts` hands it -- `env:NAME` once, `file:/absolute/path` before
each request -- `drafts.ts`'s `whoami`, `list_templates`, `read_draft`
and `save_draft` ask it through report-client as that person, a save
sent once nothing an agent can fix is left -- a language that lacks words
saved, its payment-part words named for a person -- from `If-Match` or
`If-None-Match: *`, `draft-changed` answered with the revision that
stands, and `MCP_ROUTES` the routes they ask, a refused save naming the errors a
person fixes as `personErrors` -- the payment part's and the e-invoice's
terms', never a total its page does not print; without both, the four are
not registered and the instructions say why
([0088](docs/decisions/0088-an-agent-gets-reports-checks-over-the-model-context-protocol-from-a-server-of-reports-own.md)).
A verdict reads report-core's `diagnoseByLanguage`, every declared
language's diagnostics and missing words from one diagnosis.
`@formancy/report-ai` holds a model's turn, formancy 0.21.0's own,
generic over the kind: `askChecked`, `readAnswer`, `createStop`,
`declinedAnswer`, `ModelBusyError`, `createRelay` and `relayMessage`,
on `@formancy/spec` alone, for `DECLINE_KEY`, with no framework, DOM,
Node or network
([0083](docs/decisions/0083-the-models-turn-is-held-in-report-ai-in-formancys-shapes-until-formancy-releases-one-other-products-may-brief.md)).
Its `REQUEST_KINDS` is the translation and the change: `translationRequest` asks
for exactly what report-core's `languageDiagnostics` names `word-missing`,
read back to each source through report-spec's walk, under keys of its own
(`w1`, `e1`), with three places a word (`places.ts`), an expression's type
and reads where the diagnostic stands, and the language's words so far
that the report still holds, never data, a string report-spec's
`NOT_WORDS` names but a place's ids and kinds, the e-invoice, or the
payment part, whose every word is `forPerson`; `withinRoom`, the one rule
of what fits a turn and a batch, at most `MAX_BATCH_COMMANDS` entries and
the room `MAX_WORDS` leaves, the rest `later` and a full list `noRoom`;
refused past `MAX_MODEL_REQUEST_BYTES`, the body `{ kind, user, briefing }`
as JSON as `askThrough` sends it, measured in `limits.ts`; the briefing,
`briefing.ts`, pinned beside `briefingDigest`; `askThrough` sends a host's
`complete` the kind, the user part and the digest, never the briefing,
what the host's server does with it being the host's to build;
`checkTranslation` reads an answer back by key, and `proposeTranslation`
keeps what is still missing and fits in the report as it stands, holds
each text by `texts.ts` -- `refusedCharacter`, an expression's escapes, a
word's spaces at either end -- then the validator through `tryEdit` and
`languageDiagnostics`, refusing an entry alone, and gives one batch against
the report's hash. That payment-part rule is report-core's
`missingWords`, which report-mcp's verdict reads too, so its translate
prompt leaves the same words to a person, and by `wordsForPerson` so are
those beside an account the page prints, and an expression that computes
what it prints, while a translation that writes an account is refused
(`texts.ts`'s `accountRefusal`,
[0131](docs/decisions/0131-a-word-beside-an-account-is-a-persons-in-every-language-and-no-translation-writes-an-account.md)); and report-mcp's
`missing_words` and `propose_translation` ask a coding agent this
request and read its answer by this reader (0088). The recorded answers
are `fixtures/answers/`
([0085](docs/decisions/0085-a-model-is-asked-only-for-the-words-a-language-lacks-and-its-answer-is-one-batch-held-to-the-format-and-the-compiler-before-a-person-sees-it.md)).
`askForChange` asks for the commands of a change a person describes in
words: `changeRequest` sends the description, the selection and the
report's layout (`shown.ts`), a code by what places it and the payment
part, the e-invoice's kind and the languages by their presence, never
data, a default, a digest, a translation's word or a payment term, every
string report-spec's detector finds an account in withheld whole behind
`ACCOUNT_MARKER`, and what report-core's `printedText` reads unread
withheld unread, each within `MAX_ACCOUNT_READINGS` by
`holdsAccountWithin` and a request past `MAX_REQUEST_READINGS` refused
(`withheld.ts`); `changeBriefing` lists `describeCommands()` narrowed to
`CHANGE_COMMANDS`, a table over every command, and `reportFacts()`;
`checkChange` reads at most `MAX_CHANGE_STEPS` steps; and `proposeChange`
holds each in order on the report the steps kept before it left, refused
alone where it is not offered, refused by its command or the validator,
named by `reachChanges` against the report it is held against, written
in a character `texts.ts` refuses, or giving a new error, and gives one
batch against the report's hash; report-builder-core's editor asks for
one, which both builders draw, and the recorded answers are
`fixtures/answers/change/`
([0095](docs/decisions/0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md)).
`fixRequest` asks that change to fix a problem report-core diagnoses
(`change/fix.ts`): offered by `FIX_CODES`, a table over every
`DiagnosticCode`, each group not offered with its reason in
`NOT_FIXABLE`, and refused, by `fixRefusal`, where the problem names a
language, where report-core's sentence, the compiler's hint or its
component's or column's id holds an account, each read alone, where the
change request is refused, and where the request shows the value at its
pointer otherwise than the report holds it; its description
`fixDescription`'s -- report-core's sentence, the hint and the
problem's place -- and its component and column selected; and
`fixVerdict` diagnoses the report the rows leave, fixed where it gives
none of the problem by `proposal.ts`'s `identity`, its sentence among
it, or, about no component, none of its code at its aggregate, by id,
and nothing new by `newDiagnostics`, both shared within the package, a
language's missing or unused word allowed and listed; and
`fixProblemIn` finds the problem again by that rule in a report that
moved. report-builder-core offers it as Fix beside a problem report-ai
offers a fix for, `fixRefusal` asked once a report (`change-fix.ts`),
named for its problem and unavailable while a run or a review is held:
`editor.askFix(key)` writes the description into the change's box,
selects the problem's subject and asks the change, the problem followed
into the report as it stands; rows that together do not fix it land no
row, said; the status says what the rows accepted leave; and Apply is
one `batch` labelled for a fix. Both builders draw the Fix after the
problem's button (`diagnostics.tsx`, `problems.ts`), held to each other
by `scenario-fix.ts`'s scenarios
([0097](docs/decisions/0097-a-problem-report-core-finds-is-fixed-by-a-model-as-a-described-change-asked-only-where-its-place-is-shown-and-shown-only-where-its-rows-leave-it-gone-and-nothing-new.md)).
report-builder-core holds that proposal for a person's review, which
both builders draw at the top of their properties, above the form, while
the state's `answered` says one is held, what it is asked with at the
pane's foot, in the column's flow and over no field, an answer that
arrives while the keyboard is on Ask taking it to its Apply
([0104](docs/decisions/0104-the-properties-stand-first-in-their-pane-a-model-is-asked-at-its-foot-and-answers-above-them-and-the-problems-are-counted-in-the-bar.md))
(`translation.tsx`, `translation.ts`), held to each other by `scenario-translation.ts`'s
scenarios, a `ScenarioModel` answering turn by turn and holding a turn
past its answers: `ReportEditorOptions.model`, `{ ask }`, and
`editor.askTranslation()`, no action, as `addImage` is none, run
report-ai's `translateMissing` for the language edited, held by the editor
for that language and only said under another, a language removed taking
its run and its review, each run with a stop of its own and only the one
in flight landing (`translation-review.ts`); the state's `translation`
holds Ask, counting the language's `word-missing`, the part's status, the
review's rows, each where its word stands in the editor's words, what its
focus, or a click on its toggle, selects and a toggle named by both texts,
and the notes outside the
rows, the answer's `later` and `noRoom` among them (`translation-words.ts`,
`model-translation.ts`); `acceptTranslation`, `acceptAllTranslations`,
`applyTranslation` -- one report-core `batch` of the accepted rows against
the proposal's hash, labelled with the language and the count --
`reviewTranslationAgain`, `discardTranslation` and `stopTranslation` are
actions; and every word is in `text-model-*.ts`, spread into the three
catalogues
([0086](docs/decisions/0086-a-person-reviews-a-models-translation-word-by-word-in-either-builder-and-applies-what-they-accepted-as-one-undo-step.md)).
The model may be a relay, `{ relay, chat? }`, report-ai's `createRelay`
and the chat a host names, whose turn a person carries to a chat of
their own and back: `relay-turn.ts` decides what a turn shows -- the
request as one text, on a retry what was wrong with the whole request
beside it, which turn of how many, what leaves with it, a sentence for
each kind pinned beside the claims its test checks against the request
the run builds, and the answer box, held for its turn alone -- and
`editRelayAnswer`, `answerRelay`, refused as `no-object` until Use it
anyway, and `copyRelay` are actions; both builders draw it inside the
part (`relay.tsx`, `relay.ts`), Copy writing the clipboard and a turn
arriving taking the keyboard to it
([0087](docs/decisions/0087-in-the-studio-a-person-carries-the-models-turn-and-the-same-reader-reads-the-pasted-answer.md)).
report-builder-core holds a change's answer for review too, which both
builders draw above the form, its box at the pane's foot under the
translation's part (0104, `change.tsx`, `change.ts`),
held to each other by `scenario-change.ts`'s scenarios, a refused toggle
described by its sentence, which the live region says, and the keyboard
going to Apply, an Ask that asks or the box: `editor.askChange()`, no
action, runs `askForChange`
with the description the editor holds, `editChangeDescription`, and
what is selected; the state's `change` says first each step refused as
reaching, or of the payment part's, the e-invoice's or their account's
commands (`change-words.ts`), then a row for each step that stands,
none accepted, its summary by a table over report-ai's offered commands
naming its subject by its outline label and a place by `targets.ts`'s
`placeLabel`, and each property it changes by its field or its key
(`change-rows.ts`); `acceptChange`, `acceptAllChanges` and
`reviewChangeAgain` hold the rows wanted again by report-ai's
`holdChange`, whose rows are what is accepted, `after` and what
`applyChange` applies -- one `batch` against the proposal's hash,
labelled with the count -- a row that cannot stand refused its toggle
in report-core's words; `discardChange` and `stopChange` are actions;
one run and one held review stand in an editor, whatever their kind,
`model-wiring.ts` lending each kind the other's refusal and holding the
model's check and the relay; and every word is in `text-change-*.ts`
(`change-review.ts`, 0095). While one is held with a row accepted, the
Studio's Preview prints the report those rows leave first, said as not
applied, and the report as it is one press away, one at a time through
the scheduler and the pipeline every render takes, and says when the
review lacks an edit made since (`preview/preview-pane.tsx`,
`preview/use-preview.ts`).
Beside them, `@formancy/report-corpus` is test support and is never published:
the adversarial report fixtures, the starter reports, the reader and
checks that prove a rendered PDF against them, a rasteriser for page images,
`readCodes`, which decodes the QR codes a page prints with ZXing from the
pixels PDF.js draws, the drawings an SVG image paints and the ink around
them, a chart's words, axis, bars, lines, slices and legend held to its
block (`check-charts.ts`) and `CHART_FIXTURES`, the charts the renderer
draws and refuses, the e-invoice samples and a reader of their XML by
namespace, a formancy form in three versions, the third renaming the inspector's
group, declared, with submissions of each and
a report of them (`forms/site-visit.ts`), the site visit starter the
generator writes of its version 2, held as data and held to the generator
by its hash in report-forms' `starter.test.ts` (`starters/site-visit.ts`),
the order confirmation and the product data sheet, the starters that print
what 0059 to 0063 added (`starters/order-confirmation.ts`,
`starters/product-data-sheet.ts`,
[0064](docs/decisions/0064-an-order-confirmation-and-a-product-data-sheet-are-starters-that-print-what-0059-to-0063-added.md)),
the payment reminder, which pays the balance of a customer's overdue
invoices by a QR-bill in the customer's language
(`starters/payment-reminder.ts`,
[0066](docs/decisions/0066-a-payment-reminder-is-a-starter-that-pays-the-balance-of-a-customers-overdue-invoices-by-a-qr-bill-in-the-customers-language.md)),
the monthly sales report, whose bar chart and pie print the totals its
one table of the same lines prints (`starters/sales-report.ts`,
[0067](docs/decisions/0067-a-monthly-sales-report-is-a-starter-whose-bar-chart-and-pie-print-the-totals-its-table-prints.md)),
the flat handover, the draft the generator writes of the corpus's
handover form's version 1 finished by report-core commands held as data,
`HANDOVER_FINISH`, its defects grouped by room, the tenant's mark and
photos the bridge read, and a place for the owner to sign and date, held
to the generator, report-core and the bridge in report-forms'
`starter.test.ts` (`forms/flat-handover.ts`, `starters/flat-handover.ts`,
[0073](docs/decisions/0073-a-flats-handover-is-a-starter-generated-from-a-formancy-form-and-finished-by-commands-its-defects-by-room-its-photos-its-signature-and-a-place-for-the-owner-to-sign.md)),
`offLine`, the rule a run set off the line is read into its line by,
which the renderer's tests' line reader takes,
`readDocx`, which reads a Word file back by a zip walk and a closed
vocabulary of its own (`docx/`), `verifyDocx` and `wordRefusal`, which
hold a file to its document and derive what the writer must refuse of
one (`check-docx.ts`), `MALFORMED`, the documents no engine prints, and
`UNSEEN_JPEGS` (0068),
Liberation Serif and Mono 2.1.5 as a host's fonts (`fixtures/host-fonts/`)
and the face each run is drawn in, read from the PDF (`PdfTextItem.font`,
held by `fontNames`), `expectation`, which derives
what a document's PDF must show, `readPdfObjects` and `readXmp`, which read what a PDF embeds
and says of itself with pdf-lib and saxes, its catalog's keys and its name
tree's among it (`catalogKeys`, `nameTreeKeys`), and each font's /ToUnicode
map, the character a glyph stands for, which PDF.js's text normalises
(`fonts`, 0092), `readPdfNumbers`, every number
a PDF writes, content streams included, `inflatedDigest`, a PDF's
objects hashed with every stream inflated, `IMAGE_KINDS`, an image of each
kind PDFKit embeds, and the renderer trial that chose pdfmake. `apps/studio` is the
playground that puts both builders and a PDF.js preview on one page
([0013](docs/decisions/0013-the-studio-is-the-same-room-and-its-pictures-are-taken-by-a-script.md)),
each starter's editor asking a relay of its own, whose turn a visitor
carries to the chat `STUDIO_CHAT` names, Claude at its front door (0087),
never published as a package and served at formancy.ai/report/
([0018](docs/decisions/0018-the-studio-demo-is-served-at-formancy-ai-report.md));
the PDF.js viewer lives there and in no published package. `apps/demo` is
the page at formancy.ai/report/demo/ that prints an invented firm's order,
turnover, open invoices and tables from Formancy Data's live demo
(formancy.ai-data 0215), in the page, over the port `Firm` (`firm.ts`),
which `firm-over-data.ts` answers and the suite's `test-firm.ts` in
memory; saving, reading and printing are jobs that follow each other
(`order-desk.ts`), what changed is tinted by its row (`marks.ts`), a draft
has no payment part, its sheets are the corpus's `src/firm/`, and its
directory's policy alone may connect, to that demo and nowhere else
([0127](docs/decisions/0127-one-page-beside-the-studio-prints-from-formancy-datas-live-demo-and-may-ask-it-alone.md),
and it is in the site's four languages, each at an address of its own, every
sentence in `speech/`, its sheets' words translations in one template and
the firm's articles and customers left in German
([0128](docs/decisions/0128-the-demo-is-in-four-languages-each-at-an-address-of-its-own-and-what-the-firm-wrote-stays-german.md)),
and a German firm's page beside them, `deutschland/`, over the same
script (`mount.tsx`), its reports and its bookkeeper its own, whose
invoice to a business is a Factur-X that can be turned over to its data,
read from the XML itself by `e-invoice/read.ts` and tinted as the sheet
is, and to a person an ordinary one, the corpus's `house.ts` saying what
of a list is a country's and the e-invoice gate judging the report
([0129](docs/decisions/0129-the-demo-has-a-german-firms-page-whose-invoice-to-a-business-is-an-e-invoice-shown-as-a-sheet-and-as-its-data.md)).
`apps/pages` is
the product's pages, prerendered to static HTML in German, French, Italian
and English, never published as a package and served beside the Studio at
formancy.ai/report/<lang>/
([0021](docs/decisions/0021-the-product-pages-are-static-html-in-four-languages-beside-the-studio.md)):
the release's number and date and the licence's terms are read from
`CHANGELOG.md` and `LICENSE.md` when they are built; what a release
holds, and what Formancy Report does not do yet, is said under a page's
status, which stops the build once the changelog names a later release;
every card names the tests it rests on; every absence on the start page
but one detail table and one level of grouping, which review holds, is
held by `limits.test.ts` to report-spec's, report-ai's and report-mcp's built `dist`,
devDependencies no page imports (the absence of AI at print time, 0097,
to report-ai's `REQUEST_KINDS` being the
translation and the change, 0095, and report-mcp's `PROMPTS` the two the sentence names,
0085, and to report-builder-core, report-server and report-mcp being the
packages beside report-ai that take it, the first calling its
translation's run, its proposal and a stop, 0086, and a change's run,
its proposal and its holder, each builder calling `askTranslation` and
`askChange`, 0095, and a fix's rule, request, description, verdict and
the problem followed, each builder calling `askFix`, 0097, and for the shared
scenarios that carry a turn by hand a relay and the request each shows,
`createRelay`, `translationRequest` and `changeRequest`, 0087, the second its
briefings and its bound alone, 0084, the third its request, its bound on
places, its briefing's digest, its reader and its proposal alone, 0088;
none of the three one an application prints with, report-mcp drawing a
PDF for its render check at design time, for an agent, and the runtime,
either renderer and report-signing installing none of it),
and to the published packages' manifests
([0056](docs/decisions/0056-the-start-page-leads-with-a-card-for-each-topic-report-is-built-around-every-card-on-the-site-names-the-tests-it-rests-on-and-no-page-compares-report-with-another-product.md));
and `src/groups.ts` is the list of pages. That is all the product code there is. The package path the plan proposes, each package depending only on those
before it:

1. `report-spec` -- the versioned definition, structural validation, canonical
   hashing and migrations. No framework, no driver, no PDF engine, no Node.
   Beside it, `report-documents` -- the one PDF reader, on the parser and
   pako alone, depending on no package of this repository; no framework,
   no Node, no DOM, no network (0054).
2. `report-core` -- pure document commands, atomic history, diagnostics.
   Above it, `report-ai` -- a language's missing words, and the commands
   of a change a person describes in words, asked of a model and held as
   one batch of report-core's commands (0085, 0095), on report-core,
   report-spec, `@formancy/spec` and `@noble/hashes`; its turn, in
   formancy's shapes, on `@formancy/spec` alone and no package of this
   repository (0083); no framework, no Node, no DOM, no network. The
   architecture draws it between report-core and L2.
3. `report-builder-core` -- selection, palette, properties, geometry, review
   state, the images a person adds, a report's QR-bill and e-invoice edited
   as parts of its own level, a chart's properties, its series and its
   colours (0093), a model's translation reviewed on report-ai's
   run and proposal (0086), and a change described in words on its run,
   proposal and holder (0095); then `report-builder-react` and
   `report-builder-angular`, native, never depending on each other.
4. `report-runtime` -- typed datasets, expressions, grouping, exact aggregates,
   a renderer-neutral output.
5. `report-render-pdf` -- the one chosen engine's adapter. It takes resolved
   input and approved asset bytes, never a database connection or a URL.
   A chart is laid out inside it by ECharts, which no other published package
   depends on (0058).
   Beside it, `report-render-docx` -- the Word writer, on the runtime,
   fflate and pako alone, never on the renderer: the same resolved input,
   a Word file out or a refusal; no framework, no Node, no DOM, no network
   (0068). After it, `report-signing` -- the envelope writers, on
   report-spec and the runtime's types, never on the renderer whose result
   they take by a type of their own: a final render and its places in, and
   the resolved document for the second, the JSON body a signing service
   takes, or a self-hosted one's payload beside the PDF, out or a refusal;
   no framework, no Node, no DOM, no network, no credential (0072, 0091).
6. `report-server-core` / `report-server` / `report-client` -- built: who
   may do what, a server that knows who is asking (0046) and keeps a
   template's draft and its images, and the client a host asks it with
   (0049), and the model an embedder gives it, asked for an author under
   report-ai's briefings, `report-server` depending on report-ai for them
   (0084); then `report-viewer`.
7. `report-data-provider` -- the only package allowed to depend on Formancy
   Data's contracts, at the exact release it was built against (0016);
   `report-server` may depend on Data's identity verifier alone (0047);
   `scripts/dependency-licences.mjs` refuses Data reached from any other
   package.
8. `report-forms` -- formancy's forms: a submission read against the
   version that collected it (0042), a report generated from a version
   (0045), and a new version reviewed (0048); report-spec, report-core,
   report-runtime and `@formancy/spec` at the exact release the repository
   pins, and never Formancy Data's contracts.
9. `report-mcp` -- Report's checks for a coding agent, a published bin
   speaking the Model Context Protocol over stdio (0088): on report-spec,
   report-core, the runtime and the renderer, the last two for its render
   check (0089), on report-ai for its translation's request and reader
   (0085), and on the client and server-core for its server half; the
   SDK, zod and pdfjs-dist at exact releases, pdfjs-dist the corpus's; no
   server over HTTP, no address taken.

A package arrives with the decision record that says what it may import. When
this map goes stale, the rename is the edit to make here.

## Every change keeps the documentation true

A change is not done until the documents that describe it say so. Update them
in the same pull request as the code, not in a follow-up:

- **`README.md`** when behaviour, a package or a command changes — including
  the *Status* paragraph, which describes one point in time and no other.
- **`CHANGELOG.md`** — a line under *Unreleased* for anything a user or
  integrator would notice, with the reason attached, not only the what. A bump
  of an upstream `@formancy/*` version is always noticed.
- **Decision records** (`docs/decisions/`) — a new record for every decision
  someone could helpfully undo, in the format `docs/decisions/README.md`
  describes: next free number, the cost paragraph, the alternatives, and a
  **Verified by** line naming the test or gate that fails if it is violated.
  Add it to the index. A decision that changes an old one marks the old record
  `superseded by NNNN` or `reversed` rather than editing it away. A decision
  that depends on another repository's record cites it as `formancy.ai 0003`
  or `formancy.ai-data 0035`.
- **Architecture** (`docs/architecture/`, arc42, entered from
  [`docs/README.md`](docs/README.md)) — the section the change touches:
  building blocks for a new package, app or module and what it may import,
  the runtime view for a new flow, the deployment view for what is published
  or served and what a host needs, cross-cutting concepts, quality
  requirements, verification for a new gate, and risks and debt for anything
  accepted rather than fixed. A new decision record is linked from the
  section it bears on, not only listed in the index
  ([0026](docs/decisions/0026-the-architecture-is-documented-in-arc42s-sections-held-to-the-repository-by-a-guard.md)).

Keep the voice of the existing documents: say what it costs and what it does
not do, and never claim more than a test shows.

## A claim in prose is backed by something that fails

Documentation drifts silently, because prose does not break. So where a document
states a fact about the repository, something fails when it stops being true,
and the document says what. Three shapes, in order of preference:

1. **Derive it.** `codecov.yml` is generated from the workspace by
   `scripts/codecov-config.mjs`; the README's licence sentence is generated
   from `LICENSE.md` by `scripts/licence-status.mjs`.
2. **Check it.** `scripts/codecov-config.test.mjs` fails when the committed
   file is not what the generator produces; `scripts/check-cla.test.mjs` fails
   when `CLA.md` changes under a signature; `scripts/upstream-deps.test.mjs`
   fails on an inexact upstream version; `scripts/architecture.test.mjs`
   fails on a missing arc42 section, a package or app without its row in the
   building blocks or a row whose dependencies are not its manifest's, a
   decision record no section links, a link or a path written as code in
   the architecture that lands nowhere, and a sketch,
   `docs/images/architecture.svg`, that misses a workspace member, draws
   one it does not hold, dashes a box its manifest does not mark private,
   or types a colour other than the installed `room.css` value of its name
   (0079); `scripts/samples.test.mjs` fails when a file in `samples/` is not
   what `scripts/samples.mjs` writes of the current build -- a PDF by its
   inflated content, the rest byte for byte -- or the README links a sample
   that is not there or leaves one unlinked (0079);
   `scripts/lint.test.mjs` fails when
   a TypeScript or JavaScript file git holds is not linted, has a rule at
   `warn` or a recommended rule off beyond the shared relaxations, is in no
   program lint types it with but for the install fixtures, or resolves to
   another style, and when the format check stops naming a misformatted
   file of an extension git holds (0050). All of them run as
   `pnpm test:repo`, and CI runs that — **a guard that is not a gate is a
   comment.**
3. **Measure it.** Below.

Counts written into prose go stale. **Prefer wording without a number.** Where a
number is the point, derive it; where that is impossible, date it.

**When you write a guard, make it fail first.** Revert the thing it guards,
watch it fail, put it back. A test that has never failed has not been shown to
test anything. And derive the fact from the code or the data, never from
wording: a check that matches a phrase passes for the wrong reason the moment
the phrase appears somewhere else.

## Measure before you write a number

Numbers here are measured, not estimated. The plan this repository started
from estimates its effort in person-weeks and its render times as targets to
test; those are a plan's numbers and they belong in the plan. A number in this
repository — a timeout, a page limit, a render time, a row cap — comes with how
it was measured, on what, and when.

## A rendered report is proved on the PDF it produced

Decision [0003](docs/decisions/0003-a-rendered-report-is-proved-on-the-pdf-it-produced.md),
held as Formancy Data holds its rule about real databases. The corpus's
checks (`packages/report-corpus/src/checks.ts`) are the tools for it.

- A claim about a report's output is checked on the PDF the engine produced,
  read back with PDF.js: its text, and where each run and image is. Not on
  the engine's input document, and not through a mocked engine.
- Extracted text alone cannot see text drawn over text, so the checks read
  each run's box as well. Boxes are computed from baselines, not traced from
  glyphs: accents that touch, rules, borders, clipping and colour are not
  seen. Page images are the later addition for those (0003), and pixels
  alone could never prove a total. A layout claim says which it rests on.
- A QR code is neither text nor an image to PDF.js, so it is proved from the
  page's pixels: `rasterPixels` draws the page with PDF.js and `readCodes`
  (`packages/report-corpus/src/codes.ts`) decodes every code on it with ZXing,
  for its text, bytes, level, version and place, and refuses one ZXing
  reads only mirrored, turned or with dark and light exchanged (0074)
  ([0020](docs/decisions/0020-a-qr-code-is-drawn-from-its-own-matrix-and-refused-where-it-may-not-scan.md),
  extending 0003). That is decoding, not a comparison of page images.
- An SVG image is no image object to PDF.js either, so it is proved by the
  painted paths and the rectangular clip of its box that the content stream
  holds (`packages/report-corpus/src/drawings.ts`), and by the page's pixels
  for what the clip hides: `verifyInk` holds a band around each drawing to
  white ([0030](docs/decisions/0030-an-image-asset-may-be-an-svg-of-drawing-elements-alone-cleaned-once-and-refused-at-print-in-any-other-form.md), extending 0003).
  A drawing is known by its size, so say so where another of that size
  could stand in for it.
- A chart is paths and pdfmake's text, so it is proved by the clip of its
  box, its painted paths and its words
  (`packages/report-corpus/src/check-charts.ts`): each word one run in its
  box and its face, a category's name broken over lines read as one
  (`chart-names.ts`, [0140](docs/decisions/0140-a-name-with-no-room-under-its-bar-is-broken-at-its-spaces-over-at-most-three-lines.md)), each bar its value's length, each line through its
  markers, each slice its share's sector on its circle, each legend entry
  beside its swatch
  ([0058](docs/decisions/0058-the-renderer-lays-a-chart-out-with-apache-echarts-and-prints-its-marks-and-its-words-where-echarts-placed-them.md), extending 0003).
  An empty chart draws nothing, so it is found by its words alone, and a
  chart beside an SVG image of its size is told from it by their order.
- A Word file is no PDF, so a claim about one is checked on the file the
  writer produced, read back by the corpus's `readDocx`
  (`packages/report-corpus/src/docx/`) -- the zip by a walk of its own and
  Node's zlib, the XML by saxes against a closed vocabulary in ECMA-376's
  order, never fflate -- and held by `verifyDocx`
  (`packages/report-corpus/src/check-docx.ts`) to the expectation its PDF
  is held to and to what the document states outright; its sizes,
  weights and slant are held to the PDF itself, in report-render-docx's
  `against-pdf.test.ts`
  ([0068](docs/decisions/0068-a-report-is-written-as-a-word-file-by-a-writer-of-its-own-and-what-belongs-to-its-pdf-is-refused.md), extending 0003).
  A chart in one is proved on its part, Word's own chart as the file
  states it, read by a closed vocabulary that takes no workbook and no
  reference: its words, each value's digits as a string and its axis,
  held to the block (`packages/report-corpus/src/check-docx-charts.ts`,
  [0076](docs/decisions/0076-a-chart-is-written-into-a-word-file-as-words-own-chart-from-the-runtimes-block-and-no-workbook.md)).
  A copy of an e-invoice in one is proved on every header the file
  states, each of which opens with the copy's label
  (`packages/report-corpus/src/check-docx-copy.ts`,
  [0077](docs/decisions/0077-a-report-that-carries-an-e-invoice-is-written-into-a-word-file-as-the-copy-the-runtime-labels-on-every-page.md)).
  That is what the file says, never what Word does with it: lines, pages,
  whether a marked row repeats, whether a header prints on every page,
  and where a chart's words stand and what
  its value axis says are Word's, no schema judges the file
  in CI, and no gate opens one in Word. A claim says which it rests on.
- Never silently drop, clip or truncate content. A report that cannot fit says
  so in a diagnostic; a production render with incomplete data refuses.
- Exact values -- decimals, large integers -- travel as strings with their type
  and are never converted through JavaScript `Number`, as in Formancy Data
  (formancy.ai-data 0008).

## Secrets, identifiers and untrusted input

- **Nothing in a package reads configuration.** The composition root reads it,
  once. A connection string, a token or a row of customer data in a log line,
  an error message or a test fixture is a defect.
- **Templates, expressions, datasets, fonts, images, PDFs, and a formancy
  form's versions and their submissions are untrusted**, even when an
  administrator wrote them or the host kept them. Expressions are typed, bounded and run no
  code. Assets are referenced by approved identifier and never fetched by
  address. Nothing in a package reaches the network.
- **Identity comes from the host, verified.** A tenant, a role or a permission
  supplied by the browser is never a decision's input.
- **Fail closed.** An unknown report version, component kind or provider
  contract is refused, never partly rendered. Upstream's
  [0022](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0022-fail-open-fail-closed.md)
  is the rule and this repository inherits it.

## The user interface is formancy.ai's concept, applied

The builders and the Studio around them are formancy.ai's concept applied,
as Formancy Data's apps are, not a new one
([0012](docs/decisions/0012-the-builders-are-native-and-share-one-session.md),
[0013](docs/decisions/0013-the-studio-is-the-same-room-and-its-pictures-are-taken-by-a-script.md)).

- **The same room.** White sheets on a tinted ground, one violet for what the
  person acts on and teal for what the system did, nothing but the rulers'
  figures smaller than 13 pixels
  ([0125](docs/decisions/0125-the-studio-and-the-pages-wear-the-light-room-at-its-type-and-no-stylesheet-here-types-a-colour-of-its-own.md)),
  with the builder's panes from
  `workbench.css` recoloured only through its `--wb-*` variables and not one
  rule overridden for colour. The palette is formancy's, released as
  `@formancy/themes/room.css`, never copied: the Studio's `main.tsx`
  imports it after `workbench.css`, whose `--wb-*` it sets, and no
  stylesheet here sets one of its variables or types one of its colours,
  but for the architecture sketch, an image that can import no
  stylesheet, which types each colour under the room's own name, held to
  the installed `room.css` by `scripts/architecture.test.mjs` (0079):
  a tint is `color-mix()` of the variable
  ([0034](docs/decisions/0034-the-studio-and-the-pages-wear-formancys-room-by-importing-the-released-one.md),
  formancy.ai 0178). The Studio's `styles/room.css` holds only its own: the
  text's two font stacks, at the workbench's, and the page's rules, which
  are admin.css's and type only the colours the room does not carry, as
  admin.css does; its `styles/builder.css` gives the panes the admin's
  geometry without a colour.
  `report-builder.css`, with the parts in `styles/` it imports, is the
  only stylesheet the builders have. The
  product's pages import formancy's room first, then the Studio's room,
  controls, bar and narrow rules rather than copy them, and their own rules
  state no colour (0021).
- **The page is the document, not the room.** What prints is the report's
  own serialisable styles. The editor's CSS, and the host's, never reach a
  customer's printed output. The design view says it is not the PDF, by its
  name; the Studio's Preview is the PDF itself, drawn by PDF.js on white
  paper, and no rule of the room's reaches it but the workbench's `.wb *`,
  which turns transitions off under reduced motion, and the selection's
  mark, `.paper-mark`, which lies over PDF.js's drawing, takes no click and
  is in no PDF (0102), and a text's words being written on it,
  `.paper-writing`, set as they print, over the drawing and in no PDF either
  ([0123](docs/decisions/0123-a-text-is-written-on-the-previews-paper-where-it-prints-in-the-lines-and-the-face-of-the-print.md)). Where the window has no
  room for it beside the builder, it stands in the design view's place
  ([0029](docs/decisions/0029-the-preview-stands-in-the-design-views-place-where-it-does-not-fit-beside-the-builder.md)).
- **Keyboard first, accessible name only.** Every drag has a keyboard path
  (formancy.ai 0046): the place chooser, and `actionForKey` in the core.
  Tests find elements by role and accessible name and nothing else; where
  the accessibility tree cannot answer -- which framework drew the builder,
  a stylesheet's reach, a canvas's pixels, the hidden file input Add
  image… opens (0033) -- a test reads the DOM, and its
  header says which and why.
- **Angular and React are both native**, over one report session, and neither
  depends on the other. `BUILDER_SCENARIOS` is the parity contract, and the
  core's README the structure it finds; both builders run every scenario.
- **One shell for every page of the site** (formancy.ai 0106). The Studio's
  bar is that shell for the playground.
- **A number on a page is derived**, never typed: the zoom through `Intl`,
  every count from the state.

What holds this section:

- **The builders' stylesheet**, `report-builder-core`'s `css.test.ts`: no
  colour literal, no variable the workbench lacks, and no selector but the
  hooks and states both builders render and the workbench's own classes.
- **The scenarios**, run by each builder with axe over the end of every
  one, in three languages, and by the core against the model alone.
- **Plan 21's switch across the frameworks**, `apps/studio/src/studio.test.tsx`:
  edit in Angular, switch, undo in React, switch back, with no listener or
  subscription left behind; and the Studio's `journey.test.tsx`, axe and a
  name on every control at every state of both builders.
- **The Studio's stylesheets**, `apps/studio/src/styles.test.tsx`: no colour
  on a rule that names the builder, no Studio rule but `builder.css`'s
  inside the builder, the Preview standing in its middle aside, and nothing
  on the paper but its own rules, the selection's mark among them, which
  declares where it lies, its outline, its wash and no pointer events
  alone, and the workbench's `.wb *` (0029, 0102).
- **The palette guard**, `scripts/palette.test.mjs` in `pnpm test:repo`: no
  stylesheet of any kind the build bundles, and no page's `<style>`, here
  sets a variable the installed `room.css` declares or types one of its
  colours, the names and colours read from that file; every app takes the
  room once, after `workbench.css` where it takes the workbench too, names
  either in its entry alone, and resolves it to the same release; the
  Studio's `theme-color` is the room's ground, and its font stacks the
  workbench's. The browser gate reads the room's variables on the built
  page.
- **The browser gate**, `apps/studio/scripts/browser-test.mjs`, run as
  `pnpm --filter @formancy/report-studio test:browser` in CI's `browser`
  job, for what jsdom cannot see, with the Studio served under `/report/`
  as formancy.ai serves it: in Chromium, no sideways scroll and
  nothing past either edge down to 320 pixels, the first Tab on the skip
  link and the next into the content, axe's colour-contrast and
  target-size rules at every starter in both builders, each PDF drawn on
  white with the text it prints, an e-invoice's with Final on, each
  Download PDF's drawings, path by
  path, what `docs/images/pictures.json` records (0032), the framework
  switch, a real pointer's
  drag, the place chooser, the invoice's QR-bill selected by its band in
  each builder, an IBAN refused on its field and one typed, decoded from
  the Download PDF's pixels and undone (`gate-payment-part.mjs`, 0039), a
  real pointer's click on the invoice's paper at the box the renderer under
  Node reports for the innermost component, a table's column and the
  QR-bill's slip, each one's outline row selected and its mark there, and
  a row selected in the outline marked too (`gate-preview-select.mjs`,
  0102), the
  e-invoice starter's e-invoice selected from its row in each builder, its
  buyer's electronic address, a VAT rate and its IBAN typed, each read back
  from the XML its final Download PDF embeds and held to the page it
  prints, the IBAN to the EPC QR code decoded from its pixels too, and
  undone (`gate-e-invoice.mjs`, 0044), each e-invoice starter's final
  Download XML, the Factur-X's the very bytes its Download PDF embeds and
  the XRechnung's beside a copy that embeds nothing (0065), each starter's
  Word file as its Download Word gives it, read whole by the corpus's
  `readDocx`, held to the document resolved under Node and byte for byte
  the file the writer writes of it there, or the note of why the writer
  refused it, an e-invoice's final render's the file of its copy,
  resolved under Node as the page resolves it (0077), and the Word file
  of an edit holding the edit
  (`gate-word.mjs`, 0068), a pane and the
  Preview hidden and shown again,
  the Preview beside the builder where the window has room for it and
  swapped with the design view where it has not, a pane hidden as an edit
  prints, the design view holding a page at 100 % wherever the Preview
  stands beside it, no rule of the page's on the paper but the workbench's
  `.wb *` and the selection's mark, an image added in each builder from the keyboard through the
  platform's file chooser, the input empty again, placed, printed, undone
  and redone, an SVG refused and one cleaned, and nothing sent: no request
  but to `blob:` and `data:` and query-free GETs of the files the build
  wrote, no WebSocket (`gate-images.mjs`, 0033), a model's turn carried
  by hand on the invoice in each builder, the request read back from the
  clipboard holding none of the values of its data or its QR-bill long
  enough to tell from a word, the answer pasted, applied, French lacking
  no word, and undone, no window opened (`gate-translate.mjs`, 0087), the
  sales report's bar chart made a line from its field and a chart inserted
  by the keyboard into the order confirmation in each builder, each
  Download PDF held by the corpus's `verify` and each Download Word by
  `verifyDocx` to the document resolved under Node, and undone, nothing
  sent (`gate-chart.mjs`,
  [0093](docs/decisions/0093-a-person-adds-a-chart-in-either-builder-and-edits-every-property-it-has-one-field-each-its-series-and-its-colours-lists.md)),
  with Final on, the flat handover's date place, its caption typed and
  its box widened, and a place inserted by the keyboard into the order
  confirmation in each builder, each final Download PDF held by the
  corpus's `verify`, every place found by its rule and its caption, to the
  document resolved under Node, the Word file's refusal note held to the
  writer's sentence there, and undone, nothing sent
  (`gate-signing-place.mjs`,
  [0094](docs/decisions/0094-a-person-adds-a-signing-place-in-either-builder-and-edits-its-signer-its-mark-its-box-and-its-caption-one-field-each.md)),
  the view the Studio opens on, the page's parts, measured at every pass,
  and in each whole one a part's words typed with real keys, printed while
  the keyboard is in them and undone, a column left out, and a press on the
  page opening its part, each read from the Download PDF, an account typed
  there wrong and then right, left waiting, taken, and decoded from that
  PDF's pixels, on the euro invoice beside the line that prints it, and a
  logo exchanged through the platform's file chooser, both undone, and
  the page worked on, a text put at a "+" with real keys and taken over the
  payment term by a real mouse, the bar at a part covering no word, and
  the white over that term drawn and typed, its place on the PDF held to
  the number that was said, and the logo pulled beside the sender, the
  edge between them and a text at the right held to it too
  (`gate-arranging.mjs`,
  [0136](docs/decisions/0136-the-page-is-worked-on-where-it-is-printed-in-blocks-a-reader-sees-with-the-same-acts-in-the-list-beside-it.md),
  [0137](docs/decisions/0137-the-space-between-two-parts-is-one-measure-drawn-on-the-page-and-typed-in-millimetres.md),
  [0138](docs/decisions/0138-two-parts-stand-beside-each-other-in-a-row-somebody-pulls-together-and-one-at-the-right-is-in-a-row-with-room-before-it.md)), before
  every other check opens "Build the template", the address chosen into an
  envelope's window at the left and at the right and read from the Download PDF
  in millimetres of the paper (`gate-window.mjs`,
  [0141](docs/decisions/0141-an-address-stands-in-an-envelopes-window-whatever-is-over-it-chosen-by-its-side-and-by-no-millimetre.md)) among them (`gate-questions.mjs`,
  [0133](docs/decisions/0133-the-studio-opens-on-the-parts-of-the-page-by-their-names-and-asks-each-what-an-office-would-change.md),
  [0135](docs/decisions/0135-an-account-typed-beside-the-page-counts-once-it-was-read-under-the-old-one-and-a-picture-is-exchanged-where-it-stands.md)),
  a line of the order confirmation typed as one sentence in each builder, a
  value put in from its menu and one cut and pasted by real keys, each
  Download held to the document resolved under Node (`gate-sentence.mjs`,
  [0118](docs/decisions/0118-a-texts-words-and-the-values-among-them-are-typed-as-one-sentence-a-value-one-character-of-it.md)),
  a change described in words on the invoice in each builder, its turn
  carried by hand, the request read back from the clipboard holding none
  of the values of its data or its QR-bill, its account among them, the
  answer pasted, the step that sets the account offered as no row, a row
  accepted, the Preview's *With the accepted changes* and *As it is* each
  held by the corpus's `verify` to the document resolved under Node, the
  switch's options inside its track at every pass, every row accepted,
  applied as one step and undone in one, nothing sent and no window
  opened (`gate-change.mjs`,
  [0095](docs/decisions/0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md)),
  the invoice's title given a condition typed broken in each builder, the
  Preview refusing it, its problem listed with Fix and the QR-bill's
  example account without, Fix pressed and its turn carried by hand, the
  request holding report-core's sentence and none of the values of its
  data or its QR-bill, its account among them, an answer that leaves the
  problem said with no row, the mend's row accepted, *With the accepted
  changes* held by the corpus's `verify` while *As it is* is refused,
  applied, the problem gone with its Fix, two undos back to the invoice
  as it was, nothing sent and no window opened (`gate-fix.mjs`,
  [0097](docs/decisions/0097-a-problem-report-core-finds-is-fixed-by-a-model-as-a-described-change-asked-only-where-its-place-is-shown-and-shown-only-where-its-rows-leave-it-gone-and-nothing-new.md)), and
  no request or connection hint to any origin but the built Studio's, its
  faces included
  ([0023](docs/decisions/0023-the-studio-and-the-pages-serve-their-own-faces-and-ask-no-other-site-for-anything.md)).
- **The pages' browser gate**, `apps/pages/scripts/browser-test.mjs`, run
  as `pnpm --filter @formancy/report-pages test:browser` in the same job,
  with the pages served under `/report/` and the demo's headers and the
  Studio's reads from `gate-measure.mjs`: in Chromium, every page of the
  built sitemap answering as itself, at 320 pixels with and without the
  web fonts, a phone, one pixel past each breakpoint the built stylesheet
  writes in rem, a laptop and a screen, with no sideways scroll and
  nothing past either edge, axe finding nothing, the first Tab from the
  load on the skip link and Enter on it putting the keyboard on `<main>`,
  the room's variables, every face loaded, nothing fetched or hinted
  outside the built pages and nothing the policy refused
  ([0053](docs/decisions/0053-the-product-pages-are-measured-in-chromium-by-a-browser-gate-of-their-own.md)).
- **The pages' stylesheet**, `apps/pages/src/stylesheet.test.ts`: it
  imports formancy's `room.css` first, the Studio's `room.css` second and
  only the Studio's stylesheets besides, and declares no colour and no
  variable of its own. The pages' checks,
  `apps/pages/src/checks/`, hold each page's head, links, words and
  sitemap (0021), every card's evidence to the checkout and to a test or
  a gate's entry, one list in every language, and every word a page takes
  from the Studio to `docs/images/readme/captured.json` (0056).
- **The handbook's words**, `apps/studio/src/handbook.test.ts`: what a
  chapter of `docs/handbook/` writes in bold is what the screen says in
  that language; its pictures are scenes whose placement is `page`
  ([0117](docs/decisions/0117-the-handbook-is-for-who-adapts-a-report-a-short-chapter-a-question-its-words-and-its-pictures-held-to-the-screen.md)).
- **The README's pictures**, `scripts/pictures/readme.test.mjs` in
  `pnpm test:repo` and the Studio's `pictures.mjs --check` as
  `test:pictures` in the same CI job: every picture is whole parts of a
  state the page reaches, and a caption quotes only text those parts hold
  (formancy.ai-data 0038).
- **The two builders' accessible trees, compared with each other**:
  `apps/studio/src/parity.test.tsx` in jsdom, over every starter in three
  languages, and the browser gate's `gate-parity.mjs` in Chromium, a
  model's turn waiting, a paste with no object and the review it brings
  among its states (0087). Release
  gate G3 rests on them (`docs/release/gates.json`).

What nothing holds yet, said: `builder.css`'s geometry, and the colours
admin.css's rules type that the room does not carry, are copied from
`admin.css` by hand, and nothing fails when upstream's move; the gates run
Chromium alone, where Formancy Data's run Firefox and WebKit too, but for
the renderer's suite, which measures text in all three (0121); and what
a product page or a README picture looks like, and whether a caption's
quote is painted in its picture rather than scrolled out of its part,
which review alone holds.

## Branch names

Name a branch after what it changes, with a prefix for the kind of change:
`feat/report-spec-model`, `fix/table-header-repeat`, `docs/licence-faq`.
Not a generated name: the branch is what a reviewer sees first.

## Branch from `main`, and target `main`

No stacked pull requests. Branch from `main`, target `main`, and where a branch
replaces another say "supersedes #N" in the description rather than stacking.

**A commit is formatted.** Run `pnpm format` twice before committing:
Prettier is not idempotent on a member chain whose last argument is an
object literal or a `satisfies`, and `pnpm format:check` holds what the
second pass writes. A branch begun before 0050's format conflicts with it
nearly everywhere it changed a line: take `main` into it with
`node "$MAIN/scripts/prettier-merge.mjs" origin/main` in the branch's
worktree, `$MAIN` a checkout of `main` at least as new as the
`origin/main` it merges, with `pnpm install` run there, as
`CONTRIBUTING.md` shows. Each side is formatted before git merges a file,
and only what both sides changed, and code `main` moved to another file,
are left to carry across by hand. A pull request that brings a commit
`.git-blame-ignore-revs` names -- a format, or a Prettier release's
reformat -- merges with a merge commit, never a squash or a rebase, which
would leave the file naming nothing on `main`.

**A merged branch is deleted by the merge.** GitHub deletes the head branch
when the pull request merges, a repository setting that nothing here can
check (formancy.ai-data 0036; `.github/REPO-METADATA.md`). Never delete a
remote branch by hand. Remove the local branch and its worktree once
`gh pr view N --json state` says `MERGED`, and not before.

**Commit as `Daniel Bacher <dbacher@gmail.com>`**, never
`daniel.bacher@ergon.ch`. The CLA record names that address, and the check
reads commit authors. This repository's local git config sets it; the global
one does not.

**No tool attribution.** No "Generated with Claude Code" line or session link
in pull request descriptions, and no `Co-Authored-By: Claude` or
`Claude-Session` trailers in commits. The author is the person above.

## Tests, and what the bar actually is

**Coverage is reported, not gated.** There is no threshold in
`vitest.coverage.ts` and none is wanted. The bar is this:

- **New behaviour arrives with a test that fails without it.** Test-first, and
  the failure observed.
- **Every case says which failure it prevents**, in a comment, in the same
  voice as the code. "tests the happy path" is not that; "a formancy form read
  as a report would render as an empty one" is.
- **A code path no test reaches is a claim nobody checked.** If it is hard to
  reach, that is usually the design saying something.
- **A suite cannot pass empty.** No `passWithNoTests`: a package with a
  `test:coverage` script has tests.
- Run `pnpm test:coverage` for what you changed and read the report. A file
  whose number dropped is the question, not the failure.

### When the test is wrong and the code is right

It happens. When a test disagrees with the code, work out which is wrong before
changing either. Match the whole property, not the shape it usually has.

## The code reads as though a senior wrote both halves

The standard is not "it works". It is that a senior engineer who knows
pagination, PDF and both frameworks recognises the shape immediately and finds
nothing to explain away.

**One decision, one place.** Grouping, aggregates and rounding are decided once
in the runtime, never again in a builder or the server. The question is never
"is this repeated" but **"if these two ever disagree, would anybody find
out?"**

**No interface with one implementation**, no layer that only forwards, no
abstract base class for two concrete cases. Version 1 has one PDF engine; its
adapter is a package boundary, not a plugin system.

**Duplication is cheaper than the wrong abstraction.** The Angular and React
bindings are written twice on purpose; the behaviour they bind is written once.

### Size is a signal

**600 lines** for a source file, tests excluded; `scripts/source-size.test.mjs`
fails past it. Split by **the reason to change**, never by line count. The
same applies below the file, held by review: a function past about 60 lines, a
`switch` growing a case per component kind, a class whose name needs "and" to
describe it.

## Running one thing

Packages import each other through `dist/`: every `exports` map points there
and nothing aliases a workspace package to its source. A change in one package
is invisible to another's tests until it is built again, so either run
`pnpm build` or let turbo build the dependencies first:

```bash
pnpm exec turbo run test --filter=@formancy/report-spec                    # dependencies built, then that suite
pnpm --filter @formancy/report-spec test                                   # that suite, against dist/ as it stands
pnpm --filter @formancy/report-spec exec vitest run src/version.test.ts    # one file
pnpm --filter @formancy/report-spec exec vitest run -t "a test's name"     # one case
pnpm lint                                                                  # every file, after pnpm build: the typed rules read dist/
pnpm format                                                                # Prettier writes every file, before a commit
pnpm test:repo                                                             # the repository's guards, after pnpm build
```

`pnpm test:repo` needs `pnpm build` first, as CI's `verify` runs it:
`scripts/documents-declarations.test.mjs` reads report-documents' built
`dist/index.d.mts`, and without a build it fails and says so (0054).

`verify` fails a TypeScript or JavaScript file that breaks a lint rule or
that Prettier would write otherwise (0050). A finding is fixed, not
disabled; a disable comment is for a finding that is deliberate, and says
why after `--`.

## Checks before pushing

The gates are `.github/workflows/gates.yml`, which `ci.yml` calls on every
pull request and `release.yml` calls before it publishes, so a release passes
exactly what CI does:

- **`verify`** runs `pnpm build`, `pnpm typecheck`, `pnpm lint`,
  `pnpm format:check`, `pnpm check:pkg`, `node scripts/verify-licenses.mjs`,
  `node scripts/dependency-licences.mjs` and `pnpm test:repo` in one job.
- **`test`** runs each package's `test:coverage` in a job of its own.
  `scripts/ci-test-jobs.test.mjs` fails when that list and the workspace
  disagree.
- **`browser`** runs the Studio's browser gate and its README pictures'
  check in Chromium, as `pnpm exec turbo run test:browser` and
  `test:pictures` for `@formancy/report-studio`, which build what they
  measure first, then the product pages' browser gate, `test:browser` for
  `@formancy/report-pages`, even when the steps before it failed (0053).
  Locally, `pnpm build`, `pnpm --filter
  @formancy/report-studio exec playwright install chromium` once, then
  `pnpm --filter @formancy/report-studio test:browser` and `test:pictures`,
  and `pnpm --filter @formancy/report-pages test:browser`, which needs the
  Studio's install but not its build.
  A change to what a picture shows is retaken with `node
  scripts/pictures.mjs`, never by hand.
- **`install`** runs `pnpm test:e2e:install`.
- **`container`** runs `node scripts/container.mjs`: the server's image
  built from the checkout on the runner's Docker and run -- unconfigured it
  stops naming its settings, and with a secret it cannot resolve it stops
  with one sentence and no stack trace; configured it answers `/health`,
  the one 401 and whoami, reads a key set file and reads it again on
  SIGHUP, runs as `node`, carries the licence, writes its store and not its
  own code, runs on a read-only root, and reads its rate limit, proxies and
  origins (0046); a draft it saved is read back after a restart on the same
  volume, an image it kept is read back by its digest, and it saves a draft
  on a read-only root (0049); and it answers an author's `GET /v1/model`
  none, with a digest for each briefing, its composition root giving no
  model (0084). Locally it needs Docker.
- **`e-invoice`** runs `node scripts/e-invoice.mjs --java <path>` after
  `pnpm build`, on the Java the register names (0027, 0031): Mustang,
  KoSIT's validator and veraPDF, fetched by URL into `.e-invoice-cache/`
  and refused unless each SHA-256 is the one
  `docs/release/e-invoice-tools.json` registers, and veraPDF, its own and
  Mustang's copy, no older than the register's floor. Mustang and KoSIT
  judge the XML the runtime writes of each e-invoice sample, an
  XRechnung's in KoSIT's XRechnung scenario (0038), veraPDF and Mustang
  the PDF/A-3b the renderer draws of each Factur-X and of variants that carry
  the first sample's e-invoice on other pages -- every starter's but an
  XRechnung's, whose copy is no PDF/A (0065), a page
  of every image kind PDFKit embeds, a page of SVGs in every way
  svg-to-pdfkit paints one, one of an SVG at every bound an e-invoice
  holds one to, and a page each of four of the corpus's charts, laid out by
  ECharts (0058) -- Mustang by its PDF part too,
  never its exit status alone; veraPDF alone, with its PDF/A-2b profile
  and `--flavour 2b`, the PDF/A-2b of every starter that is no e-invoice
  and of the corpus's image, SVG, chart and font pages, and two controls
  (0057, 0058);
  each control is judged exactly as the corpus expects, at least one tool
  refusing it and each tool refusing at least one control of its format;
  and report-spec's code lists and rule ids are held to the schematrons
  they run. A warning fails it unless
  `scripts/e-invoice/accepted.json` accepts it, with its reason, in that
  file. Locally it needs a Java at least as new as each JAR's `java` in
  the register.
  A change to a tool, the corpus, a control or what the renderer draws of
  a sample or a variant -- a starter's layout among it -- is recorded for
  the judges' tests with `--record`, never by hand: a run fails where the
  recorded corpus is not the one it judged, and a recording holds no path
  of the machine it was made on.
- **`report`** builds the release report from what every job above
  collected
  ([0014](docs/decisions/0014-a-release-report-is-derived-from-the-run-that-gated-it.md),
  [`docs/release/`](docs/release/README.md)). It fails the run when:
  - a job ended other than success or left no results;
  - a published package has no suite;
  - a test or a file was skipped or failed;
  - a test file the checkout holds did not run in its suite -- a test file
    is known by its name, not by the suite's include, so one renamed past
    the include fails here;
  - the browser gate failed a check, stopped, made fewer passes than it
    planned or a pass with no check in it, or the pictures' check did not
    walk a scene `scripts/pictures/scenes.json` gives the app or found a
    picture whose page says something else -- each read from the file it
    writes in the app's `test-results/` -- or either launched another
    Chromium than Playwright pins, or launched it otherwise than
    `scripts/browsers.mjs` says;
  - an install host `scripts/install-hosts.mjs` plans was not checked whole,
    or a builder's was not at its range's floor;
  - the e-invoice gate failed, ran a tool at another version, of other
    bytes by the hash it measured, or reporting another version of itself
    than its register pins, ran a veraPDF below the register's floor, its
    own or Mustang's, ran in CI on a Java of another major version than
    the register names, judged no sample or made no control of a format,
    XML, PDF or PDF/A-2b, or judged a file otherwise than its corpus
    expects;
  - two builds of one package differ, or a tarball's built files are not
    every job's;
  - the container gate left no record, failed or failed a check, did not
    make a check `scripts/container.mjs` plans or made one it does not, or
    its image ran another Node than the Dockerfile's base or as another
    user than `node`;
  - a release gate's evidence or a limitation's `heldBy` test did not pass.

  A job added to gates.yml needs a collect step and an upload, which the
  workflows test holds, and a reader in
  `scripts/release-report/collect.mjs`, which refuses a job it has none for.
  The browsers the gates run in are `scripts/browsers.mjs`'s, Chromium
  alone; a browser added there is one the report expects the gate to have
  run in.

`scripts/workflows.test.mjs` holds the workflows to their shape:
- every third-party action is pinned to a commit;
- no `${{ }}` appears inside a script;
- a release restores no cache;
- every gates job collects and uploads under its own key, and the report
  waits for all of them;
- `verify` runs `pnpm lint` and `pnpm format:check` after the build and
  the typecheck and before the guards;
- `release.yml` checks the report before it pins, publishes only what its
  `check` and `check-sbom` jobs pinned, fetches no artefact over the
  checkout, and signs and attaches the report beside the SBOM;
- cdxgen, whose dependencies nothing locks, runs in `sbom` alone, after
  `check` has pinned the report and the tarballs; that job makes the SBOM
  from those tarballs, installed by npm outside the checkout, and has no
  output; `check-sbom` holds it to the report and to a lockfile npm writes
  there, before pinning it (0116); none of the three installs the workspace;
- in `publish`, only the npm step holds the token or runs npm, and it comes
  after both signatures;
- nothing in a workflow a release runs sets `continue-on-error`, or runs a
  command inside an `echo`, where bash would lose its failure.

Locally, run the same commands for what you changed.

`pnpm test:repo` also fails until these are done:
- After `LICENSE.md` changes, run `node scripts/licence-status.mjs --write`.
- After a package is added, run `node scripts/codecov-config.mjs --write`, and
  add the package to the `test` job's matrix.
- A new package or app, or a changed dependency or peer, needs its row in
  `docs/architecture/05-building-blocks.md` naming, as code, what its
  manifest declares; a new decision record, a link from the section it
  bears on; and a file the architecture names as code, renamed, its new
  name there.
- A new decision record needs its entry in `docs/release/limitations.json`:
  the costs a user, integrator or operator meets, or why it has none. An
  edited one needs a re-read and
  `node scripts/release-report/limitations.mjs --stamp NNNN`, and that
  includes a Status line naming a later record.
- After a dependency, a peer or a tool of the published packages changes,
  run `node scripts/release-report/readme.mjs --write`.
- After a change to what a starter prints, `pnpm build`, then run
  `node scripts/samples.mjs --write`, which rewrites `samples/` and the
  README's table of the starters (0079).
- A new package or app needs its box in `docs/images/architecture.svg`,
  drawn by hand below every package that depends on it (0079).

`test:e2e:install` is the only gate that looks at the packages from outside:
- it packs them;
- installs the tarballs into plain npm projects, one per kind of host, each
  holding only what that host has, and each builder at the newest and the
  oldest release its peer range admits (`scripts/install-hosts.mjs`);
- type-checks each consumer with `skipLibCheck` **off**, against its host's
  types: Node's for the Node packages, the DOM's and not Node's for a builder
  and for the client, whose `client` host holds it and what it declares
  alone and type-checks `client.ts` against them (0049);
- runs it: `consume.ts` under Node, which also draws an e-invoice, in
  `e-invoice.ts`, and reads the PDF/A-3b's bytes with `embedding.ts` and
  Node alone (0031), a PDF/A-2b, in `pdfa.ts` (0057), and the guide's
  quotation with its chart, in `chart.ts` (0058), and writes the
  quotation as a Word file, in `docx.ts`, its parts read with Node alone
  (0068), the quotation with a QR-bill, its slip the file's last
  section, and refused in a currency SIX does not allow (0075), the quotation
  with its chart, its chart a part of the runtime's digits and no
  workbook beside it (0076), and the e-invoice's copy, its page header
  opening with the runtime's label and no part holding the XML, the
  invoice itself refused (0077), and asks a scripted model through the
  packed report-ai, a relay carried by hand among it, in
  `model-turn.ts` (0083), and a scripted server, through `askThrough`,
  for the quotation's missing French, proposed and applied as one step
  and refused stale after an edit, in `translation.ts` (0085);
  `server.ts`, the server made in its host's process and asked over a
  socket, a draft saved through the packed client, read back and a stale
  save refused `draft-changed`, and, made with a scripted completer, its
  model asked through report-ai's `askThrough` over the packed client's
  `completeModel`, the trail recording no word of it (0084);
  `mcp.ts`, in a host of its own beside the SDK's client at the release
  report-mcp declares, the packed bin launched by the command npm linked
  through that client's stdio transport, its tools listed, a report
  validated, a command applied and a stale hash refused (0088), and the
  quotation render-checked, its title read back from page 1 (0089), and,
  beside the packed server, a draft saved and read back as the token's
  holder, saved again as the holder of the token the file holds by then,
  and a stale save refused `draft-changed`;
  `react.tsx` drawn by React's server renderer in its development and
  production builds; `angular.ts` compiled
  ahead of time, linked and bundled by `build.mjs`, and drawn by
  platform-server without the JIT compiler; and each builder and the
  client bundled for a browser;
- compiles and runs `docs/getting-started.md` (0015): every block of code in
  the guide names its host in its fence (`ts guide=node`, `tsx guide=react
  file=main.tsx`), and the gate writes the blocks into that host's project
  -- `node`, the `react-app` hosts, `angular` -- type-checks them, runs the
  Node program against the output the guide shows, draws the pages on a
  server and bundles them for a browser. `scripts/getting-started.test.mjs`
  fails when a block names no host, a file is not named in the prose before
  its block, an install line names what the gate does not install, or a
  link or anchor no longer resolves.

That matters because every other gate resolves a package through a symlink to
its source, so an `exports` map that is wrong for a consumer can be right for
the whole suite. It needs `pnpm build` first. A package's public entry points
belong in its host's consumer in `scripts/install-fixture/`, and what both
builders draw is held to report-builder-core's README once, by `structure.ts`
there.

## Conventions that live upstream

Do not restate these here; go and read them in formancy.ai and Formancy Data.

- **Layering: what may import what**, and why a core package has no
  `@types/node` — [formancy.ai 0008](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0008-layered-packages.md).
- **A name and never an address** for anything a document names —
  [formancy.ai 0077](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0077-options-may-come-from-a-named-source.md).
  An asset or a dataset in a report is a named reference the deployment
  resolves.
- **TypeScript is pinned to `~6.0.3`** for the reason the workspace catalog
  gives.
- **Releasing, provenance and signing** — [`RELEASING.md`](RELEASING.md).
- **Reporting a vulnerability** — [`SECURITY.md`](SECURITY.md).
