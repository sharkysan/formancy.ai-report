# 0094 — A person adds a signing place in either builder and edits its signer, its mark, its box and its caption, one field each; the palette offers it wherever the validator takes one and says why where it takes none; every edit is report-core's `updateComponent`

- **Status:** accepted, on the owner's "resume" of 13 December 2026 to; extended by [0118](0118-a-texts-words-and-the-values-among-them-are-typed-as-one-sentence-a-value-one-character-of-it.md), which makes the caption one field, its value among its words
  the proposal of nine recommendations, which takes every one of them:
  each is the owner's decision, under *Decided at the build*. Proposed
  on the owner's "ok" of 12 December 2026 to the proposal "let people add
  signing places in the designers. It's now the only component the
  palette still hides. The engine already draws signing places, and the
  Docusign and Documenso writers already use them, but today a person
  can only get one into a report by editing its file.", and committed
  before it was built; the text below is what was built. It extends
  [0071](0071-a-report-marks-where-each-signer-signs-and-dates-and-the-renderer-says-where-each-place-landed-on-the-pdf-it-drew.md),
  whose palette withholds a place "until both builders edit its signer,
  its mark, its box and its caption" and whose accepted recommendation
  gives builder editing a record of its own;
  [0093](0093-a-person-adds-a-chart-in-either-builder-and-edits-every-property-it-has-one-field-each-its-series-and-its-colours-lists.md),
  whose *Signing places stay withheld* it ends and whose shapes it takes;
  and [0012](0012-the-builders-are-native-and-share-one-session.md),
  whose scenarios both builders run. Its caption's fields are
  [0061](0061-a-paragraphs-run-may-be-set-below-or-above-the-line-in-any-character-its-face-draws-and-prints-only-beside-a-run-on-the-line.md)'s
  runs and
  [0063](0063-a-reports-own-words-are-written-in-each-language-it-declares-and-a-render-names-the-one-it-prints-in.md)'s
  words, applied to a place. Its emptied caption, a cost below, is
  refused by [0100](0100-a-signing-places-caption-prints-words-and-one-of-white-space-alone-is-refused-where-it-is-written-and-where-a-final-render-reads-it-so.md),
  on its field in the validator's sentence, and the name by its mark and
  its role alone, for a caption that printed nothing, removed, since it
  names no place a session holds.
- **Date:** 2026-12-12
- **Deciders:** Daniel Bacher
- **Verified by:** each case below was written before the build ran it
  and watched failing on 13 December 2026, under Node 24.21 on Windows
  11, by putting back, one at a time, what it holds, and running the
  suites with `--maxWorkers=1`:
  - **The fields.** report-builder-core's
    `src/signing-place-fields.test.ts`: a field for every property of
    `SigningPlaceComponent` but its id, by a table over its keys that
    does not compile without one, in the order Signer's role, Mark,
    Width (mm), Height (mm) and a field a caption's run; Mark offering
    `SIGNING_MARKS`; a caption's field or parameter a choice of exactly
    the header's fields but its image and the report's parameters, and
    its runs with no Subscript or Superscript; a role, a width and a
    caption's text and binding each one step; Date chosen for the
    palette's place writing the date's word in the report's language in
    the same step, said, undone whole, and Signature bringing its word
    back; a caption a person wrote, one that reads a field, another
    language's word, and the palette's word where a language the report
    declares has written its own for it kept; a role that is no field
    key, a side under `MIN_SIGNING_PLACE` and a width past the printable
    area, said in millimetres, refused on the field typed in, each
    sentence the validator's own for that place, the place unchanged;
    and, in a language the report declares, a caption's literal run its
    translation's field, written as the translation alone, the role, the
    mark, the box and the bound run the same fields as in the report's
    own, and a width and a mark written there the place's own.
    `src/properties.test.ts` lists a place's fields by their keys.
    Watched failing: with `KIND_FIELDS.signingPlace` giving no field,
    seven of the file's eight cases as first built, the keys' case and 21
    scenario cases; with the mark never bringing the word, the case that
    brings it and the third scenario in each language; with the mark
    bringing it over any caption, the case that keeps one; with the
    caption's runs standing in a code, the language case and the eighth
    scenario; and with a Subscript on each caption run, the case that
    says there is none. After the review, on the same day: with the word
    brought wherever the report's own caption is the palette's, as first
    built, the case of a declared language's word for it; with Mark
    withheld in another language, that case and the language case; with
    a refused field showing the refusal's last error, and then the
    refusal's own sentence, the refusals' case; and with each caption
    run a group with Subscript and Superscript, the case of a caption of
    a literal run and a field.
  - **The palette.** `src/palette.test.ts`: every kind the format has
    offered, in its order, Unterschriftsstelle among them; a signing
    place inserted and dragged; its default 180 by 36 points, captioned
    in the report's language and signing for `signer` in a report with
    no place; its role the role of the report's last place, one inside a
    keep-together block after it among them; Signing place unavailable,
    its sentence said, and an insert and a drag refused as `unavailable`
    with it, in a report that carries an e-invoice and in one that holds
    `MAX_SIGNING_PLACES`, the first inside a section, the bound in the
    sentence derived; and both reasons held to the validator:
    report-core's `validLocations` of the default empty in each such
    report and not empty once the e-invoice is taken away or a place
    removed. `src/targets.test.ts`: the place chooser's places for a
    signing place are `validLocations`' for its default, in the report
    header, the body and the summary and inside a section, and none in a
    page region of a report that has page 1's own header.
    `src/outline.test.ts`: a place's row named by its mark, its role and
    its caption in three languages, again once its mark and its role
    change, and by its mark and its role where its caption prints
    nothing. Watched failing: with the place filtered out of the palette
    again, 18 cases of the four files; with the default taking the first
    place's role, the role's case; with the e-invoice's reason gone, its
    case and the ninth scenario in each language; with the places
    counted at the body's top level alone, the bound's case and the
    tenth scenario; with a drag starting at the bound, after the review,
    the bound's case; with a page header offered to a place, the targets'
    case and the first scenario; and with 0071's "kind: caption" name,
    the three outline cases and 24 scenario cases.
  - **The scenarios.** `src/scenario-signing-places.ts`'s ten, run by the
    core against the model in three languages (`src/scenarios.test.ts`),
    and by React's `src/scenarios.test.tsx` and Angular's
    `src/scenarios.test.ts`, with axe over the end of each.
  - **The Studio.** `apps/studio/src/parity.test.tsx` places a signing
    place in every starter but the e-invoices, whose entry it finds no
    place for, and holds that it did; it compares the two builders' trees
    with the place it placed selected, a role refused on its field, Date
    chosen and its word following, a side under the least refused and
    the mark undone, each state compared only once the editor holds it,
    as a chart's are. The browser gate's
    `gate-signing-place.mjs`, with Final on in each builder, edits the
    flat handover's date place, its caption and then its width, and
    inserts a place by the keyboard into the order confirmation, and
    holds each final Download PDF to the corpus's `verify`, whose
    `placesDrawn` finds every place by its rule and its caption, and the
    note in Download Word's place to the Word writer's refusal under
    Node. `test:pictures` walks the pictures retaken. Watched failing:
    with the palette withholding the place again, the parity cases of
    the order confirmation and the e-invoice, in English, on the place
    it did not make and the reason it did not find; and the gate's
    place checks, run alone against a Studio built so while the gate's
    Node side read the branch's builder-core, stopped at the palette's
    Signing place in each builder, and, against a Studio whose Width
    wrote the height, failed on the widened box's rule in each. After
    the review: the walk, with Date bringing no word, on the place's
    Date in the order confirmation, and with its Add series refused, on
    the chart's series in the sales report; report-builder-core's
    `src/css.test.ts`, with a container's label on no ground of its
    own, on its case of that ground. After CI: the drag as first built,
    run alone in Angular at 320 by 820 pixels with Verdana set on every
    element for Linux's wider fallback, pressing a header as on CI; the
    drag as it is now, there, inserting the entry, and at 320 by 800
    saying that a pointer cannot reach both ends and dragging nothing
    (*The palette a row longer*, below).
  - **The pages.** Nothing new: no page names a signing place (*The
    product pages*, below).

## Context

A signing place is in the format (0071): `{ kind: 'signingPlace', id,
signer, mark, width, height, caption }`, with a style and a condition as
any component has. The runtime resolves it and names its signer in a
final render alone; the renderer draws it as one unbreakable stack, its
room, a rule along its foot and its caption under the rule, and
`renderPdfWithPlaces` says where each landed. The two writers of
`@formancy/report-signing` write a final render's places as what a
signing service takes: one signer for each role a place names, and a
tab or a field for each place by its mark, keyed by its id
([0072](0072-a-final-render-and-the-places-it-reports-are-written-as-an-envelope-definition-for-a-signing-service-which-the-host-sends-with-its-own-account.md),
[0091](0091-a-final-render-and-the-places-it-reports-are-also-written-as-the-payload-of-a-self-hosted-signing-services-envelope-which-the-host-uploads-with-the-pdf.md)).
The Word writer refuses a place, naming it
([0068](0068-a-report-is-written-as-a-word-file-by-a-writer-of-its-own-and-what-belongs-to-its-pdf-is-refused.md),
as 0071 extends it). The flat handover starter holds two, for the
owner, a signature and its date side by side in a columns block
([0073](0073-a-flats-handover-is-a-starter-generated-from-a-formancy-form-and-finished-by-commands-its-defects-by-room-its-photos-its-signature-and-a-place-for-the-owner-to-sign.md)).

**In the builders a place is shown and not made.** The palette withholds
it: `NOT_OFFERED` in builder-core's `palette.ts` holds the signing place
alone since 0093. The design view draws it as one box, its room, its
rule and its caption; the outline names it by its kind and its caption,
"Signing place: Signed for [Customer]". A person can select it, move it,
duplicate it and delete it, and edit its style and its condition, and
nothing of its own. Its default is written and held to the validator:
role `signer`, mark `signature`, 180 by 36 points or the printable area
where that is smaller, and a caption of one literal run, the report's
language's word for a signature (`default.signingCaption`).

**What the format holds a place to**, which the builders read and do not
state again:
- its `signer` a field key, report-spec's `isFieldKey`, refused as
  `invalid-id`; its `mark` one of `SIGNING_MARKS`;
- each side of its box at least `MIN_SIGNING_PLACE`, refused as
  `out-of-range`, and the box held to the page as a rectangle's is;
- its caption at least one run (`too-few`), each of `CAPTION_RUNS` --
  literal text, a field of the header, a parameter -- and none set below
  or above the line (`misplaced-baseline`);
- a place in the page header, the page footer or page 1's own header
  `misplaced-signing-place`; every place of a report that carries an
  e-invoice `signing-place-in-e-invoice`; and each place past
  `MAX_SIGNING_PLACES`, counted through containers, `too-many`.

**What a host relies on.** A role is a key the host maps to a person:
both writers take their signers keyed by role, and refuse a role no
signer is given for and a signer given for no role
(`unmatched-role`). A place's id labels its tab. A mark decides whether
the signer signs or dates there. The builders will write all three.

**What there is to build on.**
- **0093's shapes.** A table over a component's properties, each field
  one `updateComponent` through `propertyChange` (`chart-fields.ts`'s
  `CHART_PROPERTIES`); a refused edit's sentence on the field typed in
  (`refusalMessage`); a core diagnostic on the field whose key or
  `diagnosed` pointer it stands at; and a field whose `change` brings a
  second property with it in the same step and says so, as choosing
  Average brings a rounding (`status.roundingBrought`).
- **Runs edited in place.** A text's runs are a field each
  (`run-fields.ts`): literal text typed, a field or a parameter chosen
  among what the run may read where it stands. No builder adds a run to a
  text, removes one or changes its kind: "is part of the text: it is
  edited in its field, never added or removed" (`status.notOptionalRun`).
- **The place chooser is the validator's.** The drop targets are
  report-core's `validLocations`, every place where an insert gives a
  report the validator takes (`targets.ts`), so a page region is never
  offered to a place, and a report that can take a component nowhere
  says "Nowhere in this report can take …" in the chooser.
- **A word's field in another language** (0063), `wordField`, for the
  caption's literal words.
- **Every control a place needs exists**: a text, a choice, a length, a
  binding. Neither builder needs a new one.

## Decision

**Both palettes offer Signing place, and a person edits every property a
place has, one field each, in the properties pane.** builder-core's new
`signing-place-fields.ts` holds the fields, a table over
`SigningPlaceComponent`'s properties, as `chart-fields.ts` is over a
chart's; the builders draw them as they draw every field and change
nothing of their own. `NOT_OFFERED` goes with its last kind, as its
comment says it would: the palette offers every kind the format has.

### What a person edits

In the order the pane shows them; every edit is
`updateComponent(report, id, 'signingPlace', patch)`.

| Property | Field | How it writes |
| --- | --- | --- |
| `signer` | **Signer's role**: a text, required, the same field in every language | the role as typed; one that is no field key is refused (below) |
| `mark` | **Mark**: a choice of Signature and Date, `SIGNING_MARKS` | the mark; a caption still at the palette's word for the old mark is brought with it (below) |
| `width`, `height` | **Width (mm)**, **Height (mm)**: lengths, required, as a rectangle's | points |
| `caption` | **Caption**: a field a run, in place, as a paragraph's runs are, without their Subscript and Superscript (below) | the run's text, or its binding |

What is not a field: `id`, which a host's tab is labelled by and which
`updateComponent` never changes, and `kind`. Style and condition stay
the fields every component has.

### The caption

**Run by run, in place, as every text's runs are.** The caption's runs
are a paragraph's, narrowed to `CAPTION_RUNS`, so they take
`run-fields.ts`'s `runField` where words stand:
- **A literal run** is its text, a box of several lines as a
  paragraph's run is.
- **A field or a parameter** is a choice of what may be read where no
  detail row is current -- the header's fields that are no image, and
  the report's parameters -- which is exactly what the validator takes
  in a caption; rebound, the run keeps its format.
- **An expression, a total or a page counter** never stands in a
  caption, which the validator refuses, so no field is made for one.
- **No Subscript or Superscript**: a caption prints on the line under
  its rule, and a run set off it is `misplaced-baseline` (0061).
- **No run is added, removed or changed in kind**, as no text's is in
  the builders. The palette's place has one literal run, so a person
  writes its words; a caption that reads a field -- "Signed for" and the
  customer -- comes from a starter, a host or an agent (report-mcp's
  `apply_commands`), and its runs are then edited here. Whether a person
  may bind a caption to a field is *Decided at the build* (6).

A lone run is named Caption; one of several "Caption, part 2: Field",
as a payment code's text is.

### The one edit that brings another with it

**Choosing Date for a place whose caption is the palette's word for a
signature** -- exactly one literal run, the report's language's
`default.signingCaption`, "Unterschrift" in a de-CH report -- writes the
mark and the date's word ("Datum") in the same step, and the live region
says so: "Changed Mark. Its caption was the word for a signature, so it
is now the word for a date." Choosing Signature brings the signature's
word back the same way. Any other caption is kept: nothing a person
wrote is changed to fit a mark (0093). Nor is the palette's word where a
language the report declares has written its own for it: a translation
is keyed by the word, so "Signature de la locataire", written for
"Unterschrift" in French, is a person's words for this caption, and
bringing "Datum" would leave them unused, French lacking "Datum", its
render refused, and the live region saying what the French view does
not show. *Decided at the build* (4).

### What a field shows

- **A refused edit** shows the validator's sentence on the field typed
  in (`refusalMessage`), the place unchanged (0008): a role that is no
  field key on Signer's role, "“the tenant” is not a field key: …",
  which goes on to say what a field key is; a side under the least on
  Width or Height, in the sentence that names `MIN_SIGNING_PLACE`'s
  points; and a box past the printable area on Width.
- **A refused component action** is said in the live region with the
  validator's reason, as for every component: a place duplicated in a
  report that holds `MAX_SIGNING_PLACES` is `too-many`. A move into a
  page region is never offered.
- **report-core's diagnostics stand on the field that fixes them.** It
  reads a caption as a paragraph's (`READERS.signingPlace`), so what it
  says of a run, at `/caption/n`, stands on that run's field; and
  `word-missing` stands on a word's field in the language that lacks it.
  Each is in the problems pane too, as now. That is every field's
  mechanism (`properties.ts`), and no case of this record holds it for a
  place's run.
- **What only the renderer can say** -- a place wider than the column it
  stands in, or taller than the body -- is refused by the render as
  `content-too-large`, and the Studio's Preview says so with a link to
  the place. The design view already marks a box wider than where it
  stands, "Wider than the space it stands in" (`overflows`).
- **What only a send can say** is the host's: a role renamed here that
  the host does not map is refused by either writer as `unmatched-role`,
  never sent to another person. The builders know no host's signers.

### What the design view and the outline draw

**One box, as now** (0071): its room, its rule and its caption, as wide
as the place. **Its row and its box are named by its mark, its role and
its caption**: "Signature (owner): Unterschrift Eigentümerin oder
Eigentümer", "Date (owner): Datum" -- `label.signingPlace`, `{mark}
({signer}): {caption}`, the mark in the editor's words, the role as
written and the caption as `printedText` reads it; with no caption to
print, "{mark} ({signer})". This replaces 0071's "Signing place: …" as
0093 named a chart by its kind of chart: the mark is what a place is
for, and two places of one role are seen to belong together. Where two
labels read the same, each says its id, as every label does. *Decided
at the build* (7).

**A container's label stands on the sheet's own ground.** It stands at
the container's top end, above the boxes inside it (0019), and a place
at the top of a columns block's last column -- the flat handover's
owner's date -- stands under part of it. Selected, that box's tint lay
under half the label, and axe could not tell the colour behind it. As
first built, the browser gate stepped around the state, showing the
report's properties again after the place checks; the review found
that, and that in a builder of one pane, where the Properties pane was
not the pane shown, the step found no button and did nothing.
report-builder-core's `styles/canvas.css` gives a container's label a
ground, `--wb-surface`, the sheet's own, and, where the container itself
is selected, the selected tint over it, as the box around it is drawn;
`css.test.ts` holds both to the sheet's ground and the selected box's
tint. Chromium paints the label over the selected box, as a hit test of
it with its pointer events turned on showed in both builders, so the
ground is what the label is read on; 0064's ground changed nothing for a
column's label, which stood under its column's box. `--wb-surface` is
opaque in the room the Studio imports, formancy 0.14.0's, and in the
workbench's own. The gate's step is gone, and its axe holds the design
view with the place selected. What it costs: what a container's label
stands over is hidden behind it, a selected place's outline among it,
for the label's width.

### What the palette offers

**One entry, Signing place, inserting the default 0071 wrote**: a
signature, 180 by 36 points -- 63.5 by 12.7 mm -- or the printable area
where that is smaller, its caption the report's language's word for a
signature, and its role the role the report's last place names in
document order, else `signer`, so that a date put beside a signature
signs for the same person without a role typed. *Decided at the build*
(1), (3), (4) and (5).

**Where it may go.** The drop targets and the place chooser offer what
the validator takes: the report header, the body and the summary, and a
section, a columns block or a keep-together block there; never the page
header, the page footer or page 1's own header.

**Where none may go**, the entry is drawn unavailable and says why, and
an insert or a drag of it is refused as `unavailable` with that
sentence, as Chart says what a report lacks:
- **in a report that carries an e-invoice**, of either kind: "A report
  that carries an e-invoice holds no signing place: none of an invoice's
  parties signs it." (`palette.signingInEInvoice`);
- **in a report that holds `MAX_SIGNING_PLACES`**, counted through
  containers as the validator counts them: "A report holds at most
  {count} signing places, and this one holds them all."
  (`palette.signingFull`), the count report-spec's `MAX_SIGNING_PLACES`
  passed into the sentence, never typed.

The palette reads two facts -- whether the report carries an e-invoice,
how many places it holds -- beside two of the validator's rules. If they
ever disagree, `palette.test.ts` finds out: where the palette says
unavailable, `validLocations` of the default is empty, and with the
e-invoice taken away or one place removed it is not.

### A place's words in a report's languages

**Its caption is its one word** (0071: report-spec's walk gives the
caption, and neither the signer nor the mark). In the report's own
language each literal run is the report's own field. In a language its
translations declare, a literal run that holds a letter is that
language's field (`wordField`): empty until written, the report's word
its placeholder, saying in how many places it stands, and written by
`translateWord`. The role, the mark, the box and a bound run are the
same in every language and edited in any. A place inserted into a report
that declares another language makes that language lack its caption:
its box says so (0063), and Ask counts it for a model (0086), whose
request already reads a caption's words (0085).

### The commands

**No new command.** Every edit above is `updateComponent`; a word in
another language is `translateWord`; inserting, moving, duplicating and
removing a place are what they are for every component. So report-core's
registry, report-mcp's `describe_commands` and report-ai's proposals are
unchanged, and each edit is validated, undone and refused as every edit
is (0008).

### The scenarios

In builder-core's `scenario-signing-places.ts`, over the scenario report
given a header dataset with a customer and an inspector, a parameter,
and, in its summary, a columns block holding the customer's signature
place, captioned "Signed for " and the customer's field, beside the
customer's date place, captioned "Date"; the ninth over an e-invoice
report, and the tenth over a report that holds `MAX_SIGNING_PLACES`.
Each by name:

1. **insert a signing place from the palette by keyboard after the
   body's last component, no page region offered, and undo it**: Signing
   place, the place chooser naming no target in the page header or the
   page footer, after the body's spacer; the row selected and its box
   named "Signature (customer): Signature", the place signing for the
   report's last role; undo takes it away.
2. **type a signer's role, and refuse one that is no field key on its
   field**: tenant taken; "the tenant" refused, Signer's role marked
   invalid, the place keeping the role it had. The sentence on the field
   is `signing-place-fields.test.ts`'s.
3. **choose Date for a place's mark, its caption following while it is
   the palette's word**: a place inserted and Date chosen, its caption
   "Date" with it and the live region saying so; the customer's
   signature place made a date, "Signed for " and the customer's field
   kept.
4. **change a place's box in millimetres, and refuse a side under the
   least on its field**: Width 70 mm written as points; Height 3 mm
   refused, Height marked invalid, the height as it was.
5. **write a caption's words and bind its field to another of the
   header's fields**: Caption, part 1 typed; Caption, part 2 the
   inspector; the box's name following.
6. **undo and redo a place's role, its mark and its box**: three edits
   undone and redone, the history naming each.
7. **select a signature place and the date beside it from their rows
   and their boxes**: each by its name, its properties its own.
8. **write a place's caption in a language the report declares**:
   French chosen, the box saying a word is missing in French; the
   caption's literal run's field empty and described as missing in
   French; the role the same field, as the report holds it; the word
   written, French's, the row named by the French and the problems
   counting what French still lacks.
9. **say why a report that carries an e-invoice holds no signing
   place**: Signing place pressed, its sentence said, the report
   unchanged.
10. **say why a report that holds as many places as a report may takes
    no more**: likewise.

### The Studio and the gates

- **The parity test.** `parity.test.tsx`'s walk already places every
  kind the palette offers, so it now places a signing place in every
  starter whose report takes one, and draws the entry unavailable in the
  e-invoice starters, each state compared. After a chart's lists, as
  0093 added them, where a place is in the report: the one it placed
  selected, a role refused on its field, Date chosen and its word
  following, a side under the least refused, and the mark undone, each
  state compared only once the editor holds it, as the chart's lists
  are since the review.
- **The Studio's browser gate**, a step of its own,
  `gate-signing-place.mjs`, in each builder, at every pass that walks
  the journey:
  - the flat handover's date place selected from its row by its name,
    its caption typed and its box widened; with Final on, the final
    Download PDF read back with PDF.js and held by the corpus's `verify`
    -- whose `placesDrawn` finds each of the document's places by its
    rule and its caption under it, as many as it holds, each room empty
    -- to the document the runtime resolves under Node, in final mode,
    of the report the page holds by then, made by dispatching the same
    actions to builder-core's editor over the corpus's starter, as
    `gate-chart.mjs` does; no Download Word, and a note in its place
    named "No Word file: " and the sentence the Word writer refuses that
    document with under Node, as `gate-word.mjs` holds a refusal; then
    undone and Final turned off, the place left selected for the
    journey's axe;
  - a place inserted from the palette by the keyboard at the place
    chooser's last place in the order confirmation, which holds none:
    its row selected, named; with Final on, the final Download PDF held
    by `verify` in the same way; the Download Word offered before the
    insert gone, the note naming the new place in its place; undone, and
    a Download Word offered again;
  - and nothing sent, as `gate-images.mjs` holds.

  Each render after an edit is told from the one before by the address
  of its Download PDF, read while the Preview is in sight, before a pane
  is shown for the edit: in a builder of one pane, the Preview shown
  for a pane is in no accessibility tree, and an address read then is
  none, which any render would differ from (the review's finding). The
  steps the gates that edit a starter share -- the starter edited under
  Node, an outline's rows, the starters' images, a field set and left --
  are `gate-steps.mjs`'s.

  Where each place landed, as `renderPdfWithPlaces` reports it, is not
  read in the browser: the Studio draws with `renderPdf` and sends
  nothing (0071), and the renderer's own tests hold the places it
  reports to its PDF, its browser entry's among them.
- **The README's pictures**, retaken by `node scripts/pictures.mjs`: the
  palette now draws Signing place.

### The product pages

**No sentence changes.** No page names a signing place (0093, decision
5), and none becomes untrue: the React and Angular pages' "The newest
release has no chart in the builder's palette yet: the source on GitHub
and the Studio offer one" stays true, and `limits.test.ts` holds it as
before. The newest release holds no signing place at all, and the pages
name the signing services only once the owner's check by hand has seen
each accept one (0072, 0091). *Decided at the build* (9).

## Consequences

**What it buys.**
- **A person adds a place where a report is signed**, in either
  builder, and the writers write what they made: no JSON is edited for
  a report a signing service takes.
- **Nothing new below the builders.** No command, no registry entry, no
  format, runtime or renderer change: the validator and the core already
  hold a place, and each edit is held by them.
- **Neither builder needs a change.** Every field is of a kind both
  draw, and the scenarios are run as every scenario is.
- **The palette offers every kind the format has.** A kind added later
  has a default and fields or the tables over every kind
  (`DEFAULTS`, `KIND_FIELDS`) do not compile, and is then offered.

**What it costs.**
- **A role is typed.** A typo is a new role: the outline shows it beside
  the others, and a host's send refuses it as `unmatched-role` -- closed,
  but at the send, not in the builder. A role changed on one place
  leaves the place beside it on the old one; nothing renames a role
  everywhere.
- **A caption's shape is fixed.** A person writes a caption's words and
  rebinds what it reads, and cannot give the palette's place a field to
  read: a caption that names the signer from the data is a starter's, a
  host's or an agent's.
- **A pair is made in steps.** A signature and its date side by side
  are a columns block, a place in each and Date chosen on one: four
  steps, or a place duplicated and moved.
- **A place takes the Word file away.** The Studio's Preview says so in
  the Word writer's sentence where Download Word stood; nothing in the
  palette or the pane says so before.
- **The palette a row longer.** At 320 pixels Signing place wraps the
  Insert group onto one more row, 34 pixels more between Spacer and the
  outline under it, measured on 13 December 2026 in the Chromium the
  gate runs, on Windows 11, with Verdana standing in for Linux's
  fallback, by hiding the entry. On CI, with the web fonts refused, the browser
  gate's drag in Angular then scrolled the outline pane's body to show
  the outline's second row, took Spacer under the pane's header, and
  pressed the header. The drag now goes to the outline's first row, the
  one nearest the palette, holds each end to what a pointer meets
  there, and says so where one pane cannot show both
  (`gate-interactions.mjs`). How much room CI's pane leaves it is not
  measured: a pane somewhat shorter, or a palette longer again, and the
  gate says so again. A person at that size has the pane a row shorter
  to drag in; the place chooser is the keyboard's way either way.
- **Chosen sizes.** The box's 180 by 36 points is 0071's choice; the
  size a signing service draws its tab at is not measured here (0072).
- **An emptied caption prints no words.** The validator and the renderer
  take a caption of one empty literal run, so its rule prints with
  nothing under it; the field does not refuse what the format takes.
  Whether the format should refuse it is report-spec's to decide, not
  this record's. [0100](0100-a-signing-places-caption-prints-words-and-one-of-white-space-alone-is-refused-where-it-is-written-and-where-a-final-render-reads-it-so.md)
  decides it: a caption of literal runs that prints nothing but white
  space is refused where it is written, so the field says so in the
  validator's sentence, and one its values leave so where a final render
  reads it.
- **A caption can hold what a service reads.** A caption typed with two
  opening braces together is a document 0091's writer refuses as
  `placeholder`; the builder does not say so, since the format takes it
  and which service a host sends to is the host's.
- **Two of the validator's rules are read again** by the palette, for
  its reasons, and held to `validLocations` by a test; a third, the
  rule that a page region takes no place, is the chooser's, never
  restated.
- **Default words in English** for a report in a language the editor
  does not speak, Italian among them, as every default's are
  (`contentLocale`).
- **Names move.** A place's row and box are named by its mark and its
  role where they were named "Signing place"; a host's test that finds
  a place's row by its name changes with it, and so do the flat
  handover's rows.
- **Words.** Every new name is in the three catalogues, beside
  `kind.signingPlace` and `default.signingCaption`: eleven messages a
  language, 33 in all, and no message changed; the catalogues went from
  507, 454 and 452 lines to 520, 465 and 463, English, Swiss German and
  Swiss French, against the 600-line bound, counted with `wc -l` against
  0fbbc8a on 13 December 2026.
- **Bundle.** No dependency is added. builder-core's `dist/index.mjs`
  went from 489,134 bytes to 511,315, 22,181 more, and from 130,150 to
  134,827 under `gzip -9`: the scenarios, which the package exports as
  `BUILDER_SCENARIOS`, are 14,992 bytes of it, the fields 3,771, the
  words 2,440 and the rest 978, the label, the palette, a caption's runs
  and the bundle's imports, read from the module comments tsdown writes.
  The Studio's page chunk, which carries the editor model and the
  scenarios with it, went from 1,146,983 bytes to 1,158,839, 11,856
  more, and from 352,549 to 356,019 under `gzip -9`; no other chunk
  changed. Measured on 13 December 2026 under Node 24.21.0 on Windows
  11, tsdown 0.23.1 building 0fbbc8a's builder-core source and this
  branch's as first built, before the review, with one config in one
  checkout, and `vite build` building
  the Studio over each.
- **Run time.** The ten scenarios run in three languages, 30 cases a
  runner: 0.2 s of the core's 11.3 s, 25.3 s of React's 306.0 s and
  16.1 s of Angular's 179.1 s, each the sum of the cases' durations in
  vitest's JSON report under `--maxWorkers=1`. The Studio's parity test,
  whose every case now places a signing place or finds none to place,
  ran its 43 cases in 420 s. The browser gate's place step, from the
  check before it to its own last, took 8.6 to 11.6 s in each builder at
  each of the 8 passes that run the journey, 149 s of the gate's
  1,790 s, which passed 8,689 checks, timed by when each check's line was
  printed. Measured on 13 December 2026, as first built, under Node
  24.21.0 on a Windows 11 workstation shared with other work.
- **The pictures move.** Every picture that shows the palette is
  retaken, by the script.

**What it forecloses.** Nothing that cannot be undone: the fields are
builder-core's, and the format is unchanged.

## Alternatives considered

**Insert a signature and its date side by side**, a columns block of two
places. One insert would make the common pair. But an entry is a
component kind -- a drag's subject, a drop target, a picture's item
(0093) -- and a pair is a layout, which a report may set side by side,
one under the other or alone; an entry that inserts a columns block
would be the one entry that is not its kind.

**The role a choice among the roles the report names, and a new one.** A
typo could not make a role. But a new role still needs a text typed, so
it is two fields where one does, or a text with suggestions, a control
neither builder has; and a role renamed would need a rename across
places, a batch, to be what a person means by it.

**The caption's runs a list**, 0044's Add, Move up, Move down and
Remove, with an Add for text and one for a field. It would make the
caption the one text in the builders whose runs are added and removed,
a second way to edit runs beside a paragraph's. A record that gives
every text's runs an Add and a Remove gives a caption them too, once.

**The palette's reason derived from `validLocations`**: unavailable
wherever no place takes the default, saying the validator's first
error. One rule, one place. But it validates the whole report at every
location, in every state the editor derives, for one entry, and the
chooser's "Nowhere in this report can take Signing place" says no more
than that; two facts and a test that holds them to the validator say
why, in the person's language.

**Two palette entries, Signature and Date.** A date would be one insert
away. But a place is one kind whose mark is a property (0071); two
entries would be one kind offered two ways, and Date is one choice away.

**A dialog asking for the role, the mark and the caption before the
insert.** A second editor of the same properties, held to nothing the
pane is held to (0093).

**The caption brought by the mark always**, whatever it says. A place
captioned "Unterschrift der Mieterin" made a date would lose what a
person wrote. Only the palette's own word follows.

**A command that renames a role everywhere.** It would be one more
command the registry describes to an agent (0088) for what a batch of
`updateComponent` does; whether a person needs it is the role's
question, *Decided at the build* (2).

## Decided at the build

Nine choices the proposal did not name, each changing what a person sees
or what a host relies on, each proposed with a recommendation. The owner
answered "resume" on 13 December 2026 to "Build it with all nine
recommendations?", so each recommendation below is the owner's decision,
and each could be undone apart from the others.

1. **One place, or a signature and its date side by side.** Decided:
   one place, as every entry inserts its one kind (0093); a pair is a
   columns block and two places, as the flat handover sets them.
2. **How a role is entered.** Decided: a text, the field key as
   written, refused with the validator's sentence where it is none, the
   row naming the role so that a typo shows; not a choice of the roles
   the report names, which needs a control neither builder has or a
   second field, and a rename across places.
3. **The new place's role.** Decided: the role of the report's last
   place in document order, else `signer`, so that a date put beside a
   signature signs for the same person; not always `signer`, and not a
   new role `signer_2` for each place, which a person would rename as
   often.
4. **The default caption, and whether it follows the mark.** Decided:
   "Signature", "Unterschrift", "Signature" for a signature and "Date",
   "Datum", "Date" for a date, in the report's language, a language it
   declares lacking the word until it is written or asked of a model
   (0063, 0086); and the palette's word following the mark, in the same
   step and said, where the caption is still that word alone.
5. **The default box.** Decided: 0071's 180 by 36 points, 63.5 by
   12.7 mm, as `palette.test.ts` holds it; not the flat handover's 200
   by 40, which shows in millimetres as 70.56 by 14.11.
6. **Whether a person may give a caption a field to read.** Decided:
   not here; the caption's runs are edited in place as every text's are,
   and a record that gives every text an Add and a Remove for its runs
   gives the caption them too.
7. **The row's and the box's name.** Decided: by the mark, the role
   and the caption, "Date (owner): Datum", in place of 0071's "Signing
   place: Datum", which says neither what the place is for nor whose it
   is.
8. **Whether the builder says a place takes the Word file away.**
   Decided: no; the Studio's Preview says it in the Word writer's
   sentence, the builders know no Word file, and a host may print a PDF
   alone.
9. **The product pages.** Decided: no sentence changes, no page
   naming a signing place until the release that ships the writers, after
   the owner's checks by hand (0072, 0091); not "no chart and no signing
   place in the builder's palette yet" on the React and Angular pages,
   which would name a place the newest release does not hold at all.
