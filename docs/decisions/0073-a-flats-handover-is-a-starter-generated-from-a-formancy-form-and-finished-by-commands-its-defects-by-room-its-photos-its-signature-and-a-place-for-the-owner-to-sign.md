# 0073 — A flat's handover is a starter generated from a formancy form and finished by report-core commands: its defects grouped by room, each room's heading kept with its first two, the tenant's signature and the overview photos from the form, a place for the owner to sign and date, page 1's own header and a running one from page 2; and the form's second version reviewed, on the PDF, in the tests

- **Status:** accepted, with
  [0071](0071-a-report-marks-where-each-signer-signs-and-dates-and-the-renderer-says-where-each-place-landed-on-the-pdf-it-drew.md),
  whose place it prints. The user accepted every recommendation under
  *Left to the user* on 17 November 2026 ("do it, word first"): a flat's
  handover, and the Studio showing no form version reviewed until a record
  of its own. Numbered while 0067, 0068 and 0069 were held by branches not
  yet merged; 0067 and 0068 have merged since, and 0069, a workbook's
  export, is not built. Built on 12 December 2026: what the build read
  where this record was silent, and the details it read otherwise, are
  under *What the build read*, at the end of the decision. It prints
  what
  [0070](0070-a-formancy-forms-signature-and-photos-print-as-image-fields-a-drawn-mark-as-the-drawing-of-its-strokes-and-each-photo-from-the-bytes-the-host-hands-over.md),
  [0059](0059-a-group-header-is-kept-on-its-page-with-as-many-of-its-groups-first-rows-as-the-report-states-or-as-fit.md),
  [0060](0060-a-reports-first-page-may-print-a-header-of-its-own-or-none-in-place-of-the-page-header.md)
  and 0071 decided, from a draft
  [0045](0045-a-report-generated-from-a-formancy-form-is-a-deterministic-first-draft-and-what-it-left-out-is-listed.md)
  generates, reviewed as
  [0048](0048-a-form-version-that-removes-moves-or-retypes-a-field-a-report-reads-blocks-that-reports-submissions-of-it-until-reviewed-anything-else-prints.md)
  reviews.
- **Date:** 2026-11-17
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **The form.** report-corpus's `src/forms/flat-handover.test.ts`
    holds version 2 to version 1 with the room renamed back and the row's
    photo taken out, the rename declared by `renamedFrom`; each
    submission's answers to its own version's keys, the first holding
    more than fifteen defects out of the order of their references; the
    photos' stored bytes, read by report-spec's `imageHeader`, to two PNGs
    of 64 by 48 and 48 by 64 pixels and a JPEG of 48 by 32 that names no
    turn, carrying an Exif GPS block and an XMP packet, each of its
    stored size; and the mark's points to whole
    numbers inside its 600 by 200 box. That both versions are valid to
    the pinned `@formancy/spec`, and differ by the rename and the photo
    as `diffSchemas` reads them, is held in report-forms, which depends
    on formancy (below).
  - **Generated, then finished, then read.** report-forms'
    `src/starter.test.ts`, three cases: both versions valid and
    `diffSchemas` of them one declared rename and one added field; the
    draft `generateReport` writes of version 1 with `HANDOVER_FINISH`
    applied by report-core's `batch` the starter's report to its hash,
    the draft's notes the six this build expects, the fields always
    present, the integer and the two decimals, and the signature drawn
    or typed; and the version-1 submission read through the bridge, the
    corpus's `handoverFile` handing over the photos, its `data` the
    starter's exactly and its `images` the corpus's `HANDOVER_IMAGES`,
    the mark's SVG and each photo's digest, media type and bytes. The
    starter's locale is `de-CH` and it declares no translation.
  - **The starter.** report-corpus's `src/starters/flat-handover.test.ts`:
    the table sorted by reference and grouped by room, each heading kept
    with two rows; the title and the flat in page 1's own header, and a
    running header naming the flat and the page; two places of the role
    `owner`, a signature and a date, side by side in columns under the
    tenant's mark; the report valid, opening with no diagnostic; its
    own data resolved in a final render with no warning, the source
    naming the version-1 submission and its form's hash; and its images
    among `STARTER_IMAGES`. `starters.test.ts` holds the thirteen
    starters by id, the handover last; `logo.test.ts` holds it among the
    reports that are no firm's letter and declare no mark;
    `report-size.test.ts` holds it to `MAX_REPORT_BYTES` and `MAX_WORDS`
    with every starter. That the bytes are what the bridge hands over is
    report-forms' to hold (below). `starters.test.ts` also holds every
    starter titled as its report is, the handover "Wohnungsübergabe".
  - **On the PDF (0003).** report-render-pdf's `src/flat-handover.test.ts`,
    seven cases: every defect once by the corpus's `verify`, each row
    known by its reference, under its room's heading, the rooms in the
    order a `de-CH` collator gives them and each room's defects by
    reference; each room's heading on the page of its first two rows,
    the bedroom's moved with them to page 2, where kept with one it
    would stand at page 1's foot; page 1's own header on page 1 and the
    running header, "Seite 2" among it, on page 2 alone (`regionsOn`);
    the tenant's mark held to the answer's strokes subpath by subpath
    within 0.01 pt, and `verifyInk` finding no ink in the band around
    it; the three photos as image objects at the boxes `contain` gives
    them, 64 by 48 and 48 by 64 as FlateDecode and 48 by 32 as
    DCTDecode, the JPEG's stream the bridge's bytes with no APP1 segment,
    no GPS and no XMP in it (`readPdfObjects`), every photo's top below
    the line "Fotos: 3" on their page; the owner's two places, reported
    by `renderPdfWithPlaces`, held to their rules and captions by
    `placeProblems` on the last page, the tenant's mark held to that page
    before the places are held under it; and a typed signature printing
    the name and no drawing, and the starter's data edited to two photos
    -- its count 2 and its third photo null, as the bridge reads a
    handover of two -- printing two, the next line within a tenth of a
    photo's box of their foot. Both variants are data edited in the test,
    not submissions read through the bridge. `pictures.test.ts`, `pdfa-2b.test.ts`
    and `languages.test.ts` take it as they take every starter; its
    picture, page 2, is `docs/images/starter-flat-handover.png`.
  - **The review, on the PDF.** report-forms' `src/review-pdf.test.ts`: a
    version-2 handover refused as `version-lacks-field` at the room's
    binding, the message naming the room and version 2's hash; the
    review `blocked`, the room's item `field.renamed` offering the
    declared rename first, then printing nothing and removing, and the
    photo's item `field.added`, blocking nothing and offering nothing;
    the blocking items' first resolutions applied as one `batch` against
    the review's `reportHash`, the review then `review` with the photo's
    item alone; the same handover printed, its rooms read from `space`,
    "Fotos: 2" and one page, by `verify`, each room's heading a group
    row its table check holds, its manifest naming version 2. Both
    versions label the room alike, so the printed words do not show the
    version: that the handover prints at all once the rename is followed
    does. A defect's own photo, which version 2 collects, is asked of no
    host by `filesToRead`, which names the two overview photos alone,
    and the page holds two images. Then a version-1 handover still
    reading the starter's detail, and one undo back to the review's
    `reportHash`.
  - **The builders and the Studio.** The Studio's
    `src/starters/starters.test.ts` and `src/studio.test.tsx` hold the
    picker's labels, "Flat handover" last before Blank;
    `src/preview/pipeline.test.ts` prints it through the browser entry,
    "Wohnungsübergabe" among its text, and its Word file refused, in
    either render, naming `owner-signature`; `src/journey.test.tsx`
    previews it in both builders and renders it final, the Preview
    saying why it has no Word file; `src/parity.test.tsx` walks it in
    both builders in three languages. The browser gate walks it in
    Chromium in both builders and holds its Preview's page 2 to
    `docs/images/pictures.json`, its 16 lines and its drawings. On 12
    December 2026, on Windows 11 in Chromium as `scripts/browsers.mjs`
    launches it, a whole run passed: 8,321 checks over its thirteen
    passes, the journey in eight of them, none failing. The README's
    Studio pictures were retaken by `node scripts/pictures.mjs`, their
    records naming the new option, the Angular builder's picture's bytes
    changed and the others' not, and `test:pictures` walked all eleven
    scenes.
  - **The e-invoice gate.** `scripts/e-invoice/pdf-corpus.mjs`'s
    `variantProblems` refuses a PDF/A-3b variant of a starter that marks
    a place to sign, which the gate derives from the starter's report,
    and draws none of the handover; the PDF/A-2b plan draws it as
    `pdfa-2b-flat-handover.pdf`, which veraPDF accepts. Recorded with
    `--record` on 12 December 2026 on Zulu 25.0.4.1, every other file
    at the digest it had, and run again without it: 170.1 s in all,
    Mustang 137.9 s, as the gate printed them. CI runs it on Java 17.
  - **The Word writer.** report-render-docx's `src/starters.test.ts`
    names the handover refused in both renders, the subject its first
    place, `owner-signature`, and derives the starters the table names
    as refused: the e-invoices and the starters that mark a place.
    `samples/` holds its PDF and the writer's sentence in place of a
    Word file, `scripts/samples.mjs` naming its "2 places to sign".
  - **Seen failing, on 12 December 2026**, each before the code it holds
    or with it taken out and put back:
    - the corpus's two `flat-handover.test.ts` files before the form and
      the starter existed, by their imports; `starters.test.ts` with twelve
      ids and `logo.test.ts` with the handover unnamed;
    - report-forms' `starter.test.ts` with the rename's `renamedFrom`
      taken out, three differences where two were held, and the mark's
      stroke written wider, the bridge's images no longer the corpus's;
      with the commands' keep made three, the hash case;
    - `review-pdf.test.ts` with the rename undeclared, the room's item
      read as removed;
    - the renderer's `flat-handover.test.ts` with the starter broken six
      ways at once -- the keep one row, the sort taken out, one point of
      the mark moved, the JPEG's written bytes the stored ones, one place
      signed by the tenant, page 1's own header taken out -- six of its
      seven cases; and with the photos' and the signature's conditions
      taken out, the variants' case, an empty box 177 pt tall after two
      photos;
    - report-render-docx's `starters.test.ts` without the handover's row,
      four cases;
    - `scripts/e-invoice/pdf-corpus.test.mjs`'s case before
      `variantProblems` took places, and the gate's tests before the run
      was recorded;
    - the Studio's picker test without "Flat handover"; and
      `scripts/samples.test.mjs`'s case before `holdingsOf` named places
      to sign.
  - **Seen failing after review, on 12 December 2026**, each before the
    code it holds or with it broken and put back:
    - report-corpus's `fixture.test.ts`, an image in a column, a framed
      section and a kept block, before `flatten` opened columns and
      sections: one image expected of four; and a spacer and a rule in a
      column or a section turning the empty-page check off, once it did;
    - the corpus's form test with a PNG made 64 by 40, and with the
      JPEG's orientation made 6, which the earlier case passed;
    - the renderer's photo case with "Fotos: 3" moved under the photos,
      each photo's top above that line, and its places' case with the
      tenant's mark moved to page 1, the mark's page 1 where the places
      stand on 2;
    - report-forms' `starter.test.ts` with the starter given an empty
      English translation;
    - `starters.test.ts` with the handover titled "Flat handover".

## Context

Asked for four showcase starters, the user named this one: "Report from a
form: a handover or inspection report generated from a formancy form:
photos, a signature, and defects grouped by room. A new form version is
reviewed."

**The starter from a form that stands already** is the site visit: the
draft `generateReport` writes of the corpus's version 2, held to the
generator by its hash and never edited (0045).

- It prints nothing 0059 to 0063 added, and no photo or signature.
- A person never sees a draft turned into a report.
- Its form's third version is reviewed in report-forms' tests, not in a
  starter.
- **How the corpus holds a generated starter.** The corpus cannot import
  the bridge, so it writes the draft and its data out as data, and
  report-forms' `starter.test.ts` holds both to the bridge.

**The Studio** depends on the corpus and not on report-forms. It opens a
starter's report and data and generates or reviews nothing.

0070 reads a form's signature and photos, and 0071 marks where a report
is signed. Neither has a starter that prints it.

## Decision

**A flat's handover.** A property manager walks a flat with the tenant who
leaves it. The manager notes each room's defects, photographs the flat,
reads the meters, counts the keys, and has the tenant sign on the tablet.
The report goes to the owner to countersign. Every name, address and firm
in it is invented.

**The form, `src/forms/flat-handover.ts`.** It is plain data, as a host
keeps a form: spec 4, its labels in messages in English and Swiss German.

- **Version 1:**
  - the flat's address and floor;
  - the handover's date;
  - who handed it over, and the tenant, a group each;
  - the keys, a number that steps by one;
  - the meters, numbers that step by tenths;
  - the defects, a repeater whose rows hold a reference, the room (a
    select of the rooms a flat has), a long text and a radio of how
    urgent;
  - the overview photos, a file field that admits PNG and JPEG, at most
    three;
  - the tenant's signature, in a box of 600 by 200;
  - remarks.
- **Version 2** renames the room `space`, declared by `renamedFrom`, and
  adds a photo to each defect's row.
- **A submission of each version.** One runs onto a second page. It holds
  three photos made in code, two PNGs of different sizes and an upright
  JPEG, and a mark of a few strokes. The bytes are handed over by their
  storage keys, as a host's lookup does.

**Generated, then finished by commands.** The starter is the draft
`generateReport` writes of version 1, with `HANDOVER_FINISH` applied in
one batch. `HANDOVER_FINISH` is a list of report-core commands, held as
data in the corpus beside the starter:

- **The defects' table** grouped by room, each heading kept with two rows
  (0059), its rows ordered by reference.
- **The headers** (0060): page 1's own header holds the title and the
  flat, and the page header from page 2 names the flat and the page.
- **The owner's places** (0071): under the tenant's mark, in two columns,
  a place for the role `owner` to sign and one to date, each captioned.

The photos stand two to a row as the generator lays them out (0070), and
no command moves them. Nothing else is changed by hand. Its locale is
Swiss German, and it declares no translation.

**What the corpus holds of it.** The corpus holds the finished report,
its data and its images written out as data, beside the commands, as the
site visit holds its draft. The images are the cleaned SVG of the mark and
the three photos as the bridge returns them. report-forms'
`starter.test.ts` holds all of it to the generator, to report-core and to
the bridge.

**The review, in the tests.** `reviewFormVersion` of version 2 against
the starter offers the declared rename of the room first. It says the
added photo without following it, since a row prints no image (0070).

**The Studio** opens it as a starter, last in the picker. Its Preview
draws the mark, the photos and the places as the PDF does. It shows no
draft, no command and no review. Nothing sends.

**What the build read.** Where this record was silent the build took the
reading that refuses. Where it read a detail otherwise than the record,
it says why. Each is held by the test it names.

- **Formancy's checks stand in report-forms.** The record put both
  versions' validity and `diffSchemas` in the corpus's form test. The
  corpus does not depend on `@formancy/spec`, and taking it for one test
  would be a second place the pin is read; report-forms depends on it at
  the exact release, so its `starter.test.ts` holds both. The corpus's
  test holds the difference by its own reading: version 2 with the room
  renamed back and the photo taken out is version 1.
- **"Applied in one batch"** is one report-core `batch` of the first
  resolution of every item that blocks, the declared rename, against the
  review's `reportHash`: one undo step back to the report the review was
  computed for (`review-pdf.test.ts`). An item that blocks nothing is
  applied in no batch.
- **The room's column stays.** The generator writes the room as a column
  of the defects' table, and "nothing else is changed by hand" is read
  as written: the room prints in its heading and again on each row. A
  command that took the column out would be a change the record did not
  decide.
- **The heading moved with its rows is the bedroom's.** The data is
  written so that, kept with one row, the bedroom's heading and its
  first row stand at page 1's foot, and kept with two, the heading
  stands with its first two rows on page 2 (the renderer's
  `flat-handover.test.ts`).
- **The PDF/A-3b variant is refused, not left out.** The gate's
  `variantProblems` refuses a PDF/A-3b variant of any starter that marks
  a place to sign, read from its report by report-spec's walk, rather
  than the gate leaving the handover out by its id: a later starter with
  a place is held the same (`pdf-corpus.test.mjs`).
- **The Word file is refused in both renders**, naming the first place in
  document order, `owner-signature`, as 0071's writer does.
  report-render-docx's table of starters derives the ones it names
  refused, the e-invoices and the starters that mark a place, rather
  than listing them, and `samples/` gives the writer's sentence in place
  of the file.
- **One reading of what a container holds.** The corpus's `expectation`
  read the blocks of a block kept together and of no column or section,
  so it expected no image in the photos' columns, and a PDF that left
  them out would have passed. report-render-pdf's test copy of it
  (`src/testing/documents.ts`) opened both, with an `imagesOf` of its
  own that did not give a photo fitted by `contain` the size it is drawn
  at. The corpus's `flatten` now opens every keep-together block,
  section and column, and its `imagesOf` expects an image wherever the
  document places one (`fixture.test.ts`); both are exported, and the
  renderer's copy takes them rather than its own, keeping only its keys
  and its empty pages. No fixture or starter but the handover places an
  image, a table, a kept block or a region's line in a column or a
  section, so no other expectation came to hold more.
- **The empty-page check stays on the body's flow.** Read through the
  wider `flatten`, a spacer or a rule in a column would have turned
  `noEmptyPages` off for the four starters that hold one -- the service
  inspection, the euro invoice, the e-invoice and the XRechnung -- and
  for the chart fixture in columns, whose PDFs print no empty page. The
  check reads the body and its kept blocks as it did, so that it stays
  on where it held (`fixture.test.ts`).
- **The corpus exports `regionsOn`**, which held the headers of 0060's
  starters within it alone.
- **`HANDOVER_FINISH` is typed by report-core's `StepDescriptor`**,
  imported for its type alone from a devDependency the corpus held
  already; its build writes the type into its declarations, and nothing
  of report-core runs in it.
- **The samples name its places.** `scripts/samples.mjs`'s `holdingsOf`
  names "2 places to sign" among what a PDF holds, so that the row whose
  Word file is refused says what it is refused for
  (`scripts/samples.test.mjs`).

## Consequences

**What it buys.**
- **A report generated from a form and finished by commands a test
  replays**, so that a change to the generator, to a command or to the
  bridge shows in one test.
- **0059, 0060, 0070 and 0071 printed together**, on two pages, and
  proved on the PDF.
- **A review the tests show on the PDF.** A renamed field blocks a print
  until the review's rename is applied.

**What it costs.**
- **The Studio shows the finished starter alone.** The draft, the
  commands that finish it and the review stand in the corpus and the
  tests alone. A person using the Studio does not see a form version
  reviewed, which the request asked for (choice 2).
- **It waits for 0070 and 0071**, and its place waits for 0071's choice.
- **No photo per defect.** Version 2's photo in each row is said and not
  printed. That is 0070's cost, shown.
- **No PDF/A-3b variant.** The handover is judged as a PDF/A-2b alone.
- **The bridge's output held as data.** The corpus's copy of the mark,
  the photos and the data stands still until `starter.test.ts` fails, and
  is then written again from what the bridge reads.
- **One language.** It declares no translation, so the form's English
  labels print in no render of it.
- **Its photos are made in code**, so they show nothing of a flat, as the
  service inspection's photo does not.
- **Other starters in parallel.** 0067 adds a starter too, and 0068
  writes or refuses every starter. The picker's order, the starters'
  count, the pictures and 0068's list meet in whichever merge lands
  second.
- **Its places are proved where they print, not where a service draws its
  tab.** 0072 leaves that to a check that sends.

**What it forecloses.** Nothing beyond what 0070 and 0071 do.

## Alternatives considered

**An equipment inspection**, the other subject offered. Not chosen. Its
defects group by assembly as well as a flat's group by room, but a flat's
rooms read without a word of explanation. The handover also has the
second party who signs later, which is what 0071's place is for.

**The draft as generated, unedited**, as the site visit is. Rejected: it
prints nothing 0059, 0060 or 0071 decided, and shows no draft being
finished.

**A starter written by hand.** Rejected: it would not be generated from a
form, and nothing would show when the generator changed.

**The site visit, extended.** Rejected: its JSON is pinned to the
generator's draft by hash, its pictures are recorded, and its third
version is reviewed in tests already. Changing it changes a starter that
stands.

**Version 2 retyping a field** rather than renaming one. Not chosen: a
retype blocks until the field is removed or read otherwise, which shows
less of the review than a declared rename it follows.

**A PDF/A-3b variant with the places taken out.** Rejected: it would be
another document than the starter, judged in its place.

## Left to the user

1. **The subject.** A flat's handover, with an owner who countersigns
   later, or an equipment inspection. Recommended: the flat's handover,
   for the reasons above.
2. **Whether the Studio shows the review.** As decided, the Studio opens
   the finished starter and shows no form version reviewed. Showing one
   needs the Studio to depend on report-forms, and a view of a version's
   review with its resolutions, in both builders' room. Recommended: a
   record of its own after this one merges, since it is a view a person
   acts in, with its own scenarios, axe and parity.
