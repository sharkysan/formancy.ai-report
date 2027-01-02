# Changelog

All notable changes to Formancy Report. Every package moves on one version
number. The versions of the upstream `@formancy/*` packages this repository
depends on are a separate line, and a change to one is called out explicitly.

Loosely [Keep a Changelog](https://keepachangelog.com), with reasons attached —
a line that says only *what* changed is rarely the line you need six months
later.

## Unreleased

- **A report's totals and parameters stand in the report properties, after
  the styles.** The group is Summen; a sentence part may still be called
  Total. The name stays fixed. An unused total or parameter deletes without
  a question; a used one asks for a replacement, and none is not offered
  when the payment part pays that total. A total may take a field or an
  expression of each row. Angabe einfügen offers totals as well as
  parameters. Parameters move up and down. On the invoice, a new total can
  be put into a sentence and the PDF prints that number
  ([0158](docs/decisions/0158-a-reports-totals-and-parameters-stand-in-the-report-properties-after-the-styles.md)).
- **A value in a sentence, and a table column, print as the chart already
  offers.** Under Vorlage bauen the label names the value. Only what fits
  the type is offered. A format the choices do not know stays as the
  report holds it. On the invoice, the date can be a long date and the
  quantity printed at no decimal places, the PDF shows that, and one undo
  takes each back, in both builders. Table totals and a payment part’s
  amount wait
  ([0157](docs/decisions/0157-a-value-in-a-sentence-and-a-table-column-print-as-the-chart-already-offers.md)).
- **A report's styles stand in the report properties, after the
  languages.** Add, change, rename in one step, delete an unused one
  without a question, a used one only after a replacement — none allowed,
  the text then using the page font — and a style Anpassen made for one
  text under a heading of its own. On the invoice, the style `address`
  can be made smaller after its three places are shown, and one undo
  takes it back, in both builders. An empty Schrift or Textausrichtung
  says Keine; an empty style stays Keiner
  ([0156](docs/decisions/0156-a-reports-styles-stand-in-the-report-properties-after-the-languages.md)).
- **The logo asks whether it is already on the letter paper.** Under
  Change, Yes leaves that place white on the PDF for letter paper, the
  PDF to email still has the logo and the sender, the preview marks the
  place, and Word is the mail print's
  ([0155](docs/decisions/0155-the-logo-asks-whether-it-is-already-on-the-letter-paper-and-the-preview-offers-a-mail-pdf-and-a-letter-paper-pdf.md)).
- **The invoice, the payment reminder and the product data sheet open in the
  language the Studio is in.** A visitor who reads French meets a Facture
  from Formancy Technique du Bâtiment SA in Lausanne, billed to Boulangerie
  Favre SA in Genève, with the list of parts in French; one who reads
  English, an Invoice from Formancy Building Services AG in Basel, to
  Riverside Coffee Roasters AG there. German stays the Rechnung from
  Zollikofen. The reminder and the data sheet keep that firm; their words
  and the names of their parts follow the language. A word a person writes
  stays in the language they wrote it in, and a size, a colour, a picture
  or an account stays in every language. The quotation stays German, the
  inspection English. A part put on a report in several languages keeps
  each language whole, so the page a visitor is looking at still prints
  ([0154](docs/decisions/0154-the-invoice-the-reminder-and-the-data-sheet-open-in-the-visitors-language.md)).
- **In the Studio, Anpassen fills and moves what stands on every page.** Under
  the parts of the page, "On every page" lists the head and the foot even where
  neither holds anything. Text, a picture, a line and a page number go there;
  a table, a chart, a signing place and a new page stay grey. A part that
  printed once may be taken onto every page. Page 1's top is as on every page,
  its own, or nothing. A billed last page still prints no footer; earlier pages
  may. Dragging a header into the body stays off
  ([0153](docs/decisions/0153-the-head-and-the-foot-of-every-page-are-filled-and-moved-in-anpassen.md)).
- **The trust boundaries a security review named are held in code.** The
  server holds a model's user part to the form report-ai writes and
  withholds accounts again; a change's description is withheld the same
  way, and an IBAN split across two texts is withheld with them; a PNG
  whose image data does not inflate is refused when it is kept
  or added; the runtime checks an image's and a font's bytes against their
  digest; a draft's digest covers who saved it; `http:` is loopback alone;
  `maxPages` is at most 1000; an asset GET is sandboxed; a keep is refused
  before its body is read; CORS holds a token-bearing request that names
  an Origin; and a render names its places by their digest
  ([0149](docs/decisions/0149-the-trust-boundaries-the-security-review-named-are-held-in-code.md)).
- **If an agent reads its token from a file, make that file yours alone:** `chmod 600`. On
  Linux and macOS, report-mcp no longer uses one that others can read. Its `render_check`
  refuses more assets than a report may declare, or one too large, before it decodes any. In
  the server, preflights are counted apart from what they ask for, a page at the server's own
  address needs no entry in `FORMANCY_REPORT_CORS_ORIGINS`, and the store follows no symbolic
  link under its root, which may itself be one
  ([0150](docs/decisions/0150-a-page-on-the-servers-own-origin-is-no-other-site-and-what-a-second-reading-of-the-review-left-is-held.md)).
- **The Studio's downloads are of what you wrote.** Whoever changed a text and pressed
  Download PDF at once saved the page as it was before, and nothing said so: the invoice
  went out with its old terms. The PDF, the XML and the Word file wait for the new page
  now, about a second, and so does the invoice in the firm's demo. No package offers a
  download, so nothing you installed is concerned. If your own page offers one beside a
  builder, try it: type, and press at once
  ([0143](docs/decisions/0143-a-press-on-a-download-saves-the-print-of-what-is-written.md)).
- **The Studio, the product pages and the firm's demo show formancy's mark,** in the bar
  and in the browser's tab, as every other page of formancy.ai does. No package draws it
  ([0144](docs/decisions/0144-the-studio-the-product-pages-and-the-demo-carry-formancys-mark-held-here-once-until-a-package-has-it.md)).
- **In the Studio, a text is made larger, bold, italic or coloured under its words,** and on
  the page itself. It changes that text and no other: before, whoever wanted a larger title
  changed a style in the builder, and with it every text that wears it. The colours of the
  firm's mark are offered, where it is an SVG, and a colour that is hard to read on white
  paper is said to be. For a host of its own, report-builder-core has the actions `setFont`
  and `copyFont`, and `fontOf`, `sizeStep` and `isPale`. A text changed so has a style of its
  own in the report, which the builder lists among the template's
  ([0145](docs/decisions/0145-how-one-text-is-written-is-asked-under-its-words-and-changes-that-text-alone.md)).
- **A link opens the Studio in a language:** `https://formancy.ai/report/?lang=en`, `de` or
  `fr`. Without it the Studio opens in the browser's, as before. The product pages' links
  name their own, so that the buttons a page speaks of are called so
  ([0146](docs/decisions/0146-a-link-names-the-language-the-studio-opens-in.md)).
- **All text of a report is made larger or smaller by one number,** `page.textPercent`, in
  the PDF and in the Word file: 110 prints a title of 16 points at 17.6 and a text of 10
  at 11. A QR-bill's slip stays as SIX has it. The report's own properties have it in both
  builders, "All text, in per cent". Only text grows: a word that its table column no longer
  holds is refused, as before, so look at a table once you change it. Nothing prints
  otherwise in a report without the number. 0.7.0 refuses a report that has it
  ([0147](docs/decisions/0147-all-text-of-a-report-prints-at-one-per-cent-of-its-sizes.md)).
- **The sizes of text that names none are exported,** `DEFAULT_TEXT_SIZES` of report-spec
  and report-runtime: 10 points, 9 in a table and 8 in a chart. An engine of your own reads
  them there; a table without rows says in `emptySize` how large its empty text prints, and
  `emptyTextStyle` gives that text's style (0147).
- **A model asked for a change is told of that number,** so the change's briefing has another
  digest. Report's server and the page that asks it take the release together, and a host
  whose own server pins the briefing by its digest pins the new one (0147).
- **In the Studio, the whole page is written in another family or size by one press:**
  "Whole page" is the first row of the list, with three families, each shown in itself, and
  four sizes. A table's columns make room for the wider words, or the list says that there
  is none, where the page was refused before
  ([0148](docs/decisions/0148-a-page-is-written-in-another-family-or-size-by-one-press-its-tables-columns-fitted-to-what-the-renderer-says-their-words-need.md)).
- **The renderer says how narrow a table's columns may be:** `columnNeeds(document)` of
  report-render-pdf, in both entries, the points each column needs for its widest word, before
  anything is rendered. If your application makes text larger or changes its font, ask it, and
  hand the answer to report-builder-core's action `setPageLetters`, which fits the columns
  (0148).
- **A Word file says what a Liberation font is like:** Times New Roman for Liberation Serif,
  Arial for Sans and Courier New for Mono, for a computer that has none of them, and lists a
  serif as one where a report's `sans` is mapped to it. It was listed as a face without
  serifs (0148).
- **A font token is mapped by a command,** report-core's `mapFont(report, family, faces)`; it
  was the one property of a report no command changed. A model is not offered it (0148).
- **In the Studio, a TrueType file of one's own is read as the renderer reads
  it:** under the three families of "Whole page" a person brings one static
  file. A WOFF, a variable font or CFF is refused. One file stands for bold
  and italic it is not, and the list says so. A character the face lacks is
  tried before the page is written in it, and the page stays
  ([0151](docs/decisions/0151-a-page-is-written-in-a-truetype-file-of-ones-own-read-as-the-renderer-reads-it-tried-once-and-named-yours.md);
  adding puts the file on the list and leaves the page, 0152).
- **In the Studio, a text may be written in a font from the list beside the page:**
  under "Whole page" stands "Add a font…". Adding a file puts it on the list and
  leaves the page. Each text shows one closed line, "Font: As the page", and opens
  the list only when that line is tapped. A text with no choice follows the page;
  choosing a listed font changes that text alone, and the same file may stand on
  several. The format maps eight further tokens for those families; an unmapped
  one is refused at print. A model asked for a change is told of those tokens,
  so the change's briefing has another digest. Report's server and the page that
  asks it take the release together, and a host whose own server pins the
  briefing by its digest pins the new one
  ([0152](docs/decisions/0152-a-text-is-written-in-a-font-from-the-list-beside-the-page-and-one-that-names-none-follows-the-page.md)).

## 0.7.0 — 2026-12-30

**In short.** The seventh release, still a developer preview: for evaluating
Formancy Report and building against it. The report format is still version
"0", the draft, so a report written now is not promised to be read by a
later release
([0004](docs/decisions/0004-three-version-lines-each-refused-when-unknown.md)).
It is a small one, and nothing in the format or in what a report prints has
changed. Take it if your people write a decimal comma, or if you read Formancy
Data:

- **A number typed with a decimal comma is the number that was typed**, in
  either builder. In some browsers, Chrome in Swiss German among them, `7,5` mm
  became 75 mm with nothing said. **Look at the widths, heights and margins of
  the reports built so**: no upgrade mends a number that is stored
  ([0142](docs/decisions/0142-a-number-in-the-properties-is-typed-in-a-text-box-since-some-browsers-take-the-comma-out-of-a-number-box.md)).
- **Report reads the Formancy Data that Data says to run.** 0.6.0 asked for a
  server at 0.8.0, and Data says to replace every one from 0.4.0 to 0.8.0 for
  a hole they have. 0.7.0 is built for 0.10.0
  ([0016](docs/decisions/0016-the-data-provider-reads-formancy-data-0-1-0-best-effort.md)).
- **When you upgrade.** Nothing takes this release by itself: a range of
  `^0.6.0` stays at 0.6.0, since what follows asks something of you.
  - If you read Formancy Data, upgrade its server to 0.10.0 first, by its
    changelog, and your own `@formancy/data-client` to exactly 0.10.0.
  - If you run `@formancy/report-server` with a public key from a PEM file,
    look at the key: with an RSA key under 2048 bits it does not start
    ([0047](docs/decisions/0047-report-server-verifies-the-hosts-token-with-formancy-datas-data-identity-0-3-0.md)).
  - The upstream `@formancy/*` packages move from 0.18.0 to exactly 0.21.0;
    `@formancy/themes`, which you install beside a builder, moves with them.
  - A test of yours that finds a number of the properties as a `spinbutton`
    finds a `textbox`.
- **Not in this release:** render jobs on a server of Report's own, which
  renders nothing yet, and a published server image; a consistent read
  from Formancy Data; a published PDF viewer; a model in the server's
  container, and a model asked by any test, whose answers are recorded;
  the editor's own words in Italian; a credit note as an e-invoice; a Word
  file of a report that marks a place to sign; a window of other measures
  than a Swiss C5 envelope's; a second list of detail rows, and groups
  nested in groups; Excel, CSV or HTML; barcodes other than QR codes; and
  scripts other than Latin, Greek and Cyrillic. The
  [roadmap](docs/roadmap.md) says what comes next.

<details>
<summary>Everything that changed in 0.7.0, with the reasons</summary>

- **A number typed with a decimal comma in either builder is the number you
  typed.** Some browsers take the comma out of a number box: in Chrome in Swiss
  German, a width of `7,5` mm became 75 mm, and nothing said so. **Look at
  the widths, heights and margins of a report built by people who write a
  comma.** The boxes of the properties are text boxes now, which take a point or a
  comma, and refuse a word with the reason. They have no arrows, and a test that
  finds one as a `spinbutton` finds a `textbox`, as `PROPERTY_ROLES` says
  ([0142](docs/decisions/0142-a-number-in-the-properties-is-typed-in-a-text-box-since-some-browsers-take-the-comma-out-of-a-number-box.md)).
- **A report's data is read from a Formancy Data 0.10.0 server**, and no longer
  from one at 0.8.0. Data says to replace every server from 0.4.0 to 0.8.0 for a
  hole they have, and Report 0.6.0 asked for one at 0.8.0, so you could not
  follow both. Upgrade the Data server first, walking every *Upgrade from*
  section of
  [Data's changelog](https://github.com/sharkysan/formancy.ai-data/blob/v0.10.0/CHANGELOG.md)
  from the release you run, and move your own `@formancy/data-client` to exactly
  0.10.0 with it. No binding changes, and what a report reads is what it read
  ([0016](docs/decisions/0016-the-data-provider-reads-formancy-data-0-1-0-best-effort.md)).
- **`@formancy/report-server` does not start with a weak public key in a PEM**: an
  RSA key under 2048 bits or with a public exponent under 65537, or an Ed25519
  point of small order, in the file `FORMANCY_REPORT_IDENTITY_PUBLIC_KEY_FILE`
  names. It says why. A key set's keys were always held to this, and a PEM's was
  not. Look at yours before you upgrade. The rule is Data's verifier's, now at
  exactly 0.10.0, and no token is judged otherwise
  ([0047](docs/decisions/0047-report-server-verifies-the-hosts-token-with-formancy-datas-data-identity-0-3-0.md)).
- **Report runs on formancy 0.21.0**, each `@formancy/*` package at exactly that
  release, from 0.18.0. In a report nothing changes: no hash and no colour, and
  one expression more compiles, one that goes through a list written empty. A
  consumer of the Data provider installs one `@formancy/spec` again. **If you
  print a formancy form's submissions, look at the numbers people typed with a
  decimal comma**: until 0.21.0 some browsers dropped it, so that `500,50` was
  stored as 50050, and a report prints what is stored.
  [formancy's MIGRATIONS.md](https://github.com/sharkysan/formancy.ai/blob/v0.21.0/MIGRATIONS.md)
  says which browsers, and what else its own forms do otherwise.
- **The README says what a Word file leaves out**: the scissors on a QR-bill's
  slip. It said that nothing is
  ([0075](docs/decisions/0075-a-qr-bills-slip-is-written-into-a-word-file-on-a-page-of-its-own-and-every-line-of-it-is-shown-to-fit.md)).

</details>

## 0.6.0 — 2026-12-29

**In short.** The sixth release, still a developer preview: for evaluating
Formancy Report and building against it. The report format is still version
"0", the draft, so a report written now is not promised to be read by a
later release
([0004](docs/decisions/0004-three-version-lines-each-refused-when-unknown.md)).
What you can do now that you could not with 0.5.0:

- **Print an address that stands in an envelope's window.** A columns block
  in the report header says at which side the window is, `envelopeWindow`,
  and page 1 keeps the address where a Swiss C5 envelope shows it, whatever
  stands over it, and what follows under the window, in the PDF and in the
  Word file. What has no room over it is refused, with why. No printed sheet
  was held to an envelope
  ([0141](docs/decisions/0141-an-address-stands-in-an-envelopes-window-whatever-is-over-it-chosen-by-its-side-and-by-no-millimetre.md)).
- **Say how far two columns stand apart**: a columns block has a `gap`, in
  points, where a word at the end of one ran into the first of the next
  ([0138](docs/decisions/0138-two-parts-stand-beside-each-other-in-a-row-somebody-pulls-together-and-one-at-the-right-is-in-a-row-with-room-before-it.md)).
- **Print a chart whose names are long.** A name with no room under its bar
  is broken between its words, over at most three lines, where the whole
  report was refused
  ([0140](docs/decisions/0140-a-name-with-no-room-under-its-bar-is-broken-at-its-spaces-over-at-most-three-lines.md)).
- **Change a payment's account once.** A new IBAN changes the QR-bill, the
  e-invoice, the payment codes and the lines that print it, in one step and
  in every language of the report, where the old one stayed printed beside
  the code; and an ordinary IBAN on a QR-bill whose reference comes from
  the data prints again
  ([0135](docs/decisions/0135-an-account-typed-beside-the-page-counts-once-it-was-read-under-the-old-one-and-a-picture-is-exchanged-where-it-stands.md)).
- **Build a view of your own for whoever only adapts a report.**
  `@formancy/report-builder-core` gives a page as a list of the parts a
  reader sees, what to ask of each, where something may be put, moved or
  stand beside another, the white between them in millimetres, and what a
  new account would do before it does it; and
  `@formancy/report-builder-react` exports the fields it is drawn with
  ([0132](docs/decisions/0132-a-page-is-asked-about-part-by-part-each-part-worked-out-from-the-outline-and-each-question-a-field-it-already-has.md),
  [0136](docs/decisions/0136-the-page-is-worked-on-where-it-is-printed-in-blocks-a-reader-sees-with-the-same-acts-in-the-list-beside-it.md),
  [0137](docs/decisions/0137-the-space-between-two-parts-is-one-measure-drawn-on-the-page-and-typed-in-millimetres.md)).
- **See such a view.** The Studio, which no package publishes, opens on it
  at formancy.ai/report/: the page as it prints, with its parts beside it.
  Click a text and write, put something new at a "+", pull a part or the
  space over it, exchange the logo. The builder is one press away
  ([0133](docs/decisions/0133-the-studio-opens-on-the-parts-of-the-page-by-their-names-and-asks-each-what-an-office-would-change.md),
  [0139](docs/decisions/0139-a-code-a-chart-a-further-table-and-a-new-page-are-put-on-the-page-each-beginning-as-one-that-prints-and-asked-for-in-an-offices-words.md)).
- **Security: `@formancy/report-server` runs on Fastify 5.12.10**, whose
  releases since 5.12.7 mend security defects of Fastify's own. Upgrade it
  if you run it, and build your image of it again.
- **When you upgrade.** The upstream `@formancy/*` packages move from 0.17.0
  to exactly 0.18.0; Formancy Data's client and verifier stay at exactly
  0.8.0, so `@formancy/report-data-provider` installs a second
  `@formancy/spec` beside yours. One version of a formancy form is read no
  longer: one published with an option's picture whose address begins with
  `/\`. A report that has a `gap` or an `envelopeWindow` is refused whole by
  0.5.0. A new account typed in either builder now changes every place of
  the report that names the old one, and not the field alone. A builder of
  your own that draws the design view reads `labelled` of each box, which
  says whether its label is drawn.
- **Not in this release:** render jobs on a server of Report's own, which
  renders nothing yet, and a published server image; a consistent read
  from Formancy Data; a published PDF viewer; a model in the server's
  container, and a model asked by any test, whose answers are recorded;
  the editor's own words in Italian; a credit note as an e-invoice; a Word
  file of a report that marks a place to sign; a window of other measures
  than a Swiss C5 envelope's; a second list of detail rows, and groups
  nested in groups; Excel, CSV or HTML; barcodes other than QR codes; and
  scripts other than Latin, Greek and Cyrillic. The
  [roadmap](docs/roadmap.md) says what comes next.

<details>
<summary>Everything that changed in 0.6.0, with the reasons</summary>

- **The demo says what it keeps of a visitor.** To give each internet connection three
  copies at once, Data's live demo keeps a code made from the visitor's IP address, a
  little over an hour at the most. Data's own page says so before a start, and ours
  started copies in the same demo without a word of it. It says it now, under the
  button, in every language of the demo
  ([0127](docs/decisions/0127-one-page-beside-the-studio-prints-from-formancy-datas-live-demo-and-may-ask-it-alone.md)).
- **The demo says when an internet connection has no copy left.** Data's live demo
  gives one connection three copies at once now. Whoever asked for a fourth read that
  the database had not accepted something. The page says what it is and what to do,
  in every language of the demo
  ([0127](docs/decisions/0127-one-page-beside-the-studio-prints-from-formancy-datas-live-demo-and-may-ask-it-alone.md)).
- **The Studio opens on the page and what an office would change on it.** Whoever
  wanted another payment term found an outline, a design view and fourteen fields. Now
  the parts of the page stand beside it by their names, each with what it says today:
  press one, in the list or on the page, write, and the page shows it. A table asks which
  columns your customer sees, and a text what prints when a value is missing. The builder
  as it was is one press away, "Build the template", over the same report and the same undo
  ([0133](docs/decisions/0133-the-studio-opens-on-the-parts-of-the-page-by-their-names-and-asks-each-what-an-office-would-change.md)).
- **Add something to the page, and move what is on it, right there.** The Studio showed the
  page as it prints and let nobody touch it. Now a "+" stands between its parts: press it
  and choose a text, a picture, a line or a place for a signature. Click a text
  and write in it. Take a part with the mouse and let it go where the line shows, or use
  Up, Down and Remove. On a phone and by the keyboard the list does the same. The bar
  links the legal notice and the privacy notice
  ([0136](docs/decisions/0136-the-page-is-worked-on-where-it-is-printed-in-blocks-a-reader-sees-with-the-same-acts-in-the-list-beside-it.md)).
- **Set the space between two parts in millimetres.** How far a sentence stands from the
  table was the template's to say. Now pull the sentence, or the white over it, with the
  mouse: what is under it goes along, and the number is beside it. Over the first part it is
  measured from the paper's edge, for a letterhead. Or type it, on the page or in the list,
  "Space above" and "Space below" the part. What it says is what a ruler says on the
  paper ([0137](docs/decisions/0137-the-space-between-two-parts-is-one-measure-drawn-on-the-page-and-typed-in-millimetres.md)).
- **Put two parts beside each other, and one at the right.** The logo stood over the sender, and
  to have it beside it was the template's to build. Now pull it to the side of the sender: an
  upright line shows that it lands beside it. Pull the edge between the two, or type a width.
  Pulled to the side by itself a part stands at the left, in the middle or at the right, as
  the three buttons at it say too. Pull it out again, and it stands by itself. Where it will
  stand is drawn before you let go, and no word is broken for it. A table takes nothing beside
  it, and says so
  ([0138](docs/decisions/0138-two-parts-stand-beside-each-other-in-a-row-somebody-pulls-together-and-one-at-the-right-is-in-a-row-with-room-before-it.md)).
- **Put a QR code, a chart, a further table or a new page on the page.** A "+" offered a text, a
  picture and a line, and the rest was where the template is built, in the format's words. A code
  asks where it leads, and says so while it still leads to our example. A chart begins as one that
  prints for the rows there are, with a title and a pie's amounts, and asks what it shows, by what
  it is split and in which form; one without room says why, and offers what has. A
  further table begins as the one that is there, for a packing list with two of its columns. A new
  page is drawn on the paper where it begins, and pulled there. What cannot stand at a place says
  why, and where it could
  ([0139](docs/decisions/0139-a-code-a-chart-a-further-table-and-a-new-page-are-put-on-the-page-each-beginning-as-one-that-prints-and-asked-for-in-an-offices-words.md)).
- **Bars say what was bought.** A chart whose names did not stand beside each other under its bars
  was refused, and five things on an invoice never did. A name with no room is broken between its
  words now, over at most three lines. A word is never cut, and a chart whose names fit prints as it
  did, to the byte
  ([0140](docs/decisions/0140-a-name-with-no-room-under-its-bar-is-broken-at-its-spaces-over-at-most-three-lines.md)).
- **The customer's address stands in the envelope's window.** A larger logo pushed it out, and
  the table's first line was read from outside. Open the address and choose the window at the
  left or at the right: the address stands where a C5 envelope's window always shows it, whatever
  is over it, the invoice's facts change sides, and the table begins under the window. The window
  is drawn on the page, and what has no room over it is refused, with why. For a host, a columns
  block has an optional `envelopeWindow`, and a document with one prints as a PDF and as a Word
  file; an earlier release refuses a report that has it
  ([0141](docs/decisions/0141-an-address-stands-in-an-envelopes-window-whatever-is-over-it-chosen-by-its-side-and-by-no-millimetre.md)).
- **The format has a gap between columns.** `gap` of a columns block is what stays free between each
  two, in points. Without it a word at the end of one column ran into the first of the next. It
  prints in the PDF and in the Word file, and both builders have a field for it. A report without
  one prints as it did
  ([0138](docs/decisions/0138-two-parts-stand-beside-each-other-in-a-row-somebody-pulls-together-and-one-at-the-right-is-in-a-row-with-room-before-it.md)).
- **A new account or a new logo, without the builder.** The Studio's first view asks for
  the IBAN your customers pay to and checks it as you type: a wrong digit is told in
  plain words. Nothing changes until you have seen the old and the new one together and
  taken it, and one you leave half done says that it waits. A logo is exchanged where it
  stands, in its own proportions, and made larger or smaller
  ([0135](docs/decisions/0135-an-account-typed-beside-the-page-counts-once-it-was-read-under-the-old-one-and-a-picture-is-exchanged-where-it-stands.md)).
- **A payment's account is changed wherever the page names it.** The line "IBAN: …" beside a
  payment code was words of its own: a new account in the code left the old one printed
  next to it, in either builder. An account, its BIC and its name now change the bill,
  the e-invoice, the codes and the lines that print them as one step, in every language
  of the report. A line you type over by hand changes no code
  ([0135](docs/decisions/0135-an-account-typed-beside-the-page-counts-once-it-was-read-under-the-old-one-and-a-picture-is-exchanged-where-it-stands.md)).
- **An ordinary IBAN on a QR-bill whose reference comes from the data prints again.** The
  reference belongs to the QR-IBAN and stayed behind, and every bill was refused. It goes
  with it now ([0135](docs/decisions/0135-an-account-typed-beside-the-page-counts-once-it-was-read-under-the-old-one-and-a-picture-is-exchanged-where-it-stands.md)).
- **For a panel of your own:** `@formancy/report-builder-core` exports `checkAccount`, which
  says what an account would do before it does it, with the action `setAccount`;
  `askedPayment` and `termProblem` for the words beside it; `accountLine`; and
  `imageSteps` with the action `resizeImage`. `editor.addImage(file, id)` exchanges the
  picture of the image `id`. `pageBlocks`, `pagePlaces`, `placesFor` and `pageMoves`, with
  the actions `insertOnPage`, `moveOnPage` and `removeFromPage`, are the page as a
  sequence of what a reader sees, and `pageWhites` with the action `setWhite` the white
  between them. `besideWhy`, `rowEdges` and `alignmentOf`, with `putBeside`, `setEdge` and
  `alignOnPage`, are what stands beside each other.
- **In the design view no label stands under another.** A named part and the columns block
  round it wrote their names in the same corner. The part keeps its own, and
  `state.canvas.boxes` says of each box whether its label is drawn (`labelled`): a builder
  of your own reads it
  ([0133](docs/decisions/0133-the-studio-opens-on-the-parts-of-the-page-by-their-names-and-asks-each-what-an-office-would-change.md)).
- **For a panel of your own:** `@formancy/report-builder-react` exports `EditorField` and
  `EditorSamples`, one field of the editor's state and what the sample customers read,
  drawn as its builder draws them; `@formancy/report-core` exports `missingValues`, the
  values of a text that may be missing. A template's parts are best named: `name` on a
  component, or on a section around several.
- **A word typed and taken away again leaves the step before it alone.** In the Studio's first
  view, a field typed back to what it said and then typed in once more undid whatever had been
  done before the visit, without a word.
- **A page as a list of its parts, for a panel of your own.** The outline shows a
  report's structure, and somebody who only wants another date finds nothing in it.
  `@formancy/report-builder-core` works out what a reader would call the parts of the
  page, a total with its amount or a heading with its table one part each
  (`pageParts`), says which few of a part's fields are asked of them (`askedFields`),
  and which of a table's columns may be hidden (`columnChoices`, and the action
  `showColumn`, one undo step). The outline's rows have the `name` a person gave them and
  say whether one `leads` what follows. The Studio opens on it now
  ([0132](docs/decisions/0132-a-page-is-asked-about-part-by-part-each-part-worked-out-from-the-outline-and-each-question-a-field-it-already-has.md)).
- **A release asks npm to take its own identity in the token's place**, and says for which
  packages npm does not. The token stays until one release has gone out without it.
  Signing, npm and the GitHub release are a job each. What is published is as before;
  npm will name `GitHub Actions` as its publisher
  ([0134](docs/decisions/0134-npm-is-asked-to-take-the-releases-own-identity-and-what-signs-and-publishes-is-a-job-each.md)).
- **Report runs on formancy 0.18.0**, each `@formancy/*` package at exactly that
  release, from 0.17.0, for what it mends in formancy itself: if you run formancy's
  server for a public form, take it there first, by its own changelog. In a report
  nothing changes: no expression, no hash and no colour. What gave a form too much to
  work out, `matches()` with a pattern from an answer among it, no report could ever
  call. One form version is read no longer: one published with an option's picture
  whose address begins with `/\`, which a browser takes for another site
  ([0042](docs/decisions/0042-a-report-reads-a-formancy-forms-submissions-against-the-exact-version-that-collected-them-as-the-host-hands-them-over.md)). `@formancy/report-data-provider` installs a second
  `@formancy/spec` until Formancy Data moves too.
- **The demo says that a copy lives an hour at most.** Formancy Data's live demo
  now deletes a visitor's copy an hour after it was made, also while it is used, so
  that nobody holds a place for good. The page said a copy goes a few minutes after
  the last click, and told a visitor who had clicked all along the same. It says
  both now, before the copy is made and once it is gone
  ([0127](docs/decisions/0127-one-page-beside-the-studio-prints-from-formancy-datas-live-demo-and-may-ask-it-alone.md)).
- **The server runs on Fastify 5.12.10.** Fastify's three releases since 5.12.7 mend
  security defects of Fastify's own. Who installs `@formancy/report-server` has them with
  the next release, and who builds its image from this repository builds it again.

</details>

## 0.5.0 — 2026-12-26

**In short.** The fifth release, still a developer preview: for evaluating
Formancy Report and building against it. The report format is still version
"0", the draft, so a report written now is not promised to be read by a
later release
([0004](docs/decisions/0004-three-version-lines-each-refused-when-unknown.md)).
What you can do now that you could not with 0.4.0:

- **Write a text as one sentence, on the page itself.** A text's words and
  the values among them are one field, each value a chip the caret passes
  in one press, where each part had a field of its own; and in the Studio a
  double click opens the text where it prints, in the print's own face, its
  lines breaking as the PDF's do
  ([0118](docs/decisions/0118-a-texts-words-and-the-values-among-them-are-typed-as-one-sentence-a-value-one-character-of-it.md),
  [0123](docs/decisions/0123-a-text-is-written-on-the-previews-paper-where-it-prints-in-the-lines-and-the-face-of-the-print.md)).
- **See what your customers will read, and say what prints when a value is
  missing.** Give the editor a few sample customers, and under a text
  stands what each of them reads; a customer's name typed by hand is
  noticed. A text that reads a value which may be missing is warned of
  until it says what prints then: wait, leave the text out, print another,
  or leave the place empty
  ([0113](docs/decisions/0113-a-text-says-what-prints-when-a-value-it-reads-is-missing-and-one-that-does-not-is-warned-of.md),
  [0119](docs/decisions/0119-under-a-text-stands-what-each-of-a-hosts-sample-customers-reads-as-the-runtime-prints-it-and-no-model-is-told.md),
  [0120](docs/decisions/0120-a-sample-customers-value-typed-by-hand-is-noticed-and-exchanged-for-the-value-that-prints-it.md)).
- **Find your way in a builder.** The data a report reads is a pane, and a
  field is placed from it; what a person inserts stands in one menu; the
  toolbar stands in groups; a part of a report may have a name; a click on
  the Studio's Preview selects what printed there; and a problem is said in
  the editor's language, English, German or French, which the Studio
  speaks too. The first chapter of a handbook for the people who adapt a
  report is there, in German
  ([0102](docs/decisions/0102-a-click-on-the-previews-paper-selects-what-printed-there-and-the-paper-outlines-the-selection-where-the-renderer-says-each-component-landed.md),
  [0103](docs/decisions/0103-the-toolbar-stands-in-four-groups-the-core-decides-its-tools-icons-and-its-views-one-switch-that-says-which-panes-are-shown.md),
  [0106](docs/decisions/0106-the-data-a-report-reads-is-a-pane-of-its-fields-and-one-placed-is-a-text-an-image-or-a-column-that-prints-it.md),
  [0109](docs/decisions/0109-what-a-person-inserts-stands-in-a-menu-of-four-groups-behind-one-button-in-the-outline-panes-header.md),
  [0114](docs/decisions/0114-the-studio-opens-in-the-visitors-language-and-the-editor-changes-the-one-it-speaks-while-a-person-works.md),
  [0115](docs/decisions/0115-a-problem-is-said-in-the-editors-language-from-the-sentence-and-values-its-diagnostic-carries.md),
  [0117](docs/decisions/0117-the-handbook-is-for-who-adapts-a-report-a-short-chapter-a-question-its-words-and-its-pictures-held-to-the-screen.md),
  [0126](docs/decisions/0126-a-part-of-a-report-may-have-a-name-a-person-calls-it-by-which-prints-nowhere.md)).
- **Correct an e-invoice by an e-invoice, and close payments on account.**
  A ZUGFeRD or an XRechnung may correct another, which it names, and a
  final invoice says in a note what was paid on account. A sample of each,
  as ZUGFeRD, is accepted by Mustang, KoSIT's validator and veraPDF; no
  tax adviser has read either
  ([0130](docs/decisions/0130-an-e-invoice-may-correct-another-which-it-names-and-holds-one-note-for-what-was-paid-on-account.md)).
- **Read part of a list from Formancy Data**: `readReportData` takes a
  filter. And see both products at once: at formancy.ai/report/demo/ a
  visitor changes an invented firm's order in a database of their own and
  prints its invoice, a Swiss firm's or a German one's
  ([0127](docs/decisions/0127-one-page-beside-the-studio-prints-from-formancy-datas-live-demo-and-may-ask-it-alone.md),
  [0128](docs/decisions/0128-the-demo-is-in-four-languages-each-at-an-address-of-its-own-and-what-the-firm-wrote-stays-german.md),
  [0129](docs/decisions/0129-the-demo-has-a-german-firms-page-whose-invoice-to-a-business-is-an-e-invoice-shown-as-a-sheet-and-as-its-data.md)).
- **Lay your own page over the print.** `renderPdfWithBoxes` says where
  each component landed and how each paragraph is set, and
  `@formancy/report-render-pdf/lines` the lines a paragraph prints in,
  without a renderer
  ([0102](docs/decisions/0102-a-click-on-the-previews-paper-selects-what-printed-there-and-the-paper-outlines-the-selection-where-the-renderer-says-each-component-landed.md),
  [0121](docs/decisions/0121-the-lines-a-paragraph-prints-in-are-said-without-rendering-by-the-renderers-rule-and-measured-in-a-browser-as-the-pdf-is.md),
  [0122](docs/decisions/0122-a-render-says-where-each-paragraph-stands-and-how-it-is-set-and-hands-over-the-faces-it-prints-in.md)).
- **Safer where money is asked for.** A plain QR code refuses a payment
  code's payload, which no rule had read; no model is asked to translate a
  word beside an account, and a translation that writes one, or other
  digits than its source, is refused; a signing place's caption prints
  words
  ([0099](docs/decisions/0099-a-plain-qr-code-refuses-content-that-opens-as-a-payment-codes-payload-as-the-standards-write-it-and-common-line-readers-take-it.md),
  [0100](docs/decisions/0100-a-signing-places-caption-prints-words-and-one-of-white-space-alone-is-refused-where-it-is-written-and-where-a-final-render-reads-it-so.md),
  [0131](docs/decisions/0131-a-word-beside-an-account-is-a-persons-in-every-language-and-no-translation-writes-an-account.md)).
- **Security: build your server's image again.** No release publishes one,
  but the Dockerfile of 0.3.0 and 0.4.0 names a Node with a critical flaw,
  [CVE-2026-143945](https://github.com/advisories/GHSA-x786-6gw9-p85p).
  Whoever built an image from either replaces it; a host that runs the
  packages on Node 26 takes 26.15.1 or later
  ([0046](docs/decisions/0046-report-has-a-server-of-its-own-over-the-hosts-verified-identity.md)).
- **When you upgrade.** The upstream `@formancy/*` packages move from
  0.15.0 to exactly 0.17.0, and Formancy Data's client and verifier from
  0.5.0 to exactly 0.8.0: if your application reads Formancy Data, upgrade
  the Data server to 0.8.0 first, by its changelog, and declare
  `@formancy/data-client` at exactly 0.8.0. A report that uses what is new
  in the format -- `whenMissing`, a part's `name`, an e-invoice's
  `corrects` or `note` -- is refused whole by 0.4.0. A template whose plain
  QR code opens as a payment code, or whose signing place's caption prints
  nothing, does not open until it is mended in its JSON. A text that reads
  a value which may be missing prints as before and shows a warning,
  `gap-in-text`. The builders wear the workbench of
  `@formancy/themes` 0.17.0, which is light: import `room.css` beside them,
  and yours changes with it. For a host's own code: a text's property is
  written whole, at `/content`; the toolbar's tools are icons, found by
  their names as before; Angular's parts placed by hand need
  `ReportChangeAnswer` and `ReportTranslationAnswer` for a model's answer
  to be seen; and report-core's `missingWords` answers `forPerson` where it
  answered `paymentPart`.
- **Not in this release:** render jobs on a server of Report's own, which
  renders nothing yet, and a published server image; a consistent read
  from Formancy Data; a published PDF viewer; a model in the server's
  container, and a model asked by any test, whose answers are recorded;
  the editor's own words in Italian; a credit note as an e-invoice; a Word
  file of a report that marks a place to sign; a second list of detail
  rows, and groups nested in groups; Excel, CSV or HTML; barcodes other
  than QR codes; and scripts other than Latin, Greek and Cyrillic. The
  [roadmap](docs/roadmap.md) says what comes next.

<details>
<summary>Everything that changed in 0.5.0, with the reasons</summary>

- **The product pages name the Studio's buttons as you see them.** The Studio
  speaks German and French, and the German and French pages still sent a reader
  to "Starter", "Euro invoice" and "Download PDF", which their Studio does not
  show. They say "Vorlage", "Euro-Rechnung" and "PDF speichern" now, held to the
  Studio's own words by a test
  ([0056](docs/decisions/0056-the-start-page-leads-with-a-card-for-each-topic-report-is-built-around-every-card-on-the-site-names-the-tests-it-rests-on-and-no-page-compares-report-with-another-product.md)).
- **Formancy Data and Formancy Report on one page.** At formancy.ai/report/demo/
  a visitor rights the hours of an invented firm's order in a database of their
  own, makes the invoice, and finds it among the open ones and in the year's
  turnover, each sheet printed in the page. The product pages lead there, from
  the start page and from the page on invoices, each in its own language: the demo
  is in German, French, Italian and English, its sheets printed in each from one
  template, over the articles and customers the firm wrote in German
  ([0127](docs/decisions/0127-one-page-beside-the-studio-prints-from-formancy-datas-live-demo-and-may-ask-it-alone.md),
  [0128](docs/decisions/0128-the-demo-is-in-four-languages-each-at-an-address-of-its-own-and-what-the-firm-wrote-stays-german.md)).
- **An e-invoice from an order, to look at from both sides.** At
  formancy.ai/report/demo/deutschland/ a German firm's order to a business becomes a
  ZUGFeRD invoice, which can be turned over from its sheet to the data the customer's
  software reads out of the same file; an order of a person at home becomes an
  ordinary invoice. The page on invoices leads there
  ([0129](docs/decisions/0129-the-demo-has-a-german-firms-page-whose-invoice-to-a-business-is-an-e-invoice-shown-as-a-sheet-and-as-its-data.md)).
- **`readReportData` takes a filter.** `detail.filter` narrows a list to the rows a
  report is of, in Data's own terms and on every page: a year of five, or the
  invoices still open. Nothing in the data says that it was narrowed, so the report
  says so (0127).
- **What the BMF's letter of 15 October 2026 means for an e-invoice is written
  down.** An ordinary invoice holds every detail the letter and the table it
  recommends ask for, each in the term they name
  ([0027](docs/decisions/0027-a-report-carries-one-en-16931-invoice-written-from-the-values-its-page-prints.md)).
- **The words beside an account are a person's to translate.** Of what a language
  lacks, a model was never asked for the payment part's words. Nor is it asked now
  for those of a component that prints an account, an invoice's bank line among them:
  the builders and `validate_report` list them for a person. A translation that writes
  an account, or other digits than its source, is refused. `missingWords` of report-core answers `forPerson` where it
  answered `paymentPart`
  ([0131](docs/decisions/0131-a-word-beside-an-account-is-a-persons-in-every-language-and-no-translation-writes-an-account.md)).
- **An e-invoice can correct another, and close payments on account.** A German
  seller that must issue e-invoices, from 2027 or 2028, corrects one by an
  e-invoice too. An e-invoice of type 384 names the invoice it corrects
  (`corrects`), and states it anew or bills the difference in lines of negative
  quantities. A `note` of several lines says what each payment on account was,
  beside their sum. Both are for ZUGFeRD and XRechnung, edited in both builders,
  and taken by Mustang, KoSIT's validator and veraPDF. A credit note (381) is
  still refused, and nothing holds a correction to the invoice it names
  ([0130](docs/decisions/0130-an-e-invoice-may-correct-another-which-it-names-and-holds-one-note-for-what-was-paid-on-account.md)).
- **report-documents refuses a dictionary that holds one key twice.** PDF allows none,
  and readers part over which value they keep, so that a page could be read as one
  thing and shown as another. It held the last before. A cross-reference stream that
  does not list itself is held to its length as every other stream is (0054).
- **report-server says `X-Content-Type-Options: nosniff` on every answer**, an image it
  kept among them (0046, 0049).

- **A report's data is read from a Formancy Data 0.8.0 server.** Data's client
  and server are one release, so upgrade the Data server to 0.8.0, walking every
  *Upgrade from* section of
  [Data's changelog](https://github.com/sharkysan/formancy.ai-data/blob/v0.8.0/CHANGELOG.md),
  and move your own `@formancy/data-client` to exactly 0.8.0 with
  `@formancy/report-data-provider`. A client of 0.5.0 refuses a form whose list
  offers a condition of several values, which a 0.8.0 server offers.
  `@formancy/report-server` verifies tokens through `@formancy/data-identity`
  0.8.0, by the same rules. Both pin formancy 0.17.0, which Report takes, so a
  host no longer installs a second `@formancy/spec` through the provider
  ([0016](docs/decisions/0016-the-data-provider-reads-formancy-data-0-1-0-best-effort.md),
  [0047](docs/decisions/0047-report-server-verifies-the-hosts-token-with-formancy-datas-data-identity-0-3-0.md)).

- **A part of a report has a name.** Whoever adapts a template looks for
  "Validity" and found "Diese Offerte ist gültig bis [Gültig bis]." among rows
  that begin alike. Every component may have a `name` now, typed as "Name of
  this part" in either builder: the outline, the design view, the problems and
  the messages call the part by it, and it prints nowhere. A report that has
  one is refused by an earlier release
  ([0126](docs/decisions/0126-a-part-of-a-report-may-have-a-name-a-person-calls-it-by-which-prints-nowhere.md)).
- **The Studio and the product pages are light.** They take formancy's room
  from `@formancy/themes` 0.17.0: white sheets on a tinted ground and one
  violet, where it was a near-black bench. If you import `room.css` beside our
  builders, yours changes with it. `report-builder.css` follows the workbench of
  that release whatever your colours: nothing but the rulers' figures is
  smaller than 13 pixels, no label is in capitals, a field has a line that says
  where to type and a chosen row one all round. It still dresses a builder over
  an older workbench. A PDF is not touched
  ([0125](docs/decisions/0125-the-studio-and-the-pages-wear-the-light-room-at-its-type-and-no-stylesheet-here-types-a-colour-of-its-own.md)).
- **A response begun on an earlier version of its form prints.** formancy keeps
  what the later version no longer asks for beside the answers, under
  `__orphaned`; `@formancy/report-forms` took that for an answer to an unknown
  field and refused the whole submission, `unknown-answer`. It reads past it
  now ([0042](docs/decisions/0042-a-report-reads-a-formancy-forms-submissions-against-the-exact-version-that-collected-them-as-the-host-hands-them-over.md)).
- **A review says when a form gave a question's key to another.** Delete
  `phone`, rename `mobile` to it, and a report that reads `phone` prints mobile
  numbers. `reviewFormVersion` called such a version compatible, or offered the
  other question's label; it says so now, as `field.removed`, and offers to print
  nothing of the field or to remove it
  ([0048](docs/decisions/0048-a-form-version-that-removes-moves-or-retypes-a-field-a-report-reads-blocks-that-reports-submissions-of-it-until-reviewed-anything-else-prints.md)).
- **Report runs on formancy 0.17.0**, each `@formancy/*` package at exactly
  that release, from 0.15.0. No spec version, expression or report hash
  changes with it.
- **A text is written on the page itself.** To change a word, a person found it
  on the Preview, then its row in the outline, then its field in the
  properties. In the Studio a double click opens it where it prints, in the
  print's own face, its lines breaking as the PDF's do, a value shown as what
  this customer reads, the page drawn larger where its letters were too small
  to write in. It is written on leaving it, in one undo step; the
  viewer's "Write on the page" and Enter on the paper are the keyboard's way.
  A table, a text over a page break and another language are written in the
  properties, and the Preview says so. For a host of your own:
  report-builder-react exports `Sentence`, which stands in the lines a
  `setting` gives it, and report-builder-core `sentenceLines` and `pastBreak`.
  ([0123](docs/decisions/0123-a-text-is-written-on-the-previews-paper-where-it-prints-in-the-lines-and-the-face-of-the-print.md))
- **The release report is a third as long.** Behind each known limitation
  stood its record's title, its link and all its Status said of later records,
  two megabytes together, which GitHub refused as a run's summary without
  failing anything. A limitation names its record by number now, and the
  records follow once, each with its title, its link, and the later ones it
  names.
- **The packages underneath are current.** `@formancy/report-documents` reads
  with `@pdfme/pdf-lib` 6.2.8, of whose changes none reaches it: it decodes a
  PDF's strings itself and refuses an encrypted file. `@formancy/report-server`
  limits requests with `@fastify/rate-limit` 11.3.0, which mends a race in a
  way of limiting logins the server does not use. The release signs with a
  Cosign it names, 2.6.6, where a newer installer would have taken Cosign 3
  unasked.
  ([0124](docs/decisions/0124-the-release-names-the-cosign-it-signs-with-and-stays-on-2.md))
- **A render says how each text is set.** For a page of your own that lays
  words over the print: `renderPdfWithBoxes` gives, beside the boxes, where
  each paragraph stands, how wide a line of it may be, each line's top, height
  and baseline, and each run's face, size and colour, with the faces
  themselves, in the bytes the PDF embeds a subset of.
  ([0122](docs/decisions/0122-a-render-says-where-each-paragraph-stands-and-how-it-is-set-and-hands-over-the-faces-it-prints-in.md))
- **The lines a paragraph prints in, without printing it.** A browser breaks
  a paragraph now and then elsewhere than the PDF does, so a page that shows a
  text as it prints could only guess. `@formancy/report-render-pdf/lines`
  says each line and where each word stands, by the rule the PDF is broken
  by, and Chromium, Firefox and WebKit measure for it to the font's own unit.
  It loads no renderer. Writing on the page, above, stands on it. For a host of your own: a font you map is
  embedded as before, and the renderer now depends on `linebreak` 1.1.0
  itself, which pdfmake brought already. A font crafted to keep a table in its
  own directory is refused now, where its bounds were read of other bytes than
  were embedded.
  ([0121](docs/decisions/0121-the-lines-a-paragraph-prints-in-are-said-without-rendering-by-the-renderers-rule-and-measured-in-a-browser-as-the-pdf-is.md))
- **A customer's name typed by hand is noticed.** "Dear Mia Frei" reads right
  on her page and greets every other tenant as her. Where a text holds what a
  value prints for one of your sample customers, the editor says that every
  customer reads it, and one press puts the value there, a date or an amount
  in the format it was typed in. A value put into a sentence from its menu now
  prints as one placed from the data does, a date in the report's language
  rather than 2026-12-24. For a host of your own: a sample customer's `read`
  may give `values` beside the texts, report-runtime's new `readValues`.
  ([0120](docs/decisions/0120-a-sample-customers-value-typed-by-hand-is-noticed-and-exchanged-for-the-value-that-prints-it.md))
- **What your customers read stands under the sentence.** A person writing
  "[Address], [Floor]" saw one customer's page, the one with every value.
  Give the editor a few sample customers, and under a text stands what each
  of them reads, with what a missing value does: "Prints the other text.
  Missing: Floor". For a host of your own: `samples` in the editor's options,
  a name and a function each, one line over report-runtime's new `readTexts`;
  no model is told a word of them. The Studio's starters have three each, and
  its Preview prints the page of the one you choose.
  ([0119](docs/decisions/0119-under-a-text-stands-what-each-of-a-hosts-sample-customers-reads-as-the-runtime-prints-it-and-no-model-is-told.md))
- **A sentence is written as one.** "This offer is valid until [date]." was
  three fields, a part each, and a value could be neither moved nor added. A
  text's words and values are one field now, each value a chip among the
  words: the caret goes past it in one press, Backspace takes it, and cutting
  and pasting moves it. "Insert a value" puts one in where the caret is, and
  Subscript and Superscript act on what is selected. So are a signature's
  caption, the text that prints in another's place and the words opened on the
  page; in another language each part keeps its field. For a host of your own:
  `setProperty` takes the whole sentence at `/content`, `/caption` or
  `/whenMissing/content`, not a run at `/content/0/text`; a field of the kind
  `sentence` says what each character is; and a builder of your own draws it
  with `sentencePieces` and the functions beside it.
  ([0118](docs/decisions/0118-a-texts-words-and-the-values-among-them-are-typed-as-one-sentence-a-value-one-character-of-it.md))
- **A handbook, for the people who adapt a report.** Its first chapter, in
  German, is on what prints when a value is missing: what each answer does, and
  which to take when in doubt. What it writes in bold is held to the words on the
  screen by a test. French, Italian and English follow.
  ([0117](docs/decisions/0117-the-handbook-is-for-who-adapts-a-report-a-short-chapter-a-question-its-words-and-its-pictures-held-to-the-screen.md))
- **The SBOM names what npm installs of a release, and nothing else.** The
  release checked that nothing was missing from it, and not that something was
  in it that nobody installs. It is held to npm's own lockfile of the packages
  now, in a job the tool that makes it never runs in. 0.4.0's holds to it. What
  npm calls optional, PDF.js's canvas and its builds, it still leaves out.
  ([0116](docs/decisions/0116-the-sbom-is-judged-in-another-job-than-the-one-that-makes-it.md))
- **A problem is said in the editor's language.** A German or French builder
  said its own words in its language and every problem in English. All of
  report-core's sentences are written in German and French now, for the person
  who edits: what is wrong, and what to do about it. For a host of your own:
  a diagnostic has a member more, `sentence`, what it says as data, which
  report-core's `writeSentence` writes in a language you give it; `message`
  is the English it always was, word for word. What the expression compiler
  says of its own, and the validator's refusals, are still English.
  ([0115](docs/decisions/0115-a-problem-is-said-in-the-editors-language-from-the-sentence-and-values-its-diagnostic-carries.md))
- **The Studio speaks German and French.** The builders have had both since
  0.1.0, and nothing on the page offered them. The Studio opens in the first of
  the browser's languages it has, and a choice at the bar's end changes the
  bar, the Preview, the starters' names, their example changes and the builder
  at once. For a host of your own: the action `setEditorLocale` changes the
  language of an open editor, with the undo history, the selection and an
  answer held for review as they were, and `hostView.name` may be a name for
  each language.
  ([0114](docs/decisions/0114-the-studio-opens-in-the-visitors-language-and-the-editor-changes-the-one-it-speaks-while-a-person-works.md))
- **A sentence with a hole in it no longer prints unnoticed.** Where a value
  was missing, "This offer is valid until 31 January." printed as "This offer
  is valid until .", in a final render too, and nothing said so. A text that
  reads a value which may be missing is warned of now, `gap-in-text`, until it
  says what prints then: `whenMissing` refuses the final render until the
  value is there (`no-text-value`, naming it), leaves the whole text out,
  prints another text in its place, or leaves the place empty. Both builders
  ask it under the text's words, "When a value is missing". A report that says
  nothing prints as it did and shows the warning; a condition such as
  `header.until != null` answers it as well. A report generated from a formancy
  form leaves the place empty and says so, line by line. 0.4.0 refuses a report
  that has the property, whole.
  ([0113](docs/decisions/0113-a-text-says-what-prints-when-a-value-it-reads-is-missing-and-one-that-does-not-is-warned-of.md))
- **Dependency change: `@noble/hashes` 2.5.1, was 2.4.0,** in
  `@formancy/report-spec` and `@formancy/report-ai`, which take every digest
  with it. It hashes faster and answers the same: no report's hash and no
  asset's digest changes.
- **The outline shows what each row is, and the Preview whether it is up to
  date.** A text, a table and a table's column read alike in the outline.
  Each row starts with its kind's icon now, the one the insert menu shows
  beside the kind's name; a screen reader hears the kind where the label does
  not name it; and a row is one line, its words whole in its title. The
  Studio's Preview says "up to date", "rendering the latest edit…" or "not
  printed, 1 problem", where it said "printed" even of pages an edit had left
  behind, and Final says what it does. For a builder or a host of your own:
  `icon`, `kindLabel` and `title` on an outline node, `icon` on a palette
  entry and a part's row, and `insert.addIcon`; the toolbar's icons are drawn
  with the same `data-report-part="icon"`.
  ([0110](docs/decisions/0110-an-outline-row-shows-its-kind-by-the-insert-menus-icon-on-one-line-and-the-preview-says-whether-it-is-up-to-date.md))
- **What a person inserts stands in a menu.** Fifteen tiles above the
  outline, in the format's own order, left none of the invoice's rows in view
  in a window of 1366 by 768; nine are now. A button in the pane's header,
  Insert, opens a menu of the kinds in four groups: text and images, data,
  layout, codes and signatures. An item opens the place chooser or is
  dragged, as a tile was, and the arrows, Home, End and Escape work as in any
  menu. For a builder or a host of your own:
  `state.insert`, the actions `openInsert` and `closeInsert`, and `menuStep`;
  `state.palette` is as it was. Angular's `reportPalette` is that button and
  its menu, which floats: a host that places it itself stands it in an
  element that is `position: relative`.
  ([0109](docs/decisions/0109-what-a-person-inserts-stands-in-a-menu-of-four-groups-behind-one-button-in-the-outline-panes-header.md))
- **A text is written, and a column made wider, on the page itself.** The
  design view could only be clicked: a word was changed in the properties and
  a width typed in millimetres. Now a double click on a box, or F2 on its
  row, opens its words where they stand -- a text's, a caption's, a chart's
  title, a column's heading -- with what prints data between them; and an
  edge of what is selected is drawn to another width by a mouse, the page
  following it and its width said beside it, one undo step at the end. Both
  write the properties' own fields, so a translation, a refusal and an undo
  are what they are there. For a builder or a host of your own:
  `state.canvas.edges` and `state.canvas.writing`, and the actions `write`,
  `stopWriting`, `resize`, `endResize` and `cancelResize`.
  ([0108](docs/decisions/0108-a-texts-words-are-typed-and-a-width-is-drawn-in-the-design-view-through-the-properties-own-fields.md))
- **CI and the release run Node 26, as the server's image does, and what a
  host needs stays Node 22.13.** The install gate, which packs, installs and
  runs the packages as a host does, runs Node 22, so that floor is still
  tested. A clone installs pnpm with npm, since Node 25 and later ship no
  corepack. No package's code changed; a report prints the same on both.
  ([0107](docs/decisions/0107-ci-and-the-release-run-the-images-node-26-and-the-install-gate-the-lowest-major-a-host-may-run.md))
- **The data a report reads is a pane, and a field is placed from it.**
  Nothing in the builders showed what data a report has: a person inserted a
  text and then looked for the property that binds it to a field whose name
  they had to know. Now every field stands beside the outline, by whether it
  is read once per report or once per row, with what it holds. Dragged, or
  placed by the keyboard, one read once per report is a text that prints it
  or an image that draws it; one read once per row is a column between two
  of a table's, or a table where the report has none. A date prints in the
  report's language and a number to its places, in the first column of a
  table inserted from the palette too, where a date printed as the data
  writes it. In a table whose columns take the page's width already the
  report does not print until a width is changed, and the Preview says
  which. The toolbar's views and `EDITOR_PANELS` hold one more, `data`. For
  a builder or a host of your own: `state.data`, the action `placeAt`, a
  `DragSubject` of a field, and `DropTarget.location`, which may be a place
  among a table's columns; for Angular's parts placed by hand,
  `ReportData`.
  ([0106](docs/decisions/0106-the-data-a-report-reads-is-a-pane-of-its-fields-and-one-placed-is-a-text-an-image-or-a-column-that-prints-it.md))
- **Security: the server's image runs Node 26.15.1.** Every Node 26
  before it has a critical flaw in `JSON.parse`
  ([CVE-2026-143945](https://github.com/advisories/GHSA-x786-6gw9-p85p)):
  someone who can send JSON to the server, with no login, crashes it and may
  run code in it. No release publishes the image, but its Dockerfile named an
  affected Node in 0.3.0 and in 0.4.0: whoever built one from either, or from
  `main` before this, builds it again from here and replaces every container
  that runs the old one. The packages run on
  the host's own Node: a host on 26 takes 26.15.1 or later, and Node 22 and
  24 do not have the flaw. Node's release index does not mark 26.15.1 as a
  security release.
  ([0046](docs/decisions/0046-report-has-a-server-of-its-own-over-the-hosts-verified-identity.md))
- **A component's fields come first in the properties pane.** The pane
  opened on the box a change is described in, with the fields under it, and
  shared its column in halves with the problems, which with nothing to list
  left half a column empty. Now the form stands first; a model is asked at
  the pane's foot, always in sight; and what it answered stands above the
  form while it is held, so that no row moves as a press on it selects
  another component. An answer that arrives while the keyboard is on Ask
  takes it to the answer. The problems' list is as high as what it holds,
  and the toolbar's Problems says how many there are, in the colour of the
  worst, so that a phone showing another pane says there is one. **For a
  host that arranges the Angular builder's parts itself:** `ReportChange`
  and `ReportTranslation` hold what a model is asked with, and their
  answers are `ReportChangeAnswer` and `ReportTranslationAnswer`, new
  exports to place above `ReportProperties`; without them an answer is not
  drawn. New in report-builder-core's state: `change.answered`,
  `translation.answered`, and a tool's `count`.
  ([0104](docs/decisions/0104-the-properties-stand-first-in-their-pane-a-model-is-asked-at-its-foot-and-answers-above-them-and-the-problems-are-counted-in-the-bar.md))
- **The builders' toolbar stands in groups, and says which panes are
  shown.** Its tools were a row of equal bordered words, in the order they
  had been added: undo beside a pane's name beside the zoom, two rows high
  on a laptop and most of a phone's first screen, the report's title cut
  short beside them. Now the history, the selection's tools, the zoom and
  the views stand in four named groups, every tool but Move to… and the
  views an icon with its name as its title, and the bar is one row at 1366
  pixels and about half as high at 390. The four buttons named after the
  panes are a switch: each is pressed while its pane is shown, so that a
  person on a phone, which shows one pane, sees which one they are in.
  Pressing one shows its pane and takes the keyboard into it, as before,
  and never hides it. With nothing selected the selection's tools are
  dimmed together and stay where they are. The names are the ones the
  tools had, so what finds a tool by its role and name still does; a host
  that found one by its text, or styled it, finds an icon in
  `data-report-part="tool-group"` with the group's key as `data-tools`.
  Outdent now stands before Indent. New in report-builder-core for a
  builder of your own: `toolGroups(state, onePane)`, which both builders
  draw from, and `ONE_PANE`, the query to ask the window.
  ([0103](docs/decisions/0103-the-toolbar-stands-in-four-groups-the-core-decides-its-tools-icons-and-its-views-one-switch-that-says-which-panes-are-shown.md))
- **A click on the Studio's Preview selects what printed there, and the
  paper outlines what is selected.** A person reads the PDF, not the
  design view, and had to find what they read again in the outline to
  change it. Now a click on a paragraph, a table's cell or the QR-bill's
  slip selects that component, that column or the bill, as its outline
  row does, and whatever is selected is outlined in the room's violet on
  every page it printed on; the mark lies over PDF.js's drawing, hiding
  none of its ink, and is in no download. Where each component landed is the renderer's to say:
  `renderPdfWithBoxes`, new in both entries of report-render-pdf beside
  `renderPdf`, draws the same bytes and returns each component's, each
  table column's and the slip's box on each page, read from the pages
  pdfmake drew, and `boxAt` picks the box at a point; every block of the
  runtime's resolved document now names the component it was resolved
  from, and every table column the report's column, which a host that
  compares documents whole will see. A rule a table draws, a frame's
  padding, an empty paragraph and the runtime's own labels select
  nothing, the keyboard's way is still the outline, and nothing scrolls
  the paper to a selection
  ([0102](docs/decisions/0102-a-click-on-the-previews-paper-selects-what-printed-there-and-the-paper-outlines-the-selection-where-the-renderer-says-each-component-landed.md)).
- **A team that would run Report in production is told what to do.**
  The README opens with a fourth link, "Request a licence", to a section
  of that name, and the start page's hero with a fourth action, in
  German, French, Italian and English, to the licence section's last
  heading: running Formancy Report in production needs a licence, price
  on request, and info@formancy.ai is where to write, with what your
  application prints. A reader met that address before only near the
  foot of a page, in a footnote or a sentence on the licence; nothing
  more is promised, no discount, no support level and no licence metric.
  `LICENSE.md` is unchanged. Every mail link of a tracked Markdown
  document, read as Markdown's lexer reads it, now sends mail to the
  licence's address alone and shows no other address in its words, as
  every page's link was held to it, and raw HTML that holds a link is
  refused, whatever it names; two records whose words the lexer reads as a mail link now
  write those addresses as code
  ([0098](docs/decisions/0098-a-reader-who-would-run-report-in-production-is-asked-to-request-a-licence-its-price-on-request-from-the-readmes-top-and-the-start-pages-hero.md)).
- **The README's *What it does* is shorter,** a line or two a bullet
  saying what a person or an application gets, each with its records and
  what it does not do where that is the point; the signing service the
  envelope is written for is named in *Render a report*, where the
  envelope is.
- **The README shows what 0.4.0 added to the Studio,** in three pictures
  first under *The Studio*, taken by the picture script and held to the
  text they show as every other: a change described in words under
  review, its accepted step printed by the Preview, with the answer the
  browser gate pastes and no model's; a problem listed with its Fix; and
  the flat handover's place for the owner to date, selected, beside the
  last page of a final render, which prints it
  ([0095](docs/decisions/0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md),
  [0097](docs/decisions/0097-a-problem-report-core-finds-is-fixed-by-a-model-as-a-described-change-asked-only-where-its-place-is-shown-and-shown-only-where-its-rows-leave-it-gone-and-nothing-new.md),
  [0094](docs/decisions/0094-a-person-adds-a-signing-place-in-either-builder-and-edits-its-signer-its-mark-its-box-and-its-caption-one-field-each.md)).

**A plain QR code no longer prints an EPC QR code's payload or a Swiss
QR Code's**
([0099](docs/decisions/0099-a-plain-qr-code-refuses-content-that-opens-as-a-payment-codes-payload-as-the-standards-write-it-and-common-line-readers-take-it.md)).
A QR code printed whatever its content said, so a payload pasted from a
bank's generator, or read from your data, printed a payment a banking
app pays from that no rule of the EPC's or SIX's had read -- an IBAN's
check digits, a reference, the account an e-invoice shares with its
codes. Content whose first line is `BCD` or `SPC`, as each standard
writes its first element -- read leniently, failing closed: after white
space, characters that print as nothing or lines of nothing, in any
case, and with any line break a common line reader takes, a carriage
return alone among them -- is now refused as
`payment-in-qr-code`: by `@formancy/report-spec`'s validator where the
words written before the code's first value open so, on the field, in a
sentence that names the EPC QR code or the QR-bill as what prints one;
by `@formancy/report-runtime` where a field, a parameter or an
expression resolves to it, in a preview as in a final render, naming
the code and never the value; and by both engines, as `unsupported`, in
a document made by hand. That refuses any such first line, a payload or
not: a note headed "SPC" for statistical process control, or a site's
code "BCD" over its name, is refused too; write the word on one line
with what follows it, or after something that prints. A reference that
only begins with the letters, `SPC 0200`, the tag alone, and another
scheme's code print as before. report-spec exports
`paymentHeader`, `paymentHeaderSaid` and `PAYMENT_HEADERS`.

- **When you upgrade.** The format is still "0", its draft. A template
  saved before whose QR code's written content opens so is refused where
  it is written: a session does not open it, so it is repaired in its
  JSON -- the content changed, or the code replaced by an EPC QR code or
  the report's QR-bill -- and Report's server does not save it until
  then. A render whose data puts any text that opens so into a QR code
  is refused, a preview too, where it printed.

**A signing place's caption must print words**
([0100](docs/decisions/0100-a-signing-places-caption-prints-words-and-one-of-white-space-alone-is-refused-where-it-is-written-and-where-a-final-render-reads-it-so.md)).
A caption emptied in a builder, or typed as spaces, printed the place's
rule with nothing under it, and the signer could not tell the place from
another. A caption that prints nothing but white space, or characters
Unicode says show as nothing -- a zero-width space, a byte-order mark, a
soft hyphen -- is now refused as `blank-caption`: by `@formancy/report-spec`'s validator where it is
written in literal runs alone, on the caption's field in either builder,
in a sentence that says nothing under its rule says who signs or dates
there; by `@formancy/report-runtime` in a final render whose fields and
parameters leave it so, naming the place and never a value, while a
preview prints its rule with nothing under it; and by
`@formancy/report-render-pdf`, as `unsupported`, for a place that names
its signer in a document made by hand. A caption that reads a field or
a parameter beside spaces is taken where it is written, and held once
its values are read. A dash or any other character that prints is taken
as before, and a new place's caption, the palette's word for its mark,
is unchanged. A translation is held to the same rule: one of nothing but
such characters is now refused as `blank-translation`, as one of white
space was. report-spec exports `blankText`, which report-runtime hands
on.

- **When you upgrade.** The format is still "0", its draft. A template
  saved before whose place's caption is an empty run or literal white
  space, or whose translation of a word is a zero-width space or the
  like, is refused where it is written: a session does not open it, so
  it is repaired in its JSON -- the caption given words, the translation
  given words or taken out -- and Report's server does not save it until
  then. A final render whose data leaves a caption that reads a field or
  a parameter printing nothing is refused where it printed; give the
  value, or write words beside it.

</details>

## 0.4.0 — 2026-12-21

**In short.** The fourth release, still a developer preview: for evaluating
Formancy Report and building against it. The report format is still version
"0", the draft, so a report written now is not promised to be read by a
later release
([0004](docs/decisions/0004-three-version-lines-each-refused-when-unknown.md)).
What you can do now that you could not with 0.3.0:

- **Ask a model for the words a language lacks, and review them word by
  word.** The new `@formancy/report-ai` asks the model your application
  gives the editor for exactly those words, never the report's data or a
  word of its payment part, and holds the answer to the format and the
  compiler; both builders show it as a table, a word a row, and apply the
  words a person accepted as one undo step. Nothing reaches the report
  before
  ([0085](docs/decisions/0085-a-model-is-asked-only-for-the-words-a-language-lacks-and-its-answer-is-one-batch-held-to-the-format-and-the-compiler-before-a-person-sees-it.md),
  [0086](docs/decisions/0086-a-person-reviews-a-models-translation-word-by-word-in-either-builder-and-applies-what-they-accepted-as-one-undo-step.md)).
- **Describe a change in words, or press Fix beside a problem.** A model
  proposes the change as Report's own commands, each held in order before
  anyone sees it, and a step that would change whom a payment reaches or
  whom a signature is asked of is never offered; both builders show each
  step for a person to accept, and the Studio's Preview prints the report
  the accepted steps would leave, with the report as it is one press
  away. Fix, offered beside a problem whose place a change's request
  shows and that a layout command can mend, asks for its fix as such a
  change, shown only where its steps leave the problem gone and nothing
  new
  ([0095](docs/decisions/0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md),
  [0097](docs/decisions/0097-a-problem-report-core-finds-is-fixed-by-a-model-as-a-described-change-asked-only-where-its-place-is-shown-and-shown-only-where-its-rows-leave-it-gone-and-nothing-new.md)).
- **Ask that model through your own server, or carry its turn by hand.**
  Report calls no model of its own: `@formancy/report-server` asks the one
  its embedder gives it, under Report's own briefing, and its container
  has none; where a page may call no model, as the Studio may not, a
  person copies the request into a chat of their own and pastes the
  answer back, which is read as any model's. No AI takes part when your
  application prints: no package it prints with installs report-ai
  ([0084](docs/decisions/0084-a-model-is-asked-through-the-host-and-reports-server-asks-the-completer-its-embedder-gives-under-the-briefing-it-writes.md),
  [0087](docs/decisions/0087-in-the-studio-a-person-carries-the-models-turn-and-the-same-reader-reads-the-pasted-answer.md)).
- **Let a coding agent work against Report's checks.** The new
  `@formancy/report-mcp` is an MCP server an agent's client launches over
  stdio: it describes the format and the commands, validates a report,
  applies commands as the builders do, renders a report with sample data
  and reads each page's lines back from its PDF, asks for a language's
  missing words as Report asks a model, and, given your server and a
  person's token, reads and saves a template's draft as that person
  ([0088](docs/decisions/0088-an-agent-gets-reports-checks-over-the-model-context-protocol-from-a-server-of-reports-own.md),
  [0089](docs/decisions/0089-the-mcps-render-check-reads-the-pdf-back-with-pdfjs-at-the-corpuss-pin-the-first-published-package-that-carries-it.md)).
- **Mark where a report is signed, and write it for a signing service.**
  A signing place says where a signer, named by a role your application
  maps to a person, signs or dates, and `renderPdfWithPlaces` says where
  each place landed on the PDF it drew. The new
  `@formancy/report-signing` writes that render as the request a hosted
  e-signature service takes to create an envelope, or as the payload of a
  self-hosted one's, the two services the section's entries name; your
  application sends it with its own account. Report sends nothing, and no
  test here sends one: a payload sent by hand was accepted by the
  self-hosted service, each field on its place, and the hosted service
  has been sent none, its check by hand put off
  ([0071](docs/decisions/0071-a-report-marks-where-each-signer-signs-and-dates-and-the-renderer-says-where-each-place-landed-on-the-pdf-it-drew.md),
  [0072](docs/decisions/0072-a-final-render-and-the-places-it-reports-are-written-as-an-envelope-definition-for-a-signing-service-which-the-host-sends-with-its-own-account.md),
  [0091](docs/decisions/0091-a-final-render-and-the-places-it-reports-are-also-written-as-the-payload-of-a-self-hosted-signing-services-envelope-which-the-host-uploads-with-the-pdf.md)).
- **Add a chart or a signing place in either builder**: both palettes
  now offer every kind the format has, and every property of a chart and
  of a signing place is a field of its own
  ([0093](docs/decisions/0093-a-person-adds-a-chart-in-either-builder-and-edits-every-property-it-has-one-field-each-its-series-and-its-colours-lists.md),
  [0094](docs/decisions/0094-a-person-adds-a-signing-place-in-either-builder-and-edits-its-signer-its-mark-its-box-and-its-caption-one-field-each.md)).
- **Print a formancy form's photos and its drawn signature** in a
  report's header, each photo from the bytes your application hands over,
  where and when it was taken written out of it; and start from a flat's
  handover, a new starter generated from a form and finished by commands,
  with a place for the owner to sign
  ([0070](docs/decisions/0070-a-formancy-forms-signature-and-photos-print-as-image-fields-a-drawn-mark-as-the-drawing-of-its-strokes-and-each-photo-from-the-bytes-the-host-hands-over.md),
  [0073](docs/decisions/0073-a-flats-handover-is-a-starter-generated-from-a-formancy-form-and-finished-by-commands-its-defects-by-room-its-photos-its-signature-and-a-place-for-the-owner-to-sign.md)).
- **Print an amount of a thousand or more in French.** The renderer
  refused one, since French groups its thousands with a narrow no-break
  space that Roboto does not draw; every narrow no-break space Intl
  writes into a formatted number, amount, percentage or date now prints
  as a no-break space, in every locale. One your data or the report's
  own words hold is not changed, and is still refused in a face that
  does not draw it, as Roboto does not
  ([0092](docs/decisions/0092-every-narrow-no-break-space-intl-writes-into-a-formatted-value-prints-as-a-no-break-space.md)).
- **When you upgrade.** The upstream `@formancy/*` packages move from
  0.12.0 to exactly 0.15.0, so a form authored with formancy 0.15.0's
  builder, spec 7, is read. If your application reads Formancy Data,
  upgrade the Data server to 0.5.0 first, and declare Data's client at
  exactly 0.5.0 in your application, as the provider does; the provider
  now refuses a page of more lines than it asked for and a line read
  twice. Report's server verifies a token with Data's verifier, now at
  exactly 0.5.0, and refuses one that is not exactly its compact form. A
  QR-bill's or an EPC QR code's text whose written words alone pass its
  length, and a QR-bill's written text that begins or ends with white
  space other than a space, a no-break space, a tab or a line's ending,
  are refused where they are written, so a template saved before that
  holds one does not open until it is changed; such white space around a
  value from your data is refused by the render, where it was dropped
  ([0096](docs/decisions/0096-a-payment-codes-text-that-reads-data-is-held-where-it-is-written-to-the-length-its-literal-runs-already-hold.md)).
  A formatted value holds U+00A0 where it held U+202F. A chart's box and
  outline row are named otherwise, "Bar chart: Umsatz nach Sparte", so a
  test of yours that finds one by its name changes with it. Either
  builder now installs `@formancy/report-ai`, which brings nothing from
  npm a builder did not already install. `@formancy/report-mcp` installs
  PDF.js with its optional native canvas, which PDF.js asks for at
  `^1.0.10`, so an install may take a later build of it than the one a
  review read here.
- **Also fixed:** a VAT rate is read in time linear in its length, where
  a run of zeros took time in its square (CodeQL alert 11); and the
  report server names a stored file with `/` on Windows too.
- **Not in this release:** render jobs on a server of Report's own, which
  renders nothing yet, and a published server image; a consistent read
  from Formancy Data; a published PDF viewer; a model in the server's
  container, and a model asked by any test, whose answers are recorded;
  the editor's own words in Italian; a Word file of a report that marks a
  place to sign; a second list of detail rows, and groups nested in
  groups; Excel, CSV or HTML; barcodes other than QR codes; and scripts
  other than Latin, Greek and Cyrillic. The
  [roadmap](docs/roadmap.md) says what comes next.

<details>
<summary>Everything that changed in 0.4.0, with the reasons</summary>

**Report takes formancy 0.15.0.** The upstream `@formancy/*` packages
move from 0.14.0 to 0.15.0, exact, for what 0.14.0 was taken for:
`@formancy/code-style` for the lint and format rules; `@formancy/spec`
for report-spec's report hash, for report-forms, which reads a formancy
form, and for report-ai's decline key; `@formancy/expressions` for
report-core and report-runtime; `@formancy/themes` for the Studio, the
pages and the getting-started guide's install lines; and, each a
devDependency of one suite, `@formancy/builder-core` and
`@formancy/server-core`, which the model's turn and the completer's port
are held to. Report keeps to the newest formancy, and 0.15.0's builder
writes spec 7 for every new form, which every reader on 0.14.0 or earlier
refuses
([formancy.ai 0269](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0269-spec-7-freezes-with-the-rule-kinds-properties-and-calls-it-gained.md)):
pinned at 0.14.0, report-forms could print no submission of a form
authored with it.

- **A spec 7 form is read, drafted and reviewed**
  ([0004](docs/decisions/0004-three-version-lines-each-refused-when-unknown.md),
  [0042](docs/decisions/0042-a-report-reads-a-formancy-forms-submissions-against-the-exact-version-that-collected-them-as-the-host-hands-them-over.md)),
  and spec 8 is the version refused. Spec 7 changes how a form shows a
  field and when it fills one, and nothing an answer holds, so the
  bridge's code did not change: a number's `grouping` and `decimals`
  show the number and store it
  ([formancy.ai 0254](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0254-a-number-field-shows-grouping-and-places-and-stores-the-number.md)),
  and a report reads what is stored, so a value a computed rule writes
  prints every place formancy kept, `1334.4945` where the form shows
  `1'334.49`; a value a `suggest` rule filled in and the person kept is
  stored as their answer and prints as one
  ([formancy.ai 0249](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0249-a-field-can-suggest-a-value-until-somebody-answers-it.md));
  a choice an `offered` rule withdrew after it was made prints by its
  label
  ([formancy.ai 0262](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0262-a-rule-can-withdraw-an-option-and-a-value-already-chosen-stays.md));
  and a sourced list that reads other answers, `optionsReads`, is
  labelled by the host's `labels` as before, which are told the source,
  the value and the locale and none of those answers, so a source whose
  values are unique only beside an answer it reads, room 101 in each
  building, cannot be labelled right
  ([formancy.ai 0252](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0252-a-list-from-a-source-can-be-told-the-answers-it-depends-on.md),
  [0042](docs/decisions/0042-a-report-reads-a-formancy-forms-submissions-against-the-exact-version-that-collected-them-as-the-host-hands-them-over.md)).
  A version that moves to spec 7 for any of it drafts the report its
  earlier version drafts, but for the version it names, and one that
  moves to show a number grouped and to places, to suggest an answer or
  to tell a sourced list another answer reviews as one that prints.
- **A report's expression has the calls it had**
  ([0009](docs/decisions/0009-an-expression-is-checked-and-bound-member-by-member.md)).
  `@formancy/expressions` 0.15.0 adds the calls spec 7 gives a form's
  rules, `hasRole()`, `dec()` of a double, `round()` with a rounding mode
  and `roundSignificant()`
  ([formancy.ai 0255](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0255-a-double-becomes-an-exact-decimal-and-rounding-takes-a-mode.md),
  [0261](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0261-a-rule-can-ask-who-is-filling-the-form-in.md)),
  for every caller that names no spec version, as report-core did. Taken
  as they came, `hasRole("reviewer")` would have passed the editor and
  failed every render, which names nobody. report-core now compiles every
  expression with spec 6's calls, so each of the four is refused where it
  is written, as a call that does not exist, as before; taking one is a
  change of its own, and a release that adds a call fails report-core's
  suite until someone has read it. Two of upstream's hints, which
  report-core passes on as upstream words them, name calls it refuses:
  the one for a decimal mixed with an int now says `dec()` takes "in
  spec 7, a double", and the one for a call a condition or a value may
  not make, "Allowed here: …", now lists `hasRole` and
  `roundSignificant`. Both reach an author, and a model asked to fix the
  problem
  ([0097](docs/decisions/0097-a-problem-report-core-finds-is-fixed-by-a-model-as-a-described-change-asked-only-where-its-place-is-shown-and-shown-only-where-its-rows-leave-it-gone-and-nothing-new.md)),
  which is sent every hint as the designer's suggestion:
  either may be pointed at a call that is then refused.
- **A report's hash is the one it was.** `schemaHash`, `canonicalize` and
  `modelDataPaths` are 0.14.0's code in the built package, and the site
  visit starter still names its form version by that hash; `diffSchemas`
  now keys and names an `offered` rule by its option, a rule change the
  review reads none of.
- **The model's turn and the completer's port are formancy's as they
  were** ([0083](docs/decisions/0083-the-models-turn-is-held-in-report-ai-in-formancys-shapes-until-formancy-releases-one-other-products-may-brief.md),
  [0084](docs/decisions/0084-a-model-is-asked-through-the-host-and-reports-server-asks-the-completer-its-embedder-gives-under-the-briefing-it-writes.md)):
  formancy's `answers.ts`, `relay.ts` and server-core's `model.ts` are
  0.14.0's byte for byte, and both suites that hold Report's copies to
  them passed against 0.15.0 unchanged.
- **The lint and format rules are the ones they were.**
  `@formancy/code-style` 0.15.0's module is 0.14.0's byte for byte, its
  dependencies and peers the same, so nothing was reformatted.
- **The Studio and the pages look as they did.** `room.css` is 0.14.0's
  by SHA-256; `workbench.css` adds one rule, for the chip that names an
  offered rule's option in formancy's logic panel, which no builder here
  draws, and no variable. The README's pictures are not retaken.
- **No floor moved.** None of the six packages declares a Node engine,
  and their dependencies and peers are 0.14.0's but for the formancy
  packages they pin each other at.
- **formancy stays outside pnpm's minimum release age**: 0.15.0 was
  published on 2026-12-18, past the age, and nothing is exempt.
- **A host that installs `@formancy/report-data-provider` still gets a
  second `@formancy/spec` and `@formancy/expressions`**, 0.13.0 through
  Formancy Data 0.5.0, until Data releases against 0.15.0.

**A problem report-core finds may be fixed by a model, asked from Fix
beside it in either builder, and its steps are shown only where together
they leave the problem gone and nothing new; the start page's absence of
AI now reads "No AI at print time"** ([0097](docs/decisions/0097-a-problem-report-core-finds-is-fixed-by-a-model-as-a-described-change-asked-only-where-its-place-is-shown-and-shown-only-where-its-rows-leave-it-gone-and-nothing-new.md)).
A person who saw a problem in the Problems list had to describe it
again in words of their own, and nothing said whether a model's change
fixed it or broke something else. For an editor your application
gives a model, `@formancy/report-builder-core` now gives a problem
report-ai offers a fix for a Fix, `DiagnosticEntry.fix`, a
`DiagnosticFix` or null, named for the problem ("Ask a model to fix:
Error: Introduction") and unavailable while a run waits or a review is
held, which both builders draw as the `diagnostic-fix` part, and the
scenarios' report with a problem to fix is named by `FIX_REPORT_ID`;
`editor.askFix(key)` writes report-ai's description of
the problem into the change's box, in place of what was typed, selects
what it is about, and asks it as a described change. Steps that
together leave the problem there, or give another, land no row and say
why; steps that fix it are reviewed as a change's, the status saying,
as rows are accepted, whether those accepted leave it gone, and applied
as one undo step, "Fix a problem as a model proposed". One answer is
asked for each press, and none again by itself. The problem is followed
into the report as it stands by report-ai's new `fixProblemIn` where the
report moved while the model answered, and the fix ends where it is
gone. Both builders draw the Fix after the problem in their Problems
list; nothing is offered for the data's, the QR-bill's, the
e-invoice's or a language's problems, nor in a field, the server or
report-mcp. The relay's sentence of what leaves with a change's request
names a fix's problem and where it stands. The start page's "No problem
explained with a fix in its place" is "No AI at print time: when your
application prints a PDF or a Word file, no AI writes, reads or checks
what it prints", in all four languages, as the owner chose on 18
December 2026: no package an application prints a report with -- the
runtime, either renderer, report-signing -- installs report-ai, while
report-mcp, which takes it, draws a PDF for its render check, at design
time, for an agent. The browser gate's `gate-fix.mjs` carries a fix by
hand in each builder on the invoice: the title's condition typed broken,
the Preview refusing the invoice, and its problem listed with Fix while
the QR-bill's example account is listed without one; the request read
back from the clipboard, holding report-core's sentence and none of the
values of the invoice's data or its QR-bill, its account among them; an
answer that leaves the problem there said, with no row; the mend's row
accepted, *With the accepted changes* held by the corpus's `verify` to
the document resolved under Node while *As it is* says the runtime
refused the invoice; applied, the problem gone with its Fix, and two
undos back to the invoice as it was; and nothing sent and no window
opened. The parity gate compares both builders' trees in Chromium with
that problem's fix asked, its turn waiting, and stopped, on every
starter.

`@formancy/report-ai` offers a model's fix of a problem report-core
finds, by rule, and says whether the answer fixed it by report-core
diagnosing again. `fixRequest` asks
for one only where the problem's code is one a layout command mends --
an expression the compiler refuses, a cycle among aggregates, a total
rounded twice, a rounding with no places, a total over every row -- and
where a change's request shows the problem's place as the report holds
it, so a payment term, a code's content, a withheld account and an
expression that computes are never asked of a model. It is 0095's
change, its description report-core's own sentence, the compiler's hint
and the problem's place, written by `fixDescription`, and the problem's
component and column selected: the change's briefing, its digest and
the server's route are unchanged, and a host's server takes a fix as a
change. `fixVerdict` says whether the report an answer's rows leave is
fixed -- the problem given no more, found again by its sentence in its
component and column, or at its aggregate, by id, where it has none,
and nothing new, a language's missing or unused word allowed and
listed -- or the problem is still there, or what it gives instead. Where one component
gives the same sentence twice, a fix of one is said to leave the problem
there, since nothing tells the two apart. A fix is
explained by report-core's sentence alone and never by a model's words,
on the owner's answer of 16 December 2026. The install gate fixes the
quotation's broken condition through the packed package. report-ai's
README now says that both builders draw a described change, which it
still called unasked.

**A QR-bill's message that reads data is refused where it is written
once the words beside the value already pass SIX's length**
([0096](docs/decisions/0096-a-payment-codes-text-that-reads-data-is-held-where-it-is-written-to-the-length-its-literal-runs-already-hold.md)).
`@formancy/report-spec`'s validator held a payment code's text to its
rules only when every run of it was written in the report, and left a
text that reads a field, a parameter or an expression to the render. So
a message of 141 characters and the customer's name was saved, and
every render of it refused: SIX allows the message and the billing
information 140 characters together. A value only adds characters to
the words written beside it, so a text whose written words alone pass
its length can never print, and it is now refused on its field, in the
rule's words and its count. That holds for every QR-bill text whose
rule is a length -- each part of an address, the message, the billing
information and the 140 the last two share -- and for an EPC QR code's
name, text and information, the text's and the information's written
words that are blank holding nothing, since a value may leave either
unused, and the name's counted, since the EPC trims nothing. What a
value adds is still the render's to refuse. A report saved before whose words
already passed the length, which no render could print, is refused
now: a session does not open it, and Report's server does not save it,
until they are shortened. `EPC_TEXT_FIELDS` gives the name, the text
and the information that rule beside their `check`, as `atLeast`.

Around a QR-bill's text, the validator and the runtime drop a space, a
no-break space, a tab, a carriage return and a line feed, by one list
that is the same in a browser and in Node, and nothing else, where they
dropped what the engine's `trim()` calls white space, which followed the
Unicode version of the engine that ran the rule, the editor's or the
render's. A value a form's field of several lines or a spreadsheet's
cell ends with a line's ending or a tab prints as it did. What you
notice: a value read from data with a byte-order mark, an ideographic
space, a line tabulation, a form feed or other white space before or
after it is refused by the render, naming the character's position,
where it printed with that character dropped; your application cleans
such values before it hands them over. SIX allows none of them in a
bill. The validator trimmed a text written in the report as the
runtime trimmed a value, so a template whose written text of the bill
begins or ends with one of them was valid; it is refused now, on its
field, by the character's position, so a session does not open it and
Report's server does not save it until the character is taken out. An
EPC QR code's text is not trimmed, as before: the EPC makes a line's
ending the separator of its elements, so a value that ends with one is
still refused there.

**A person describes a change to a report in words, a model proposes it
as report-core commands, and either builder shows each step for review
beside the PDF it would print, before the steps the person accepted land
as one undo step** ([0095](docs/decisions/0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md)).
A model's change is otherwise a list of commands nobody has read. Here
each step is held in order to the registry, the validator and the
compiler before anyone sees it, a step that changes whom a payment
reaches or a signature is asked of is never offered, and a person
accepts the rest row by row, seeing the report it would print, or
applies none of it. The model is the one your application gives an
editor, asked as for a language's missing words
([0085](docs/decisions/0085-a-model-is-asked-only-for-the-words-a-language-lacks-and-its-answer-is-one-batch-held-to-the-format-and-the-compiler-before-a-person-sees-it.md));
in the Studio a visitor carries its turn to a chat of their own
([0087](docs/decisions/0087-in-the-studio-a-person-carries-the-models-turn-and-the-same-reader-reads-the-pasted-answer.md)).

`@formancy/report-builder-react`'s `change.tsx` and
`@formancy/report-builder-angular`'s `ReportChange` draw the editor's
`change` at the top of the properties pane, above a model's
translation: the box the change is described in, Ask, Stop while the
model is asked, the part's live region, what a described change never
changes, said before the rows, the review -- a row a step, saying its
summary, each property before and after and its new warnings, with a
toggle named by its step and its summary -- Accept all, Apply, Review
again, the notes and Discard. The rows are a list rather than the
translation's table, since a step has no column in common with another.
A toggle refused for a step it stands on is described by report-core's
sentence, and the editor's live region now says it too: the row's
sentence alone was news no screen reader heard. Once the button the
keyboard stood on is gone the keyboard goes to Apply, an Ask that asks,
or the box, which Apply empties for the next change, never the page. A
relay's turn is drawn inside the part whose run waits on it, so the
Angular builder's `ReportRelay` now takes its turn as `[reportRelay]`,
which a host that arranges the parts itself never placed alone.
`BUILDER_SCENARIOS` holds both builders to the same change, run by the
core against the model and by each builder with axe in three languages,
and the scenario model now waits while a change's run waits too; the
start page's absence narrows to what is still absent, a problem
explained with a fix in its place, in all four languages.

The Studio's Preview prints the report a change's accepted rows would
leave, first, said as not applied, with the report as it is one press
away.
While an editor holds a change a person described for review with a row
accepted, the Preview offers *As it is* and *With the accepted changes*,
shows the second first, and renders the one shown through the same
scheduler and pipeline as every render, so a row accepted or left out,
like an edit, renders once the toggles stop, and Download PDF and
Download Word give the report on the paper, an e-invoice's change
written as its copy. One render at a time, because both always would
double every render, and the change first, because the review is for
seeing it before it lands. With no row accepted there is no switch and
the report as it stands prints. While the person has edited the report
since the model answered, a render of the change says that it lacks the
edit, which it does: the review is of the report the model answered.
The status names the render whose PDF is on the paper, which every
download gives, and not a newer one while PDF.js opens it, so the
change's pages are never called the report as it is, nor a final
render's a preview, a window that between Final and Preview predates the
change; and once a change shown goes -- applied, discarded, or its last
row left out -- the report as it stands is asked for at once, and an
applied change is never said to be not applied.

The switch between the two, *As it is* and *With the accepted changes*,
needs 287 pixels on one line, and its second option stood past its
track wherever the Preview had less: 277 in a window 320 pixels wide,
and 54 in the builder's middle at 769, both measured in Chromium on
16 December 2026. The Studio's choice of a few is now never narrower
than its widest option, which a pane scrolls to where its line is
narrower still, as to the Preview's other tools
([0029](docs/decisions/0029-the-preview-stands-in-the-design-views-place-where-it-does-not-fit-beside-the-builder.md)),
and its track gives each option a row of its own where the line is too
short for both, the builder switch in the bar included; a track of one
row is the pill it was. The browser gate's `gate-change.mjs` carries a
change by hand in each builder on the invoice: the request read back
from the clipboard, holding the description and none of the values of
the invoice's data or its QR-bill, its account among them; the step
that sets the account said and offered as no row; each Download PDF,
the change's and the report's as it is, held by the corpus's `verify`
to the document resolved under Node; the switch's options inside its
track, and the state measured at every width the journey takes, 320
pixels among them; every row accepted, applied as one step and undone
in one; and nothing sent and no window opened. The parity gate compares
both builders' trees with a change's turn waiting, its review held, a
step refused for the one it stands on, every step accepted and the
steps applied, on every starter.

The Studio's bar offers a few example changes for each starter, which
a visitor presses rather than types.
The box a change is described in met every visitor empty, with nothing
to show what a description looks like or what the feature is for.
They stand behind one button, *Example changes*, whose list opens under
the bar and over the builder: drawn as a line of the bar's own, they
made the bar 133.5 pixels high where a window of 1366 by 657 leaves it
120.5 above the builder's floor, and the page scrolled 13 pixels, 32 on
the three starters whose line of what they show takes two lines,
measured in Chromium on 17 December 2026; behind the button the bar is
as high as before. Escape closes the list and puts the keyboard back on
the button, and a press elsewhere, or the keyboard arriving elsewhere,
closes it; the keyboard leaving for nothing does not, which is what
Safari, and Firefox on macOS, do as a button is pressed, so that a list
closed then would be gone before the press landed.
Pressed, an example's words are written into that box by the editor's
own `editChangeDescription`, so either builder shows them, the
properties, where the box stands, are shown -- a phone's one pane among
them -- and the keyboard goes to the box once it is in sight; nothing is
asked until the visitor presses *Ask a model* and carries the turn
([0087](docs/decisions/0087-in-the-studio-a-person-carries-the-models-turn-and-the-same-reader-reads-the-pasted-answer.md)).
A press replaces whatever the visitor had typed in the box.
Each is written for what its starter prints -- its title, its tables,
its texts, its pictures -- and asks for nothing a described change never
offers, whom a payment reaches, an e-invoice's terms or who is asked to
sign, which review holds, nor for a font family the starter maps no
font for, which report-ai would hold as a row and the renderer refuse
to print; that report-ai asks each as written of its starter's report,
that none holds an account and that none names such a family by its
token is the Studio's `examples.test.ts`'s, the first two by
report-ai's own request. The examples are held
in one place, `starters/examples.ts`, keyed by starter, and a starter
the corpus adds fails the Studio's suite until it is given examples, or
none, and is refused where the bar asks for them.
The browser gate's `gate-change.mjs` now opens the list and presses the
invoice's first example rather than typing its words, and holds them in
the box with the keyboard on it and the list closed at every width the
journey takes, 320 pixels among them.
No package changes.

`@formancy/report-builder-core` asks the model and holds the answer for
review step by step.
An editor given a model holds a description, `editChangeDescription`,
and `editor.askChange()` asks report-ai's `askForChange` with it and what
is selected. The state's new `change` says first every step that would
change whom a payment reaches or a signature is asked of, or the QR-bill,
the e-invoice or the account they share, and where a person changes it;
then a row for each step that stands, none accepted to begin with, its
summary naming its subject as the outline does and a place as the place
chooser does, and each property it changes before and after as its
field shows it. Accepting a row, leaving one out, *Accept all* and
*Review again* hold the rows wanted again with report-ai's
`holdChange`, and what it keeps is what is accepted, what `after` shows
and what *Apply* applies, as one undo step against the proposal's hash,
so that a row that stood on one refused or left out never lands: a row
that cannot stand alone is refused its toggle in report-core's words,
and one left out takes with it what stood on it, said. While the person
edits the report the review says it is stale, by the session's hash
against the proposal's, Apply unavailable and *Review again* offered,
and an undo back to the report the model answered makes it current
again, so that a Preview of `after` is never taken for the report with
the edit. A field that shows the same on both sides of a step says
nothing for it: what changed is said by the field that shows it, or by
its key, and page 1's own header by the components it holds, so that a
header replaced is never said as unchanged. One run and one
held review stand in an editor, a translation's or a change's, since
applying one would make the other stale, so each kind's Ask is busy
while the other waits or is held. The model's wiring left `editor.ts`,
which would otherwise have passed 600 lines, for `model-wiring.ts`, and
the package exports `EditorModel` from there as before. The
words are in the three catalogues.

`@formancy/report-ai` asks a model for the commands of a change a person
describes in words, and holds each step it answers in order before
anyone sees it.
`REQUEST_KINDS` is now the translation and the change. `askForChange(ask,
report, description, selected?)` sends the person's words, what they
selected, and the report's layout -- its components and columns with
their words, expressions and conditions, its styles, page and
aggregates, each field and parameter by id, type and label and each
image by id and type -- and, by their presence alone, a payment part,
an e-invoice's kind and the languages it declares; never its data, a
parameter's default, a digest, a translation's word, the payment part,
the e-invoice's terms or what a QR code holds. Every string in which
report-spec's detector finds an account is withheld whole behind a
marker, `ACCOUNT_MARKER`, because the detector reads an account through
spaces, look-alikes and runs and so finds no span of the string that is
the account alone; a sender's line it misreads is withheld too, and so,
unread, is an expression that computes or that chooses among literals
that hold a digit, with every run beside it, by report-core's own
`printedText`, now exported with `CONDITION_MEMBERS`, so that what a
request shows and what a step may change are read by one rule; a model
is shown a marker for much of what an invoice computes, a total's VAT
among it. Each
string is read within report-spec's `MAX_ACCOUNT_READINGS`, through its
new `holdsAccountWithin`, and a request whose strings would have the
detector read past `MAX_REQUEST_READINGS` is refused as `accounts-unread`
before anything is asked, so that a template written to cost the
detector seconds costs a refusal instead. The answer is at most
`MAX_CHANGE_STEPS` steps, as many as were measured to be held in well
under a second on the corpus's largest report. `proposeChange` holds each step
on the report the steps before it left and refuses it alone where its
command is not offered -- no dataset, field, parameter, asset, language,
payment part, e-invoice, whole document or nested batch, each with why,
`CHANGE_COMMANDS` saying which -- where its command or the validator
refuses it, where report-core's `reachChanges` says it changes whom a
payment reaches or a signature is asked of, compared with the report
the proposal is held against rather than step by step, since its
comparisons need not add up, where it writes a character
no report prints, and where it gives an error the report did not; the
rows are one batch against the report's hash, applied as one undo step.
The request is asked through the route a translation is, under the
change's own briefing, which Report's server now serves beside the
translation's; a host whose server pins the briefing by its digest adds
the change's. The relay's sentence of what leaves with a change's turn is
written in three languages, beside the claims a test checks against the
request.

`@formancy/report-core` says whether an edit changes whom a payment
reaches or of whom a signature is asked.
`reachChanges(before, after)` compares the report an edit found with the
report it left and names, by its part, its id or its role and never by a
value, the payment part or the e-invoice's block where either changed at
all; an EPC QR code put in, duplicated or taken away, one whose payment
terms changed, or one that now prints, or not, on another condition --
its own, a container's, or the page header or footer that leaves it off
page 1 or the last page; and every QR code put in, taken away, given
other content or another condition, a link's among them, since
report-spec does not refuse a payment's payload in a plain QR code and
no list of what a scanner pays from is complete. It names the e-invoice
for another value or another order of the lines it is read from -- a
column's value, the table's group or sort, or the locale its text is
sorted in -- and for a total its page prints otherwise, again, nowhere
or on another condition; a payment where an aggregate it reads, to the
end of the chain, or a parameter they read, is declared otherwise, since
the runtime prints a parameter's default where your application
supplies none; and, in every report, a
component whose words hold an account, in the report's own language or
any it declares, put in, taken away, given any other words or put on
another condition, since two texts that exchange their accounts or their
conditions, or "CHF" and "EUR" exchanged beside two accounts, print the
same accounts and send a payer to another one. Whether a text holds an
account is found leniently, as a person copying it reads it: an
account spelled by an expression's literals or escapes, written against
the word before it, separated by any spaces, hyphens or dots, written
with Greek or Cyrillic letters that look like Latin ones or with Latin
letters a stroke sets apart, a slashed zero among them, or with a 0 for
an O, an O for a 0 or an l for an I where what stands beside it, or a
digit written among the look-alikes, calls for one, is found, a
character that prints nothing, or a space narrower than a space, inside
a group read past, and a component that merely looks like it holds one
-- a sender's line, a street, a town and a VAT number such as
DE123456789 run together, may be read as one -- is held too, as is one
that reads a parameter whose default holds an account, and one whose
words hold an account where a parameter prints its default or nothing,
as the runtime prints it where your application supplies none or an
empty value, each read of it where the expression's parser places it;
one that prints an expression that chooses among its literals -- a
conditional, a list, a number -- is held wherever its words hold a
digit, since one branch may print what its literals joined part, and
one that prints what a call but `string()` computes is held unread, a
table's rounded VAT row among them, so its words are a person's to
change, and so is one that prints a string with a prefix, `r` or `b`,
which CEL prints otherwise than its escapes read; one that prints a
parameter of another type than a string that has a default -- a date,
a number or a boolean, which the runtime prints as its format and the
locale write it, not as the default is written -- is held wherever its
words hold a digit;
one that reads the parameters by a key from its data, or whole, is held
wherever any parameter has a default, and one that would print
defaults past four times the size a report may be, every reading of
the two reports compared together, is held unread, since
a default read many times makes a text far longer than the report; it is reached, too, where an
aggregate or a parameter its words read is declared otherwise. And it
names a signing place that asks another role, and a role, by its key,
asked or asked to sign on another set of conditions -- a condition put
on its place, the place moved into a section that prints on one, its
mark changed to a date, a role asked for the first time or no longer --
or whose place is styled otherwise, or filled under by its section,
since a place's rule printed white, or black on black, asks no one. `EPC_MEMBERS` says which of an EPC QR code's members are
its payment terms, the ones its payload encodes, and which only place
it. `@formancy/report-spec` exports `checkIbanCheckDigits`, the IBAN
check digits the QR-bill and the EPC QR code are held to, and
`accountsIn`, the lenient reading that finds every account a text holds
by them, and `holdsAccount`, whether a text holds one, which answers yes
past `MAX_ACCOUNT_READINGS` runs read by its table of remainders, since a
text written to have nearly every run read so took seconds at a
report's size bound, with
`ibanLength`, the length of each country's IBANs, `celLiteralText`, what
an expression's literals print, `celPrinting`, whether it prints them
joined, chooses among them or computes, and `escapedPoints`, an expression's
escapes, which `@formancy/report-ai` now reads from there; and
`REGION_LEFT_OFF` and `pageLeftOff`, the page the page header and the
page footer are left off, which `@formancy/report-runtime` hands on and
the renderer now draws the regions by, so that report-core reads a
component's pages by the renderer's own rule. report-ai's proposal refuses every step
it names and says those steps first, the rule decided once, here, for
every reader of a proposal; nothing else your application or an agent
applies is held to it. What it does not name, and so what a reviewer of such a change still has to
look at: which of a role's places is which, a place to date put in or
taken away beside a signature that prints on the same condition, and
every caption, one naming a person among them; an account read from a
field or from a parameter's value your application supplies, or
computed by an expression; words that point a
payer at an account from a component of their own, an account split
between two components, and one an image prints; a component that holds
an account restyled so that it cannot be read, and a total an
e-invoice's page prints restyled so; an amount printed outside an
e-invoice that no payment reads; an image or an SVG that depicts a
code; a code moved, resized or styled where it prints as it did, and a
place moved or resized; a column's format, header and width, which
change no line; and a field's contract a payment reads, which no change
may edit. A parameter is compared whole, so one a payment reads is
reached where only its label changes.

**The server's image runs Node 26.15.0 on Alpine 3.25.1, where it ran
26.12.1 on Alpine 3.24.** Node has published two security releases of
26 since 26.12.1, 26.13.1 on 2026-11-10 and 26.15.0 on 2026-12-07, by
nodejs.org's release index, and the image had neither. Both stages stay
pinned at the digest of the tag's multi-platform index, read from the
registry on 2026-12-16, the tag's build of that day, and the container
gate builds and runs the image on every pull request. The packages' own
floor, Node 22.13, does not move. The image is still not published: an
operator who built one from an earlier checkout builds it again.

**A person adds a signing place in either builder and edits its role,
its mark, its box and its caption**
([0094](docs/decisions/0094-a-person-adds-a-signing-place-in-either-builder-and-edits-its-signer-its-mark-its-box-and-its-caption-one-field-each.md)).
The renderer has drawn a signing place, and both envelope writers have
written one, since 0071, 0072 and 0091, but the palettes withheld it:
the only way to get one into a report was to edit its file. Now both
palettes offer Signing place, so the palette offers every kind the
format has, and the properties pane edits a place's own properties, one
field each: Signer's role, the role your application maps to a person
when it sends; Mark, Signature or Date; its width and height in
millimetres; and its caption, a field a run, its words typed and a field
or a parameter chosen among the header's fields and the parameters.
Every edit is `@formancy/report-core`'s `updateComponent`, so no command
is new and nothing your application or an agent sends changes. What you
notice: a new place signs for the role of the report's last place, else
`signer`, so that a date put beside a signature signs for the same
person; choosing Date for a place whose caption is still the palette's
word for a signature writes the date's word in the same step, and says
so, and keeps any caption a person wrote, the palette's word too once a
language the report declares has its own for it, which the date's word
would leave unused; a role that is no field key,
and a side under the least a mark needs, are refused on their field in
the validator's sentence; the place chooser never offers a page region;
Signing place says why a report that carries an e-invoice, or already
holds as many places as a report may, takes none; and a place's box and
outline row are named by its mark, its role and its caption, "Date
(owner): Datum", where they were named "Signing place: Datum" -- a test
of yours that finds a place's row by its name changes with it. A role
typed wrong is a new role, which your send then refuses as
`unmatched-role`; and a report that holds a place has no Word file, as
since 0071, which the Studio's Preview says where Download Word stood.
In the design view, a container's label now stands on the sheet's own
ground, hiding what stands under it for its width: a selected place at
the top of a columns block's last column tinted half of it, and axe
could not tell its contrast. The Studio's browser gate edits the flat handover's date place and
inserts a place by the keyboard in each builder, with Final on, and
holds each final Download PDF's places to the document the runtime
resolves.

**A person adds a bar, line or pie chart in either builder and edits
every property it has**
([0093](docs/decisions/0093-a-person-adds-a-chart-in-either-builder-and-edits-every-property-it-has-one-field-each-its-series-and-its-colours-lists.md)).
The format, the runtime, the renderer and the Word writer have drawn
charts since 0.3.0, but neither builder offered one: a chart came in a
host's JSON or a starter, and a person could select it, move it and
remove it, and change its style and the condition it is shown under,
but nothing of what it draws. Now both palettes offer
Chart, which inserts a bar chart of the detail rows, and the properties
pane edits every property of a chart, one field each: its kind, its
title, its size, its category, their order and how they print, the
label of rows without one, the axis titles of a bar or a line, how its
values print, its empty text and its value labels; its series and its
colours are lists, a group each, with Add, Move up, Move down and
Remove. Every edit is `@formancy/report-core`'s `updateComponent` of one
property, so no command is new, and nothing your application or an
agent sends changes. What you notice: a kind or a function a chart
cannot take is refused on its field in the validator's sentence -- a
bar of two series becomes a pie only once one is removed; choosing
Average for a series that declares no rounding writes one, at the
field's own places, in the same step, and says so; Amount is offered in
the first currency the report already prints that a chart can read --
never one read from a detail row -- else its QR-bill's, else CHF, and A
code chosen after a parameter in the first code it prints, shown on the
Currency field; a chart's box and
outline row are named by its kind of chart and its title, "Bar chart:
Umsatz nach Sparte", where they were named "Chart (by-category)".
`@formancy/report-spec` now exports `CHART_SERIES_TYPES` and
`FORMAT_DISPLAYS`, the lists its validator reads, so that a choice offers
what the validator takes; `@formancy/report-core` exports
`printedCurrencies`, the currencies a report prints in its order. The
Studio's browser gate makes the sales report's bar chart a line and
inserts a chart by the keyboard in each builder, holding each Download
PDF and Download Word to the chart the runtime resolves.

**A French invoice of a thousand euro or more prints**
([0092](docs/decisions/0092-every-narrow-no-break-space-intl-writes-into-a-formatted-value-prints-as-a-no-break-space.md)).
French has grouped its thousands with U+202F, the narrow no-break space,
since CLDR 34, and Roboto, the renderer's default face, has no glyph for
it, so an fr-FR or fr-BE amount of 1 000 or more was refused by the
renderer, in Node and in a browser, and in a browser an fr-CH one too,
whose digits Chromium's ICU groups the same way: the Studio's Preview
could not print the invoice in French. `@formancy/report-runtime` now
prints every U+202F that `Intl` writes into a number, an amount, a
percentage or a date as U+00A0, the no-break space, in every locale and
whatever the face, so that the PDF and the Word file print one text.
What you notice: a French PDF that was refused now prints; a formatted
value holds U+00A0 where it held U+202F, a gap as wide as a space, in the
resolved document, the PDF's text map -- PDF.js reads it, as every space,
as U+0020 -- and the Word file, and in a face that
draws U+202F, such as Liberation Serif, too; and an fr-CH amount still
groups with an apostrophe under Node and with a space in Chromium. A
U+202F your data or your template typed is not changed, and is refused
where its face lacks it, as before. The Studio's browser gate now holds
the French invoice's heading and its total, a thousand francs or more,
to the Preview's paper.

**A final render and the places it reports are also written as the
payload of an envelope for the Documenso API v2, a signing service you may
run yourself, which your application uploads beside the PDF with its own
key**
([0091](docs/decisions/0091-a-final-render-and-the-places-it-reports-are-also-written-as-the-payload-of-a-self-hosted-signing-services-envelope-which-the-host-uploads-with-the-pdf.md)).
A host that keeps its documents on its own network had no writer for a
service it runs itself. `@formancy/report-signing` has a second function,
`envelopeCreatePayload({ render, document, signers, title, signingOrder,
distribution, subject?, message? })`, which gives `{ payload, pdf }`: the
JSON text of the part `payload` of the service's `POST /envelope/create`,
and the render's very bytes for the part `files`, which your application
posts as one `multipart/form-data` request before it asks the service to
distribute the envelope. One `SIGNER` for each role a place names, in the
order of the role's first place; a `SIGNATURE` or a `DATE` field for each
place, on its page of the first file, covering its box, each edge in
percent of its page rounded to four places; the envelope's signing order
and distribution, which you say every time. It refuses what
`envelopeDefinition` refuses of a render, its places and its signers, by
the same checks, now shared; the API's lengths in UTF-16 code units; a
signing order no whole number from 0 to 100; and a resolved document any
of whose texts holds two opening braces together, or one that ends the
text or a line of it, white space aside, because the service scans the
PDF for placeholders and would place a field wherever a customer's text
printed one -- a text the PDF prints only as a code, or not at all, is
refused too: a code's payload, a table's empty text, a value whose
labels are off and a pie's value. It reads the document you
hand it, which nothing binds to the render: hand over the one the render
was drawn from. It bounds no size, since the service states none. The
package now depends on `@formancy/report-runtime` for that document's
type, which brings report-core, `@formancy/expressions` and uqr with it;
its code imports nothing of it, which a test holds. `SigningRefusalCode`
gains four codes, after 0072's, `invalid-signing-order`,
`invalid-distribution`, `invalid-document` and `placeholder`: a host with
an exhaustive switch over it must handle them. `envelopeDefinition`
refuses as it did, in the same words, now pinned by a test. The facts are typed by hand in a test,
each with the address it was read at, and nothing of the service's is
copied; no test sends one, one sent by hand to the service's own image,
v2.23.1, run locally, was accepted as a draft with each field on its
place, and the install gate writes the flat handover's payload from a render the packed renderer drew. Documenso is
the name of its owner, which does not sponsor or endorse Formancy Report.

**A flat's handover is a starter generated from a formancy form and
finished by commands**
([0073](docs/decisions/0073-a-flats-handover-is-a-starter-generated-from-a-formancy-form-and-finished-by-commands-its-defects-by-room-its-photos-its-signature-and-a-place-for-the-owner-to-sign.md)).
0070 printed a form's photos and its drawn signature, and 0071 marked
where a report is signed, and no starter printed either; the one starter
from a form, the site visit, is the generator's draft as it stands, so a
person never saw a draft finished. Every existing starter is unchanged.
- **The form**, the corpus's `forms/flat-handover.ts`: a handover of an
  invented flat in two versions, the second renaming the room `space`,
  declared, and adding a photo to each defect's row; a submission of each,
  the first with three photos made in code, two PNGs and an upright JPEG
  that carries an invented position, and a tenant's mark of three
  strokes.
- **The starter**, `FLAT_HANDOVER`, "Wohnungsübergabe" in Swiss German:
  the draft `generateReport` writes of version 1 with `HANDOVER_FINISH`,
  a list of report-core commands, applied in one batch -- the defects
  sorted by reference and grouped by room, each room's heading kept with
  its first two rows, page 1's own header with the title and the flat, a
  running header from page 2, and under the tenant's mark a place for
  the owner to sign and one to date. Its data and pictures are what the
  bridge reads of the version-1 submission; report-forms'
  `starter.test.ts` holds the report, the data and the pictures to the
  generator, report-core and the bridge, so that a change to any of them
  shows there.
- **Proved on the PDF**: report-render-pdf's `flat-handover.test.ts`
  holds every defect under its room, the bedroom's heading moved to page
  2 with its first two rows, both headers, the mark subpath by subpath,
  the photos as image objects with no position in the JPEG, the owner's
  places as `renderPdfWithPlaces` reports them, a typed name and two
  photos; and report-forms' `review-pdf.test.ts` refuses a version-2
  handover until the review's declared rename is applied as one batch,
  then prints it grouped by the same rooms.
- **The Studio offers it**, "Flat handover", last; it shows the finished
  starter and no draft, command or review, which waits for a record of
  its own. Its Word file is refused for its places, in the Preview and in
  `samples/`, which now names a starter's places to sign; and the
  e-invoice gate judges it as a PDF/A-2b and refuses a PDF/A-3b variant
  of any starter that marks a place, recorded again.

**A final render and the places it reports are written as an envelope
definition for the Docusign™ eSignature REST API v2.1, which your
application sends with its own account**
([0072](docs/decisions/0072-a-final-render-and-the-places-it-reports-are-written-as-an-envelope-definition-for-a-signing-service-which-the-host-sends-with-its-own-account.md)).
A host that signs through the service had to say, in the service's own
units, origin and limits, what 0071's places say, and each host would have
written that itself. A new published package, `@formancy/report-signing`,
on report-spec alone, with no framework, no Node, no DOM, no network and
no credential, has one function, `envelopeDefinition({ render, signers,
documentName, emailSubject, emailBlurb?, status })`, which takes
`renderPdfWithPlaces`' result by a type of its own and gives the JSON body
of the request that creates an envelope: the PDF in base64 as its one
document; one signer for each role a place names, numbered in the order of
the role's first place, the person your application gives for it; a Sign
Here tab for each signature place and a Date Signed tab for each date
place, at its page and its box's top-left corner rounded to the nearest
whole point, labelled by its id; and the status you say every time,
`created` or `sent`. It refuses a render with no place, a preview among
them, a PDF whose SHA-256 is not the render's digest, a render that is no
render, a place whose box reaches past its page, a role and its signers
out of step, a text past the API's bound in UTF-16 code units, an email
that is not one `@` between two parts, a routing order that is no whole
number from 1 to 100, more than 100 signers and a body past the 35,651,584
bytes the service takes in one request less 64 KiB kept for its headers,
a PDF of about 26 MB, each as a `SigningRefusal` whose message names a
role and a limit and none of your names, addresses or ids. The digest
shows that the PDF is the one the render named, so a PDF changed after
the render, its digest kept, is refused; a PDF changed and its digest
computed again is not seen, so hand the render over as
`renderPdfWithPlaces` returned it. It sends nothing. Every property it writes is held to an excerpt of
the service's OpenAPI file at one commit, by the digest of that file, in
its tests and never in its tarball; nothing here has sent an envelope,
and whether the service accepts one is a check by hand that 0072 placed
before this release and the owner put off. The install gate has a host of its own for it,
with report-spec alone and neither Node's types nor the DOM's, and writes
the envelope of a render the packed renderer drew in the Node host; the
guide's section 8 writes the quotation's. Docusign is a trademark of
Docusign, Inc., which does not sponsor or endorse Formancy Report.

**A formancy form's photos and its drawn signature print in a report's
header**
([0070](docs/decisions/0070-a-formancy-forms-signature-and-photos-print-as-image-fields-a-drawn-mark-as-the-drawing-of-its-strokes-and-each-photo-from-the-bytes-the-host-hands-over.md)).
An inspection or a handover printed from a form left out what it was
filled in for: report-forms refused a file field and a signature as
`unsupported-field` (0042). formancy stores neither as a picture -- a
file as stored files, `{ id, name, size, contentType, storageKey }`, a
signature as strokes of points or a typed name -- so report-forms now
reads them so. In the header dataset a file field reads as an `image` by
its place, `member: "1"` the first, and as an `integer`, its count,
`member: "count"`, which no other kind is read by and which reads no
other kind, so that a version that turns one into the other is a retype;
a signature as an `image`, `member: "drawn"`, and as a `string`,
`member: "typed"`. In a row a file reads as its count and a signature as its
typed name alone, since no component prints a row's image. The bridge
fetches nothing: `filesToRead` lists the stored files a read would ask for,
the host hands their bytes over through `ReadOptions.files`, and the
read's new `images` answers the runtime's lookup for exactly what it
returned. A photo is a PNG or a JPEG known by its bytes, never by its
stored type or name, held to its stored size, to `MAX_ASSET_BYTES` and
to `MAX_ASSET_SIDE` and measured by the length its array holds, and is
written again by report-spec's new `withoutImageMetadata`, so that where
and when it was taken reaches neither the PDF nor the Word file, which
packs a picture's bytes whole. Of a JPEG it keeps the segments a decoder
reads, Adobe's APP14 and the orientation alone, and drops its Exif, XMP,
IPTC and MPF blocks, its ICC profile, its comments and what follows its
first image's end, found by a walk of its own, so that a photo a camera
follows with a SEF trailer or a motion photo's MP4 is read, where a file
held to ending with an end marker would be refused. Of a PNG it keeps the
chunks its pixels print from, `iCCP` among them, and drops every other,
`eXIf`, text and `tIME` among them. What it wrote is read again and
refused unless it prints as the image read. A phone's photo held
sideways keeps its turn, which the PDF prints upright and the Word
writer refuses (0068), until the host turns the pixels. A drawn mark is written as an SVG of one stroked path, a
subpath a stroke, in the version's box, which report-spec's `cleanSvg`
cleans, so it prints as vectors as any approved SVG does; unsigned,
formancy's own rule, reads as null. A mark drawn in a box no mark is
drawn in, a side under 1 or too long, is refused, and a name typed in
such a version reads. New codes say what failed:
`invalid-file`, `missing-file` and `file-lookup-failed`. `generateReport`
lays both out in the header -- a signature's label with the typed name
and the mark under it, a file field whose `accept` admits a PNG and a
JPEG alone as its count and up to four places, two to a row, a field of
`image/*` or of no `accept` left out, since the bridge refuses a HEIC or
a WebP attached to it -- with the notes `signature-drawn-or-typed`,
`photos-shown` and `files-excluded`; `reviewFormVersion` reads both as
any field. report-spec's `data.ts` says a drawn mark and a photo arrive
as an image and a typed name as text. The corpus's `PdfImage` gains
`filters` and `stream`, and its expectation of a picture drawn `contain`
the size it is drawn at. A 20 MiB photo took from 229 to 517 ms to read
on one workstation; what a host meets is in the record's costs.

**A report marks where each signer signs and dates, and the renderer says
where each place landed on the PDF it drew**
([0071](docs/decisions/0071-a-report-marks-where-each-signer-signs-and-dates-and-the-renderer-says-where-each-place-landed-on-the-pdf-it-drew.md)).
A report printed and signed had nowhere to say where, and a signing
service puts a tab only where a host tells it to, which only the renderer
knows. A new component, `signingPlace`, is a box a signer's mark goes in:
`signer`, a role such as `tenant` and never a person, `mark`, `signature`
or `date`, `width` and `height` in points, each at least
`MIN_SIGNING_PLACE`, and a `caption` of literal text, fields and
parameters under it, translated as every word is. A report holds at most
`MAX_SIGNING_PLACES`, both bounds chosen and said so. It stands where it
prints once -- the body, the report header, the summary, inside columns,
sections and keep-together blocks -- and is refused in a page region as
`misplaced-signing-place` and in a report that carries an e-invoice as
`signing-place-in-e-invoice`, which no party signs. The runtime resolves
it into a `signingPlace` block that names its signer in a final render
alone. The renderer draws it as one unbreakable stack, the box's room, a
0.5 pt rule along its foot and the caption under it, refusing one wider
than where it stands or taller than the body as `content-too-large`, and
a new entry beside `renderPdf`, `renderPdfWithPlaces`, in Node and in a
browser, returns `{ pdf, places, digest }`: the same bytes, every place
that names a signer with its page, that page's size and its box, by page,
then top, then left, and the PDF's SHA-256. Where a place landed is read
from the pages pdfmake drew, `_pdfMakePages`, by a mark its rule carries,
and never from where pdfmake's hook says a node starts, which inside a
kept block is the block's start and after a move corrects a text line's
page alone; `pdfmake.test.ts` pins both. A preview reports none, and a
rule the pages hold other than once, or drawn otherwise than a place's,
is refused; so, in a document put together by hand, is a place beside an
e-invoice, one whose signer is no field key, and two of one id, which a
host would key two tabs by. `renderPdf` reads no place, so a report drawn
without asking where its places landed draws as it did. The cost: a
pdfmake that drops that undocumented property fails every
`renderPdfWithPlaces` of a report with a place; the
builders show a place in the design view and the outline and do not offer
it yet; the Word writer refuses one as `unsupported`, naming it, since a
Word file's pages are Word's; and a rule is known on the PDF by its
length and its caption, as a drawing is by its size.

**In the Studio a visitor carries a model's turn by hand, and the answer
pasted back is read as any model's**
([0087](docs/decisions/0087-in-the-studio-a-person-carries-the-models-turn-and-the-same-reader-reads-the-pasted-answer.md)).
The review of a model's translation was a feature a host could give its
editor and nobody could try: the Studio asks no other site for anything
(0023, 0051), so it could call no model. `ReportEditorOptions.model` is
now `{ ask }` or `{ relay, chat? }`, report-ai's `createRelay` and the chat
a host names, a relay of another shape, a chat that is no http or https
link and an ask beside a relay refused as the editor is made. While the
run waits on the relay, the state's `translation.relay` is the turn,
decided once in report-builder-core's `relay-turn.ts`: the request as one
text, the briefing, a blank line and what is asked; on a retry what was
wrong, alone, with the whole request beside it for a new chat; which turn
of how many; what leaves with the request -- for a translation the words
the language lacks, of an expression its type and the names it reads,
where each stands and the words so far, and none of the report's data,
nothing of its payment part and nothing of its e-invoice -- a sentence
pinned in three languages beside the claims its test checks against the
request the run builds; and the answer box, held for its turn alone.
Three actions carry it: `editRelayAnswer`, what is in the answer box;
`answerRelay`, Check this answer, or `anyway`, Use it anyway, which only a
paste with no JSON object offers and an edit takes back, refused before
it as the new `EDITOR_REFUSAL_CODES` entry `no-object`; and `copyRelay`,
what Copy wrote and whether the browser let it, a refusal shown in the
request box. Both builders draw it inside the part as a region named
"Take this request to a model" (`relay.tsx`, `relay.ts`): Copy writes the
clipboard, and where the browser refuses selects the request's text and
says so; a turn arriving takes the keyboard to Copy, described by which
turn it is, and one found waiting as the builder is drawn again, or after
another language, leaves it where the person put it (formancy.ai 0163),
by one rule, `relayTurnArrived`; the chat is a link opened in a
new tab with `noopener noreferrer`, carrying nothing of the request. Once
an answer is checked, the keyboard waits for what the run comes to, the
review's Apply or the next turn's Copy, rather than stop on Ask on the
way; and the properties' first field is their form's, never a box of the
turn above it. `REPORT_PARTS` gains `relay`, `relay-request`,
`relay-copy`, `relay-answer` and `relay-status`, and `report-builder.css`
dresses them. The Studio gives each starter's editor a relay of its own,
so a turn waiting on one starter never makes another's busy, and a turn
asked in React waits in Angular; it names Claude at its front door as the
chat, as formancy.ai's playground does, the owner's choice; and it sends
nothing: its policy and its gate are as they were, and the browser gate's
`gate-translate.mjs` carries a turn through each builder on the invoice --
the request read back from the clipboard holding none of the invoice's
data or its QR-bill, the answer pasted, applied, French lacking no word,
and undone -- while it counts every request and every window opened, and
`gate-parity.mjs` compares
the two builders' trees with the turn waiting and the review held.
`BUILDER_SCENARIOS` gains the turn carried by hand, `ScenarioModel` a
relay, `{ relay: true, chat }`, which `scenarioModel` makes the editor's
model of. Every starter's properties in the Studio now begin with the
part, an empty group where the report's own language is edited.
report-builder-core's source now calls report-ai's `createRelay` and
`translationRequest`, for that scenario alone, and the start page's guard
lists them (0056). What the gate found and does not check yet: Chromium
cannot draw the invoice in French, since its ICU groups fr-CH's digits
with U+202F, where Node's writes an apostrophe, and the Studio's Roboto has
no glyph for it, so an fr-CH amount of a thousand or more is refused by the
renderer in a browser.

**A coding agent is asked for a language's missing words exactly as
report-ai asks a model, and its answer is read by report-ai's own reader,
through `@formancy/report-mcp`'s new `missing_words` and
`propose_translation`**
([0088](docs/decisions/0088-an-agent-gets-reports-checks-over-the-model-context-protocol-from-a-server-of-reports-own.md),
[0085](docs/decisions/0085-a-model-is-asked-only-for-the-words-a-language-lacks-and-its-answer-is-one-batch-held-to-the-format-and-the-compiler-before-a-person-sees-it.md)).
The translate prompt had an agent read `word-missing` and write each
translation by hand, a second way to ask for a language's words, with no
keys, no places, no expression's type and reads, and texts held by the
validator alone, where a builder's model's are held to the characters a
report prints, a word's spaces and the compiler. `missing_words` answers
report-ai's `translationRequest` for a language the report declares --
each word and expression it lacks under a key of the request's own, where
it stands, what an expression gives and reads, and the language's words
so far -- with the briefing a model answers under and its digest, what a
later request asks, the lists with no room left, the payment part's
words, which a person writes and are never asked, each by `MAX_PLACES` of
its places, the payment part's first, and a count of the rest, and the report's hash; where nothing can
be asked it answers neither request nor briefing, and says how many words
a language with no room left still lacks.
`propose_translation` reads the agent's answer by `readAnswer` and
`checkTranslation` against that request, holds it by `proposeTranslation`,
and answers the commands that stand, which `apply_commands` applies as
one edit with the hash it answers, and every entry refused, dropped or
left empty, with why; never as an error for a refused entry, and a
decline as one, without echoing its reason. It takes the hash
`missing_words` answered, and refuses another report, or a hash that is no
string, `stale-document`, since a key names an entry of that request
alone and would otherwise land a text on another word. A request past
`MAX_MODEL_REQUEST_BYTES` is refused as report-ai refuses it, and every
request report-ai sends is answered whole: no size refuses `missing_words`,
where the bound of a render check's data had refused the largest request
report-ai sends, and a test proves that every answer the format allows
fits the line a client's stdio transport reads; a proposal's data stays
held to `MAX_ANSWER_BYTES`. The briefing
rides in every `missing_words` answer, the one place every agent asked
for the words reads. The translate prompt now leads through
`missing_words`, the answer, `propose_translation` and `apply_commands`,
asked again until all that is asked is what the agent left empty or saw
refused the same way twice and nothing is left for later but what a list
has no room for, which it names to the person beside the payment part's
words, what waits for room as waiting until a person makes room in that
list, then `validate_report`, and a save where
`save_draft` is registered. report-mcp
now depends on report-ai, which brings nothing from npm it did not install
already. After #116's review: a save refused for a total an e-invoice's XML
holds and its page does not print no longer names a person, since
printing it is the agent's work -- a category's total had been named for
the person, the invoice's own for nobody -- and the errors a person fixes
in a refused save's data are `personErrors`, where they were `forPerson`,
the name the words a person writes hold beside them; after #120's review,
each of report-core's e-invoice codes is classified, so that a new one
does not compile until it is. The start page's
guard of "No changes described in words in the builders" now holds
report-mcp to report-ai's translation too, by the values it calls.

**Both builders draw a model's translation for a person to review word by
word, and the shared scenarios hold them to it**
([0086](docs/decisions/0086-a-person-reviews-a-models-translation-word-by-word-in-either-builder-and-applies-what-they-accepted-as-one-undo-step.md)).
The editor model held the review, and a host that gave it a model saw
nothing on screen. Now, for an editor given a model, the React and the
Angular builder each draw it at the top of the properties pane, above
what is selected's own fields: a group named "A model's translation"
holding Ask, Stop while the model is asked, the part's own live region,
the review -- a region named by its heading, a table of the rows with the
report's own word, where it stands, the model's and a toggle named by both
texts, `aria-pressed` as the row is accepted, then Accept all, Apply and
Review again -- the notes under it, a list named for what it is, and
Discard. The focus moving into a row, or a click on its toggle, which
Safari and Firefox on macOS follow with no focus, selects where its word
stands, so the design view shows the place,
and the part stands above the fields that selection changes, so nothing
above the row moves. Once the button the keyboard stood on there is gone
-- Apply done, Stop as the run ends, Review again, Discard -- the
keyboard goes to Apply, else Ask, which asks for the rest, else the
language switch, never the page. Neither builder decides anything of it:
`translation.tsx` and `translation.ts` draw report-builder-core's state,
which gains the part's `label`, the notes' `notesLabel` and the word each
toggle shows, all in the three catalogues. `BUILDER_SCENARIOS` gains five, run by both builders
with axe over each end in three languages and by the core against the
model, each with a `ScenarioModel` -- `{ answers }`, a script answering
turn by turn and holding a turn past its list, so that Stop can be
pressed -- which `scenarioModel` makes the editor's model of: two words of
the French accepted, applied as one step and undone; an expression the
compiler refuses never offered; a decline said, and a run stopped; and a
word a person wrote kept, Apply refused and Review again leaving it out;
and a review held as a scenario ends, so that axe audits one.
`report-builder.css` gains `styles/translation.css`, and
`REPORT_PARTS` the part's hooks; the Angular builder exports
`ReportTranslation`. The Studio's parity test compares both trees with a
review held and its journey audits both with one, on editors given a
model that the Studio's own do not have yet; the install gate draws a held
review in both builders on a server. The start page's "No Excel, CSV or
HTML" said nothing writes a report's tables as text, and report-mcp's
render check gives a coding agent each page's printed lines as text
(0089): it now says nothing writes them as a workbook or as CSV, and names
the render check, in the source on GitHub and in no release yet, as what
it is, a check of a render and no export of one; its guard fails once
report-mcp is built without `render_check`.

**A VAT category's rate is read by value in time linear in its length.**
`@formancy/report-spec`'s `vatCategoryBreaks` tells standard rated
categories apart by their rates without the zeros that do not change
them, and read each with a pattern, `\.?0+$`, that was tried again at
every zero of a run a digit ends: a rate of `1.`, a run of zeros and a
`1` took time in the square of the run -- about a quarter of a second at
16,384 zeros, four seconds at 65,536 and a minute at 262,144, a whole
report definition's bound, measured on Node 24.21 on 29 November 2026.
Nothing in the function holds a rate to `checkVatRate` first, as its
comment asks of a caller. It now reads a rate once from its end and
gives every string the answer the pattern gave: a case holds the two to
each other over the rates the suite names, strings `checkVatRate`
refuses and runs of 4,096 zeros among them, and a million random strings
were compared once when it changed. Found by CodeQL, alert 11,
`js/polynomial-redos`.

**An author's builder can ask a model through Report's own server, which
writes the briefing and asks the completer its embedder gives**
([0084](docs/decisions/0084-a-model-is-asked-through-the-host-and-reports-server-asks-the-completer-its-embedder-gives-under-the-briefing-it-writes.md)).
report-ai's `askThrough` needed a host's server that writes the briefing by
the kind, reads none a page sends and compares the digest with its own
(0085), and every host had to write one. `createReportServer` now takes
`model: { provider, model, completer, rateLimit? }`, the completer the
embedder's composition root builds over its provider's SDK with the key it
keeps, in formancy's server-core's `Completer` shape, so that a completer
formancy's adapters make fits. Two routes: `GET /v1/model` says the model,
or none -- a 200, `provider` and `model` both `null`, since none is how a
deployment ships -- and the digest of each briefing; `POST /v1/model/complete`
takes `{ kind, user, briefing }` and asks under report-ai's
`modelBriefing` for the kind, a `system` in the body never read, answering
the model's text, the provider's decline, or a refusal of its own:
`model-not-configured` 404, `unknown-request-kind` and `request-empty` 400,
`briefing-differs` 409 for a page of another release, `request-too-large`
413 past report-ai's `MAX_MODEL_REQUEST_BYTES` of the body as sent,
`model-rate-limited` 429 past ten a minute per author, counted after the
token beside the per-address limit and for no one who may not ask, its
sentence asking the person to ask again later, since the window is the
embedder's and `completeModel` throws it without the `Retry-After` header,
`model-truncated` and
`model-unavailable` 502, `model-timed-out` 504 after `MODEL_TIMEOUT_MS`,
300 s, chosen and not measured, and `model-cancelled` 499 for a client
gone, whose completer is told at once, a listener of its that throws
caught rather than left to end the process. Only authors ask: `model.read` and
`model.ask` are an author's actions alone, so whoami lists them for an
author. The trail's event for a request to the model gains `model`, the
kind, the user part's length and how it ended, and the provider's status
where it gave one; never the text, the answer or the provider's words.
report-client gains `model()` and `completeModel(request, turn?)`, the
`complete` report-ai's `askThrough` takes: `askThrough(reports.completeModel)`
is the `AskModel` a builder's host gives its editor; it throws a refusal,
its sentence the run's reason. The container gives the server no model,
reads no model setting, stops on `FORMANCY_REPORT_MODEL_PROVIDER`,
`FORMANCY_REPORT_MODEL_API_KEY` and `FORMANCY_REPORT_MODEL` as on any
setting it does not read, and answers `GET /v1/model` none, until formancy
releases its providers' adapters. The endpoint is narrowed, not closed: an
author can still ask the model anything under Report's briefing, which the
capacity, the limit, the size, the time and the trail bound and record.
report-server-core's suite holds the port to `@formancy/server-core`
0.14.0's types, a devDependency of that suite alone, type imports only, so
nothing of it runs; the recheck it takes would bring a platform executable
and a JAR no review here has read, so pnpm-workspace.yaml's
`ignoredOptionalDependencies` keeps those out of the lockfile and of
node_modules, which pnpm 12.4.2 applies, and a guard fails where one
lands. report-server now depends on report-ai, and through it on report-core and
`@formancy/expressions`, for the briefing table, and its image copies
both, the corpus's and the runtime's manifests beside them, and installs
and builds by production dependencies, since pnpm runs no script where a
package report-ai's suite takes is missing. Besides: a request with a body
whose client went while its token was checked is answered 400
`bad-request` where its token is, as is one that names its media type and
carries none, and so is one event in the trail, where
Fastify's reader waited for the body for good and the request was neither
answered nor recorded, on the draft slice's routes too.

**A coding agent can read a template's draft on Report's server and save
one, as the person whose token their host gives it, through
`@formancy/report-mcp`'s server half**
([0088](docs/decisions/0088-an-agent-gets-reports-checks-over-the-model-context-protocol-from-a-server-of-reports-own.md)).
An agent that wrote and checked a template still had to hand it to a
person to carry to the server. Started with `FORMANCY_REPORT_URL`, the
server's base URL, and `FORMANCY_REPORT_TOKEN`, a reference to the
person's token -- `env:NAME`, read once when the bin starts, or
`file:/absolute/path`, read again before every request, so that a host's
own tool can renew the token -- the bin registers four more tools, each
asking through `@formancy/report-client`: `whoami`, who the server takes
the person to be and whether they may save; `list_templates`;
`read_draft`, a template's draft with its version, who saved it and the
hash `apply_commands` takes; and `save_draft`, which sends a report once
nothing an agent can fix is left -- the validator's errors, the size
bound, an error of its own, a language's other than a word it lacks --
from `If-Match` and the version read, or `If-None-Match: *` for a
template's first, and answers a save from a draft somebody has saved over
since `draft-changed` with the revision that stands, nothing written. A
draft is unfinished by nature: one whose languages still lack words is
saved, and the answer names each such language and the payment part's
words in it, which the agent asks the person for rather than writing
them. A template is held to the id rule before anything is sent. What the agent saves is saved as
the person, `savedBy` their subject, with whatever their roles allow. It
mints, refreshes, writes and logs no token, keeps no image, and never
publishes; the routes it asks are `MCP_ROUTES`. Both settings or neither:
one without the other, or a token pasted where its reference goes, stops
the bin with one line that quotes no value; with neither, the tools
that need nothing are the only ones, and the server's instructions say
why the four are missing. An answer of the server it cannot read is said,
by its route and its status, and never guessed at. report-mcp now depends
on report-client and report-server-core. `@formancy/report-client` gains
`whoami()` and `isBearerToken`, the rule it holds a token to, and now
answers every refusal rebuilt from its code -- the fixed sentence
`REFUSALS` holds and the one field the code carries, read as what the
server writes there: the validator's errors by their codes, assets by
their ids, an image's reason by report-spec's codes -- never the body's
own sentence or any other key, which a gateway in front of the server
could fill with the token the request carried. Both of report-mcp's
prompts now stop once nothing is left but the payment part's words, which
the agent names to the person, and a save refused for an error of its
own in the payment part or the e-invoice names it for the person too. Besides: report-core's new `diagnoseByLanguage(report)` gives
a report's own diagnostics, each declared language's and what each lacks
from one diagnosis, which `validate_report` and `apply_commands` now read,
where they diagnosed the report again for every language: 76 to 92 % more
than `diagnose` on a starter in twenty-three languages, measured on
28 November 2026, and now overlapping the spread of `diagnose`'s own
runs, their means 0 to 2 ms above it. And the licence guard
holds pdfjs-dist, through which report-mcp loads the native canvas, to
report-mcp as its one dependent in its builds' table, where that rested
on the admission of pdfjs-dist's fonts, which a release without them
would have emptied.

**The editor model holds a model's translation for a person to review
word by word, and applies what they accepted as one undo step**
([0086](docs/decisions/0086-a-person-reviews-a-models-translation-word-by-word-in-either-builder-and-applies-what-they-accepted-as-one-undo-step.md)).
report-ai's proposal of a language's missing words reached nobody: a host
had to draw it and apply it itself, and a builder that did would have
decided alone when a row may land. `@formancy/report-builder-core` now
takes `ReportEditorOptions.model`, `{ ask }`, and
`editor.askTranslation()` asks it for the words the language edited
lacks; the state's `translation` holds Ask, counting what the language
lacks, the run while it waits with Stop, and the answer as rows, each its
source, where it stands in the editor's words, what the focus moving into
it selects, the proposed text and a toggle named by both texts, with what
was refused, dropped, left for a person, left for another run or past a
list's room said outside the rows, so that a language with no room left
is never said as one that lacks nothing. `acceptTranslation` and
`acceptAllTranslations` choose rows, `applyTranslation` applies those
accepted as one report-core `batch` against the proposal's hash, labelled
"Translate words into French (Switzerland): 3", refused once the report
moved, and `reviewTranslationAgain` then reads the same answer against
the report as it is, leaving out what a person wrote; `discardTranslation`
forgets a waiting run, and only the run in flight ever lands. The run is
held by the editor for its language, so a builder switched or drawn again
draws the same run, and under another language it is only said; a
language removed takes a run waiting and a review held with it, said
under every language until Discard dismisses it, and a host's stop that
throws is thrown once the state holds no run. Every word is in English,
German (Switzerland) and French (Switzerland); a refused entry's reason is
report-ai's, in English. No builder draws it yet; both builders' review
and its scenarios come next. The start page is dated 28 November 2026:
its AI item says that report-ai and report-mcp are the source on GitHub's
and in no release yet, and its render-jobs item that Formancy Report
prints no PDF for your application on a server of its own, which
report-mcp's render check, printing for an agent and handing over no PDF,
leaves true; its Formancy Data item says apart what the newest release
reads, Data 0.1.0, a row added or removed between two requests printed
twice or not at all, and what the source on GitHub reads, Data 0.5.0, a
row read twice refusing the report. report-ai's turn now ends a turn
unreachable where a host's `ask` resolves with no text, `undefined` from
a host that forgot its `return` among it, where it rejected the run from
inside its reader: a run resolves on every ending, as `askChecked`
promises, a departure from formancy 0.14.0's turn that 0083 states.
report-builder-core now depends on report-ai, and through it on
`@formancy/spec` and `@noble/hashes` at exactly 2.4.0, MIT, in every host
of either builder; `EDITOR_REFUSAL_CODES` gains `not-answered`. The start
page's guard of "No changes described in words in the builders" now holds
report-builder-core to report-ai's translation alone.

**A coding agent can render a report with sample data and read what its
PDF prints, page by page, through `@formancy/report-mcp`'s new
`render_check`**
([0089](docs/decisions/0089-the-mcps-render-check-reads-the-pdf-back-with-pdfjs-at-the-corpuss-pin-the-first-published-package-that-carries-it.md)).
What an agent most needs to know of a report -- on which page a line
landed, what a table prints where, what stands on the last page -- only
the PDF knows, and Report proves every claim about output on the PDF. The
tool renders the report as a host does, with the data, the parameters,
the locale, the zone and the mode passed in, and answers each page's
lines read back with PDF.js, or the validator's, the runtime's or the
renderer's refusal by its codes; never the PDF itself. Images and fonts
come as base64 bytes with their digests, each held to its digest before
anything resolves. One call is bounded: the report by `MAX_REPORT_BYTES`,
the data by the runtime's rows and string length, the PDF by 40 pages,
and the answer's data by `MAX_REPORT_BYTES` again, refused whole past it;
and through stdio the whole call by the SDK's 10 MiB, which ends the
server past it and which the tool's description names: about 78,000 of
the quotation's lines at most, so an agent checks a sample.
report-mcp now depends on the runtime, the renderer and `pdfjs-dist` at
exactly 6.4.299, the corpus's, Apache-2.0, with its optional native
`@napi-rs/canvas`: an agent's install had 127 third-party packages and
194 MB on one Windows machine on 27 November 2026, beside the Formancy
packages, the renderer and PDF.js loaded only with the first check.
pdfjs-dist ships Liberation Sans 1 under GPL-2.0 with a font-embedding
exception, which report-mcp never loads; and the canvas, MIT by its
manifest, is a native build whose SBOM lists code under MPL-2.0 -- four
Rust crates -- the FTL, ICU, IJG, libpng-2.0 and Unicode-3.0, and which
PDF.js loads. The owner admitted both for report-mcp alone on
28 November 2026: the four faces as never loaded, held by the case that
shows it, and the canvas's eleven builds by their SBOMs' digests, every
build and version the lockfile names one a review read. The licence
guard now refuses any package that ships a native addon whose build no
review read, and reads pdfjs-dist's Foxit faces and its CMYK profile by
reviews of their own. pdfjs-dist asks for the canvas at `^1.0.10`, so an
integrator's own install may take a later build nobody here read.
`validate_report` lists, for each language, what it lacks in the
payment part, `forPerson`, and the translate prompt tells an agent to
leave those words to a person: the QR-bill's message prints on the slip
and in the code a bank reads. report-core's new `missingWords(report,
locale)` is the one rule that list and report-ai's request read, each
`word-missing` matched at any place its word or expression stands, so
that an expression the body prints as a number and the slip's message
as words is the slip's; report-mcp's own copy had matched it at its
first place alone. report-ai's `forPerson` entries are report-core's
`MissingWord`, and its own `Lacking` type is gone.
Besides: an edit `apply_commands` applied whose report is past
`MAX_REPORT_BYTES` is answered not `ok` and no longer `isError`, since
the edit was made and its report is the one to fix; the composition
guard reads every directory of the package and holds `createRequire` to
its one unaliased import; and report-core's note on `/` says it is
refused as inexact on integers and as no operation on decimals, as the
compiler refuses it.

**A model can be asked for the words a report's language lacks, and its
answer is held to the format and the compiler before a person sees it**
([0085](docs/decisions/0085-a-model-is-asked-only-for-the-words-a-language-lacks-and-its-answer-is-one-batch-held-to-the-format-and-the-compiler-before-a-person-sees-it.md)).
A report written in several languages names each word a language still
lacks, and somebody types every one. `@formancy/report-ai` now asks a
model for exactly those, `REQUEST_KINDS` being `['translation']`:
`translateMissing(ask, report, locale)` sends what report-core's
`word-missing` names, under keys of its own, with where each word stands
and an expression's type and reads, and the language's words so far, and
never the report's data, a parameter's value, the e-invoice, or any word
of a QR-bill's message, which report-ai leaves for a person to write. The
answer is read back by key, and `proposeTranslation(report, answer)` keeps
only what the language still lacks in the report as it stands, so a word a
person translated meanwhile is never written over, and only what its room
under `MAX_WORDS` holds; it holds each text to the characters a report
prints, an expression's escapes among them, and a word to its source's
spaces at either end, then to the validator and the diagnostics, refusing a
bad entry alone with the sentence that refused it, and gives one batch of
`translateWord` and `translateExpression` against the report's hash, which
a session applies as one undo step or refuses as `stale-document` once the
report moved. A turn asks at most `MAX_BATCH_COMMANDS` entries, says in
`later` and `noRoom` what it left for another, and is refused before
anything is asked past `MAX_MODEL_REQUEST_BYTES`, 256 KiB of the body
`{ kind, user, briefing }` as JSON, so that a host's server can read a
request's body under that one number. A host whose server holds the
model's key gives `askThrough(complete)` a `complete` of its own, which
sends the kind, the user part and the briefing's digest, never the
briefing; the server owes the comparison of the digest with its own. No
model is asked in CI: the answers are recorded. No builder draws a
proposal yet. The start
page's "No changes proposed by an AI" is narrowed to "No changes described
in words in the builders", whose last clause names the agent a host may
bring through report-mcp. report-ai now depends on report-core and
report-spec, and on `@noble/hashes` at exactly 2.4.0, MIT, which
report-spec already takes; report-spec exports `NOT_WORDS`.

**The Studio's Preview opens the invoice with its QR-bill in view**
([0090](docs/decisions/0090-a-preview-opens-a-report-that-carries-a-qr-bill-with-its-slip-in-view-and-nothing-moves-the-paper-after.md)).
The Studio opens on the invoice for its Swiss QR-bill, which was below
the Preview's first view in every desktop window from 1280 by 720 to 1920
by 1080. A report that carries a bill now opens scrolled to the slip, at
fit width, or where the slip would not fit what the paper shows, at the
zoom it fits at, never under half: 60 % at 1280 by 720. Only the first
PDF on the paper does: while the paper shows a PDF, an edit, Final or a
zoom never moves it, though after a refused render the next one printed
opens at the bill again. On a phone, where the paper does not
scroll, nothing changes. The invoice's head is now the scroll up.

**A coding agent can work on a report template against Report's own
checks, through the new `@formancy/report-mcp`**
([0088](docs/decisions/0088-an-agent-gets-reports-checks-over-the-model-context-protocol-from-a-server-of-reports-own.md)).
An agent that writes a template from memory of other report writers types
a decimal as a float, adds a second detail dataset or keys a translation by
a name it invented, and learns of each only when a save or a render
refuses it. The package is an MCP server, the bin `formancy-report-mcp`,
which the agent's client launches over stdio: `describe_format` tells it
the format, `validate_report` judges a report as the validator and a
render would and holds it to the size a draft may have,
`describe_commands` lists report-core's commands and `apply_commands`
runs them as one edit through the builders' own registry and session,
refused whole, where the agent passes the hash it last checked, when the
report is not that one. What a save asks of Report's server -- the
report's id, the images it keeps, no font -- the server alone answers.
These tools need no server and read no setting; they save, publish and
fetch nothing, and no input takes a URL, a path or a file.
report-core now exports what the tools answer, `reportFacts()` and
`describeCommands()`, read from the format's constants and the registry.
It depends on the MCP SDK, `@modelcontextprotocol/sdk`, at exactly
1.32.2, and `zod` at exactly 4.6.7, both MIT, whose production closure
was 92 packages on 27 November 2026, all permissive, Express and Hono
among them, since the
SDK ships its HTTP transports in the same package. The tools that read
and save a draft on Report's server are the server half, above.

**The product pages name PDF and Word, and pages for invoices, Word
files and each report designer join them; every published package names
keywords and the start page as its homepage**
([0081](docs/decisions/0081-the-start-page-names-pdf-and-word-pages-for-invoices-word-files-and-each-report-designer-join-it-and-every-package-names-keywords.md)).
The start page said "PDF report designer" though 0.3.0 writes Word files
too, and no page answered a reader looking for invoices, Word files or a
report designer for Angular or React. Each new page, in four languages,
names the tests behind its cards, says what it does not do, and carries a
status a release commit must write again. On npm, each package's
homepage is now https://formancy.ai/report/en/, where the terms are; its
repository link is unchanged. The healthcare page says Formancy Health
0.1.0, a developer preview, is released.

**The Studio opens on the invoice, and its picker lists it first**
([0082](docs/decisions/0082-the-studio-opens-on-the-invoice-and-lists-it-first-and-the-corpus-keeps-its-order.md)).
It opened on the service inspection, a stress test of long text over two
pages, where the invoice shows on one page what a business sends: its
lines, VAT, the total and the Swiss QR-bill that pays it. Its problems
pane now opens on the warning that the bill pays SIX's example account;
the samples and the README's table keep the corpus's order.

**On Windows, the report server names a stored file inside the tenant's
directory with `/`, as it does on Linux and as
[0049](docs/decisions/0049-a-templates-draft-is-kept-by-the-report-server-one-per-tenant-saved-by-compare-and-swap.md)
states it.** `withinTenant` on `StoredRecordError` and
`StoreFileSystemError`, and the `file` the server logs of either, held
Windows' own separator, `templates\invoice\draft\1.json`, so an operator
searching a log for the path 0049 gives found nothing, and an embedder
reading the field read one form on Windows and another everywhere else.
The file system is still asked by the platform's own paths. The image
runs on Linux, where nothing changes.

**Report takes formancy 0.14.0.** The upstream `@formancy/*` packages
move from 0.12.0 to 0.14.0, exact, for what 0.12.0 was taken for:
`@formancy/code-style` for the lint and format rules; `@formancy/spec`
for report-spec's report hash and for report-forms, which reads a
formancy form; `@formancy/expressions` for report-core and
report-runtime; `@formancy/themes` for the Studio, the pages and the
getting-started guide's install lines. Report keeps to the newest
formancy, and 0.14.0's builder writes spec 6 for every new form, which
every reader on 0.13.0 or earlier refuses
([formancy.ai 0239](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0239-spec-6-freezes-with-the-property-it-opened-for.md)):
pinned at 0.12.0, report-forms could print no submission of a form
authored with it.

- **A spec 6 form is read, drafted and reviewed**
  ([0004](docs/decisions/0004-three-version-lines-each-refused-when-unknown.md),
  [0042](docs/decisions/0042-a-report-reads-a-formancy-forms-submissions-against-the-exact-version-that-collected-them-as-the-host-hands-them-over.md)),
  and spec 7 is the version refused. Spec 6 adds one property, `precision`
  on a time or a date and time
  ([formancy.ai 0238](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0238-a-time-or-an-instant-declares-its-precision.md)):
  every answer to such a field has seconds and that many digits after
  them. report-forms held every such answer to version 5's shape and
  would have refused each as `invalid-answer`; it now holds one to the
  shape at its field's width, `09:50:12.250` at precision 3, and a field
  without a precision to version 5's shape as before. A time of day
  still prints as stored, so a version that gives one a precision prints
  its seconds beside an earlier version's minutes; a date and time is an
  instant at any width. A version that gives a field the report reads a
  precision reviews as compatible, each version's answers read at its
  own width.
- **An expression compiles and evaluates as it did.**
  `@formancy/expressions` 0.13.0 adds a variable declared by member, a
  program's `calls` and `inexact`, and a check asked to be
  `reproducible`; 0.14.0 adds helpers for the strings a field is
  compared with. Each is new and optional, so a declaration by a whole
  name, which is all report-core writes, checks and binds as it did.
  report-core still splices members into flat variables and finds the
  clock, a double, a `/` and `matches()` by probing the compiler, the
  workarounds
  [0009](docs/decisions/0009-an-expression-is-checked-and-bound-member-by-member.md)
  said would go once upstream offered the API. Upstream now does; taking
  it would change what report-core says and where, so it is a change of
  its own.
- **A report's hash is the one it was.** `schemaHash`, `canonicalize`,
  `diffSchemas` and `modelDataPaths` are 0.12.0's code in the built
  package: `hash.test.ts`'s pinned digest held, and so did the site
  visit starter, which names its form version by that hash.
- **The lint and format rules are the ones they were.**
  `@formancy/code-style` 0.14.0's module differs from 0.12.0's in its
  header comment alone, its dependencies and peers the same, so
  `pnpm lint` and `pnpm format:check` give what they gave and nothing was
  reformatted.
- **The Studio and the pages look as they did.** `room.css` and
  `workbench.css` are 0.12.0's by SHA-256; 0.13.0 and 0.14.0 restyle
  formancy's four form themes, which nothing here imports. The README's
  pictures are not retaken.
- **No floor moved.** None of the four packages declares a Node engine,
  and code-style's peers are the TypeScript, ESLint and Prettier ranges
  0.12.0 named.
- **formancy is no longer exempt from pnpm's minimum release age**:
  0.14.0 was published on 2026-11-16, past the day the exemption stood
  in for.
- **A host that installs `@formancy/report-data-provider` still gets a
  second `@formancy/spec`**, 0.13.0 through Formancy Data 0.5.0 since the
  provider took it (below), until Data releases against 0.14.0.

**Report reads Formancy Data 0.5.0, and its server verifies tokens with
Data 0.5.0's verifier.** `@formancy/report-data-provider` moves from
`@formancy/data-client` 0.1.0 to exactly 0.5.0, and
`@formancy/report-server` from `@formancy/data-identity` 0.3.0 to exactly
0.5.0
([0016](docs/decisions/0016-the-data-provider-reads-formancy-data-0-1-0-best-effort.md),
[0047](docs/decisions/0047-report-server-verifies-the-hosts-token-with-formancy-datas-data-identity-0-3-0.md)).
Data has released 0.2.0 to 0.5.0 since, and from 0.4.0 its client and
server are one release: a 0.4.0 server refuses the list request the 0.1.0
client sends, which pages by offset, so a host on a current Data server
could not read its records through the provider.

- **A host that reads Formancy Data runs a Data 0.5.0 server.** The
  provider's 0.5.0 client takes an older server's answers as `unexpected`:
  a 0.3.0 server's form, menu and page of records, and a 0.4.0 server's
  form, which carries no `bulk`
  ([formancy.ai-data 0108](https://github.com/sharkysan/formancy.ai-data/blob/v0.5.0/docs/decisions/0108-a-forms-list-pages-after-the-last-row-it-showed-found-again-by-its-key.md),
  [0173](https://github.com/sharkysan/formancy.ai-data/blob/v0.5.0/docs/decisions/0173-chosen-records-are-deleted-each-on-its-own-with-one-answer-per-record.md)).
  Upgrade the Data server first, walking every *Upgrade from* section of
  [Data's changelog](https://github.com/sharkysan/formancy.ai-data/blob/v0.5.0/CHANGELOG.md) from the release it
  runs up to 0.5.0, then Report.
  The host moves its own `@formancy/data-client` to exactly 0.5.0 too,
  since it makes the client the provider reads through:
  `readReportData` takes 0.5.0's `DataClient`, and a host that declares
  0.1.0 installs two clients and hands the provider the wrong one.
- **The lines are read a page after a row, not at an offset.** Each page
  is asked for after the last row of the one before, which Data finds
  again by its key, so a line added or deleted before it between two pages
  no longer prints a line twice or skips one. A line whose place in the
  order changes between two pages, a sorted field edited, can still be
  skipped, or read again, which the provider refuses (below). When it is
  the line a page ended with, the next page moves with it, and every line
  between its old place and its new can be skipped or read again, as
  Data's 0108 says: more than an offset lost to one edit. The data is
  still labelled best-effort.
- **A new refusal: the line a page ended with deleted, or no longer one
  the person may read, before the next page.** Data then has nowhere to
  continue and refuses the page as `409 cursor-gone`. The provider hands
  that on as `refused`, with Data's status, code and sentence, and hands
  over nothing, as after any refusal; read the report again.
- **Two refusals of the provider's own, `unexpected-page` and
  `repeated-row`, in `PROVIDER_ERROR_CODES`.** A page of more lines than
  were asked for is refused rather than cut, since the next page continues
  after its last line and the lines past the cut would never be read; so
  is a page that ends on the line it was asked to continue after, which
  would read the same page until the cap. A line an earlier page held,
  which a line moving back in the order brings, or one deleted and created
  again under its key, is refused rather than printed and totalled twice,
  as Data's own export refuses one, but for two: a line Data names by no
  token, which nothing can compare, and a line whose key another
  application changed between two pages, which comes back under a new
  token; each of those prints twice. A line skipped by such a move is not
  seen.
- **The server refuses a token that is not exactly its compact form**
  ([formancy.ai-data 0101](https://github.com/sharkysan/formancy.ai-data/blob/v0.5.0/docs/decisions/0101-a-host-token-is-refused-unless-it-is-its-compact-form-exactly.md)).
  A signature with `=` after it, which verified until now, or a space in
  it, is the one 401, with `ERR_JWS_INVALID` in the log, as Data's own
  server has refused it since 0.4.0. A token jose signs, or one written
  with Node's `base64url`, is compact.
- **Forms Data publishes from 0.4.0 are formancy's spec 5**, and those
  published before stay spec 3; the provider reads either.
- **The licence is the one it was.** The `LICENSE.md` each 0.5.0 package
  ships is the Formancy Data Source-Available Licence Version 1.1, byte for
  byte the file 0.1.0 and 0.3.0 shipped; it was read again and admitted
  at 0.5.0, for the provider and the server each
  ([0006](docs/decisions/0006-dependencies-and-fonts-allow-public-source-and-licensed-production.md)).
  Running either in production still needs a Formancy Data production
  licence.
- **A second `@formancy/expressions` beside the second `@formancy/spec`.**
  data-core 0.5.0 pins `@formancy/expressions` 0.13.0 exactly, beside the
  0.14.0 the runtime takes; no object of one reaches the other in the
  provider.
- **Data's lookup pages do not reach the provider.** From 0.2.0 a Data
  lookup source answers a search with a page; the provider asks for the
  labels of the tokens it holds, which Data answers as it did.
- **Formancy Data is no longer exempt from pnpm's minimum release age**:
  0.5.0 was published on 2026-11-23, past the day the exemption stood in
  for, so no exemption remains.

**A table in a framed section prints the header it repeats above the
frame on the pages it continues on, as the renderer's documentation now
says**
([0011](docs/decisions/0011-report-render-pdf-draws-the-document-and-refuses-what-it-cannot.md)).
pdfmake 0.3.11 puts a header it repeats at the top of a page before the
frame around the table continues there, so on each later page the header
and the rule over it stand above the frame's top rule, the header outside
its sides and off its fill, while every row stands inside; a framed
section inside another starts each page after its first on the outer
frame's top rule. The renderer's README said a frame's blocks are laid
out inside it, tables included; it now names the exception, and tests
hold both as they stand until pdfmake adds a repeated header inside the
frames around it. Nothing prints otherwise than it did, and no starter
holds either.

**A new package, `@formancy/report-ai`, holds a model's turn, and asks a
model for nothing yet**
([0083](docs/decisions/0083-the-models-turn-is-held-in-report-ai-in-formancys-shapes-until-formancy-releases-one-other-products-may-brief.md)).
Report's first AI features -- a report's missing words proposed by a model
and reviewed word by word, then more -- need what formancy's builders
have: ask a model, read the JSON object it wrote, ask again with the
latest complaint, let a person stop the run, let the model decline, and
let a person carry the turn by hand where no model may be called.
formancy does not export that turn, and types it with its own three
requests, so Report holds it in formancy's shapes and names --
`askChecked`, `createStop`, `readAnswer`, `declinedAnswer`,
`ModelBusyError`, `createRelay` and `relayMessage`, `AuthoringPrompt`
as `ModelPrompt` -- generic over the kind, until formancy releases one
other products may brief; then the copy is deleted for it. A test holds
it to formancy 0.14.0's released turn, its types, its runs and its relay,
through `@formancy/builder-core` 0.14.0, which that suite alone
installs, and the README's table of what Report is tested with names it.
`REQUEST_KINDS` is empty, so the start page's "No changes proposed by an
AI" still holds, and is now held to that list rather than to no package
being named `report-ai`. The package depends on `@formancy/spec` 0.14.0
alone, for the decline's key; no framework, no DOM, no Node, no network.

</details>

## 0.3.0 — 2026-11-23

**In short.** The third release, still a developer preview: for evaluating
Formancy Report and building against it. The report format is still version
"0", the draft, so a report written now is not promised to be read by a
later release
([0004](docs/decisions/0004-three-version-lines-each-refused-when-unknown.md)).
What you can do now that you could not with 0.2.0:

- **Write a report as a Word file.** The new
  `@formancy/report-render-docx` writes the same report a PDF is drawn
  from as a `.docx`: its tables, their header row marked to repeat on
  every page, its header and footer, page numbers, pictures, QR codes,
  charts and a QR-bill's slip. Word lays out the lines and pages, and no
  automated test opens the file in Word
  ([0068](docs/decisions/0068-a-report-is-written-as-a-word-file-by-a-writer-of-its-own-and-what-belongs-to-its-pdf-is-refused.md)).
- **Hand a person an e-invoice as a Word file.** It is written as a copy
  that says on every page that it is not the invoice; the invoice stays
  the PDF/A-3b or the XML
  ([0077](docs/decisions/0077-a-report-that-carries-an-e-invoice-is-written-into-a-word-file-as-the-copy-the-runtime-labels-on-every-page.md)).
- **Send an XRechnung 3.0**, the e-invoice German public buyers ask for,
  beside Factur-X: your application takes its XML and sends it, and its
  PDF is a copy that says so
  ([0038](docs/decisions/0038-a-reports-e-invoice-may-be-an-xrechnung-3-0-whose-xml-a-host-takes-and-whose-pdf-is-its-labelled-copy.md)).
- **Draw bar, line and pie charts** of a report's rows, each total worked
  out as a table's total is, in the PDF and in the Word file. The builders
  do not offer a chart yet: you add one in the report's definition
  ([0052](docs/decisions/0052-a-report-draws-a-bar-line-or-pie-chart-of-its-detail-rows-each-series-a-total-of-one-field-per-category.md)).
- **Print one template in several languages.** Write its words once for
  each language, and name the language when you render. A word missing in
  that language stops the render rather than printing another language
  ([0063](docs/decisions/0063-a-reports-own-words-are-written-in-each-language-it-declares-and-a-render-names-the-one-it-prints-in.md)).
- **Use your own fonts** for a report's sans, serif and mono text:
  TrueType fonts your application approves. Latin, Greek and Cyrillic
  print; any other script is refused
  ([0043](docs/decisions/0043-a-report-maps-its-font-tokens-to-fonts-the-host-approved-pinned-by-digest-and-the-renderer-embeds-them.md)).
- **Archive a report as PDF/A-2b**: the final render of any report that
  is not an e-invoice
  ([0057](docs/decisions/0057-a-report-that-is-no-e-invoice-is-drawn-as-a-pdf-a-2b-where-the-host-asks-for-one.md)).
- **Lay out more:** several tables over the same rows, each printing and
  totalling only the rows it selects; a group's heading kept on the page
  with its first rows; a first page with a header of its own, or none;
  subscript and superscript text; and no empty header row over a table
  whose column titles are all blank
  ([0062](docs/decisions/0062-a-report-holds-several-tables-over-its-detail-rows-each-printing-and-totalling-the-rows-its-condition-selects.md),
  [0059](docs/decisions/0059-a-group-header-is-kept-on-its-page-with-as-many-of-its-groups-first-rows-as-the-report-states-or-as-fit.md),
  [0060](docs/decisions/0060-a-reports-first-page-may-print-a-header-of-its-own-or-none-in-place-of-the-page-header.md),
  [0061](docs/decisions/0061-a-paragraphs-run-may-be-set-below-or-above-the-line-in-any-character-its-face-draws-and-prints-only-beside-a-run-on-the-line.md),
  [0078](docs/decisions/0078-a-table-whose-every-column-title-prints-nothing-has-no-header-row.md)).
- **Edit a QR-bill and an e-invoice in the builders**, field by field, in
  React and in Angular alike
  ([0039](docs/decisions/0039-a-person-selects-a-reports-qr-bill-and-edits-it-field-by-field-in-either-builder.md),
  [0044](docs/decisions/0044-a-person-edits-a-reports-e-invoice-in-either-builder-one-term-a-field-in-groups.md)).
- **Print a formancy form's submissions.** The new `@formancy/report-forms`
  reads each submission against the form version that collected it,
  starts a report from a form, and, when the form changes, holds back the
  submissions a report can no longer print until you decide how
  ([0042](docs/decisions/0042-a-report-reads-a-formancy-forms-submissions-against-the-exact-version-that-collected-them-as-the-host-hands-them-over.md),
  [0045](docs/decisions/0045-a-report-generated-from-a-formancy-form-is-a-deterministic-first-draft-and-what-it-left-out-is-listed.md),
  [0048](docs/decisions/0048-a-form-version-that-removes-moves-or-retypes-a-field-a-report-reads-blocks-that-reports-submissions-of-it-until-reviewed-anything-else-prints.md)).
- **Keep template drafts on a server.** The new `@formancy/report-server`,
  with `@formancy/report-server-core` and `@formancy/report-client`,
  checks your application's token itself and keeps each tenant's drafts
  and images; a save from an outdated draft is refused, and nothing is
  overwritten. It renders nothing yet, no server image is published, and
  running it in production needs a Formancy Data licence too, for Data's
  token checker it uses
  ([0046](docs/decisions/0046-report-has-a-server-of-its-own-over-the-hosts-verified-identity.md),
  [0047](docs/decisions/0047-report-server-verifies-the-hosts-token-with-formancy-datas-data-identity-0-3-0.md),
  [0049](docs/decisions/0049-a-templates-draft-is-kept-by-the-report-server-one-per-tenant-saved-by-compare-and-swap.md)).
- **Read a PDF within limits.** The new `@formancy/report-documents` reads
  a PDF whole, or refuses it; nothing uses it yet
  ([0054](docs/decisions/0054-a-pdf-is-read-by-one-reader-of-its-own-which-refuses-what-it-cannot-bound.md)).
- **Start from more examples.** Seven new starters, twelve in all: the
  e-invoice as Factur-X and as XRechnung, a site visit made from a form,
  an order confirmation, a product data sheet, a payment reminder and a
  monthly sales report. [`samples/`](samples/README.md) holds every
  starter's PDF and Word file
  ([0079](docs/decisions/0079-every-starters-pdf-and-word-file-are-committed-as-samples-held-to-the-build-and-the-readme-draws-every-package-in-a-sketch.md)).
- **When you upgrade.** The upstream `@formancy/*` packages move from
  0.6.0 to exactly 0.12.0. A resolved table may now have no header row, so
  code that reads one must handle a table without it. The PDF renderer
  now installs Apache ECharts and zrender 6.1.0, loaded only for a report
  with a chart, and pins PDFKit at exactly 0.19.1.
- **Not in this release:** render jobs on a server of Report's own, a
  consistent read from Formancy Data, a published PDF viewer, changes
  proposed by an AI, Excel, CSV or HTML, barcodes other than QR codes, and
  scripts other than Latin, Greek and Cyrillic. The
  [roadmap](docs/roadmap.md) says what comes next.

<details>
<summary>Everything that changed in 0.3.0, with the reasons</summary>

**A release's notes on GitHub are its changelog section's summary, which
links the whole section**
([0080](docs/decisions/0080-a-release-body-carries-its-sections-summary-and-links-the-whole-section-where-the-section-folds-its-detail.md)).
0.3.0's entries came to 170,841 characters, and a GitHub release body
holds 125,000, so the release would have failed in its report job after
every gate had passed, while CI, which only measures the body, stayed
green. A section may now open with a short summary and fold its detail
into a `<details>` block, as this one does: the release body carries the
summary and one line linking the whole section in CHANGELOG.md at the
tag. A section that folds nothing is released whole, as 0.1.0's and
0.2.0's were, and `pnpm test:repo` fails while the newest release's body
does not fit.

**Download every starter as a PDF and a Word file, and a shorter README**
([0079](docs/decisions/0079-every-starters-pdf-and-word-file-are-committed-as-samples-held-to-the-build-and-the-readme-draws-every-package-in-a-sketch.md)).
[`samples/`](samples/README.md) holds each starter's PDF and Word file, and the XML of
both e-invoices, as the current build writes them. The README is shorter,
with new pictures of the Studio and a drawn sketch of the packages, and
every starter's page moved to [`docs/starters.md`](docs/starters.md).

**A table whose every column title prints nothing has no header row**
([0078](docs/decisions/0078-a-table-whose-every-column-title-prints-nothing-has-no-header-row.md)).
A template may use one table for blocks of different kinds, each under a
group header that names its columns, and leave the table's own titles
empty. Such a table printed a band of nothing above its rows, a line tall
with the table's one black rule under it, repeated on every page, and its
Word file marked a row of nothing as the one Word repeats. It was asked
that the band go.
- **What a host notices.** A table every column of which a render shows
  is titled with nothing, or with white space alone, prints no header row
  in the PDF and in the Word file: its first row stands under its top
  rule, where a header's would, on every page it reaches, and its header
  style prints nowhere. Nothing else printed otherwise: every corpus
  fixture, malformed document and image kind, and every starter and
  sample, in each language, final, preview and an e-invoice's copy, made
  the same PDF and the same Word file, or the same refusal, as before, and
  the e-invoice gate's PDFs and XML the ones it recorded.
- **What an integrator notices.** The resolved document's `Table.header`
  is optional, absent for such a table, and its `headerStyle` with it:
  code that reads `table.header` no longer type-checks until it handles
  `undefined`, and a host or an engine of its own reading the resolved
  document must take a table without one. The format is unchanged; a
  title is read as printing nothing where `trim` leaves nothing of it, as
  every engine reads a cell, and the runtime decides it once, from the
  columns a render shows.
- **How the PDF keeps its rows.** pdfmake keeps a table's first rows on a
  page only with a header row, so the renderer hands it such a table under
  a header row of no height, which the renderer's pin of pdfmake holds to
  taking no room: the table's first group header still moves to the next
  page with its first rows, and its breaks are planned as every table's.
- **In a framed section** such a table is still refused as a Word file,
  now for what is not known of it, whether Word breaks a table inside a
  cell across pages, and no longer for a header row it does not have.

**A report that carries an e-invoice is written into a Word file, as a
labelled copy**
([0077](docs/decisions/0077-a-report-that-carries-an-e-invoice-is-written-into-a-word-file-as-the-copy-the-runtime-labels-on-every-page.md)).
The Word writer refused every report that is an e-invoice, since the
invoice is the PDF/A-3b that embeds its XML or the XML a host sends, and
a Word file is neither. It was asked that a Word file hold the
e-invoice too, and, asked how, the person who decides chose a labelled
copy; this is the last of four changes. No PDF and no XML changed, and
nothing depends on anything new.
- **What a host notices.** `resolveReport` takes one option more,
  `eInvoice: 'copy'`. A final render resolved with it is the invoice's
  page with a label at the top of every header and no `eInvoice`, and
  `renderDocx` writes it. The render without the option is the invoice
  as it was, and `renderDocx` still throws `unsupported` naming
  `eInvoice` for it, in other words than before: they now say to ask
  for the copy. So a host resolves an e-invoice twice, once for the
  invoice it keeps and sends and once for the Word file. The option
  says nothing of a report that carries no e-invoice. An XRechnung's
  final render with its XML taken off, which says on every page that
  "this PDF" is not the invoice and which the writer wrote until now, is
  refused, naming the header that opens with that label.
- **What the label says, and in which language.** That the page is a
  copy, what the invoice is -- the PDF that embeds its XML, of a
  Factur-X, or its XML, of an XRechnung -- and that this document is not
  the invoice. In the language the render prints in, which is new for a
  label of the runtime's: German, English, Spanish, French, Italian and
  Dutch are written, the last four read by no native speaker. A copy in
  any other language is refused, `no-e-invoice-copy`, never labelled in
  English: the label is the one thing that says what the file is.
- **Every page.** The label opens the page header and page 1's own
  header, and the writer writes it once more as the header of a
  QR-bill's slip's page, which 0075 leaves empty for every other report.
  A document labelled on some headers only, or in white or at one
  point, is refused.
- **No XML in the file.** The copy carries none, so the writer has none
  to embed: the e-invoice is still the Factur-X PDF, or the XRechnung's
  XML, from the render without the option. In the Studio, with Final on,
  Download Word of an e-invoice gives the copy, and Download PDF and
  Download XML beside it the invoice, as before.
- **A preview is still refused**, by the runtime as a copy and by the
  writer for its label: it writes no XML to be a copy of, and without
  its label it is a sample that passes for the report.
- **What it costs.** A person may change a copy in Word, its label and
  its totals among it, and nothing ties the file to the XML afterwards;
  that is why it says on every page what it is. The file says it only
  of a document the runtime resolved as a copy: a Factur-X's final
  render whose XML a host takes off has no label and is written as any
  report. The file's title is the invoice's, so Word's File > Info
  names the copy as the invoice. The PDF renderer refuses a copy asked
  for as a PDF/A-2b, as it refuses a preview, whichever header carries
  its label. A new runtime
  error code, `no-e-invoice-copy`, and a manifest that says
  `eInvoice: 'copy'` of a copy.
- **Opened in Word once, by hand.** The files are read back by a reader
  that is not their writer and held to the runtime's label. On 20
  November 2026 every copy the writer writes of the e-invoice samples,
  both starters among them, and of the e-invoice starter labelled in
  the other five languages and given a QR-bill's slip, was opened in
  Word, beside the PDF of the same copy where the PDF draws one and a
  list of what it should show, and found fine: the red label at the
  top of every page, page 1 and a slip's page among them. Nothing more
  of what Word did was written down, and no test opens one.

**A QR-bill's slip is written into a Word file, on a page of its own**
([0075](docs/decisions/0075-a-qr-bills-slip-is-written-into-a-word-file-on-a-page-of-its-own-and-every-line-of-it-is-shown-to-fit.md)).
The Word writer refused every report paid by a QR-bill, since SIX fixes
the slip to the foot of the last page and a Word file's pages are Word's.
It was asked that a Word file hold the slip, and, asked where, the person
who decides chose a page of its own at the end of the file; this is the
third of four changes. No PDF changed, and the writer depends on nothing
new.
- **What a host notices.** `renderDocx` writes a report with a payment
  part where it threw `unsupported` naming it: the invoice, its samples
  and the payment reminder have a Word file, in each language, and the
  Studio's Preview offers it. The file is a page longer than the PDF
  wherever the PDF's slip shares the last page, and a page count the
  report prints counts the slip's page.
- **The slip's page.** The file's last section: A4 upright, with no
  margin at its sides and foot, the slip 192 mm down, where SIX puts it,
  and above its top line the instruction to separate, in the render's
  language. It prints neither the report's page header nor its footer.
  The lines it is cut along are borders, and the line between the receipt
  and the payment part bears no scissors, which the PDF draws.
- **No line Word may cut.** The slip is a table whose every line is of an
  exact height, so that each section stands where SIX puts it, and whose
  rows are of a least height, never an exact one, which would cut what
  does not fit. No line is shorter than its face's own, which would cut
  ink: the payment part's values stand 11.2 pt apart, where SIX's pitch
  and the PDF's is 11, so a value stands 0.2 pt lower than the PDF's for
  every value line above it, 2.6 pt at the foot of the longest bill. The writer breaks every value into its lines itself and
  holds each to the width of its place, by the widths of the slip's
  face, and each part's information to the height of its section. A bill
  whose lines do not fit is refused, as `content-too-large`, never cut
  and never set smaller.
- **Arial, with Liberation Sans as its other name.** The slip names
  Arial, one of the faces SIX admits, and the font table gives Liberation
  Sans, the face the PDF prints the slip in and of the same widths, as
  its other name. The file embeds no face: a reader with neither sets the
  slip in a face of its own choosing, in which a line may break and move
  what stands under it. An EPC QR code's caption (0074) is listed the
  same way.
- **The Swiss QR Code is a picture**, 46 mm a side, in whole pixels a
  module at 600 to the inch or more, with the Swiss cross in its pixels;
  what ZXing reads in it is the payload the PDF's code says, byte for
  byte.
- **What is refused.** A bill no engine draws, in the words the PDF
  renderer refuses it in, a report on another paper than A4 upright among
  them: the rule now stands in `@formancy/report-runtime`
  (`checkQrBill`), below both engines, with where each part of the slip
  stands (`SLIP_RECEIPT`, `SLIP_PAYMENT_PART` and the constants beside
  them), moved from the renderer line for line. And by the writer alone:
  a character SIX does not allow a bill, as `unsupported`, since it has
  no width to show a line to fit by, and a heading or an amount wider
  than its place. An e-invoice and a labelled preview are refused as
  before, an e-invoice paid by a QR-bill as the e-invoice it is. One
  sentence changed: a payment part of a kind nobody knows is one "a
  report does not know", where the PDF renderer said "the renderer".
- **A value may break elsewhere than in the PDF** where it has a place
  to break that is neither a space nor a hyphen, and billing information
  wider than its line is filled line by line, where the PDF prints `//`
  on a line of its own.
- **The test support reads a file of two sections.** The corpus's
  `readDocx` gives the slip's page apart (`Docx.slip`), a paragraph's
  distance from the right and a family's other name; `verifyDocx` holds a
  slip to SIX's numbers, and `readSlipCode` reads its code. The bills the
  renderer's tests drew are the corpus's now (`BILL_EXAMPLES`), with one
  whose every value is as long as SIX allows.
- **Opened in Word once, by hand.** The files are read back by a reader
  that is not their writer and held to SIX's numbers. On 20 November
  2026 every file with a slip the writer writes of the starters, the
  samples and the tests' bills was opened in Word, each beside its PDF
  and a list of what it should show, and found fine: the slip alone on
  the last page, at its foot, and its Swiss QR Code readable. Nothing
  more of what Word did was written down, and no test opens one.

**A chart is written into a Word file, as Word's own chart**
([0076](docs/decisions/0076-a-chart-is-written-into-a-word-file-as-words-own-chart-from-the-runtimes-block-and-no-workbook.md)).
The Word writer refused every report with a chart, since ECharts lays a
chart out and only the PDF renderer may depend on it. It was asked that a
Word file hold a report's chart as a chart Word draws, not as a picture
of the PDF's; this is the second of four changes.
No PDF changed, and the writer depends on nothing new.
- **What a host notices.** `renderDocx` writes a report with a chart
  where it threw `unsupported` naming the chart: the sales report has a
  Word file, and the Studio's Preview offers it. A chart with something
  to draw is a part of the file, `word/charts/chartN.xml`, which the body
  draws inline in exactly the chart's box; one with nothing to draw is
  its title and its empty text in a cell at least as tall as its box.
- **No workbook.** The chart's data are literals in its own part. The
  file holds no embedded workbook, and the part has no relationship and
  names no cell, so that a written file still holds no object and leads
  nowhere. The cost is that "Edit Data" in Word has nothing to open: a
  person restyles the chart and changes its title, and rebuilds it to
  change its numbers.
- **The report's digits and the runtime's words.** Each value is written
  as the digits the runtime resolved, never through a JavaScript number,
  and the value axis is the report's ticks, its ends and its step all
  stated, so that Word scales nothing itself. The title, the axes'
  titles, the categories, the legend and each value's label are the
  runtime's text; a pie's shares stand in its legend's entries as the
  runtime rounded them. Word reads the numbers as doubles to draw.
- **The value axis's labels are Word's.** DrawingML has no place for a
  tick's own text, so Word writes each label from the number: at the
  places the ticks print, thousands grouped where the PDF groups them,
  in the reader's own separators and with no currency or unit, where
  the PDF prints the runtime's text. Give the axis a title that says the
  currency or the unit, or label the values.
- **Where a word stands is Word's**, as lines and pages are. The PDF
  refuses a chart whose words would meet or whose bars would be too thin
  in ECharts' layout; the writer writes those charts, and what Word makes
  of them was looked at once, by hand, and is held by no test. A bar
  chart's category axis is drawn at zero in the Word file and at the
  plot's foot in the PDF.
- **What is refused.** A chart in a page region, as the PDF refuses it; a
  chart's block no engine prints, by the PDF renderer's code, naming the
  chart; and past the file's bounds, as `content-too-large`: more than
  `MAX_DOCX_CHARTS` charts, 64, more than `MAX_DOCX_CHART_POINTS` points
  between them, 25,600, which sixteen of the largest chart the runtime
  resolves hold, and a number written in more than
  `MAX_DOCX_CHART_DIGITS` characters, 330, which no runtime resolves.
  The PDF bounds a render's charts otherwise, so a report of very many
  charts may print as one and not as the other.
- **`@formancy/report-runtime` hands on `MAX_SCALE`**, report-spec's
  bound on a decimal's places, beside `MAX_FORMATTED_DIGITS`.
- **Opened in Word once, by hand.** The files are read back by a reader
  that is not their writer and held to the report. On 20 November 2026
  every chart file the writer writes of the corpus and the sales report
  was opened in Word, each beside its PDF and a list of what it should
  show, and found fine: the charts in their place, their values, colours
  and order as the PDF's, and the sales report's value axis grouped,
  `20’000.00` on Swiss settings. Nothing more of what Word did was
  written down, and no test opens one.

**A heading kept with a table that runs past its page stays on its page**
([0011](docs/decisions/0011-report-render-pdf-draws-the-document-and-refuses-what-it-cannot.md)).
A heading kept with the next block moved to the next page with any table
too long for the rest of its page, however much room its page had left,
leaving that page empty under the line before it; a run of two headings
moved one at a time, the first left alone on a page. Under one line at the
top of a page, a heading over a table of 120 rows printed on page 2, and
with a run of two headings the document took five pages where three hold
it. pdfmake writes the page each repetition of a table's column header
stands on into the header's cells, and the heading was kept with the
header's first cell, so the table read as starting on the last page it
reached. 0064 found it and left it for a change of its own.
- **A heading is kept with the table's first row under its header**, and
  with its header only where no row prints. A table whose rows print
  nothing still takes its heading to the next page where it runs past its
  page; nothing is lost, and the renderer's test holds it as it stands.
- **What else a PDF shows of it.** A heading kept with a table names its
  destination in the PDF, `kept-N`, at the table's first row, a row below
  its header. Rendered on the build before and after, every starter and
  sample in each language, final and preview, every corpus fixture but
  the new one below, and the e-invoice gate's PDFs print what they did;
  22 of them, the site visit's, the order confirmation's and the payment
  reminder's among them, differ in that destination's place alone, and
  the rest are byte for byte the same.
- **The corpus holds it**: `kept-heading` (`KEPT_HEADING_FIXTURES`), a
  heading under one line and a run of two, each over a table longer than
  any plausible page, and `Expectation.onOnePage`, lines a fixture places
  on one page though no block keeps them: the lines any engine that keeps
  a heading with the next block must print on one page, which the
  corpus's checks hold. The renderer answers to it; the trial's pdfmake
  adapter, which keeps a heading with a table's header, fails it as the
  renderer did.
- **The starters are as they were.** The order confirmation's goods
  heading, the payment reminder's overdue invoices' heading and the sales
  report's heading over its lines, left unkept while the defect stood,
  stand where page 1's body starts, near its top and under the charts,
  where kept or not each prints the same, every stream of each PDF the
  same (0064, 0066, 0067).

**A QR code and an EPC QR code are written into a Word file, and what
refuses a code is decided once, below both engines**
([0074](docs/decisions/0074-a-qr-code-and-an-epc-qr-code-are-written-into-a-word-file-and-what-refuses-a-code-stands-below-both-engines.md)).
The Word writer refused every report with a code, since what a code is
refused by was decided in the PDF renderer and a second writer would
have decided it a second time. It was asked that a Word file hold what a
report prints of its codes, its slip, its chart and its e-invoice; this
is the first of four changes, and the codes.
No PDF is meant to change, and none was seen to: on 18 November 2026
the PDF of every starter, sample and fixture, 108 of them, was rendered
on the build before and after and compared by its SHA-256, once, by
hand, each the same. What holds it from here is what held the PDFs
before: the renderer's suites of codes, not a line of them changed, the
pictures' check, and the browser gate's drawings of each Download PDF.
- **`@formancy/report-runtime` holds the rule.** `qrSymbol(code, width)`
  and `epcSymbol(code, width)` give a code's symbol where it stands so
  wide, or throw the `RenderRefusal` an engine refuses with, and
  `swissSymbol(payload)` a QR-bill's; with them `QR_QUIET_ZONE`,
  `QR_MIN_MODULE`, `QR_MAX_CHARACTERS`, `SWISS_QR_MAX_CHARACTERS`,
  `qrSymbolVersion` and the type `QrSymbol`. They are the PDF renderer's
  own code, moved line for line, with the two refusals of a code's
  square. The resolved document is as it was, and resolving a report
  calls none of them.
- **`uqr` moves with it.** 0.1.3, MIT, at the same exact version, is now
  a production dependency of `@formancy/report-runtime` and no longer of
  `@formancy/report-render-pdf`: an installation that has the runtime has
  the encoder, and one package pins it.
- **One refusal's sentence changed.** An EPC QR code with a caption no
  engine knows was refused as one "which the renderer does not know" and
  is now one "which a report does not know", since the Word writer says
  it too. Its code and its subject, and every other refusal of a code,
  are word for word what they were.
- **The Word writer draws both codes**, as a picture of the symbol the
  PDF draws, in a paragraph of its own exactly the code's size: a PNG it
  makes, black on white, whole pixels a module, its quiet zone inside it,
  600 pixels to the inch at the code's size, or as many pixels a module
  as 2,400 a side hold where the code is wider than 3.7 to 4 inches, by
  its version, the same bytes for the same symbol in Node and in a
  browser. An
  EPC QR code in Austria's frame is a table of one row, at least the
  frame's height: its picture in a cell the frame's line borders on each
  side, and beside it, outside the line, "Zahlen mit Code", turned to
  read from bottom to top. A code the PDF refuses is refused by the
  writer in the same words.
- **What is Word's, and not the PDF's.** A code is a raster, where the
  PDF draws vectors. Austria's frame has square corners and a whole
  right line with the caption beside it, outside the frame, where the
  PDF rounds the corners by two modules and runs the line along the
  words, broken around them; and the caption is named in Arial, the
  PSA's own, where the PDF prints Liberation Sans.
- **Austria's frame as Word showed it.** Written first as a table
  bordered around the picture and the caption, its row of an exact
  height, the sample from Austria opened in Word without its frame's
  right line, at the table's edge, and with the white under its code
  cut. The frame is now written as the variant of it approved in Word on
  20 November 2026: the line around the picture's cell, the caption
  beside it, and the row at least its height, so that Word grows the row
  to what its cells hold. Every file with a code was then opened in
  Word once, by hand, on 20 November 2026, and found fine; no test
  opens one.
- **Two bounds more**, exported: `MAX_DOCX_CODES`, 64 codes a file,
  counted as often as a code stands, and
  `MAX_DOCX_CODE_MODULES`, the modules their symbols may have between
  them, what sixteen of the largest symbol hold. A report past either is
  refused as a Word file, as `content-too-large`, and prints as a PDF.
- **The euro invoice has a Word file**, and so have its samples from six
  more countries and any report whose only reason for none was a code:
  the Studio offers Download Word for them. A report paid by a QR-bill,
  an e-invoice and a report with a chart are refused as before, each
  until its own change.
- **The test support reads a code from the file.** The corpus's
  `verifyDocx` now returns a promise: it reads each code's picture back
  with a PNG reader of its own and has ZXing decode it, as a PDF's code
  is decoded from its page. `readDocxCodes` reads a file's codes for a
  test, `CODE_FIXTURES` are the documents both engines draw, and
  `MALFORMED` holds each way a code is refused. A derived expectation no
  longer takes for a key a row's first cell that the report's own words
  print again, and takes the caption of a framed EPC QR code in a page
  region for a line of that region, where a PDF's checks read it as a
  line of the body. And `readCodes` now refuses a code ZXing reads only
  mirrored, turned or with dark and light exchanged, in a PDF's page as
  in a Word file's picture: it handed such a code on as the code it
  read, and a symbol drawn with its rows as its columns would have
  passed every test of what it says.

**A report is written as a Word file, beside its PDF, by a writer of its
own**
([0068](docs/decisions/0068-a-report-is-written-as-a-word-file-by-a-writer-of-its-own-and-what-belongs-to-its-pdf-is-refused.md)).
A person who is handed a report and has to go on writing in it -- a remark
under a table, a paragraph before it is sent -- had a PDF, which is not
written in. The roadmap had Word after Excel; it was asked for first.
Every report prints the PDF it printed: no PDF's bytes, no recorded digest
and no picture of a page changed.
- **`@formancy/report-render-docx`**, a new package beside the PDF
  renderer: `renderDocx(document)` takes the document `resolveReport`
  returns and gives a `.docx`'s bytes, or throws the runtime's
  `RenderRefusal` and gives nothing. Synchronous, in Node and in a
  browser, with no option: it counts no page, so it takes no page limit.
  It writes WordprocessingML itself and zips it with `fflate`, pinned at
  exactly 0.8.3, MIT, and inflates a PNG's image data, to check it, with
  `pako`, pinned at exactly 3.0.2, MIT and Zlib, which report-documents
  inflates with already: two new production dependencies of this package
  alone. pako beside fflate, and not fflate's own inflater, since the PDF
  renderer inflates a PNG with the platform's decompressor, zlib under
  Node, pako is zlib's inflate, and fflate inflates data zlib refuses.
  The `docx` package lost: it stamps the file with the clock, with no
  option to pass a date.
- **The same document is the same bytes.** Every entry of the zip is
  dated 1 January 1980 and the creation date is the document's, so a host
  can store a file by its digest. Held in a Node process and in four
  more, two under other time zones and two that set their zone once the
  writer has loaded, and in Chromium against Node by the Studio's gate.
- **What the file says.** Every word and every table's cells; a table as
  a Word table, its header row marked as the one to repeat and the rows
  the PDF keeps on a page marked as kept; the page header and footer as
  Word's, page 1's own header as Word's different first page; a page's
  number and count as `PAGE` and `NUMPAGES` fields; a run set off the
  line as Word's subscript or superscript; a picture as the asset's very
  bytes, an SVG through `svgBlip` over one grey pixel for a reader that
  draws none. Every string goes through one escaping module whose markup
  is a type of its own, so nothing a report or its data carries becomes
  an element, a field or a relationship.
- **What is Word's.** Where a line and a page break, how many pages there
  are, whether Word repeats and keeps what is marked, and the face where
  the reader lacks the family: fonts are named, by a mapped face's own
  family, and never embedded, and the renderer's Roboto is on few
  machines. The file is not the PDF in another container.
- **What it refuses, whole**, each with a code and a sentence that says
  what to do: a QR-bill's slip, an e-invoice of either kind, a chart, a
  QR code and an EPC QR code, which belong to the PDF, and a preview the
  runtime labelled, whose label a Word file would hold as a paragraph a
  person deletes; a JPEG its Exif block turns, a CMYK JPEG, an SVG that
  covers a box of other proportions than its own, and a table or a page
  break in a section with a border, a fill or padding, until somebody has
  seen what Word does with each; a rectangle, a column, a framed section
  or a picture so small that it rounds to none of the unit Word states it
  in; a creation date that states no zone, which is another moment on
  another machine, and would be another file there, or a day no calendar
  has, which the platform reads as the date after it; a font whose
  family is more than 31 characters, which is what Word reads of a
  font's name; and a file past 70,000 paragraphs, a table's cell being
  one and a rectangle and a section's frame counting two, 4,000,000
  characters, 140,000 runs, a line ending in a text counting one, 1,024
  pictures, two assets' worth of their bytes, counted before any is
  read, or the image data the PDF renderer holds a render to, two of
  the largest PNG an asset may be, counted before any is inflated:
  measured where the bounds are written. The paragraphs' bound is under
  the 100,000 detail rows the runtime reads, so a report of 70,000 rows
  in one column, or of 10,000 in seven, prints as a PDF alone: with one
  character past U+00FF in its text, a euro sign, V8 holds a file's text
  two bytes a character while it is built, and a table of 100,000 cells
  took up to 1,514 MB of memory where the bounds are set to stay under
  1,319; at 70,000 the most that was found is 1,272. So the invoices,
  the payment reminder and the sales report have no Word file, and a host
  whose reports carry a code or a chart cannot export them. It never
  writes a file without what the report prints.
- **What both engines refuse, they refuse alike.** A document no engine
  prints is refused by the writer with the PDF renderer's code and
  subject, and one wrong in several places for the place the renderer
  refuses it for. A PNG's image data is held, as the renderer holds it,
  to being one whole zlib stream, read as zlib reads one: a block zlib
  refuses, a checksum that does not sum and a byte after its end are each
  refused, so a PNG damaged where only one of those shows it is not
  embedded as it is. Held on a PNG for each way that was looked for, in
  the corpus's list of documents no engine prints; that the two
  decompressors agree on every other stream is pako's claim, as a port
  of zlib. And a text that ends in a line ending prints no line for it,
  as the PDF prints none: the lines are counted on the PDF, and the file
  states as many.
- **Word has opened the files once, by hand.** The files of the six
  starters that export and of the corpus's fixtures were opened in Word
  before this merged and found fine; nothing more of what Word did with
  them was written down. In the tests they are read back by a reader of
  the corpus's own, which is not the writer and not Word, and 39 of them
  were validated against ISO/IEC 29500-4:2016's schema once, by hand; no
  gate repeats either, and none opens Word. `RELEASING.md` asks a person
  to open them in Word for every release.
- **The Studio offers it.** The Preview's **Download Word**, after
  Download PDF, gives the Word file of the render on the paper, under the
  starter's id. Where the writer refuses the report there is no link, and
  a note says why: "No Word file: " and the writer's sentence. The demo is
  `main`'s, so the files reach the public at the merge, not at a release.
  The README's pictures are taken again, their Preview holding the link.
- **report-spec says two things more**, which the runtime hands on:
  `imageHeader` says how a JPEG's first Exif block turns or mirrors it,
  `JpegHeader.orientation`, 2 to 8, and a font's names hold the family of
  name ID 1 beside a typographic one, `FontNames.legacyFamily`, the name
  Word lists a face under. Each is absent wherever it would say nothing,
  so what a reader of either got before, it gets now.
- **The start page's absence is read again.** "No print format but PDF"
  is "No Excel, CSV or HTML", in its four languages, true of 0.2.0 and of
  `main` alike; its guard now fails on a third renderer published.
- **`SECURITY.md` names Word files in its scope.** Word acts on what a
  file holds when it opens one, so a string of a report or its data
  written as markup, a field other than a page's number and count, a
  relationship to an address, and a Word file written without what
  belongs to the PDF are each a report we want; where Word breaks a line
  or a page otherwise than the PDF does is not one.
- **The roadmap** loses Word, which lands here and before Excel, keeps
  HTML after Excel, and names what a Word file refuses and a later record
  may lift, and a gate that judges the file by ECMA-376's schemas.

**A starter draws charts: a monthly sales report whose bar chart and pie
print the totals its table prints**
([0067](docs/decisions/0067-a-monthly-sales-report-is-a-starter-whose-bar-chart-and-pie-print-the-totals-its-table-prints.md)).
A report has held a bar, line or pie chart since 0052, and the renderer
draws one since 0058, but no starter held one: the Studio never showed a
chart, the README pictured none, and that a chart and the table beside it
print the same total was held of the runtime's blocks, never on a page a
person reads. Every existing starter is unchanged.
- **The sales report**, `SALES_REPORT`, the firm's sales of November 2026
  in Swiss German: 42 lines in four product lines and five regions, two
  of them credit notes; a bar chart of each product line's sales and a
  pie of each region's share side by side, every value to the centime;
  and under them one table of every line, grouped by the bar chart's
  category, each group closed by its total and the table by the month's.
  Each bar's label prints the digits its group's total prints, and each
  entry of the pie's legend its region's total and its share, rounded
  once. The firm's letterhead stands in page 1's own header, and a running
  header with the month from page 2.
- **Proved on the PDF**: report-render-pdf's `sales-report.test.ts`
  recomputes every total in BigInt from the data, measures each bar
  against the gridlines the PDF draws and each slice by the turn it
  sweeps, and holds each bar's label to the total its group prints in the
  table, the labels together to the month's, and each legend entry to its
  region's total and share.
- **The Studio offers it**, "Sales report"; the README pictures its page
  1; every walk over the starters walks it, so both builders now open,
  select, undo and print a report with charts, which they draw as boxes
  and do not edit yet; and the e-invoice gate draws it as a PDF/A-3b
  variant and as a PDF/A-2b, recorded again. Its value axis prints its
  ticks to the centime, since one format prints every value of a chart.

**A payment reminder is a starter: the balance of a customer's overdue
invoices, paid by a QR-bill in the customer's language**
([0066](docs/decisions/0066-a-payment-reminder-is-a-starter-that-pays-the-balance-of-a-customers-overdue-invoices-by-a-qr-bill-in-the-customers-language.md)).
The starters showed a QR-bill, several tables over one list, a first
page's own header and a report in four languages, each in a document of
its own, and none a letter a Swiss firm sends that needs them together; no
starter printed a slip under page 1's own header, or one whose headings
follow the language a render names. Every existing starter is unchanged.
- **The payment reminder**, `PAYMENT_REMINDER`, "Mahnung", in Swiss German
  with its words in French, Italian and English: the customer's open
  items as one list, printed as two tables picked by their kind with
  `rowsWhen`, the overdue invoices with their days overdue and the
  payments and credit notes against them, each with its own total; then
  the fee and what is due, the balance of every item, one aggregate the
  QR-bill at the foot of the page asks for, by the reminder's own QR
  reference. A render in fr-CH, it-CH or en-CH prints the page in that
  language and the slip's headings in SIX's words for it. The firm's
  letterhead is page 1's own header; a reminder of more invoices runs on
  to page 2 under a running header, which the renderer's test prints.
- **Its data is the host's ledger**: what was received below zero, the fee
  an item of the list, and each invoice's days overdue counted by the
  host, since the expression language has no arithmetic over dates.
- **Left out**: a reminder level chosen by a parameter, whose ordinals each
  language writes otherwise and whose fee the data already decides, and
  default interest, whose start and rate are a firm's terms.
- **The Studio offers it**, "Payment reminder", and the README pictures
  it; the e-invoice gate draws it as a PDF/A-3b variant and as a PDF/A-2b.

**The Studio offers the e-invoice's template in both kinds, and a final
render's XML beside its PDF**
([0065](docs/decisions/0065-the-xrechnung-is-a-starter-beside-the-e-invoice-and-a-final-render-of-either-offers-its-xml-beside-its-pdf.md)).
A person trying the Studio met the Factur-X invoice alone, and its XML
only inside the PDF/A-3b, where a PDF tool had to dig it out; the
XRechnung, which the e-invoice gate judges and both builders edit since
0044, was no starter. Neither starter's report or data changed.
- **The XRechnung sample is a starter**, `STARTERS`' seventh, after the
  e-invoice: the e-invoice's template made an XRechnung 3.0, billing an
  invented federal office by KoSIT's test Leitweg-ID: one template in
  both kinds, each billing its own buyer. Every walk over the starters
  walks it and the README pictures its page, the copy. The e-invoice gate
  draws no PDF/A-3b variant of it: which starters a variant draws is now
  read from each one's kind of e-invoice, and an XRechnung's PDF is a copy
  that is no PDF/A.
- **The picker names an e-invoice by its kind**, "E-invoice (Factur-X)"
  and "E-invoice (XRechnung)", in the builder's words; the e-invoice
  starter was "E-invoice".
- **Download XML**, beside Download PDF where a final render of an
  e-invoice wrote one: the runtime's XML of the render the paper shows,
  saved as the starter's id with `.xml`, the Factur-X's byte for byte the
  `factur-x.xml` its PDF embeds. A preview writes none and offers none.
  As each starter opens, the XML is the file the e-invoice gate records
  and has Mustang and KoSIT judge; once edited, nothing has judged it.

**Two starters print what the report format gained since 0.2.0: an order
confirmation and a product data sheet**
([0064](docs/decisions/0064-an-order-confirmation-and-a-product-data-sheet-are-starters-that-print-what-0059-to-0063-added.md)).
A group header kept with its first rows, a first page's own header, a run
set off the line, several tables over the detail rows and a report's words
in several languages were each held by fixtures and by the renderer's
tests, and none by a report a person opens: the Studio's starters printed
none of them, and veraPDF and Mustang had judged no PDF whose page 1
prints its own header. Both are letters of the corpus's one invented
firm, under its mark; every existing starter is unchanged, and the
e-invoice gate, recorded again, holds every PDF it drew before at the
digest it had.
- **The order confirmation**, `ORDER_CONFIRMATION`, in Swiss German: one
  list of order lines printed as three tables, the goods, the services
  and the returns, each picking its lines by their `kind` with `rowsWhen`
  and totalling its own, and the order's net, VAT and total over every
  line under them; the goods grouped by delivery, each delivery's header
  kept with its first three lines, the third meeting page 1's foot and
  starting page 2 with them; and the firm's letterhead in page 1's own
  header, with a running header that names the order from page 2 on.
- **The product data sheet**, `PRODUCT_DATA_SHEET`, for an invented
  insulation board: the cube of kg/m³, the squares of m², CO₂'s index and
  two footnotes' marks set as runs below and above the line, never as
  Unicode's small digits; written in Swiss German with its words in
  French, Italian and English, so the Studio's language switch shows on a
  starter and each language prints whole, its values as each locale
  writes them. Its board, values and class are invented, and no native
  speaker has reviewed its translations.
- **The Studio offers both**, "Order confirmation" and "Product data
  sheet"; the README pictures a page of each; both builders are compared
  over both in every walk, which now adds a language a report is not
  written in rather than French to each; and the e-invoice gate draws
  both as PDF/A-3b variants and as PDF/A-2b.
- **A run set off the line is read into its line everywhere a page is
  read.** report-corpus exports `offLine`, the rule its line reader joins
  such a run to the run beside it by; the renderer's tests' line reader,
  which the README's pictures are taken with, reads with it, and the
  Studio's browser gate reads the Preview's text layer so, by the same
  sizes. Read as they were, the geometry says the two would read the data
  sheet's lowered digit two ways, a hair inside and outside a line.
- **report-builder-core: a table column's label stands on the line under
  its table's in the design view**, and a column shorter than two labels
  shows none. The order confirmation found the two printing over each
  other: a table's own label sits at its top end on its first line, and
  the last column's label, as wide as the column where two tables end in
  one header and the builders label each by its id, "Betrag
  (goods/amount)", covered it there, and the browser gate's axe could not
  tell the colour behind it. Every table a person duplicates could meet
  it. The stylesheet alone changes, through no new variable.
- **Found here, fixed since: a heading kept with a table that runs past
  its page moved, with the whole table, to the next page**, leaving its
  own page without either; the order confirmation's goods heading is not
  kept with its table for that reason, and the renderer was left as it
  was for the change of its own above, which keeps the heading on its
  page.

**A report may hold several tables over its detail rows, each printing,
ordering, grouping and totalling the rows its own condition selects**
([0062](docs/decisions/0062-a-report-holds-several-tables-over-its-detail-rows-each-printing-and-totalling-the-rows-its-condition-selects.md)).
An order's goods and its services, a statement's open items apart from its
settled ones, the largest lines before all of them: the same rows printed in
parts, each part under its own heading with its own subtotal. A report could
print one table of every detail row, refused a second as
`second-detail-table`, and read a table's total rows in the report's scope,
so a total under some of the rows would have been every row's. Each table's
total is now of the rows it prints, so two tables over parts of one dataset
never print a total of rows neither shows. A report that does not use it
resolves and prints exactly as before: every starter and sample, final and
preview, the Factur-X and the XRechnung among them, resolved by the changed
runtime and drawn, had the inflated digest it had before, and the e-invoice
gate, run without `--record`, judged every XML and PDF it draws as its
recording holds them.
- **report-spec: a table's `rowsWhen`**, optional, an expression read once a
  detail row, in the row's scope, that selects the rows the table prints;
  absent, every row. A report holds at most `MAX_TABLES`, eight, chosen and
  not measured, counted in every region and container, the ninth refused as
  `too-many` at its own path. A table's total rows are read in a new scope,
  `table`, which binds what the report's does and `table`, each declared
  aggregate over the table's rows: `VALUE_SCOPES` is now `report`,
  `table`, `group`, `row`, in that order, `EXPRESSION_NAMES` gains the
  scope and `group` the name, and `AGGREGATE_SCOPES` gains `table`, an
  aggregate run `over: 'table'` in a table's total rows and its group's
  header and footer and refused anywhere else as the new
  `misplaced-table-aggregate`. `totals` stays every detail row's,
  everywhere. **`second-detail-table` is narrowed**: it refuses a second
  table only in a report that is an e-invoice, whose lines are every row of
  its one table, and a condition on that table is `invalid-e-invoice`; a
  host that read the code as "a report holds one table" meets it less, and a
  report with two tables it stored as refused is valid.
- **report-core** compiles a condition as `visibleWhen` is, in the row's
  scope, where `group` and `table` are out of scope, and `table.<id>`
  where the format binds it. **`Members` gains `groupKeys`**, each grouping
  table's key by its id, typed by the field that table groups by, and
  `members.group` holds the aggregates alone, no `key`, so that two tables
  grouped by fields of two types each check their own `group.key`;
  `ScopeName` gains `table`. `READERS.table` names the condition, so the
  diagnostics, `fieldReaders`, `removeFieldWithReaders` and a form review
  find it, and a removed field the condition reads takes the table whole;
  `fieldReaders` reaches a `group.key` read only in the table grouped by
  the field. A new warning, `total-of-every-row`, names a total row in a
  table that selects its rows that prints a total of every row.
- **report-runtime** reads each condition once a row, in the data's order and
  within the render's step budget, orders and groups the rows it selected,
  each kept at its index in the data, and totals them by the function a
  group's are; `orderTable` takes the selected rows as an optional fourth
  argument. A table without a condition is handed the report's totals
  themselves, and one that selects nothing prints its empty text and its
  totals of nothing. At `MAX_DETAIL_ROWS`, eight tables each selecting every
  row resolved in a median of 12.2 s against 1.4 s for one table, on one
  machine on 15 November 2026, the figures beside `MAX_TABLES`.
- **Beside a report's languages, charts and kept rows.** A condition is no
  word: `NOT_WORDS` names it, so a render in any language the report
  declares selects the same rows, and a translation keyed by a condition's
  source is never read. A chart beside a table that selects its rows still
  totals every detail row, before it or after it. A group header keeps as
  many rows as its group states among the rows its table selects, and in a
  second table as in the first; and a table in page 1's own header is
  refused for where it stands, as before, whichever table it is.
- **The renderer is unchanged**, and proved on the PDF it draws of an order
  in three tables, `several-tables.test.ts`: each table's rows, order,
  groups and totals line by line, the summary's total of every row, and the
  empty table's text and total. A fourth table over lines the services
  print too prints each of them in both, held line by line alone, since the
  corpus's checks know a row by its key, once on the page.
- **Both builders add a further table and give it its condition.** The
  palette's Table is placed beside a table the report holds, and nowhere in
  a report that is an e-invoice, so the Studio's palette now places one in
  every starter with detail rows but the e-invoice; a table's properties
  gain "Show rows only when" ("Zeilen nur anzeigen, wenn", "Afficher les
  lignes seulement si"), after its empty text. A duplicate keeps its
  columns' ids, so a column whose label and id read as another table's
  column's is named by its table's id and its own, "Amount
  (lines-2/amount)", in its outline row, its properties heading and a
  problem's place: two of one name could be told apart by no screen reader.
  A label its id already made unique is unchanged. **`BUILDER_SCENARIOS`
  gains two scenarios**, a second table inserted and given its condition
  and a duplicate's condition warned of, its copied column selected by
  name, which every host's runner of the scenarios now runs.
- **report-forms' `repeater-excluded` note** gives its reason as "a report
  has one detail dataset", where it said one detail table, which a report
  may now hold several of; the code and what the generator leaves out are
  unchanged.
- **The start page's first absence**, in all four languages, says that a
  report reads one list of detail rows and that its tables print rows of
  that list alone, each grouped by one field or by none, where it said one
  detail table: true of 0.2.0 and of this release alike. Its date is
  unchanged, since the sentence was as true of both on that day.
- **What it costs.** One detail dataset still: two lists from two sources, a
  subreport and a nested detail are the roadmap's. A table's own total
  prints inside the table alone, and a cell cannot read it. In a builder a
  further table gets its columns and its condition alone, its order, group
  and totals written in the report's JSON, and a duplicate given a
  condition keeps its totals of every row, warned of; the condition's field
  is offered on an e-invoice's lines and refused there. A form review's
  print-nothing moves a version's rows between tables that select by the
  field, and does not say so. 0.2.0 refuses such a report whole, as
  `second-detail-table`, `unknown-property` or `not-one-of`.
- **The install gate** holds the packed validator to refusing a table past
  `MAX_TABLES`, where it held it to refusing a second one.

**A run of a text may be set below or above the line, in any character
its face draws**
([0061](docs/decisions/0061-a-paragraphs-run-may-be-set-below-or-above-the-line-in-any-character-its-face-draws-and-prints-only-beside-a-run-on-the-line.md)).
A formula's digits, a unit's power, an exponent and a footnote's mark
could be printed only as Unicode's raised and lowered characters, which
are digits, a few signs and a handful of letters, and fewer in any one
face: Roboto has no lowered letter and Liberation Serif no raised zero or
sign, so a formula printed in one face was refused in another. Now a run
is set so, in the paragraph's own face, at pdfmake's own size and move.
- **report-spec's `baseline`**, `subscript` or `superscript`
  (`BASELINE_SHIFTS`), on a run of literal text, a field, a parameter, an
  expression or an aggregate, in a text component alone, in any region; a
  value from the data is raised as the template's own text is. It is
  part of the report's hash, and a report that sets none hashes as
  before.
- **`misplaced-baseline`**, a new error code, refuses one where it would
  mean nothing: in what a QR code, an EPC QR code, a QR-bill or an
  e-invoice encodes, whose text alone counts, and in a table's column
  value, group header and footer cells and totals, which print one string
  at one size. A page number or count refuses one as `unknown-property`.
- **The runtime's document carries the baseline** on a paragraph's run,
  and no key where none is set, so a report that sets none resolves to
  the document it did. It states what such a run prints as, for any
  engine: `SHIFTED_SIZE`, 0.58 of the paragraph's size, its baseline
  moved by `SHIFTED_RISE`, 0.435 of that size up or 0.203 down, which are
  pdfmake 0.3.11's own figures; and re-exports `BASELINE_SHIFTS`.
- **The renderer hands pdfmake its own `sub` and `sup`**, and nothing
  else, and refuses what would print over the line before: pdfmake makes
  no room for such a run, so a line of nothing but such runs would be
  drawn above its own top. Read from pdfmake's own words, **a word that
  holds such a run and no text on the line is refused as `unsupported`**,
  naming the paragraph -- a footnote's mark after a space or before one,
  or beside a field that prints nothing, the data deciding too -- and one
  wider than its line as `content-too-large`. A mark is written against
  its word, or with a no-break space, U+00A0. **A line that holds a run
  set below the line is given room under it** for a raised run on the
  next, 1.218 of the size to the next line's baseline, so a formula over
  a unit's power stands clear of it, and a wrapped paragraph's lines stand
  apart unevenly. A paragraph that sets no baseline is drawn as it was.
- **In either builder, each run of a text is a group of its own** with
  two buttons, Subscript and Superscript, named after the run and pressed
  while it is set so. A press sets the characters selected in the run's
  field, split from their run at whole characters, or the whole run when
  nothing is selected or the run is bound, in one undo step, and the
  keyboard goes to the run that holds them. Each run's field keeps its key
  and its name, now inside its group, so a text's properties are longer.
  The design view draws such a run on the line; the Preview is the PDF.
  `EditorAction` gains `setBaseline`, with the field's selection as a
  `FieldSelection`; an editor's outcome may say where the keyboard goes
  (`then`, a `GroupFocus`); and a group's button, a `PropertyAction`, may
  be `pressed` and show a `text` shorter than its name. A host that draws
  the properties itself reads the selection, draws both and follows the
  outcome.
- **The PDF's text reads it as typed**: a search or a copy finds "H2O",
  not "H₂O", and an untagged PDF says nothing of where a run was set.
- **Not here**: a text format that lowers a formula's digits read from a
  field, which would guess -- A4 and B12 are no formulas, m2 asks for its
  digit raised and ¹⁴C for digits before its letter -- and is rich text
  from data, another record's; a baseline in a table's cell; and a size or
  a move of a run's own.
- **0.2.0 refuses a report with a baseline**, whole, as
  `unknown-property`, never printing the run on the line: the format is
  still the draft, version "0".

**A report's first page may print a header of its own, or none, in place of
the page header**
([0060](docs/decisions/0060-a-reports-first-page-may-print-a-header-of-its-own-or-none-in-place-of-the-page-header.md)).
A letter, an invoice or an order often opens with a letterhead and runs on
under a short line, or under nothing. A report could print a letterhead only
in its report header, which is the start of the body: under the page header,
which still printed above it on page 1, and with no room of its own. Page 1
can now print its own header in the page header's place, which then prints
from page 2 on, each page's body starting below the header that page prints.
A report that does not use it resolves and prints exactly as before: every
PDF the e-invoice gate records, drawn again by the changed renderer, has the
digest it had.
- **report-spec's sixth region, `firstPageHeader`**, optional, between the
  report header and the page header in `REGION_NAMES`, which now lists six
  names a report may hold five of; `OPTIONAL_REGIONS` names it, and
  `heldRegions` lists the regions a report holds. Its presence is the
  choice: absent, page 1 prints the page header; **empty, page 1 prints no
  header**, which has no other spelling. It holds what the page header
  holds, with a budget of its own, but **no page number or page count**,
  refused as `misplaced-page-counter`: it is drawn before the pages are
  counted, and page 1's number and count print in the page footer.
- **report-core's `putFirstPageHeader` and `removeFirstPageHeader`**, each
  one undo step and a descriptor a proposal can carry; removing it takes
  what it holds with it, and a place in it is refused as `not-found` while a
  report has none. The walk, `fieldReaders`, the diagnostics and a form
  review reach what stands in it.
- **The runtime's `ResolvedDocument.firstPageHeader`**, present exactly when
  the report's is, an empty list for none and for one whose every component
  its condition hides, never the page header's blocks; and headed by every
  label the page header carries, a preview's, an e-invoice preview's and an
  XRechnung's copy paragraph.
- **The renderer draws it in page 1's background**, at the margin the page
  header stands at, the page header drawing nothing on page 1, and moves
  page 1's body by the difference between the two headers' rooms: a
  pdfmake page header's box is the top margin, one for every page, which
  would lose a taller letterhead's lines. It is measured in a pass of its
  own, and refused as `content-too-large` naming `firstPageHeader` where it
  is taller than the printable area or leaves page 1 no body; a page field
  in a document's first page header is `unsupported`, an XRechnung's that
  does not open with the copy paragraph is refused, and an SVG in it counts
  once toward `MAX_SVG_DRAWING`. **What it costs**: where page 1's own
  header is taller, a block kept together that page 1's body cannot hold
  starts page 2, page 1 printing its header alone; an image, a QR code or
  another block of fixed height taller than the shorter of page 1's and the
  later pages' bodies is refused, though a later page could hold it,
  because pdfmake draws an image on a page that holds nothing yet whatever
  its room, and would draw it past page 1's foot; where page 1's own
  header is shorter, or none, a block kept together, a table's line under
  its repeated header or an image that only page 1's taller body could hold
  is refused, even in a report that would end on page 1, because where a
  block lands is known only once the body is laid out, and a later page
  could not hold it whole;
  a tall own header is held above a QR-bill's slip though the report may
  end on a later page; and the page header is still measured and held in a
  report of one page that prints it nowhere.
- **Both builders choose it in the report's properties**: "Header on page
  1", the page header or a header of its own, which prints none while it is
  empty. The outline's group and the design view's band show it only where
  a report has one, before the page header's, so a report without it shows
  the outline and the design view it did; every report's properties show
  the choice, and the README's picture of them is retaken for it.
- **0.2.0 refuses a report with one** as `unknown-property`, and a 0.2.0
  renderer handed this runtime's document would print the page header on
  page 1 without a word: the runtime and the renderer are of one release. No
  e-invoice variant draws one yet, so veraPDF and Mustang have not judged a
  PDF/A-3b whose page 1 prints its own header. A first page's own footer is
  not part of it.

**A report's own words are written in each language it declares, and a render names the one it
prints in**
([0063](docs/decisions/0063-a-reports-own-words-are-written-in-each-language-it-declares-and-a-render-names-the-one-it-prints-in.md)).
A firm that bills in German, French, Italian and English kept a report for each language: four
layouts edited four times and four reviews of every form version, as the invoice's samples still
are (0024). A report may now declare `translations`: for each language beside its own `locale`,
its words written in it, each looked up by its exact text in the report's own -- the title, a
text's literal runs, a table's cells, group headers, footer rows, column headers and empty text, a
chart's words and a QR-bill's message -- and each expression that prints words translated whole.
`resolveReport` takes a `locale`, the report's own or a declared one exactly, and that locale
writes every word, formats every value, orders the rows and, through report-forms' new `locale`
read option, gives a form's labels; the slip's headings follow it where SIX has the language. A
word missing in that language is an error of that language, `word-missing`, which refuses a
render in it alone: nothing is printed in another language, and nothing falls back from de-CH to
de-DE. report-spec gains `reportWords`, `renderLocale`, `reportIn` and `writtenIn`; report-core
`addLanguage`, `removeLanguage`, `translateWord`, `translateExpression`, `languageDiagnostics`
and `wordExpressions`, and a diagnostic names its `language`; the runtime refuses
`undeclared-locale` and `labels-locale-differs`, and its manifest names the locale a render
printed in. Both builders edit one language at a time, chosen in a switch their bar shows once a
report declares a translation, its missing words marked and listed by their language, and every
report's own fields end with a Languages group, before the images a report declares; the Studio's
Preview prints the language the builder shows. A report without translations validates, hashes,
resolves and prints exactly as before, which every starter's and sample's bytes hold, and 0.2.0
refuses a report that has them. What it costs -- a word changed is a word to translate again, an
expression is judged a word by a quote, codes and the XML keep one language and data the
host's -- is the record's.

**A table's group header may be kept on its page with as many of its group's first rows as the
report states, or as many as fit**
([0059](docs/decisions/0059-a-group-header-is-kept-on-its-page-with-as-many-of-its-groups-first-rows-as-the-report-states-or-as-fit.md)).
Every group header was kept with its first row, and no more, so an order grouped by delivery
could start a group at the foot of a page with its heading and one line, and the rest of the
group on the next; nothing in the format could ask for more. A report that states no count
resolves to the same document and prints to the same bytes: every corpus fixture, starter and
invoice sample was compared byte for byte on the day the renderer changed.
- **report-spec's `TableGroup.keepWithRows`**, a whole number from 1 to `MAX_KEEP_WITH_ROWS`,
  32, chosen and not measured, on the group so that each level states its own once groups nest.
  Absent, it is 1, the rule every header already had. 0 and 33 are refused as `out-of-range`,
  2.5 as `not-an-integer`, at `/group/keepWithRows`; `keepWithRows: 1` is accepted and hashes
  otherwise than its absence. It changes through `setGroup` and `updateComponent`, with no
  command of its own.
- **The runtime counts the group**: a `groupHeader` row carries `keepWithRows`, the stated
  number or the group's rows where it has fewer, and only where that is more than one, so a
  document of a report that states none has no such member. `MAX_KEEP_WITH_ROWS` is
  re-exported for an engine to hold the row to.
- **The renderer keeps the longer block** by the blocks, rules and planned breaks that kept the
  first row: the header stands on the page of as many of its stated rows as fit there under the
  repeated column header, a group no longer than its count whole with its subtotal, and of its
  first row where no more fit. **A count is a most, and nothing says when fewer were kept**:
  the heights are the data's, and refusing would refuse a report that loses nothing by printing.
  A row with no text counts but never ends the block, since a rule finds a row on its page by
  its text; a whole group's block is held by its subtotal though a footer row after it prints
  nothing, and that blank row stands in the block's height. A header that prints nothing keeps
  no more than its first row: a table's first group header still moves with it under the column
  header, and any other is left where it falls. A report that states a count can need more
  pages, and is refused as `too-many-pages` where that passes the host's limit. A count on a row
  that is no group header, outside 2 to the bound, or past the detail rows under its header is
  refused as `unsupported`, naming the table.
- **Both builders show *Rows kept with each group header*** on a grouped table's properties, a
  number reading 1 where none is stated; 1, or nothing, is written as the member's absence, and
  a count given back as it reads is no edit. The Angular builder now gives a typed field back
  what it reads once a commit is taken as no edit, as the React builder already did.
- **0.2.0 refuses a report that states a count** as `unknown-property`, never printing it
  without the count, and a 0.2.0 renderer handed this runtime's document keeps each header with
  its first row alone.

**The product pages are measured in a browser on every pull request**
([0053](docs/decisions/0053-the-product-pages-are-measured-in-chromium-by-a-browser-gate-of-their-own.md)).
Their reflow down to 320 pixels and their contrast were measured by hand in Chromium when each
page arrived, and by nothing after. Four more pages are planned. Each adds a topic to the bar
every page carries, so each would have measured every page again by hand: four rounds of up to
32 pages cost more than one gate. CI's `browser` job now runs the pages' own gate after the
Studio's. It serves every page of the built sitemap under `/report/` with the demo's headers,
and measures each at 320 pixels with and without the web fonts, on a phone, one pixel past each
breakpoint the built stylesheet writes in rem, on a laptop and on a screen, and refuses a
stylesheet that asks about the width in any other form, a container query among them, since the
layout at its edge would be measured by nobody. It fails a page that does not answer as itself,
scrolls sideways, has anything past either edge, or has anything axe finds. It also fails a page
whose first Tab is not its skip link, that does not wear the released room or load its faces,
that fetches or hints at anything outside the built pages, or that the demo's policy refuses
anything. It runs in Chromium alone, says nothing of what a page looks like, and does not follow
a link to the Studio, which it does not serve beside the pages. Its first run in CI found the
German licence terms table 8 pixels wider than a 320-pixel window in the runner's fallback face,
with the web fonts refused: below 40rem the table now splits the width in half, and a word wider
than its column breaks inside it.

**The locked dependencies behind open Dependabot alerts are at their patched releases.** The
server's image installs from the lockfile, so it now ships `fast-uri` 3.1.9, which `ajv` pulls in
under Fastify and `@formancy/spec`; that is the only change to production code. The rest are
development tools: `undici` 8.12.4, and `@angular/build` 22.2.6, whose `vite` 8.3.5 replaces the
8.3.0 it pinned, with the builders' range floor raised to match. `minimatch` 10.2.6 stays: it comes
through `@formancy/code-style`'s ESLint, and the fix is formancy.ai's, since a lint rule or its
dependencies change there and never here.

**A final render of any report that is no e-invoice may be drawn as a
PDF/A-2b, with `renderPdf(document, { maxPages, pdfa: '2b' })`, in either
entry**
([0057](docs/decisions/0057-a-report-that-is-no-e-invoice-is-drawn-as-a-pdf-a-2b-where-the-host-asks-for-one.md)).
Switzerland's electronic patient record stores a PDF only as PDF/A-1 or
PDF/A-2 (EPDV-EDI Anhang 2, Ziffer 2.4 lit. d, in force since 1 June
2025), and only an e-invoice was a PDF/A here, as the PDF/A-3b the record
does not take; Formancy Health's document for the record waits for a
release that draws one. A host asks, and nothing changes for one that
does not. The PDF is part 2 at level b, the one level in reach: no
structure tree, so no tagged, accessible PDF. Its pages are the plain
render's, it embeds nothing, and PDFKit writes its XMP and its sRGB output
intent as it does an e-invoice's.
- **What a PDF/A-3b refuses, a PDF/A-2b refuses**, as `unsupported` and
  before pdfmake runs: a CMYK JPEG, an SVG whose numbers could pass
  2,147,483,647 or that nests deeper than 28 graphics states, and a title
  holding `&`, `<`, `>` or a character XML 1.0 cannot write. So a print
  shop's CMYK logo, a logo shrunk into a small header box and a firm
  called "Müller & Söhne" print as before and are refused as a PDF/A-2b,
  and no builder or validator says so beforehand: whether a render is one
  is the host's choice at that render.
- **Refused as a PDF/A-2b**, each to be rendered without `pdfa`: a
  Factur-X, which is drawn as the PDF/A-3b that embeds its XML; an
  XRechnung's copy, which is never an archival PDF; and a preview the
  runtime labels as one, which an archive would keep as the report. A
  preview that lacks nothing carries no label and is drawn as its final
  render is. Any other value of `pdfa` is a `RangeError`.
- **The profile is a file on disk in Node.** PDFKit reads
  `data/sRGB_IEC61966_2_1.icc` with `fs`, so a host that bundles the Node
  entry ships that file where the bundled PDFKit's `__dirname` points, or
  every PDF/A render fails, an e-invoice's as before and a PDF/A-2b's now.
  The browser build carries the same bytes.
- **The e-invoice gate's veraPDF judges every starter that is no e-invoice
  as a PDF/A-2b**, with a page of every image kind, SVGs and a host's
  fonts, in a second run with `--flavour 2b`, and refuses two controls:
  the quotation drawn plain, and the e-invoice sample's PDF/A-3b, which a
  veraPDF left to detect the flavour accepts as a 3b. That shows the
  starters are PDF/A-2b, not that a customer's template is.

**The start page leads with a card for each topic page, and every card on the site names the
tests it rests on**
([0056](docs/decisions/0056-the-start-page-leads-with-a-card-for-each-topic-report-is-built-around-every-card-on-the-site-names-the-tests-it-rests-on-and-no-page-compares-report-with-another-product.md)).
The topics stood in bands at the start page's foot, where a reader who came for the product has
already left, and only the EPC QR code page's cards named their tests. Now the hero says what
0.2.0 holds and links what has come since, and a card for each topic page follows, with its
page's standing where the page has one. Then come exact totals, a section of their own, how it
behaves, the starters, and what Formancy Report does not do yet, dated, with the roadmap linked:
one detail table grouped by one field at most, no consistent read from Formancy Data, no print
format but PDF, no codes but QR codes, Latin, Greek and Cyrillic only, no published PDF viewer,
no render jobs, and no changes proposed by an AI. Every card on every page names its tests,
which the pages' suite holds to the checkout, one list in every language. Claims no test held
are gone, not softened: the healthcare page's forms card, which claimed formancy's facts, is
cut, and the data cards now say only what the Studio's browser gate fails on. Every absence but
one is held to the code, so a pull request that adds a component kind, a block report-spec
prints, or a `report-render-*`, viewer or `report-ai` package, moves the data provider's client
off Formancy Data 0.1.0's, gives the server the runtime or the renderer, or freezes the report
format fails the pages' suite until the sentence is read again; one detail table grouped by one
field at most rests on review. A word a page takes from the Studio is held to the Studio's
recorded pictures. The start page has a status of its own, so a release commit rewrites its
sentences beside the two payment code pages', and opens a new, empty Unreleased, which the start
page links. No page compares Report with another product. The French and Italian are no native
speaker's.

**The demo at `/report/` is served under a content security policy that admits its own files
alone**
([0051](docs/decisions/0051-the-demo-is-served-under-a-content-security-policy-that-admits-its-own-files-alone.md)).
It was served with none, unlike the demonstrations of Data and Health. The page already sent
nothing anywhere, which the browser gate held by listening; now the browser refuses it too. Every
connection is refused, scripts, styles, faces and PDF.js's worker come only from the Studio's and
the pages' own directories, and Trusted Types are required. The deploy writes the headers, and
`pnpm demo` and the browser gate serve the Studio under the same headers for their own address.
Measured under the policy, the Studio broke it twice, and both are fixed. The Angular builder's
`display: contents` was a style attribute, which is refused, and is now a style binding. PDF.js
started its worker from a string, which Trusted Types refuse; refused, it would have printed every
preview on the page's own thread. The Studio now makes the one policy the demo allows, which lets
only that worker's address through. The gate reads the Download PDF by downloading it, not by a
fetch the policy refuses.

**The legal notice and the privacy review are answered, and are no longer drafts.** The operator
has no commercial register entry or VAT number, and the privacy review says what was read from the
live demonstration at `/report/` on 2026-11-04: no cookie, no browser storage, no analytics, and
nothing sent anywhere. formancy.ai's legal and privacy notices, which these point at, were finished
the same day (formancy.ai 0232).

**Report takes formancy 0.12.0.** The upstream `@formancy/*` packages
move from 0.11.0 to 0.12.0, exact, for what 0.11.0 was taken for:
`@formancy/spec` for report-spec's report hash and for report-forms,
which reads a formancy form; `@formancy/expressions` for report-core and
report-runtime; `@formancy/themes` for the Studio, the pages and the
getting-started guide's install lines. Report keeps to the newest
formancy, and 0.12.0 fixes a denial of service every release from 0.2.0
shipped: a field's `pattern` that backtracks only with the `u` flag
formancy's engine runs it with, such as `(\p{L}+)+`, was published, and
one answer to it could hold formancy's server
([formancy.ai 0226](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0226-a-pattern-is-analysed-as-it-runs.md)).

- **A form version whose pattern backtracks still prints**
  ([0004](docs/decisions/0004-three-version-lines-each-refused-when-unknown.md),
  [0042](docs/decisions/0042-a-report-reads-a-formancy-forms-submissions-against-the-exact-version-that-collected-them-as-the-host-hands-them-over.md)).
  formancy's server refuses such a pattern at publish from 0.12.0, but
  analyses a version stored before only when its form is published
  again. The validator report-forms reads a form with compiles a pattern
  with the `u` it always passed and analyses none, so it refuses exactly
  what 0.11.0's refused: a version with `(\p{L}+)+` is read, drafted and
  printed, and one with `a{`, which does not compile with `u`, refused by
  formancy's code, as before. report-forms runs no pattern, so such a
  version costs a render nothing, and an answer its pattern refuses,
  which formancy's engine never stores, prints. **What a host does** is
  what formancy asks: publish every form with a pattern again. A version
  that comes of it with the pattern rewritten, a tightened constraint in
  formancy's diff, reviews as compatible with a report drafted from the
  version before it, and prints as any other version does.
- **An expression evaluates as it did.** `@formancy/expressions`
  0.12.0's code is 0.11.0's but for two lines: a record whose `seconds`
  and `nanos` are numbers is handed back as the record, where 0.11.0
  took it for one of CEL's durations and handed back the string
  "[object Object]". A report writes such a record only with doubles,
  which report-core refuses before anything is evaluated, and one of
  integers was a map at both releases, refused as `unprintable-value`; so
  no report printed it, and none prints it now. Its type declarations are
  the same.
- **A report's hash is the one it was.** `schemaHash`'s code is 0.11.0's:
  `hash.test.ts`'s pinned digest held, and so did the site visit
  starter, which names its form version by that hash.
- **The Studio and the pages look as they did.** `@formancy/themes`
  0.12.0's stylesheets are 0.11.0's, byte for byte.
- **Nothing here implements an interface formancy changed.** The
  interfaces whose functions now declare `this: void`
  ([formancy.ai 0225](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0225-the-four-repositories-lint-and-format-by-one-set-of-rules-published-here.md))
  are in formancy's renderers, core, server-core and builder, none of
  which Report depends on.
- **A host that installs `@formancy/report-data-provider` still gets a
  second `@formancy/spec`**, 0.5.0 through Formancy Data 0.1.0, until the
  provider takes a Data release built against a newer one.

**A roadmap says what comes next, in order, and what is not planned at
all** ([`docs/roadmap.md`](docs/roadmap.md)). The README named only the
work planned next, so a team weighing Report against the report
designers it already knows could not tell whether a barcode, a crosstab,
an Excel export or a tagged PDF was coming or turned down. The page lists
what a report can hold, what a render can be, the editor, the server and
AI, each in order, code a report carries run in a sandbox among them,
and the three things Report does not mean to do -- connect to a
database, fetch by address, drill down -- with the reason for each. What
a report can hold takes in a second dataset and a table over it; several
tables over the detail rows (0062), a group's header kept with a stated
number of its rows (0059), a first page's own page header (0060), sub-
and superscript (0061) and one template in several languages (0063) have
since been built. It promises nothing: an item is
built when its record is written, and that record may narrow it or turn
it down.

**The renderer draws a chart, laid out by Apache ECharts, its words in the
report's faces**
[0058](docs/decisions/0058-the-renderer-lays-a-chart-out-with-apache-echarts-and-prints-its-marks-and-its-words-where-echarts-placed-them.md).
A report that held a chart was refused when it rendered; now its chart
prints. A chart is a layout -- axes, a legend that wraps, every word kept
clear of every other -- which a charting library does and the renderer
would otherwise write and keep for every kind, so ECharts 6.1.0 lays it
out, and pdfmake draws it: its marks through pdfmake's SVG converter, as
vectors, and each word as pdfmake's text where ECharts placed it, in the
report's own faces. ECharts decides nothing a reader reads, unless a host
registers on it (below).
- **What prints.** A bar, line or pie chart in its box: its title, its axes'
  titles, its category labels across, its ticks, every tick a gridline and
  every k-th labelled from the lowest, k the least that sets the labels a
  line and a quarter apart, its values' labels, and a legend wrapped into
  rows. Its words take its
  style's font, size -- 8 pt where it names none -- weight, slant and
  colour, its title bold; **its alignment is not read**, since ECharts
  places each word. A chart with nothing to draw prints its title and its
  empty text in its box, without ECharts.
- **Every number is the runtime's.** ECharts is handed the runtime's ticks
  as the axis and a value as its place among them, worked out exactly from
  its decimals in BigInt, so ticks that share fifteen digits stand where
  they are; and every word by its index in the block. It is handed no
  value to round or format, and every colour it paints is the report's or
  the renderer's, none its theme's.
- **A pie's slices** are their exact shares. A slice of no share, a zero or
  less than one part in 10^17, draws nothing and keeps its legend entry.
  Each slice's arc is drawn on the pie's own circle, within 0.0965 pt:
  as ECharts writes them, a slice near half a turn printed 5 pt off it and
  a pie of 9999 and 1 printed blank.
- **What does not fit is refused, never cut or turned**, as
  `content-too-large`, naming the chart and its box and the sizes: words
  that would meet, leave the box or stand in the plot; category labels too
  wide for their slots, which never turn, so a chart of long labels is
  widened or given shorter ones; a plot too short for two tick labels;
  bars narrower than `MIN_BAR_WIDTH`, 3.5 pt, the least the Studio's
  Preview draws apart at 100 % on a screen of device pixel ratio 2,
  measured, so that **bar charts denser than that are refused**; **a pie
  narrower than `MIN_PIE_DIAMETER`**, 24.75 pt, the least at which the
  Preview shows a slice of one percent as its own colour at that density,
  measured, so that a pie whose title and legend leave it too small for
  its shares is refused rather than printed, and a box of 72 pt with an
  8-pt title and a legend holds one only where its legend is short; and a bar or a line chart of more than `MAX_CHART_CATEGORIES`
  categories, built by hand past the runtime's own refusal.
- **A render's charts are bounded together**, by `MAX_CHART_DRAWING`, and
  a render past it is refused as `content-too-large` before any chart is
  laid out, naming the chart that crossed it. ECharts lays out every chart
  of a render three times, a pie twice, before the body is paginated, and
  a reader draws every one, and nothing bounded how many a document packs
  onto its pages: 32 line charts of 8 series and 200 categories, their
  labels empty, as blocks built by hand, in four columns, printed on one
  page in 17.2 s on a machine at a load average of 8 to 10. Each chart now
  weighs its kind's weight, a unit for each series at each category or
  each slice, and each word it places by what the word is, measured on the
  render and on PDF.js at a load of 12 to 20, and a line's again at 3.0 to
  3.2; and the bound, 5,000 units, was confirmed at quiet loads of 3.3 to
  5.6 and 3.0 to 3.9, where every render and page of the forms tried
  stayed under 2 s at its slowest. **A document of many dense charts is
  refused**, to be split across renders: two line charts of 8 series and
  200 categories fit in one, and three do not; 49 small titled line
  charts of one series and twelve months fit, and 50 do not. A heading
  kept with a chart makes pdfmake lay the document out again for each page
  it moves the heading to, which the bound does not count.
- **What the renderer cannot draw as written is refused** as
  `unsupported`, before anything is laid out: a chart in a page region,
  page 1's own header among them (0060), one past the runtime's bounds on its ticks or its series, a pie of more
  slices than a palette has colours, which the runtime never resolves, a word with a
  tab, a line break or any other control character, its empty text's
  included, and a drawing ECharts writes otherwise than it was read to
  write. The runtime now hands on report-spec's `MAX_CHART_SERIES` beside
  its own bounds, so that a renderer that holds a block to one reads it
  rather than a copy.
- **ECharts and zrender are new dependencies of report-render-pdf**, at
  exactly 6.1.0, under Apache-2.0, whose `NOTICE` a host that bundles them
  carries, and BSD-3-Clause, with the tslib 2.3.0 they pin under 0BSD;
  ECharts holds code of d3's under d3's BSD-3-Clause, which the Studio's
  notices now carry. The licence guard admits them for the renderer alone,
  at those versions, by the digests of the licence files a review read, so
  no other published package, a builder above all, depends on them. A
  browser loads them, as a chunk of their own, only with the first
  document that holds a chart with something to draw. A host whose bundle
  gives ECharts another copy of zrender than the renderer's has every
  chart with something to draw refused: the renderer measures a chart's
  words through zrender's platform.
- **A line is drawn with no clip.** ECharts 6.1.0 clips every line series
  to its plot, whatever the series says, and the PDF converter draws a
  clip as a group the size of the page under a soft mask, which every
  reader composites once for each series: a page of eight one-series line
  charts cost PDF.js 76 ms with it and 11 without. Every value stands
  inside the ticks and a line is stroked with bevelled joins and butt
  ends, which the renderer refuses otherwise, so the clip cuts nothing,
  and the renderer takes it out of ECharts' drawing before the converter
  draws it; a line weighs 60 units against the bound, beside a bar's 40.
  Above a line's plot the renderer keeps room for a marker at the highest
  tick, which no clip holds and which a face of a short line left past
  the box.
- **A host's own registrations on ECharts reach the renderer's charts.** A
  preprocessor, processor, visual, layout or update a host registers on
  the ECharts it shares with the renderer, the one copy a Node install or
  a bundler dedupes ECharts 6.1.0 to, runs on every chart the renderer
  lays out, and changes its marks with nothing refused: the renderer holds
  a chart's words to the runtime's and its paths to its box, not each mark
  to its place.
- **A chart's words stay in the process after its render**, in zrender's
  width cache, up to 500 words for each of 100 fonts, which nothing
  zrender exports clears.
- **A heading kept with the next block now moves with a keep-together
  block that opens with an image**, kept with its first text wherever it
  stands in the block, as it is with a chart's first word; that text is
  given an id, `kept-N`, which the PDF writes as a named destination. A
  chart that prints no word, and a keep-together block of an image alone,
  still leave such a heading at the foot of the page they leave, since
  pdfmake never corrects the page of a drawing it moves.
- **The getting-started guide's quotation prints a bar chart** of its
  lines' amounts, which the install gate compiles and runs in Node and
  bundles for a browser.
- **A chart is proved on the PDF it produced**: report-corpus reads each
  word in its box and its face, each bar its value's length, each line
  through its markers, each slice its share's sector, each legend entry
  beside its swatch and each value's label at its mark. The e-invoice gate
  draws a bar, a line, a pie and a bar in a host's serif face inside a
  PDF/A-3b, for veraPDF and Mustang to judge, and the same charts inside a
  PDF/A-2b, for veraPDF's PDF/A-2b profile, since a report drawn as one
  may print a chart.

**The runtime resolves a chart exactly**
([0055](docs/decisions/0055-the-runtime-resolves-a-chart-exactly-its-totals-as-every-total-and-every-word-it-prints.md)).
A chart is read for its numbers as a table is, and a chart that grouped,
totalled or printed by rules of its own would print another number than
the table beside it, with nothing to say which is right. So a chart is
resolved by the runtime's own rules into a `chart` block, which holds
every number and every word it prints; a renderer is handed strings to
print and the digits of each coordinate, which the renderer draws
(above).
- **Its categories are grouped where a table's rows are**: sorted, by the
  table's own order, or in the order the data first gives each, one key
  each, so that 1.0 and 1.00 are one category and grouping costs what a
  table's does. The rows without a category are one category under its
  `nullLabel`, last when sorted. A decimal category with no format prints
  as its first row in the data's order spells it, which a table sorted
  otherwise may spell differently; a category `format` with a scale
  prints both alike.
- **Each series is totalled by the function every aggregate is**, in the
  decimals the compiler types an aggregate of the same function over the
  same field in (report-core's `seriesType`, now exported). A series and
  a group footer's aggregate of one definition, over the same rows and in
  one format, print the same text, a declared rounding applied once as an
  aggregate's is, and a rounding declared on a count or on a sum of
  integers is refused by the runtime too, past the editor's check. A
  series with no value at a category is null there, never zero.
- **The value axis is chosen exactly**, by one rule: one, two or five
  times a power of ten, at most `MAX_TICK_INTERVALS` (five) intervals,
  no finer than the value format prints, over every series, computed in
  BigInt so that a 40-digit total is ticked to its last digit. A bar's
  axis holds zero, and so does a flat line's; any other line's is ticked
  over its own values' range. **An author cannot set the axis's range or
  its step.**
- **A pie's shares are exact ratios rounded once**, to `SHARE_PLACES` (one)
  place of a percentage, of the whole its slices make as they are drawn,
  and printed by the formatter's new `percent`, which refuses a fraction
  Intl would round again (`percent-rounds-again`, a new format code), as
  no pie's share is. **Shares need not add up to 100.0 %**: three equal
  slices print 33.3 % each, as `lower-chart.test.ts` holds. A percentage
  is written as the engine's ICU writes one, and a pie entry that labels
  its value reads `label: value (share)` in every language. A slice's
  value prints only in its legend entry, never on the slice, and a pie
  whose values its format cannot print is refused though it labels none
  of them.
- **Two new codes refuse what would be drawn wrong**, each naming the chart
  and quoting nothing of the data: `chart-too-many-categories`, for a chart
  of more than `MAX_CHART_CATEGORIES` (200, chosen) categories, or for a
  pie of more categories than its palette has colours, since two slices of
  one colour are told apart by nothing, either checked before anything is
  totalled; and `chart-negative-share`, for a pie with a negative value,
  even one that cancels to zero. A chart with nothing to draw -- no rows,
  no value, a pie of zeros -- holds its title and its empty text alone.
- **The runtime exports** the block's types (`Chart`, `AxisChart`,
  `PieChart`, `ChartValue`, `ChartLegendEntry`, `ChartSeriesValues`) and
  `MAX_CHART_CATEGORIES`, `MAX_TICK_INTERVALS` and `SHARE_PLACES`, so that
  a host that tells an author a bound reads it rather than a copy.

**A report may hold a bar, line or pie chart of its detail rows**
([0052](docs/decisions/0052-a-report-draws-a-bar-line-or-pie-chart-of-its-detail-rows-each-series-a-total-of-one-field-per-category.md)).
Reports are often read for a shape -- which month was up, which category
is most of the total -- and Report could print numbers only in tables. A
chart arrives a stage at a time, the format and the editing core first,
the runtime resolving it and the renderer drawing it (above), and a stage
that does not handle one yet refuses it rather than print the report
without it: **neither builder offers one yet**.
- **report-spec's `chart` component.** `chart` is `bar`, `line` or `pie`
  (`CHART_KINDS`), a property, so a bar chart becomes a line chart in
  place; `dataset` is `'detail'`; `width` and `height` are a box of at
  least `MIN_CHART_SIDE`, an inch, within the printable area. Its
  `category` is a detail field of text, a date or a number
  (`CHART_CATEGORY_TYPES`), in the data's order or sorted by it
  (`CHART_ORDERS`), and a field that may be null asks for the `nullLabel`
  its rows print under, never blank, so that no row is drawn under no
  word. Each of its one to `MAX_CHART_SERIES` series is a function an
  aggregate takes over a detail field of its own,
  `{ id, label, fn, of?, rounding? }`, an average declaring its rounding,
  rather than a declared aggregate, which neither builder can make. Every
  value prints in one number or currency format, `valueFormat`, read in
  the report's scope; `emptyText` is what a chart with nothing to draw
  prints; a title, axis titles and value labels are optional. It stands
  in the body and the summary, and in a section, a columns block or a
  keep-together block there.
- **Colours by place.** A series is drawn in `CHART_PALETTE`'s colour at
  its place, and a pie's slice at its category's: eight colours, each at
  least 3:1 against white paper, so that the eight series a chart may
  have are each told apart, or a chart's own `palette` of one to eight,
  which in a bar or a line chart has a colour for each series. **Removing
  a series from the middle shifts the colour of every series after it.**
- **`invalid-chart`**, a new error code, refuses what no reader could use:
  a blank series label, `emptyText` or `nullLabel`, a palette that names a
  colour twice or, in a bar or a line chart, has fewer colours than the
  chart has series, a pie of more than one series, of a function other
  than a sum or a count (`PIE_FUNCTIONS`), or with an axis title, and
  value labels on a line chart of several series, which could only print
  over one another.
- **report-core names what a chart reads**, so a field only a chart reads
  is not warned of as unused, and `fieldReaders`,
  `removeFieldWithReaders` and a form review find it. A removed field
  takes the series that totals it, alone, and a chart goes whole where the
  field is its category or every series goes. `format-rounds-again` now
  says of a series too that it is printed at fewer places than its
  rounding keeps, and `rounding-not-decimal` that it declares a rounding
  of an integer -- a count, or a sum, a least or a greatest of integers --
  which the runtime refuses too. A chart changes through
  `updateComponent`, with no command of its own.
- **A chart its condition hides prints nothing.**
- **Neither builder's palette offers Chart yet**, and an insert or a drag
  of one is refused as `unavailable`: until the builders edit a chart's
  own properties, a chart inserted from the palette would be a box nobody
  could edit into shape. A chart a report
  holds is drawn in the design view as a box of its size, moved and
  removed, with the properties every component has, so a chart is a
  host's or a proposal's to write in the JSON for now.
- **A form version that removes a field a chart totals** blocks the
  report's submissions of it until reviewed, and the review's removal
  takes that series alone. One that removes the field a chart groups by
  is offered printing nothing of it only where the chart labels its rows
  without a category, since that makes the field nullable; a chart
  without `nullLabel` is offered the removal alone. `generateReport`
  draws no chart, since a first draft would guess a total the form never
  asked for.
- **0.2.0 refuses a report with a chart** as `unknown-kind`, never skipping
  it: the format is still the draft, version "0".

**`@formancy/report-documents` reads a PDF whole or refuses it, and
nothing calls it yet**
([0054](docs/decisions/0054-a-pdf-is-read-by-one-reader-of-its-own-which-refuses-what-it-cannot-bound.md)).
Report is to print the PDFs a report carries -- a delivery note, the terms
a quotation ends with, the signed PDFs a site visit's inspector uploaded --
as pages of the report. A PDF is untrusted input, and the reader at hand
forgave too much: pdf-lib's own `load`, measured, hung on junk between two
objects, exhausted its heap on a cross-reference stream that claims two
billion rows, and printed a revision the file's cross-reference does not
name. This package is the one reader every later stage is to read a PDF
through, and it is the first stage: the format, the runtime, the renderer
and the builders learn of documents in later releases, so no report holds
one yet.
- **`readDocument(bytes)`** reads a PDF's pages in order, as a viewer
  shows them, every object they draw with, and a count of what does not
  survive printing -- links, JavaScript, actions, attachments, form
  fields, signatures -- never named; or refuses it with one of
  `DOCUMENT_REFUSAL_CODES`, in the reader's own words, naming a page and
  an annotation by its own count and never a byte of the file. It is
  synchronous, has no Node or DOM global and reaches no network, never
  throws, and takes a Uint8Array of the host's own realm alone, which it
  copies before reading.
- **Every bound is held before the work it bounds**, and each was
  measured at it and one past it, within a second and 256 MiB of heap on
  the laptop measured: the bytes, 20 MiB as an asset's are, the pages,
  the objects, one count of values a document, what its streams decode
  to, an image's pixels, and the others `limits.ts` exports. Nothing a
  file makes the reader do is on a count of its own: each decoder, each
  annotation a page lists, the second read of the last trailer, each
  subsection header of a cross-reference table and each walk the closure
  makes again are counted with the file's values, and a cross-reference
  stream several sections name is merged once, so that a file at several
  bounds at once is bounded by the one count too,
  and each decoder is counted as what it was measured to cost against a
  value -- an inflater 79, a fixed-ratio decoder 30 -- so that a file of
  many short compressed streams or inline images is refused sooner. Three
  such files were measured within the second and 256 MiB on mains power,
  at 682 ms the slowest and 185 MiB the most heap. **A tagged
  report as dense as the densest measured is refused past about 700
  pages**, and is to be added in parts.
- **Refused:** a file encrypted, cut short or damaged, bytes between its
  objects, an earlier revision than its cross-reference names, optional
  content, XFA and NeedAppearances, an annotation that would print
  otherwise than a viewer shows it, an inline image PDF.js would end
  elsewhere, a filter the reader does not decode where it must -- LZW,
  though pdf-lib carries a port of it, since the reader decodes only what
  it can charge as it decodes; Crypt; a TIFF predictor; a name PDF does not
  define -- a stream whose data is in another file, and a form or an
  image that names another file to print in its place (a reference
  XObject's `/Ref`, an `/OPI` dictionary), since Report never fetches by
  address and its PDF must name nothing to fetch. An old file compressed
  with LZW is to be saved again. **Optional content
  is what real files are refused for most:** of 1,484 PDFs that carry no
  person's data, read on 8 November 2026, 1,367 read, 116 were refused for
  layers and one for a cross-reference that is not where it says.
- **The parser is `@pdfme/pdf-lib` 6.2.4's object grammar**, every token
  but the keywords read by the reader's own code, and `pako` 3.0.2, both
  at exact versions and both permissive. pdf-lib's stream decoders are
  ports of PDF.js's and XPDF's under Apache-2.0, which its bundle and its
  MIT licence file do not say: a bundle that holds the reader owes that licence's text and the
  ports' attribution, through an entry of the notices that lands with the
  pull request that first bundles it. Both come into every bundle that
  reads a PDF: 234 kB gzipped, as measured of the spike's code that chose
  them, not of this package. UPNG, the PNG decoder of pdf-lib's that never
  returns on a truncated image, comes with it, and the reader never calls
  it.
- `isPdf` and `PDF_MEDIA_TYPE` say whether bytes are a PDF by their header
  alone.

**The lint and format rules are `@formancy/code-style` 0.12.0, pinned, and
no longer a copy**
([0050](docs/decisions/0050-every-typescript-and-javascript-file-is-linted-and-formatted-by-the-rules-the-four-repositories-share.md)).
formancy.ai published the four repositories' shared rules as a package
with formancy 0.12.0, and its module is byte for byte the copy
`scripts/code-style/` held, so no rule changed and no file is formatted
otherwise. The root takes it at an exact version, as 0002 has it take
every upstream package, and the copy is gone: a rule now changes in
formancy.ai and arrives with a pin moved. A contributor installs it with
the other devDependencies. `scripts/upstream-deps.mjs` holds the root
manifest to exact `@formancy/*` versions too, which it did not read.

**Report's server keeps a template's draft and the images it declares**
([0049](docs/decisions/0049-a-templates-draft-is-kept-by-the-report-server-one-per-tenant-saved-by-compare-and-swap.md)).
Publication, versions and render jobs all start from a draft the server
holds, and two authors saving one template must never silently lose each
other's work, so the draft comes first, kept by compare-and-swap.
- **Five routes**, each taking the action of its name in the actions
  table: `GET /v1/templates`, the tenant's templates with each newest
  draft's revision and title; `GET` and `PUT
  /v1/templates/{template}/draft`; and `PUT` and `GET /v1/assets/{digest}`.
  A template is named by its report's own `id`, so there is one id and it
  is already lower case, and comes into being with its first save. One
  draft per template of a tenant, shared by its authors.
- **A save names the draft it replaces, by its revision and the digest
  of its report**, with HTTP's own preconditions: `If-None-Match: *`
  creates; `If-Match` replaces, holding the `ETag` a read or a save
  answered, `"<revision>-<64 hex>"`, the revision and the stored
  record's own digest; neither is 428; and a save from a draft another
  author has saved over since is 412 `draft-changed`, nothing written,
  with the revision that stands and no `ETag`. The digest is there
  because a revision is the number of a template's newest file, which a
  restore, a file removed by hand or a power cut has the store give
  again: a page that named the number alone would save over the draft
  given it since, unseen. So the bare revision is refused 400, and a 412
  sends no tag, since a tag comes only with the draft it names. The file
  store decides the swap by a hard link, as Formancy Data's versions, so
  of any saves from one revision exactly one wins without a lock, and
  the save compares the newest draft's digest just before it. Every
  revision stays on disk, and nothing prunes or deletes one.
- **A draft is checked on the way in and served as it was saved.** A save
  is held to report-spec's `validateReport`, its errors returned to the
  author alone; every image it declares must be kept for the tenant as
  the kind it declares, and a draft that declares a font is refused, since
  the server keeps no fonts yet: a draft it kept could otherwise never
  print in its face, nor print an image the runtime would refuse as
  another kind than its bytes. A read
  checks the record's format and the digest of its report's text and does
  not validate again, so a stricter report-spec later never locks a draft
  away. Each revision keeps `savedBy`, the token's subject, because the
  audit trail cannot say who saved and publication will need to: **a
  claim's value is now kept at rest in the store** and in its backups,
  never in a log, an audit event or a refusal.
- **Images are the tenant's, by digest.** A keep is read as the renderer
  reads it -- what the bytes are, the media type claimed, a PNG's or a
  JPEG's header, an SVG in `cleanSvg`'s form alone -- and kept only under
  the SHA-256 of its bytes, so a host can wire the builder's `ImageStore`
  to the server.
- **No body is read before the token is.** The identity and cross-origin
  checks run before parsing, so an unauthenticated upload is refused at
  once, and a refusal of a request that carries a body closes its
  connection. A page on a listed origin may now send `content-type`,
  `if-match` and `if-none-match` beside the token, the headers the routes
  read, and read `ETag`.
- **`@formancy/report-spec`'s `MAX_REPORT_BYTES`**, 256 KiB of a report's
  JSON, the draft's body limit: the least power of two at least sixteen
  times the largest report the corpus holds, measured, and a quarter of the
  mebibyte Fastify reads by default,
  because 0046 left the draft's limit to the format, which knows what a
  report is.
- **`@formancy/report-spec`'s `isDigest`**, whether a value is an asset's
  digest as a report declares one, `sha256:` and 64 lower-case hex digits.
  The server judges the digits a path carries by it, and its store names a
  file by it, because two patterns of their own beside report-spec's could
  drift apart, and a save that declared a digest the store's reading
  refused would be answered 500 rather than refused.
- **`@formancy/report-server-core`** gains the draft slice's wire types,
  `draftTag` and `draftVersionOf`, which write and read a draft's
  version as its `ETag`, its refusals and `ServerRefusal`, the four that
  carry a field; the use cases that decide a save, a read, a list, a
  keep and an image's read over a store's port, `TemplateStore`; and a
  dependency on report-spec, whose rules those use cases judge by, so
  that a route, a second store or a second server cannot judge
  otherwise. It depended on nothing before.
- **`FORMANCY_REPORT_STORE_DIR` is required.** The server keeps its store
  in that absolute directory, which must exist and be writable, and stops
  at start, naming the setting, where it is unset or does not open: **an
  upgrade that runs the server outside the image and does not set it
  stops.** The image sets it to `/var/lib/formancy-report`, the directory
  it already gave `node`, so that the drafts live where an operator mounts
  a volume; without one they go with the container, and under `--read-only`
  the directory must be one. The container gate saves a draft, restarts on
  the same volume and reads it back, keeps an image and reads it back, and
  saves on a read-only root. `openFileTemplateStore`, `StoredRecordError`
  and `StoreFileSystemError` are exported for an embedder, and the server's
  log names a stored file by its path inside the tenant's directory, never
  its absolute path, whose tenant directory is the unkeyed hash of the
  tenant claim.
- **Restore a store with the server stopped, and never remove a
  draft's newest file while it runs.** A revision is the number of a
  template's newest file, so a backup restored from before the newest
  save, that file removed by hand, or its name lost on power loss has
  the next save issue the number again. A page still holding the draft
  that went is refused `draft-changed` by its digest, unless the draft
  given its number since holds the same report to the byte, whose save
  goes through. Nobody needs to reload for that, but what the restore
  or the power cut took away is gone. And the digest is compared just
  before the store's swap, which is by revision alone, so a draft's
  newest file removed while the server runs can let a racing save win
  over a draft its author never saw.
- **`@formancy/report-client`**, a new package, as 0046 said would come
  with the draft's route:
  `createReportClient({ server, token, fetch? })` with `listTemplates`,
  `readDraft`, `saveDraft`, `keepImage` and `readImage`, each answering
  a value or the server's refusal, never throwing one. A save is from
  `null` or from a draft's version, `{ revision, digest }`, which the
  `Draft` a read answers and the `DraftSaved` a save answers are as they
  come, so a host passes back what it was given and never writes a
  precondition itself. No framework and no Node, depending on
  report-server-core and report-spec alone, so a host's page compiles
  against the server's own wire types. It follows no redirect, and
  throws before sending a token no bearer header can carry, because
  fetch would quote it in its error. The install gate checks it in a
  browser's host of its own, and runs it against the packed server.
- **The getting-started guide keeps a report's draft on the server.** A
  new section 6 shows a React host saving from the version it opened,
  creating a template with its first save from a blank it opens where
  the server has no draft, saying so when someone saved since, reloading
  into a new session -- never into the old one, whose undo would bring the
  stale text back -- and keeping the images the preview resolves from in a
  cache the builder's store fills, because the runtime's resolver cannot
  ask a server while a preview prints. The host draws Save, not the
  builders. Section 4's page now waits for its save, and its `save`
  answers whether the server took the report, by the status it answered,
  because a page that marked the document saved before the answer would
  offer nothing to save after a save the server refused. The install gate
  compiles and bundles it with the rest of the React page, so the guide's
  React install line now names `@formancy/report-client`; the validation
  section is now section 7.

**CI fails a change that breaks the lint rules or the format**
([0050](docs/decisions/0050-every-typescript-and-javascript-file-is-linted-and-formatted-by-the-rules-the-four-repositories-share.md)).
Style was held by habit, and a promise nobody awaits, an `any` from a
parse, a method handed off its object or an object printed as "[object
Object]" by nobody. `verify` now runs `pnpm lint`, ESLint 10 with
`@eslint/js`'s recommended rules and typescript-eslint's type-aware ones,
every one at error, and `pnpm format:check`, Prettier 3.9 over every
TypeScript and JavaScript file, at 160 columns, without semicolons, in
single quotes; `pnpm typecheck` now checks the vitest, Vite and tsdown
configs too. The rules and the style are the four formancy repositories'
shared ones, `scripts/code-style/`, a copy of Formancy Health's until
formancy.ai releases them as `@formancy/code-style`; nothing a host
installs carries them. Every file was formatted in one commit, which
`.git-blame-ignore-revs` has blame skip, and every finding was fixed; no
real bug was found, and the one change a host may meet is `this: void`,
below. A branch begun before the format takes `main` through
`scripts/prettier-merge.mjs`, Formancy Data's, which formats each side of
a file before git merges it, so that only a line both sides changed is a
conflict (`CONTRIBUTING.md`); and the pull request that brings the format
merges with a merge commit, so that the commit blame skips is the one on
`main`.

**A session and an editor are handed to a store hook as bare functions, and
their types now say so**
([0050](docs/decisions/0050-every-typescript-and-javascript-file-is-linted-and-formatted-by-the-rules-the-four-repositories-share.md)).
`ReportSession.subscribe`, `document` and `hash` (the guide passes
`session.hash` so), and `ReportEditor.subscribe` and `state`, are declared
`this: void`, because React's `useSyncExternalStore` and every hook like it
takes them off the object and calls them alone; the linter's
`unbound-method` found the React builder and the Studio doing exactly that
(the Angular builder passes nothing detached). Both stay methods, so an
implementation with a narrower parameter still compiles. What `this: void`
refuses is an object literal written in place whose `subscribe`,
`document`, `hash` or `state` reads `this`; a class, a closure or an arrow
function is unaffected, and nothing in this repository was. The cases are
`implementable.test.ts` in report-core and in report-builder-core: the one
whose implementation takes a narrower parameter fails the typecheck when
the members are turned into function-typed properties, and an
`@ts-expect-error` per member fails it when `this: void` is lost; the one
with a class says that a class still implements them, and fails under
neither.

**Report takes formancy 0.11.0.** The upstream `@formancy/*` packages
move from 0.7.0 to 0.11.0, exact, for what 0.7.0 was taken for:
`@formancy/spec` for report-spec's report hash and for report-forms,
which reads a formancy form; `@formancy/expressions` for report-core and
report-runtime; `@formancy/themes` for the Studio, the pages and the
getting-started guide's install lines. formancy's builder writes spec 5
from 0.8.0
([formancy.ai 0201](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0201-spec-5-freezes-with-the-batch-it-opened-for.md)),
which every reader at 0.7.0 refuses, so a report pinned there could print
none of the submissions of a form authored since.

- **A report reads, drafts and reviews a form at spec 5**
  ([0004](docs/decisions/0004-three-version-lines-each-refused-when-unknown.md),
  [0042](docs/decisions/0042-a-report-reads-a-formancy-forms-submissions-against-the-exact-version-that-collected-them-as-the-host-hands-them-over.md)).
  report-forms reads what its pinned validator reads, now spec 1 to 5,
  and refuses a spec 6 form naming both. Spec 5 adds properties alone,
  each for the person filling a form in -- help text, an example, an
  autofill purpose, a default, a shuffled order, an option chosen on its
  own, a rule's message -- and no answer holds anything spec 4 did not:
  the draft of a spec 5 version is its spec 4 twin's but for the version
  it names, and a version that moves to spec 5 for them prints, though
  formancy's diff calls each field it touched changed. A default left alone is stored as the person's
  answer, indistinguishable from one chosen
  ([formancy.ai 0197](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0197-a-default-is-where-something-fresh-starts.md)),
  and prints as one.
- **A submission reads as it did.** From formancy 0.8.0 every answer has
  the shape its type says
  ([formancy.ai 0189](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0189-every-answer-has-the-shape-its-type-says.md)),
  and report-forms already refused an answer of another JSON type for
  each kind it prints. From 0.11.0 a computed repeater's rows carry an
  `_id`
  ([formancy.ai 0218](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0218-a-computed-repeater-is-the-rules-row-by-row.md)),
  and a row is never keyed by its id, so rows stored with one and without
  both print. A host whose formancy server is 0.8.0 or later need not
  keep every version itself: the server serves each version's document
  and hash by its number
  ([formancy.ai 0207](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0207-a-versions-document-can-be-read.md)).
  The bridge still fetches nothing.
- **An empty string is refused as a choice's answer**, as
  `invalid-answer`, whatever the choice offers. formancy's engine refuses
  it from 0.8.0, a value no control writes, and an unanswered choice is
  null or absent; report-forms printed it as the value of a choice that
  offers no options, so a field declared never null printed blank where a
  final render should refuse.
- **A report's hash is the one it was.** `schemaHash`'s code is 0.7.0's:
  `hash.test.ts`'s pinned digest held, and so did the site visit
  starter, which names its form version by that hash.
- **An expression evaluates as it did.** `@formancy/expressions`
  0.11.0's code is 0.7.0's but for the comments its build no longer
  keeps
  ([formancy.ai 0208](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0208-the-published-javascript-carries-no-jsdoc.md)),
  and its type declarations are the same.
- **The Studio and the pages look as they did.** `@formancy/themes`
  0.11.0's `room.css` is 0.7.0's, and its `workbench.css` gains one rule,
  for a part of formancy's logic panel no builder here draws.
- **A host that installs `@formancy/report-data-provider` still gets a
  second `@formancy/spec`**, 0.5.0 through Formancy Data 0.1.0, until the
  provider takes a Data release built against a newer one.

**Report has a server that knows who is asking**
([0046](docs/decisions/0046-report-has-a-server-of-its-own-over-the-hosts-verified-identity.md),
[0047](docs/decisions/0047-report-server-verifies-the-hosts-token-with-formancy-datas-data-identity-0-3-0.md)).
The 0.3.0 server slice -- drafts, publication, render jobs, artifacts --
needs, before any of it, a server that knows which person of which tenant
is asking and what they may do. Two new packages:
- `@formancy/report-server-core`, with no Node and no framework: the
  actions table -- three capacities, author, publisher and administrator,
  which the operator gives to the host's roles, and every action with the
  capacities that may take it, an unknown action denied to everybody and
  no capacity implying another -- `can`, `capacitiesOf` and `actionsOf`;
  `ReportIdentity`; the wire a client compiles against, `/v1`'s routes,
  `WhoAmI` and every refusal's code and fixed sentence; and the audit port.
- `@formancy/report-server`, on Fastify 5.12.7 and @fastify/rate-limit
  11.2.1: `GET /health` and `GET /v1/whoami`, which answers the subject,
  the tenant, the roles, and the capacities and actions the table gives
  them, so a wrong issuer, audience, tenant claim or role mapping shows
  before anything depends on it; `HEAD /health` too, for a monitor that
  probes with HEAD. Every other method and path is the one 404, a body
  that quotes nothing of the request, answered before any body is read,
  counted by the rate limit and its connection closed, so a broken, a
  large or a slowly sent body costs a client its quota and holds nothing
  open. A path with anything a proxy could normalise -- an escape, a dot
  or empty segment -- is the one 400, `path-not-plain`, before any route,
  by formancy.ai-data 0037's rule; a request Node's parser cannot read is
  the fixed `bad-request` refusal, `no-store`; and a request that takes
  longer than Node's own 300 s to arrive is cut.
- **The host's token, verified by Data's own verifier.** The server
  depends on `@formancy/data-identity` at exactly 0.3.0, which Formancy
  Data released for this (formancy.ai-data 0091), so one host's token is
  verified by both servers under one implementation of Data's rules: the
  algorithm pinned by the key's kind, `sub` and `exp` required, a short
  secret and key confusion refused, a key set selected by `kid` and read
  again on SIGHUP, nothing fetched. Its identity settings are Data's
  names under `FORMANCY_REPORT_`, each read by Data's rule, beside two of
  Report's own: `FORMANCY_REPORT_ROLES_CLAIM`, which Data's server does not
  have, and `FORMANCY_REPORT_ATTRIBUTES`, which maps `tenant` alone, once.
  The licence guard admits Data's licence for the
  server's data-identity, at that version and by its licence file's digest,
  beside the provider's client, each for its own package alone. **Running
  the server in production needs a production licence for Formancy Data
  as well.**
- **The tenant is required.** `FORMANCY_REPORT_ATTRIBUTES` maps `tenant`
  to the claim every token names it in; a token without it is refused with
  the same 401 as a forgery, because a token that forgot its claim would
  otherwise be a tenant of its own. A single-tenant host puts a constant in
  its tokens.
- **The audit trail never holds a value.** One log line per request an API
  route answered, a client that left included: the route, the status, the
  outcome's code, and who asked by HMAC-SHA-256 under
  `FORMANCY_REPORT_AUDIT_KEY`, over the values as a JSON array so that no
  two people share a reference, or nobody without a key, since a tenant
  and a subject are claims' values. The key is at least 32 bytes and is not
  the identity key, because it is all that keeps a reference from being
  reversed, and whoever is given it to read the trail must not be able to
  sign tokens. Formancy Data's trail names its actor plainly; Report's
  does not.
- **As Data's**: the rate limit, 600 a minute unless set; the trusted
  proxies; the origins a page may call the API from; `no-store` on every
  answer. **Its settings are read once**, by `main.ts`; an unconfigured
  server stops with a line naming each setting it needs, and a
  `FORMANCY_REPORT_` variable it does not read stops it too, so a misspelt
  one is found at start; a secret reference to one of its own variables,
  which holds no secret, stops it as well, and so does a list of trusted
  proxies whose entries together trust every IPv4 or every IPv6 peer, as
  Fastify's @fastify/proxy-addr matches one: `::/1`, which it compares
  with no IPv4 peer, starts. An embedder's options are held to the same
  rules before anything is built, and `logger` is `{ stream }` or absent,
  since Fastify's own `false` would turn the log on here. The
  defaults are labelled: the rate limit, the preflight's lifetime and the
  image's health check are Data's, not measured here; the request timeout
  is Node's own; the port, 4392, is a choice.
- **The image**, `packages/report-server/Dockerfile`, on Node 26.12.1 at
  its digest (the packages stay at Node 22.13 or later), running as `node`,
  carrying `LICENSE.md` and `NOTICE`, owning the store's directory and
  nothing of its own code, which is root's, so a process made to write
  cannot rewrite the server; it runs on a read-only root file system. A
  new gates job, `container`, builds it from every checkout and runs it
  (`scripts/container.mjs`), and the release report fails a run whose
  container gate did not make every check, or whose image ran another
  Node than the Dockerfile's base or as another user than `node`. This
  release does not publish the image; a later one signs and publishes it
  by digest.
- The install gate gains a `server` host: the packed server and what it
  declares and nothing else, type-checked against Node's types with
  `skipLibCheck` off, started in its own process and asked over a socket.
- The API and the server's records are a fourth version line (0004): every
  route under `/v1`, and every record the server will keep carrying a
  `format` refused when unknown.

**Every product page links formancy.ai's legal notice and privacy notice
from its footer, in its own language.** They were linked in English on
every page, from outside the footer's list, and from addresses the pages'
link check did not name, which refused every page. The footer now lists
them beside the licence and the changelog, saying in the page's language
that both are in English; `links.ts` names their addresses, and the
checks refuse a page whose footer leaves either out.

**A report refuses a submission whose form version moved a field it
reads, until its author reviews the change**
([0048](docs/decisions/0048-a-form-version-that-removes-moves-or-retypes-a-field-a-report-reads-blocks-that-reports-submissions-of-it-until-reviewed-anything-else-prints.md)).
The bridge refused such a version per render (0042), and nothing lifted
the refusal but the report changed by hand -- which, reading the new
path, broke every older version's submissions.
- `reviewFormVersion(report, { form, formHash?, versions })` in
  `@formancy/report-forms` compares a new version, through formancy's
  `diffSchemas`, with every version the report names -- the one its
  provenance says it was made from, and each a review named -- which the
  host hands over; one missing is refused as `missing-version`. Any other
  version the host keeps is worth handing over too: a followed rename
  keeps it reading where it read. It answers `compatible`, `review` or
  `blocked`, and an item for each field the version moved, removed,
  retyped, relabelled, reused or added, and for the form's id where it
  changed, naming the report's field and the diff's kind and never a
  label or an answer, which may name a person.
- **Only what the per-render check refuses blocks**: a version that
  removed, moved or retyped a field the report reads. Every other
  version prints, reviewed or not -- the plan's FB-Q5, since an accepted
  review per form release is one hosts would automate away.
- **Each resolution is a report-core command as data**, with the report's
  hash it was computed against, applied through a session with that
  hash as `expectedHash`: a stale one is refused, an invalid one refused
  whole, and each is one undo step. A rename the form's author declared
  (`renamedFrom`, of the field or of a group or repeater holding it) is
  offered first and labelled `declared`, and never followed by itself
  (plan 13.6). Followed, it moves the binding to where the field is now
  and names every other version it was handed at the old path, but one
  that already holds the field where the rename put it, so a later
  version that keeps the field there prints without another review, and
  a key the rename vacated is never read as the field. A path is never
  guessed from a name; the path a version the report names reads, where
  formancy's diff finds the same field, is offered next, for a version a
  followed rename did not know. Printing nothing of the field from that
  version, another type every version reads -- saying which versions'
  text answers it would refuse -- and the field removed with everything
  that reads it are offered beside them, and nothing the session or the
  compiler would refuse: printing nothing of a decimal compared with
  `==` is not offered, a nullable decimal losing `==` (0009). A field the
  QR-bill or the e-invoice reads is offered a rename and nothing else,
  since anything else would change what the bill or the invoice says;
  the detail's repeater, removed or retyped, is offered its rename and
  nothing else, and its refusal says so.
- **A relabel is offered, not applied**, for each text that still says an
  old label -- the field's own, a line's label before the run that prints
  it, a column's heading -- and a field the version added is said and
  never added: no generated base is kept to merge into (FB-Q6). A field
  that prints from one formancy calls new since a version the report
  printed nothing of it from is said, never relabelled.
- **The override is the report's** (FB-Q4): a field's binding, or the
  detail's, may say for one version, keyed by its `schemaHash`, where that
  version holds the field -- `{ path }`, the binding's own among them, for
  the version a followed rename moved it to -- or that nothing of it
  prints from it -- `{ omit: true }`, which needs the field nullable -- or
  where its rows are -- `{ repeater }`. report-spec validates the shape (a
  new code, `invalid-form-override`, at most `MAX_FORM_OVERRIDES`, 64),
  the report's hash covers it, and the per-render check reads it; every
  version not named reads the binding's own path. Its refusal of a field
  now names the review that would lift it. A report with an override is
  refused whole by 0.2.0, as `unknown-property`.
- **report-core gains two commands and a reader.** `batch(report,
  steps)`, a descriptor `{ command: 'batch', args: [steps] }`, runs
  several descriptors as one command, validated once at its end and
  refused whole with the first refusal: a transaction written down, so a
  resolution of several commands travels as data and is one undo step.
  At most `MAX_BATCH_COMMANDS`, 1,000, chosen; a step that throws on what
  the steps before it left is refused, never thrown; `PART_COMMANDS`
  lists it for the QR-bill and the e-invoice, as it lists
  `replaceDocument`. `removeFieldWithReaders(report, role, id)` removes a
  field with every component, column, footer cell, sort key, group and
  aggregate that reads it, a style rule alone and a footer row it leaves
  empty whole, the readers found by the diagnostics' one walk and the
  parser the compiler asks, never a second reading of CEL; a field the
  QR-bill or the e-invoice reads is refused as `read-by-part`, a new
  refusal code. `fieldReaders(report)` is that walk kept for many fields,
  with the expressions a change of a field's type reaches, which
  `compileReport(report, only)` compiles alone: a review compiled the
  whole report once a resolution, and one at the format's bounds did not
  finish in ten minutes.
- `@formancy/report-forms` now depends on `@formancy/report-core`, whose
  commands a review's resolutions are and whose compiler judges them.
  `generateReport` now refuses a label holding a direction override or
  isolate, or a line or paragraph separator, as `label-unprintable`, as it
  refuses a control character: no font draws one, and a direction control
  shows a label in a builder in another order than it prints. A review's
  relabel is held to the same rule.
- **What it costs.** A field a version removed blocks every later version
  that lacks it too, each reviewed in turn, or the field removed; a field
  the QR-bill or the e-invoice reads blocks until the part is changed by
  its own commands; a retype is judged by kind, never by answers; a key a
  version vacated unreviewed and a later one reused prints as the field;
  and a review of a report at the format's bounds whose every field is
  never null took close to a minute (0048 has the measurements).
- **Proved on the PDF**: the corpus gains the site visit's version 3,
  which renames the inspector's group the technician's, declared; a
  version-3 visit is refused by the starter made from version 2, and,
  its review's declared renames applied, prints the technician's name and
  licence from their new paths (`review-pdf.test.ts`). The install gate
  reviews a version with the packed bridge and applies its resolution
  through the packed report-core's session.

**A report prints its sans, serif and mono text in fonts a host approved,
embedded from their bytes, and refuses what it cannot print in them**
([0043](docs/decisions/0043-a-report-maps-its-font-tokens-to-fonts-the-host-approved-pinned-by-digest-and-the-renderer-embeds-them.md)).
A firm prints in its own typeface, so the definition's `fonts` maps each of
its three font tokens to the faces a host approved -- `font/ttf` assets
pinned by digest, like a logo -- and the renderer embeds them. The report's
hash covers the map, so "the same report renders the same PDF" survives a
firm swapping its typeface. The runtime hands each face's bytes over through
the host's asset lookup, now `AssetResolver` (with `ImageResolver` kept as
an alias for a release), reading each with report-spec's `readFont` before
it hands it on; the renderer reads it again in every render, keeping
nothing of it for the next, embeds it through pdfmake's virtual files under
names of the render's own, and refuses, naming where: a face a report
prints but does not map (`missing-face` at validation, `unsupported` at
print, never a faux bold), and a character the face has no glyph for,
naming the face. A report prints Latin, Greek and Cyrillic, with the
punctuation, symbols and marks written with them, and nothing else, by an
allowlist of Unicode blocks (`font-scripts.ts`, from `Blocks.txt` 18.0.0):
right-to-left, shaping and CJK scripts, the bidirectional controls and any
script nothing here has proved are refused in every face. A report that
maps nothing prints exactly as before -- `sans` is Roboto, `serif` and
`mono` refused, every character Roboto maps printed -- though a character
in another script is refused in new words, and the QR-bill's slip and the
EPC caption keep Liberation Sans whatever `sans` maps. **The reason:**
without this a firm's letterhead could not carry its own type, and 0040
read a font only so that a report could one day name it; this is that day,
and it is held to the one rule 0040 wrote so a builder, a host and the
renderer cannot disagree about what a font is.

Closing the risks [0040](docs/decisions/0040-a-font-is-read-by-report-specs-own-reader-which-says-what-it-may-be-embedded-as-and-which-characters-it-draws.md)
left open, before a report may name a host's font: fontkit runs a face's
layout tables at print -- GSUB, GPOS, kern and the AAT `morx` state machine
-- and a crafted one could make a render never end or throw out of pdfmake;
the renderer now strips those records before it embeds a host face, so
fontkit builds no engine to run them, and a `morx` that never advances and
a GSUB fontkit throws on both render. And a subset holds every glyph a
printed character reaches, so report-spec's reader now bounds a font's
outlines together -- `MAX_FONT_POINTS`, `MAX_FONT_OUTLINE_WORK` and
`MAX_FONT_COMPONENTS`, refused `too-large` -- since one 'A' of a font it
accepted took PDFKit 162 s to embed; no font of the 412 the reader accepted
on one machine on 22 October 2026 is refused by them. What the strip loses -- ligatures,
kerning, contextual shaping -- is what the refused scripts would need and
nothing the Latin, Greek and Cyrillic a report prints does. A CFF `.otf`
stays refused until the reader reads CFF outlines and the e-invoice gate
proves a CFF face in a PDF/A-3b; a host-font variant proves a TrueType face
embeds in one. No serif or mono face is shipped, and there is no fallback
across faces. A face's line, its ascender less its descender, is held by the
reader to rise above its baseline and to be half an em to four ems tall
(`MIN_FONT_LINE`, `MAX_FONT_LINE`, which every one of the 425 fonts measured
on one machine on 22 October 2026 falls inside), and the renderer counts each line toward the page limit by
the face it prints in, since a crafted line of nothing let a report far past
its page limit print on one page, every line over the last, and a short face
lowered the bound of every line in Roboto beside it. PDFKit draws two faces of
one PostScript name as whichever it opened first, so a host face whose
PostScript name, in any of its records -- report-spec's `readFont` now hands
back every one, `postScriptNames` -- is another face's of the render with
other bytes, the renderer's own Roboto and Liberation Sans included, or is
`null` or a name every object has, is refused `invalid-asset`: a sans of
Liberation Sans's name and a line of its own had laid a QR-bill's slip out in
that line and lost 7 of its runs, so a host's own Roboto or Liberation Sans of
another release is refused too, and the renderer's own bytes of either print
as the renderer's, kerned. A table's cells are walked once, by the walk the
renderer builds the table from, for its text, its tallest line and the page
bound, since the check had taken a row's cell styles in place of its style
and let a 96 pt line vanish that 0.2.0 refused. And a style's size is held to
the format's 4 to 96 pt (`MIN_FONT_SIZE`, `MAX_FONT_SIZE`, which the runtime
now hands on), since the page bound counts a line by its size and a document
made otherwise put 20,000 paragraphs of 0.001 pt on one page. And one font
asset id handed to the renderer in two byte strings, which only a document
built by hand can do, is refused `invalid-asset` naming the asset, since the
renderer reads a face by its id and printed the second in the first's bytes.

**A table whose row has a line no page holds under the table's repeated
header is refused, where the line was dropped without a word**
([0011](docs/decisions/0011-report-render-pdf-draws-the-document-and-refuses-what-it-cannot.md)).
pdfmake repeats a table's column header at the top of every page the table
reaches and lays a row that may split out line by line, so a line that fit
the body alone but not under the header went on from page to page and was
dropped: in Roboto, with no host font, a 40 pt header over two 40 pt rows
printed five pages of the header and no row, and the render succeeded; a
host's face of a taller line reaches it at smaller sizes. The renderer now
refuses such a table as `content-too-large`, naming the table, the row and
its kind, the height the line needs under the header -- the header as
measured, the line, its padding and three rules -- and the body's height.
It keeps a point for rounding, as the table's plan does, so a line within
a point of fitting is refused though pdfmake would have printed it. No
corpus fixture's or starter's PDF changed.

**A report's e-invoice is edited field by field in either builder, and
the account it shares with its payment codes is changed in one step**
([0044](docs/decisions/0044-a-person-edits-a-reports-e-invoice-in-either-builder-one-term-a-field-in-groups.md)).
Until now an e-invoice could be changed only in the definition (0027), and
in a report with one the QR-bill's IBAN could not be changed at all, since
the validator holds every payment code printed with an e-invoice to its
account (BT-84) and each edit is validated whole. Its row now stands in the
outline after the payment part's, "E-invoice"; it prints nothing of its
own, so it has no band, moves nowhere, and Delete removes it in one undo
step. Its fields are every term of either kind, Factur-X's and
XRechnung's, 0037's and 0038's among them, in groups: the seller and the
buyer, the seller's contact, each VAT category with Move up, Move down and
Remove and the list's Add, the lines, whose identifier, unit and category
are read from a detail field or an expression, the payment instructions,
and an XRechnung's own terms first. An IBAN typed into the e-invoice, its
QR-bill or an EPC QR code is now the account all of them pay, written by
report-core's new `setPaymentAccount` in one undo step, "Change IBAN", so
that they agree after every edit and a proposal's review finds the change
of whom an invoice is paid by under one command's name; an account one of
them cannot take is refused on the field typed into, in that one's rule.
It changes no BIC, so an EPC QR code's BIC of another country refuses the
new account until the BIC is changed or emptied. Where any of them reads
its account from the data, the command is refused as `read-from-data`, a
new refusal code, rather than write over the binding, and the field typed
into writes its own account alone, which the render compares with the
data's; beside such a place, two written accounts are held to each other,
and one changed alone is refused. A field's refusal is said in the words
of its own place's rule first -- on the bill's IBAN, that a bill pays
Swiss and Liechtenstein accounts, not that an EPC QR code's BIC is now of
another country. In a report with an e-invoice the palette's EPC payment
code pays the e-invoice's account, with its BIC, and is unavailable until
the e-invoice gives payment instructions, and Add QR-bill gives the bill
the e-invoice's currency and account, since the account that pays nobody
and SIX's example in francs were refused there in every place. Only the
e-invoice's totals and its lines are held to the page (0027): a seller, a
date or a bank the page prints in its own words is accepted changed in
the e-invoice with no warning, so the XML may then name another than the
page, and the person changes both. An e-invoice is edited and never made from nothing, since a
report needs a table and printed totals shaped for one: the Studio's new
starter "E-invoice", the corpus's "Rechnung (ZUGFeRD)" sample, is where
to start, and the e-invoice gate judges its PDF/A-3b as every starter's.
report-core adds `putEInvoice`, `updateEInvoice` and `removeEInvoice`,
listed in `PART_COMMANDS` with `setPaymentAccount`. report-builder-core's
`REPORT_LEVEL_PARTS` holds `eInvoice`, a property group's one `action` is
now `actions`, each with `available` and `then`, where the keyboard goes
once it is done, which both builders follow, and three actions edit a list
item by item (`addItem`, `removeItem`, `moveItem`); an Add the state marks
unavailable is refused as `unavailable`, saying why, and an add or a
removal the validator refuses says what was not done ("Did not add VAT
category 4: …"), where it said "was not changed", a bill's debtor's too. The
published `report-builder.css` draws no label of its own on a container
no taller than two labels, as each of the e-invoice starter's totals is,
whose label stood over the label of what stands at the top of its last
column; a host that styles the design view sees such a container
unnamed on the canvas. In the Studio, the Preview's list of what a render
lacks is one tab stop, so a keyboard reaches and scrolls it where it holds
no button, as an e-invoice's preview's one warning does. A contact, payment
instructions or an exempt or reverse-charged category added in a builder
hold the editor's placeholders until replaced, and nothing warns of them;
the German and French words have not been read by a native speaker.

**A person starts a report from a formancy form, and it says which form
version it was made from**
([0045](docs/decisions/0045-a-report-generated-from-a-formancy-form-is-a-deterministic-first-draft-and-what-it-left-out-is-listed.md)).
The bridge could read a form's submissions into a report (0042), and
nothing wrote that report: its binding, field by field, was written by
hand. `@formancy/report-forms` now generates one.
- `generateReport(form, { id, locale, detail? })` reads the version as a
  submission's is read -- validated by the pinned `@formancy/spec`, named
  by the hash computed of it -- and writes a first draft in the form's
  model order, never a layout it names: the form's title, a line of label
  and value for each answer, its label from the version in `locale`, a
  section for each group, a matrix and ticked boxes, nothing for a page,
  which is a step of filling the form in and never a page break, the
  table over the repeater `detail` names, `{ kind: 'repeater',
  repeater }`, or one row per submission, `{ kind: 'submissions' }`, and
  the pages counted in the footer. A yes or a no prints as a box, `[x]`
  or `[ ]`: the format has no word for yes in a report's language, and
  the generator invents none. A date prints in the report's locale, a
  decimal to the places its step and its least value have.
- **The table stands on a page that gives its columns room.** The
  renderer breaks no word in a table's cell, a heading's included, and a
  draft of the site visit read one row per submission passed every
  check and was refused when it printed, at its fourth column of
  thirteen. So a table of up to six columns stands on a portrait A4
  page and of up to nine on a landscape one, said, each column 80 pt,
  which holds a heading's word of 72 pt, measured; a table of more is
  refused. A wider word, a heading's or an answer's, is still the
  renderer's to refuse when the draft prints.
- **It names the version and reads its submissions.** Its provenance is
  `{ kind: 'form', form, formHash }`, the hash computed here, and its
  datasets carry the binding 0042 reads, so `readSubmission` reads a
  submission of that version into it. A field is declared never null
  only where the version proves it answered: required, and no visible
  rule on it, its group or its repeater, and no skip rule on its page,
  since formancy prunes what a rule hides.
- **The same version and options give the same report**, to its
  `reportHash`; a version that differs only in what the draft does not
  hold, an option's label, gives the same report naming that version.
- **What it left out and assumed is listed**, in `notes`, each a code of
  `NOTE_CODES`, the place in the form and a sentence: a static text, a
  file, a signature, a ranking, ticked boxes of nothing, a repeater the
  table does not read; each number's reading, each box, a hidden field
  the person never saw, labels in the form's default language, a label
  had from a key or a value, a landscape page, a blank title, layouts
  not followed, fields declared always answered. No note quotes the
  form's words: a label, an option, a value or a locale may name a
  person, and a note ends up in a log.
- **Its labels, as one line prints them.** A run of white space in a
  label is one space; a label longer than a field's label holds prints
  whole on its line, and the field is labelled shorter, said, where the
  first draft refused the whole form for one long consent question.
- **Refused, never cut to fit**: a form whose draft would declare more
  than 64 fields, a table wider than a page, more components than a
  region holds, a column headed longer than 200 characters, a label of
  a character no font draws, a field past a binding's 16 keys, a member
  whose field's key leaves no room for its id, two fields of one id --
  never renamed by likeness -- and a form or a repeater holding nothing
  a report prints, each by a code of its own. A member's id is its
  field's key and its value only where every member's value is a field
  key, and its place for every member otherwise, so an id of a value and
  one of a place never meet in one field. The form is untrusted, read as
  a submission's version is, a grid's columns ordered in time linear in
  them: formancy's own ordering took 40.7 s for the most a form may
  hold.
- **A refusal of the form names no catalogue's words.** formancy's
  validator points into a form by what it holds, a message's id among
  it; a refusal of a read or a generation is named at where it points,
  cut before a catalogue's locale or a message's id, which may be a
  name.
- No generated base is kept: a later version of the form will be
  reviewed against the report itself, the plan's FB-Q6.

The Studio gains a starter, **Site visit**: the draft of the corpus's
site visit form, version 2, in Swiss German, its table over the
findings, with a version-2 visit read into it. Its PDF is held like
every starter's, on the page by PDF.js and in the browser gate in both
builders, and the e-invoice gate draws it as a variant; the README shows
its picture, and the pictures of the Studio were taken again by their
script, since each lists the picker's starters. report-forms' tests hold
the corpus's copy of the draft equal, by its hash, to what the generator
writes. The bridge's `readParts` moved to `json.ts`, and `planRepeater`
hands over the repeater it found; neither is exported. The e-invoice
gate's reader of veraPDF's report sorts a job's failed rules, which
veraPDF lists in no fixed order from one run to the next: recorded
again for the new variant, a control's two rules came the other way
round, and the judges' test, which compares them in order, failed with
no file changed.

**A report's data can be read from a formancy form's submission, against
the exact form version that collected it** ([0042](docs/decisions/0042-a-report-reads-a-formancy-forms-submissions-against-the-exact-version-that-collected-them-as-the-host-hands-them-over.md)). A report
printed from a formancy form had nothing between the form and the
report: no mapping from formancy's field kinds to the report's types, no
reading of a submission against the version that collected it, and no
refusal when a later version moved a field the report prints. The new
package `@formancy/report-forms` reads them, fetching nothing: the host
hands over the version and the submission, since formancy 0.7.0's server
serves its current version's schema alone.
- `readSubmission(report, { form, formHash?, submission: { id, data } })`
  reads a report of one submission, its answers in the header and one
  repeater's rows in the detail; `readSubmissions(report, { forms,
  submissions, complete })` one row per submission, each paired with
  its version by its hash. The data is `host-captured`, since a stored
  submission is one document written at one moment, and its source names
  each submission, the form's id and the version's hash, which the
  manifest carries (0041).
- **The version is computed, not trusted.** Each form is validated by the
  pinned `@formancy/spec`'s `validateSchema` and named by the `schemaHash`
  of exactly what was validated; a hash the host gives that differs is
  refused as `hash-mismatch`. A form of a spec the validator does not
  read is refused naming both versions (0004), so forms at spec 1 to 4
  read, one Formancy Data generated at spec 3 among them.
- **Checked per render, before an answer is read.** A field the report
  reads that the submission's version lacks, holds in another scope or
  holds as another kind is refused as `version-lacks-field` or
  `version-retypes-field`, naming the field and the version's hash, until
  the report is changed: nothing prints wrong while the review that would
  resolve it is still to come. A version that changed nothing the report
  reads prints. An answer under a path the version has no field for, or a
  matrix's answer holding a row the version has none of, is
  `unknown-answer`: the submission is another version's. The scopes a
  version is read by are held to formancy's own `modelDataPaths` by a
  test.
- **The mapping, decided once.** Text and hidden values as strings, or as
  integers and decimals held to their one spelling; a choice's label from
  the submission's own version in the report's locale, or its stored
  value; a matrix row's column; a ticked option as a boolean; a date and
  an instant; rich text as its plain text. A file, a signature and a
  ranking are refused as `unsupported-field`. The README's table of it is
  held to what the bridge reads, every kind at every report type.
- **A number by its digits, or refused.** A formancy number is a double:
  a safe integer prints as its digits, and a decimal nearer zero than
  2^53 as the shortest one that is the double when it has at most 15
  significant digits, which every decimal of at most 15 significant
  digits a person typed comes back as, a property test proves; a computed
  `0.1 + 0.2`, and a double past 2^53 for either field, is
  `inexact-number`, never rounded. A number typed with more digits was
  rounded when formancy stored it, and prints as that double where its
  shortest decimal is short: a typed `0.10000000000000001` prints `0.1`.
  A form that must print more digits holds them as text under a decimal
  pattern, as Formancy Data does.
- **Untrusted, both.** A getter is refused and never run, an own
  `__proto__` refused, a key such as `constructor` read as the answer's
  own, rows bounded by `MAX_DETAIL_ROWS` before one is read, a string
  answer by `MAX_STRING_LENGTH` before it is read and a rich text before
  formancy's parser reads it, a host's `labels` that throws refused as
  `unresolved-label`, and no message or path holds an answer, a key
  inside one included. A read takes time linear in what it is handed:
  each version's scopes and option lists are indexed once. Reading one
  submission of 100,000 rows took a median of 966 ms, and 100,000
  submissions 2,135 ms, from the built package on an Intel i9-10900K under Node 24.21.0 at about a tenth of its load from other work, on 22 October 2026.
- **At least one submission.** `readSubmissions` refuses a list of none
  as `invalid-input`, since the source the runtime holds names each
  submission (0041), rather than hand over data the runtime would refuse
  at a path the host never wrote.

The binding is the report's: a dataset contract may say what of a
submission it reads, `form: { kind: 'submission' }`, `{ kind: 'repeater',
repeater }` or `{ kind: 'submissions' }`, and each of its fields where,
`form: { path, member?, read? }`, `read: 'value'` printing a choice's
stored value and its label printing otherwise; `read: 'label'` is
refused, so that one binding has one spelling and one hash. report-spec
validates its shape, with three new codes, `invalid-form-path`,
`incomplete-form-binding` and `misplaced-form-binding`, and exports
`isFormPath`, `DATASET_FORM_KINDS`, `FORM_READS`, `MAX_FORM_PATH_KEYS`
and `MAX_FORM_MEMBER_LENGTH`, the last formancy's own bound on a row's
or an option's value, held to the validator the repository pins; it is
part of the report's hash, and 0.2.0 refuses a report that carries one.
The runtime exports `isSubmissionId`, the rule a source holds a
submission's id to, and `SUBMISSION_ID_SYNTAX`, the words a refusal says
it in, both of which the bridge reads. The corpus gains a site visit form in two
versions, the second relabelling a choice, with submissions of each and
a report of them; a version-1 visit's PDF prints version 1's label, read
back with PDF.js.

**A report's QR-bill is selected and edited field by field in either
builder**
([0039](docs/decisions/0039-a-person-selects-a-reports-qr-bill-and-edits-it-field-by-field-in-either-builder.md)).
Until now a bill could be changed only in the definition: the design view
drew where its slip prints, and nothing edited it (0022). Its row now
stands in the outline after the regions, "Payment part", and its band on
the canvas selects it; every walk of the outline takes it, it moves
nowhere, and Delete removes it in one undo step. Its fields are every term
of the bill, in the order its code holds them, the creditor and the debtor
each a group; the debtor is removed and added back, from SIX's example, by
its group's button. A report without a bill offers Add QR-bill in its own
properties, which adds SIX's third example, since a bill of blank texts is
refused, and selects it with the keyboard on its IBAN. An IBAN of the
wrong country, length or check digits is refused on its field in
report-spec's words, and in a report with an e-invoice it is the
e-invoice's account too, changed with it (0044, above); nothing asks the person to confirm a changed
IBAN, since a valid account of someone else's would pass any such question
-- who may change whom a bill pays is your application's to decide. SIX
pays a QR-IBAN with a QR reference and nothing else, and an IBAN never
with one, so an IBAN of the other kind typed takes the reference with it
in the same undo step, and the live region says so: a QR-IBAN gives the
bill SIX's example QR reference, an IBAN takes a QR reference away;
otherwise neither field could change first, and a bill added from nothing
could never pay a QR-IBAN. A bill that holds SIX's examples -- one of
SIX's example accounts, which pay no creditor, or the creditor, the debtor
or the QR reference a builder puts in, report-spec's `QR_BILL_EXAMPLE` --
is warned of once as `example-payment-part` until each is replaced: the
invoice starter and its samples, which pay SIX's example on purpose, now
open with that one warning. report-core edits the bill with
`putPaymentPart`, `updatePaymentPart` and `removePaymentPart`, which the
registry lists in `PART_COMMANDS`, with `replaceDocument`, as the
commands that may change it, so that a proposal's review can find a
change of whom a bill pays by its command, comparing the bill whole where
a proposal replaces the document. report-builder-core's `Selection` is
now a component, a table's column or `{ part: 'paymentPart' }`: code that
read `selection.id` narrows it to a `ComponentSelection` first, and a
`part` the editor does not know, from code tsc never checked, is refused
as `not-found`. Its state gains `outlineParts` and the properties' `rows`,
a field by itself or in a group with its one button, which both builders
draw as a named `group`. `report-builder.css` is now an entry that imports
its rules from `styles/`, which the package publishes beside it, since the
file had reached the size budget: a bundler inlines them, and a page that
links the entry as it stands asks for each file beside it.

**report-spec reads a font, and says what it may be embedded as and
which characters it draws** ([0040](docs/decisions/0040-a-font-is-read-by-report-specs-own-reader-which-says-what-it-may-be-embedded-as-and-which-characters-it-draws.md)).
0.3.0 prints a report in fonts a host supplies, and a font, like an image,
is untrusted bytes, approved where a host or a builder takes it and printed
where the renderer embeds it, so the decision of what a font is comes
first, once, in report-spec, before any report can name one. `readFont`
reads a static TrueType font whole -- its names, the embedding its OS/2
fsType allows, its units per em, ascender, descender and line gap, its
weight and style bits, its glyph count and the characters it maps -- or
refuses it, never throwing, with one of `FONT_REFUSAL_CODES` and what to
do: a collection, WOFF, WOFF2, EOT and Type 1 (`format`, naming which),
CFF outlines until the e-invoice gate has proved a CFF face in a PDF/A-3b,
a variable font, a colour font, which PDFKit would print as outlines a
colour font may leave empty, a font of bitmaps alone, a Restricted
License, No subsetting or Bitmap only fsType, with no override, since
PDFKit always embeds a subset of the outlines, and a font with no Unicode
character map in format 4 or 12. The character map is read as fontkit,
which PDFKit lays text out with, reads it: the subtable it takes, in its
order, where the renderer took the first BMP record in the table's order,
and format 12 beside format 4, for characters past the BMP. Where fontkit
reads a font otherwise than the specification asks, the reader reads it as
fontkit does, since that is what prints: a table recorded as empty, which
fontkit does not see, is refused, as is an index to location recorded
short of its offsets, which fontkit would draw past as nothing; a name
record fontkit decodes otherwise than as UTF-16 or Mac Roman in English
is refused as a PostScript name, and one past platform 3, which loses
fontkit the whole naming table, anywhere; and the variation sequences and
vertical metrics fontkit reads are held to the file. Two things found on
the way are refused: a PostScript name holding PDF syntax, which PDFKit
writes into the PDF as it stands, and a glyph of more than
`MAX_FONT_GLYPH_WORK` points times contours, one of which took PDFKit 1.6
s to embed (measured on 21 October 2026, as 0040 says). The licence the
font states is handed back for a person to read, never judged: a host's
font is the host's, under its licence.
`characterMap` reads the character map alone, and the renderer now reads
the faces it embeds through it, from the runtime; for Roboto and Liberation
Sans nothing changes. report-spec exports `readFont`, `characterMap`,
`FONT_REFUSAL_CODES`, `FONT_FORMATS`, `FONT_EMBEDDING_REFUSALS`,
`MAX_FONT_BYTES` (an asset's 20 MB), `MAX_FONT_CHARACTERS` (131,072),
`MAX_FONT_GLYPH_WORK` (1,048,576) and the types `Font`, `FontNames`,
`FontMetrics`, `FontStyle`, `FontEmbedding`, `FontCharacters`,
`FontRefusal`, `FontRefusalCode`, `FontFormat` and `FontEmbeddingRefusal`;
the runtime hands on the reader, its codes, its types, `MAX_FONT_BYTES` and
`MAX_FONT_CHARACTERS` as report-spec's own. Of the 447 font files of one
Windows machine, 412 were read and 35 refused, none as malformed, and the
costliest font the bounds admit read in 60 ms (measured on 22 October
2026, as 0040 says). The reader does not read the layout tables fontkit
runs at print, where a crafted morx table in a font it accepts sends
fontkit's state machine, which has no bound on its steps, round without
end: PDFKit had not laid one letter out when it was stopped after 20
seconds. No format changes: a report cannot name a font yet.

**A render's manifest names where its data came from**
([0041](docs/decisions/0041-a-renders-manifest-names-where-its-data-came-from-by-identifiers-alone.md)).
The manifest kept beside a PDF said how its data was read -- complete or
not, how consistent, final or a preview -- and nothing of where from: a
PDF kept for years could not say which form version collected its answers,
or which submission it printed. `ReportData` takes an optional `source`,
which `resolveReport`'s manifest carries as `source`:
- `{ provider: 'formancy-form', submissions: [{ id, form, formHash }] }`:
  each submission the data was read from, with the form's id and the
  `schemaHash` of the version that collected it, one for a report of one
  submission and one a row for a report of many. The form's id is each
  submission's, since formancy lets a new version change it. The form
  bridge, `@formancy/report-forms` (above), fills it; a host that reads
  submissions itself names it.
- `{ provider: 'formancy-data', forms: { header, detail } }`: the published
  form each dataset was read from, which `@formancy/report-data-provider`
  now names itself, by the id the binding addressed it by. Never the
  record's token, which spells the record's key (formancy.ai-data 0012),
  and a key can be the customer's own data. A form Data answers under
  another id, which Data 0.1.0 never does, is refused as the provider's
  new `unexpected-form` before any record is read, where it was read
  before: named, the manifest would say the data came from a form it did
  not. A report that reads no dataset names no source.

A source is for identifiers alone, since a manifest is kept longer than
any log, and `checkData` holds it to their syntax, refusing as
`invalid-source`, and never naming the value or the key: a submission's
id that is not letters, digits, `.`, `_` and `-` of at most 128
characters -- a space, an `@`, a `/`, a `:` or a letter beyond ASCII --
a form's id or a version's hash that is not one, a key a source's shape
does not name, answers among them, more submissions than the detail rows
given, or more than one where none are, one named twice, a Data source
naming no form, and a provider it does not know. Its syntax is checked,
not its meaning or its truth: a single word, a personal number or any 64
hex digits as a hash pass. Data that names no source is read as before;
0.2.0's runtime refuses data that names one. No digest of the data is
kept in it: without the data kept, a digest reproduces nothing. A
manifest that names many submissions is large: at 100,000, 14.4 MB.
report-spec exports `isFormId` and `isSchemaHash`, the rules a report's
provenance is held to, which the runtime holds a source to, so the two
cannot read a form differently.

**Report takes formancy 0.7.0.** The upstream `@formancy/*` packages
move from 0.6.0 to 0.7.0, exact, for what 0.6.0 was taken for:
`@formancy/spec` for report-spec's report hash, `@formancy/expressions`
for report-core and report-runtime, `@formancy/themes` for the Studio,
the pages and the getting-started guide's install lines. 0.7.0 reads an
answer as what the value holds as its own
([formancy.ai 0185](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0185-an-answer-is-what-the-value-holds-as-its-own.md)),
the release a report read from a formancy form's submission is to be
read with, and a pin a release behind would hold a host to the one
before it.

- **A report's hash is the one it was.** The spec version stays 4, and
  report-spec reads `schemaHash` alone, whose code 0.7.0 did not touch;
  `hash.test.ts`'s pinned digest held.
- **An expression evaluates as it did.** `@formancy/expressions` 0.7.0
  reads a variable only as the value bag's own member, and hands CEL an
  object holding a member of its own named `constructor` as a map. Report
  declares and binds every member an expression reads as a variable of
  its own, so neither changes what a report prints; every suite passed
  unchanged.
- **The Studio and the pages look as they did.** `@formancy/themes`
  0.7.0's files are 0.6.0's but for the version. The README's pictures,
  retaken by their script, are the bytes they were; their record names
  0.7.0.
- **A host that installs `@formancy/report-data-provider` still gets a
  second `@formancy/spec`**, 0.5.0 through Formancy Data 0.1.0, until the
  provider takes a Data release built against a newer one.

**A report's e-invoice may be an XRechnung 3.0, for a German public
buyer**
([0038](docs/decisions/0038-a-reports-e-invoice-may-be-an-xrechnung-3-0-whose-xml-a-host-takes-and-whose-pdf-is-its-labelled-copy.md)).
A public buyer asks for XRechnung, KoSIT's CIUS of EN 16931, as XML, and
0.2.0 could write only the Factur-X hybrid a German business takes. An
e-invoice of the new kind `xrechnung`, version `3.0`, is written in CII by
the same writer, its XML a Factur-X invoice's of the same terms but for
BT-24, KoSIT's XRechnung identifier. A final render's `document.eInvoice`
is then `{ kind: 'xrechnung', xml, syntax: 'cii', guideline, version }`:
the invoice, which your application takes and sends -- the packages send
nothing -- and `renderPdf` draws the document as a plain PDF, no PDF/A and
nothing embedded, a CMYK logo among what it draws, every page headed
`XRECHNUNG_COPY_LABEL`, since a PDF of an XRechnung is a copy; it refuses
an XRechnung's document whose page header does not open with the label as
the runtime writes it, `XRECHNUNG_COPY_PARAGRAPH`, style and all, since
the text in white or at one point would say nothing to a reader. A builder
refuses a CMYK JPEG a person adds to a Factur-X invoice alone, whose
PDF/A-3b cannot hold one, and adds it to an XRechnung, so that the editor
and the renderer agree. An XRechnung needs what XRechnung's schematron
needs past EN 16931 -- a business process, a buyer's reference (a public
buyer's Leitweg-ID), payment instructions, the seller's contact and both
electronic addresses -- each refused where it is missing or blank by the
rule that needs it, "(XRechnung's BR-DE-15)". Its payment terms may hold
no line led by `#`, which XRechnung reads as its own Skonto syntax: a
Skonto waits for XRechnung 4.0, which replaces that syntax. An electronic
address under scheme 0204 is held to a Leitweg-ID's shape and its check
digits (ISO/IEC 7064 MOD 97-10), in an e-invoice of either kind, since
neither validator the e-invoice gate runs checks them and a wrong one
routes an invoice nowhere; the buyer's reference is not, since a business
buyer's XRechnung carries an order number there. The Leitweg-ID's format
specification could not be read; the check rests on FeRD's description and
KoSIT's test values. **The resolved document's `eInvoice` now names its
kind**, `'facturX'` or `'xrechnung'`, and the renderer refuses one without
it; `EInvoiceFile` is now the union of `FacturXFile` and `XRechnungFile`,
so TypeScript code that reads `fileName`, `relationship` or
`conformanceLevel` compiles once it has checked that `kind` is
`'facturX'`. report-spec exports `XRECHNUNG`, `XRECHNUNG_VERSIONS`,
`XRECHNUNG_NEEDS`, `XRECHNUNG_TEXT_NEEDS`, `XRECHNUNG_HELD`,
`E_INVOICE_KIND_TEXTS`, `checkElectronicAddress`, `leitwegIdBreak`,
`skontoBreak`, `isXRechnungRule`, `xrechnungRule` and the types
`XRechnungInvoice`, `XRechnungTerms`, `XRechnungVersion`, `XRechnungNeed`,
`EInvoiceTerms` and `EInvoiceTextRules`; `checkEInvoiceText` takes the
kind; the runtime exports `XRECHNUNG_COPY_LABEL`,
`XRECHNUNG_COPY_PARAGRAPH`, `XRECHNUNG`, `XRECHNUNG_VERSIONS` and the
types `FacturXFile`, `XRechnungFile`, `XRechnungTerms` and
`XRechnungVersion`. A sample, "Rechnung (XRechnung)", is accepted by
KoSIT's XRechnung scenario and Mustang, and four controls of it -- no
buyer's reference, no contact, no seller's electronic address, a malformed
Skonto line -- are refused by both for that rule alone. The e-invoice gate
holds each rule report-spec needs, and each it holds by the format, to its
context and test in XRechnung's pinned schematron, and `XRECHNUNG`'s
release to the one its register pins. The getting-started guide's Node
program now takes an XRechnung's XML. CII alone: no UBL. 0.2.0 refuses a
report with an XRechnung, as `unknown-kind`.

**An e-invoice may name the parties' electronic addresses, the seller's
contact and its business process**
([0037](docs/decisions/0037-an-e-invoice-may-name-electronic-addresses-the-sellers-contact-and-its-business-process-none-needed-for-german-b2b.md)).
A buyer that routes invoices by an address -- an email inbox, a GLN, a
German VAT identifier, France's directory, a public buyer's Leitweg-ID --
can now have it named in the XML, and XRechnung, which a German public
buyer asks for and which comes next, requires all four, so they are in
the format first, for either kind. None is needed for a German business
invoice, and an invoice that names none writes the same XML as before,
byte for byte. An address's scheme is one of five codes of the CEF's
list, refused otherwise (BR-CL-25). A contact gives its name, telephone
number and email address together, and a final render refuses one whose
data gives only some of them, rather than write a contact an XRechnung
would be refused for. The contact's telephone number and email address
are held to the shapes KoSIT's XRechnung scenario warns of, its own
expressions, which the e-invoice gate holds, with the tests that read
them, to its schematron; no file the gate judges is one KoSIT reads as
an XRechnung, so that no file earns the warning rests on those tests,
not on KoSIT. The telephone number's three digits are counted rather
than matched by KoSIT's expression, which, run by V8, took 20.9 s on a
text of 64,000 characters, a tenth of what a template's literal runs may
hold, and four times as long at each doubling (measured as 0037 says).
report-spec exports `ADDRESS_SCHEMES` and `checkAddressScheme`,
the types `AddressScheme`, `ElectronicAddress` and `SellerContact`, and
`XRECHNUNG_RULES` and `XRECHNUNG_PATTERNS`, the XRechnung rule ids its
refusals name and the two expressions. A fourth e-invoice sample uses
every new term, and Mustang, KoSIT and veraPDF accept it; its page
prints none of them. A control with a scheme outside the list is refused
by both validators. 0.2.0 refuses a report that uses them, as
`unknown-property`.

**report-render-pdf pins PDFKit at 0.19.1**
([0036](docs/decisions/0036-the-renderer-pins-pdfkit-at-the-release-0035-was-read-against-until-pdfkit-writes-images-in-the-order-it-embeds-them.md)).
The order the renderer writes a document's images in, below, wraps three
details of PDFKit 0.19.1 that are not its API, and pdfmake asks for
PDFKit at `^0.19.1`, so a later 0.19.x could have moved under a host's
install unseen until the install gate's next run. The renderer now
declares PDFKit at exactly 0.19.1, importing nothing of it, so that npm
gives pdfmake that release, and the install gate fails when pdfmake loads
another. Under pnpm or Yarn, or beside a host's own PDFKit, which copy
pdfmake loads was not measured; a host can hold it with its own
overrides. The pin goes when PDFKit writes images in the order it embeds
them and pdfmake takes that release. The browser entry is unchanged:
pdfmake's browser build carries its own PDFKit.

**One document renders to the same bytes again when it has PNGs with
transparency or interlacing.** PDFKit decodes such a PNG before it embeds
it, and numbered its soft mask and wrote it when the decode called back,
in whatever order the decodes finished, so a report with two or more of
them could print different bytes for the same report, data and date:
the e-invoice gate's page of every image kind came out as another PDF in
32 of 300 draws in Node, its objects inflated in 29, and the gate failed
once on it on #41. A host that caches, deduplicates or signs PDFs by
their bytes would have met it as well. The renderer now has those images
written in the order pdfmake opened them, in both entries, at no measured
cost in time; a PDF whose images already came back in order is the same
file as before, and every PDF the e-invoice gate records is unchanged. It
wraps three details of PDFKit's that are not its API, and a host resolves
PDFKit within pdfmake's range: a release that moved one would print
varying bytes again, or, moving how one of its decodes calls back, leave
such a render never ending. So the install gate now checks the order, and
that the render ends, on the PDFKit a clean install resolves
([0035](docs/decisions/0035-the-renderer-writes-the-images-pdfkit-decodes-in-the-order-pdfmake-opened-them.md)).

**A release report no longer says a version ran in no suite when the
suites ran it under a second entry.** 0.2.0's body said a clean install
resolved `@formancy/spec` 0.6.0 and 0.5.0 "which no suite ran", when the
suites ran both: Data's client pins 0.5.0 beside report-spec's 0.6.0, and
each version was held against the other's entry alone. A version is now
named past the suites only when they ran no copy of it under that name,
as Formancy Health's report already said it. 0.2.0's release on GitHub
keeps the sentence it was published with.

**The README says what Formancy Report does before anything else.** It
opened with a server and AI proposals, which are planned and not built,
and with SQL datasets as a source of data, which are not built either,
and its status restated, record by record, what 0.2.0's section below
says. It now opens with what the module is, the Studio's picture and a
list of what it does, each line with its decision record, then a short
dated status that links here. The detail it dropped is in the decision
records, the changelog's earlier sections, the package READMEs, the
architecture and `CLAUDE.md`. Every picture is still there: the nine
samples of the two invoices in other languages and countries fold open in
two blocks, one per invoice, and the hero's caption, shortened in
`scripts/pictures/scenes.json`, is written by its script. Every other
caption and generated block is as it was.

</details>

## 0.2.0 — 2026-10-19

**The second release, still a developer preview.** It is for evaluating
Formancy Report and building against it. It is not for reports a business
keeps: the report format is still version "0", the draft, and a report
written under it is not promised to be read by a later release
([0004](docs/decisions/0004-three-version-lines-each-refused-when-unknown.md)).

The eight packages 0.1.0 published are published at 0.2.0:
`@formancy/report-spec`, `report-core`, `report-runtime`,
`report-render-pdf`, `report-data-provider`, `report-builder-core`,
`report-builder-react` and `report-builder-angular`. They are under the
Formancy Report Source-Available Licence, which no lawyer has reviewed yet
([0001](docs/decisions/0001-a-paid-module-in-its-own-repository.md)).

They depend on these packages, each at an exact version but one:
- formancy's `@formancy/spec` 0.6.0, for report-spec's report hash, and
  `@formancy/expressions` 0.6.0, for report-core and report-runtime; 0.1.0
  took both at 0.5.0
  ([0034](docs/decisions/0034-the-studio-and-the-pages-wear-formancys-room-by-importing-the-released-one.md));
- `@noble/hashes` 2.4.0, for report-spec's `assetDigest`, which
  `@formancy/spec` 0.6.0 already installed
  ([0033](docs/decisions/0033-a-person-adds-an-image-in-either-builder-and-the-host-keeps-its-bytes.md));
- pdfmake 0.3.11, and uqr 0.1.3, which encodes the renderer's QR codes
  ([0020](docs/decisions/0020-a-qr-code-is-drawn-from-its-own-matrix-and-refused-where-it-may-not-scan.md));
- Formancy Data's `@formancy/data-client` 0.1.0, for the Data provider
  alone. It is under Data's source-available licence, so running the
  provider in production needs a Data production licence too. It brings
  Data's `@formancy/data-core` 0.1.0 and, pinned by both, formancy's
  `@formancy/spec` 0.5.0, so a host of the provider installs two
  `@formancy/spec`;
- tslib, for the Angular builder, at `^2.8.0`, as at 0.1.0.

The React builder takes React 19 as a peer, `^19.0.0`, and the Angular
builder takes Angular 22, `^22.0.0`, as at 0.1.0. The install gate installs
each builder and draws it at both ends of its range. The Studio,
`apps/studio`, the product's pages, `apps/pages`, and the test corpus stay
private.

**What it adds is invoices, mostly.** A report can print a QR code
([0020](docs/decisions/0020-a-qr-code-is-drawn-from-its-own-matrix-and-refused-where-it-may-not-scan.md));
carry a Swiss QR-bill, held to SIX's rules and printed in the Liberation
Sans the renderer now ships
([0022](docs/decisions/0022-a-report-carries-one-swiss-qr-bill-at-the-foot-of-its-last-page.md));
print the EPC QR code a SEPA credit transfer is paid from, held to the
EPC's rules
([0025](docs/decisions/0025-a-report-prints-an-epc-qr-code-held-to-the-epc-rules-beside-the-qr-bill.md));
and carry an EN 16931 e-invoice, whose Factur-X / ZUGFeRD XML the runtime
writes from the values its page prints
([0027](docs/decisions/0027-a-report-carries-one-en-16931-invoice-written-from-the-values-its-page-prints.md)),
and which the renderer draws as the PDF/A-3b that embeds it, the German
hybrid invoice
([0031](docs/decisions/0031-an-e-invoice-is-drawn-as-a-pdf-a-3b-that-embeds-its-xml.md)).
An image asset may be an SVG, a logo drawn as vectors, cleaned once where
a host approves it
([0030](docs/decisions/0030-an-image-asset-may-be-an-svg-of-drawing-elements-alone-cleaned-once-and-refused-at-print-in-any-other-form.md));
the quotation and both invoice starters print an invented firm's mark
([0032](docs/decisions/0032-the-invoices-and-the-quotation-print-one-invented-wordless-mark-at-the-top-left-of-their-first-page.md));
and a person adds an image in either builder, which the host keeps before
the report declares it (0033). Report builds on formancy 0.6.0, and the
Studio and the product's pages wear formancy's own room, imported rather
than copied (0034). In either builder a person hides the panes whose room
the design view needs
([0019](docs/decisions/0019-a-person-hides-the-panes-the-design-view-needs-the-room-of.md)),
and a host may show a view of its own in the design view's place, as the
Studio shows its Preview wherever it does not fit beside the builder
([0029](docs/decisions/0029-the-preview-stands-in-the-design-views-place-where-it-does-not-fit-beside-the-builder.md)).
The Studio, as the pages do, serves its own faces and asks no other site
for anything
([0023](docs/decisions/0023-the-studio-and-the-pages-serve-their-own-faces-and-ask-no-other-site-for-anything.md)).
The product has pages in German, French, Italian and English
([0021](docs/decisions/0021-the-product-pages-are-static-html-in-four-languages-beside-the-studio.md)),
one of them for the QR-bill
([0024](docs/decisions/0024-the-invoice-comes-in-four-languages-as-samples-and-a-qr-bill-page-shows-them.md))
and one for the EPC QR code
([0028](docs/decisions/0028-the-euro-invoice-comes-as-samples-from-six-euro-countries-and-an-epc-qr-code-page-shows-them.md)),
which now say that the newest release holds each code; the EPC QR code
page says that Formancy Report draws an e-invoice, where it said its source
did. And the architecture is documented in arc42's sections, held to the
repository by a guard
([0026](docs/decisions/0026-the-architecture-is-documented-in-arc42s-sections-held-to-the-repository-by-a-guard.md)).
The entries below say what each costs.

**A report written for 0.1.0.** 0.2.0 reads version "0", as 0.1.0 does, and
what it adds to the format are component kinds, properties and a media type
that 0.1.0 refuses whole, so a report that uses one opens in 0.2.0 and not
in 0.1.0. Two of the corpus's three starters of 0.1.0, the service
inspection and the equipment register, and the getting-started guide's
quotation are 0.1.0's definitions unchanged, which 0.2.0 validates,
resolves and renders: the starters in its suites, the guide's in the
install gate, against the packed packages. The corpus's fixtures are
0.1.0's renderer-neutral documents unchanged, which 0.2.0's renderer
draws, and no more than that: nothing validates or resolves them. No test
reads any other report written for 0.1.0, the quotation starter as 0.1.0
had it among them. Of the reports 0.1.0 printed, the entries below name
one kind 0.2.0 refuses: one that draws a JPEG PDFKit reads otherwise than
its frame header says, which 0.1.0 drew wrong, refused now as
`invalid-asset` (0031). They name two defects of 0.1.0 that 0.2.0 fixes
besides: a decimal string read in time in the square of its length, which
could hold a render for minutes, and one failed read of the fonts, which
was kept and failed every later render in the process.

Of the exported types, one changed shape: report-core's `Members` requires
the e-invoice's `invoice`, `vatBasis` and `vatAmount` maps, so code that
builds one adds them (0027). Others grew members: report-spec's
`ComponentKind` and `Component` by the QR code and the EPC QR code, and its
`AssetMediaType` by `image/svg+xml`; report-runtime's `Block` by `QrCode`
and `EpcQrCode`; report-core's `ScopeName` by the e-invoice's three names;
the codes four packages refuse with, report-spec's `ReportErrorCode`,
report-core's `RefusalCode`, report-runtime's `ResolveErrorCode` and
report-builder-core's `EditorRefusalCode`; and report-builder-core's
`EditorAction`, `ReportPart` and `ScenarioStep`. Where a list stands beside
one, as `COMPONENT_KINDS` beside `ComponentKind`, it grew with it. Code
written against 0.1.0 that switches over one of them to `never`, or keys a
`Record` by one, stops compiling against 0.2.0 until it handles the new
members.

Not in this release:
- **What release gates G4 to G7 ask for.** That is a complete Data
  snapshot, a report server, the AI proposal workflow, and a paid pilot.
- **A consistent read from Formancy Data.** The provider's data is
  best-effort until Data has a snapshot export
  ([0016](docs/decisions/0016-the-data-provider-reads-formancy-data-0-1-0-best-effort.md)).
- **A published PDF viewer.** PDF.js ships a font under GPL-2.0 with a
  font-embedding exception, and the dependency-licence gate refuses that in a
  published package
  ([0006](docs/decisions/0006-dependencies-and-fonts-allow-public-source-and-licensed-production.md)).
  The Studio previews with it.
- **An e-invoice for France.** The e-invoice is made for Germany. Which
  profiles AFNOR's XP Z12-012 accepts, how its four details map and whether
  a platform takes the file were not read, and of those details the XML
  holds the buyer's SIREN alone, so France is not claimed (0027, 0031).
- **Editing a QR-bill or an e-invoice in a builder.** Neither builder edits
  either: each is written in the report's definition, and the design view
  shows where a bill's slip prints (0022, 0027). The EPC QR code is in both
  builders' palette.
- **A payment by a banking app.** That a QR-bill or an EPC QR code is paid
  is not tested: ZXing reads each code from the page PDF.js draws, and no
  banking app has scanned one, nor has one been printed (0022, 0025).

The release report that this release's run builds lists, under "Known
limitations", what each decision record says a user will meet.

**The release's SBOM check reads which version each published package is
given**
([0017](docs/decisions/0017-the-sbom-describes-what-a-consumer-installs.md)).
A consumer's install of 0.2.0 holds `@noble/hashes` twice: 2.4.0, which
report-spec declares, and 1.8.0, which pdfkit declares under pdfmake. The
check held every copy of a runtime dependency's name to the one version
the suites loaded, so the 0.2.0 rehearsal's `check` job refused a correct
SBOM for pdfkit's copy; a rehearsal publishes nothing. It now reads the
SBOM's dependency graph: each published package must be given each runtime
dependency it declares at the version its suites loaded, an SBOM that
records no such dependency is refused, and every upstream package is still
held to a version the suites loaded. A dependency's dependency is held to
nothing, as before.

**A person adds an image in either builder**
([0033](docs/decisions/0033-a-person-adds-an-image-in-either-builder-and-the-host-keeps-its-bytes.md)).
A report could print a logo, and since 0032 the starters show one, but
only a host could declare an image; a person who wanted their own logo
had to ask for it. Now a host that gives the editor a place to keep
images gets **Add image…**, last in the Insert palette of both builders,
which opens the platform's file chooser, by keyboard or pointer. The file
is recognised from its bytes, never its name, its structure checked as
the renderer reads it -- an SVG cleaned by report-spec's `cleanSvg`
(0030) -- kept by the host, and only then declared, in one undo step, so
a preview never prints `missing-asset` in between. Insert's Image draws
the image just added.

- **`@formancy/report-builder-core`:** `createReportEditor`'s `images`
  option, an `ImageStore` with `keep` and the media types the host keeps,
  and `editor.addImage(file)`, which takes a DOM `File` as it stands; the
  state's `images`, with the report's images as the builders list them,
  and `can.addImage`; the actions `chooseImage` and `removeImage`; the
  refusal codes `busy`, `not-an-image`, `not-kept` and `changed`; and the
  types `ImageFile`, `AddedImage`, `KeptImage`, `ImageStore`,
  `ImageLibrary` and `LibraryAsset`. The live region says why a file was
  refused -- not an image, too large, too wide, an SVG with text, a type
  the host does not keep, a CMYK JPEG in an e-invoice, whose PDF/A cannot
  hold one (0031) -- in the editor's words, and the host's refusal in the
  host's. Bytes the report declares already are not declared again, and
  go to the host again under the id they are declared by, so that a
  report opened where another host kept its images can be given them by
  choosing the file. Remove, under the report's own properties, takes
  back an image nothing draws, in one step, and says what draws one it
  cannot. The words are in all three catalogues. The image scenarios join
  `BUILDER_SCENARIOS`, with an `upload` step and a `kept` expectation, and
  `SCENARIO_PNG`, `SCENARIO_PNG_DIGEST`, `SCENARIO_REFUSAL` and
  `scenarioStore` are exported for a builder's runner.
- **The asset's id is read from the file's name**: `Logo Müller AG.svg`
  becomes `logo-muller-ag`, and where the report has the name already it
  is numbered as it stands, a second `IMG_4711.png` being `img-4711-2`,
  never `img-2`. An editor never hands a host an id it had the host keep
  other bytes under, since an undo can declare that asset again. A file's
  name can name a person, and the id reaches the report, so a host that
  minds tells people so; the builders offer no other id.
- **`@formancy/report-builder-react` and `@formancy/report-builder-angular`**
  draw Add image… and its hidden file input, and the report's images with
  their Remove; nothing new to bind, since the editor carries the store.
  Angular's `ReportEditorRoot` gains `attempt(action, focus)`, which moves
  the keyboard only when the action was done, for a host that arranges
  the parts itself. An undo or a redo that takes away the image row the
  keyboard stood on leaves it on the first field, as a Remove does, not on
  the page.
  `report-builder.css` gains no line: two of its selectors widen, so an
  image's unavailable Remove is drawn as an unavailable tool is, and its
  label as a field's.
- **`@formancy/report-spec`:** `assetDigest`, an asset's SHA-256 as the
  format writes it; `sniffImage` and `imageHeader`, the reader of a PNG's
  and a JPEG's structure the renderer used, moved here with every chunk's
  CRC, so that a builder refuses what the renderer would refuse at every
  print, a PNG's image data held in one array however many chunks it was
  split over, where a view of each of a person's million empty chunks
  held 237 MB of the page's heap; and `MAX_ASSET_BYTES` and
  `MAX_ASSET_SIDE`, moved here.
  `@formancy/report-runtime` still exports `MAX_ASSET_BYTES` under the same
  name, and re-exports the readers for the renderer, whose refusals are
  unchanged.
- **Dependency change: `@formancy/report-spec` depends on `@noble/hashes`
  2.4.0, MIT, at an exact version.** It was already installed beneath
  `@formancy/spec` 0.6.0, and its SHA-256 was already in a builder's
  bundle through `reportHash`: it takes the digest synchronously, where
  the editor needs it, and Web Crypto would not.
- **`@formancy/report-core`:** `addAsset`, which refuses an id already
  declared, with the new refusal code `already-declared`, where `putAsset`
  replaces one; and `nextAssetId`, which numbers a file's name as it
  stands and counts as taken the ids a builder has handed a host.
- **The Studio** keeps every image a person adds in the page, for as long
  as the tab is open, and sends it nowhere; a reload forgets it. Its
  browser gate adds one in each builder through the platform's chooser,
  prints it, undoes and redoes it, and holds that nothing is sent: no
  request but to `blob:` and `data:` addresses and GETs without a query of
  the files the build wrote, and no WebSocket. Its pictures were retaken
  by their script.
- **What it costs:** an image's data is first read whole when it prints,
  so a PNG whose image data is corrupt is added and refused then, as
  `invalid-asset`, and a CMYK JPEG added before the report gains an
  e-invoice is refused at its final render; the digest takes the page's
  main thread, 360 ms for 20 MiB in Chromium on the machine measured on
  19 October 2026; the host's store only grows, since a redo needs the
  bytes; the id an add hands the host is the one it means to declare, so
  a store keys what it keeps by digest, never by id alone, the runtime
  checking no bytes against their digest; a `keep` that never settles
  leaves the editor busy; and the Studio's page grew by 28,491 bytes,
  9.6 kB gzipped.

**Report takes formancy 0.6.0, and the Studio and the product pages wear
formancy's room by importing it, never a copy**
([0034](docs/decisions/0034-the-studio-and-the-pages-wear-formancys-room-by-importing-the-released-one.md)).
The Studio carried admin.css's colours copied by hand, held to the values
of one commit, so a colour formancy moved moved nothing here, and said
nothing; formancy 0.6.0 publishes them as `@formancy/themes/room.css`
([formancy.ai 0178](https://github.com/sharkysan/formancy.ai/blob/main/docs/decisions/0178-the-rooms-palette-is-published.md)).

- **The upstream `@formancy/*` packages move from 0.5.0 to 0.6.0, exact**:
  `@formancy/spec` for report-spec's report hash, `@formancy/expressions`
  for report-core and report-runtime, `@formancy/themes` for the Studio,
  the pages and the getting-started guide's install lines. The spec
  version stays 4, and a report's hash is the one it was: report-spec
  reads `schemaHash` alone, which the release did not touch, and its
  pinned digest held. `@formancy/expressions` 0.6.0's built files are
  0.5.0's but for the version.
- **A host that installs `@formancy/report-data-provider` gets two
  `@formancy/spec`**, 0.6.0 through report-spec and 0.5.0 through
  `@formancy/data-client` and `@formancy/data-core` 0.1.0, which pin it
  exactly, until Formancy Data releases against 0.6.0. Nothing of one
  reaches the other: the provider reads a form's fields with Data's types.
  The second copy is 1,157,810 bytes as pnpm installed it, measured on 19
  October 2026; the README's table lists it as transitive.
- **The Studio imports `@formancy/themes/room.css` after the workbench**,
  in `main.tsx`, and its `styles/room.css` keeps only its own: the text's
  two font stacks, which room.css leaves to the page, and the page's
  rules. **The pages import it first** in `pages.css`, from a pin of their
  own, and their `THIRD-PARTY-NOTICES.txt` names `@formancy/themes` now,
  since they serve its text. The released room holds the copy's 23
  variables at the copy's values, compared declaration by declaration
  with main's `styles/room.css`, and `workbench.css` did not change
  between the two releases: with the room imported, the README's five
  pictures came out byte for byte as main's.
- **The Studio's tints of the room's violet and teal mix its variables**,
  `color-mix(in srgb, var(--client) 15%, transparent)` where they typed
  `rgb(139 123 255 / 15%)` as admin.css's rules do, because a typed tint
  stays behind when the room moves its colour. The glow's gradients say
  `in srgb`, the space typed stops are drawn in; a mixed stop alone moves a
  gradient to Oklab. It is the same colour to one step of 255: the Studio
  as it opens, screenshot as PNG in Chromium 156 at 2100 by 900 pixels and
  twice the density on 19 October 2026, differs from a build with the
  tints typed in 21,382 of its 7,560,000 pixels, each by 1 of 255, all
  under the bar's blurred glass at the top. The colours admin.css's rules
  type that the room does not carry stay typed, as admin.css types them.
- **The README's pictures of the Studio were retaken by their script**,
  for the stylesheet they were taken with; the lossy WebP carries that one
  step as up to 15 of 255 in up to a tenth of a picture's pixels. The two
  pictures of the whole Studio, React's and Angular's, are not
  repeatable: two takes of one build differ by up to 11 of 255 on the
  PDF's paper in the Preview, which no rule of the room reaches, and what
  moves it is not traced.
- **The palette guard refuses a copy instead of holding one.**
  `scripts/palette.test.mjs` fails on a stylesheet, of any kind the
  Studio's Vite bundles, or a page's `<style>`, here that sets a variable
  of the installed room.css or types one of its colours at any alpha, the
  names and colours read from the file; on an app that takes the room
  nowhere, twice or before the last `workbench.css`, or names either
  anywhere but in its entry; on the Studio and the pages resolving it to
  different bytes; on the Studio's `theme-color` not being the room's
  ground; and on its font stacks not being the workbench's.
- **The browser gate reads the room on the built page**: at every pass,
  every variable the installed room.css sets and its colour scheme, as
  the page computes them, so a stylesheet that sets one again by any path
  the build takes, or a workbench taken after the room, fails there.
- **The getting-started guide** installs `@formancy/themes@0.6.0`, and
  says a page that wants formancy's own dark room imports
  `@formancy/themes/room.css` after the workbench.

**The quotation and both invoices, with every sample of them, print an
invented firm's mark at the top left of their first page**
([0032](docs/decisions/0032-the-invoices-and-the-quotation-print-one-invented-wordless-mark-at-the-top-left-of-their-first-page.md)).
A report could carry a logo -- a PNG or a JPEG, and since 0030 an SVG --
but nothing a person sees showed it: no starter declared an asset, so the
Studio offered Image disabled on them, and only reports built for a test
printed a template's asset from the definition to the PDF. The mark is the corpus's own
invented drawing, a deep-blue disc with a white gable over a white drop,
with no word in it, approved as a customer's logo is, 15 mm square above
the line that says whom the report is from.

- **A host that prints one of these starters hands over the mark**, by its
  id and digest, or the render is refused `missing-asset`. The README's
  "Render a report" and the Data provider's README pass `images` now, and
  the install gate prints the quotation with its mark from the packed
  packages through those lines. The getting-started guide's
  `printPreview` takes the host's lookup as a parameter now, so that the
  quotation starter previews there with its mark, and its page reads the
  report's approved assets from the host's server beside the sample: a
  page that copied it before passes none, and refuses a report with a
  logo as `missing-asset`.
- **0.1.0 refuses these starters as 0.2.0 has them**, since they declare an
  SVG asset (0030).
- **`@formancy/report-corpus`** (never published): `LOGO` and
  `LETTERHEAD` in `starters/logo.ts`; `STARTER_IMAGES` holds the mark
  beside the inspection's photo, and `starterImages` is the lookup over
  them; `drawingsOn` reads a page's drawings, path by path, for the
  pictures, their test and the Studio's browser gate alike. The e-invoice
  samples carry the mark too, drawn into each PDF/A-3b; the XML they write
  is unchanged. The service inspection and the equipment register print
  none. The invoice's and the euro invoice's pinned JSON digests moved.
- **The quotation's first page holds 25 line items, where it held 27**,
  measured on 18 October 2026 at every count from 20 to 75, and held by
  its test at 30. Its page-break test's windows were measured again, and
  now fail when the layout moves past the boundary they test: on main the
  totals first carried a line to the next page at 25 and at 56 line
  items, and the windows began at 27 and at 64.
- **The pictures of the PDFs record where each line of their page starts
  and what it draws**, every clip a painted path stands inside with its
  box, its paints and each of its paths, and `pictures.test.ts` holds them
  to the PDF written now, the Studio's browser gate the drawings to its
  Download PDF: the mark prints no text, and a picture taken without it
  passed before. A path redrawn inside its own box, and a rule, a border
  or an image, are still not seen. Every picture was retaken by its
  script, the Studio's too.
- **What it costs a PDF:** 330 to 430 bytes, and no render time a median
  could tell from the spread, measured on 18 October 2026.

**An image asset may be an SVG, a logo drawn as vectors, cleaned once
when it is approved into the one form the renderer draws**
([0030](docs/decisions/0030-an-image-asset-may-be-an-svg-of-drawing-elements-alone-cleaned-once-and-refused-at-print-in-any-other-form.md)).
A firm's logo is a vector file, and the format took a PNG or a JPEG
alone. pdfmake draws SVG through the svg-to-pdfkit it vendors, which, handed
a file as a drawing program saved it, opens an `<image>`'s local file past
pdfmake's access policy, writes a link annotation to any address,
`javascript:` included, draws text in a face pdfmake picks past the glyph
check, and overflows its stack on deep nesting; a `use` fan-out of 1,091
bytes took it 4.8 s and 1,974 MB, and one of ten times as many rectangles
killed the process out of memory, measured on 18 October 2026; and a
transform on the root moves a logo anywhere on the page, a payment slip
included. So a host approves an SVG
by cleaning it, keeps the bytes the cleaner writes, and the renderer
draws those and nothing else: nothing is cleaned, dropped or rewritten at
print.

- **`@formancy/report-spec`:**
  - `ASSET_MEDIA_TYPES` gains `image/svg+xml`. The format stays at version
    `'0'`. **0.1.0 refuses a report that declares an SVG asset**, as
    `not-one-of` on its media type.
  - `cleanSvg(bytes)` reads an SVG once, where it is approved, with a
    tokenizer of its own on bytes: it keeps drawing elements alone, removes
    what never draws and lists it by kind and name with a count, never a
    value, refuses what would draw unsafely or otherwise than a browser
    draws it, and writes the rest in one canonical form, ASCII, numbers
    regenerated, transforms composed, ids renamed. The root's paint and
    transform move onto a group inside it, so a transform cannot move a
    logo off its box and Figma's root `fill="none"` keeps a stroke
    unfilled. A clip rule a clip path would inherit is written on it, so
    that its clip never rests on `defs`. Cleaning what it
    wrote gives the same bytes, and its time is linear in the file's: a
    mebibyte of each shape of value a pattern could have made quadratic is
    held to a test's ceiling.
  - `checkSvg(bytes)`, the renderer's: the drawing and what it costs, when
    the bytes are already what `cleanSvg` writes, and a refusal naming the
    first difference otherwise.
  - Both give the drawing's `extent`, `SvgExtent`: how far the numbers
    svg-to-pdfkit writes for it reach wherever it is placed -- the
    inverses its page-sized groups are drawn under, the matrices of its
    gradients and the box a clip in objectBoundingBox units draws in, each
    over every box inside a shape's, since the converter measures a curve
    on its outline and the cleaner by its control points, and the points
    the converter draws its outlines with, an arc's grown to reach its ends
    and a reflected quadratic's among them -- and how deep it nests the
    graphics state, for the renderer to hold an e-invoice to. Nothing is
    refused by it at approval.
  - **What is refused, each with what to do** -- every refusal ends with
    advice, its own or its code's: text, so a lettered logo
    is converted to outlines first; an embedded picture; `use` and
    `symbol`; a reference to anything outside the file; a DOCTYPE with an
    internal subset, whose entities are never expanded; patterns, masks,
    markers, filters, `foreignObject`, `switch`, conditional-processing
    attributes; a colour with an alpha, `hsl()` and `transparent`. Of
    thirteen invented samples of what drawing programs write, every plain
    export is accepted, and live text, Illustrator's editing capabilities
    and Canva's lettering, which Canva writes as `symbol` and `use`, are
    refused.
  - `SVG_REFUSAL_CODES`, `SVG_ELEMENTS`, the elements a cleaned drawing
    is written with, and the `MAX_SVG_*` bounds in `limits.ts`, the first
    of its bounds that were measured, each saying how, on what and when,
    but for how many removed names a person is shown, which is chosen:
    bytes as the file comes and as written, depth, elements, stops, dashes,
    numbers, style rules and the cascade's work (`MAX_SVG_CASCADE`), what a
    drawing costs a reader to paint (`MAX_SVG_SEGMENTS`, a clip path
    counted for every element it clips) and the page-sized transparency
    groups it makes (`MAX_SVG_GROUPS`). `MAX_SVG_COORDINATE` holds every
    number, every transform composed from the root and its inverse, and
    the matrix a gradient is drawn under in any box inside its shape's,
    which the converter's box of a curve is: past it, PDFKit threw from
    inside pdfmake for drawings the cleaner had accepted, and a gradient
    the shape's own box held under it wrote 5 × 10^12 in the converter's. `MAX_SVG_SEGMENTS` is
    10,000: a path every segment of which crosses its box cost a reader
    1.15 to 1.84 s at 30,000 and 0.12 to 0.55 s at 10,000, measured on 18
    October 2026, so a detailed crest may need simplifying first.
  - saxes 6.0.0 is a devDependency, the tests' second reader of every
    cleaned drawing. Nothing is added to what the package installs.
- **`@formancy/report-runtime`:** re-exports `checkSvg`, `cleanSvg`,
  `SVG_REFUSAL_CODES`, `SVG_ELEMENTS`, `MAX_SVG_BYTES`, `MAX_SVG_SEGMENTS`,
  `MAX_SVG_GROUPS`, `MAX_SVG_COORDINATE` and `MAX_SVG_DEPTH` and their
  types, `SvgExtent` among them, for an engine and for a host that
  approves assets beside its render code. A host's answer for an SVG past
  `MAX_SVG_BYTES`, a mebibyte, is refused as `invalid-asset` before it is
  copied, as one past 20 MB is for any asset.
- **`@formancy/report-render-pdf`:**
  - An SVG image is drawn as vectors in its box, `contain` as
    `xMidYMid meet` and `cover` as `xMidYMid slice`, clipped to the box,
    never embedded as an image.
  - It draws only bytes `checkSvg` accepts, and refuses any other as
    `invalid-asset`, naming the asset and what cleaning would change,
    before pdfmake runs. A PNG or a JPEG declared an SVG, and an SVG
    declared either, is refused saying what it is.
  - Behind the check, its own list of the elements a cleaned drawing
    holds, held to report-spec's `SVG_ELEMENTS`, and converter callbacks
    that refuse an image and a warning. Neither stops a link, which the
    converter writes whatever its callbacks say; the check and the list
    do.
  - **A logo in a page header or footer is drawn again on every page**, so
    it grows the PDF and the render with every page, where a PNG is
    embedded once: a header logo of 30,000 lines, more than a drawing may
    now hold, took a 32-page render 2.8 s longer than one of a single
    rectangle, measured on 18 October 2026 (0030 says how).
    `MAX_SVG_DRAWING` bounds what drawing SVGs costs one render, every 32
    bytes of a drawing counted beside what it draws, since pdfmake and the
    converter read its whole text each time; a page region's is counted on
    every page `maxPages` allows, so at 200 pages a header logo may cost
    5,000 units however short the report; and every SVG of a body is held
    to one drawing's bounds as though all fell on one page. Both are
    refused as `content-too-large`, naming the asset.
  - **A reader pays for what a logo paints.** svg-to-pdfkit makes every
    clip and translucent gradient a group the size of the page, and a
    rasteriser pays for a segment on every row it spans, so the worst
    drawing the bounds accept, 15 mm square, added 0.19 s to a page drawn
    at a device pixel ratio of 1 and 0.39 s at 2, and page-wide 0.27 s and
    0.55 s, in headless Chromium on 18 October 2026, against 0.06 to 0.09 s
    for a starter page.
  - **In an e-invoice, an SVG is held to what its PDF/A-3 can hold**, and
    refused as `unsupported`, naming the image and saying what to do,
    before pdfmake runs: one whose numbers could pass the 2,147,483,647 a
    PDF/A holds an integer to, less a margin of 5.7 % for rounding, or
    whose drawing svg-to-pdfkit nests more than 28 graphics states deep.
    The converter writes a page-sized group's box and a gradient's matrix
    through the inverse of the drawing's transform and the image's box,
    and an outline in points of its own: a logo whose clip and
    transparency are shrunk a millionfold, approved and drawn a point
    square, wrote a box of 78,520,000,000 into an e-invoice that said it
    was a PDF/A-3b, which veraPDF 1.30.3 failed, and an arc whose radii
    the converter grows to reach its ends wrote control points of 5 ×
    10^17 at any size, measured on 18 October 2026. A logo shrunk so is now
    refused on A4 below 41.6 pt square, where a test holds report-corpus's
    `SVG_BOUND`, shrunk alike, and such an arc, or a path of thousands of
    reflected quadratics, at any size; the invented exporter samples make
    their page-sized groups under no shrink and nest five deep at most. A
    report that is no e-invoice draws every such SVG as before.
- **`@formancy/report-corpus`:** `readPdfNumbers` reads every number a
  PDF writes, in its objects and its content streams, each an integer or a
  real as written, since veraPDF reads none in a soft mask's group, a
  clip's; and
  `SVG_BOUND`, a drawing at each bound an e-invoice holds an SVG to, with
  `SVG_BOUND_SIDE`, the smallest box the renderer draws it in. The PDF
  reader gives each page its painted
  paths, their paint and the rectangular clip each was painted inside,
  skipping what a soft mask paints, and no longer throws on a transparency
  group's form, to which PDF.js hands no matrix; `verify` finds each SVG
  drawing by a clip of its size with paint inside it, and `verifyInk`
  holds a band of the page's pixels around it to white; `readAnnotations`
  reads a page's links; `SVG_FIXTURES` draws a mark and a clipped gradient
  `contain` and `cover`, in the body and in a page header on three pages.
  The renderer trial's adapters refuse an SVG image.
- **The e-invoice gate** draws the first sample's e-invoice with a page of
  SVGs in every way svg-to-pdfkit paints one -- a clip path, a gradient, a
  translucent stop, a group at an opacity, a dash -- and with `SVG_BOUND`
  in its smallest box, each a variant veraPDF and Mustang accept.
- **What it does not do:** draw text in an SVG, inline `use`, turn a
  colour's alpha into an opacity, follow a reference out of the file, or
  compare the PDF with a browser's drawing of the same SVG. What prints
  is in the approved form; that it is the drawing approved rests on the
  host's lookup, which the runtime trusts to return the bytes the digest
  pins, as before. An e-invoice's SVG is refused by a bound on its
  numbers, never by reading the PDF back, and the bound assumes the
  converter's arithmetic strays no further than its margin, which
  matrices built to cancel one another term by term could defeat. The reason 0010 gave for that, no hash function without
  Node or the DOM, has not held since 0.1.0, and 0030 says so. No starter
  has a logo yet, and neither builder adds an image asset or approves an
  SVG: a builder places only an image of an asset or a field the report
  already has.

**A report's e-invoice is drawn as the PDF/A-3b that embeds its XML: the
German hybrid invoice**
([0031](docs/decisions/0031-an-e-invoice-is-drawn-as-a-pdf-a-3b-that-embeds-its-xml.md)).
In a German ZUGFeRD invoice the XML the PDF embeds is the invoice, so the
renderer refused every e-invoice rather than hand over the picture without
it. A final render of a report with an e-invoice is now a PDF/A-3b that
carries the runtime's XML as `factur-x.xml`, the page and the invoice it
prints in one file, in the EN 16931 profile and for Germany: France is
still not claimed.

- **`@formancy/report-render-pdf`:**
  - A document whose e-invoice it knows is drawn as a PDF/A-3b, and on the
    final pass alone, through PDFKit's own document before it ends, embeds
    the runtime's XML byte for byte as `factur-x.xml`, `text/xml`, related
    as `Alternative` and dated with the document's creation date, and
    appends the fx properties and their extension schema to the XMP. Every
    other report is drawn as before: PDF/A for every report would refuse a
    0.1.0 template's CMYK logo, or its title with an `&`.
  - It refuses, as `unsupported` and before pdfmake sees the document, a
    CMYK JPEG in an e-invoice, naming the image, since DeviceCMYK beside the
    PDF/A's sRGB output intent is no PDF/A; XML holding a lone surrogate,
    which an encoder would write as another character; and a title holding
    `&`, `<`, `>` or a character XML 1.0 cannot write, naming `info.title`,
    which PDFKit writes into the XMP unescaped.
  - It reads a JPEG's frame header where PDFKit reads it, and refuses as
    `invalid-asset`, in every report, a JPEG PDFKit would read otherwise:
    a JPG or DAC segment before the frame header, which PDFKit takes for
    it, a second frame header, or a frame of other than one, three or four
    components, which PDFKit gives no colour space. A DAC segment shaped as
    a frame of four components had an RGB JPEG drawn in DeviceCMYK past
    the e-invoice's refusal, which veraPDF failed; 0.1.0 drew such JPEGs
    wrong in any report, and a template holding one now stops rendering,
    an arithmetic-coded JPEG that writes its DAC segment first among them.
  - Every other kind of image PDFKit embeds is drawn in an e-invoice, and
    the e-invoice gate judges one of each. A PNG whose transparency is a
    colour key is drawn, as since 0.1.0, as PDFKit's png-js reads it: a
    grey key by its high byte, and an RGB key as twelve numbers where a PDF
    reader wants six. Pinned in the corpus and not patched.
  - A render of an e-invoice reads one file besides the fonts: PDFKit's ICC
    profile, `data/sRGB_IEC61966_2_1.icc`, which PDFKit reads with `fs`,
    past pdfmake's access policy. A host that bundles the Node entry puts
    it where the bundled PDFKit's `__dirname` points.
  - What PDFKit writes is left as it writes it, and pinned: a `/CheckSum`
    of 32 hexadecimal digits, and one trailer `/ID` for two PDFs of one
    title and creation date, as the corpus's three samples share one. A
    patch would be a copy of PDFKit.
  - The browser entry draws an e-invoice's every object as the Node entry
    does, each stream inflated, which a test now holds; not its bytes,
    since pdfmake's browser build deflates with a zlib of its own: 37,307
    bytes of the first sample against Node's 37,578, measured on 18 October
    2026.
  - The samples are 8,497 to 8,564 bytes larger as PDF/A-3b than plain, and
    were no slower beyond the noise of a busy machine, measured on 18
    October 2026 (0031 says how).
- **The page is proved against the XML on the PDF:** each sample's every
  line and total, as PDF.js reads it, is the XML read out of the same PDF,
  whose amounts BigInt recomputes from the data; a template that prints a
  total of its own, or a column other than the one its e-invoice names, is
  caught where it differs.
- **`@formancy/report-corpus`:** reads what a PDF embeds and says of
  itself: `readPdfObjects`, with `@pdfme/pdf-lib` 6.2.4 (MIT), now among
  its dependencies rather than its devDependencies since its source imports
  it and the e-invoice gate runs that source; `readXmp`, with saxes; and
  `readPdf`'s attachments, with PDF.js. `inflatedDigest` hashes a PDF's
  objects with every stream inflated, for a PDF whose bytes another zlib
  may write otherwise; it was the gate's own and moved here, so that the
  renderer's browser test reads it too. `IMAGE_KINDS` makes in code an
  image of each kind PDFKit embeds in a way of its own. The corpus is
  never published.
- **The dependency guard reads ICC profiles**, since every e-invoice a
  customer sends embeds one and a profile states no terms to read: every
  `.icc` or `.icm` file in the production dependencies of a published
  package, and every file there whose header is a profile's, but code and
  text it does not open, is refused unless `ICC_PROFILES` holds its
  SHA-256 with the licence sentence a review read. It holds PDFKit's, the ICC's sRGB2014, which "may be
  copied, distributed, embedded, made, used, and sold without restriction".
- **The e-invoice gate judges the PDF:** veraPDF 1.30.3, fetched from Maven
  Central and refused unless its SHA-256 is the registered one, and
  Mustang judge each sample's PDF/A-3b; seven variants, the first sample's
  e-invoice drawn on every starter's pages, on the fonts fixture's, and on
  a page of every image kind PDFKit embeds with a QR code, a rectangle, a
  rule and a logo in its header, since a customer's e-invoice draws more
  than the samples' one page; and seven PDF controls. Mustang is read in
  its PDF part as well, since it exits 0 on a PDF/A failure where the XML
  is valid (its issue #1293), and pdf-lib counts each PDF's files and
  compares their bytes, since neither tool compares a file's declared
  checksum or size with its bytes, nor its relationship with the
  profile's, which three controls show. The gate holds what each sample's
  and variant's XMP states, its file name and its conformance level, to
  the XML it embeds, since Mustang holds the level to a fixed list alone.
  veraPDF's licence, GPL-3.0-or-later OR MPL-2.0, is admitted for the gate
  at 1.30.3 alone, and a floor of 1.30.2 keeps it and the copy inside
  Mustang past CVE-2026-54078 and CVE-2026-54079. The downloads are now
  86,368,974 bytes, and a run from the cache took 103 s on Zulu 25 and
  130 s on Temurin 17, beside other work on one workstation on 18 October
  2026. A change to what a starter draws now fails the job until the gate
  is recorded again with `--record`. The release report judges each file
  by the tools of its format, XML or PDF, with a veraPDF column, shows a
  variant as one, and fails a run that ran a veraPDF below the floor, its
  own or Mustang's, rather than resting on the gate's refusal alone.
- **The install gate draws the e-invoice** from the packed tarballs and
  reads the PDF's bytes with Node alone: the one file, its name and
  relationship, the XML byte for byte, the XMP and the reviewed profile,
  at the PDFKit a clean npm install resolves; its preview embeds nothing.
- **The XMP's fx values still rest on a transcription** of the Factur-X
  specification: its namespace, prefix, properties and schema name, which
  Mustang agrees with by name. The transcription gives the namespace two
  ways, with `:invoice` in its section 6.3.1, which the renderer writes,
  and without it in its rule BR-HYBRID-04. No validator reads the
  namespace, and the official package's XMP example needs a registration
  with FeRD the rightsholder has not made; the renderer's test holds the
  values to the transcription's, and says so.
- **The EPC QR code page's limits say it**, in its four languages: its
  samples are no e-invoice, and Formancy Report's source now draws one as a
  PDF/A-3b that embeds its XML, for Germany alone, which veraPDF, Mustang
  and KoSIT judge on the German samples. 0028 asked the change that draws
  the PDF/A-3 to say so there; the new words are no native speaker's.
- **The documents:** decision 0031 and its register entry; the records it
  extends or amends, 0003, 0005, 0006, 0011, 0014, 0027 and 0028, each
  read again and stamped, 0005's and 0014's again after the review, 0027's costs kept as written and the three lines
  of its register that 0031 outdates moved to 0031's; and the
  architecture's sections: PDF/A-3 among the constraints, `pdfa.ts` and
  the readers in the building blocks, the flow from the table to the
  PDF/A-3b in the runtime view, PDFKit's profile in what a host needs, the
  proof on the PDF and the gate on PDFs in verification, and what 0031
  accepts in risks and debt.

**The Studio's Preview stands in the design view's place in any window
too narrow for it beside the builder**
([0029](docs/decisions/0029-the-preview-stands-in-the-design-views-place-where-it-does-not-fit-beside-the-builder.md)).
Asked on 17 October 2026 why the preview is not visible on a normal
screen: below 2053px it stood under a builder as tall as the window, so
its first page began 1092px down a 1440 by 900 window and 960px down a
1366 by 768 one, and a visitor saw no PDF without scrolling.

- **`@formancy/report-builder-core`:** the `hostView` option names a view
  of the host's own. The state's `hostView` says whether it is shown and
  where, `'middle'` or `'beside'`, and `view` what the middle pane shows.
  `showHostView`, `hideHostView` and `placeHostView` change it, and the
  toolbar's Design view, `openPanel('canvas')`, takes the middle back from
  it. While the host's view stands there the zoom, which is the design
  view's, is unavailable and says so, rather than change a readout beside
  the host's own and nothing anybody sees. Six new `BUILDER_SCENARIOS`, and
  a `host` step kind that every runner of them implements.
- **Both builders** draw a host's view in the design view's place, as a
  bare region named after it, with none of report-builder.css's rules --
  the workbench's reduced-motion `.wb *` reaches it -- and none of the
  builder's keys: Ctrl+Z pressed in the Preview undoes nothing, nor, in
  React, in a portal the host opens from it. React takes it as the
  `hostView` prop, Angular as `<ng-template reportHostView>`, and either
  exists only while it is drawn. When the host swaps the middle pane from
  under the keyboard, as the window crosses the width, the keyboard goes
  to what stands there rather than down to the page.
- **The Studio:**
  - Up to 2052px the Preview stands in the builder's middle, the outline
    and the properties beside it, so a property edited there prints in
    sight. Measured in Chromium on 18 October 2026, nothing scrolled, its
    first page shows 332px in a 1366 by 768 window at 81 %, 464px in 1440
    by 900 at 90 %, 506px in 1536 by 864 at 102 % and 722px in 1920 by
    1080 at 150 %. From 2053px nothing changed.
  - The bar's Preview shows and hides it at every width, and the toolbar's
    Design view gives the design view its place back. Every starter opens
    with its Preview shown, and keeps whether it is.
  - From 769 to about 1000px the middle is what the side panes leave, 87px
    at 769, and the Preview there scrolls rather than cut off a control;
    hiding a side pane gives it room. On a phone the page scrolls past the
    bar to the builder, as it did under 0019, and the Preview in its middle
    scrolls as one.
  - A window shorter than the bar and 32rem of builder scrolls the page
    instead of squeezing the panes.
  - The keyboard on the Preview beside the builder goes with it into the
    middle as the window narrows, and in Angular only one Preview is drawn
    while it moves out again.
  - The Preview keeps the PDF on its paper until PDF.js has loaded the
    newer one. It let the older one go as the newer arrived, and a redraw in
    between threw and blanked the whole Studio, every edit with it: a side
    pane hidden, or on a phone the bar's Preview pressed, within about 50 ms
    of an edit printing did it every time in review. Main's viewer let
    the PDF go the same way, where only a window resized, or the Preview's
    own zoom pressed, at that moment reached it.
- **The browser gate** checks where the Preview stands at every pass, its
  first page in the first viewport, the swap both ways by keyboard, the
  window crossing 2052px, and a side pane hidden, or on a phone the bar's
  Preview pressed, the moment an edit prints, with four light passes more:
  1366 by 657, 1366 by 768, 1536 by 864 and 1920 by 1080. The workbench's
  reduced-motion `.wb *`, which now reaches the Preview, is admitted on it
  and its paper while it declares transitions alone.
- **The install gate** draws each packed builder a second time with a
  host's view, held to report-builder-core's README by `structure.ts`.
- **The README's phone picture** is retaken: the Studio opens there on the
  Preview, the builder's one pane.
- **The getting-started guide** no longer says `ReportBuilder` takes one
  prop.

**A report can carry an EN 16931 e-invoice, whose Factur-X / ZUGFeRD XML
the runtime writes from the values its page prints, and which the entry
above draws**
([0027](docs/decisions/0027-a-report-carries-one-en-16931-invoice-written-from-the-values-its-page-prints.md)).
From 1 January 2027 a German seller above EUR 800,000 of turnover must
issue e-invoices to German businesses, and from 1 January 2028 every
seller must, where both are established in Germany and but for an invoice
of 250 euro or less, a ticket and a small business's invoice; a ZUGFeRD
PDF in the EN 16931 profile counts, and in it the embedded XML is the
invoice. A report printed the picture alone, and an
XML written beside it would have been a second computation of the same
totals, and a picture that says something else than its XML may be a
further invoice under § 14c UStG, as the BMF's letter of 15 October 2025
says. So the page and the XML now read one
evaluation of each line and one computation of each total. The PDF/A-3b
that embeds the XML is the entry above; this step had the renderer refuse
every e-invoice rather than print the picture without the invoice.

- **`@formancy/report-spec`:**
  - An `eInvoice` block at the report's level: kind `facturX`, the EN 16931
    profile, a commercial invoice (380) in euro, its seller, buyer, dates,
    VAT categories, lines, payment instructions, terms and paid amount.
    Its texts are runs, read as a paragraph's in the report's scope, and a
    page number or count is refused in every one, since the XML is written
    before there are pages.
  - **Its lines are the table's:** `lines` names the table over the detail
    dataset and the four columns that print each line's name, quantity,
    net price and net amount, none of which may be hidden, so that the
    page and the XML read one evaluation of each line. A line's
    identifier, unit and VAT category are codes read from each row.
  - EN 16931's rules as functions over text (`en16931.ts`), which the
    validator applies to literals as `invalid-e-invoice` and the runtime to
    data, each refusal naming the business term and the rule and never the
    value: a name, an IBAN or a VAT identifier is personal data.
  - Units, countries, VAT prefixes and schemes come from closed lists
    (`UNIT_CODES`, `COUNTRY_CODES`, `VAT_PREFIXES`, `SCHEME_IDS`), each
    chosen, narrower than CEN's and held to its lists: a shape check would
    pass `UK` or `Stk`, which every validator refuses after the render was
    called final.
  - VAT categories S, E and AE, at most `MAX_VAT_CATEGORIES`, rates compared
    by value; no allowances and no charges, so a discount is a line of
    negative quantity at a positive price, since a negative net price is
    refused (BR-27). A net amount is a whole number of cents and never
    rounded. A standard rate is 0.5 or more, since BR-CO-17 rounds a lower
    one to 0 and both pinned validators then refuse its tax. A German
    invoice says when it was supplied, and gives the seller's and the
    buyer's street, post code and city, as § 14 Abs. 4 Satz 1 Nr. 1 UStG
    asks, which EN 16931 does not.
  - An identifier or a code the XSD types as a token -- the invoice
    number, the registration identifiers, the post codes, the BIC, a
    line's identifier -- holds no tab, line break, double space or space at
    either end: a schema-aware reader collapses them, and would read
    another identifier than the page prints.
  - **The payment account is held to the EPC QR code's IBAN rule**, and
    its BIC to its BIC rule, so an invoice that prints a code beside its
    XML names one account and one bank by one rule each; the IBAN rule's
    refusal of a QR-IBAN now says "a SEPA credit transfer in euro carries
    none". A QR-bill or an EPC QR code printed with an
    e-invoice is paid to its account, and a QR-bill in its currency.
  - The title of a report with an e-invoice may not hold `&`, `<` or `>`:
    the renderer writes it into the PDF/A's metadata, where pdfkit does not
    escape it. Its page may print them.
  - `FACTUR_X` and `FACTUR_X_PROFILES`, the names the PDF carries,
    resting on a transcription of the Factur-X 1.09.2 specification until
    the specification itself, behind a registration, is read.
  - The format stays at version `'0'`. **0.1.0 refuses a report with an
    e-invoice**, whole, as `unknown-property`.
  - The validator reads an e-invoice in every report, so a host that
    bundles report-spec, report-core and report-runtime carries its rules
    and its writer whether its reports have one or not: 145,932 bytes
    minified grew to 194,092, measured on 17 October 2026 (0027 says how).
- **`@formancy/report-core`:** in a report with an e-invoice, and in no
  other, every place that reads `totals` reads `invoice`, `vatBasis` and
  `vatAmount`, the totals the runtime computes for the page and the XML;
  they are refused where they are computed from. The e-invoice's dates, its
  paid amount, its line codes and the named columns are typed by their
  business terms. A new error, `e-invoice-total-unprinted`, refuses a page
  that leaves out a total the XML holds, since a picture without the VAT
  is not the invoice; another, `e-invoice-format-differs`, one that prints
  a total or a line's net amount at fewer than two places or in another
  currency, a net price in another currency, or an item's name in another
  case, since a page of 872 € over an XML of 871.63 is two invoices. Every
  command keeps the e-invoice as it was. The exported `Members` type now
  requires `invoice`, `vatBasis` and `vatAmount` maps, and `SCOPE_NAMES`
  holds the three names, so code outside the repository that builds a
  `Members` value must add them. `ExpressionSite` gains an optional
  `format`, the format a run prints its expression with.
- **`@formancy/report-runtime`:**
  - EN 16931's totals and VAT breakdown computed once, in `Decimal`
    (`e-invoice-totals.ts`): each category's VAT rounded once, half away
    from zero, never per line. The table prints the very value the XML is
    written from, and the names are bound to the very totals.
  - The CII XML of a Factur-X 1.09.2 / ZUGFeRD 2.5.2 invoice in the EN 16931
    profile, in `document.eInvoice` with the name, relationship and
    conformance level the renderer embeds it by. It is written one way,
    so the same report and data are the same bytes.
  - Every text, date and line term held to EN 16931's rules once the data
    resolves it, and a final render with no lines refused. A line's net
    amount is refused unless it is its quantity times its net price,
    rounded once to the cent, as EN 16931 defines it and Mustang
    recomputes it; a line identifier an earlier line has is refused, since
    it is each line's own; and a quantity or a net price its column prints
    at fewer places than the data gives is refused, since the page would
    round what the XML does not. A QR-bill or an EPC QR code printed with
    an e-invoice must ask for the amount due, or leave it to the payer. A
    final render that wrote no XML and recorded no reason throws, as a
    defect, rather than hand on a document a renderer would draw as a
    plain PDF.
  - A preview writes no XML, warns `e-invoice-preview` and labels every page
    "Preview: not an e-invoice, and not a final report"
    (`E_INVOICE_PREVIEW_LABEL`): a complete preview would otherwise look
    like the invoice. A preview that lacks data keeps `PREVIEW_LABEL`.
  - The XML has no bound but the 100,000 detail rows a render reads at
    most: at that many lines it was 117 MB, measured on 17 October 2026
    from the built package, the median of five runs, on Node 24.21.0 and
    an Intel i9-10900K.
- **`@formancy/report-render-pdf`:** a document with an e-invoice whose
  file name, conformance level or relationship it does not know is refused
  as `unsupported`, naming `eInvoice`, in both entries and before pdfmake
  sees it; this step refused every other e-invoice too, and the entry
  above draws them.
- **`@formancy/report-corpus`:** three e-invoice samples, not starters, the
  euro invoice's firm invoicing German businesses: at 19 % and 7 % paid by
  SEPA credit transfer; reverse charge with an invoicing period; and an
  exempt line, a discount line and a payment on account. Their XML is held
  to a BigInt computation, and each line and total the page resolves to the
  XML. A line's identifier is its position: the article number the table
  prints is the seller's own, which two lines of one article would share.
  saxes 6.0.0 (ISC) reads the XML in the corpus's tests and, through the
  corpus, in the e-invoice gate's scripts; the corpus is never published.
- **A gate of its own, `e-invoice`:** Mustang 2.26.0 and KoSIT's validator
  1.6.3 with its XRechnung configuration of 2026-08-31, each fetched by URL
  and refused unless its SHA-256 is the one `docs/release/e-invoice-tools.json`
  registers, run on the Java the register names, with Java's HTTP and
  HTTPS proxies pointed at a dead port (a raw socket is not caught), over
  the samples' XML and controls each broken one named way, a standard rate
  of 0.49 % that breaks BR-CO-17 among them; and report-spec's code lists
  and rule ids held to
  the schematrons they run. A warning fails it unless
  `scripts/e-invoice/accepted.json` accepts it with its reason, and a run
  fails where the corpus recorded for the judges' tests is not the one it
  judged; a recording holds no path of the machine it was made on. The
  release report reads its verdicts and fails a run on them, holding each
  tool to its register by the hash the gate measured and the version the
  tool reported of itself, and the Java's major version in CI to the
  register's. The tools run in CI and no package carries them.
- **The install gate validates and resolves an e-invoice** of its own from
  the packed packages, reads its XML for the totals its page prints, and
  draws its labelled preview; the entry above draws the e-invoice.
- **The EPC QR code page's limits said what an e-invoice was at this
  step**, in its four languages: the PDF is still no e-invoice, and the
  runtime writes the XML of a ZUGFeRD or Factur-X invoice, for Germany
  alone, which nothing embedded in a PDF then; the entry above says it
  again. The page said only
  the first, which 0028 had said a change that builds an e-invoice must say
  again; a paragraph added to 0028 says the same, its costs left as they
  were written, and its register was read again and holds. The new words
  are no native speaker's.
- **The architecture's sections place it**
  ([`docs/architecture/`](docs/README.md#architecture)): EN 16931,
  Factur-X / ZUGFeRD and the UStG among the constraints, its modules and
  saxes in the building blocks, its flow from the table to the XML in the
  runtime view, the gate's tools in the deployment view, exact totals and
  closed lists among the cross-cutting concepts, a page that differs from
  its XML and the XML's measured cost among the quality requirements, the
  gate in verification, and what 0027 accepts in risks and debt.

**The EPC QR code has a page in four languages, and the euro invoice
comes as samples from Austria, France, Italy, Spain, the Netherlands and
Ireland**
([0028](docs/decisions/0028-the-euro-invoice-comes-as-samples-from-six-euro-countries-and-an-epc-qr-code-page-shows-them.md)).
A reader who looked for the code in their language found no page, and the
one euro invoice showed Germany's words, rate and account alone.

- **The corpus's `EURO_INVOICE_SAMPLES`:** the euro invoice starter,
  unchanged and still the German sample, and six samples in de-AT, fr-FR,
  it-IT, es-ES, nl-NL and en-IE. Each sells the starter's boiler parts to
  a private customer, from an invented firm of its country, at its
  country's standard VAT rate as the EU's Your Europe table gave it on 17
  October 2026, in words no native speaker has reviewed. They sell parts
  rather than the starter's maintenance because France and Ireland tax a
  home's maintenance at a reduced rate, as the French administration's
  and Revenue's own pages say, and Italy does too by secondary sources:
  the standard rate printed on that work would have been wrong there.
  Each writes its firm and its customer's address as its country does; the
  French prints the legal form, share capital and SIREN France's
  administration asks of a company's invoice. The Austrian sample wears
  Austria's frame and "Zahlen mit Code", and no other does; the Italian
  says it is a courtesy copy of the electronic invoice, and where its
  customer finds the original. What else each country's invoicing law
  asks, nobody here checked whole, and decision 0028 says what is known to
  be missing.
- **Their accounts pay nobody, as far as could be read.** Each IBAN's
  check digits are right, the national ones as well as ISO 13616's. The
  German, Austrian, French, Spanish and Dutch ones are of a bank code their
  countries' registers, read the same day, give no bank. The Italian and
  Irish registers could not be read, and those two accounts claim nothing
  more than their check digits.
- **They are proved on their PDFs** by report-render-pdf's
  `euro-samples.test.ts`: one page each, every amount as `Intl` formats
  its locale, and the code decoded from the page asking for the total it
  prints, beside the details it holds. They are not starters, so the
  Studio's picker, pictures and browser gate are what they were.
- **Their pictures** are `docs/images/euro-invoice-at.png`,
  `euro-invoice-fr.png`, `euro-invoice-it.png`, `euro-invoice-es.png`,
  `euro-invoice-nl.png` and `euro-invoice-ie.png`, in
  `docs/images/samples.json` beside the QR-bill invoice's samples. The
  README shows each.
- **The EPC QR code page**, `/report/de/epc-qr-code/`,
  `/report/fr/qr-code-sepa/`, `/report/it/qr-code-sepa/` and
  `/report/en/epc-qr-code/`: what 0025's code does, each card resting on
  tests the page's suite holds to the checkout, what it does not do, the
  euro invoice from each country with the page's own language's first, how
  to try it, and
  where it stands, with a link to the record that cites where each rate
  and register was read. It and the QR-bill page link each other: one for
  an invoice to an account in Switzerland or Liechtenstein, in francs or
  euro, the other for one paid by a SEPA transfer in euro.
- **The site checks every page's status before it renders any,** and
  names each stale page in one error: with two pages each refusing on its
  own, a release commit would have met the second only after fixing the
  first. The EPC QR code page's status refuses a release after 0.1.0, as
  the QR-bill page's does.
- **The pages refuse the name some German banks give the code,** in any
  case, its two words joined or apart by spaces, dashes, hyphens or
  invisible characters, in a page's source, its text and its attributes:
  0025 keeps it off everything here, its owner and its rules unknown, and
  nothing held that on the pages.
- **RELEASING.md**'s second step names both pages' statuses.

**The architecture is documented, in arc42's sections, as formancy.ai's
is** ([`docs/README.md`](docs/README.md),
[0026](docs/decisions/0026-the-architecture-is-documented-in-arc42s-sections-held-to-the-repository-by-a-guard.md)). The rightsholder asked that
every change be documented, and the architecture had no document beyond
the decision records: nothing said in one place what each package may
import, how a report goes from data to a PDF, what a host needs, or what
each gate proves and does not.

- **`docs/architecture/`**: introduction and goals, constraints, context,
  strategy, building blocks, runtime view, deployment, cross-cutting
  concepts, quality requirements, verification, risks and debt, and a
  glossary, each linking the records behind what it states and naming the
  test or gate that holds a claim where one does. It describes `main` as of
  the EPC QR code
  ([0025](docs/decisions/0025-a-report-prints-an-epc-qr-code-held-to-the-epc-rules-beside-the-qr-bill.md)),
  which it places beside the QR-bill wherever the sections describe a
  payment code, and says "planned" only where the README or a record does.
  The quality goals are not ranked, because no record ranks them.
- **`scripts/architecture.test.mjs`**, in `pnpm test:repo`: it fails when
  a section or the entry is missing; when a workspace package or app,
  read from `pnpm-workspace.yaml`'s globs and each manifest, has no row in
  the building blocks' table, or its row names other dependencies, peers
  or packages from elsewhere than its manifest declares; when a decision
  record is linked from no section; when a relative link there reaches no
  file, or a fragment no heading GitHub would anchor; and when a path
  written there as code names nothing the checkout holds. So a new
  package, dependency or record, or a renamed file the sections name,
  fails the guard until the architecture says so. The table names no
  versions, because a typed version is wrong after the next upgrade and
  nothing would fail; the README's generated table has them. Each rule was
  watched failing with its defect planted. What a section says about a
  record, and which layer a package stands in, are held by review.
- **GitHub's heading anchors are read once**, by `scripts/heading-anchors.mjs`,
  for the architecture's guard, the getting-started guide's and the product
  pages' link check. Each had its own copy, and on a heading with a link
  and an entity in it the three gave three anchors, so a link one passed
  another could refuse.
- **`CLAUDE.md`** asks for the architecture section a change touches, as
  formancy.ai's does, and the README's documents start from
  `docs/README.md`.

**A report can print an EPC QR code, which a banking app pays a SEPA
credit transfer from**
([0025](docs/decisions/0025-a-report-prints-an-epc-qr-code-held-to-the-epc-rules-beside-the-qr-bill.md)).
A euro invoice can be paid by a banking app that reads a code printed on
it, the code the EPC's guidelines EPC069-12, version 3.1, define. A
report could print one only as a QR code whose content the template
wrote out element by element, and nothing checked it: an IBAN typed
wrong, an amount in the report's locale's format, or a payload past the
331 bytes the EPC allows would have printed a code no app pays, or one
that pays someone else.

- **`@formancy/report-spec`:**
  - An `epcQrCode` component, standing wherever a QR code may: its
    `size`; `beneficiary` and `iban`, runs; an optional `bic`, `reference`
    or `text` -- never both -- and `information`, runs; `amount`, an
    expression; `purpose`, four capital letters; and `caption:
    'zahlenMitCode'`, Austria's frame. Each text is read as a paragraph's
    in the report's scope, and a page number or count is refused in every
    one, since all are encoded before there are pages.
  - The EPC's rules, as functions over text: `checkEpcIban`,
    `checkEpcBic`, `epcPairing`, `checkEpcReference`, `checkEpcText` with
    `EPC_BENEFICIARY_RULE`, `EPC_TEXT_RULE` and `EPC_INFORMATION_RULE`,
    `checkEpcField` over the one table of the code's texts,
    `EPC_TEXT_FIELDS`, and `epcBlank`, `checkEpcPurpose`,
    `checkEpcAmount`, `epcPayload`, `checkEpcPayload`, `EPC_MAX_BYTES` and
    `utf8Length`; and how a code is printed:
    `EPC_MAX_VERSION`, `qrSymbolModules`, `epcModule`, `EPC_FRAME`,
    `EPC_CAPTION`, `EPC_CAPTION_MODULE`, `epcLeastVersion` and
    `epcCaptionBreak`.
  - An IBAN is of a country of SEPA, of that country's length, with its
    check digits right, and no QR-IBAN, which SIX keeps for QR-bills in
    francs: a transfer in euro to one is not credited. A BIC is of the
    account's country, and is required for an account outside the EEA, as
    the EPC still requires it there. Which countries those are is one
    table, recorded from the EPC's list, EPC409-09 version 8.0, with the
    lengths python-stdnum's copy of release 101 of SWIFT's IBAN Registry
    gives; SWIFT's own file was not read. A creditor reference is written
    in capitals, as the IBAN is, since the payer may not change it.
  - A blank literal text is refused, as the text left out: an element the
    code holds has one character at least, and a second spelling of an
    absent one would hash apart from it.
  - The validator applies the rules to literal texts as
    `invalid-epc-qr-code`, and the runtime the same functions to data, so
    the editor and the render cannot read the EPC two ways. A refusal names
    the field and the rule, never the text, which may be a person's name or
    account.
  - **The IBAN's check digits and the creditor reference are the
    QR-bill's own**, moved out of its rules into one module both codes
    read: a second copy could disagree about which account is typed right.
    `QrBillCheck` is now the shared `PaymentCheck`.
  - The format stays at version `'0'`. **0.1.0 refuses a report with an
    EPC QR code**, whole, as `unknown-kind`.
- **`@formancy/report-core`:** a new code is named `epc-qr-code`. Its texts
  are compiled in the report's scope, and its amount must give a decimal
  or null, by the one rule a QR-bill's amount is held to; the error names
  the code it is the amount of, and the code's id.
- **`@formancy/report-runtime`:**
  - An `EpcQrCode` block, holding the EPC's payload: SCT in euro in UTF-8,
    version `001` with a BIC and `002` without, every element up to the
    last a line and nothing after it. The EPC's first example is written
    byte for byte.
  - The amount is written as short as it can be, `EUR12.3`, as Austria's
    PSA asks, from the decimal's own digits, and never rounded: one with a
    third decimal is refused, so the template rounds where it computes the
    total.
  - Every text is held to the EPC's rules once the data has resolved it,
    a null that cuts one short refuses a final render, and a preview that
    lacks a text the EPC requires is refused. An optional text the data
    gives empty, blank or null is left out of the code, in a final render
    as in a preview: a nullable field's null is how data says "none".
  - It hands on report-spec's print decisions an engine draws by, as
    report-spec's own objects, as it does the QR-bill's.
- **`@formancy/report-render-pdf`:**
  - An EPC QR code is encoded by uqr at level M, never past version 13,
    and without a caption is drawn exactly as a QR code is, held to the
    same 0.4 mm floor.
  - With `caption: 'zahlenMitCode'` it is drawn as Austria's PSA prints
    one: modules of 15 to 20 mil, a frame with rounded corners four
    modules from the symbol on the left, above and below, and "Zahlen mit
    Code" up its right side, beside the frame's line there, in the
    Liberation Sans the package ships. Where a short payload would print
    modules wider than 20 mil, the version is raised, rather than refusing
    the code, and it scans to the same bytes: otherwise one template would
    print one invoice and refuse the next by the length of its data. A
    captioned square is 68.06 to 118.6 pt (24.0 to 41.8 mm).
  - It refuses a payload past 331 bytes, modules outside the floor or the
    PSA's widths, and a caption it cannot draw in Liberation Sans, naming
    the code and never its payload.
- **`@formancy/report-builder-core` and both builders:** "EPC payment
  code" in the palette, a 32 mm square paying the report's language's
  "Name of the beneficiary" to `DE36 0000 0000 0000 0000 00`, an account
  no bank keeps, with no amount and no frame. 32 mm, not a QR code's 30:
  it is the least whole millimetre in which every payload the EPC allows
  prints, with the frame and without, and in 30 mm a template would
  refuse an invoice by the length of its data alone. Its fields follow
  the code's elements, each text on one line, since a line break would
  end its element, and an optional text is added by typing it and removed
  by emptying it; an empty BIC says that a payer's bank outside the EEA
  may need one. A shared scenario inserts one by keyboard and types its
  account.
- **`@formancy/report-corpus`:** `readPdf` gives every text run its angle
  and a turned run its true box, and `lines` keeps a turned run apart, so
  the caption is never read as part of the line beside it.
- **A fifth starter, "Rechnung mit SEPA-Zahlcode"**, a German heating
  firm's invoice in euro, in the corpus and the Studio. Its code pays the
  invoice's exact total by a creditor reference read from the data, and
  its page prints the beneficiary, the IBAN, the BIC, the amount and the
  reference beside the code, as the EPC means a code to be printed, in a
  32 mm square, as a new code's. The code stands at the left of the
  details, under their heading: at the top of a narrow column at the
  block's right end, the design view printed its label over its
  container's, and the browser gate could read neither. Its account and
  BIC are invented, and are no bank's. The README shows its page.
- **The install gate prints an EPC QR code**, with Austria's caption, from
  the packed packages, on a report whose lines are euros -- nothing ties
  the code's amount to euro, and a total in francs would be asked for as
  so many euros -- finds Liberation Sans in the PDF, and holds the
  caption's size rule to one set of words in the validator and the
  renderer.

**The Swiss QR-bill has a page in four languages, and the invoice comes
as samples in French, Italian and English**
([0024](docs/decisions/0024-the-invoice-comes-in-four-languages-as-samples-and-a-qr-bill-page-shows-them.md)).
The rightsholder asked for pages that promote the invoices, and for
template samples in European languages. The pages had nothing on the
QR-bill, and the invoice existed in German alone.

- **The corpus's `INVOICE_SAMPLES`:** the invoice starter, unchanged and
  still the German sample, and the same invoice in French, Italian and
  English. Each bills the same work from an invented firm of its region,
  in its own words, with its amounts and dates in fr-CH, it-CH or en-CH
  and the slip's headings in SIX's words for its language. They are not
  starters, so the Studio's picker, pictures and browser gate are what
  they were. report-render-pdf's `samples.test.ts` proves each on the PDF
  it printed, down to the code decoded from the page asking for the
  total it prints.
- **Their pictures** are `docs/images/invoice-fr.png`, `invoice-it.png`
  and `invoice-en.png`, in a manifest of their own,
  `docs/images/samples.json`: the browser gate holds every picture
  `pictures.json` lists to a starter its picker offers. The German
  sample's picture is the starter's. The README shows all four.
- **The QR-bill page**, `/report/de/qr-rechnung/`, `/report/fr/facture-qr/`,
  `/report/it/fattura-qr/` and `/report/en/swiss-qr-bill/`: what 0022's
  bill does and what it does not, SIX's paper for a bill sent on paper
  among the latter, the four samples with the page's own language first,
  how to try it, and where it stands. A shared link to it shows its own
  language's sample. The product page introduces it, as it does the
  healthcare page, and a new check fails a product page that does not
  link a topic page from its content.
- **Its status names the release it was written against, and is said
  where a reader starts.** The hero and the product page's teaser say the
  bill is in no release yet, and the try-it text that the guide installs
  0.1.0, which refuses a report with one: said at the foot alone, it
  came after a reader had left for the guide. The pages refuse to render
  once the changelog names a release after 0.1.0, naming the three
  sentences, so the release commit fails the pages' suite until they are
  written again.
- **The pages read the lines of both manifests**, so a sample's
  description quotes what its picture prints. The wording check reads a
  picture's quotes as the document's own words, rather than as a price,
  in that picture's own description alone, and fails a picture described
  otherwise than its figure: it excused every figure's amounts on every
  page.
- **A link to a heading of a repository file is checked for the
  heading**, by the anchors GitHub gives the file's headings: the QR-bill
  page links two READMEs' sections, and a renamed heading would have
  left the link landing at the top of the file, every check green.
- **Each invoice sample's report has its own id**; the four shared the
  starter's, and a host that keys reports by id would have taken them for
  one.

**A decimal's spelling is read in time linear in its length.** In 0.1.0,
`report-spec`'s validator and `report-runtime`'s data check read a negative
decimal under one -- `-0.5` -- with a pattern that tried every split of its
digits when the string then failed. A string of `-0.`, a long run of digits
and one wrong character took time in the square of its length: about a
quarter of a second for a value of the runtime's longest string, 16,384
characters, so a page of such values held a render for minutes, and longer
in a report definition, whose strings have no such cap. Both now read a
string one way only, and accept and refuse the same spellings: the suites'
cases, and 200,000 random strings compared once when the pattern changed.
Found by CodeQL on the QR-bill's amount, which reads data with the same
pattern.

**A report can carry a Swiss QR-bill**
([0022](docs/decisions/0022-a-report-carries-one-swiss-qr-bill-at-the-foot-of-its-last-page.md)).
A Swiss invoice is paid by its QR-bill, the receipt and the payment part
at the foot of its page, and a report could print one only as an image the
host drew. SIX fixes where the slip stands, the faces it prints in, its
headings, its code's size and what that code may hold: a component in a
region could keep none of it, and Roboto is not one of the faces.

- **`@formancy/report-spec`:**
  - `paymentPart`, at the report's level and in no region: a
    `swissQrBill` with its language, one of SIX's five; the account; the
    creditor's and, optionally, the debtor's structured address; CHF or
    EUR; an amount, an expression; and an optional reference, message and
    billing information. Each text is runs, read as a paragraph's in the
    report's scope, and a page number or count is refused in every one.
  - A report with one is on an A4 page in portrait, and its top margin
    reaches no lower than the slip's top, or it is refused as
    `payment-part-page`, on `/page` or on `/page/margins/top`: the page
    header and the body start at the top margin, and one past the slip's
    top would print the invoice into it.
  - SIX's rules, as functions over text: `checkQrBillAccount`,
    `checkQrBillReference`, `checkQrBillText` with `QR_BILL_ADDRESS_RULES`,
    `QR_BILL_MESSAGE_RULE` and `QR_BILL_BILLING_RULE`,
    `checkQrBillAdditionalInformation`, `qrBillPairing` and
    `checkQrBillAmount`; `QR_BILL_SIZE`, the slip's 210 by 105 mm;
    `QR_BILL_TOP`, its top, 544.25 pt down the A4 page; and
    `qrBillPageBreak`, the page rule, which the validator applies to the
    page and the renderer to the page with what it measures above the
    slip.
  - The validator applies them to a text of literal runs, as
    `invalid-qr-bill`, and the runtime applies the same functions to data,
    so the editor and the render cannot read SIX two ways. A refusal names
    the field and the rule, never the text, which may be a person's name
    or account.
  - The rules are version 2.3's, and version 2.4's QR-IBAN and QR
    reference for CHF only. 2.4 is valid from 14 November 2026, and a bill
    printed now may be paid after it, so a EUR bill to a QR-IBAN is
    refused already.
  - The format stays at version `'0'`. **0.1.0 refuses a report with a
    payment part**, whole, as `unknown-property`.
- **`@formancy/report-core`:**
  - A bill's texts are compiled in the report's scope.
  - Its amount must give a decimal or null; an integer or a string is an
    error, with `dec()` as the hint.
  - Every command keeps the bill as it was, and none edits it yet.
- **`@formancy/report-runtime`:**
  - The document's `paymentPart`, a `QrBill`: the code's payload in SIX's
    order, and every text the slip prints, its headings in the slip's
    language and its values grouped as SIX prints them.
  - Every text is held to SIX's rules once the data has resolved it, as
    `invalid-qr-bill`, and a null in one refuses a final render.
  - **A preview refuses a bill SIX would refuse**, where any other missing
    value prints as nothing: its code would scan as a bill no bank pays.
  - The amount is never rounded. One with a third decimal is refused, so
    the template rounds where it computes the total.
  - It hands on report-spec's six QR-bill decisions an engine draws by,
    as report-spec's own objects: `QR_BILL_SIZE`, `QR_BILL_TOP`,
    `qrBillPageBreak` with its type `QrBillPageBreak`,
    `QR_BILL_CURRENCIES`, `checkQrBillAmount` and
    `MAX_QR_BILL_ADDITIONAL_INFORMATION`. The renderer depends on the
    runtime alone, and a copy of any of them in it could put the slip a
    hair from where the editor draws its band, or refuse a page the editor
    took, and nobody would find out.
- **`@formancy/report-render-pdf`:**
  - The slip: SIX's receipt and payment part across the foot of the last
    page, in place of its page footer, or on a page of its own when the
    body leaves no room. Its code is at level M, version 25 at most, 46 mm
    square with the Swiss cross. Every heading and value stands where
    SIX's Style Guide puts it, blank fields are marked by their corners,
    and the line across carries the instruction above it and the line
    down a scissors symbol, as SIX's guidelines (3.7) ask of each line.
    The symbol is drawn as paths, since Liberation Sans has no glyph for
    it; its size and place are manuelbl's generator's.
  - **It ships Liberation Sans 2.1.5**, regular and bold, under the SIL
    Open Font License 1.1, in a new `fonts` directory: SIX allows Arial,
    Frutiger, Helvetica and Liberation Sans on a slip, and Roboto is none
    of them. The browser entry imports them from a chunk of its own the
    first time a document has a bill. The fonts are in the tarball twice,
    as TrueType and as base64, and it grows from 268,045 bytes unpacked at
    0.1.0 to 2,307,611 on 17 October 2026, as npm counted them.
  - It refuses a bill it cannot draw as SIX prints one as `unsupported` or
    `content-too-large`, naming `paymentPart`. Information taller than its
    section is refused, not shrunk. Where the refusal is one of SIX's
    rules -- the page, the currencies, the amount's range, the longest
    value -- it is report-spec's, through the runtime, so what the editor
    accepts and what the renderer draws cannot part: a top margin past
    the slip's top is refused in the editor's words, and one that the page
    header and the instruction above the slip push into it by the same
    rule.
  - **A font that could not be read once is read again by the next
    render**, and a font that was read is still read once. In 0.1.0 one
    failed read of the fonts' glyphs -- in Node, a font file the process
    could not open just then -- was kept, and every later render in the
    process failed with it. In a browser the same holds for the QR-bill's
    fonts chunk, which a dropped network or a deploy that replaced it
    would otherwise have made fail every bill until the page reloaded.
    Whether a browser fetches a chunk again after a failure is the
    browser's, and a chunk a deploy removed still fails until a reload.
  - A QR-bill's code is not held to a `qrCode`'s 0.4 mm floor: SIX prints
    it at 46 mm, 0.393 mm a module at version 25.
- **`@formancy/report-builder-core` and both builders:**
  - The design view draws a band the slip's size at the sheet's foot,
    named "Payment part" in the editor's language: the canvas's
    `paymentPart`, `null` without a bill, which both builders draw as the
    `payment-part` part, dressed by the region bands' rules.
  - A report with a bill opens, edits and undoes without losing it.
  - Letter, landscape, or a top margin past the slip, is refused, with
    the reason on the field. A page header or the instruction to separate
    reaching into the slip is refused only by a render, which alone
    measures them. Nothing edits the bill yet.
- **A fourth starter, the invoice "Rechnung mit QR-Zahlteil"**, in the
  corpus and the Studio. Its bill pays the invoice's exact total by a QR
  reference read from the data. The README shows its page.
- **`NOTICE` names Liberation Sans**, its copyright and its licence, which
  travels beside the fonts as `fonts/LICENSE-LiberationSans.txt`.
- **The Studio's `THIRD-PARTY-NOTICES.txt` carries Liberation Sans's
  licence**, under `@formancy/report-render-pdf`, for the chunk its fonts
  are bundled in. The notices plugin now takes a notice for a file of this
  repository's own packages.
- **The licence guard reads Liberation Sans 2's sentence**, "Licensed
  under the SIL Open Font License, Version 1.1", as OFL-1.1, at that
  version exactly
  ([0006](docs/decisions/0006-dependencies-and-fonts-allow-public-source-and-licensed-production.md)).
  Without it the guard refused the renderer's own fonts.
- **The install gate prints a bill** from the packed packages and finds
  Liberation Sans in the PDF. A tarball without its `fonts` would print
  every other report and fail only a host's bill; the gate fails it.

**The Studio and the product pages serve their own faces, and ask no
other site for anything**
([0023](docs/decisions/0023-the-studio-and-the-pages-serve-their-own-faces-and-ask-no-other-site-for-anything.md)).
They took Archivo and IBM Plex from Google Fonts, so every reader's
browser told Google its address before a word was drawn. The pages are
for readers in Switzerland, Germany and Austria, one of them in
healthcare. The Landgericht München I held such a transfer without
consent unlawful on 20 January 2022 (3 O 17493/20). formancy.ai's own
pages stopped doing it in its 0154.

- **The faces are Fontsource's packages**, at admin.css's weights:
  `@fontsource-variable/archivo` with its width axis,
  `@fontsource/ibm-plex-sans` and `@fontsource/ibm-plex-mono`, each at
  5.3.0, under the OFL. The Studio imports them through
  `src/styles/fonts.css`, and the pages import that file and copy the
  font files into `site/fonts/` from their own packages.
- **The faces' notices travel with them**: in the Studio's
  `THIRD-PARTY-NOTICES.txt`, and in the pages' new
  `site/THIRD-PARTY-NOTICES.txt`.
- **What it costs**, measured on 17 October 2026: 887,348 bytes in 59
  font files in each build. A reader's browser fetches only the subsets
  the text uses: in Chromium, 190,724 bytes in six files for the Studio
  up to its starter picker, 151,832 in four for a product page in German
  or French. A reader with a font named Archivo installed
  sees the headings in it, since the room's stack names Archivo first.
- **The browser gate fails on any request outside the built Studio**, a
  connection hint to another host included, where it allowed Google's.
  The pages' checks refuse a stylesheet, a font, a hint or a picture
  that a page's HTML or stylesheet names on another site; no gate opens
  the pages in a browser.
- **The README pictures were retaken.** The faces from the build differ
  from Google's files by antialiasing in a few hundred pixels per
  picture; the text each picture shows is unchanged.

**The product has pages a search engine can read, in German, French,
Italian and English**
([0021](docs/decisions/0021-the-product-pages-are-static-html-in-four-languages-beside-the-studio.md)).
The rightsholder asked for pages people search for and find, with
examples, for invoices and for healthcare. The Studio is drawn by a script,
in English, and says `noindex`, so a search engine found nothing to read.

- **`apps/pages`, never published:** the product page,
  `/report/<lang>/`, and the healthcare page, `/report/de/gesundheitswesen/`,
  `/report/fr/sante/`, `/report/it/sanita/` and `/report/en/healthcare/`.
  - Static HTML, prerendered at build time. No script runs on a page, so a
    reader without JavaScript, and a crawler, reads all of it.
  - Each page names its translations as alternates, with English as the
    default, and `/report/sitemap.xml` lists them all.
  - A shared link shows the page's title and description, through Open
    Graph and X's card, and the product page's link the quotation
    starter's picture. The healthcare page's shows none: no picture here
    is of a healthcare document.
  - The release and its date, and the licence's version and terms, are
    read from `CHANGELOG.md` and `LICENSE.md` when the pages are built. A
    row of the licence's table that changes stops the build until it is
    translated.
  - The pages import the Studio's stylesheets, its room among them, and
    have no colour of their own.
  - The healthcare page says what works today, formancy's forms and
    Report's PDFs, and that Formancy Health is in development with
    nothing released, dated 17 October 2026.
  - The invoice pages come with the QR-bill and EPC features, not before.
- **`scripts/demo.mjs`** stages the pages beside the Studio under
  `/report/`. It refuses a path both builds hold, and a page of either
  that asks for a file by an absolute path. The Studio stays at
  `/report/`, with its `noindex`.
- **One step is the rightsholder's:** the sitemap is submitted in Google
  Search Console, or named in formancy.ai's robots.txt, which this
  repository does not own (`.github/REPO-METADATA.md`).

**A report can print a QR code**
([0020](docs/decisions/0020-a-qr-code-is-drawn-from-its-own-matrix-and-refused-where-it-may-not-scan.md)).
A report often carries a code a phone opens: a link to the record it
prints, or a reference to pay or look up by. Version 0 could print one
only as an image the host encoded and approved as an asset. pdfmake's own
`qr` node rounds a module down to whole points: it would draw the
palette's 30 mm code at 20.5 mm, and a code too small for its modules as
nothing, without a word.

- **`@formancy/report-spec`:**
  - A `qrCode` component. `content` is runs, as a paragraph's, one at
    least, since a code of none encodes nothing. `size` is the side of the
    square in points, its quiet zone inside it. `errorCorrection` is one
    of `QR_ERROR_CORRECTION`: L, M, Q or H.
  - It stands wherever an image may, and its size is held to
    `squareRoom`, the shorter side of the printable area, which the
    builders read too, so that they never offer or name another room.
  - A page number or count in it is refused as `misplaced-page-counter`,
    because its content is resolved before pages are counted.
  - The format stays at version `'0'`, the draft. **0.1.0 refuses a
    report that holds a QR code**, whole, as `unknown-kind`, rather than
    print it without the code.
- **`@formancy/report-core`:** a new code is named `qr-code`. An
  expression in its content is compiled and diagnosed as a paragraph's
  in its place.
- **`@formancy/report-runtime`:** a `QrCode` block, holding the text the
  content prints, formatted as a paragraph's runs are. A final render
  refuses a code with a value that is null in its content, as
  `no-qr-value`, or whose content prints nothing, as `empty-qr-code`: a
  paragraph prints null as nothing and a reader sees the gap, but a code
  that encoded less scans as some other reference. A preview encodes it as
  it resolves.
- **`@formancy/report-render-pdf`:**
  - It depends on **uqr 0.1.3**, under the MIT licence, at that exact
    version. uqr encodes each code once.
  - Each code is drawn in vectors, as a square exactly its size with its
    quiet zone of four modules inside, and its dark modules one path,
    filled once. A fill for each run left light lines between rows where
    PDF.js drew them; the path takes about twice the bytes, and more time,
    as 0020 measures. It is an SVG, because pdfmake 0.3.11 never moves a
    canvas path to where its canvas stands.
  - It refuses as `content-too-large`: text no version holds at the
    level, text past 7089 characters, counted as code points, modules
    finer than 0.4 mm, with the size the text needs, and a code wider or
    taller than where it stands. It refuses a malformed code as
    `unsupported`.
  - 0.4 mm is the minimum of SIX's QR-bill guidelines (version 2.3,
    section 6.3), taken as a general one. The largest code those
    guidelines print, version 25 at 46 mm, has modules of 0.393 mm, and a
    QR code that size is refused: this is not a QR-bill.
  - The code marks no character set. ZXing reads its UTF-8, and a reader
    that keeps to the standard's Latin-1 default does not.
- **`@formancy/report-builder-core` and both builders:**
  - QR code in the palette: a 30 mm square at level M, encoding
    https://formancy.ai/report/.
  - Its content is edited run by run, and its size in millimetres.
  - Each level is named with the share of the code it restores, in
    three languages.
- **The tests read each code back from the PDF as a scanner does.** They
  use zxing-wasm 3.1.5, in the private corpus alone, from its own
  WebAssembly file, and fetch nothing. Codes side by side are read from
  the left, their tops compared to the nearest point.

**A person hides the panes whose room the design view needs**
([0019](docs/decisions/0019-a-person-hides-the-panes-the-design-view-needs-the-room-of.md)).
On the demo, in a window 1536px wide, which is a 1920 screen at 125 %, the
design view was 395px of a page 846px wide, and nothing could be closed:
the toolbar's pane buttons choose what a narrow screen shows, and did
nothing visible there.

- **`@formancy/report-builder-core`:** a `hidePanel` action and the
  state's `hidden`. `openPanel` shows a hidden pane again. The design view
  cannot be hidden, and the pane a narrow layout shows never is.
  `HIDEABLE_PANELS` lists the others.
- **Both builders:**
  - Each side pane's header has a Hide: Hide Outline, Hide Properties,
    Hide Problems. It leaves the pane out and puts the keyboard in the
    design view.
  - The toolbar's pane buttons bring a pane back.
  - `report-builder.css` lays the grid out without the hidden panes, read
    from the root's `data-hidden`.
- **A container's label in the design view** is drawn above the boxes
  inside it. Under them, axe could not tell the colour behind it, which
  showed once the design view held a whole page.
- **The Studio:**
  - A Preview toggle in the bar. A hidden Preview prints nothing.
  - The Preview stands beside the builder only in windows over 2052px,
    where the design view holds an A4 page at 100 % whole. Narrower, it is
    under the builder, and at 1536px the design view is 839px.
  - The README's pictures are taken at 2100px for it.

## 0.1.0 — 2026-10-16

**The first release, a developer preview.** It is for evaluating Formancy
Report and building against it. It is not for reports a business keeps: the
report format is version "0", a draft, and a report written under it is not
promised to be read by a later release
([0004](docs/decisions/0004-three-version-lines-each-refused-when-unknown.md)).

Eight packages are published at 0.1.0: `@formancy/report-spec`,
`report-core`, `report-runtime`, `report-render-pdf`,
`report-data-provider`, `report-builder-core`, `report-builder-react` and
`report-builder-angular`. They are under the
Formancy Report Source-Available Licence, which no lawyer has reviewed yet
([0001](docs/decisions/0001-a-paid-module-in-its-own-repository.md)).

They depend on three packages at exact versions:
- formancy's `@formancy/expressions` 0.5.0;
- pdfmake 0.3.11;
- Formancy Data's `@formancy/data-client` 0.1.0, for the Data provider
  alone. It is under Data's source-available licence, so running the
  provider in production needs a Data production licence too.

The React builder takes React 19 as a peer, and the Angular builder takes
Angular 22. The install gate installs each builder and draws it at both ends
of its range. The Studio, `apps/studio`, and the test corpus stay private.
`pnpm demo` builds the packages and serves the Studio from a clone, and the
README opens with a picture of it, taken by the same script as the others:
Data's and formancy.ai's READMEs open with one, and Report's first was
below its whole Status. The Studio is also online at
https://formancy.ai/report/, beside formancy.ai's playground, so it can be
tried without a clone. A Cloudflare Worker of its own serves it, apart from
formancy.ai's Apache-2.0 site, and Cloudflare deploys it from `main` on every
push, as it deploys formancy.ai's site, with no Cloudflare token in GitHub.
The Studio is now built with a relative base, and its browser gate serves
it under `/report/` as formancy.ai does
([0018](docs/decisions/0018-the-studio-demo-is-served-at-formancy-ai-report.md)).

Not in this release:
- **A consistent read from Formancy Data.** The provider's data is
  best-effort until Data has a snapshot export
  ([0016](docs/decisions/0016-the-data-provider-reads-formancy-data-0-1-0-best-effort.md)).
- **A published PDF viewer.** PDF.js ships a font under GPL-2.0 with a
  font-embedding exception, and the dependency-licence gate refuses that in a
  published package
  ([0006](docs/decisions/0006-dependencies-and-fonts-allow-public-source-and-licensed-production.md)).
  The Studio previews with it.
- **What release gates G4 to G7 ask for.** That is a complete Data
  snapshot, a report server, the AI proposal workflow, and a paid pilot.

The release report that this release's run builds lists, under "Known
limitations", what each decision record says a user will meet.

**A Formancy Data provider, which reads Data 0.1.0 best-effort**
([0016](docs/decisions/0016-the-data-provider-reads-formancy-data-0-1-0-best-effort.md)).
Formancy Data 0.1.0 was published on 16 October 2026.
`@formancy/report-data-provider` reads a report's data from it through
`@formancy/data-client` at exactly that release, with the person's own
token. It reads the header's one record, the detail rows fifty a page, and
each lookup's label.

Before it reads a record, it checks:
- the binding;
- the fields the person may read;
- the list;
- the parent, through the person's menu.

A refusal anywhere hands over nothing. Its data is labelled `best-effort`:
Data 0.1.0 has no snapshot, so the header, each page and each label are
read at different moments, and every render's manifest says so.

The licence guard admits Data's two packages, for the provider alone. Each
is admitted at its exact version and with the licence file the review
read. 0006 had said this pull request would have to decide that
([0006](docs/decisions/0006-dependencies-and-fonts-allow-public-source-and-licensed-production.md)).

The install gate reads the quotation starter's data from a server that
answers Data 0.1.0's routes, using the `@formancy/data-client` that npm
installs. It requires the quotation's own data back, rendered. That server
is a fixture, and nothing here has run the provider against a real Data
server.

**A getting-started guide, whose code the install gate compiles and runs**
([0015](docs/decisions/0015-the-getting-started-guide-is-compiled-and-run-by-the-install-gate.md)).
`docs/getting-started.md` takes an application developer from an empty npm
project to a quotation printed as a PDF in Node and in a browser, and to the
editor in a React page that saves and previews and in an Angular page that
saves. Prose code drifts silently, so every block of it is handed to the
install gate against the packed packages: the Node program must write a PDF
and print exactly the
lines the guide shows, the React page has a project of its own that also
installs the renderer -- the builder's own project still holds only what the
builder declares -- and the Angular page is compiled into the Angular
builder's projects, each page drawn on a server and bundled for a browser at
both ends of its builder's peer range. That also installs the renderer's
browser entry from its tarball, type-checks it against the DOM's types and
bundles it for a browser, which nothing did before. The guide is read as
GitHub reads it, with marked: a fence in a list item or a quote is code and
is compiled, a fence inside an HTML comment, which no reader sees, is not,
and an indented block or an untagged install or output block is refused.
The guide sets a reader's Node project up as the gate sets up its own --
ES modules, the tools at the gate's ranges, and a `tsconfig.json` with the
gate's compiler settings, which now include `exactOptionalPropertyTypes` and
`noUncheckedIndexedAccess` in every host -- and names, before each block,
the file it goes in. A guard in `pnpm test:repo` fails when a block escapes
the gate, a file goes unnamed, an install line names what the gate does not
install, or a link or anchor no longer resolves. The gate takes longer: 51.2
s before and 65.4 s after on one machine, one run each.

**The two builders' accessible trees are compared with each other, and the
differences that found are gone**
([0012](docs/decisions/0012-the-builders-are-native-and-share-one-session.md)).
The shared scenarios held the React and the Angular builder to each other
only where a scenario finds a control by role and name; what else each
drew -- a description, a state, a name as a real browser computes it --
nothing compared, and release gate G3 asks for equivalent accessible
controls. The Studio now compares them twice. Its suite mounts both
builders side by side over one editor and requires the same tree at each
state of a walk by the editor's own actions -- every kind placed, a row of
each kind selected, a problem, a refusal, undo, each pane -- over every
starter, in all three languages. Its browser
gate walks each builder through the same states of every starter in
Chromium -- the place chooser, a selection, a problem, a refusal, undo,
each pane, in the one-pane layout and the side-by-side one -- and requires
the same Playwright snapshot and the same tree Chromium itself computes,
leaving out only ids and wrappers that say nothing (`accessible-tree.mjs`
says which, and a test holds it). What it found, each now a test in the
builder that was wrong and seen to fail first:

- **A name after text on the page.** The React builder named its
  outline's region groups, its properties form and its problems' list after
  a heading drawn on the page, and Chromium puts a stylesheet's
  `text-transform` into such a name: "BODY", "TEXT: NOTE", "PROBLEMS", where
  the Angular builder's said "Body". Both builders named the problems'
  count and the place chooser that way. Every such name is now
  `aria-label` in the editor's words, a rule in report-builder-core's
  README, and the browser gate fails on any name in either builder that the
  page's `text-transform` changes.
- **A region's label read twice.** The React builder left it in the tree as
  text inside its group; it is hidden there, as Angular's was.
- **The keyboard moved by a new problem.** A problem listed before the one
  the keyboard was on dropped the keyboard to the page in React, and in
  Angular left it on the same button now naming the new problem. Each
  problem's element is now kept by what it is: `DiagnosticEntry.key`, new
  in report-builder-core's state.

With plan 21's switch across the frameworks and the subscriptions it
leaves already held by the Studio, gate G3 rests on its evidence and has
no open reason. The comparison costs time: on one Windows 11 workstation
on 16 October 2026 the browser gate took 253 s, 163 s before it, and the
jsdom comparison 18.6 s run alone. The README's pictures were retaken by
the script: their recorded text lost the region labels React read twice,
and no picture changed.

**Every starter opens with nothing in the problems pane.** The quotation
declared a print style, `strong`, that nothing used, so the first thing the
Studio showed a new author was a warning about it, and the README's picture
showed it too. The style is gone, and a corpus test now fails on any
diagnostic a starter raises, warnings included. The pictures were taken again
by the script.

**Formancy Report is source-available, on Formancy Data's terms, and the
licence is in force before a lawyer has read it** ([0001](docs/decisions/0001-a-paid-module-in-its-own-repository.md)).
Free to read, fork, evaluate, develop and test, including in companies and
without an expiry; a paid licence to run in production; a separate agreement
to redistribute. Customer data, report templates and the documents rendered
from them remain the customer's. `LICENSE.md` Version 1 is in force from
14 October 2026 and says at the top that no lawyer has reviewed it. Its
terms are Formancy Data's Version 1.1, so a Report + Data bundle is one kind
of agreement. An AGPL-plus-commercial model was the working direction until
this decision; it was withdrawn because it would have needed a compatibility
review for every bundle, and because Data already had a clear production
boundary to price against.

**The repository has Formancy Data's pipeline** ([0002](docs/decisions/0002-depend-on-upstream-never-copy-it.md)).
It brings:

- **Contributions under a CLA**, checked on every pull request against the
  hash of the text signed.
- **Workflows.** `gates.yml` with a `verify` job, a `test` job per package and
  an `install` job, called by `ci.yml` and by a `release.yml` that publishes
  only the tarballs the install gate ran, pinned by hash, with provenance and
  a signed SBOM. The SBOM describes what a consumer installs, made from those
  tarballs as npm installs them, without the peers a host brings
  ([0017](docs/decisions/0017-the-sbom-describes-what-a-consumer-installs.md)).
  CodeQL and dependency review run in `security.yml`.
- **Guards under `pnpm test:repo`**, each watched failing first: the licence
  field and files of every package, exact upstream versions, a generated
  `codecov.yml`, the README's licence sentence generated from `LICENSE.md`,
  the 600-line source budget, the test matrix against the workspace, and the
  workflows' shape.

Left out until there is something for them to prove: Formancy Data's release
report and container gates. Its browser gate, its README pictures' check and
its third-party notices in built apps came with the Studio.

**`@formancy/report-spec` names the report format and refuses what it does not
read.** `REPORT_FORMAT` and `REPORT_SPEC_VERSION` ('0', the draft) are
independent of formancy's `specVersion` and of every package version.
`checkSpecVersion` reads a report of that version. It refuses a formancy form
as not a report, naming its `specVersion`, and refuses a report of another
version, naming both versions, rather than reading part of it. Both are
quoted and shortened in the message, because a version string is the
document's to choose. It is the package that proves the pipeline: build,
packaging checks, the licence in the tarball and the install gate all run on
it.

**`@formancy/report-spec` defines the report, validates it and hashes it**
([0007](docs/decisions/0007-a-report-definition-is-its-own-versioned-document.md)).
`ReportDefinition` is a document of its own rather than a formancy form with
pages added, because a form's pages are navigation and its version line is
formancy's. It is still version '0', the draft: nothing written under it is
promised to be read by a later release, because the format is being fitted
to the three starter reports before it freezes. What it holds:

- **Layout.** A page, and five regions of flowing components with no
  absolute coordinates. Lengths are in points to the hundredth, and a finer
  one is refused rather than rounded, so one layout has one hash.
- **One table.** One table over one detail dataset, with one grouping level
  whose key orders the rows first. Its totals are rows, so a quotation can
  show a subtotal, a tax line and a total.
- **Aggregates.** Declared once and printed by id, over the current group or
  every row, with declared rounding.
- **Bindings.** Every field reference is one shape. Dataset field,
  parameter and aggregate ids are formancy field keys, so a form's or Data's
  key binds unrenamed and CEL reads it with a dot.
- **Images and currencies from the data.** An image can come from an
  `image` field: a photo or a signature taken with a form, resolved by the
  host from an approved id and digest, never an address. A currency can come
  from a field or a parameter.
- **Styles.** Print styles are tokens, not CSS, with conditional style
  rules.
- **Expressions.** The names an expression reads, in each place, are fixed
  in the format, because every saved condition is written against them.

What comes with it:

- **`validateReport`** collects every error, each with a JSON Pointer, a
  stable code and the component it is in. It also refuses a fixed size the
  page cannot hold, while the author edits rather than at render time. A
  template is untrusted input even when an administrator wrote it, so it:
  - never throws;
  - never runs a getter;
  - reads every array's length once, before reading an element;
  - echoes no input into a message or a path.
- **`reportHash`** hashes only a report the validator reads, over an
  envelope that names the format, so a form and a report never share a hash
  and nothing invalid is ever pinned.
- **`emptyReport`, `walkComponents` and `componentAt`**, the units and the
  page geometry are written once here, so the editor, the core and the
  runtime do not each write their own.

**`@formancy/report-spec` now depends on `@formancy/spec` 0.5.0**, at that
exact version, for `schemaHash`: the report hash uses formancy's
canonicalisation rather than a second one.

**pdfmake renders reports, chosen by a trial on an adversarial corpus**
([0005](docs/decisions/0005-pdfmake-renders-reports-behind-one-adapter.md),
[the trial](docs/renderer-trial.md)). `@formancy/report-corpus`, private and
never published, holds fourteen fixtures, each one way a report goes wrong:
a row lost at a page break, a header that does not repeat, a group header
left at the foot of a page, a summary that just fits or just does not, exact
decimals, text outside ASCII, an invalid image, an oversized job. pdfmake
0.3.11 and pdfme 6.2.4 each rendered all of them through a trial adapter.
pdfmake passed every fixture or refused it as the fixture allows; pdfme's
adapter left a group header last on a page. pdfmake was faster on every
timed document, and the trial document dates and qualifies every time. The
adapter keeps its own page limit, measures the page regions and every
keep-together block and table row before laying out, and checks image bytes
first, because pdfmake's defaults lose content without saying so. There is
no renderer package yet; `report-render-pdf` grows from that adapter.

**A rendered report is proved on the PDF it produced**
([0003](docs/decisions/0003-a-rendered-report-is-proved-on-the-pdf-it-produced.md)).
The corpus's checks read the PDF back with PDF.js, never the engine's input
and never a mocked engine. They hold every row once and in order, with its
own cells in column order on its own lines, so a value on the wrong row is a
failure; the column header above the table on every page it reaches; the
page header above and the footer below the body on every page, numbered; no
empty page and no heading alone at a page's foot; nothing past a margin or
over other text; every font embedded and every character drawn; and every
image at its size. What they cannot see -- rules, borders, clipping, colour,
glyphs touching beyond their computed boxes -- waits for page images.

**Dependency and font licences are a gate**
([0006](docs/decisions/0006-dependencies-and-fonts-allow-public-source-and-licensed-production.md)).
`scripts/dependency-licences.mjs` runs in the `verify` job and walks the
production dependencies of every publishable package as installed, and every
font they ship. Permissive licences pass; GPL, AGPL, LGPL, SSPL,
source-available and non-commercial licences, a missing licence and a WITH
clause nobody has reviewed are refused, with the route the package came in
by. A font's licence is read from the font's own name table, because a
package's `license` field says nothing about the fonts it ships: `pdfjs-dist`
declares Apache-2.0 and ships GPL-licensed Liberation Sans. A repository test
also holds every publishable package's build to inlining nothing from
`node_modules`, since the walk never follows a devDependency. Review held this
until the renderer experiment brought the first third-party PDF libraries.

**Three version lines, each refused when unknown**
([0004](docs/decisions/0004-three-version-lines-each-refused-when-unknown.md)).
formancy's form spec, Report's own format and Formancy Data's contract move
independently of every package version, and a document says its version
inside itself. A release records the tuple it supports; the one this release
is built for:

| Line | Supported |
|---|---|
| Upstream `@formancy/*` | 0.5.0, exact: `@formancy/spec`, for the report hash; `@formancy/expressions`, for every expression |
| formancy form spec | none read yet; 1 to 4, as `@formancy/spec` 0.5.0 accepts them, when forms are |
| `reportSpecVersion` | "0", the draft |
| Formancy Data | 0.1.0, exact: `@formancy/data-client`, depended on by `@formancy/report-data-provider` alone ([0016](docs/decisions/0016-the-data-provider-reads-formancy-data-0-1-0-best-effort.md)) |
| Node | 22.13 or later |
| TypeScript | `~6.0.3` |
| Angular, React | `@angular/core` ^22 and `react`/`react-dom` ^19, as peers of the builders; tested against 22.2.2 and 19.3.1 |
| pnpm | 12.4.2 |

**Node 22.13 or later, up from 22.12.** `pdfjs-dist` 6.4.299, which reads
every PDF the checks judge, declares `>=22.13.0 || >=24`. `engine-strict` is
off, so 22.12 still installs; what fails there has not been measured.

**`@formancy/report-core` edits a report through commands, and a refused edit
changes nothing** ([0008](docs/decisions/0008-edits-are-commands-and-a-refused-edit-changes-nothing.md)).
0007 makes the format strict, so an editor has to keep the document valid at
every step; this is the package that does. It follows formancy's builder
session rather than reusing its form commands. What it holds:

- **Commands.** Pure functions over a `ReportDefinition` for the title,
  locale and page; styles, datasets, fields, parameters, assets and
  aggregates; inserting, removing, moving, updating and duplicating
  components at any depth; and the table's columns, group, sort and footer
  rows. A command refuses, with a stable code, what it names and cannot
  find. It never clamps an index, so a keyboard move and a pointer drop
  agree. A component's patch is typed by its kind.
- **Commands as data.** `COMMANDS` and `CommandDescriptor` make each command
  data, for a proposal. A proposal arrives as JSON from a model:
  - a removal is `null`, because JSON has no undefined and a removal written
    as one would arrive as no change at all;
  - a descriptor whose arguments are too few, too many or of the wrong type
    is refused with `invalid-arguments` rather than thrown, so a bad
    operation refuses its proposal whole.
- **`openReportSession`.** It commits a command's result only when
  `validateReport` accepts the whole of it, so a refused edit leaves the same
  document object, revision and history, and notifies nobody.
  - Committed documents are deeply frozen, so `useSyncExternalStore` and
    Angular signals can compare by identity.
  - What an edit did not change keeps its object, matched by id within its
    list, so an insert at the top of the body does not redraw everything
    below it.
  - Undo and redo restore the exact snapshots, labelled, with 200 steps kept
    by default.
  - A transaction is one step, validated once at the end. Its callback runs
    synchronously: an await inside it would commit half a proposal, so an
    async one does not compile and a promise is refused before anything
    commits.
  - An edit bound to a `reportHash` that is no longer current is refused as
    stale, and a command that edits the session while it runs throws, so no
    edit is lost under another.
- **`tryEdit`** gives a transaction's verdict without committing it, from the
  same draft: what a proposal's review shows before Apply (plan 16).
- **`locationOf`, `locations` and `validLocations`** tell a builder where a
  component stands, every place one could go, and the places the validator
  accepts it in. Drop targets come from asking the validator, so they cannot
  disagree with what the session then commits.
- **`diagnose`** lists the errors the runtime would refuse a report for, and
  warns of unused declarations, an empty body and a text that prints nothing.

**`@formancy/report-core` compiles every expression once, for the editor and
the runtime** ([0009](docs/decisions/0009-an-expression-is-checked-and-bound-member-by-member.md)).
`compileReport` gives the programs, what each reads, the members each name
holds, the aggregate order and the errors. `expressionValues` binds a
program's values. If the runtime assembled its own compile options, it could
accept what the editor refuses, `now()` among them, or bind a value as a
type the editor never checked it as. What it decides:

- **Every member read is checked as its type.** `params.copies + "x"` is an
  error, and `row.amount < dec("0")` is fine whichever side the decimal is
  on.
- **Decimals are used as decimals.** An exact value is used as what it is:
  `row.amount * dec("1.081")`. `dec(row.amount)` is a type error, because
  0.5.0 has no `dec(decimal)`.
- **Refused, because a report renders the same from the same data:**
  `now()`, `today()`, `random()`, a name read whole (`size(params)`), and an
  image field read as a value.
- **Aggregates are computed in the order they read each other.** One that
  reads its own total is an error, at the read that closes the circle.
- **Each error points at the component, the table column and each read**,
  not at a stretch that covers unrelated text.

**`@formancy/report-core` depends on `@formancy/expressions` 0.5.0**, at that
exact version, to compile expressions with the compiler the runtime will use
rather than a second one. Its 0.5.0 declares a variable only by its whole
name, so each member read is spliced, by its own `rewritePath`, into one
variable declared with the member's type. A decimal that may be null is
checked as `dyn`, which 0.5.0 will not test for equality with a decimal.

**A report can be designed in a native React or Angular builder, over one
session** ([0012](docs/decisions/0012-the-builders-are-native-and-share-one-session.md)).
Three packages arrive, and what holds them to each other is the reason for
their shape:

- **`@formancy/report-builder-core`** is the editor both builders render:
  one person's view of a report-core session -- selection, zoom, open
  pane, drag -- and everything a builder shows, derived from the document
  once: the outline, the palette, the property fields (a length edited in
  millimetres, refused in millimetres too), the design view's geometry,
  the drop targets (report-core's `validLocations`, so a builder never
  offers a drop the session refuses), the diagnostics, which actions have
  somewhere to go, and a live region's announcements. Its state is deeply
  frozen and keeps its identity until something changes. Keys are decided
  once, in `actionForKey`, with every drag's keyboard path (formancy.ai
  0046). Every word is in one catalogue, in English, Swiss German and Swiss
  French. No framework, no DOM, no Node. Several editors share one session:
  the document and its undo history live only there, so a builder of either
  framework can be destroyed and another mounted without losing a step.
  What it puts into a report -- a new text's "New text" -- is in the
  report's language, because it prints; the session keeps each step's label
  as an English sentence any reader of it can show, and each editor says it
  in its own language. `report-builder.css` dresses both builders through
  formancy's `--wb-*` variables and `data-report-part` hooks, never a
  framework's class or a colour of its own.
- **`@formancy/report-builder-react`** and **`@formancy/report-builder-angular`**
  render that state natively: `useSyncExternalStore`, and signals with
  `OnPush` and no zone.js. Neither depends on the other, and the Angular
  package's closure has no React (plan 21). Both render one accessible
  structure: a region named "Report editor", a toolbar that is one tab
  stop with buttons for the panes a narrow screen shows one at a time, a
  tree whose focus is its selection, a place chooser for every drag, a form
  of properties with a way back to the report's own, a counted and
  announced list of problems, and a design view of named pictures, labelled
  as not the PDF.
- **`BUILDER_SCENARIOS`** is that structure as data: steps that find
  elements by role and accessible name. Each builder runs every one, in all
  three languages, with axe over each end state, and the core runs them
  against the model. A review that compared the two builders found them
  apart in places the scenarios did not reach -- a narrow screen
  stuck on the outline, focus lost after deleting the last row, no way back
  to the report's properties, tools that said nothing, problems never
  announced, a pointer read a pixel off -- and each is now a scenario, a
  rule both builders follow, or a test.
- **The Angular package is built by ng-packagr** into `dist/`, and
  `scripts/finalize-angular-dist.mjs` makes ng-packagr's manifest the one
  that is published; pnpm packs it from `dist/`. The install gate imports
  it from its tarball, as it does the React builder (below).

What waits for the Studio: a browser gate for layout, contrast and real
pointers, a check of the README pictures, and a test that mounts both
builders over one session.

**`@formancy/report-runtime` resolves a report against its data, exactly, or
refuses it** ([0010](docs/decisions/0010-the-runtime-resolves-a-report-into-a-renderer-neutral-document.md)).
`resolveReport` returns the renderer-neutral document a PDF engine draws, a
manifest of what it was resolved from, and a preview's warnings; or every
reason it will not, tagged with the stage that found it, never part of a
document. Grouping, totals, rounding and formatting are decided here once, so
that a renderer, a builder or the server never decides them again. What it
holds:

- **The data contract.** Every value is held to its field's type before
  anything reads it. A decimal arrives as a canonical string and is refused
  as a JavaScript number, which has already lost digits; a field the report
  does not declare is refused, so nothing it does not print rides along into
  a render, a cache or a log. Missing is not null: a field the data lacks is
  an error in a final render, never an empty cell.
- **Final and preview.** A final render refuses data the provider calls
  incomplete. A preview prints what it has, warns once per missing field,
  and labels every page and its manifest, so that it is never taken for the
  report.
- **Exact totals.** Integers as BigInt, decimals exact; a declared rounding
  is applied once, to each group's exact total and to the report's apart.
- **Formatting** through Intl, handed exact digits already rounded half away
  from zero, never a double. A date prints as the same day in every time
  zone; only an instant is shown in the zone the host names. A locale or
  zone the engine lacks is refused rather than replaced by the host's.
- **Bounds.** 100,000 detail rows, 20,000 steps an expression and 5,000,000
  a render, 20 MB an image, each asset asked for once and shared.

**`@formancy/report-render-pdf` draws a resolved report with pdfmake, and
refuses what it cannot draw whole**
([0005](docs/decisions/0005-pdfmake-renders-reports-behind-one-adapter.md),
[0011](docs/decisions/0011-report-render-pdf-draws-the-document-and-refuses-what-it-cannot.md)).
`renderPdf` resolves to the PDF's bytes or rejects with a `RenderRefusal`
whose code says why; a refused report has no PDF at all. It grew from the
renderer trial's adapter and draws all of version 0: columns, framed
sections, rectangles, rules of any weight and colour, styles per row and per
cell, images fitted to their box. Every fixture of the corpus passes, with
none excused. Beyond the trial's rules, from a review of its first build:

- **A width is a number.** A fill column handed to pdfmake as `'*'` widened
  to its longest word, and pushed a table's amounts off the paper while the
  render succeeded.
- **A word in a table cell is never broken.** 'CHF 10,612,357.00' broke
  into '…357.0' and '0', two numbers; a word wider than its column is
  refused, naming the table, row and column. A paragraph still breaks a
  long word, over up to 16 lines, and refuses a longer one before pdfmake
  spends a minute breaking it.
- **Every character is held to its font.** pdfmake printed a character
  Roboto lacks as an empty box and U+0000 in the text; CJK, Hebrew, emoji,
  a tab and an fr-FR amount's narrow no-break space are refused instead,
  until fallback fonts exist.
- **A table's closing rows stay with what they close**: a subtotal, a VAT
  line, a total never stand alone at the top of a page.
- **Work that grows with the document.** A table's breaks are planned, so a
  1,600-group table renders in about 4 seconds instead of 60; a body too
  long for the page limit is refused before pdfmake measures it; an abort
  from a timer reaches a render between its passes.
- **Nothing taller than the page**: a rule, a frame, the images' data
  together.

It runs in Node and has a browser entry, built and tested in Node, that is
not yet in the package's `exports`.

**`@formancy/report-core` refuses an expression that would print an inexact
number, and a rounding the runtime would refuse**
([0009](docs/decisions/0009-an-expression-is-checked-and-bound-member-by-member.md)).
A double literal, `double()` and a division with `/` are errors
(`expression-inexact`), because upstream hands an integer and a double back
alike: `int(double("4.35") * 100.0)` printed 434 as though it were exact, and
`3 / 2` printed 1, a rounding nobody declared. `divide(dec(a), dec(b),
places)` is the exact division. `matches()` is an error
(`expression-unbounded`): one backtracking pattern took 39 seconds inside a
single step of the budget. A rounding on a total that has no places
(`rounding-not-decimal`), and a number format that would round a rounded
total again (`format-rounds-again`), are errors too: every render refused
the first while the editor said nothing.

**A group header reads its own key**
([0007](docs/decisions/0007-a-report-definition-is-its-own-versioned-document.md),
[0009](docs/decisions/0009-an-expression-is-checked-and-bound-member-by-member.md)).
`group.key` is the value the current group is keyed by, typed as the field
grouped by, so a header can compute with it rather than only print it. An
aggregate may not be called `key` (`reserved-id`).

**The year 0000 is refused** in a date, a date and time, an instant and a
parameter's default: Intl prints it as the year 1, without its era, a year
nobody wrote.

**Three starter reports** in `@formancy/report-corpus`, each proved end to
end on the PDF it renders: a service inspection with long notes, a framed
defect, a photo from the data and a sign-off; a Swiss quotation with its
supplier, line items, subtotal, VAT, cash rounding and total; and an
equipment register grouped by site. The README shows a page of each, drawn
from the PDF by PDF.js, and a test holds each picture to the text of its page.

**The README's "Render a report" runs in the install gate**, line for line,
from the packed packages, on the quotation starter: a test fails when the
README's lines are not the consumer's.

**The install gate checks each builder as its host would use it, from its
tarball.** It installed both builders and imported neither. publint and attw
read their manifests, but nothing outside the workspace loaded their code or
checked their declarations against the React or Angular a host installs.

- **A project per kind of host**, holding only what that host has
  (`scripts/install-hosts.mjs`). In one project shared with the Node
  consumer, a builder resolves what a browser host lacks: Node's types, or a
  package it never declared.
- **Both ends of each peer range.** npm installs the newest release a range
  admits, so a builder that needs a later API, or carries its own React,
  passes there. Each builder is also installed with its framework at the
  range's floor, read from the packed manifest, and the gate prints the
  versions it installed.
- **React:** `react.tsx` is type-checked as a browser's code (DOM types, no
  Node types, `skipLibCheck` off). It draws `<ReportBuilder>` with
  `react-dom/server` in React's development build, which must say nothing,
  and in its production build, which is what a host's bundler ships.
- **Angular, ahead of time.** `angular.ts` is a host's component,
  `<report-builder [editor]="editor" />`. ngc compiles it with strict
  templates against the builder's declarations. `build.mjs` bundles it,
  linking with `@angular/compiler-cli`'s linker as the Angular CLI does, and
  that linker refuses a library published for a newer Angular. The bundle is
  then drawn by `@angular/platform-server` without the JIT compiler. While
  the page lives the editor has one more listener, and none once the
  application is destroyed.
- **One statement of the structure.** What both builders draw is held once to
  report-builder-core's README by `structure.ts`: names from the editor's
  catalogue, a palette button, outline row, box and problem for each in the
  state, and every `data-report-part` one `REPORT_PARTS` names.
- **A browser bundle.** Each builder is bundled for a browser by esbuild, so a
  Node built-in in its code fails.

Each break below was seen to fail the gate on a tarball broken for it, with
the unbroken tarballs passing. Each check in `structure.ts` was also seen to
fail on each builder's real markup, broken once per check. A declaration
file that renames the `[editor]` mapping fails at ngc (NG8002); one that
imports a package the builder does not declare (TS2307), or references
Node's types (TS2688), fails at the type check. Code fails at its run when
it imports an undeclared package, carries its own React, renames the input
only at run time (NG0950), keeps its listener on the editor after the
application is destroyed, or imports Angular's JIT compiler. It also fails
at its run when it drops a part from a template's imports, which leaves the
palette undrawn. React's development JSX fails in the production build. An
API newer than the floor of React's range fails at the floor only. A Node
built-in fails the browser build. A library declared for a newer Angular is
refused by the linker, and one published fully compiled leaves the builder
nothing to link. A manifest with `workspace:` or `catalog:` versions is
refused by npm. A builder with a peer its host does not install, or no peer
on its framework, is refused when the gate plans its projects. One whose
dependency brings Node's types into a browser host's project is refused once
it is installed.

What it does not show: either builder mounted in a DOM -- focus, keys, a
pointer, a re-render after an edit -- which is each package's suite, in jsdom.
A React server render runs no effects, so the React check shows that nothing
subscribes while drawing, not that unmounting unsubscribes. Angular runs in
its development mode only. The Angular CLI drives the linker through OXC by
default; the gate drives the same linker through its Babel plugin.

The gate costs more than twice what it did. On one Windows machine (Node
24.21, npm 11.19, npm cache warm, 16 October 2026), the gate as it stood
before this change took 23.0, 20.6 and 19.5 seconds over three runs. This
one took 52.8, 49.9 and 49.2, with its five projects installed at once.

**`png-js` 1.1.0 is a reviewed licence exception**
([0006](docs/decisions/0006-dependencies-and-fonts-allow-public-source-and-licensed-production.md)).
It reaches the renderer through pdfmake and PDFKit and declares no licence;
the LICENSE it ships is MIT.

**The Studio: the starters in both builders, with the real PDF beside them**
([0013](docs/decisions/0013-the-studio-is-the-same-room-and-its-pictures-are-taken-by-a-script.md)).
`apps/studio`, private and never published, opens each starter and a blank
report in the React or the Angular builder over one session per starter,
and previews the PDF the session prints: resolved by the runtime, rendered
in the page by `@formancy/report-render-pdf/browser`, and drawn by PDF.js on
white paper, with Download PDF giving the bytes on the paper. A refusal is
listed with a button that selects its component. `pnpm --filter
@formancy/report-studio dev` serves it on port 4394. It wears formancy.ai's
admin palette, copied under the mark Formancy Data uses and pinned to
admin.css at e3c5967 by the palette guard, with the builder's panes
recoloured only through `--wb-*` and given the admin's geometry without its
colours; and the README's pictures of it are taken by a script and held to
the text they show, as Formancy Data's are. The PDF.js viewer stays inside
the app, because 0006 refuses `pdfjs-dist`'s Liberation Sans in a published
closure. The fonts come from Google Fonts, as in Formancy Data's apps, not
self-hosted as formancy.ai's admin serves them.

**Two new gates in CI's `browser` job.** The Studio's browser gate measures
in Chromium what jsdom cannot: layout from 320 pixels up, the keyboard's
path, axe with contrast and target size, every starter's PDF drawn on white,
the framework switch, a pointer's drag, the place chooser, Final and the
Preview's zoom. The README pictures' check walks the same page again. The
Studio's own suite joins the `test` matrix and `codecov.yml`.

**The builders: three fixes the Studio found, each a shared scenario or a
test in both builders.** An undo that leaves nothing selected -- of a
duplicate, of an insert -- now puts focus on the outline's tree rather than
on its first row, which focus selected, so the next Delete deleted a
component nobody chose. An empty report's outline is an empty tree with a
sentence beside it saying so, where it held region groups with no rows,
which axe refuses (`aria-required-children`). A place chooser drawn by a
builder that did not open it -- after a framework switch, the drag is the
editor's -- no longer takes the keyboard when it is drawn, and Cancel or
Escape in it lands on the palette entry of what was being placed instead
of on the page. In React, a pointer drag that dropped away from where it
began no longer swallows the next keyboard press of a palette entry. The
report's title is a hook of its own, `data-report-part="title"`, drawn on
one line in the text colour, and the design view's note wraps to its pane.

**Every run of the gates ends in a release report, and a release publishes
only what its own report passed**
([0014](docs/decisions/0014-a-release-report-is-derived-from-the-run-that-gated-it.md),
[docs/release/](docs/release/README.md)). Formancy Data's release report,
ported and fitted to what this repository has. Every job of `gates.yml`
collects what it found and uploads it; a last `report` job builds the report
from all of them and fails the run on anything it cannot show. It says what
the run was tested on -- every runtime dependency as published, as the
suites loaded it and as a clean install resolved it; each builder's React or
Angular as declared, as its suites ran it and as each install host
installed it at both ends of its peer range; upstream `@formancy/*`; Node,
pnpm, TypeScript and PDF.js; the Chromium the browser gate launched beside
the build the Playwright it ran pins -- each package's results, the Studio's
browser gate and its README pictures' check, the tarballs by sha256 against
the `dist/` every job built, the release gates, and the known
limitations: those the run shows, then a register with an entry for every
decision record, held to each record by hash. A suite is held to every test
file the checkout holds for it, known by its name rather than by the suite's
own include, because a file renamed past the include, or an include
narrowed, would otherwise stop running with every count still green. The
install gate is held to every host `scripts/install-hosts.mjs` plans, each
step done and each builder's framework resolved, at its range's floor where
it should be, rather than to the one flag the gate writes. The browser
gate is held to every pass it planned, each with a check in it, and the
pictures' check to every scene `scripts/pictures/scenes.json` gives the
Studio, read from that file rather than from the check, each from the file
it writes however it ends, because a gate that stopped part way passes every
check it reached. Both are held to the Chromium build Playwright pins,
launched headless as `scripts/browsers.mjs` says, because Playwright pins
the headless shell and the full browser at one version. A published
package with no suite fails the run too. What 0004's table above says
a release was tested against is now derived from the run that gates it, in
the report and in the release body, because a version typed here could name
one no run tested; the table stays as what this release is built for.

The gates are the plan's, in `docs/release/gates.json`: G1 and G2 rest on
evidence each run must pass; G3 rests on the builders' scenarios, the
Studio's switch across the frameworks over one session and its browser
gate, and stays open because no test compares the two builders' accessible
trees with each other; G4 to G7 belong to later releases; and the legal
review stays open while `LICENSE.md` says no lawyer has read it, which
`scripts/licence-status.test.mjs` now holds. In a
release, `check` refuses a report that is not this run's, green and whole,
and tarballs that are not the ones the report says the install gate ran,
before it pins anything; `publish` refuses anything else again, then signs
the report beside the SBOM and attaches both to the GitHub release, whose
body is the changelog section and the report's summary. The install gate now
records each host's tools and the runtime dependencies a clean install
resolved, for the report. Not yet run on GitHub: the first pull request is
the report job's first run, and the first tag `publish`'s.
