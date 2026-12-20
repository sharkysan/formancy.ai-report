# 0100 — A signing place's caption prints words: one of white space alone is refused where it is written, and where a final render reads it so

- **Status:** accepted when its pull request merges. Recommended on 20
  December 2026 by a session the owner asked to add two rules to the
  format, each on a branch and in a record of its own, and built the
  same day, so that the owner can object to it before it merges; its
  open questions are under *Left to the user*, each answered by the
  recommendation built. Numbered while 0098 and 0099 were held by
  branches not yet merged. It answers the cost
  [0094](0094-a-person-adds-a-signing-place-in-either-builder-and-edits-its-signer-its-mark-its-box-and-its-caption-one-field-each.md)
  left to report-spec, an emptied caption that printed no words, and
  extends
  [0071](0071-a-report-marks-where-each-signer-signs-and-dates-and-the-renderer-says-where-each-place-landed-on-the-pdf-it-drew.md),
  whose caption was one run at least and whose renderer refuses again
  what the validator refuses
- **Date:** 2026-12-20
- **Deciders:** Daniel Bacher
- **Verified by:**
  - **The validator.** `packages/report-spec/src/validate-signing-place.test.ts`:
    a caption of one empty run, of spaces, of two runs that join to a
    space, a no-break space and a tab, and of a line's ending refused as
    `blank-caption` at the place's `caption`, in a sentence of its own;
    a caption of a blank run beside a parameter, of a field alone, and
    of a dash taken; a caption of no runs still `too-few` alone. The
    caption's word translated blank in a declared language refused as
    `blank-translation` at the translation, as before this record.
    `validate.test.ts`'s table of every code, whose type does not
    compile without a case for each, refuses it there and nowhere else.
  - **The runtime.** `packages/report-runtime/src/lower-signing-place.test.ts`:
    a final render whose field and parameter leave the caption a
    no-break space and spaces refused as `blank-caption` at the place's
    `caption`, naming the place and no value; the same in a preview
    resolved, its caption's runs as they printed and no signer; and the
    same caption with values that print words resolved, its signer named.
  - **The renderer.** `packages/report-render-pdf/src/signing-places.test.ts`:
    a place that names its signer with a caption of white space alone
    refused as `unsupported`, naming the place; a preview's, which names
    none, drawn and reported nowhere.
  - **The builders.** `packages/report-builder-core/src/signing-place-fields.test.ts`:
    a new place's caption emptied, and typed as spaces, refused on its
    field in the validator's sentence, the typed text kept there and the
    place unchanged, and words typed over it taken; a new place, and the
    same place made a date, valid in English, Swiss German and Swiss
    French. `src/outline.test.ts`: a new place's caption emptied refused,
    and its row still named by its mark, its role and its word.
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
    every place, the preview failing; and the builders' against the
    validator without the rule, the empty caption taken. The translation's
    case passed from the start: it shows a rule that stood before.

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

Elsewhere the format calls a text blank where `trim()` leaves nothing of
it: a translation (`blank-translation`, 0063), a chart's labels
(`invalid-chart`, 0052) and the EPC QR code's optional texts (`epcBlank`,
0025).

## Decision

**A caption prints more than white space.** report-spec's
`signing-place.ts` holds the rule once, `blankCaption(text)`: true where
`text.trim()` is empty, the rule a blank translation is refused by. It
is held in three places, each by that function, under a new code,
`blank-caption`, in report-spec's `REPORT_ERROR_CODES` and the runtime's
`RESOLVE_ERROR_CODES`:

- **Where it is written.** The validator refuses a caption whose runs
  are all literal and whose text, joined, is blank, at the place's
  `caption`: "its caption prints nothing but white space, so nothing
  under its rule says who signs or dates there". A caption of no runs is
  `too-few`'s, as before, and one that reads a field or a parameter is
  the data's.
- **Where a final render reads it.** The runtime refuses a final
  render whose values leave a place's caption blank, at its `caption`,
  naming the place and never a value: "component tenant-signs: its
  caption prints nothing but white space once its values are read, so
  nothing under its rule says who signs or dates there". A preview
  prints it, its rule with nothing under it, as it prints a value it
  lacks as nothing; its place names no signer.
- **Where an engine is handed it.** The renderer's `check.ts` refuses a
  place that names its signer -- a final render's -- with a blank
  caption as `unsupported`, as it refuses a place of no run, by the
  runtime's `blankCaption`, which the runtime hands on as it hands on
  `isFieldKey`. A preview's place, which names none, is drawn. The Word
  writer refuses every place already (0071).

**Translations need nothing new.** A caption's literal runs are words
(0063); a declared language's word for one that is blank is refused as
`blank-translation`, by the same `trim()`, and one missing is
`word-missing`, so a render in a declared language prints the caption's
words as the report's own language does, and a value it reads is held
by the runtime in either.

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
validator, as `proposeChange` holds every step.

## Consequences

**What it buys.** A place sent to be signed says who signs or dates
there: a person who empties a caption is told on the field, before a
template that prints a bare rule is saved; a final render whose data
leaves it bare is refused before a signer sees it; and a document a host
made by hand is refused by the renderer in the same terms.

**What it costs.**

- **A report saved before may now be refused.** The format is still
  `"0"`, its draft: a report whose place's caption is an empty run, or
  literal white space, was valid and printed its rule bare, and is now
  refused at the caption. A session does not open it, and Report's
  server does not save it, until the caption says who signs.
- **A final render whose data leaves a caption bare is refused.** A
  caption that reads the tenant's name alone, rendered final with the
  name empty, gets `blank-caption` where it got a PDF; a host supplies
  the value, or the report writes words beside it.
- **A preview prints the bare rule.** It refuses nothing a final render
  would, as it prints a code of no text; the Preview shows the place as
  the data leaves it, and a final render says why.
- **A caption retyped from nothing shows the refusal between.** In a
  builder, a person who clears the caption's field before typing new
  words sees the validator's sentence on it until a character that is
  not white space is typed; the place keeps its caption until then.
- **It is no reading of meaning.** A dash, a dot, "x" or a line of
  underscores is more than white space and is taken, though it says no
  more who signs; what words say that is the report's author's.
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

## Left to the user

Four questions this record answers by a recommendation, built so; each
is the owner's to change before it merges.

1. **What "prints no words" means.** White space alone, by `trim()`, the
   rule a blank translation is refused by (recommended, built); or, (b),
   no letter or digit, which refuses a dash or a line of underscores too,
   and a caption of digits alone. The first refuses every caption that
   prints nothing and nothing else; the second decides what a caption
   says.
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
