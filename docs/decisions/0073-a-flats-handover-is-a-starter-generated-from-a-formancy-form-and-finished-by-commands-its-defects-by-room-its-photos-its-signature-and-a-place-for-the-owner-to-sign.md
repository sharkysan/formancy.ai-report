# 0073 — A flat's handover is a starter generated from a formancy form and finished by report-core commands: its defects grouped by room, each room's heading kept with its first two, the tenant's signature and the overview photos from the form, a place for the owner to sign and date, page 1's own header and a running one from page 2; and the form's second version reviewed, on the PDF, in the tests

- **Status:** accepted, with
  [0071](0071-a-report-marks-where-each-signer-signs-and-dates-and-the-renderer-says-where-each-place-landed-on-the-pdf-it-drew.md),
  whose place it prints. The user accepted every recommendation under
  *Left to the user* on 17 November 2026 ("do it, word first"): a flat's
  handover, and the Studio showing no form version reviewed until a record
  of its own. Numbered while 0067, 0068 and 0069 were held by branches not
  yet merged; 0069 is held still, for a workbook's export. It prints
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
- **Verified by:** written at design, before the code. Each test below is
  to be written first and watched failing. This list is then rewritten
  with what was seen, as 0066's is.
  - **The form.** report-corpus's new `src/forms/flat-handover.test.ts`:
    - Both versions are valid to the pinned `@formancy/spec`.
    - Version 2 differs from version 1 by the declared rename and the
      added photo alone, as formancy's `diffSchemas` reads them.
    - Each submission's answers are of its own version's shapes.
    - Its photos' bytes are two PNGs of different pixel sizes and a JPEG,
      each of its stored size. The JPEG is upright, and carries an
      invented Exif position and an XMP packet.
    - Its mark's points stand inside the box.
  - **Generated, then finished, then read.** report-forms'
    `starter.test.ts`, since the corpus cannot import the bridge (the
    bridge's tests import the corpus):
    - **The report.** The generator's draft of version 1, named by its
      hash, with the corpus's `HANDOVER_FINISH` applied by report-core in
      one batch, is the starter's JSON exactly. So a change to the
      generator shows here. The draft's notes are the ones this record
      expects.
    - **The data and the images.** The corpus's version-1 submission is
      read through the bridge, with the corpus's file lookup handing over
      the photos. The read's `data` is the starter's data exactly. Its
      `images` -- the mark's SVG bytes, and each photo's digest, media
      type and bytes -- are the corpus's `STARTER_IMAGES` entries for the
      starter. So the corpus's copy of the mark and of the photos cannot
      drift from what the bridge writes.
  - **The starter.** `src/starters/flat-handover.test.ts`:
    - its table grouped by room, keeping two rows;
    - page 1's own header and the page header;
    - two places of the role `owner`, a signature and a date;
    - the report valid and opening with no diagnostic;
    - its own data resolving in a final render with no warning.
    `starters.test.ts` and `report-size.test.ts` hold it beside the
    others.
  - **On the PDF (0003).** report-render-pdf's new `flat-handover.test.ts`:
    - **The defects** line by line, by the corpus's `verify`, grouped by
      room.
    - **The headings kept.** Each room's heading stands on the page of
      its first two rows. The one that would stand at page 1's foot is
      moved with them.
    - **The headers.** Page 1's own header on page 1, and the running
      header on page 2 alone (`regionsOn`).
    - **The tenant's mark.** It is held to the answer's strokes, subpath
      by subpath, as 0070's case holds one, and nothing is painted in the
      band around it (`verifyInk`).
    - **The photos.** The three photos are image objects at their boxes,
      each known by its pixel size. The JPEG's stream is the bridge's
      bytes, with no position in them (`readPdfObjects`). Their count's
      line prints.
    - **The owner's places.** The two places, reported by
      `renderPdfWithPlaces`, are held to their rules and their captions
      by `check-places.ts` on the last page.
    - **Variants.** A typed signature prints the name and no drawing. A
      submission of two photos prints two, and no empty box.
    `pictures.test.ts`, `pdfa-2b.test.ts` and `languages.test.ts` take
    it as they take every starter.
  - **The review, on the PDF.** report-forms' `review-pdf.test.ts`:
    - A version-2 handover is refused, naming the room's field and
      version 2's hash.
    - `reviewFormVersion` offers the declared rename first, labelled
      declared. It says the added photo and follows nothing of it.
    - The rename is applied as one batch, and the same handover prints
      with version 2's labels and the same rooms.
  - **The builders and the Studio.** `parity.test.tsx`, `journey.test.tsx`,
    `preview/pipeline.test.ts` and the picker's labels. The browser gate,
    and the README's pictures retaken by `node scripts/pictures.mjs`.
  - **The e-invoice gate.** No PDF/A-3b variant, since the renderer
    refuses a place beside an e-invoice (0071). The PDF/A-2b plan, which
    takes every starter that is no e-invoice, has veraPDF judge it: the
    mark's SVG, the photos and the places' rules among what the validator
    reads. It is recorded with `--record`.
  - **The Word writer.** Whichever of this record and 0068 merges second
    names the starter in 0068's `starters.test.ts` as refused, for its
    places (0071).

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
