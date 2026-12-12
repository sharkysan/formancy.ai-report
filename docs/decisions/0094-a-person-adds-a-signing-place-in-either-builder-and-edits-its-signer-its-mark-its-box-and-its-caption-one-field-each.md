# 0094 — A person adds a signing place in either builder and edits its signer, its mark, its box and its caption, one field each; the palette offers it wherever the validator takes one and says why where it takes none; every edit is report-core's `updateComponent`

- **Status:** proposed, on the owner's "ok" of 12 December 2026 to the
  proposal "let people add signing places in the designers. It's now the
  only component the palette still hides. The engine already draws
  signing places, and the Docusign and Documenso writers already use
  them, but today a person can only get one into a report by editing its
  file." Written before it is built. What the proposal named is decided
  here; the choices it did not name that change what a person sees or
  what a host relies on are listed under *Left to the owner*, each with a
  recommendation, and the text below follows the recommendations until
  they are answered. It extends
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
  words, applied to a place.
- **Date:** 2026-12-12
- **Deciders:** Daniel Bacher
- **Verified by:** the build names each case and records what it was
  watched failing on. Planned:
  - **The fields.** report-builder-core's
    `src/signing-place-fields.test.ts`: a field for every property of
    `SigningPlaceComponent` a person edits, by a table over its keys that
    does not compile without one; each field's edit one
    `updateComponent`, undone whole; a role that is no field key refused
    on Signer's role with the validator's sentence, the place unchanged,
    and the role one field in every language; Mark offering
    `SIGNING_MARKS` in their order, Date written, a caption that is still
    the palette's word for the old mark written as the new mark's word in
    the same step and said, and a caption a person typed kept; Width and
    Height in millimetres, a side under `MIN_SIGNING_PLACE` refused on the
    field typed in with the validator's sentence, and a width past the
    printable area on Width; the caption a field a run, a literal run its
    text, a field or a parameter a choice of exactly the header's fields
    and the report's parameters, every option one the validator takes in
    a caption and none a detail field, and no Subscript or Superscript; a
    core diagnostic at a caption's run shown on that run's field; and, in
    a language the report declares, each literal run that holds a letter
    its translation's field, the role, the mark and the box the report's
    own.
  - **The palette.** `src/palette.test.ts`: every kind the format has
    offered, `NOT_OFFERED` gone; a signing place inserted and dragged; its
    default's role the role of the report's last place, else `signer`;
    Signing place unavailable in a report that carries an e-invoice, of
    either kind, and in one that holds `MAX_SIGNING_PLACES`, each with its
    sentence, an insert and a drag of it refused as `unavailable`; and
    both reasons held to the validator: report-core's `validLocations` of
    the default empty in each such report, and not empty once the
    e-invoice is taken away or one place removed. `src/targets.test.ts`:
    the place chooser for a place names no target in the page header, the
    page footer or page 1's own header of a report whose page regions take
    a text. `src/outline.test.ts`: a place's row and box named by its
    mark, its role and its caption, in three languages.
    `src/properties.test.ts`: a place's fields by their keys.
  - **The scenarios.** `src/scenario-signing-places.ts`'s, run by the
    core against the model in three languages (`src/scenarios.test.ts`),
    and by React's `src/scenarios.test.tsx` and Angular's
    `src/scenarios.test.ts`, with axe over the end of each.
  - **The Studio.** `apps/studio/src/parity.test.tsx` compares the two
    builders' trees with a place inserted from the palette in every
    starter that takes one, Signing place unavailable in the e-invoice
    starters, a place selected, a role refused on its field, Date chosen
    and a side under the least refused, then undone; the browser gate's
    `gate-signing-place.mjs` edits the flat handover's date place and
    inserts a place by the keyboard in each builder, and holds each final
    Download PDF to the corpus's `verify`, its places among it, and the
    note in Download Word's place to the Word writer's refusal under
    Node; `test:pictures` walks the pictures retaken.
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
  may bind a caption to a field is *Left to the owner* (6).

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
wrote is changed to fit a mark (0093). *Left to the owner* (4).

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
  Each is in the problems pane too, as now.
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
labels read the same, each says its id, as every label does. *Left to
the owner* (7).

### What the palette offers

**One entry, Signing place, inserting the default 0071 wrote**: a
signature, 180 by 36 points -- 63.5 by 12.7 mm -- or the printable area
where that is smaller, its caption the report's language's word for a
signature, and its role the role the report's last place names in
document order, else `signer`, so that a date put beside a signature
signs for the same person without a role typed. *Left to the owner*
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
  (`palette.signingFull`), the count `MAX_SIGNING_PLACES` written as the
  editor's language writes a number, never typed.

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
   field**: tenant taken; "the tenant" refused, its sentence on Signer's
   role, the document unchanged.
3. **choose Date for a place's mark, its caption following while it is
   the palette's word**: a place inserted and Date chosen, its caption
   "Date" with it and the live region saying so; the customer's
   signature place made a date, "Signed for " and the customer's field
   kept.
4. **change a place's box in millimetres, and refuse a side under the
   least on its field**: Width 70 mm written as points; Height 3 mm
   refused, its sentence on Height.
5. **write a caption's words and bind its field to another of the
   header's fields**: Caption, part 1 typed; Caption, part 2 the
   inspector; the box's name following.
6. **undo and redo a place's role, its mark and its box**: three edits
   undone and redone, the history naming each.
7. **select a signature place and the date beside it from their rows
   and their boxes**: each by its name, its properties its own.
8. **write a place's caption in a language the report declares**:
   French chosen, the literal runs' fields empty with the English as
   placeholder, each written, the box no longer saying a word is
   missing; the role the same field.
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
  0093 added them, where a place is in the report: one selected, a role
  refused on its field, Date chosen, a side under the least refused, and
  the edits undone.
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
    undone and Final turned off;
  - a place inserted from the palette by the keyboard at the place
    chooser's last place in the order confirmation, which holds none:
    its row selected, named; with Final on, the final Download PDF held
    by `verify` in the same way; the Download Word offered before the
    insert gone, the note naming the new place in its place; undone, and
    a Download Word offered again;
  - and nothing sent, as `gate-images.mjs` holds.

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
each accept one (0072, 0091). *Left to the owner* (9).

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
- **Chosen sizes.** The box's 180 by 36 points is 0071's choice; the
  size a signing service draws its tab at is not measured here (0072).
- **An emptied caption prints no words.** The validator and the renderer
  take a caption of one empty literal run, so its rule prints with
  nothing under it; the field does not refuse what the format takes.
  Whether the format should refuse it is report-spec's to decide, not
  this record's.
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
  `kind.signingPlace` and `default.signingCaption`; how many, and each
  catalogue's lines against the 600-line bound, measured at the build.
- **Bundle and run time.** builder-core grows by the place's fields and
  their words, and the Studio's builder chunk with it; no dependency is
  added. The scenarios add their run to each builder's suite and the
  core's, and the browser gate a step. Each is measured at the build and
  written here with its date.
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
question, *Left to the owner* (2).

## Left to the owner

Each changes what a person sees or what a host relies on. The text above
follows the recommendation.

1. **One place, or a signature and its date side by side.** Recommended:
   one place, as every entry inserts its one kind (0093); a pair is a
   columns block and two places, as the flat handover sets them.
2. **How a role is entered.** Recommended: a text, the field key as
   written, refused with the validator's sentence where it is none, the
   row naming the role so that a typo shows; not a choice of the roles
   the report names, which needs a control neither builder has or a
   second field, and a rename across places.
3. **The new place's role.** Recommended: the role of the report's last
   place in document order, else `signer`, so that a date put beside a
   signature signs for the same person; not always `signer`, and not a
   new role `signer_2` for each place, which a person would rename as
   often.
4. **The default caption, and whether it follows the mark.** Recommended:
   "Signature", "Unterschrift", "Signature" for a signature and "Date",
   "Datum", "Date" for a date, in the report's language, a language it
   declares lacking the word until it is written or asked of a model
   (0063, 0086); and the palette's word following the mark, in the same
   step and said, where the caption is still that word alone.
5. **The default box.** Recommended: 0071's 180 by 36 points, 63.5 by
   12.7 mm, as `palette.test.ts` holds it; not the flat handover's 200
   by 40, which shows in millimetres as 70.56 by 14.11.
6. **Whether a person may give a caption a field to read.** Recommended:
   not here; the caption's runs are edited in place as every text's are,
   and a record that gives every text an Add and a Remove for its runs
   gives the caption them too.
7. **The row's and the box's name.** Recommended: by the mark, the role
   and the caption, "Date (owner): Datum", in place of 0071's "Signing
   place: Datum", which says neither what the place is for nor whose it
   is.
8. **Whether the builder says a place takes the Word file away.**
   Recommended: no; the Studio's Preview says it in the Word writer's
   sentence, the builders know no Word file, and a host may print a PDF
   alone.
9. **The product pages.** Recommended: no sentence changes, no page
   naming a signing place until the release that ships the writers, after
   the owner's checks by hand (0072, 0091); not "no chart and no signing
   place in the builder's palette yet" on the React and Angular pages,
   which would name a place the newest release does not hold at all.
