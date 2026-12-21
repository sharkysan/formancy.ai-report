# 0100 — A signing place's caption prints words: one of white space alone is refused where it is written, and where a final render reads it so

- **Status:** accepted when its pull request merges. Recommended on 20
  December 2026 by a session the owner asked to add two rules to the
  format, each on a branch and in a record of its own, and built the
  same day, so that the owner can object to it before it merges; its
  open questions are under *Left to the user*, each answered by the
  recommendation built. Revised the same day after an independent
  review: what is blank is white space and default-ignorable code
  points, where it was what `trim()` leaves nothing of, and a blank
  translation is read by the same rule. Numbered while 0098 and 0099
  were held by branches not yet merged. It answers the cost
  [0094](0094-a-person-adds-a-signing-place-in-either-builder-and-edits-its-signer-its-mark-its-box-and-its-caption-one-field-each.md)
  left to report-spec, an emptied caption that printed no words, and
  extends
  [0071](0071-a-report-marks-where-each-signer-signs-and-dates-and-the-renderer-says-where-each-place-landed-on-the-pdf-it-drew.md),
  whose caption was one run at least and whose renderer refuses again
  what the validator refuses,
  [0063](0063-a-reports-own-words-are-written-in-each-language-it-declares-and-a-render-names-the-one-it-prints-in.md),
  whose `blank-translation` now reads a translation by this rule, and
  [0078](0078-a-table-whose-every-column-title-prints-nothing-has-no-header-row.md),
  which said that rule was `trim`
- **Date:** 2026-12-20
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **The validator.** `packages/report-spec/src/validate-signing-place.test.ts`:
    a caption of one empty run, of spaces, of two runs that join to a
    space, a no-break space and a tab, of a line's ending, of a
    zero-width space, and of two runs that join to a space, a byte-order
    mark, a soft hyphen and a word joiner, refused as `blank-caption` at
    the place's `caption`, in a sentence of its own; a caption of a
    blank run beside a parameter, of a field alone, and of a dash taken;
    a caption of no runs still `too-few` alone. The caption's word
    translated as a space, and as a zero-width space, in a declared
    language refused as `blank-translation` at the translation.
    `validate-translations.test.ts`: a translation of two spaces, of a
    zero-width space and of a space and a byte-order mark refused as
    `blank-translation`. `validate.test.ts`'s table of every code, whose
    type does not compile without a case for each, refuses it there and
    nowhere else.
  - **The runtime.** `packages/report-runtime/src/lower-signing-place.test.ts`:
    a final render whose field and parameter leave the caption a
    no-break space and spaces, and one whose field leaves it a zero-width
    space, refused as `blank-caption` at the place's `caption`, naming
    the place and no value; the same in a preview resolved, its caption's
    runs as they printed and no signer; and the same caption with values
    that print words resolved, its signer named.
  - **The renderer.** `packages/report-render-pdf/src/signing-places.test.ts`:
    a place that names its signer with a caption of a space and a
    no-break space, and with one of a zero-width space, refused as
    `unsupported`, naming the place; a preview's, which names none,
    drawn and reported nowhere. `src/scripts.test.ts`: every
    default-ignorable code point a report prints, a soft hyphen and a
    zero-width space among them, laid out by the fontkit PDFKit loads as
    the space glyph with no width between two letters, in Liberation
    Sans, its bold and Roboto.
  - **The builders.** `packages/report-builder-core/src/signing-place-fields.test.ts`:
    a new place's caption emptied, and typed as spaces, refused on its
    field in the validator's sentence, the typed text kept there and the
    place unchanged, and words typed over it taken; a new place in a
    report written in English, Swiss German and Swiss French, the editor
    in the same language, captioned with that language's word, and the
    same place made a date captioned with that language's word for it,
    each valid. `src/outline.test.ts`: a new place's caption emptied
    refused, and its row still named by its mark, its role and its word.
  - **The starters.** `packages/report-corpus/src/starters/flat-handover.test.ts`'s
    "is valid and opens with no diagnostic": the flat handover's two
    places, captioned "Unterschrift Eigentümerin oder Eigentümer" and
    "Datum", are taken.
  - **Each watched failing.** The validator's and the runtime's cases
    against the code before the rule, each failing; the validator's
    against a rule that called a caption blank only where it was empty,
    the spaces failing; the runtime's against one that refused a
    preview too, the preview failing; the renderer's against the check
    before the rule, the named place drawn, and against one that refused
    every place, the preview failing; the builders' against the
    validator without the rule, the empty caption taken. Against
    `blankText` asking `trim()` as well, the rule first built: the
    validator's caption and translation cases, the translations' case,
    the runtime's and the renderer's, each failing on its zero-width
    space. The builders' language case against a Swiss French word for
    a signature made a space, the French report's place failing. And the
    renderer's layout case with white space counted among the
    ignorables, a space's width failing it.

## Context

A signing place prints a box of room, a rule along its foot and its
caption under the rule: the report's own words, literal text, fields of
the header and parameters, which say who signs or dates there (0071).
The validator asked a caption for one run at least and refused none as
`too-few`, and the renderer refused a resolved place with no run, "so
nothing under its rule says who signs". A run of no text, or of white
space, passed both, and the rule printed with nothing under it. 0094,
which lets a person edit the caption a run a field, met it from the
other side -- a person who empties the field prints a place no signer
can tell from another -- and left to report-spec whether the format
refuses it.

A caption that says nothing reaches a signer two ways: written so, a run
emptied or typed as spaces, or read so, a field or a parameter whose
value is empty or white space in the render that is sent. A preview is
no document anybody sends to be signed: its place names no signer, and
no engine reports it (0071).

Elsewhere the format called a text blank where `trim()` leaves nothing
of it: a translation (`blank-translation`, 0063), a table's column
titles (0078), a chart's labels (`invalid-chart`, 0052) and the EPC QR
code's optional texts (`epcBlank`, 0025). `trim()` removes white space
alone. A zero-width space is no white space: `trim()` keeps it, and
`refusedCharacter` prints it, its block being General Punctuation. A
caption of one passed a rule built on `trim()` and printed nothing under
its rule, and a translation of one printed nothing in its word's place.
Unicode names the code points a renderer shows as nothing unless it
supports them: `Default_Ignorable_Code_Point`, the zero-width space, the
byte-order mark, the joiners and the soft hyphen among them. fontkit
2.0.4, which PDFKit lays text out with, shows each of them so: its
`hideDefaultIgnorables` puts the space glyph in its place with no width,
whatever glyph the face maps it to, and pdfmake 0.3.11, which breaks
its lines itself, draws no hyphen where it breaks one and hands PDFKit
each line with no width to wrap in, so a soft hyphen prints nothing
wherever it stands. The list fontkit reads is Unicode's less four Hangul
fillers, which `refusedCharacter` refuses as another script's. A soft
hyphen, a zero-width space or a joiner alone, laid out by fontkit on 21
December 2026 in each of Roboto's and Liberation Sans's six files, is
the space glyph with no width.

## Decision

**A caption prints more than white space and what shows as nothing.**
report-spec's `blank.ts` holds the rule once, `blankText(text)`: true
where `text` is empty, or white space and default-ignorable code points
alone. It reads characters by Unicode's properties, never ink, and what
it calls blank is what prints nothing in the PDF: white space, and
every default-ignorable code point a report prints, which fontkit lays
out as a space of no width. It is held in three places, each by that function, under a new code,
`blank-caption`, in report-spec's `REPORT_ERROR_CODES` and the runtime's
`RESOLVE_ERROR_CODES`:

- **Where it is written.** The validator refuses a caption whose runs
  are all literal and whose text, joined, is blank, at the place's
  `caption`: "its caption prints nothing but white space and characters
  that show as nothing, so nothing under its rule says who signs or
  dates there". A caption of no runs is `too-few`'s, as before, and one
  that reads a field or a parameter is the data's, taken where it is
  written whatever runs stand beside it: a space and a parameter is a
  caption the validator takes.
- **Where a final render reads it.** The runtime refuses a final
  render whose values leave a place's caption blank, at its `caption`,
  naming the place and never a value: "component tenant-signs: its
  caption prints nothing but white space and characters that show as
  nothing once its values are read, so nothing under its rule says who
  signs or dates there". A preview prints it, its rule with nothing
  under it, as it prints a value it lacks as nothing; its place names no
  signer.
- **Where an engine is handed it.** The renderer's `check.ts` refuses a
  place that names its signer -- a final render's -- with a blank
  caption as `unsupported`, as it refuses a place of no run, by the
  runtime's `blankText`, which the runtime hands on as it hands on
  `isFieldKey`. A preview's place, which names none, is drawn. The Word
  writer refuses every place already (0071).

**A blank translation is read by the same rule.** A caption's literal
runs are words (0063), and a declared language's word for one prints in
its place; one missing is `word-missing`. `blank-translation`, which
refused a translation `trim()` left nothing of, now reads it by
`blankText`, so a word's translation is held to the rule its caption is,
and a render in a declared language prints the caption's words as the
report's own language does; a value it reads is held by the runtime in
either. A table's title still prints nothing where `trim` leaves nothing
of it (0078): a translation is now refused for more than a title is
read as blank, so a table has a header in every language or in none, as
before.

**The builders refuse it on the field.** A new place starts with the
palette's word for its mark in the report's language, "Signature",
"Unterschrift" or "Signature", and "Date" or "Datum" for a date, each
words. The caption's field shows the validator's sentence as it shows
any refusal at or around its path, through `updateComponent` as before.
The name 0094 gave a place whose caption printed nothing, its mark and
its role alone (`label.signingPlaceBare`), names no place a session can
hold any more -- a value reads as its name in brackets -- and is removed
with its words in the three catalogues, as an EPC QR code's name, whose
beneficiary report-spec holds to more than blanks, has none.

**Nothing else changes.** report-core's `reachChanges` compares no
caption, and a model's step that blanked one is refused by the
validator, as `proposeChange` holds every step. A chart's labels and the
EPC QR code's optional texts keep their own `trim()`.

## Consequences

**What it buys.** A place sent to be signed says who signs or dates
there: a person who empties a caption is told on the field, before a
template that prints a bare rule is saved; a final render whose data
leaves it bare is refused before a signer sees it; and a document a host
made by hand is refused by the renderer in the same terms. A
translation of nothing visible is refused as one of spaces was.

**What it costs.**

- **A report saved before may now be refused.** The format is still
  `"0"`, its draft: a report whose place's caption is an empty run, or
  literal white space and what shows as nothing, was valid and printed
  its rule bare, and is now refused at the caption. A session does not
  open it, so it is repaired in its JSON -- the caption given words --
  and Report's server does not save it until then.
- **A translation that was nothing but default-ignorable code points is
  refused.** A declared language's word translated as a zero-width space,
  a byte-order mark or a soft hyphen alone, or such characters beside
  white space, was valid and printed nothing in its word's place, and is
  now `blank-translation`, repaired in its JSON as a caption is: the
  translation given words or taken out, the word then `word-missing`.
- **A final render whose data leaves a caption bare is refused.** A
  caption that reads the tenant's name alone, rendered final with the
  name empty or a zero-width space, gets `blank-caption` where it got a
  PDF; a host supplies the value, or the report writes words beside it.
- **A preview prints the bare rule.** It refuses nothing a final render
  would, as it prints a code of no text; the Preview shows the place as
  the data leaves it, and a final render says why.
- **A caption retyped from nothing shows the refusal between.** In a
  builder, a person who clears the caption's field before typing new
  words sees the validator's sentence on it until a character that
  prints is typed; the place keeps its caption until then.
- **It is no reading of meaning, nor of ink.** A dash, a dot, "x" or a
  line of underscores is more than white space and is taken, though it
  says no more who signs; what words say that is the report's author's.
  A character that is neither white space nor default-ignorable and that
  a face draws no ink for passes: the rule reads a character's
  properties, never a face's outlines.
- **A document made by hand is refused.** A host that hands the renderer
  a document of its own making, with a place that names its signer and
  has a blank caption, gets `unsupported` where it got a page.

## Alternatives considered

- **(a) Leave it as 0071 and 0094 did.** The rule prints with nothing
  under it, and the first to see it is the signer.
- **(b) A caption with no letter or digit is no caption.** report-spec's
  test of a word, a letter of any script, would refuse a dash or a line
  of underscores too. It would also refuse a caption of digits alone,
  and it decides what a caption says, which no rule here can; left to
  the user, below.
- **(c) Count runs, as `too-few` does.** A run of no text is a run, which
  is how the gap came to be.
- **(d) A diagnostic, a warning.** It would not stop a template from
  being saved or a final render from printing a bare rule, and the
  repository fails closed.
- **(e) Refuse a preview's bare caption too.** A preview is for looking
  at a report before its data is final; refusing one for a value it
  lacks would refuse the look a person asks for, and its place is sent
  to nobody.
- **(f) Hold it where it is written alone.** A field or a parameter
  resolves to anything, and a caption that reads the signer's name alone
  is the commonest that reads data.
- **(g) Reuse `too-few` or `blank-translation`.** One counts a list, the
  other names a translation; a host that reads them would look for a
  missing run or a language. A new rule gets a new code.
- **(h) `trim()` alone, as the format read blank before.** Built first:
  a zero-width space passes it, which the renderer's faces draw as
  nothing, and a caption of one printed a bare rule.
- **(i) Widen the caption's rule and leave `blank-translation` at
  `trim()`.** A caption's word and its translation would be held to two
  rules of nothing, and a zero-width space would be refused as the one
  and taken as the other.
- **(j) Read ink: ask the face whether a text draws anything.** The
  validator holds no face, a report maps its faces at render, and the
  same caption would be valid in one face and not in another.

## Left to the user

Four questions this record answers by a recommendation, built so; each
is the owner's to change before it merges.

1. **What "prints no words" means.** White space and default-ignorable
   code points alone, by `blankText`, which `blank-translation` reads a
   translation by too (recommended, built); or, (b), no letter or digit,
   which refuses a dash or a line of underscores too, and a caption of
   digits alone; or, (h), `trim()` alone. The first refuses, where it is
   written, a caption of literal runs that prints nothing a reader sees,
   and, where a final render reads it, one whose values leave it so,
   and takes every caption with a character that prints; a caption that
   reads a value is taken where it is written, whatever stands beside
   it. A soft hyphen, like every default-ignorable code point, prints
   nothing, since fontkit lays it out as a space of no width, so the
   first refuses no caption that prints. The second decides what a
   caption says; the third takes a zero-width space, which prints
   nothing.
2. **Whether a preview refuses it.** No (recommended, built): a preview
   prints the bare rule, as it prints a value it lacks as nothing, and
   names no signer. Yes: a preview refuses what a final render would, so
   a person sees the refusal before the data is final, and cannot look
   at the report until then.
3. **Whether the renderer refuses it again.** Yes, where a place names
   its signer (recommended, built), as it refuses a place of no run
   (0071). No: a hand-made final document prints a bare rule.
4. **Its code.** `blank-caption`, a new one (recommended, built); or
   `too-few`, (g).
