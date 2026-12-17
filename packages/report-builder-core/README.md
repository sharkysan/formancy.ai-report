# @formancy/report-builder-core

Formancy Report Studio's editor model, with no framework in it. It holds the
selection, the palette, the outline, the property fields, the page geometry,
the keyboard actions and the drop targets, all over one `report-core`
session. The React and Angular builders render its state and send its
actions. Neither one decides anything this package decides.
No framework, no DOM, no Node: its TypeScript library is ES2023 only.

Commands, the session and undo are
[0008](../../docs/decisions/0008-edits-are-commands-and-a-refused-edit-changes-nothing.md)'s,
and the diagnostics are
[0009](../../docs/decisions/0009-an-expression-is-checked-and-bound-member-by-member.md)'s.
This package edits through them and never around them. Why there is one
model under two native builders, and what holds them to each other, is
[0012](../../docs/decisions/0012-the-builders-are-native-and-share-one-session.md).

## An editor

```ts
import { openReportSession } from '@formancy/report-core'
import { emptyReport } from '@formancy/report-spec'
import { actionForKey, createReportEditor } from '@formancy/report-builder-core'

const opening = openReportSession(emptyReport('site-visit', 'Site visit', 'de-CH'))
if (!opening.ok) throw new Error('not a report')

const editor = createReportEditor(opening.session, { locale: 'de-CH' })

// The state is deeply frozen and stays the same object until something
// changes. React reads it with useSyncExternalStore; Angular sets a signal
// from it.
const unsubscribe = editor.subscribe(() => render(editor.state()))

// A builder sends what the person did. It never edits the report itself.
editor.dispatch({ type: 'insert', kind: 'text', target: { region: 'body', index: 0 } })
editor.dispatch({ type: 'setProperty', key: '/content/0/text', value: 'Befund' })

// Keys are decided here once, so both builders bind the same ones.
const action = actionForKey({ key: 'ArrowDown', altKey: true }, 'outline')
if (action !== undefined) editor.dispatch(action) // moveDown

unsubscribe()
editor.dispose() // unsubscribes from the session
```

**Several editors can share one session**, at the same time or one after
another. The document and its undo history live only in the session.
What belongs to one editor never reaches the report: its selection, zoom,
open pane and drag. An edit made in the Angular builder is undone in the
React one, and each shows the step's label in its own language. Plan 21's
switch test (edit in one, switch, undo, switch back) runs here against the
model, with no subscription left behind.

A listener of one editor that throws does not leave another editor half
done. The session commits an edit and then tells every listener (0008), so
an error from a listener of another editor, or of a host, arrives after the
edit has been made: the editor that made it still selects what follows,
says what it did and tells its own listeners, and only then throws the
error from `dispatch`. A dispatch made from inside a listener while another
is running counts as part of it, so listeners still hear once.

**A host's view.** A host with a view of its own -- the Studio's PDF
preview -- names it when it makes the editor:

```ts
const editor = createReportEditor(opening.session, { hostView: { name: 'Preview', shown: true, place: 'middle' } })
```

The editor then holds whether it is shown and where: `'middle'`, in the
design view's place, where a builder draws what the host gives it; or
`'beside'`, outside the builder, where the host draws it itself. It is
hidden and in the middle unless the option says otherwise. The host says
where there is room (`placeHostView`) and the person whether to see it
(`showHostView`, `hideHostView`); the toolbar's Design view gives the
design view its place back. A view with no name, or in a place the editor
does not know, throws a `RangeError` when the editor is made. Like the
hidden panes it is the editor's: no edit, undo or other editor touches it
([0029](../../docs/decisions/0029-the-preview-stands-in-the-design-views-place-where-it-does-not-fit-beside-the-builder.md)).

**A host's model.** A host that lets a person ask a model for the words a
language lacks gives the editor its model, and the state's `translation`
then holds the run and its review (_A model's translation_, below); the
same model is asked for a change a person describes in words, which the
state's `change` holds (_A described change_, below), and for the fix of
a problem the state lists, beside it (_A problem's fix_, below). The
host installs `@formancy/report-ai` beside the builder for `askThrough`:
report-builder-core depends on it, and a package's own dependency is no
import a host may rely on:

```ts
import { askThrough } from '@formancy/report-ai'

const editor = createReportEditor(opening.session, { model: { ask: askThrough(myServer) } })
```

A host whose page may call no model gives a relay instead, report-ai's
`createRelay`, and the chat to name, if any: a person carries each turn to
a chat of their own and pastes the answer back, and the editor reads it as
any model's (_A turn a person carries_, below). The Studio does this:

```ts
import { createRelay } from '@formancy/report-ai'

const editor = createReportEditor(opening.session, {
  model: { relay: createRelay(), chat: { name: 'Claude', href: 'https://claude.ai/new' } },
})
```

A relay that is not report-ai's shape, a chat that is no http or https
link, and an `ask` beside a relay are refused as the editor is made.

**A host's image store.** A host that keeps the images a person adds
gives the editor its store, and both builders then offer Add image…
(_Images a person adds_, below):

```ts
const editor = createReportEditor(opening.session, {
  images: {
    accept: ['image/png', 'image/svg+xml'], // every type the format draws when absent
    async keep(image) {
      await library.put(image.digest, image.bytes) // keyed by digest
      return { ok: true }
    },
  },
})
```

## The state

`editor.state()` returns one `EditorState`:

- **`document`**: the title, in the language edited, the page in points
  and in CSS pixels at the zoom, and each region the report holds with
  its label and how many components it holds: a first page header, which
  page 1 prints in place of the page header, only where the report has
  one, before the page header
  ([0060](../../docs/decisions/0060-a-reports-first-page-may-print-a-header-of-its-own-or-none-in-place-of-the-page-header.md)).
- **`languages`**: the language whose words the editor shows and edits,
  `edited`, the report's own until another is chosen, and every language
  the report is written in, `declared`, its own first: each with its tag,
  its name in the editor's language by Intl ("French (Switzerland)"),
  how many of its words are missing, and the label the bar's switch gives
  it ("French (Switzerland), words missing: 3"; _A report's languages_,
  below).
- **`outline`**: the regions the report holds, in that order, then the
  components in each as a tree, with a table's columns under it. Each row
  has its kind, its id, its depth, whether it is selected, how many
  diagnostics are about it and the worst of their severities, and whether
  it is wider than the space it stands in. Its label is what a person
  calls it: a text by what it prints, a QR code by its kind and what it
  encodes ("QR code: https://…"), an EPC
  payment code by its kind and whom it pays ("EPC payment code: Franz
  Mustermänn"), a signing place by its mark, its role and its caption
  ("Date (owner): Datum", 0094), a bound run by what it binds. Labels are unique in the
  report, so each can be an accessible name; where two would read the
  same, each gets its id, and a column that still reads as another
  table's column, a duplicate's keeping its ids, gets its table's id
  before its own ("Amount (lines-2/amount)", 0062).
- **`outlineParts`**: a row for each part of the report's own level, after
  the regions: a report's payment part, its Swiss QR-bill, named as SIX
  names the part ("Payment part", "Zahlteil", "Section paiement"), with
  whether it is selected and its problems, where the report has one
  ([0039](../../docs/decisions/0039-a-person-selects-a-reports-qr-bill-and-edits-it-field-by-field-in-either-builder.md));
  and after it its e-invoice, "E-invoice", "E-Rechnung", "Facture
  électronique" ([0044](../../docs/decisions/0044-a-person-edits-a-reports-e-invoice-in-either-builder-one-term-a-field-in-groups.md)). Every walk of the outline takes them, last.
- **`selection`**: a component, one column of a table, or a part of the
  report's own level, `{ part: 'paymentPart' }` or `{ part: 'eInvoice' }`
  (`REPORT_LEVEL_PARTS`).
- **`palette`**: every kind the format has, with the default
  component inserting it would put in. A new image draws the report's newest asset,
  so the image a person just added is the one Image inserts, else the
  header's image field; with neither, the entry says to add an image with
  Add image… where the host keeps images, and to declare one where it
  does not. Its id comes from `nextComponentId` and its
  size fits the printable area: a QR code's 30 mm square, and an EPC
  payment code's 32 mm, the least in which every payload the EPC allows
  prints with the frame and without, are held to report-spec's
  `squareRoom`, the shorter side. What it
  says -- a new text's "New text", the address a new QR code encodes, the
  name a new EPC payment code pays -- is in the report's language, because
  it prints: two editors in two languages inserting into one report put in
  the same words (`contentLocale`). A new EPC payment code pays `DE36 0000
0000 0000 0000 00`, the IBAN of bank code 00000000, which no bank keeps:
  every bank code in the Bundesbank's register starts with a digit from 1
  to 8 (read on 17 October 2026), so a code inserted and never edited pays
  nobody. In a report with an e-invoice, which holds every payment code to
  its account, it pays the e-invoice's account instead, as written, with
  its BIC where it names one, and is unavailable until the e-invoice gives
  payment instructions (0044). It has no amount, which the payer fills in,
  and no frame, which is Austria's option. A new chart is a bar chart of
  the detail rows, its category the first detail field of text, a date or
  a number, its rows without one labelled, its one series the first number
  field summed, or the rows counted where there is none, labelled in the
  report's language, its values a number at that field's places, 300 by
  180 points or the printable area where that is smaller; where the
  detail rows have no field it can group by, Chart says what to declare
  first
  ([0052](../../docs/decisions/0052-a-report-draws-a-bar-line-or-pie-chart-of-its-detail-rows-each-series-a-total-of-one-field-per-category.md),
  [0093](../../docs/decisions/0093-a-person-adds-a-chart-in-either-builder-and-edits-every-property-it-has-one-field-each-its-series-and-its-colours-lists.md)).
  A new signing place is a signature, 180 by 36 points or the printable
  area where that is smaller, captioned with the report's language's word
  for one, and signed for the role of the report's last place, in the
  order a reader meets them, else `signer`, so that a date put beside a
  signature signs for the same person. It is unavailable, and says why,
  in a report that carries an e-invoice, which none of its parties signs,
  and in one that holds `MAX_SIGNING_PLACES`, counted through containers,
  the bound derived into the sentence: the validator's two rules read
  again, held to `validLocations` by `palette.test.ts`. The place chooser
  offers it what the validator takes, never a page region; the design
  view draws it as one box, its room, its rule and its caption
  ([0071](../../docs/decisions/0071-a-report-marks-where-each-signer-signs-and-dates-and-the-renderer-says-where-each-place-landed-on-the-pdf-it-drew.md),
  [0094](../../docs/decisions/0094-a-person-adds-a-signing-place-in-either-builder-and-edits-its-signer-its-mark-its-box-and-its-caption-one-field-each.md)).
  Where the report lacks what a kind needs (an image with nothing to
  draw, a table with no detail dataset), the entry says what to declare
  first. Table is offered beside a table the report already holds, as a
  further table over the same detail rows, and the place chooser finds it
  no place in a report that is an e-invoice, whose one table is its lines
  ([0062](../../docs/decisions/0062-a-report-holds-several-tables-over-its-detail-rows-each-printing-and-totalling-the-rows-its-condition-selects.md)).
- **`images`**: whether the host gave a store (`store`), so a builder
  draws Add image…; the file chooser's `accept`, each type the store keeps
  and its usual extensions; the name of the file being added, from the
  moment the editor takes it until it has said what became of it
  (`adding`); why Add image… takes no file now, while a store is given and
  it takes none (`unavailable`); and the report's images in its order, each
  with its label ("logo (SVG)"), its Remove's name ("Remove image logo")
  and, when something draws it, what does (`inUse`).
- **`properties`**: the fields of the selection, or of the report when
  nothing is selected. They are derived from report-spec's type for each
  kind. Each field has a key, a label, a kind (`text`, `multiline`, `number`,
  `length`, `select`, `boolean`, `color`, `expression`, `binding`, `style`), a
  value, and options where it has them. It also has an error: why the last
  value was refused, or the diagnostic about what it holds.
  `PROPERTY_ROLES` gives the role each kind's native control has. A length
  is stored in points and edited in millimetres, converted with
  report-spec's `mmToPt`; a length given back as it was shown is left
  alone, and a length too large for the page is refused in millimetres,
  with the room the margins leave: for a QR code's size, `squareRoom`'s,
  against which report-spec measures a square. Each run of a paragraph
  is a group of its own, named as its field is ("Text", "Part 2: Text"),
  holding that field and two buttons, Subscript and Superscript, each
  showing its own word and named after the run ("Part 2: Text,
  subscript"), so that two runs' are never one name, and pressed while the
  run is set so; pressed, it sets the run back on the line. A page
  counter, which takes no baseline, has neither field nor group
  ([0061](../../docs/decisions/0061-a-paragraphs-run-may-be-set-below-or-above-the-line-in-any-character-its-face-draws-and-prints-only-beside-a-run-on-the-line.md)). A QR code's
  content is edited run by run as a text's is, with no buttons, as the
  format refuses a baseline in what a code encodes, and each of its levels
  of error correction says the share of the code it restores.
  A table's condition, "Show rows only when", is an expression edited as
  a component's condition is: the detail rows the table prints, orders,
  groups and totals. Every table has the field, an e-invoice's lines'
  table among them, where a condition typed is refused with the
  validator's reason on the field, since every line the XML holds is
  printed ([0062](../../docs/decisions/0062-a-report-holds-several-tables-over-its-detail-rows-each-printing-and-totalling-the-rows-its-condition-selects.md)).
  A table with a group has one field more, after its heading style: how
  many of the group's first rows its header is kept on its page with,
  `/group/keepWithRows`, a `number` written into the group through
  `updateComponent`. It reads 1 where the report states none; 1, or
  nothing, is written as the member's absence, as a boolean's default is,
  and a count given back as it reads is no edit. Whether a count is whole
  and from 1 to report-spec's `MAX_KEEP_WITH_ROWS` is the validator's to
  say, on the field. A table without a group has no such field
  ([0059](../../docs/decisions/0059-a-group-header-is-kept-on-its-page-with-as-many-of-its-groups-first-rows-as-the-report-states-or-as-fit.md)).
  An EPC payment code's fields follow the order the code holds its
  elements (EPC069-12 2.2): the beneficiary, the IBAN, the BIC, the amount,
  the purpose code, the RF creditor reference, the remittance text and the
  note to the payer, then its square and its caption, the code alone or
  Austria's frame with "Zahlen mit Code". Each text is edited run by run,
  one line each, since a line break would end its element of the code; a
  run of several is named by the text it is part of ("Remittance text,
  part 2: Field"). An optional text that is absent, or one literal run, is
  one field: typed into, it becomes that run, and emptied, it is removed,
  as every optional property is, and the code leaves its element empty.
  Whether an IBAN's check digits are right, a BIC goes with the IBAN or a
  reference stands beside a text is report-spec's to say when the edit is
  applied, on the field typed in, in its words, which never quote the
  value.
  A QR-bill's fields are every term of report-spec's `SwissQrBill`, a
  table over them (`payment-part-fields.ts`), in the order the code holds
  them (IG 2.4, Table 8): the IBAN, the creditor, the amount, the currency,
  the debtor, the reference, the message and the billing information, then
  the language of the slip's headings, each named by Intl in the editor's
  language. Each text is edited as an EPC code's is. A party is a group of
  its address's parts, each named after the party ("Creditor's town");
  the debtor is optional, and its group's button removes it, or adds SIX's
  first example's debtor where there is none. The panel's `rows` are its
  `fields` as the form draws them, each by itself or in a group
  (`PropertyGroup`: its key, its name, its fields and its buttons,
  `actions`, each with its label, what it shows where that is less than
  its name, `text`, the action to dispatch, whether it has somewhere to
  go, `available`, whether it is pressed, `pressed`, for a button that is
  on or off, and, where the keyboard goes elsewhere than the button once
  it is done, `then`: a button of a group by its key, or that group's
  first field); a builder draws `rows` and finds a field
  in `fields`. The report's own properties are its title, its language and
  its page (`report-fields.ts`), then "Header on page 1", a choice of what
  page 1 prints at its top: the page header, while the report has no header
  of page 1's own, or "A header of its own (none while empty)". Choosing
  its own puts an empty one in, by report-core's `putFirstPageHeader`, and
  choosing the page header again takes it away with what it holds, by
  `removeFirstPageHeader`, each one step, "Change Header on page 1", and
  the live region says which page prints what; the option shown, chosen
  again, changes nothing
  ([0060](../../docs/decisions/0060-a-reports-first-page-may-print-a-header-of-its-own-or-none-in-place-of-the-page-header.md)).
  Where the report has no bill, its own properties have a group "Payment
  part" whose button is Add QR-bill, before Languages.
  An e-invoice's fields are every term of report-spec's `EInvoice`, of
  either kind, tables over each part (`invoice-fields.ts`): the invoice's
  own terms -- in an XRechnung its version, the buyer's reference and the
  business process a group "XRechnung", first -- then the seller and the
  buyer as groups, each field named after the party ("Buyer's city"); the
  seller's contact a group of its own, optional in a Factur-X invoice,
  added from values that reach nobody, a name in the report's language;
  a party's legal registration and electronic address put in by typing
  the identifier -- an address by email until its scheme is chosen -- and
  taken away by emptying it; the invoicing period put in by either date;
  each VAT category a group numbered from 1 ("VAT category 2: rate in per
  cent") with Move up, Move down and Remove, and the list's group with Add
  VAT category, which adds the first of Germany's breakdowns the invoice
  lacks, by report-spec's `vatCategoryBreaks`; the lines a group, their
  table, the column of each term and each code read from a detail field
  or an expression; the payment instructions a group, optional in a
  Factur-X invoice, added as a SEPA credit transfer to the palette's
  account that pays nobody; then the due date, the payment terms, in
  several lines, and the paid amount. In a report with an e-invoice, the
  IBAN typed into the e-invoice, its QR-bill or an EPC QR code is
  report-core's `setPaymentAccount`, one step "Change IBAN", which every
  payment code pays, and the live region says so; one a place cannot take
  is refused on the field typed into, in that place's rule
  ([0044](../../docs/decisions/0044-a-person-edits-a-reports-e-invoice-in-either-builder-one-term-a-field-in-groups.md)).
  An IBAN of the other kind than the bill's reference takes the reference
  with it, in the same step, as SIX pays a QR-IBAN with a QR reference and
  nothing else and an IBAN never with one: a QR-IBAN typed over a bill with
  no QR reference gives it SIX's example QR reference, report-spec's
  `QR_BILL_EXAMPLE`; an IBAN typed over a QR reference takes it away; the
  live region says which. A reference the data gives is left as it is.
  A chart's fields are every property of report-spec's `ChartComponent`,
  a table over them that does not compile without one
  (`chart-fields.ts`): Kind of chart, its title, its size, its category,
  their order and how they print, the label of its rows without one,
  the axis titles of a bar or a line, never of a pie, its series, how its
  values print, its empty text, whether each value prints at its mark,
  and its colours. Each edit is report-core's `updateComponent` of one
  property, written whole; a kind or a function the chart cannot take is
  refused on its field in the validator's sentence, and nothing a person
  wrote is taken away to make it fit. Each series is a group numbered
  from 1 ("Series 2: function") with Move up, Move down and Remove, and
  the list's Add series, unavailable at `MAX_CHART_SERIES`; choosing
  Average for a series with no rounding writes one at its field's own
  places, half away from zero, in the same step, and the live region says
  so (`chart-lists.ts`). Its values print as a number or an amount, the
  amount in the first currency the report prints that a chart can read,
  report-core's `printedCurrencies`, else its QR-bill's, else CHF; its
  categories as given or in a format of their type that needs no further
  value, or as the report holds a format none of those is
  (`format-fields.ts`). Its colours are the standard ones until Choose
  colours puts report-spec's `CHART_PALETTE` in as a list of its own,
  Colour n each with its moves and its Remove, Add colour, and Use the
  standard colours, which takes it away. In a language the report
  declares, each of its words is that language's field, and an optional
  word it does not hold has none
  ([0093](../../docs/decisions/0093-a-person-adds-a-chart-in-either-builder-and-edits-every-property-it-has-one-field-each-its-series-and-its-colours-lists.md)).
  A signing place's fields are every property of report-spec's
  `SigningPlaceComponent` but its id, a table over them that does not
  compile without one (`signing-place-fields.ts`): Signer's role, a text,
  the same field in every language, since a host maps it to a person;
  Mark, Signature or Date; Width and Height in millimetres; and its
  caption a field a run, named by the caption as a payment code's text's
  are, a literal run its words, a field or a parameter a choice of the
  header's fields but an image and the parameters, with no Subscript or
  Superscript and no run added or removed (`captionFields`). Each edit is
  report-core's `updateComponent`, refused on its field in the
  validator's sentence. Choosing the other mark for a place whose caption
  is still one literal run, the report's language's word for the mark it
  has, writes the other mark's word in the same step, and the live region
  says so; any other caption is kept. A place is named in the outline and
  the design view by its mark, its role and its caption, "Signature
  (owner): Unterschrift", or its mark and its role where its caption
  prints nothing ([0094](../../docs/decisions/0094-a-person-adds-a-signing-place-in-either-builder-and-edits-its-signer-its-mark-its-box-and-its-caption-one-field-each.md)).
- **`canvas`**: the design view. It is one sheet as wide as the page, with
  the regions the report holds as bands, an empty one a band still, and
  each component's flow box in its band, in points
  and in pixels, with the same severity and overflow its outline row has.
  It also carries rulers in millimetres. It is labelled as not the PDF,
  because it is not; see _What it does not do_. A box, and the payment
  part's band, that prints a word not written yet in the language edited
  says so in `missing`, naming the language.
  A report with a payment part -- a Swiss QR-bill, which report-spec holds
  at the report's level -- also has `paymentPart`: a band the slip's size
  (report-spec's `QR_BILL_SIZE`, 210 by 105 mm) across the sheet's foot, as
  the slip prints across the foot of the last page, named as SIX names the
  part ("Payment part", "Zahlteil", "Section paiement"). It stands below
  every region, a band's gap under the last of them: when the regions reach
  it, the sheet grows past the page rather than draw them under the slip.
  It says whether the bill is selected, and its problems, as its outline
  row does. Without a payment part it is `null`. An e-invoice prints
  nothing of its own, and has no band.
- **`diagnostics`**: report-core's `diagnose()`, each entry linked to the
  component or column it is about, or to the payment part, for one that
  names no component at a path inside `/paymentPart`, with a `key` of what
  it is -- its code, where it points, which characters and the language it
  names -- unique in the list and the same while it is listed. One about a
  language a translation declares names it, as `language` and in its label
  ("Error in French (Switzerland): Introduction"), whichever language is
  edited: it refuses a render in that language, and the outline counts it
  where it points, as every problem. A bill that holds SIX's examples
  -- an example account, or the creditor, the debtor or the QR reference
  the editor puts in -- is warned of once, there and on no field, until
  each is replaced (`example-payment-part`). An entry's `fix` is its Fix,
  for an editor given a model, beside a problem report-ai offers a fix
  for, and null otherwise (_A problem's fix_, below).
- **`history`**: whether undo and redo can run, and what they would take
  back.
- **`drag`** and **`dropTargets`**: while something is being placed, the
  places it may go. These are report-core's `validLocations`, each named
  ("Body, after Introduction") and drawn on the canvas. A move leaves out
  where the component already stands. Where two places would be drawn on
  one line -- the end of a container's list and the place just after the
  container -- the deeper one is drawn a line further into its container,
  so the pointer can reach both.
- **`can`**: which actions have somewhere to go: the keyboard's moves on
  the selection, decided by the same code that performs them, and the
  zoom's, by its range -- none while a host's view stands in the design
  view's place, whose zoom it is -- and Add image…'s, by the rule that
  refuses it. A builder marks the others
  `aria-disabled` and still sends them, so the editor says why nothing
  happened.
- **`status`**: the latest announcement for the live region, numbered so
  that saying the same words twice is still two announcements.
- **`panel`** and **`hidden`**: the pane a narrow layout shows, and the
  side panes the person hid to give the design view their room, in the
  order they stand in. The design view is never hidden, and `panel` is
  never a hidden pane, so a narrow layout always has one to show.
- **`hostView`** and **`view`**: the host's view, for an editor made with
  one (its name, whether it is shown, and its place), the same object until
  it changes, so a host that reads it alone redraws only then; and what the
  middle pane shows, `'design'` or, while the host's view is shown in the
  middle, `'host'`. A builder draws the middle pane from `view` and never
  works it out from `hostView` again. An editor made with its view shown
  in the middle starts with `panel` on it.
- **`translation`**: a model's translation of the language edited, for an
  editor given a model, and null without one: its Ask, whether a run
  waits, the turn a person carries while it waits on a relay, the part's
  one status sentence, the review and the notes under it (_A model's
  translation_, below).
- **`change`**: a change a person describes in words, for an editor given
  a model, and null without one: the description, its Ask, whether a run
  waits, the turn a person carries while it waits on a relay, the part's
  one status sentence, what a proposal never changes, the review and the
  notes under it (_A described change_, below).

## Actions

`dispatch(action)` never throws on the action it is given, even one a
JavaScript caller made up. It returns `{ ok: true }` -- with `then`, where
the action decided only once it was done where the keyboard goes, a group's
button or first field as a `PropertyAction`'s `then` says one -- or a
refusal with a stable code (`EDITOR_REFUSAL_CODES`) and a message in the
editor's language.
A refusal from report-core carries report-core's refusal, with the
validator's errors in it. The one exception is a listener that throws,
this editor's or another's on the same session: its error surfaces from
`dispatch` once the action is done and every listener has run, as the
session's do.

| Action                                                                | Does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `select`, `selectNext`, `selectPrevious`, `selectFirst`, `selectLast` | Selects a component, a table column, or with `part` the report's payment part, refusing (`not-found`) what the report does not hold, a `part` that is none of `REPORT_LEVEL_PARTS` among it; the four steps walk the outline's order, the payment part last.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `selectParent`, `selectChild`                                         | Steps out to the container a row stands in (a column's table), or into the first thing it holds; says why where there is none, as for the payment part.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `moveUp`, `moveDown`                                                  | Reorders the selection within its list, a table's columns included. Refused at either end, never clamped, and for the payment part, which prints where SIX puts it, as `indent`, `outdent` and `duplicate` are.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `indent`, `outdent`                                                   | Moves into the container just before it, at the end of what that holds, or out to just after its own container.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `delete`                                                              | Deletes, and selects the next item in the list, else the one before, else the container; the payment part in one step, "Remove QR-bill", and the e-invoice, "Remove e-invoice", selecting the outline's row before it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `duplicate`                                                           | Copies to just after it with fresh ids, and selects the copy.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `insert(kind, target)`, `move(id, target)`                            | The keyboard path for a drop: a kind, or an id, and a location.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `setProperty(key, value)`                                             | Writes one field through a typed report-core command. A refused value keeps what was typed, and shows the reason on that field.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `undo`, `redo`                                                        | Through the session.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `setZoom`, `zoomIn`, `zoomOut`                                        | Clamped to `MIN_ZOOM` to `MAX_ZOOM`; the two steps go through `ZOOM_STEPS`. Refused (`unavailable`), and said why, while a host's view stands in the design view's place: the zoom is the design view's, and would change nothing anybody sees.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `startDrag`, `updateDrag`, `drop`, `cancelDrag`                       | Pointer drag as a state machine. `targetNear` and `targetBeside` turn a pointer position or an outline row into a target.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `openPanel`                                                           | The pane a narrow layout shows, and a hidden pane shown again. The design view's takes its place back from a host's view shown there; one beside the builder stays shown.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `hidePanel`                                                           | Hides the outline, the properties or the problems, and says how to show it again; refused for the design view. A narrow layout's pane, hidden, gives way to the middle pane, whatever stands in it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `showHostView`                                                        | Shows the host's view. In the middle it takes the design view's place and becomes the pane a narrow layout shows, and the live region says how to bring the design view back whenever that changes what is in front of the person: as the view comes, and as one shown already comes back from another pane a narrow layout showed. Asked of a view that is the pane shown already, nothing changes and nothing is said. Beside, nothing else changes. Refused (`unavailable`) for an editor made without one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `hideHostView`                                                        | Hides it, silently: the host's own control says so by its pressed state.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `placeHostView(place)`                                                | Moves it between `'middle'` and `'beside'`, shown or not as it was, silently. Placed where it stands, it changes nothing and tells no listener.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `chooseImage`                                                         | Sent by Add image… before it opens the file chooser, in the same activation. Changes nothing; refused, and said why, when the editor would take no file now: no store (`unavailable`), an image being added (`busy`), or a report that holds `MAX_ASSETS` images (`unavailable`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `removeImage(asset)`                                                  | Removes an image the report declares and nothing draws, in one undo step. Refused (`unavailable`) for one something draws, naming what draws it, before the session is asked.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `addPart(part)`                                                       | Adds a QR-bill to a report without one, SIX's third example (IG 2.4, Table 19), its headings in the report's language where SIX prints in it, else English -- in a report with an e-invoice, in the e-invoice's currency to its account (0044) -- in one step, "Add QR-bill", and selects it; refused (`unavailable`) where the report has one, with report-spec's reason where it cannot take one, and (`not-found`) for a part it has none of, which a caller tsc never saw may send. An e-invoice is never added: refused (`unavailable`), "An e-invoice is edited here, never made from nothing" (0044).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `addGroup(key)`, `removeGroup(key)`                                   | Adds the selection's optional group of fields at `key` from its example values, or removes it, in one step: a bill's debtor, "Add debtor", "Remove debtor"; an e-invoice's contact and its payment instructions. Refused (`unavailable`) with nothing to do, and for a group that is no optional one, saying it is part of every bill or every invoice of its kind, or, an item of a list, that the list's buttons add and remove it, or, a text's run, that it is part of the text (0061); refused by the validator, it says what was not added or removed ("Did not remove Payment instructions: …").                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `setLanguage(locale)`                                                 | Shows and edits the words of `locale`, the report's own or one a translation declares; the editor's own, never the report's, kept as the zoom is. Refused (`not-found`) for a language the report is not written in.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `removeLanguage(locale)`                                              | Removes the report's translation into `locale`, with its words, in one step, "Remove language", and shows the report's own words if it was the one edited. Refused (`not-found`) for a language the report has no translation in.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `setBaseline(key, baseline, selected?)`                               | Sets the run at `key` of the selected text below or above the line (`'subscript'`, `'superscript'`), or back on it (`null`), in one step, "Set below the line": the characters `selected` in its field -- their start and end in UTF-16 code units, and the text the field showed -- snapped to whole graphemes by `Intl.Segmenter` and split from the run, or the whole run where none, or all of them, are selected, or the run is bound -- the field's text read as the run's with a line broken by CR LF or by CR alone as LF, as a textarea gives it back, and its offsets counted back into the run's; then that run joined to the literal runs beside it on its baseline, and no other. Its outcome's `then` is the pressed button of the run that holds the text now, which a split or a join moved. Refused (`invalid-value`) for a selection of other text than the report holds -- a refused value left typed in the field, with nothing selected in it too -- and a baseline the format lacks, as none of the options, (`not-found`) for a key that names no run with a baseline to set, a page counter's among them, (`unavailable`) for a press that would change nothing, and by the validator past `MAX_INLINES`, the report unchanged ([0061](../../docs/decisions/0061-a-paragraphs-run-may-be-set-below-or-above-the-line-in-any-character-its-face-draws-and-prints-only-beside-a-run-on-the-line.md)). |
| `stopTranslation`                                                     | Stops the model's run waiting under the language edited: it ends as stopped, its model told. Refused (`unavailable`) with none waiting there, and under another language in the sentence the state says there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `acceptTranslation(key, accepted)`, `acceptAllTranslations`           | Accepts a row of the review held under the language edited by its key, or takes it back, or accepts every row; a toggle sent where it is already changes nothing and tells no listener. Refused (`not-found`) for a key that names no row, and (`unavailable`) with no review held there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `applyTranslation`                                                    | Applies the rows accepted as one undo step, report-core's `batch` against the proposal's `expectedHash`, "Translate words into French (Switzerland): 3". Refused (`unavailable`) with nothing accepted, and (`refused`), nothing changed, once the report moved since the model answered, the review kept with Review again beside it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `discardTranslation`                                                  | Forgets what is held under the language edited, a run waiting among it, its model told and its answer, when it comes, held for nobody; and, from any language, dismisses the sentence a language's removal left. Refused (`unavailable`) with nothing held there, and under another language than a run waiting or a review held, in the sentence the state says there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `editChangeDescription(text)`                                         | Holds what is typed in the box a change is described in, the editor's own, so that a builder drawn again shows it (0095). The same text again changes nothing and tells no listener.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `stopChange`                                                          | Stops the model's run for a change: it ends as stopped, its model told. Refused (`unavailable`) with none waiting.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `acceptChange(key, accepted)`, `acceptAllChanges`                     | Accepts a row of the change's review by its key, or takes it back, or accepts every row, each holding the rows wanted again by report-ai's `holdChange`, whose rows are what is accepted: a row taken back takes with it every accepted row that stood on it, and the status says which. Refused (`refused`), nothing changed, for a row that cannot stand without one not accepted, in report-core's sentence, which the row then carries; (`not-found`) for a key that names no row; and (`unavailable`) with no review held.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `applyChange`                                                         | Applies the rows the holder kept as one undo step, report-core's `batch` against the proposal's `expectedHash`, "Change the report as described: 2", and clears the description. Refused (`unavailable`) with nothing accepted, and (`refused`), nothing changed, by report-core while the report differs from the one the model answered, which the review's `stale` says before it is pressed.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `discardChange`                                                       | Forgets what is held, a run waiting among it, its model told and its answer, when it comes, held for nobody; the description stays. Refused (`unavailable`) with nothing held.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `reviewChangeAgain`                                                   | Reads the held answer again against the report as it stands, with no new turn, what was accepted held again: offered while the review is `stale`. Refused (`unavailable`) with no answer held.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `editRelayAnswer(text)`                                               | Holds what is in the answer box of the turn a relay holds, for that turn alone; an edit takes back Use it anyway. Refused (`unavailable`) with no turn waiting for a change or under the language edited, and under another language in the sentence the state says there (0087).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `answerRelay(anyway?)`                                                | Hands the answer box to the run, Check this answer, which the relay pre-checks by the run's own reader: with no JSON object in it, refused (`no-object`), the turn still waiting and Use it anyway offered, which `anyway` is, the answer then sent as it is. Refused (`unavailable`) with nothing pasted, and for `anyway` before a paste with no object.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `copyRelay(text, copied)`                                             | Says what Copy wrote and whether the browser let it, which only the builder that wrote the clipboard knows: "Copied." or, refused, the text shown in the request box for the person to copy by hand. A text no turn waiting copies -- a clipboard that answered after its turn went -- changes nothing and is said nowhere (`not-found`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `reviewTranslationAgain`                                              | Reads the held answer again against the report as it stands, with no new turn: what a person wrote meanwhile left out, and each row that stays kept as accepted as it was. Refused (`unavailable`) with no answer held there, and under another language than a review held, in the sentence the state says there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `addItem(key)`, `removeItem(key)`, `moveItem(key, to)`                | Adds an item to the end of the selection's list at `key`, removes the item at `key` (its list's pointer and its index, "/vat/1"), or moves it to the position `to`, each one step: an e-invoice's VAT categories, "Add VAT category", "Remove VAT category", "Move VAT category". Refused (`at-edge`) past either end, (`unavailable`) for an Add the state marks unavailable, saying why, and (`not-found`) for a key that names no list or item, a key that is no string among them.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

`editor.addImage(file)` is no action: reading a file and a host keeping it
take time, and `dispatch` is synchronous (0008). It resolves with an
outcome as `dispatch` returns one, and rejects only with what a listener
threw, once the add is done. `editor.askTranslation()` and
`editor.askChange()` are none for the same reason, and so is
`editor.askFix(key)`, which asks for the fix of the problem whose entry's
`key` it is given: each resolves once
the model's run ends, done where an answer is held for review and
`not-answered` where the run ended without one or was discarded first.

Every pointer gesture has a keyboard path (formancy.ai 0046). `actionForKey`
gives the keys:

- **In the outline:** ↑ and ↓ walk it, ← goes to what holds the row and →
  to the first thing it holds, Home and End jump. Alt with an arrow moves
  up and down, indents and outdents. Delete or Backspace deletes, and
  Ctrl+D (Cmd+D on a Mac) duplicates.
- **Anywhere in the editor:** Ctrl+Z undoes. Ctrl+Y or Ctrl+Shift+Z redoes.
  Ctrl with +, - and 0 zooms. Escape cancels a drag.
- **Text fields** keep their own keys, and the builder does not pass them
  here. Nor does **the host's view**: a key pressed in it is the host's, so
  Ctrl+Z on the Preview's own control undoes nothing of the report.

To choose a place by keyboard, the builder starts a drag with
`via: 'keyboard'` and lists `dropTargets` as buttons. Choosing one is an
`insert` or a `move`.

## Images a person adds

A report holds an asset's id and digest, never its bytes (0007), and a
host's resolver answers for them when it prints (0010). So a host that
lets a person add an image keeps the bytes itself, through the
`ImageStore` it gives the editor, and the report declares the asset only
once the host has kept them
([0033](../../docs/decisions/0033-a-person-adds-an-image-in-either-builder-and-the-host-keeps-its-bytes.md)).
A builder only turns the file a person chose into `editor.addImage(file)`:
a DOM `File` is an `ImageFile` as it stands.

`addImage` takes one file at a time, in this order, and refuses with the
report unchanged and the reason in the live region:

1. **Before the file is read**: with no store, while another is being
   added, in a report that holds `MAX_ASSETS` images, or a file whose size
   is past report-spec's `MAX_ASSET_BYTES` (20 megabytes of 1,048,576
   bytes), so a 2 GB file is never read into the page's memory.
2. **Its bytes**, read and held to the same limit again, are recognised by
   report-spec's `sniffImage`, never by the file's name or a type a
   browser guessed: a GIF named `logo.png` is refused. A type the store
   does not keep is refused.
3. **A PNG or a JPEG** is read by report-spec's `imageHeader`, as the
   renderer reads it: every chunk's CRC, the header, the sides against
   `MAX_ASSET_SIDE`, a JPEG's segments to its scan and its Exif turn. A
   JPEG of four components, which PDFKit draws in CMYK, is refused in a
   report whose e-invoice is a Factur-X invoice, whose PDF/A-3b cannot
   hold one (0031), and added to an XRechnung, whose PDF is a plain copy
   (0038). **An
   SVG** is cleaned by `cleanSvg` (0030), and what the host keeps is the
   drawing it wrote, never the file as chosen; what cleaning removed is
   said, by name, never a value. Each refusal of 0030 says what to do, in
   the editor's words.
4. **Its digest** is report-spec's `assetDigest`, of exactly those bytes.
   Bytes the report declares already, as the same type, are not declared
   again: they go to the host again under the id the report declares them
   by, so that a report whose bytes its host lacks -- one opened where
   another host kept them -- is given them by choosing the file, and the
   live region names the asset that holds them.
5. **Its id** is read from the file's name: the extension dropped, letters
   folded to plain Latin, anything else a hyphen, `image-` before a name
   that does not start with a letter (`Logo Müller AG.svg` is
   `logo-muller-ag`), and numbered by report-core's `nextAssetId`, as it
   stands, where the report has it already or this editor had the host
   keep other bytes under it: a second `IMG_4711.png` is `img-4711-2`. A
   file's name can carry a person's, and the id reaches the report.
6. **The host keeps it**: `keep` is handed the id, the type, the digest,
   the bytes, the file's name and the size it is drawn at. A `{ ok: false }`
   is shown in the host's words, a rejection or any other answer in the
   editor's, so nothing of the host's internals reaches the page. `keep`
   must settle: the editor takes no other image until it does.
7. **Then the report declares it**, through report-core's `addAsset`, in
   one undo step, "Add image". An add never replaces: an asset the report
   came to declare under that id while the host kept the image is left as
   it is, and the add is refused (`changed`).

Undo and redo take and give back the declaration alone, and `keep` is
never called again, so a host keeps what it was handed for as long as a
redo may need it. **Key the store by digest** and answer the resolver by
id and digest, as the Studio does, never by id alone. The id `keep` is
handed is the one the add means to declare, not one the report holds yet:
an add the host kept may still end undeclared, and another editor of the
session may declare that id meanwhile for other bytes, the add then
refused as `changed`. The runtime checks no bytes against their digest,
so a lookup that answered by id alone would print another image unseen.
A host that keeps bytes by digest alone may ignore the id.

What is not checked when an image is added is a PNG's image data, which
needs a decompressor ES2023 does not have, and a JPEG's scan, which
nothing decodes: a picture whose data is corrupt is added, and refused as
`invalid-asset` when it prints. Nor is what the report gains later: a
CMYK JPEG added before the report has a Factur-X invoice is refused at its
final render, as an SVG whose numbers its box would carry past what a
PDF/A holds is. Nor is how a host draws it: in a report that is no
e-invoice, a CMYK JPEG, such an SVG and a title holding `&`, `<` or `>`
are added and edited without a word, and refused only by a render the
host asks for as a PDF/A-2b, which no builder knows of
([0057](../../docs/decisions/0057-a-report-that-is-no-e-invoice-is-drawn-as-a-pdf-a-2b-where-the-host-asks-for-one.md)).

## A report's languages

A report may be written in several languages, its words written in each
besides its own, and a render names the one it prints in
([0063](../../docs/decisions/0063-a-reports-own-words-are-written-in-each-language-it-declares-and-a-render-names-the-one-it-prints-in.md)).
The editor edits one at a time: the language edited, the report's own
until another is chosen with `setLanguage`, is the editor's own, as its
zoom is, so two editors of one session may each edit another, and an
undo, a redo or a removal that takes the language away gives the view
back to the report's own.

- **Adding and removing one.** The report's own fields end with a
  group, Languages, before the images a report declares: its one field,
  Add language, takes a tag -- its key `/translations/-`, the pointer
  past a list's last item -- and adds the language with no words yet,
  report-core's `addLanguage`, in one step,
  "Add language"; the report's own language, one it has and a tag that is
  none are refused on the field, in report-core's or the validator's
  words. A Remove for each language follows, and sends `removeLanguage`.
- **What is shown.** The labels, the layout and the bar's title are of the
  report as report-spec's `writtenIn` writes it in the language edited: a
  word it has, in its words, and one it lacks, in the report's own, its
  box marked missing. A word stands where report-spec's walk says, and an
  expression prints words where report-core's `wordExpressions` says, the
  verdict its `word-missing` gives; a QR code's content and a payment
  code's texts are codes and hold none.
- **What a field writes.** In a language besides the report's own, a field
  at a word -- the title, a text's runs, a column's header and its value,
  a table's empty text, a bill's message -- writes the word's translation,
  report-core's `translateWord`, or an expression's, `translateExpression`:
  it is empty until the word is written, the report's own word its
  placeholder, `missing` while it is, and emptied it takes the translation
  back. A language looks a word up by its text, so the field's `note` says
  in how many places the word stands. Every other field edits the report
  as it does in its own language -- a size, a style, a binding -- and the
  Language field names, and changes, the report's own language; its own
  words are edited in it alone. A field shows no problem of another
  language's, and no word missing, which its note says; an expression's
  translation that the compiler refuses, or that would print another
  thing than its expression, is the error of the field that writes it,
  where report-core points it at the translation's own entry
  (`diagnosed`).

What it does not do: a side-by-side grid of every language's words, a
language made the report's own in place of another, and a preview of a
language with words missing, which the runtime refuses (0063).

## A model's translation

Given a model, the editor asks it for the words the language edited lacks,
through report-ai (0085), and holds the answer for a person to review word
by word and apply as one undo step
([0086](../../docs/decisions/0086-a-person-reviews-a-models-translation-word-by-word-in-either-builder-and-applies-what-they-accepted-as-one-undo-step.md)).
Both builders draw it at the top of the properties pane, as _What a
builder renders_ sets out, from the state below, decided here once.

- **Ask.** `translation.ask` is offered where the language edited lacks
  words, counting them as the switch does ("Ask a model for the missing
  words: 12"), and null in the report's own language and in one that
  lacks nothing. `askTranslation()` asks; while a run waits, or a review
  is held, for any language, Ask is unavailable and refused as `busy`.
  After Apply, the same Ask, counting what is still missing, asks for the
  rest.
- **Discard** is the part's own, `translation.discard`: offered with a
  review held under the language edited, and under every language with
  the sentence a language's removal left, which it dismisses; while a run
  waits, Stop is drawn, and `discardTranslation` forgets the run all the
  same.
- **The run** is held by the editor, for the language it was asked for,
  so a builder switched or drawn again draws the same run. While it waits,
  `busy` is true and a builder draws Stop beside the status. Under
  another language the status says only where it waits or is held, and
  every action there is refused in that sentence; a run that came to
  nothing is said under its own language alone. A language removed, or its
  adding undone, while its run waits or its review is held takes the run
  and the review with it, its model told to stop, and the status says so
  under every language until it is discarded or another run is asked; a
  run that came to nothing goes unsaid. The editor changes its state
  before it stops a run, so a host's `onCancel`, or a relay's subscriber,
  that throws is thrown after, from the call that ended the run. A run has
  a stop of its own, and what it comes to lands only while it is still the
  run in flight: an answer to a run discarded, removed or stopped is held
  for nobody, and `askTranslation` says which ended it, a disposed editor
  with code `disposed`. A disposed editor stops its run.
- **The review**, under its own language, once an answer holds a row to
  apply: `heading`, the region's name; `columns`, the report's own
  language, where a word stands, the language edited and whether a row is
  accepted; and each row's `key`, `source`, `text`, `where` -- the outline
  label of each component and column its word stands in, or the title --
  `target`, what the focus moving into the row selects, so the design view
  shows its place, `accepted`, for `aria-pressed`, and `toggle`, its
  accessible name, which says the text and its source ("Accept “fr
  Introduction” for “Introduction”"), and holds `accept`, the one word the
  toggle shows ("Accept"), so that a person who says what they see presses
  it (WCAG 2.5.3). Then `acceptAll`, `apply`, counting what is accepted,
  and, once Apply was refused, `reviewAgain`. `label` names the part's
  group and its own live region ("A model’s translation"), and
  `notesLabel` the list of its notes. A builder
  draws the part at the top of the properties pane, above what is
  selected's own fields and whatever is selected, since a row's focus
  selects where its word stands: the review stays where it is, and nothing
  above the row reflows. That focus is a selection like any other, so it
  lets go of a refused value left typed in a field of what was selected.
  The rows are kept, the same objects, while the report, the language
  edited, the review and what is accepted are the same.
- **The status** is the part's own polite live region, in formancy's
  order: a run waiting, an Apply refused, a run that ended without an
  answer -- stopped, given up, a model not reached, busy, declined, or a
  request too large to send -- then how many words are ready and how many
  would still be missing with all of them applied. **The notes**, a
  sentence each under the table, or alone where no row is held: an entry
  refused and why, as report-ai says it, which is English in every editor
  language; the entries dropped, by reason, a key nobody asked quoted as
  the key; what stands in the payment part, for a person to write, a word
  put there meanwhile said there alone; how many the
  model left untranslated; how many were left for another run, or, where
  a list has no room left, not asked; and each list with no room left, so
  that a language with no room is never said as one that lacks nothing.
- **Apply** is one step of report-core's `batch` of the accepted rows,
  against the proposal's hash: a report that moved since refuses it, and
  Review again reads the same answer against the report as it is, leaving
  out what a person wrote meanwhile. Applied, the review goes, and the
  editor's live region says how many words landed and how many are still
  missing.

What it does not do: edit a proposed word in the review, where a person
accepts it and corrects it in its field afterwards; group many rows by
component; hold two languages' runs or reviews at once; and keep a run or
a review whose language was removed.

### A turn a person carries

Where the editor's model is a relay
([0087](../../docs/decisions/0087-in-the-studio-a-person-carries-the-models-turn-and-the-same-reader-reads-the-pasted-answer.md)),
the run asks it as any model, and while the run waits under its language
and the relay holds a turn, `translation.relay` is that turn, decided here
(`relay-turn.ts`), so both builders draw the same one and neither decides
when a paste counts, which is the relay's, by the run's own reader:

- `turn`, which of this editor's turns it is, from 1, which a builder moves
  the keyboard by; `heading`, the region's name and its live region's
  ("Take this request to a model"); `attempt`, which turn of how many
  ("Turn 1 of at most 3"); and `guide`, what to do with it, the first
  turn's or a retry's.
- `leaves`, what leaves with the request, a sentence for each kind of
  report-ai's `REQUEST_KINDS`, chosen by the kind the run set on the
  prompt (formancy.ai 0167): for a translation, the words the language
  lacks, of an expression among them its type and the names it reads,
  where each stands and the words so far, and none of the report's data,
  nothing of its payment part and nothing of its e-invoice. It is pinned
  in each language beside the list of what it claims, which
  `relay-turn.test.ts` checks against the request the run builds.
- `request`, the read-only box: what Copy copies, the briefing, a blank
  line and what is asked, verbatim, or on a retry what was wrong, alone;
  after a copy the browser refused, what that copy was to write. `copy`,
  its label and the text it writes; `copyAll`, on a retry, the whole
  request, for a new chat.
- `chat`, the link to the chat the host names, its label and its address,
  which carries nothing of the request; null where it names none.
- `answer`, the box the answer is pasted into, held for this turn alone,
  so the next starts empty; `check`, unavailable while it is blank;
  `anyway`, offered once a paste was found to hold no object, until it is
  edited; and `status`, the turn's own live region: copied, a copy
  refused, a paste with no object.

What the editor's listeners throw as a turn arrives, which no action
calls, is thrown by `askTranslation` once its run ends, never into the
relay. A stop, a discard and a language removed take the turn with the
run. A change's turn is the same, `change.relay`, while a change's run
waits, whatever the language edited, and its `leaves` says what leaves
with a change's request.

## A described change

Given a model, the editor asks it for the commands of a change a person
describes in words, through report-ai, and holds the answer for a person
to review step by step and apply what they accepted as one undo step
([0095](../../docs/decisions/0095-a-change-a-person-describes-in-words-is-proposed-by-a-model-as-commands-each-held-in-order-and-reviewed-row-by-row-beside-the-pdf-it-would-print.md)).
Both builders draw it at the top of the properties pane, above a
model's translation, as "What a builder renders" sets out; the state
below is what they draw, decided here once.

- **Describe and Ask.** `change.description` is the box, its label and
  what is typed in it (`editChangeDescription`); `change.ask` is
  unavailable while it is blank, and while a change or a translation
  waits or is held, since applying one would make the other stale: one
  run and one held review in an editor, whatever their kind, each
  kind's Ask refused as `busy` while the other's run waits or its review
  is held. `askChange()` asks once, with the description and what is
  selected -- a component, or a table and its column; a part of the
  report's own level is no referent and is not sent -- and a refused row
  is said, never asked again: a further change is a new description over
  the report as it stands.
- **The run** is the editor's, with a stop of its own, and only the run
  in flight lands, as a translation's; while it waits, `busy` is true and
  a builder draws Stop beside the status, and `relay` is the turn a
  person carries where the model is a relay.
- **What a proposal never changes**, `reaching`, said first, above the
  rows, under `reachingLabel`: a sentence for each step that would change
  whom a payment reaches or a signature is asked of, or the QR-bill, the
  e-invoice or the account they share, naming what by its outline label,
  and that a person changes it in its own fields. None of those is ever
  a row.
- **The review**, once an answer holds a step that stands: `heading`;
  each row's `key`, `step` ("Step 3"), `summary`, the catalogue's
  sentence for its command, naming its subject by its outline label and
  a place as the place chooser names it ("Insert Text: Body, before
  Introduction"); `changes`, each property it changes on its subject,
  before and after, by its field's label as the field shows it ("Height
  (mm): 4.23 → 8.47"), or by its key where no field that shows another
  value shows it ("size: 8 → 9"), so that no line reads the same on both
  sides -- a currency's code changed by the code's field, not the
  source's, which reads "A code" either way -- and page 1's own header by
  the components it holds ("First page header: Image: logo and Address →
  none"), one it keeps and changes by its keys under its name; `warnings`,
  report-core's new ones; `select`, the action its focus sends to show its
  subject, null for one the row or a row before it puts in and for a
  style or a total; `accepted`, for `aria-pressed`; `toggle`, its
  accessible name ("Accept Step 3: Change Spacer"); and `refused`, the
  sentence a refused toggle left on it. No row is accepted to begin with.
  Then `accept`, the toggle's one word, `acceptAll`, `apply`, counting
  what is accepted, `reviewAgain` while the review is stale or once Apply
  was refused, `stale`, and `after`, the report the accepted rows leave,
  held by `holdChange`, or null with none accepted: a host draws it as it
  draws the session's document, and says, while `stale` is true, that it
  lacks what was edited since, as the Studio's Preview does.
- **A stale review.** `stale` is true while the report differs from the
  one the model answered, by the session's hash against the proposal's:
  the rows and `after` are of that report, the status says so, Apply is
  unavailable and Review again offered. An undo back to that report, or
  an edit undone by hand, makes the review current again.
- **What is accepted is what report-ai's holder keeps.** A toggle, Accept
  all and Review again hold the rows wanted again, against the report the
  proposal was held against: a row taken back takes with it every
  accepted row that no longer stands, and the status says which; a row
  that cannot stand without one not accepted is refused its toggle, in
  report-core's sentence, which the editor's live region says and the
  row keeps as `refused`. Apply applies exactly the rows the holder kept,
  so no row that stood on one refused or left out lands.
- **The status** is the part's own live region: a run waiting, an Apply
  refused, a run that ended without an answer, a report that moved since
  the model answered, then how many steps are ready and which a toggle
  left out. **The notes**, under the rows: each
  step refused for another reason, with its sentence, report-core's and
  report-ai's English in every editor language; and, where a row stands,
  what each declared language would lack with the accepted rows applied,
  counted as the language switch counts it.
- **Apply** is one step of report-core's `batch`, against the proposal's
  hash; applied, the editor's live region says how many steps landed and
  what each language now lacks, and the description is cleared.

What it does not do: edit a proposed step in the review, where a person
accepts it and corrects it in its field afterwards; foretell which rows
a toggle would refuse before it is pressed; and hold a change and a
translation at once.

## A problem's fix

Given a model, the editor offers a Fix beside a problem report-ai offers
a fix for, and asks it as a described change, whose part holds the run
and the review
([0097](../../docs/decisions/0097-a-problem-report-core-finds-is-fixed-by-a-model-as-a-described-change-asked-only-where-its-place-is-shown-and-shown-only-where-its-rows-leave-it-gone-and-nothing-new.md)).
Both builders draw the Fix in the problems' list, as "What a builder
renders" sets out; the rest is the change's part.

- **Which problems.** An entry's `fix` is not null where report-ai's
  `fixRefusal` says nothing of its problem: an error or a warning of the
  report's own whose place `changeRequest` shows -- never the data's, the
  QR-bill's or the e-invoice's, nor a language's, which a translation
  fills. `fixRefusal` is asked of each problem once a report
  (`change-fix.ts`'s `fixOffers`), not once a state, since it builds the
  request whole. `fix.text` is the word the button shows, "Fix";
  `fix.label` its name, the entry's label after "Ask a model to fix: ",
  so that two Fixes are told apart and the word shown is in the name; and
  `fix.available` is false while a run of either kind waits or a review
  is held, as the change's Ask.
- **`askFix(key)`** writes report-ai's `fixDescription` of the problem
  into the change's box, in place of what was typed, selects what the
  problem is about, shows the properties, where the part stands, and asks
  the change once, with what that request selects, the run holding the
  problem. It is refused as the change's Ask is, without a model, while
  a run waits or a review is held, and for a key no entry has or a
  problem report-ai offers no fix for, saying so in the live region and
  changing nothing.
- **The answer** is held as a change's, against the report as it stands:
  the problem followed into it by report-ai's `fixProblemIn` where it
  moved while the model answered, and the answer ended, "The problem is
  gone already", where it is gone. report-ai's `fixVerdict` judges every
  row that stands: rows that together leave the problem there, or give
  another, land no row, the status saying why and what reaches still
  said first; rows that fix it are reviewed as a change's, none accepted,
  and the status says, as rows are accepted, whether those accepted leave
  the problem gone, still there, or another in its place. One answer is
  asked for each Ask, and none again by itself.
- **Apply** is one `batch`, as a change's, labelled "Fix a problem as a
  model proposed" with the count, and the live region says the fix was
  applied. **Review again** reads the answer against the report as it
  stands and ends the fix where the problem is gone.

What it does not do: offer Fix in a problem's field, in the server or in
report-mcp; ask again where an answer does not fix the problem; and fix
the payment part's, the e-invoice's or a language's problems.

## What a builder renders

Both builders render the same accessible structure. The scenarios find
everything in it by role and accessible name, and nothing else, but for
the hidden file input Add image… opens, which has no role. Where this
list once left a choice open, the two builders made different ones, and
the review that compared them found each difference only by reading both;
so the choices are made here.

- **The editor's root:** a `region` named `editor.label`, with
  `data-report-part="editor"`, the workbench's `wb` class, `data-panel`
  set to the state's `panel`, and, while any pane is hidden, `data-hidden`
  set to the state's `hidden`, space-separated. Its children, in order:
  - a bar holding the report's title (`data-report-part="title"`), the
    switch between its languages while it declares more than one, and the
    toolbar;
  - the outline pane (`data-pane="outline"`): the palette, then the tree,
    with the place chooser floating over them;
  - the design view's pane (`data-pane="canvas"`, also `wb-canvas`), or,
    while the state's `view` is `'host'`, the host's view in its place;
  - the third column, whose `data-pane` is `diagnostics` while that is the
    panel and `properties` otherwise; its properties half and its problems
    half each carry their own `data-pane`;
  - a bar holding the live region.

  Each pane has the workbench's `wb-pane` class, and so do the bars, which
  stand in no pane: `report-builder.css` spans every child that is no pane
  across the columns, so on a narrow screen neither bar is hidden. A pane
  in `hidden` is not drawn at all; the third column is not drawn when both
  its halves are hidden, and says it is `diagnostics` when only its
  properties are.

- **A Hide in each side pane's header:** a button with the text
  `action.hide`, named `action.hidePane` with the pane's name (Hide
  Outline, Hide Properties, Hide Problems, as the toolbar names the panes),
  with `data-report-part="hide-pane"`. It dispatches `hidePanel` and puts
  focus on the design view, or the host's view standing in its place, which
  took the pane's room; the toolbar's button for the pane shows it again.
- **The host's view:** while `view` is `'host'`, a `section` in the design
  view's place with `data-pane="canvas"` and `data-report-part="view"`,
  named `hostView.name` (`aria-label`), `tabindex="-1"` so focus can land
  on it, and no workbench class: no rule of `report-builder.css` reaches
  what is in it, and of `workbench.css`'s only `.wb *`, which turns
  transitions off when motion is reduced and reaches every element under
  the root (0029). It holds what the host gave the builder and nothing of
  the builder's, drawn only while it stands there -- its own element, never
  the design view's pane turned into it -- and a key pressed in it is the
  host's. The host's view fills the box itself and scrolls inside itself;
  a host that names a view gives one, and one that gives none gets the
  named region, empty. When the host swaps the middle pane from under the
  keyboard -- its view placed or shown from outside, as a window crosses a
  width -- and the element the keyboard stood on went with it, focus goes
  to what stands in the middle now; anywhere else the keyboard stays.
- **The switch between languages:** while `languages.declared` holds more
  than one, a native `<select>` after the title, outside the toolbar,
  whose arrows it would take, named `language.label` (`aria-label`), with
  `data-report-part="language"`, an option per declared language, its
  value the tag and its text the label, the edited one selected; a change
  dispatches `setLanguage`. A report in its own language alone has none.
- **A toolbar:** `role="toolbar"` named `toolbar.label`, one tab stop, the
  arrow keys, Home and End moving between its buttons the way the page
  reads (→ is the previous tool under `dir="rtl"`); an arrow held with
  Ctrl, Alt or Cmd is left to the browser. It holds buttons named Undo,
  Redo, Move up, Move down, Indent, Outdent, Move to…, Duplicate, Delete,
  Zoom out, Zoom in and Actual size, with an `<output>` named Zoom showing
  `zoomLabel` (`aria-live="off"`, because the live region says it), and
  four buttons named after the panes -- Outline, Design view, Properties,
  Problems -- each dispatching `openPanel` and taking focus into its pane,
  which shows it again if it was hidden.
  A tool with nowhere to go (`can`, `history`) is `aria-disabled`, stays
  focusable, and is still sent, so the live region says why; Move to… with
  nothing but a table's column selected opens nothing.
- **The palette:** a group named `pane.palette`, with one button per entry
  named by its label. An entry with no component is `aria-disabled` and
  described by its `unavailable` sentence. Activating one starts a keyboard
  drag of its kind. Where `images.store` is true, one more button stands
  last in the group, named `images.add` by its text, with
  `data-report-part="palette-item"` and no `data-kind`: Add image…, which
  starts no drag. It is `aria-disabled` and described by
  `images.unavailable` while `can.addImage` is false, and `aria-busy="true"`
  while `images.adding` is set. Beside it stands an `<input type="file">`
  with `hidden` and `accept` set to `images.accept`, outside the
  accessibility tree, and never given focus. Activating the button
  dispatches `chooseImage` and, when that is ok, calls the input's
  `click()` at once, in the same activation, which opens the platform's
  chooser; awaiting anything first would lose the activation. On the
  input's `change`, the builder takes `files[0]` into a local first, then
  clears the input's `value` -- in a browser, clearing it empties `files`
  -- so that the same file can be chosen again, and hands the file to
  `addImage`. A chooser closed without a file does nothing. Focus stays on
  the button throughout.
- **The place chooser:** while `drag.via` is `'keyboard'`, a dialog named
  `drag.title`, floating over the outline pane, which `openPanel` shows. It
  holds a button per drop target named by its label, and a Cancel button.
  When the builder opens it, focus goes to the first place, or to Cancel
  when there is none, and the dialog is then described by `drag.nowhere`;
  a chooser the builder only draws -- the drag is the editor's, so one
  opened in another builder over the same editor outlives it -- leaves
  focus where it is. The place a button stands for is marked on the canvas
  while the button has focus. Choosing a place moves focus to the selected
  outline row; Cancel and Escape move it back to what opened the chooser,
  or, when another builder opened it, to the palette entry of what is
  being placed, else the selected outline row, else the tree.
- **The outline:** `role="tree"` named `pane.outline`, with a group per
  region named by its label. Each row is a `treeitem` named by its label,
  with `aria-level` set to depth + 1, `aria-posinset`, `aria-setsize` and
  `aria-selected`, described by its problem count and, when it overflows,
  by `canvas.overflow`. After the regions' groups, at the tree's top, a
  row for each of `outlineParts` -- the payment part -- at `aria-level` 1,
  its place among them its `aria-posinset` and `aria-setsize`, selected by
  focus or a click as a component's row is, dragged nowhere. One row is a
  tab stop -- the selected one, else the first. With no row in any region the tree is empty -- a tree owns rows,
  and a region's name with none under it is not one -- and is itself the
  tab stop, described by `outline.empty` in a paragraph beside it
  (`data-report-part="outline-empty"`). Focus and selection are one: focus
  moving to a row selects it, and every action that selects moves focus to
  its row. An action in the outline that leaves nothing selected -- an undo
  of an insert -- moves focus to the tree itself, never to a row, which
  would select itself and give the next Delete something nobody chose.
- **The properties:** a `form` named by `properties.heading`, one native
  control per field, labelled by the field's label, with the role
  `PROPERTY_ROLES` gives and `required` where the field is. A text field
  commits when it changes (on blur, or Enter in a single-line field), and
  Escape gives back what the report holds. Once committed, it shows what
  its field reads, so a value the editor takes as no edit -- a count
  emptied, which reads 1 -- gives way to it (0059). A refused value sets
  `aria-invalid="true"` and an `aria-describedby` pointing to the visible
  error. A field with a `note` has it drawn under it, after the error, in
  a paragraph with `data-report-part="property-note"`, and is described by
  both, the error first; a field `missing` has `data-missing="true"` on its
  row. While something is selected, a button named `properties.report`
  above the form selects nothing and takes focus to the first field: the
  way back to the report's own properties. The form draws the state's
  `rows`: a field by itself, or a group of them, a `group` named by its
  `label` (`aria-label`), with `data-report-part="property-group"`, its
  label drawn in a `span` hidden from the tree, its fields' rows, and its
  `actions`, each a button after them named by its label,
  `aria-disabled` where it is not `available` and still sent, which keeps
  the keyboard as its words change, Add to Remove and back -- unless its
  `then` says where the keyboard goes once the action is done, or the
  outcome's does, which wins, and which the builder follows once the
  change is drawn: the button at that index of the group with that key,
  or that group's first field (0044). An action with `text` shows it and
  is named by its `label` (`aria-label`); one with `pressed` says so,
  `aria-pressed`. A `setBaseline` button sends its action with
  `selected` added: the `selectionStart`, `selectionEnd` and `value` of
  its group's `input` or `textarea`, read from the element as it is
  pressed, the one thing a builder reads from the DOM to send; a group
  whose field is a `select` has no selection, and adds none (0061).
  Add QR-bill takes its own button away with the report's properties, and
  the keyboard goes to the first field, the bill's IBAN, as it does when a
  Remove takes its row. While nothing is selected and
  the report declares an image, a group named `images.heading` follows the
  fields in the form -- named for a screen reader, with no heading drawn --
  with one row per image of `images.assets`, `data-report-part="property"` and no
  `data-kind`: its label as text, not a `<label>`, and a Remove button whose
  text is `images.remove` and whose name is its `removeLabel`. A Remove
  whose image something draws is `aria-disabled` and described by its
  `inUse`, and still sends `removeImage`, so the live region says why. A
  Remove that removed its image takes its own button away, and focus goes
  to the first field, as the way back to the report's properties does; so
  does an undo or a redo that takes away the row the keyboard stood on --
  an image's add undone, its Remove redone -- which would otherwise leave
  the keyboard on the page.
- **The problems:** a `status` named `pane.problems` whose text is the
  name and, when there are any, their count ("Problems 2"), so a change in
  the count is announced; then a list named `pane.problems`, with one
  button per diagnostic named by its label and described by its message.
  Activating one selects what it is about and focuses that outline row.
  After it, while the entry's `fix` is not null, its Fix (0097): a button
  showing `fix.text`, named `fix.label` (`aria-label`), with
  `data-report-part="diagnostic-fix"`, described by the same message,
  `aria-disabled` where it is not `available` and still pressed through;
  it calls `askFix(key)`, no action. Where a run started, the keyboard
  goes to Copy where a turn is drawn, else to the change's Ask, which a
  turn arriving takes it on from to Copy, as 0095's Ask leaves it; a Fix
  refused keeps the keyboard, the live region saying why.
  Each entry is keyed by its `key`, so a problem listed before the one the
  keyboard is on leaves the keyboard on the problem it was on.
- **The canvas:** a region named `canvas.label`, one tab stop so a
  keyboard can scroll it, with the note that says it is not the PDF. Each
  box is an `img` named by its label; a click selects it and moves focus to
  its outline row. A box's `title` is what describes it beyond its name:
  `canvas.overflow` where it runs over, and its `missing` sentence, joined
  by ". ", and a box or the band with `missing` has `data-missing="true"`.
  While something is placed, each drop target is drawn as
  an `img` named by its label. A pointer reads its position from the
  sheet's padding edge, inside its border, as the targets are placed. A
  payment part's band is an `img` named by its label, after the boxes,
  with `data-report-part="payment-part"`, and its label drawn in it as a
  region's band draws its own (`region-label`); `data-selected` and a badge
  as a box's, and a click selects the bill and moves focus to its outline
  row.
- **A described change**, while `change` is not null and the properties
  are shown (0095): a `group` named `change.label` (`aria-label`), with
  `data-report-part="change"`, at the top of the properties pane's body,
  before a model's translation and the form. In it, in order:
  - the box: a `textarea` named by its `<label>`, `description.label`,
    with `data-report-part="change-describe"`, showing
    `description.value` and dispatching `editChangeDescription` as it is
    typed into;
  - Ask: a button showing `ask.label`, with
    `data-report-part="change-ask"`, `aria-disabled` where it is not
    `available` and still pressed through; it calls `askChange()`, no
    action;
  - Stop, while `busy`: a button showing `stop`, dispatching `stopChange`;
  - the part's own live region: a `p` with `role="status"`, named
    `change.label`, with `data-report-part="change-status"`, showing
    `status`, drawn while it is empty;
  - while `relay` is not null, the turn a person carries, drawn as a
    translation's is, below;
  - what a proposal never changes, while `reaching` holds a sentence: a
    list named `reachingLabel` (`aria-label`), with
    `data-report-part="change-reaching"`, a sentence an item, before the
    review;
  - the review, while `review` is not null: a `section` named
    `review.heading` (`aria-label`), with
    `data-report-part="change-review"`, its heading drawn in a `span`
    hidden from the tree; an ordered list, a row an item: its `step`, its
    `summary`, a list of its `changes` by their `text` and a list of its
    `warnings`, each drawn while it holds something, a toggle button
    showing `review.accept`, named `toggle` (`aria-label`),
    `aria-pressed` as `accepted`, dispatching `acceptChange` with the
    row's key and the other state, and, while `refused` is not null, a
    paragraph showing it, with `data-report-part="change-refused"`, which
    describes the toggle (`aria-describedby`). The focus moving to a
    toggle dispatches the row's `select` where it is not null, and
    nothing where it is, since what a row puts in is not in the report
    yet; a click gives it the focus before it accepts, as a translation's
    toggle. After the list, Accept all, Apply
    (`data-report-part="change-apply"`) and, while it is not null, Review
    again, each `aria-disabled` where it is not `available` and still
    sent;
  - the notes, while there are any: a list named `notesLabel`
    (`aria-label`), with `data-report-part="change-notes"`, after the
    review, a sentence an item;
  - Discard, while `discard` is not null.

  Where it differs from a translation's part: its rows are a list, not a
  table, since a step has no column in common with another, only lines
  of its own, and the list draws no number of its own, each row's step
  naming it as every sentence about it does; a refused toggle is
  described by why; a toggle's focus selects only what the state names;
  and the part holds the box the change is described in. The keyboard
  never drops from the part to the page: once the button it stood on
  there is gone -- Apply done, Stop as its run ends, Review again,
  Discard -- it goes to the first of the review's Apply, an Ask that is
  available and the box. So after Apply, which clears the box, it is in
  the box, for the next change; after Stop and Discard on Ask; after
  Review again on Apply. While the run still waits and the part is drawn
  it waits for what the run comes to, as a translation's part does.

- **A model's translation**, while `translation` is not null and the
  properties are shown (0086): a `group` named `translation.label`
  (`aria-label`), with `data-report-part="translation"`, at the top of the
  properties pane's body, before the form, so that a row's focus, which
  changes what is selected, moves nothing above it. In it, in order:
  - Ask, while `ask` is not null: a button showing its label, with
    `data-report-part="translation-ask"`, `aria-disabled` where it is not
    `available` and still pressed through; it calls `askTranslation()`,
    no action, and the keyboard stays on it while the run waits;
  - Stop, while `busy`: a button showing `stop`, dispatching
    `stopTranslation`;
  - the part's own live region: a `p` with `role="status"`, named
    `translation.label`, with `data-report-part="translation-status"`,
    showing `status`, drawn while it is empty, so that it is there before
    it speaks;
  - the review, while `review` is not null: a `section` named
    `review.heading` (`aria-label`), with
    `data-report-part="translation-review"`, its heading drawn in a `span`
    hidden from the tree; a table, its `columns` the column headers, in
    order, and a row each of `rows`: its `source` the row header, with
    `lang` the report's own locale, `where`, `text` with `lang` the
    language edited, and a toggle button showing `review.accept`, named
    `toggle` (`aria-label`), `aria-pressed` as `accepted`, dispatching
    `acceptTranslation` with the row's key and the other state. The focus
    moving to a toggle dispatches `select` of the row's `target`, or of
    nothing where it is null, the title being the report's own; a click on
    it gives it the focus before it accepts, which Safari and Firefox on
    macOS give no clicked button, so that it selects as a focus does and the
    keyboard stays on the toggle as the selection swaps the form, rather
    than follow the properties' hand-off into the new one.
    The `lang` of a source is the locale of the language the state marks
    `own`. After the table, Accept all, Apply
    (`data-report-part="translation-apply"`) and, while it is not null,
    Review again, each `aria-disabled` where it is not `available` and
    still sent;
  - the notes, while there are any: a list named `notesLabel`
    (`aria-label`), with `data-report-part="translation-notes"`, after the
    review, a sentence an item;
  - Discard, while `discard` is not null.

  While `relay` is not null, after the part's live region, the turn a
  person carries (0087): a `section` named `relay.heading` (`aria-label`),
  with `data-report-part="relay"`, its heading drawn in a `span` hidden
  from the tree; then a paragraph each of `attempt`, `guide` and `leaves`;
  the request box, a read-only `textarea` named by its `<label>`,
  `request.label`, showing `request.value`, with
  `data-report-part="relay-request"`; Copy, a button showing `copy.label`,
  with `data-report-part="relay-copy"`, described (`aria-describedby`) by
  the `attempt` and the `guide` paragraphs; on a retry a button showing
  `copyAll.label`; while `chat` is not null, a link showing `chat.label` to
  `chat.href`, `target="_blank"` and `rel="noopener noreferrer"`; the
  answer box, a `textarea` named by its `<label>`, `answer.label`, with
  `data-report-part="relay-answer"`, dispatching `editRelayAnswer` as it
  is typed into; Check this answer, `aria-disabled` where `check` is not
  available, dispatching `answerRelay`; while `anyway` is not null, a
  button dispatching `answerRelay` with `anyway`; and the turn's own live
  region, a `p` with `role="status"`, named `relay.heading`, with
  `data-report-part="relay-status"`, drawn while it is empty. Copy writes
  `copy.text`, or `copyAll.text`, to the clipboard and dispatches
  `copyRelay` with it and whether the browser let it; refused, the builder
  selects the request box's text once it shows it. A turn the part has not
  drawn takes the keyboard to Copy; one the part finds when it is drawn,
  or drew before another language hid it, leaves the keyboard where it is
  (formancy.ai 0163): a builder keeps the last `turn` it drew across a gap
  with none, and asks `relayTurnArrived(last, turn)`, the one rule. A
  builder that draws the region while no turn waits draws it `hidden`,
  with no name and no hook. It sends nothing anywhere.

  The keyboard never drops from the part to the page: once the button it
  stood on there is gone -- Apply done, Stop as its run ends, whether a
  person pressed it or the model answered, Review again, Discard, a row
  taken by an undo -- it goes to the first of the review's Apply, Ask, the
  language switch and the properties' first field, the first of their
  form's. So after Apply it is on Ask, which asks for the rest, where words
  remain, and on the switch where none do; after Stop on Ask; after Review
  again on Apply. While the run still waits and the part is drawn --
  an answer checked, its turn gone and its review not drawn yet -- it waits
  for what the run comes to: Apply, or the next turn's Copy.

- **A live region** (`role="status"`, unnamed) showing `status.text`, each
  announcement a new element.

**A name the builder gives is in the editor's words**, as `aria-label`:
the region, the toolbar, a region's group, the form, the problems' count
and list, the place chooser, the canvas, a described change, its live
region, its two lists and its review, and a model's translation, its
live region and its review. Never `aria-labelledby` after
text on the page: Chromium puts a stylesheet's `text-transform` into a name
it takes from text, and `report-builder.css` draws a region's label in
capitals, so a group named after its label was "BODY" in Chromium where the
other builder's was "Body". Where the same words are drawn inside what
they name, as a region's label is in its group, they are hidden from the
tree, which would read them a second time. A control named by its own text
-- a button, a row, an option -- and a field named by its `<label>` are
named as HTML names them.

Every piece carries a `data-report-part` from `REPORT_PARTS`, and its
states use `REPORT_ATTRIBUTES`; a badge's colour is the row's or box's
`severity`. Geometry (left, top, width, height in pixels) is set inline
from the state.

## The scenarios

`BUILDER_SCENARIOS` lists what each native builder must do, as data. Each
scenario has a report to open, a language, and steps:
`{ do: 'press', key: 'Delete' }`, `{ do: 'click', role: 'treeitem', name: 'Introduction' }`,
`{ expect: 'focused', role, name }`, `{ expect: 'described', role, name, text }`,
`{ expect: 'document', check }`. The
scenarios insert a text by keyboard, select in the outline and walk it
with every arrow, select a row by focusing it, edit the title, go back to
the report's properties from a selection, refuse an invalid property with
its error visible, move by keyboard, delete with focus moving on,
duplicate, undo and redo, follow a diagnostic to its component, count the
problems as they change, press a tool with nothing to do, zoom, choose
a style, set part of a text below the line from the keyboard -- the digit
of H2O selected in its field and lowered, the keyboard following it to the
run that holds it, undone and redone, and set back on the line by its
pressed button, the runs joined again -- raise a bound run whole, open a report with a payment part, whose band is drawn and
which an edit, and a page refused for it, leave whole, select the QR-bill
by its band and edit it field by field -- an IBAN with a wrong check digit
refused on its field, one typed, its debtor added from SIX's example,
renamed, removed and brought back by Ctrl+Z -- add a QR-bill to a report
without one, follow its warning, delete it from its row and bring it back,
add one and make it pay a QR-IBAN, its QR reference taken with the IBAN
and then typed, select a report's e-invoice from its row and edit its
buyer and a rate, a code and a rate EN 16931 refuses refused on their
fields, add, move and remove a VAT category, the keyboard following it,
change the account an e-invoice shares with its QR-bill and its EPC code
from either code, an account the bill cannot pay refused, delete the
e-invoice and bring it back, refuse an XRechnung's Leitweg-ID and its
buyer's reference where they are typed, and insert an EPC payment code by keyboard, its IBAN refused on its field
when its check digits are wrong, and its BIC added by typing it and
removed by emptying it. Three are about a table's group: the rows its
header is kept with typed, a count out of range refused on its field,
written back as 1 and undone; a count given back as it reads changing
nothing, Undo then having nothing to undo; and no such count on a table
without a group (0059). Two are about what page 1 prints at its top
(0060): page 1 given a header of its own from the report's properties,
its group in the outline once it is there, a text put in it by the place
chooser and drawn in the design view, undone and redone, and the page
header chosen again, the group and the text going with it, and undone;
and a page number moved by keyboard, offered the page header and never
page 1's own. One is about a report's languages: a language
added by its tag, the report's own refused on the field, its words
missing as problems that name it, the bar's switch choosing it, a box
described as missing, a text's word written in it from its field, which
says where it stands, and seen in the design view, the report's own words
back with the switch, and the word undone. Those of
`scenario-signing-places.ts` are about a signing place (0094): one
inserted by keyboard where the place chooser offers no page region, and
undone; a role typed and one that is no field key refused on its field;
Date chosen, the palette's word following it and a caption a person
wrote kept; a side under the least refused on Height; a caption's words
typed and its field bound to the inspector; three edits undone and
redone; a signature and its date selected from their rows and boxes; a
caption written in French; and Signing place saying why a report that
carries an e-invoice, or holds every place it may, takes no more. Six are about a host's view: it takes the design view's place with
the outline and the properties beside it, and the toolbar's Design view
gives the place back; a key pressed in it is the host's; a side pane
hidden beside it gives it the room and the keyboard; placed beside the
builder it leaves the design view where it is; the keyboard goes with the
middle pane when the host moves its view, and stays anywhere else; and the
zoom says it is the design view's while the host's view stands in its
place. Their editor is made with
the scenario's `host`, the runner gives the builder one button as the
host's view, and a `host` step dispatches what the host's own control
would. Others are about images: a PNG added, its add undone with the
keyboard on its Remove and the keyboard then on the first field, redone,
inserted with Image and both undone; a GIF named as a PNG refused; an SVG
added as cleaned; the host's refusal shown; an image nothing draws removed
while one something draws stays, and removed again by a redo pressed on
its Remove; and no Add image… where the host keeps none. Their editor is made
with the store `scenarioStore` gives the scenario (`store`), which keeps
each image or refuses each, and records what it kept for a `kept`
expectation. A query may say `pressed`, which finds a button only in that
state. A `selectText` step selects characters of a field with its own
`setSelectionRange`: a DOM write, which each runner's header names, since
neither jsdom runner's keyboard extends a selection with Shift and an
arrow -- user-event's leaves Shift unimplemented, and the Angular runner
fires keys alone -- so no test presses Shift with the arrows (0061). An
`upload` step clicks Add image… and hands the scenario's
file to the input beside it -- the one element a runner finds by reading
the DOM, since a hidden input has no role -- with no filter of `accept` in
the way, and fails when the editor never took the file. The files are
bytes in the package: `SCENARIO_PNG`, a 2 × 1 PNG whose digest is pinned as
`SCENARIO_PNG_DIGEST`, taken by `node:crypto`, so the first scenario holds
`assetDigest` to it; a GIF; and an SVG.

Those about a model's translation (0086) each have, but for the last, the
scenario's `model`, a script that answers each turn it is asked with the next of its
`answers` and holds a turn asked past them, so that a run waits and Stop
can be pressed: French asked for, its review held, a row's focus selecting
where its word stands, two words accepted, by Enter and by a click,
applied as one step, the problems counting two fewer, the keyboard on Ask,
and both undone at once; an expression the model wrote that does not
compile refused in the notes beside the rows, with the compiler's own
sentence, and offered in none; a model that declines saying why, and a run asked again, waiting
with Stop, stopped, and asking nothing more; and a word a person wrote
while the review was held, Apply refused for it, Review again leaving it
out with every row that stays still accepted, the keyboard on Apply, and
Apply then writing the model's words beside the person's, the keyboard on
the language switch, French lacking nothing; and a review held once Apply
was refused, as the scenario ends, with its rows, its notes, Review again
and Discard, so that axe audits a held review in each language. The two
whose model writes an expression the compiler refuses open the report
`STAGE_REPORT_ID` names, which a test finds them by. The last carries
the turn by hand (0087), its model a relay, `{ relay: true, chat }`: French
asked for, the keyboard on Copy, described by which turn it is, the
request read from its box, what leaves said, the chat's link, a paste with
no object and Use it anyway offered until it is edited, the answer pasted
with `fill` -- which a runner types as a person does, a brace or a
bracket as itself -- Check this answer, the review, Apply and Undo; it
waits after each step until no run waits, or one waits on a turn for the
steps to carry. A runner makes their editor
with the model `scenarioModel` gives the scenario, and after each step
waits until no run of either kind waits, or one waits on a turn the
model holds (`ScenarioScript.settled`).

Those of `scenario-change.ts` are about a described change (0095), each
with the scenario's `model`: a change described in the box and asked
for, what it never changes said above the rows, a row's focus selecting
the spacer it changes, three steps accepted, by Enter and by clicks,
applied as one step, the editor saying so, the keyboard in the box,
emptied for the next change, and undone; a step refused its toggle for
the step it stands on, in report-core's sentence, said live and
describing the toggle, a step left out taking the one on it, and the
review discarded, the keyboard on Ask and the box keeping the words; a
model that declines saying why, and a run asked again, stopped and
asking nothing more; a review made stale by the person's own edit,
Apply refused, and an undo making it current again; the turn carried by
hand through a relay, the request read from its box holding what was
selected; and a review held as the scenario ends, with what never
changes, a step refused into the notes, a refused toggle, what French
would lack, Review again and Discard, so that axe audits it in each
language. The last opens the report `CHANGE_REPORT_ID` names, which a
test finds it by.

Those of `scenario-fix.ts` are about a problem's fix (0097), each with
the scenario's `model`: a condition typed broken, listed with Fix, a
parameter no longer read listed without one, Fix pressed with another
component selected, the box holding report-ai's description, the
introduction selected and the keyboard on Ask, the status saying every
step leaves the problem gone and then the accepted one, applied as one
step, the Fix gone, the editor saying so, and undone, the Fix back; an
answer that leaves the problem there said, with no row; a QR-bill that
pays SIX's example account listed with no Fix; Fix pressed while a
translation waits refused in the translation's sentence, the keyboard
on the Fix and the box empty; and the fix's turn carried by hand, Fix
taking the keyboard to Copy and the request holding the problem's
sentence. Those that open the scenario's report open the one
`FIX_REPORT_ID` names, which a test finds them by.

Two are about a report's several tables ([0062](../../docs/decisions/0062-a-report-holds-several-tables-over-its-detail-rows-each-printing-and-totalling-the-rows-its-condition-selects.md)), over an
order's lines of their own: a second table inserted into the summary by
keyboard through the place chooser, given the condition that selects its
rows, and both undone; and a table duplicated, its copy given a
condition, and the problems then warning of the total of every row the
copy kept.

Each framework's test runs every scenario with Testing Library, and fails
when one is skipped. The scenarios use every kind of step, so each runner
has to implement every kind. `builderScenarios(locale)` gives the same list
in German and French. The names come from the catalogue and from the
scenario report's own text.

Here the scenarios run against the model alone, through a headless reading
of the contract above. That shows every name they look for is one the
state gives. Focus, roles and what is visible are for the framework runs to
show.

Where the scenarios stop, the two builders' whole accessible trees are
compared with each other, in the Studio
([0012](../../docs/decisions/0012-the-builders-are-native-and-share-one-session.md)):
side by side over one editor in jsdom, in all three languages, at each
state of a walk by the editor's own actions, page 1 given a header of its
own among them, which no starter has, and a model's translation asked for
through a relay as the Studio's own editors ask theirs, its turn waiting,
a copy of it refused and a paste with no object, held for review, refused
once the report moved and applied (`apps/studio/src/parity.test.tsx`);
and in Chromium, in the Studio's browser gate, for every starter at each
state the same steps bring each builder to, as Playwright's snapshot and
as Chromium's own tree read them (`apps/studio/scripts/gate-parity.mjs`).
A difference either finds is fixed in the builder that is wrong, or made a
rule here; those it found are the naming rule above and the problems' key.

## The stylesheet

`@formancy/report-builder-core/report-builder.css` dresses what is specific
to reports: the bars above and below the panes, the sheet, its region
bands and a payment part's band, rulers, the selection, drop indicators,
outline rows, badges, an unavailable tool, property rows and groups, a
run's button while it is pressed, a model's translation -- the part, its
review's table, a row's toggle while it is accepted, drawn as a run's
pressed button is, and the notes -- the problems list, the grid without the
panes the person hid, and the one-pane layout on a narrow screen. The host imports `@formancy/themes`'
`workbench.css` first. It dresses nothing in a host's view, which is the
host's.

It is one entry, the export's name, which imports its rules from
`styles/` beside it, a file per reason to change -- the editor's frame, the
outline, the design view, placing, the properties, a described change, a
model's translation and the problems -- in
the order they cascade in; the package publishes them. A bundler inlines
them, as Vite, esbuild and the Angular CLI do; a page that links the entry
as it stands asks the browser for each file beside it.

The stylesheet takes colour only from the workbench's `--wb-*` variables,
with no colour literal and no fallback. A Studio recolours the editor by
setting those variables, never by overriding a rule. It selects by
`data-report-part`, the `data-*` states and the tree's own ARIA, never by a
framework's class. Its test reads the entry with its imports resolved,
and fails on a part it does not import, or one it imports that is not
there, and on:

- a colour literal;
- a variable the workbench does not define;
- a part or an attribute the builders do not render;
- any class other than the workbench's;
- a rule that dresses a region's band and not a payment part's, which is
  drawn as one;
- a rule that dresses a selected box, or a box's badge, and not the
  payment part's band, which a click selects as it does a box;
- an unavailable tool drawn otherwise than a group's button or a model's
  translation's, hovered or not, and an accepted row's toggle drawn
  otherwise than a run's pressed button.

A word not written yet in the language edited is marked on its box and its
band along their start, as an overflow is along its end, and on its
field's control, dashed, in the colour of the error a render in that
language is refused for (0063).

## The editor's words

Every label a builder shows is in the catalogue, in English, Swiss German
and Swiss French, a file for each (`src/text-en.ts`, `src/text-de-ch.ts`,
`src/text-fr-ch.ts`), what the editor says of a model's translation and
of a described change each in a file of its own for each
(`src/text-model-*.ts`, `src/text-change-*.ts`), spread into it, that
`src/text.ts` puts together:
`editorText(locale)` fills one, and `formatZoom` writes a
percentage as the language does, by Intl, as the share a QR code's level
restores is written. A test fails when the three languages differ in their
messages or placeholders.

The session keeps each step's label as an English sentence ("Delete
Spacer"), which any reader of the session can show: a host's toolbar, a
history view, a proposal's review. Every editor this copy of the package
made also remembers which step each such sentence stands for, and says it
in its own language, so two editors in two languages each read their own.
A copy of the package loaded twice shares no such memory, and each shows
the other's steps in English.

## What it does not do

- **The canvas is not the PDF.** It is a design-mode approximation for
  selecting and placing. A text's height comes from a rule of thumb
  (average character width, 10 pt when no style sets a size). A table is
  drawn as one row of each kind it has. A QR code and an EPC payment code
  are drawn as the square each prints, with no modules in it, and no frame
  or caption. A run set below or above the line is labelled on it, "H2O",
  as every text is labelled with what it says, and nothing in either
  builder foresees a run the renderer would refuse to set alone on a line
  ([0061](../../docs/decisions/0061-a-paragraphs-run-may-be-set-below-or-above-the-line-in-any-character-its-face-draws-and-prints-only-beside-a-run-on-the-line.md)). Every region is one flow on one
  sheet, without pagination. The renderer measures text and lays out
  pages, and the PDF preview shows what prints.
- **A payment part's texts are edited, not its slip drawn.** The editor
  opens a report with one, keeps it whole through every edit but its own
  and undo, and refuses a page it cannot be printed on, Letter, landscape
  or a top margin past the slip's top, with report-spec's reason on the
  field. A page header, or the instruction to separate above the slip,
  reaching into it is refused only when the report renders, since only a
  render measures them. The design view shows where its slip prints and
  draws nothing of the slip, which the PDF preview shows. Its fields edit
  its texts run by run, as a payment code's, and nothing else: a debtor
  bound to the data, removed and added again, comes back as SIX's example
  in literal text, bound again only by undo. Nothing confirms a changed
  IBAN: report-spec's rules refuse one of the wrong country, length or
  check digits, SIX's examples are warned of, and a valid account of
  someone else's is taken. In a report with an e-invoice the bill's IBAN
  is the e-invoice's account, and typed into either it changes both, with
  every EPC QR code's ([0039](../../docs/decisions/0039-a-person-selects-a-reports-qr-bill-and-edits-it-field-by-field-in-either-builder.md), [0044](../../docs/decisions/0044-a-person-edits-a-reports-e-invoice-in-either-builder-one-term-a-field-in-groups.md)).
- **An e-invoice is edited, never made.** Nothing adds one: a report
  becomes an e-invoice through the host, a paste or a starter. What a
  person adds to one -- a contact, payment instructions, an exempt or
  reverse-charged category -- holds the editor's placeholders, which reach
  nobody and are written into the XML until they are replaced, and nothing
  warns of them. The shared account changes no BIC, so an EPC QR code
  whose BIC is of another country refuses the new account until its BIC is
  changed or emptied; and where one place reads its account from the
  data, each field writes its own, so where two others are written beside
  it, one changed alone is refused until they are bound alike or the
  third is written. What a template prints beside the totals in its own
  words is not changed with the e-invoice's rate or account, and what it
  prints of the parties, the dates and the bank is held to nothing: an
  edit of the e-invoice's seller, issue date or BIC is accepted with no
  warning where the page names them in its own text ([0044](../../docs/decisions/0044-a-person-edits-a-reports-e-invoice-in-either-builder-one-term-a-field-in-groups.md)).
- **Not every property is editable yet.** These need editors of their own,
  and have none:
  - a table's sort, its group but for the rows its header is kept with
    (0059), its group and total rows, and its footer cells: a further
    table is given its columns and its condition in a builder, and its
    order, its group and its totals, `over: 'table'` among them, in the
    report's JSON or by a host. A duplicate keeps its
    table's total rows, and one that prints a total over the report, of
    every detail row, report-core warns of as `total-of-every-row` once the
    copy is given a condition ([0062](../../docs/decisions/0062-a-report-holds-several-tables-over-its-detail-rows-each-printing-and-totalling-the-rows-its-condition-selects.md));
  - conditional style rules (`styleWhen`);
  - value formats;
  - adding or removing a run in a text, a QR code's content or an EPC
    payment code's text, a text of several runs or a bound one included
    (only an optional text that is absent or one literal run is added by
    typing it and removed by emptying it, and only the runs a press of a
    run's Subscript or Superscript splits off and joins again), or a
    column in a columns block or a table (a table column can be duplicated
    and deleted);
  - declarations: styles, datasets, parameters, aggregates, and of assets
    all but an image a person adds and the removal of one nothing draws.

  Each of these is a report-core command already. What is missing is the
  property kind to edit it.

- **The validator's and the diagnostics' sentences are English.**
  report-spec and report-core word them; a translation keyed by their codes
  is a later step. The one the editor words itself is a length too large
  for the page. The editor's own words are in all three languages. So an
  EPC payment code's square refused as too small for its frame is said in
  points, as report-spec says it, in a field edited in millimetres.
- **A layout's overflow is flagged, not judged.** A box wider than its column
  is marked, and whether the renderer clips, scales or refuses it is the
  renderer's to say.
- **Two diagnostics about the report as a whole share a name.** An empty
  body and an unused style are both "Warning: Report"; their descriptions
  differ.
- **No measured cost.** Starting a drag asks `validLocations` (one validation
  per place), and every committed edit diagnoses the report again. Neither
  is measured; R04 brings the benchmark.

Source-available, not open source: see [`LICENSE.md`](../../LICENSE.md).
